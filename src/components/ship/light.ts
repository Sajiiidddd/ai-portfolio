import { BAYER, type Ctx } from './px';

/** A pool of light in a room, in the room's own coordinates. */
export interface Lamp { x: number; y: number; r: number; col: string }

const pools = new Map<string, HTMLCanvasElement>();
/** A round pool that falls off in six dithered steps, so light looks drawn rather than blurred. */
const pool = (rad: number, col: string) => {
  const key = rad + col; let p = pools.get(key); if (p) return p;
  p = document.createElement('canvas'); p.width = p.height = rad * 2; const c = p.getContext('2d')!, img = c.createImageData(rad * 2, rad * 2), n = parseInt(col.slice(1), 16);
  for (let j = 0; j < rad * 2; j++) for (let i = 0; i < rad * 2; i++) {
    const d = 1 - Math.hypot(i - rad + 0.5, j - rad + 0.5) / rad; if (d <= 0) continue;
    const v = Math.min(1, d * d * (3 - 2 * d) * 1.5), q = Math.min(1, Math.floor(v * 6 + BAYER[(j & 3) * 4 + (i & 3)]) / 6), o = (j * rad * 2 + i) * 4;
    img.data[o] = n >> 16; img.data[o + 1] = (n >> 8) & 255; img.data[o + 2] = n & 255; img.data[o + 3] = q * 255;
  }
  c.putImageData(img, 0, 0); if (pools.size > 90) pools.clear(); pools.set(key, p); return p;
};
const mix = (a: string, b: string, p: number) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = (s: number) => Math.round(((A >> s) & 255) * (1 - p) + ((B >> s) & 255) * p); return `rgb(${f(16)},${f(8)},${f(0)})`; };

/** The light in one room. `age` is how long ago the power came on, or -1 while the room is dark. */
export class Lights {
  private lit?: HTMLCanvasElement; private work?: HTMLCanvasElement; private at = '';
  private fill(cv: HTMLCanvasElement, w: number, h: number, ox: number, oy: number, lamps: Lamp[], ambient: string, age: number) {
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } const c = cv.getContext('2d')!;
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = mix('#0d0f22', ambient, age < 0 ? 0 : Math.min(1, Math.max(0, age - 0.35) / 0.9)); c.fillRect(0, 0, w, h); if (age < 0) return c;
    c.globalCompositeOperation = 'lighter';
    lamps.forEach((l, i) => { const a = age - 0.12 - i * 0.13; if (a < 0 || (a < 0.26 && Math.floor(a * 26) % 3 === 1)) return; const R = Math.round(l.r); c.drawImage(pool(R, l.col), Math.round((ox + l.x - R) / 4) * 4, Math.round((oy + l.y - R) / 4) * 4); });
    return c;
  }
  /** Multiplies the finished picture by the light that falls on it. */
  shade(c: Ctx, ox: number, oy: number, lamps: Lamp[], ambient: string, age: number, extra: Lamp[]) {
    const w = c.canvas.width, h = c.canvas.height, done = age > 0.6 + lamps.length * 0.13 + 0.9; let map: HTMLCanvasElement;
    if (done) {
      this.lit ??= document.createElement('canvas'); const key = `${w},${h},${ox},${oy},${lamps.length},${ambient}`; if (key !== this.at) { this.fill(this.lit, w, h, ox, oy, lamps, ambient, 99); this.at = key; }
      map = this.lit; if (extra.length) { this.work ??= document.createElement('canvas'); if (this.work.width !== w || this.work.height !== h) { this.work.width = w; this.work.height = h; } const k = this.work.getContext('2d')!; k.globalCompositeOperation = 'copy'; k.drawImage(this.lit, 0, 0); map = this.work; this.add(k, ox, oy, extra); }
    } else { this.work ??= document.createElement('canvas'); this.add(this.fill(this.work, w, h, ox, oy, lamps, ambient, age), ox, oy, extra); map = this.work; }
    c.save(); c.globalCompositeOperation = 'multiply'; c.drawImage(map, 0, 0); c.restore();
  }
  private add(k: Ctx, ox: number, oy: number, extra: Lamp[]) { k.globalCompositeOperation = 'lighter'; for (const l of extra) { const R = Math.round(l.r); k.drawImage(pool(R, l.col), Math.round(ox + l.x - R), Math.round(oy + l.y - R)); } }
}
