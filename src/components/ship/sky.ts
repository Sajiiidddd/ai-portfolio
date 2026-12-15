import { BAYER, rng } from './px';

// The sky behind the ship: space at the nose, dawn over a desert launch site at the tail.
type RGB = [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const BANDS: [number, RGB][] = ([[0, '#070a16'], [0.16, '#0a1122'], [0.34, '#0c1b30'], [0.52, '#0f2a40'], [0.66, '#133a4e'], [0.72, '#1c5061'], [0.733, '#3c7876'], [0.747, '#7ba88a'], [0.764, '#c9c888'], [0.83, '#f6cf74'], [0.92, '#fbae57'], [1, '#f08549']] as [number, string][]).map(([a, h]) => [a, hex(h)]);
const pack = (c: RGB) => (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];

export interface View { masks: number[][]; scroll: number; S: number; light: number; ground: number; flight: number; t: number }
export class Sky {
  private img?: ImageData; private buf!: Uint32Array; private stars: [number, number, number, number][] = [];
  constructor(private cv: HTMLCanvasElement) { const q = rng(77); for (let i = 0; i < 900; i++) this.stars.push([q(), q() * 2600, q(), 0.25 + q() * 0.5]); }
  size(w: number, h: number) { if (this.cv.width !== w || this.cv.height !== h || !this.img) { this.cv.width = w; this.cv.height = h; this.img = this.cv.getContext('2d')!.createImageData(w, h); this.buf = new Uint32Array(this.img.data.buffer); } }

  draw(v: View) {
    const { width: w, height: h } = this.cv, b = this.buf, top = v.scroll / v.S, light = v.light / v.S, ground = v.ground / v.S;
    const alt = (y: number) => { const a = y < light ? 0.72 * Math.max(0, y / light) : 0.72 + 0.28 * Math.min(1, (y - light) / (ground - light)); return a * (1 - v.flight) + 0.12 * v.flight; };
    for (let y = 0; y < h; y++) {
      const a = alt(top + y); let i = 0; while (i < BANDS.length - 2 && a > BANDS[i + 1][0]) i++;
      const f = (a - BANDS[i][0]) / (BANDS[i + 1][0] - BANDS[i][0]), A = pack(BANDS[i][1]), B = pack(BANDS[i + 1][1]), row = ((y + Math.round(top)) & 3) * 4, o = y * w;
      for (let x = 0; x < w; x++) b[o + x] = f > BAYER[row + (x & 3)] ? B : A;
    }
    const masks = v.masks.map((m) => [m[0] / v.S - 3, m[1] / v.S - top - 3, m[2] / v.S + 3, m[3] / v.S - top + 3]).filter((m) => m[3] > 0 && m[1] < h);
    const put = (x: number, y: number, c: number) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && x < w && y >= 0 && y < h) b[y * w + x] = c; };
    const ball = (cx: number, cy: number, rad: number, pick: (dx: number, dy: number) => number | null) => { for (let y = Math.max(0, Math.floor(cy - rad)); y <= Math.min(h - 1, cy + rad); y++) for (let x = Math.max(0, Math.floor(cx - rad)); x <= Math.min(w - 1, cx + rad); x++) { const dx = x - cx, dy = y - cy; if (dx * dx + dy * dy <= rad * rad) { const c = pick(dx, dy); if (c !== null) b[y * w + x] = c; } } };
    // stars drift slower than the ship, and fade out as the sky brightens
    const W = pack([240, 246, 255]), D = pack([118, 138, 172]), G = pack([255, 214, 150]);
    for (const [sx, sy, sz, par] of this.stars) {
      const y = (((sy - top * par + v.flight * v.t * 60 * par) % (h + 40)) + h + 40) % (h + 40) - 20; const a = alt(top + y), px = sx * w; if (a > 0.62 || sz < a * 0.9 || masks.some((m) => px > m[0] && px < m[2] && y > m[1] && y < m[3])) continue;
      if (sz > 0.93 && Math.sin(v.t * 2 + sx * 90) > -0.6) { const x = sx * w; put(x, y, W); put(x - 1, y, D); put(x + 1, y, D); put(x, y - 1, D); put(x, y + 1, D); } else put(sx * w, y, sz > 0.8 ? W : sz > 0.75 ? G : D);
      if (v.flight > 0.5) put(sx * w, y - 1, D);
    }
    // a cratered moon behind the nose; on phones it hangs lower, clear of the menu and the words
    const small = w < 360, R = Math.max(34, Math.min(84, w * 0.15)), mx = w - R * (small ? 0.35 : 0.62), my = (small ? 366 : R * 0.9) - top * (small ? 0.8 : 0.35), lit = pack([226, 220, 200]), mid = pack([176, 172, 164]), dark = pack([84, 92, 112]);
    if (my > -R) ball(mx, my, R, (dx, dy) => { const s = (dx * 0.75 + dy * 0.55) / R, n = BAYER[((Math.round(dy) & 3) * 4 + (Math.round(dx) & 3))] - 0.5; const cr = [[-0.3, -0.25, 0.2], [0.2, 0.15, 0.26], [-0.45, 0.35, 0.14], [0.05, -0.6, 0.12]].some(([x, y, q]) => Math.hypot(dx / R - x, dy / R - y) < q); const k = s + n * 0.5 + (cr ? 0.28 : 0); return k > 0.5 ? dark : k > 0.12 ? mid : lit; });

    // dawn: twin suns, dunes and the launch pad, all of which fall away in flight
    const gy = ground - top + v.flight * v.flight * 1400; if (gy > h + 260) { this.put(); return; }
    const sun = (x: number, y: number, rad: number, c: RGB) => ball(x, y, rad, () => pack(c));
    if (v.flight < 1) { sun(w * 0.17, gy - 46, 21, [255, 246, 214]); sun(w * 0.17 + 46, gy - 24, 13, [255, 222, 160]); }
    const dune = (base: number, amp: number, f: number, p: number, c: RGB, c2: RGB) => { const A = pack(c), B = pack(c2); for (let x = 0; x < w; x++) { const y0 = Math.round(gy + base - (Math.sin(x * f + p) * 0.6 + Math.sin(x * f * 2.3 + p * 2) * 0.25) * amp); for (let y = Math.max(0, y0); y < h; y++) b[y * w + x] = (y - y0) / 26 > BAYER[(y & 3) * 4 + (x & 3)] ? B : A; } };
    // mesas
    const M = pack([196, 98, 66]); const mq = rng(9); for (let i = 0; i < 9; i++) { const x0 = mq() * w, ww = 26 + mq() * 54, hh = 10 + mq() * 24; for (let x = Math.max(0, Math.floor(x0)); x < Math.min(w, x0 + ww); x++) { const e = Math.min(x - x0, x0 + ww - x), y0 = Math.round(gy - Math.min(hh, 3 + e * 2.4)); for (let y = Math.max(0, y0); y < Math.min(h, gy + 8); y++) b[y * w + x] = M; } }
    dune(2, 7, 0.013, 1.2, [176, 74, 52], [140, 52, 44]); dune(14, 5, 0.021, 4, [134, 50, 46], [92, 34, 40]); dune(28, 3, 0.03, 2, [78, 30, 40], [46, 20, 32]);
    this.put();
  }
  private put() { this.cv.getContext('2d')!.putImageData(this.img!, 0, 0); }
}
