"""Turns photo-real pictures into the game's textures.

Usage: uv run --no-project --python 3.12 --with numpy --with pillow python build-textures.py FOLDER
FOLDER holds one picture per texture, named after it: dirt.jpg, rock.jpg, fern_frond.jpg and so on.
Tiles come out seamless with a normal map. Plants stand on flat magenta, which is cut away; they are
fitted to the outline of the card they replace, so the models keep their texture coordinates.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image

OUT = Path(__file__).parent / 'public/trail/textures'
BUMP = dict(paving=2.2, wall_dry=3.2, wall_house=2.8, rock=2.6, moraine=2.4, timber=1.6, bark_moss=2.6, bark_pine=3.2)


def blur(a, r):
    """Gaussian blur that wraps round the edges."""
    f = np.fft.fft2(a, axes=(0, 1))
    y = np.fft.fftfreq(a.shape[0])[:, None]
    x = np.fft.fftfreq(a.shape[1])[None]
    g = np.exp(-2 * (np.pi * r) ** 2 * (x * x + y * y))
    return np.fft.ifft2(f * (g[..., None] if a.ndim == 3 else g), axes=(0, 1)).real


def seam(a):
    """Step across the picture's edges, against the usual step between neighbours."""
    edge = np.abs(a[0] - a[-1]).mean() + np.abs(a[:, 0] - a[:, -1]).mean()
    return edge / (np.abs(np.diff(a, axis=0)).mean() + np.abs(np.diff(a, axis=1)).mean())


def seamless(a, band=.12):
    """Fade the borders into the picture shifted by half, whose own borders meet."""
    for axis in (0, 1):
        n = a.shape[axis]
        d = np.minimum(np.arange(n), n - 1 - np.arange(n)) / (n * band)
        k = np.clip(d, 0, 1)
        k = (k * k * (3 - 2 * k)).reshape((-1, 1, 1) if axis == 0 else (1, -1, 1))
        a = a * k + np.roll(a, n // 2, axis) * (1 - k)
    return a


def tile(path, name):
    old = Image.open(OUT / f'{name}.jpg').convert('RGB')
    size = (1024, 1024) if old.width == old.height else (512, 1024)
    im = Image.open(path).convert('RGB')
    if size[0] < size[1]:
        im = im.crop((im.width // 4, 0, im.width * 3 // 4, im.height))
    a = np.asarray(im.resize(size, Image.LANCZOS), float)
    before = seam(a)
    if before > 1.35:
        a = seamless(a)
    # Even out large patches, which would show as a pattern when repeated.
    low = blur(a, size[0] / 7)
    a = a * (1 - .75 + .75 * a.mean((0, 1)) / np.maximum(low, 1))
    # The game's light is tuned to the brightness of the picture this one replaces: go most of the way.
    was = np.asarray(old, float).mean()
    a = np.clip(a * (.35 + .65 * was / a.mean()), 0, 255)
    Image.fromarray(a.astype('uint8')).save(OUT / f'{name}.jpg', quality=88)
    h = a.mean(2) / 255
    h = (h - blur(h, 24)) * .6 + blur(h - blur(h, 40), 2.5)
    k = BUMP.get(name, 1.8) * size[0] / 256
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k
    n = np.dstack([-dx, dy, np.ones_like(h)])
    n /= np.linalg.norm(n, axis=2, keepdims=True)
    Image.fromarray(((n * .5 + .5) * 255).astype('uint8')).save(OUT / f'{name}_n.jpg', quality=88)
    after = seam(a)
    assert after < 1.6, f'{name} does not tile: {after:.2f}'
    print(f'{name}: seam {before:.2f} -> {after:.2f}, brightness {was:.0f} -> {a.mean():.0f}')


def card(path, name):
    # Always fit to the outline of the committed card, so a second run gives the same result.
    old = Image.open(OUT / f'{name}.png').convert('RGBA')
    box = old.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox()
    a = np.asarray(Image.open(path).convert('RGB'), float)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    spill = np.minimum(r, b) - g
    key = np.median(np.concatenate([spill[:12].ravel(), spill[:, -12:].ravel()]))
    assert key > 90, f'{name}: background is not magenta'
    alpha = np.clip((.62 - spill / key) / .4, 0, 1)
    # Take the magenta light out of leaf edges, as much red and blue as this background has.
    back = np.median(a[:12].reshape(-1, 3), 0)
    a -= np.clip(spill / key, 0, 1)[..., None] * (back - back[1])
    # Carry leaf colour outwards, so that distant, shrunken copies get no dark rim.
    # The game tints its leaves to suit the card this one replaces: bring the average colour to that.
    o, solid = np.asarray(old, float), alpha > .9
    a *= o[o[..., 3] > 230][:, :3].mean(0) / a[solid].mean(0)
    weight, colour = alpha.copy(), a * alpha[..., None]
    for radius in (3, 12, 48):
        fill = blur(colour, radius) / np.maximum(blur(alpha, radius), 1e-3)[..., None]
        k = np.clip(weight * 4, 0, 1)[..., None]
        a = a * k + np.clip(fill, 0, 255) * (1 - k)
        weight = np.maximum(weight, np.clip(blur(alpha, radius) * 8, 0, 1))
    im = Image.fromarray(np.dstack([np.clip(a, 0, 255), alpha * 255]).astype('uint8'), 'RGBA')
    im = im.crop(im.getchannel('A').point(lambda v: 255 * (v > 90)).getbbox())
    k = max(1, round(1024 / max(old.size)))
    # Fill the old outline, but do not pull the plant more than a third out of shape.
    w, h = (box[2] - box[0]) * k, (box[3] - box[1]) * k
    shape = im.width / im.height
    w, h = min(w, round(h * shape * 1.33)), min(h, round(w / shape * 1.33))
    # Colour and cut-out apart: resized together, the faint edges would lose their colour.
    im = Image.merge('RGBA', (*im.convert('RGB').resize((w, h), Image.LANCZOS).split(), im.getchannel('A').resize((w, h), Image.LANCZOS)))
    # Branches grow from the left edge, plants from the ground.
    lying = name.endswith(('branch', 'frond'))
    left = box[0] * k if lying else (box[0] + box[2]) * k // 2 - w // 2
    top = (box[1] + box[3]) * k // 2 - h // 2 if lying else box[3] * k - h
    mean = np.asarray(im, float)[..., :3][np.asarray(im)[..., 3] > 128].mean(0)
    out = Image.new('RGBA', (old.width * k, old.height * k), (*[int(v) for v in mean], 0))
    # A tuft that is narrow for its card stands there three times.
    room = ((box[2] - box[0]) * k - w) // 2
    for x in ((left - room, left + room, left) if not lying and room > w // 4 else (left,)):
        out.alpha_composite(im, (x, top))
    out.save(OUT / f'{name}.png', optimize=True)
    share = np.asarray(out)[..., 3].mean() / 255
    print(f'{name}: {out.size}, covers {share:.0%}, was {np.asarray(old)[..., 3].mean() / 255:.0%}')


for f in sorted(Path(sys.argv[1]).iterdir()):
    if (OUT / f'{f.stem}.png').exists():
        card(f, f.stem)
    elif (OUT / f'{f.stem}.jpg').exists():
        tile(f, f.stem)
    else:
        sys.exit(f'no texture is called {f.stem}')
