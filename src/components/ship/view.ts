import { BAYER, type Ctx, K, dither, disc, line, r, rng } from './px';

const DUSK = ['#1a1140', '#2f1856', '#541f66', '#8c2d6c', '#c64465', '#ee6a50', '#ff9e52', '#ffd07a'];
const SEA = ['#8fd6ff', '#4fa6e0', '#2f78c0', '#20539a'];
const STARS = (() => { const q = rng(4); return Array.from({ length: 170 }, () => [q(), q(), 0.3 + q()]); })();

/** A window in a room: where the glass is, and the view through it, painted once. */
export interface Win { x: number; y: number; w: number; h: number; round?: boolean; view?: HTMLCanvasElement }

/** The desert at dusk, as seen from the launch pad. */
const desert = (w: number, h: number, seed: number) => {
  const v = document.createElement('canvas'); v.width = w; v.height = h; const c = v.getContext('2d')!, n = DUSK.length - 1, q = rng(seed);
  for (let y = 0; y < h; y++) { const a = Math.min(0.999, y / (h * 0.86)) * n, i = Math.floor(a); for (let x = 0; x < w; x++) { c.fillStyle = DUSK[a - i > BAYER[(y & 3) * 4 + (x & 3)] ? i + 1 : i]; c.fillRect(x, y, 1, 1); } }
  for (let i = 0; i < w / 6; i++) r(c, q() * w, q() * h * 0.3, 1, 1, q() < 0.4 ? '#fff' : '#a99ad0');
  for (let i = 0; i < Math.max(3, w / 55); i++) { const x = q() * w, y = h * (0.25 + q() * 0.45), l = 30 + q() * 80; for (let k = 0; k < 4; k++) r(c, x + k * 5, y + k * 2, l - k * 10, 2, ['#ff9d6e', '#e0596a', '#a33a70', '#7d2d66'][k]); }
  const sx = w * (seed === 12 ? 0.72 : 0.3), sy = h * 0.8, R = Math.max(7, Math.min(24, h * 0.16)); dither(c, Math.round(sx - R * 2.4), Math.round(sy - R * 2.4), Math.round(R * 4.8), Math.round(R * 4.8), '#ffcf7a', (a, b) => 0.8 - Math.hypot(a - 0.5, b - 0.5) * 1.8); disc(c, sx, sy, R, '#fff3c4');
  const gy = Math.round(h * 0.86); for (let i = 0; i < Math.max(4, w / 40); i++) { const X = q() * w, e = 12 + q() * 30, H = 4 + q() * Math.min(22, h * 0.18); for (let k = 0; k < H; k++) { const t = e * (0.6 + (k / H) * 0.4); r(c, X - t, gy - H + k, t * 2, 1, i % 5 < 3 ? '#a83f63' : '#6a2a59'); r(c, X < sx ? X + t - 2 : X - t, gy - H + k, 2, 1, '#ff8d5e'); } }
  r(c, 0, gy, w, h - gy, '#4a1d4e'); dither(c, 0, gy, w, h - gy, '#2a1238', (_u, y) => y); r(c, 0, gy, w, 1, '#ff8f62'); for (let i = 0; i < w / 10; i++) r(c, q() * w, gy + 2 + q() * (h - gy), 3 + q() * 14, 1, q() < 0.5 ? '#7d3260' : '#1f0d2e');
  return v;
};

/** Cuts a window into a painted wall: the frame now, the glass later, because what is outside changes when she flies. */
export const cut = (c: Ctx, o: Win, seed = 12): Win => {
  const { x, y, w, h } = o;
  if (o.round) { const R = w / 2, X = x + R, Y = y + R; disc(c, X, Y, R + 6, K.ink); disc(c, X, Y, R + 5, K.boneD); disc(c, X, Y, R + 3, K.bone); disc(c, X, Y, R + 1, K.ink); for (let i = 0; i < 8; i++) r(c, X + Math.cos(i * 0.785 + 0.39) * (R + 3.6), Y + Math.sin(i * 0.785 + 0.39) * (R + 3.6), 1, 1, K.boneDD); }
  else { r(c, x - 5, y - 5, w + 10, h + 10, K.ink); r(c, x - 4, y - 4, w + 8, h + 8, K.boneD); r(c, x - 4, y - 4, w + 8, 2, K.cream); r(c, x - 2, y - 2, w + 4, h + 4, K.bone); r(c, x - 1, y - 1, w + 2, h + 2, K.ink); for (let i = 0; i < w; i += 12) { r(c, x + i, y - 3, 1, 1, K.boneDD); r(c, x + i, y + h + 2, 1, 1, K.boneDD); } }
  return { ...o, view: desert(w, h, seed) };
};

/** Looks out: the desert on the ground, stars streaking past on the way up, and the edge of the Earth from orbit. */
export const look = (c: Ctx, o: Win, flight: number, t: number, speed: number, strut = 0) => {
  const { x, y, w, h, view } = o; if (!view) return; c.save(); c.beginPath(); if (o.round) c.arc(x + w / 2, y + h / 2, w / 2, 0, 7); else c.rect(x, y, w, h); c.clip();
  if (flight > 0.02) {
    r(c, x, y, w, h, '#060a18'); dither(c, x, y, w, h, '#0d1538', (_u, v) => v * 0.8); const v = 2 + speed * 420, n = Math.min(STARS.length, (w * h) / 70);
    for (let i = 0; i < n; i++) { const s = STARS[i], Y = (s[1] * h + t * v * s[2]) % h; r(c, x + s[0] * w, y + Y, 1, 1 + speed * 14 * s[2], s[2] > 0.9 ? '#fff' : '#8ea0c4'); }
    if (flight > 0.7) { const R = Math.max(90, w * 0.5), top = y + h - Math.min(22, h * 0.3) * Math.min(1, (flight - 0.7) / 0.3), cx = x + w * 0.45; for (let X = 0; X < w; X++) { const dx = x + X - cx; if (Math.abs(dx) > R) continue; const Y = Math.round(top + R - Math.sqrt(R * R - dx * dx)); if (Y < y + h) { r(c, x + X, Y - 1, 1, 1, '#6fb4ff'); for (let k = Y; k < y + h; k++) r(c, x + X, k, 1, 1, SEA[Math.min(3, Math.floor((k - Y) / 7 + BAYER[(k & 3) * 4 + (X & 3)]))]); } } }
  }
  if (flight < 0.4) c.drawImage(view, x, y + Math.round(Math.pow(flight, 1.4) * h * 4));
  if (strut) { c.globalAlpha = 0.12; for (let i = 0; i < w + h; i += 74) line(c, x + i, y, x + i - h, y + h, '#fff', 3); c.globalAlpha = 1; } c.restore();
  if (strut) for (let X = x + w - strut; X > x + 14; X -= strut) { r(c, X - 1, y - 1, 5, h + 2, K.ink); r(c, X, y - 1, 3, h + 2, '#b49f8f'); r(c, X, y - 1, 1, h + 2, '#ffe2c0'); }
};
