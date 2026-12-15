import * as T from 'three';

/* ===== Sculpting with distance fields: each shape says how far a point is from its surface, shapes melt into each other, and the result is meshed once. ===== */

export type Field = (x: number, y: number, z: number) => number;
export type Paint = (x: number, y: number, z: number) => [number, number, number];

/** Melts two shapes together over a distance `k`. */
export const smin = (a: number, b: number, k: number) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** Carves `b` out of `a`, with a soft edge `k`. */
export const carve = (a: number, b: number, k: number) => -smin(-a, b, k);
export const ball = (x: number, y: number, z: number, cx: number, cy: number, cz: number, r: number) => Math.hypot(x - cx, y - cy, z - cz) - r;
export const egg = (x: number, y: number, z: number, cx: number, cy: number, cz: number, rx: number, ry: number, rz: number) => {
  const px = (x - cx) / rx, py = (y - cy) / ry, pz = (z - cz) / rz, k0 = Math.hypot(px, py, pz), k1 = Math.hypot(px / rx, py / ry, pz / rz); return k1 === 0 ? -Math.min(rx, ry, rz) : (k0 * (k0 - 1)) / k1;
};
/** A rod from a to b, `ra` thick at a and `rb` at b. */
export const rod = (x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, ra: number, rb = ra) => {
  const px = x - ax, py = y - ay, pz = z - az, dx = bx - ax, dy = by - ay, dz = bz - az, h = Math.max(0, Math.min(1, (px * dx + py * dy + pz * dz) / (dx * dx + dy * dy + dz * dz)));
  return Math.hypot(px - dx * h, py - dy * h, pz - dz * h) - (ra + (rb - ra) * h);
};
/** A path of rods through the given points. */
export const path = (x: number, y: number, z: number, pts: number[][], ra: number, rb = ra) => { let d = 1e9; for (let i = 0; i < pts.length - 1; i++) { const k0 = i / (pts.length - 1), k1 = (i + 1) / (pts.length - 1), [a, b] = [pts[i], pts[i + 1]]; d = Math.min(d, rod(x, y, z, a[0], a[1], a[2], b[0], b[1], b[2], ra + (rb - ra) * k0, ra + (rb - ra) * k1)); } return d; };

/** Round lumps, one per cell of a jittered grid: curls, if the grid is small. */
const h3 = (i: number, j: number, k: number) => { let n = (i * 374761393 + j * 668265263 + k * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
export const cells = (x: number, y: number, z: number) => {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z); let best = 9;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const I = i + a, J = j + b, K = k + c, dx = I + h3(I, J, K) - x, dy = J + h3(J, K, I) - y, dz = K + h3(K, I, J) - z, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; }
  return Math.sqrt(best);
};
export const wobble = (x: number, y: number, z: number) => { const s = Math.sin(x * 1.7 + Math.sin(z * 2.3)) * Math.sin(y * 1.9 + Math.sin(x * 1.3)) * Math.sin(z * 2.1 + Math.sin(y * 1.1)); return s; };

/**
 * Meshes the surface where `f` is zero inside the box from `lo` to `hi`, `n` cells along its longest side (surface nets).
 * Normals come from the field itself, so the surface shades smoothly; `paint` colours each vertex.
 */
export const sculpt = (f: Field, lo: [number, number, number], hi: [number, number, number], n: number, paint?: Paint) => { const g = mesher(f, lo, hi, n, paint); let r = g.next(); while (!r.done) r = g.next(); return r.value; };
/** The same, a slice at a time, so the page keeps moving while a figure is made. */
export const sculptSoon = async (f: Field, lo: [number, number, number], hi: [number, number, number], n: number, paint?: Paint) => {
  const g = mesher(f, lo, hi, n, paint); let r = g.next(), t = performance.now();
  while (!r.done) { if (performance.now() - t > 8) { await new Promise((ok) => setTimeout(ok, 0)); t = performance.now(); } r = g.next(); }
  return r.value;
};
function* mesher(f: Field, lo: [number, number, number], hi: [number, number, number], n: number, paint?: Paint): Generator<void, T.BufferGeometry> {
  const size = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), s = size / n, nx = Math.ceil((hi[0] - lo[0]) / s), ny = Math.ceil((hi[1] - lo[1]) / s), nz = Math.ceil((hi[2] - lo[2]) / s);
  const px = nx + 1, py = ny + 1, v = new Float32Array(px * py * (nz + 1));
  for (let k = 0; k <= nz; k++) { for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v[i + j * px + k * px * py] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s); yield; }
  const cell = new Int32Array(nx * ny * nz).fill(-1), pos: number[] = [], idx: number[] = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], g = new Float32Array(8);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let inside = 0; for (let c = 0; c < 8; c++) { g[c] = v[i + C[c][0] + (j + C[c][1]) * px + (k + C[c][2]) * px * py]; if (g[c] < 0) inside++; }
    if (inside === 0 || inside === 8) continue;
    let sx = 0, sy = 0, sz = 0, m = 0;
    for (const [a, b] of E) { if (g[a] < 0 === g[b] < 0) continue; const t = g[a] / (g[a] - g[b]); sx += C[a][0] + (C[b][0] - C[a][0]) * t; sy += C[a][1] + (C[b][1] - C[a][1]) * t; sz += C[a][2] + (C[b][2] - C[a][2]) * t; m++; }
    cell[i + j * nx + k * nx * ny] = pos.length / 3; pos.push(lo[0] + (i + sx / m) * s, lo[1] + (j + sy / m) * s, lo[2] + (k + sz / m) * s);
  }
  const at = (i: number, j: number, k: number) => cell[i + j * nx + k * nx * ny];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { const a = v[i + j * px + k * px * py], b = v[i + 1 + j * px + k * px * py]; if (a < 0 === b < 0) continue; quad(at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k), a >= 0); }
  for (let k = 1; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) { const a = v[i + j * px + k * px * py], b = v[i + (j + 1) * px + k * px * py]; if (a < 0 === b < 0) continue; quad(at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1), a >= 0); }
  for (let k = 0; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { const a = v[i + j * px + k * px * py], b = v[i + j * px + (k + 1) * px * py]; if (a < 0 === b < 0) continue; quad(at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k), a >= 0); }
  const geo = new T.BufferGeometry(), nor = new Float32Array(pos.length), e = s * 0.5;
  yield;
  for (let q = 0; q < pos.length; q += 3) { if (q % 3000 === 0) yield; const [x, y, z] = [pos[q], pos[q + 1], pos[q + 2]], dx = f(x + e, y, z) - f(x - e, y, z), dy = f(x, y + e, z) - f(x, y - e, z), dz = f(x, y, z + e) - f(x, y, z - e), l = Math.hypot(dx, dy, dz) || 1; nor[q] = dx / l; nor[q + 1] = dy / l; nor[q + 2] = dz / l; }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setIndex(idx);
  if (paint) { const col = new Float32Array(pos.length); for (let q = 0; q < pos.length; q += 3) { const c = paint(pos[q], pos[q + 1], pos[q + 2]); col[q] = c[0]; col[q + 1] = c[1]; col[q + 2] = c[2]; } geo.setAttribute('color', new T.BufferAttribute(col, 3)); }
  return geo;
}
/** sRGB hex to the linear numbers a vertex colour wants. */
export const lin = (hex: string): [number, number, number] => { const c = new T.Color(hex); return [c.r, c.g, c.b]; };
export const blend = (a: [number, number, number], b: [number, number, number], k: number): [number, number, number] => { const t = Math.max(0, Math.min(1, k)); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
