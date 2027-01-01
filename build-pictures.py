"""Makes the pictures the browser really loads from the originals in public/.

    python build-pictures.py            every picture that is new or has changed
    python build-pictures.py all        every picture again

public/trail/textures, public/pbr and public/land keep the originals (JPG, PNG). The game loads AVIF copies, which are
about half as big at the same quality: public/pics/full for computers and public/pics/small, half as wide, for phones
and the Low preset (pictures.js chooses). The wall of treks gets small copies of its pictures in public/trail/images/small.
"""
import os
import sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'public')
FOLDERS = ['trail/textures', 'pbr', 'land']
# Shaders read these at fixed levels of detail, so their size must not change.
KEEP = {'trail/textures/rock'}


def make(job):
    source, target, scale, normal = job
    im = Image.open(source)
    im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
    if scale != 1 and max(im.size) > 256:
        im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)
    os.makedirs(os.path.dirname(target), exist_ok=True)
    # Directions suffer more than colours do: they are kept finer.
    im.save(target + '.part', 'AVIF', quality=72 if normal else 64, subsampling='4:4:4', speed=5, max_threads=2)
    os.replace(target + '.part', target)
    return os.path.getsize(source), os.path.getsize(target)


def main():
    again, jobs = 'all' in sys.argv, []
    for folder in FOLDERS:
        for name in sorted(os.listdir(os.path.join(ROOT, folder))):
            stem, end = os.path.splitext(name)
            source = os.path.join(ROOT, folder, name)
            if end not in ('.jpg', '.png'):
                continue
            for size, scale in (('full', 1), ('small', 1 if f'{folder}/{stem}' in KEEP else .5)):
                target = os.path.join(ROOT, 'pics', size, folder, stem + '.avif')
                if again or not os.path.exists(target) or os.path.getmtime(target) < os.path.getmtime(source):
                    jobs.append((source, target, scale, stem.endswith('_n') or '_nor_' in stem))
    with ProcessPoolExecutor(3) as pool:
        for (source, target, *_), (a, b) in zip(jobs, pool.map(make, jobs)):
            print(f'{os.path.relpath(target, ROOT)}: {a // 1024} -> {b // 1024} KB', flush=True)
    images = os.path.join(ROOT, 'trail/images')
    os.makedirs(os.path.join(images, 'small'), exist_ok=True)
    for name in sorted(os.listdir(images)):
        if name.endswith('.jpg'):
            im = Image.open(os.path.join(images, name)).convert('RGB')
            im.resize((560, round(560 * im.height / im.width)), Image.LANCZOS).save(os.path.join(images, 'small', name[:-4] + '.webp'), quality=74, method=6)


if __name__ == '__main__':
    main()
