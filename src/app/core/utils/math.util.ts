/**
 * math.util
 * Maths et bruit procédural : hachage, bruit de valeur, fBm, géométrie.
 */
export const round1 = (v) => Math.round(v * 10) / 10;

export const newUniqueId = () => Math.random().toString(36).slice(2, 10);

export function randomAt(x, y, s = 0) {
  let n = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}

/** Bruit doux entre 0 et 1 : des valeurs au hasard aux points entiers, fondues entre eux. */
export function valueNoise(x: number, y: number, s: number): number {
  const xi = Math.floor(x),
    yi = Math.floor(y),
    xf = x - xi,
    yf = y - yi,
    u = xf * xf * (3 - 2 * xf),
    v = yf * yf * (3 - 2 * yf),
    a = randomAt(xi, yi, s),
    b = randomAt(xi + 1, yi, s),
    c = randomAt(xi, yi + 1, s),
    d = randomAt(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fractalNoise(x, y, s) {
  let t = 0,
    a = 0.5,
    f = 1,
    n = 0;
  for (let o = 0; o < 5; o++) {
    t += a * valueNoise(x * f, y * f, s + o * 17);
    n += a;
    a *= 0.5;
    f *= 2;
  }
  return t / n;
}

export const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export const pickRandom = (a) => a[(Math.random() * a.length) | 0];

export function distToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax,
    dy = by - ay,
    l = dx * dx + dy * dy;
  let t = l ? ((px - ax) * dx + (py - ay) * dy) / l : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

export function distToPolyline(x, y, pts) {
  let m = 1e9;
  for (let i = 1; i < pts.length; i++) {
    const d = distToSegment(x, y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
    if (d < m) m = d;
  }
  return m;
}

export function pointInPolygon(x, y, p) {
  let ins = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const xi = p[i][0],
      yi = p[i][1],
      xj = p[j][0],
      yj = p[j][1];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins;
  }
  return ins;
}

export function densify(p, step) {
  const o = [p[0]];
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1],
      b = p[i],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (let k = 1; k <= n; k++)
      o.push([round1(a[0] + ((b[0] - a[0]) * k) / n), round1(a[1] + ((b[1] - a[1]) * k) / n)]);
  }
  return o;
}

export function segmentIntersection(a, b, c2, d2) {
  const r1x = b[0] - a[0],
    r1y = b[1] - a[1],
    r2x = d2[0] - c2[0],
    r2y = d2[1] - c2[1],
    den = r1x * r2y - r1y * r2x;
  if (Math.abs(den) < 1e-9) return null;
  const t = ((c2[0] - a[0]) * r2y - (c2[1] - a[1]) * r2x) / den,
    u = ((c2[0] - a[0]) * r1y - (c2[1] - a[1]) * r1x) / den;
  if (t < 0 || t > 1 || u < 0 || u > 1) return null;
  return { x: a[0] + r1x * t, y: a[1] + r1y * t, aA: Math.atan2(r1y, r1x), aB: Math.atan2(r2y, r2x) };
}
