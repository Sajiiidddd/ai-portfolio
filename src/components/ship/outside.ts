import { BAYER, type Blip, type Ctx, K, blip, disc, dither, drawBlip, drawCat, glow, line, r, rng, text } from './px';

/* The rocket from outside: on its pad at dusk when you arrive, and at night, waiting to go, when you reach the bottom. */
interface Mood { sky: [number, string][]; far: string[]; near: string[]; ground: string[]; white: string[]; red: string[]; metal: string[]; cloud: string[]; tower: string; rim: string; beam: string }
const DUSK: Mood = {
  sky: [[0, '#140d33'], [0.16, '#26154d'], [0.32, '#4a1f64'], [0.47, '#842c6d'], [0.6, '#c23f66'], [0.72, '#ee6a50'], [0.83, '#ff9e52'], [0.93, '#ffcf74'], [1, '#ffe39a']],
  far: ['#b34668', '#8d3566', '#ff8d5e'], near: ['#5c2355', '#42194a', '#e0604f'], ground: ['#351640', '#230f31', '#150a22'],
  white: ['#fff4da', '#ffdcae', '#eeb18c', '#b57a83', '#775081', '#493464'], red: ['#ffa674', '#f4623f', '#d23c38', '#95273f', '#5f1c46', '#3b153c'], metal: ['#ffd9b0', '#c99a94', '#8a6a84', '#5a4468', '#382b4e', '#221a38'],
  cloud: ['#ff9d6e', '#e0596a', '#a33a70'], tower: '#2b1640', rim: '#ff8f62', beam: '#ffe2a8',
};
const NIGHT: Mood = {
  sky: [[0, '#050818'], [0.2, '#080e28'], [0.4, '#0d183d'], [0.58, '#142655'], [0.74, '#20386c'], [0.86, '#375084'], [0.94, '#6a6488'], [1, '#b37a70']],
  far: ['#1d2c58', '#172349', '#3d4f86'], near: ['#101a3a', '#0b132c', '#2b3a6a'], ground: ['#0c1430', '#080d22', '#050816'],
  white: ['#fffaf0', '#dbe2f2', '#a5b3d8', '#6c7cb0', '#424f86', '#283060'], red: ['#ff9c82', '#ea5844', '#bd333b', '#822443', '#511b40', '#301436'], metal: ['#e8eefc', '#a8b6d6', '#6f7fa8', '#475580', '#2c3760', '#1a2244'],
  cloud: ['#3a4c80', '#2a3a6a', '#1d2a55'], tower: '#0f1836', rim: '#7d90cc', beam: '#dfe9ff',
};
const SPACE: [number, string][] = [[0, '#03040c'], [0.3, '#05071a'], [0.55, '#080b26'], [0.75, '#0d1234'], [0.88, '#141c48'], [1, '#1c2a5e']];

const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const sample = (st: [number, string][], a: number) => {
  let i = 0; while (i < st.length - 2 && a > st[i + 1][0]) i++;
  const f = Math.max(0, Math.min(1, (a - st[i][0]) / (st[i + 1][0] - st[i][0]))), A = rgb(st[i][1]), B = rgb(st[i + 1][1]); return A.map((v, k) => v + (B[k] - v) * f);
};
const canvas = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = Math.max(1, w); c.height = Math.max(1, h); return c; };
const bake = (w: number, h: number, f: (c: Ctx) => void) => { const b = canvas(w, h); f(b.getContext('2d')!); return b; };
/** One pixel from a light-to-dark ramp; l = 0 is the brightest. */
const tone = (c: Ctx, x: number, y: number, l: number, R: string[]) => { const n = R.length - 1; c.fillStyle = R[Math.max(0, Math.min(n, Math.floor(l * n + BAYER[(y & 3) * 4 + (x & 3)])))]; c.fillRect(x, y, 1, 1); };
const ring = (c: Ctx, cx: number, cy: number, ri: number, ro: number, col: string) => {
  c.fillStyle = col; cx = Math.round(cx); cy = Math.round(cy);
  for (let y = -Math.ceil(ro); y <= ro; y++) {
    if (y * y > ro * ro) continue; const a = Math.floor(Math.sqrt(ro * ro - y * y)), b = y * y < ri * ri ? Math.floor(Math.sqrt(ri * ri - y * y)) : -1;
    if (b < 0) c.fillRect(cx - a, cy + y, a * 2 + 1, 1); else { c.fillRect(cx - a, cy + y, a - b, 1); c.fillRect(cx + b + 1, cy + y, a - b, 1); }
  }
};

/** Windows on the hull, one per deck under the bridge, in the order you meet them. */
export const WINDOWS = ['zenius', 'samiksha', 'zendesk', 'f1', 'fun', 'earlier', 'experience', 'writing'];
interface Rocket { pic: HTMLCanvasElement; w: number; cx: number; h: number; port: { x: number; y: number; r: number }; wins: [number, number][]; bells: number[]; mouth: number; hatch: { x: number; y: number } }
const reach = (s: Rocket) => Math.round(s.w * 2.2); /* half the width of the launch pad */

function rocket(H: number, M: Mood): Rocket {
  const w = Math.round(H * 0.175), spread = Math.round(w * 0.72), W = (w + spread + 4) * 2, cx = W / 2, y0 = 14, yb = Math.round(H * 0.865), len = yb - y0, u = (y: number) => (y - y0) / len;
  const f = (y: number) => { const a = u(y); return a < 0.4 ? w * (1 - Math.pow(1 - a / 0.4, 1.95)) : a > 0.84 ? w * (1 - Math.pow((a - 0.84) / 0.16, 2) * 0.16) : w; };
  const port = { x: cx, y: Math.round(y0 + len * 0.325), r: Math.max(7, Math.round(w * 0.31)) }, wins: [number, number][] = [], gap = len * 0.069;
  for (let i = 0; i < 4; i++) for (const d of [-1, 1]) wins.push([cx + d * Math.round(w * 0.33), Math.round(y0 + len * 0.545 + i * gap)]);
  const bells = [cx - w * 0.5, cx, cx + w * 0.5].map(Math.round);
  const pic = bake(W, H, (c) => {
    const body = (x: number, y: number, h: number, R: string[], add = 0) => { const v = (x + 0.5 - cx) / h, lum = -v * 0.7 + Math.sqrt(Math.max(0, 1 - v * v)) * 0.62; tone(c, x, y, Math.max(0, 1 - (lum + 0.4) / 1.3) + add - (v > 0.9 ? 0.14 : 0), R); };
    bells.forEach((X) => { // engine bells
      const n = H - yb - 7, top = yb - 1;
      for (let y = 0; y < n; y++) { const h = Math.round(w * 0.1 + Math.pow(y / n, 0.6) * w * 0.16); r(c, X - h - 1, top + y, h * 2 + 2, 1, K.ink); for (let x = X - h; x < X + h; x++) tone(c, x, top + y, 0.5 + ((x + 0.5 - X) / h) * 0.55 + (y % 4 === 0 ? 0.12 : 0), M.metal); }
      r(c, X - w * 0.26 - 1, top + n, w * 0.52 + 2, 1, K.ink);
    });
    for (const d of [-1, 1]) { // side fins
      const yt = Math.round(yb - len * 0.25), n = H - yt;
      for (let y = yt; y < H; y++) {
        const v = (y - yt) / n, out = Math.round(f(Math.min(y, yb - 1)) * 0.96 + Math.pow(v, 1.5) * spread), inn = y < yb - 4 ? f(y) - 3 : w * 0.8 + Math.pow((y - yb + 4) / (H - yb + 4), 1.1) * spread * 0.66;
        for (let k = Math.round(inn); k <= out; k++) { const x = d > 0 ? cx + k - 1 : cx - k; if (k >= out - 1 || y === H - 1 || (y > yb - 4 && k <= inn + 1)) r(c, x, y, 1, 1, K.ink); else tone(c, x, y, (d > 0 ? 0.68 : 0.16) + (k / out - 0.7) * (d > 0 ? 0.7 : -0.5) + (v > 0.86 ? 0.1 : 0), v > 0.84 && v < 0.93 ? M.white : M.red); }
      }
    }
    for (let y = y0; y < yb; y++) { // hull
      const h = Math.round(f(y)), a = u(y); if (h < 1) { r(c, cx - 1, y, 2, 1, K.ink); continue; }
      r(c, cx - h - 1, y, h * 2 + 2, 1, K.ink);
      const red = a < 0.165 || (a > 0.455 && a < 0.475) || (a > 0.875 && a < 0.925), seam = [0.168, 0.43, 0.5, 0.86, 0.94].some((s) => Math.abs(a - s) < 0.7 / len);
      for (let x = cx - h; x < cx + h; x++) body(x, y, h, red ? M.red : M.white, seam ? 0.22 : 0);
    }
    r(c, cx - f(yb - 1) - 1, yb - 1, f(yb - 1) * 2 + 2, 1, K.ink);
    for (const a of [0.19, 0.445, 0.515, 0.95]) { const y = Math.round(y0 + len * a), h = f(y); for (let x = -h + 4; x < h - 3; x += 6) body(cx + Math.round(x), y, h, M.white, 0.42); }
    r(c, cx - 1, 2, 2, 16, K.ink); r(c, cx, 3, 1, 14, M.white[1]); r(c, cx - 3, 7, 7, 1, K.ink); // antenna
    { // her name, after the airport code of the city she was built in
      const big = w > 30, k = big ? 2 : 1, y = Math.round(y0 + len * 0.838) - 2 - k * 3, x = cx - 12 * k + 1, tmp = bake(24, 5, (q) => text(q, big ? 'P Q-01' : 'PNQ-01', 0, 0, M.red[2]));
      c.imageSmoothingEnabled = false; c.drawImage(tmp, x, y, 24 * k, 5 * k); if (big) { r(c, x + 8, y, 2, 10, M.red[2]); r(c, x + 12, y, 2, 10, M.red[2]); line(c, x + 9, y + 1, x + 12, y + 7, M.red[2], 2); }
    }
    for (let y = Math.round(yb - len * 0.1); y < H - 3; y++) { const v = (y - (yb - len * 0.1)) / (H - 3 - yb + len * 0.1), h = v < 0.12 ? 1 : 2; r(c, cx - h - 1, y, h * 2 + 2, 1, K.ink); r(c, cx - h, y, h, 1, M.red[1]); r(c, cx, y, h, 1, M.red[3]); }
    wins.forEach(([x, y]) => { r(c, x - 5, y - 5, 10, 11, K.ink); r(c, x - 6, y - 4, 12, 9, K.ink); r(c, x - 5, y - 4, 10, 9, M.white[1]); r(c, x - 4, y - 4, 8, 9, M.white[3]); r(c, x - 4, y - 3, 8, 7, K.ink); });
    ring(c, port.x, port.y, 0, port.r + 4, K.ink);
    for (let y = -port.r - 3; y <= port.r + 3; y++) for (let x = -port.r - 3; x <= port.r + 3; x++) { const d = Math.hypot(x, y); if (d <= port.r + 3 && d > port.r) tone(c, port.x + x, port.y + y, 0.42 + (x + y) / (port.r * 3.4), M.white); }
    ring(c, port.x, port.y, 0, port.r, K.ink);
    for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.39; r(c, port.x + Math.cos(a) * (port.r + 2), port.y + Math.sin(a) * (port.r + 2), 1, 1, M.white[4]); }
  });
  return { pic, w, cx, h: H, port, wins, bells, mouth: H - 7, hatch: { x: cx + w - 2, y: Math.round(y0 + len * 0.69) } };
}

interface Puff { x: number; y: number; vx: number; vy: number; r: number; t: number; life: number; hot: boolean }
export class Outside {
  w = 0; h = 0; t = 0; private sky!: HTMLCanvasElement; private cloud!: HTMLCanvasElement; private far!: HTMLCanvasElement; private land!: HTMLCanvasElement; private front!: HTMLCanvasElement; private ship!: Rocket; private world!: HTMLCanvasElement; private img?: ImageData; private moon = { x: 0, y: 0, r: 0 };
  private rx = 0; private ry = 0; private gy = 0; private M: Mood; private puffs: Puff[] = []; private stars: [number, number, number][] = [];
  private crew: Blip[] = [blip('Torch', 0, 0, { hat: 'hard' }), blip('Docky', 0, 0), blip('Kube', 0, 0, { hat: 'cap', pose: 'cheer', mood: 'happy' }), blip('Dot', 0, 0)];
  /** Which decks have been visited: their windows are lit. */
  awake = new Set<string>(); pointer = 0; private lean = 0;
  constructor(private night: boolean) { this.M = night ? NIGHT : DUSK; const q = rng(night ? 91 : 17); for (let i = 0; i < 420; i++) this.stars.push([q(), q(), q()]); }

  size(w: number, h: number) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h;
    const M = this.M, small = w < 340, gy = this.gy = Math.round(h * (small ? 0.9 : 0.885)), H = Math.round(Math.max(130, Math.min(small ? h * 0.52 : h * 0.85, 340)));
    this.ship = rocket(H, M); const px = Math.round(w * (small ? 0.5 : 0.705)), sunX = w * (small ? 0.16 : 0.475), q = rng(this.night ? 8 : 23);
    this.rx = px - this.ship.cx; this.ry = gy - 5 - H; this.world = canvas(w, h); this.img = this.moonPic = undefined;
    this.sky = bake(w, h, (c) => { this.paintSky(c, sunX, small); });
    this.cloud = bake(w + 60, h, (c) => {
      for (let i = 0; i < (this.night ? 5 : 11); i++) {
        const y = Math.round(gy * (0.3 + q() * 0.55)), x = q() * (w + 60), l = 40 + q() * 110, rows = 3 + Math.floor(q() * 4);
        for (let k = 0; k < rows; k++) { const ll = Math.round(l * (1 - Math.abs(k - rows * 0.6) / rows) * (0.7 + q() * 0.4)), X = Math.round(x - ll / 2 + (q() - 0.5) * 18), col = M.cloud[Math.min(2, Math.floor((k / rows) * 3))]; r(c, X, y + k * 2, ll, 2, col); dither(c, X - 12, y + k * 2, 12, 2, col, (a) => a); dither(c, X + ll, y + k * 2, 12, 2, col, (a) => 1 - a); }
      }
    });
    const mesas = (c: Ctx, n: number, lo: number, hi: number, C: string[], foot: number) => {
      for (let i = 0; i < n; i++) {
        const X = q() * (w + 40) - 20, half = 16 + q() * 34, H2 = lo + q() * (hi - lo), top = half * (0.4 + q() * 0.4);
        for (let y = 0; y < H2; y++) {
          const v = y / H2, e = top + (half - top) * (v < 0.35 ? v * 0.5 : 0.18 + Math.pow((v - 0.35) / 0.65, 1.3) * 1.5), Y = Math.round(gy - H2 + y), x0 = Math.round(X - e), x1 = Math.round(X + e), lit = X < sunX;
          r(c, x0, Y, x1 - x0, 1, C[0]); if (y % 6 === 4) r(c, x0 + 2, Y, x1 - x0 - 4, 1, C[1]);
          for (let k = 0; k < e * 0.5; k++) { const x = lit ? x1 - k - 1 : x0 + k; if (1 - k / (e * 0.5) > BAYER[(Y & 3) * 4 + (x & 3)] * 1.5 + 0.15) r(c, x, Y, 1, 1, C[2]); }
        }
      }
      r(c, 0, gy - foot, w, foot + 2, C[0]);
    };
    this.far = bake(w, h, (c) => { mesas(c, small ? 4 : 8, 16, 46, M.far, 4); mesas(c, small ? 3 : 6, 8, 24, M.near, 3); });
    this.land = bake(w, h, (c) => { this.paintLand(c, px, q); });
    this.front = bake(w + 20, h, (c) => { // dark shapes right in front of the camera
      const C = M.ground[2]; for (let x = 0; x < w + 20; x++) { const y = Math.round(h - 7 - Math.sin(x * 0.021 + 1) * 4 - Math.sin(x * 0.06) * 2); r(c, x, y, 1, h - y, C); }
      const cactus = (X: number, Y: number, s: number) => { r(c, X, Y - 34 * s, 5 * s, 34 * s, C); r(c, X - 8 * s, Y - 24 * s, 4 * s, 10 * s, C); r(c, X - 8 * s, Y - 16 * s, 8 * s, 4 * s, C); r(c, X + 9 * s, Y - 28 * s, 4 * s, 12 * s, C); r(c, X + 4 * s, Y - 19 * s, 8 * s, 4 * s, C); r(c, X + (X < sunX ? 5 * s - 1 : 0), Y - 33 * s, 1, 14 * s, M.rim); };
      if (small) cactus(w * 0.9, h - 6, 1); else { cactus(w * 0.425, h - 6, 1); cactus(w * 0.965, h - 4, 1.3); }
      for (let x = 4; x < w * 0.3; x += 22) { r(c, x, h - 27, 2, 24, C); for (const k of [0, 7, 14]) for (let i = 0; i < 22; i++) r(c, x + i, h - 25 + k + Math.sin((i / 22) * Math.PI) * 2, 1, 1, C); }
    });
    const [a, b, k, d] = this.crew, pad = reach(this.ship); a.y = b.y = d.y = gy; a.x = px - pad - 20; b.x = px - pad - 60; k.x = px + this.ship.w + 8; k.y = this.ry + this.ship.hatch.y + 6; d.x = px + this.ship.w * 2.4 + 26; d.dir = -1;
  }
  private paintSky(c: Ctx, sunX: number, small: boolean) {
    const { w, h, gy, M } = this, img = c.createImageData(w, h), lv = 26;
    for (let y = 0; y < h; y++) { const a = Math.min(1, y / gy) * lv, n = Math.floor(a), lo = sample(M.sky, n / lv), hi = sample(M.sky, Math.min(1, (n + 1) / lv)); for (let x = 0; x < w; x++) { const C = a - n > BAYER[(y & 3) * 4 + (x & 3)] ? hi : lo, o = (y * w + x) * 4; img.data[o] = C[0]; img.data[o + 1] = C[1]; img.data[o + 2] = C[2]; img.data[o + 3] = 255; } }
    c.putImageData(img, 0, 0);
    if (!this.night) {
      const R = small ? 24 : 30, sy = gy - R * 0.72, halo = (k: number, col: string, a: number, b: number) => { const n = Math.round(R * k); dither(c, Math.round(sunX - n), Math.round(sy - n), n * 2, n * 2, col, (u, v) => a - Math.hypot(u - 0.5, v - 0.5) * b); };
      halo(3, '#ffb75e', 0.62, 1.5); halo(1.7, '#ffd98a', 0.95, 2); disc(c, sunX, sy, R, '#fff3c4'); disc(c, sunX, sy, R - 4, '#fffbe6'); return;
    }
    this.moon = { x: Math.round(small ? w * 0.82 : w * 0.46), y: Math.round(small ? h * 0.3 : h * 0.2), r: small ? 20 : 26 };
  }
  private moonPic?: HTMLCanvasElement;
  private drawMoon(c: Ctx, dy: number) {
    const { x: mx, y, r: R } = this.moon, my = Math.round(y + dy), craters = [[-0.3, -0.25, 0.22], [0.25, 0.1, 0.28], [-0.4, 0.4, 0.15], [0.1, -0.62, 0.13]]; if (!R) return;
    this.moonPic ??= bake(R * 2 + 1, R * 2 + 1, (k) => { for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) if (x * x + y * y <= R * R) tone(k, R + x, R + y, 0.1 + ((x * 0.7 + y * 0.5) / R) * 0.42 + (craters.some(([a, b, q]) => Math.hypot(x / R - a, y / R - b) < q) ? 0.2 : 0), ['#fffbe8', '#e9e4d0', '#bcbcc8', '#7f88a8', '#4b5680']); });
    glow(c, mx, my, R * 2 + 8, '#8fa5e0', 0.3); c.drawImage(this.moonPic, mx - R, my - R);
  }
  private paintLand(c: Ctx, px: number, q: () => number) {
    const { w, h, gy, M, ship: s } = this; r(c, 0, gy, w, h - gy, M.ground[0]); dither(c, 0, gy, w, h - gy, M.ground[1], (_u, v) => v * 1.6); dither(c, 0, gy, w, h - gy, M.ground[2], (_u, v) => v * 1.5 - 0.5); r(c, 0, gy, w, 1, M.rim);
    for (let i = 0; i < 60; i++) { const y = gy + 3 + q() * (h - gy); r(c, q() * w, y, 3 + q() * 12, 1, q() < 0.4 ? M.near[2] : M.ground[2]); }
    const mid = this.ry + s.h * 0.45; // flood lights
    for (const d of [-1, 1]) {
      const X = px + d * (s.w * 2.5), Y = gy - 5, tx = px + d * s.w * 0.2 - X, ty = mid - Y, l = Math.hypot(tx, ty), ux = tx / l, uy = ty / l;
      for (let YY = Math.round(mid - 24); YY < Y; YY++) for (let XX = Math.round(Math.min(X, X + tx) - 24); XX < Math.max(X, X + tx) + 24; XX++) { const a = (XX - X) * ux + (YY - Y) * uy, b = Math.abs((XX - X) * uy - (YY - Y) * ux), u = a / l; if (u < 0.01 || u > 1.15) continue; const sp = 2 + u * 17; if (b < sp && (1.15 - u) * 0.36 * (1 - (b / sp) * 0.55) > BAYER[(YY & 3) * 4 + (XX & 3)]) r(c, XX, YY, 1, 1, M.beam); }
      r(c, X - 5, gy - 7, 10, 7, K.ink); r(c, X - 4, gy - 6, 8, 3, '#fffbe6'); glow(c, X, gy - 5, 14, M.beam, 0.6);
    }
    const gx = px + s.w + 15, gt = Math.round(this.ry + s.h * 0.12), wT = 22, beam = (x: number, y: number, a: number, b: number) => r(c, x, y, a, b, M.tower); // gantry
    for (let y = gt; y < gy; y += wT) { const n = Math.min(wT, gy - y); line(c, gx, y, gx + wT, y + n, M.tower, 1); line(c, gx + wT, y, gx, y + n, M.tower, 1); beam(gx - 3, y, wT + 8, 2); r(c, gx - 3, y, wT + 8, 1, M.rim); }
    for (const x of [gx - 1, gx + wT]) { beam(x, gt - 4, 3, gy - gt + 4); r(c, x, gt - 4, 1, gy - gt + 4, M.rim); }
    beam(gx - 24, gt - 8, wT + 52, 4); r(c, gx - 24, gt - 8, wT + 52, 1, M.rim); line(c, gx + wT / 2, gt - 22, gx - 24, gt - 8, M.tower); line(c, gx + wT / 2, gt - 22, gx + wT + 27, gt - 8, M.tower); beam(gx + wT / 2 - 1, gt - 24, 3, 18); beam(gx - 20, gt - 4, 1, 15); beam(gx - 22, gt + 11, 5, 4);
    const ax = this.rx + s.hatch.x, ay = this.ry + s.hatch.y; beam(ax, ay + 6, gx - ax, 4); r(c, ax, ay + 6, gx - ax, 1, M.rim); beam(ax + 1, ay, 1, 6); for (let x = ax; x < gx; x += 3) beam(x, ay - 1, 2, 1);
    const pw = reach(s); r(c, px - pw, gy - 5, pw * 2, 8, K.ink); r(c, px - pw + 1, gy - 4, pw * 2 - 2, 6, M.metal[3]); r(c, px - pw + 1, gy - 4, pw * 2 - 2, 1, M.metal[0]); for (let x = -pw + 2; x < pw - 6; x += 10) for (let k = 0; k < 3; k++) r(c, px + x + k, gy - 2 + k, 4, 1, K.amber);
    ([[0, 0, '#b8492f'], [14, 0, '#3f7f73'], [7, 11, '#d98a2b']] as [number, number, string][]).forEach(([a, b, col]) => { const X = px - pw - 42 + a, Y = gy - 12 - b; r(c, X, Y, 13, 12, K.ink); r(c, X + 1, Y + 1, 11, 10, col); r(c, X + 1, Y + 1, 11, 1, M.rim); r(c, X + 1, Y + 8, 11, 3, 'rgba(10,5,30,.4)'); r(c, X + 4, Y + 4, 5, 3, K.cream); });
  }

  tick(dt: number, power: number, flight: number) {
    this.t += dt; this.lean += (this.pointer - this.lean) * Math.min(1, dt * 3); const { gy, ship: s } = this, px = this.rx + s.cx, a = px - reach(s) - 30, z = px - s.w - 8;
    [this.crew[0], this.crew[1]].forEach((b, i) => { const per = 17, u = ((this.t + i * 8.2) % per) / per, out = u < 0.5, p = out ? u * 2 : 2 - u * 2, x = a + (z - a) * Math.min(1, Math.max(0, p * 1.16 - 0.08)), m = Math.abs(x - b.x) > 0.01; b.moving = m; b.dir = out ? 1 : -1; if (m) b.step += dt * 0.9; b.x = x; b.load = out && p > 0.07 ? [['#4aa3ff', '#ffd23f'][i]] : []; b.mood = power > 0 ? 'wow' : 'ok'; });
    if (Math.random() < dt * 3 && flight < 0.05) this.puffs.push({ x: px + (Math.random() - 0.5) * s.w * 1.6, y: gy - 6, vx: (Math.random() - 0.7) * 10, vy: -5 - Math.random() * 7, r: 2 + Math.random() * 2, t: 0, life: 2.4, hot: false });
    if (power > 0.15 && flight < 0.22) for (let i = 0; i < 5; i++) { const d = Math.random() < 0.5 ? -1 : 1; this.puffs.push({ x: px + (Math.random() - 0.5) * s.w, y: gy - 4 - Math.random() * 5, vx: d * (26 + Math.random() * 90) * power, vy: -3 - Math.random() * 16, r: 5 + Math.random() * 6, t: 0, life: 2.6 + Math.random() * 1.6, hot: true }); }
    this.puffs = this.puffs.filter((p) => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 0.6; p.r += dt * (p.hot ? 8 : 2.4); return p.t < p.life; }); if (this.puffs.length > 420) this.puffs.splice(0, this.puffs.length - 420);
  }
  private smoke(c: Ctx, hot: boolean, dy: number) {
    for (const p of this.puffs) {
      if (p.hot !== hot) continue; const u = p.t / p.life, cols = hot ? (u < 0.12 ? ['#ffe9b0', '#ff9a4a'] : u < 0.5 ? ['#f2d9c4', '#b98f95'] : ['#a9a3bd', '#6a6a94']) : this.night ? ['#7f8fc0', '#5a6a9c'] : ['#ffc9a0', '#d97f7a'];
      const R = p.r * (1 - u * u * 0.4), x = Math.round(p.x), y = Math.round(p.y + dy); if (y - R > this.h) continue; c.globalAlpha = hot ? Math.min(1, (1 - u) * 1.6) : (1 - u) * 0.7; disc(c, x + 1, y + 1, R, cols[1]); disc(c, x - R * 0.16, y - R * 0.2, R * 0.74, cols[0]);
    }
    c.globalAlpha = 1;
  }
  private lights(c: Ctx, ox: number, oy: number) {
    this.ship.wins.forEach(([x, y], i) => {
      const lit = this.awake.has(WINDOWS[i]); r(c, ox + x - 3, oy + y - 2, 6, 5, lit ? '#ffd884' : this.night ? '#1b2347' : '#33204e');
      if (lit) { r(c, ox + x - 3, oy + y - 2, 6, 1, '#fff6d8'); glow(c, ox + x, oy + y, 11, '#ffc04d', 0.55); } else r(c, ox + x - 3, oy + y - 2, 2, 1, this.night ? '#4a5690' : '#8a5a86');
    });
  }
  /** The bridge window, with someone in it. */
  private glass(c: Ctx, x: number, y: number, rad: number) {
    disc(c, x, y, rad, '#ffcf7a'); c.save(); c.beginPath(); c.arc(x + 0.5, y + 0.5, rad, 0, 7); c.clip(); r(c, x - rad, y + rad * 0.45, rad * 2 + 1, rad, '#d98a3f');
    const k = Math.floor(this.t * 5) % 2, B = Math.round(y + rad); r(c, x - 4, B - 13, 8, 4, '#1a1210'); r(c, x - 5, B - 11, 10, 4, '#1a1210'); r(c, x - 3, B - 10, 6, 5, '#cf9367'); r(c, x - 2, B - 8, 1, 1, '#14100e'); r(c, x + 1, B - 8, 1, 1, '#14100e'); r(c, x - 3, B - 6, 6, 2, '#2b1d17'); r(c, x - 5, B - 4, 10, 5, '#5d7d46'); r(c, x + 5 + k, B - 11, 2, 5, '#cf9367');
    c.restore(); r(c, x - rad * 0.6, y - rad * 0.6, 3, 1, '#fffbe6'); r(c, x - rad * 0.6, y - rad * 0.6, 1, 3, '#fffbe6');
  }
  private people(c: Ctx, dy: number) { c.save(); c.translate(0, dy); this.crew.forEach((b) => drawBlip(c, b, this.t, { x: this.rx + this.ship.cx, y: this.ry })); drawCat(c, this.rx + this.ship.cx - reach(this.ship) - 28, this.gy - 23, this.t, 'sit', 1); c.restore(); }
  private beacons(c: Ctx, dy: number) {
    const gx = this.rx + this.ship.cx + this.ship.w + 26, gt = Math.round(this.ry + this.ship.h * 0.12); if (Math.floor(this.t * 1.1) % 2) { r(c, gx - 1, gt - 26 + dy, 3, 2, '#ff5a48'); glow(c, gx, gt - 25 + dy, 12, '#ff5a48', 0.7); }
    for (let y = gt + 22; y < this.gy - 8; y += 22) { r(c, gx - 14, y - 3 + dy, 2, 2, '#ffe08a'); glow(c, gx - 13, y - 2 + dy, 7, '#ffc04d', 0.5); }
  }
  private twinkle(c: Ctx, below: number, drift = 0, many = 1) {
    const { w, h } = this; this.stars.forEach(([x, y, z], i) => {
      if (i > this.stars.length * many) return; const Y = Math.round((y * h * 1.1 + drift * (0.3 + z)) % (h * 1.1)); if (Y > below * (0.4 + z * 0.8)) return; const X = Math.round(x * w);
      if (z > 0.94 && Math.sin(this.t * (1 + z * 2) + i) > -0.5) { r(c, X - 1, Y, 3, 1, '#8ea4d6'); r(c, X, Y - 1, 1, 3, '#8ea4d6'); r(c, X, Y, 1, 1, '#fff'); } else r(c, X, Y, 1, 1, z > 0.8 ? '#fff' : z > 0.5 ? '#b9c6ea' : '#6d7bb0');
    });
  }

  /** Seen from the ground, and then, as p goes from 0 to 1, flying in through the bridge window. The hole is transparent, so the room behind shows through. */
  arrive(c: Ctx, p: number) {
    const { w, h, ship: s } = this, fx = this.rx + s.port.x, fy = this.ry + s.port.y, max = (Math.hypot(w, h) / 2 + 24) / s.port.r, z = Math.exp(Math.log(max) * Math.pow(p, 1.3)), m = Math.min(1, p * 1.6), e = m * m * (3 - 2 * m), sx = fx + (w / 2 - fx) * e, sy = fy + (h / 2 - fy) * e, L = this.lean;
    c.imageSmoothingEnabled = false; const put = (cv: HTMLCanvasElement, k: number, shift = 0) => { const q = 1 + (z - 1) * k; c.drawImage(cv, Math.round(fx + (sx - fx) * k - fx * q + shift), Math.round(fy + (sy - fy) * k - fy * q), Math.round(cv.width * q), Math.round(cv.height * q)); };
    if (z < 30) { put(this.sky, 0); if (p < 0.5) this.twinkle(c, h * 0.42); put(this.cloud, 0.1, Math.round(-30 - L * 5 + Math.sin(this.t * 0.03) * 12)); put(this.far, 0.24, Math.round(-L * 3)); }
    const W = this.world.getContext('2d')!; W.clearRect(0, 0, w, h); W.drawImage(this.land, 0, 0); this.beacons(W, 0); this.smoke(W, false, 0); W.drawImage(s.pic, this.rx, this.ry); this.lights(W, this.rx, this.ry); this.glass(W, fx, fy, s.port.r - 1); this.people(W, 0);
    put(this.world, 1); if (p < 0.4) put(this.front, 1.5, Math.round(-10 - L * 7));
    if (z > 1.02) {
      const R = s.port.r * z, T = Math.max(3, 3.4 * z), M = this.M.white; c.save(); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = Math.min(1, (z - 1.02) / 0.7); disc(c, sx, sy, R, '#000'); c.restore();
      ring(c, sx, sy, R - 1, R + T * 0.22, K.ink); ring(c, sx, sy, R + T * 0.22, R + T * 0.5, M[3]); ring(c, sx, sy, R + T * 0.5, R + T * 0.86, M[1]); ring(c, sx, sy, R + T * 0.86, R + T * 0.96, M[0]); ring(c, sx, sy, R + T * 0.96, R + T * 1.2, K.ink);
      for (let i = 0; i < 12 && z < 14; i++) { const a = i * 0.5236 + 0.26, q = Math.max(1, Math.round(z * 0.5)); r(c, sx + Math.cos(a) * (R + T * 0.68) - q / 2, sy + Math.sin(a) * (R + T * 0.68) - q / 2, q, q, M[4]); }
    }
  }

  /** On the pad at night, then up: flight 0 is the ground, 1 is orbit. */
  depart(c: Ctx, f: number, power: number) {
    const { w, h, ship: s } = this, fall = Math.round(Math.pow(f, 1.7) * h * 5), L = this.lean; c.imageSmoothingEnabled = false;
    if (f <= 0) c.drawImage(this.sky, 0, 0);
    else {
      this.img ??= c.createImageData(w, h); const d = this.img.data, k = Math.min(1, f * 1.5), lv = 26, at = (n: number) => { const A = sample(this.M.sky, Math.min(1, n / lv)), B = sample(SPACE, Math.min(1, n / lv)); return A.map((v, i) => v + (B[i] - v) * k); };
      for (let y = 0; y < h; y++) { const a = Math.min(1, Math.max(0, y / this.gy - f * 0.4)) * lv, n = Math.floor(a), lo = at(n), hi = at(n + 1); for (let x = 0; x < w; x++) { const C = a - n > BAYER[(y & 3) * 4 + (x & 3)] ? hi : lo, o = (y * w + x) * 4; d[o] = C[0]; d[o + 1] = C[1]; d[o + 2] = C[2]; d[o + 3] = 255; } } c.putImageData(this.img, 0, 0);
    }
    this.twinkle(c, h * (0.55 + f * 2), f * h * 1.2 + (f >= 1 ? this.t * 2 : 0), 0.45 + f * 0.55); this.drawMoon(c, f * h * 0.06);
    if (f > 0.3) this.earth(c, Math.min(1, (f - 0.3) / 0.7));
    if (f < 0.75) { c.globalAlpha = 1 - f; c.drawImage(this.cloud, Math.round(-30 - L * 5), Math.round(fall * 0.5)); c.globalAlpha = 1; c.drawImage(this.far, Math.round(-L * 3), Math.round(fall * 0.45)); }
    if (f > 0.04 && f < 0.7) { c.globalAlpha = 0.5 * Math.sin((f / 0.7) * Math.PI); for (let i = 0; i < 9; i++) { const y = ((i * 0.37 + f * 5.4 + i * i * 0.11) % 1.5) * h - h * 0.25, x = ((i * 0.31) % 1) * w; for (let k = 0; k < 4; k++) r(c, x + k * 5 - 40, y + k * 3, 90 - k * 12, 3, ['#c6d2f2', '#93a5d6', '#6a7cb4', '#4b5c94'][k]); } c.globalAlpha = 1; }
    if (fall < h) { c.drawImage(this.land, 0, fall); this.beacons(c, fall); }
    const cx = this.rx + s.cx; if (power > 0.1 && fall < h) glow(c, cx, this.gy + fall, Math.round((s.w * 2 + Math.sin(this.t * 30) * 4) / 4) * 8, '#ff8a3c', 0.5 * power);
    this.smoke(c, false, fall); if (fall < h * 1.4) this.smoke(c, true, fall);
    // the ship itself: lifts off, drifts to the middle of the sky and leans into its orbit
    const e = f * f * (3 - 2 * f), up = -Math.sin(Math.min(1, f * 1.4) * Math.PI * 0.5) * h * 0.1 * (1 - e), oy = this.ry + s.h / 2 + up + (h * 0.47 - this.ry - s.h / 2) * e + Math.sin(this.t * 0.8) * 2 * e, tilt = 0.42 * Math.pow(f, 3), X = -s.cx, Y = -Math.round(s.h / 2);
    c.save(); c.translate(Math.round(cx), Math.round(oy)); if (tilt > 0.005) c.rotate(tilt);
    if (power > 0) this.burn(c, X, Y + s.mouth - 2, power); c.drawImage(s.pic, X, Y); this.lights(c, X, Y); this.glass(c, X + s.port.x, Y + s.port.y, s.port.r - 1); c.restore();
    if (fall < h) { this.people(c, fall); if (power > 0.1 && f < 0.1) this.smoke(c, true, fall + 6); c.drawImage(this.front, Math.round(-10 - L * 7), Math.round(fall * 1.3)); }
  }
  private burn(c: Ctx, X: number, Y: number, power: number) {
    const s = this.ship, half = Math.floor(s.w * 0.25);
    s.bells.forEach((b, k) => { for (let x = -half; x <= half; x++) { const u = 1 - (x / (half + 1)) ** 2, n = Math.sin(x * 0.9 + this.t * 27 + k * 2) * 0.5 + Math.sin(x * 0.4 - this.t * 19) * 0.5, l = power * u * (s.h * 0.34 + n * 14); r(c, X + b + x, Y, 1, l, '#d9412b'); r(c, X + b + x, Y, 1, l * 0.78, '#ff8a2e'); r(c, X + b + x, Y, 1, l * 0.52, '#ffd98a'); r(c, X + b + x, Y, 1, l * 0.26, '#fffdf0'); } });
    glow(c, X + s.cx, Y + 14, 48, '#ff9a4a', 0.5 * power);
  }
  private earth(c: Ctx, p: number) {
    const { w, h } = this, R = Math.round(w * 1.05), cx = w * 0.36, top = h + 30 - p * p * (3 - 2 * p) * h * 0.3, cy = top + R, C = ['#8fd6ff', '#4fa6e0', '#2f78c0', '#20539a', '#173a74'];
    for (let x = 0; x < w; x++) {
      const dx = x - cx, y0 = Math.round(cy - Math.sqrt(Math.max(0, R * R - dx * dx))); for (let k = 5; k > 0; k--) if (k * 0.16 < 1 - BAYER[((y0 - k) & 3) * 4 + (x & 3)] * 0.9) r(c, x, y0 - k, 1, 1, k > 3 ? '#27407e' : '#4f86cc');
      for (let y = Math.max(0, y0); y < h; y++) { const d = (y - y0) / 46, n = Math.sin(x * 0.043 + Math.sin(y * 0.19 + x * 0.021) * 1.9 + this.t * 0.06) + Math.sin(x * 0.017 - y * 0.12 + Math.sin(x * 0.06 + y * 0.1) * 1.3 + this.t * 0.04) + Math.sin(x * 0.17 + y * 0.43) * 0.45, b = BAYER[(y & 3) * 4 + (x & 3)]; c.fillStyle = n > 1.25 + b * 0.5 ? '#eef6ff' : n < -1.35 - b * 0.4 ? '#5fa06a' : C[Math.min(4, Math.floor(d * 4 + b))]; c.fillRect(x, y, 1, 1); }
    }
  }
}
