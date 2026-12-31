// Small maths helpers shared by the terrain and the trail files.
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
export const lerp = (a, b, k) => a + (b - a) * k;

// Smooth curve through the control points
export function spline(xs, ys) {
  const n = xs.length, m = new Array(n).fill(0);
  for (let i = 1; i < n - 1; i++) {
    const a = (ys[i] - ys[i - 1]) / (xs[i] - xs[i - 1]), b = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
    m[i] = a * b <= 0 ? 0 : 2 * a * b / (a + b);
  }
  return x => {
    x = clamp(x, xs[0], xs[n - 1]);
    let i = 0; while (i < n - 2 && x > xs[i + 1]) i++;
    const h = xs[i + 1] - xs[i], u = (x - xs[i]) / h, u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * ys[i] + (u3 - 2 * u2 + u) * h * m[i] + (3 * u2 - 2 * u3) * ys[i + 1] + (u3 - u2) * h * m[i + 1];
  };
}
export const line = (xs, ys) => x => {
  if (x <= xs[0]) return ys[0];
  for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return lerp(ys[i - 1], ys[i], (x - xs[i - 1]) / (xs[i] - xs[i - 1]));
  return ys[ys.length - 1];
};

// Value noise
const P = new Uint8Array(512); { let s = 7; for (let i = 0; i < 512; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; P[i] = s >> 16; } }
export function noise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const g = (a, b) => P[(P[(xi + a) & 255] + yi + b) & 511] / 127.5 - 1;
  return lerp(lerp(g(0, 0), g(1, 0), u), lerp(g(0, 1), g(1, 1), u), v);
}
export const fbm = (x, y, o = 4) => { let a = .5, r = 0; for (let i = 0; i < o; i++) { r += noise(x, y) * a; x = x * 2.03 + 11.3; y = y * 2.03 + 4.7; a *= .5; } return r; };

export const zone = (t, a, b, e = 14) => smooth(a, a + e, t) * smooth(b, b - e, t);   // 1 between a and b, soft edges
