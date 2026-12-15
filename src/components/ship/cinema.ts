/* eslint-disable @typescript-eslint/no-this-alias -- crew scripts are generators, which cannot be arrow functions */
import { EARLIER } from './data';
import { type Co, type Ctx, CREW, blip, K, disc, dither, glow, r, text, tw, wait } from './px';
import { popcorn, rope } from './props';
import { Scene, light, room } from './scene';

/* ===== The cinema: the crew watches the real demo videos, shrunk to the ship's own pixels ===== */
export class Cinema extends Scene {
  video: HTMLVideoElement | null = null; title = 0;
  private seats = [['Grub', 62], ['Query', 88], ['Torch', 120], ['Snooze', 152], ['Emcee', 178]] as [keyof typeof CREW, number][];
  private corn: { x: number; y: number; vx: number; vy: number }[] = []; private swap = 1;
  constructor() { super(156); this.ambient = '#8476ac'; const s = this, dot = blip('Dot', 20, 148, { hat: 'cap' }); this.blips = [dot]; this.stroll(dot, () => (s.ext > 90 ? -60 : 12), () => 40, 26); this.run((function* (): Co { for (;;) { yield* wait(2 + Math.random() * 4); for (let i = 0; i < 4; i++) s.corn.push({ x: 66 + i, y: 120, vx: -8 + Math.random() * 30, vy: -46 - Math.random() * 20 }); } })()); }
  show(i: number) { this.title = i; this.swap = this.still ? 1 : 0; }
  paint(c: Ctx) {
    const L = -room.ext, T = -room.up, wide = 240 - L; r(c, L, T, wide, 156 - T, '#4a1a28'); dither(c, L, T, wide, 156 - T, '#2c0d18', (_u, v) => 0.1 + v * 0.7); for (let x = Math.ceil(L / 26) * 26; x < 240; x += 26) { r(c, x, T, 2, 112 - T, '#5f2436'); for (let y = 6 - Math.floor(room.up / 24) * 24; y < 104; y += 24) { r(c, x + 13, y, 2, 6, '#7a3a44'); r(c, x + 11, y + 2, 6, 2, '#7a3a44'); } } r(c, L, T, wide, 3, K.ink);
    if (T < -12) { r(c, 42, T + 3, 156, 9 - T, '#8f1c28'); for (let x = 42; x < 198; x += 6) { r(c, x, T + 3, 3, 9 - T, '#b52a35'); r(c, x, T + 3, 1, 9 - T, '#d94b52'); } }
    light(120, 56, 110, '#c8d4f0'); if (room.up > 56) light(120, -room.up / 2, 96, '#ffc98a'); light(120, 124, 74, '#a8b8e0'); light(60, 110, 46, '#a8b8e0'); light(180, 110, 46, '#a8b8e0');
    r(c, 44, 9, 152, 91, K.ink); r(c, 45, 10, 150, 89, '#d98a2b'); r(c, 46, 11, 148, 87, '#7a4a16'); r(c, 48, 13, 144, 83, K.ink);
    for (const d of [0, 1]) for (let i = 0; i < 6; i++) { const x = d ? 198 + i * 7 : 2 + i * 7; r(c, x, 3, 7, 108, ['#b52a35', '#8f1c28'][i % 2]); r(c, x, 3, 1, 108, '#d94b52'); r(c, x + 6, 3, 1, 108, '#5f1019'); }
    r(c, 0, 3, 240, 6, '#b52a35'); r(c, -1, 3, 1, 108, K.ink); for (let x = 0; x < 240; x += 12) { r(c, x + 1, 9, 10, 2, '#b52a35'); r(c, x + 3, 11, 6, 1, '#8f1c28'); } r(c, 0, 8, 240, 1, K.amber);
    r(c, L, 111, wide, 45, '#2a0c14'); r(c, L, 111, wide, 1, '#5f2436'); for (let x = 8 - Math.floor(room.ext / 24) * 24; x < 240; x += 24) r(c, x, 144, 3, 1, K.amber); if (L < -90) { popcorn(c, L + 12, 148); rope(c, L + 66, 148, 4); if (L < -190) { r(c, -44, 92, 32, 56, K.ink); r(c, -43, 93, 30, 54, K.amberD); r(c, -41, 95, 26, 50, '#2f5d8a'); disc(c, -28, 112, 8, '#ffd98a'); r(c, -41, 130, 26, 15, '#1c3a5c'); light(-28, 110, 44); } light(L + 80, 110, 70, '#e0a878'); }
  }
  step(dt: number) { this.swap = Math.min(1, this.swap + dt * 1.6); this.corn = this.corn.filter((p) => { p.vy += 130 * dt; p.x += p.vx * dt; p.y += p.vy * dt; return p.y < 134; }); }
  /** The film's name in lights above the screen, with bulbs running round it. */
  private marquee(c: Ctx) {
    const words = EARLIER[this.title].n.toUpperCase(), cut = words.length > 17 ? words.lastIndexOf(' ') : -1, rows = cut > 0 ? [words.slice(0, cut), words.slice(cut + 1)] : [words], h = rows.length * 14 + 24, w = 150, x = 45, y = Math.round(-this.up / 2 - h / 2 + 6);
    for (const k of [20, 128]) r(c, x + k, 3 - this.up, 1, y - 3 + this.up, K.ink); r(c, x - 1, y - 1, w + 2, h + 2, K.ink); r(c, x, y, w, h, '#5f1019'); r(c, x + 5, y + 5, w - 10, h - 10, '#12070c');
    for (let i = 0, d = 0; d < (w + h) * 2 - 12; d += 6, i++) { const a = d + 3, X = a < w ? x + a : a < w + h ? x + w - 3 : a < w * 2 + h ? x + w * 2 + h - a : x + 2, Y = a < w ? y + 2 : a < w + h ? y + a - w : a < w * 2 + h ? y + h - 3 : y + (w + h) * 2 - a; r(c, X, Y, 2, 2, (i + Math.floor(this.t * 6)) % 3 ? '#a8601c' : '#fff0c0'); }
    if (this.still || Math.sin(this.t * 23) > -0.985) rows.forEach((s, i) => { c.save(); c.translate(Math.round(x + w / 2 - tw(s)), y + 12 + i * 14); c.scale(2, 2); text(c, s, 0, 0, '#ffd98a'); c.restore(); }); glow(c, x + w / 2, y + h / 2, 60, '#ffb04d', 0.22);
  }
  shine(c: Ctx) {
    if (this.up > 56) this.marquee(c);
    const v = this.video; if (v && v.readyState >= 2) c.drawImage(v, 48, 14, 144, 80); else { for (let i = 0; i < 200; i++) r(c, 48 + Math.random() * 144, 14 + Math.random() * 81, 2, 1, i % 2 ? '#59656f' : '#1c2530'); }
    if (this.swap < 1) { const w = Math.sin(this.swap * Math.PI) * 74; for (let i = 0; i < w; i += 1) { const col = ['#b52a35', '#8f1c28', '#b52a35', '#d94b52'][Math.floor(i / 3) % 4]; r(c, 48 + i, 13, 1, 83, col); r(c, 191 - i, 13, 1, 83, col); } }
    c.save(); c.beginPath(); c.rect(0, 101, 240, 47); c.clip(); glow(c, 120, 100, 60, '#bcd6ff', 0.2 + Math.sin(this.t * 9) * 0.02); c.restore();
  }
  over(c: Ctx) {
    this.corn.forEach((p) => r(c, p.x, p.y, 2, 2, '#fff1c4'));
    this.seats.forEach(([n, x], i) => {
      const bob = Math.round(Math.sin(this.t * (1.1 + i * 0.2) + i) * 0.7), nod = n === 'Snooze' ? 3 : 0, y = 117 + bob + nod;
      r(c, x - 7, y - 1, 14, 14, K.ink); r(c, x - 6, y, 12, 12, '#cfc8b3'); r(c, x - 6, y - 1, 12, 1, '#fffbea'); for (let k = 0; k < 3; k++) r(c, x - 3, y + 3 + k * 2, 6, 1, '#8f8975'); r(c, x - 6, y + 1, 12, 1, CREW[n]); r(c, x + 3, y, 3, 12, '#aca58f');
      r(c, x - 11, 127, 22, 22, K.ink); r(c, x - 10, 128, 20, 21, '#b52a35'); r(c, x - 10, 128, 20, 2, '#e0535a'); r(c, x - 7, 133, 14, 1, '#8f1c28');
      if (n === 'Grub') { r(c, x + 7, 121, 8, 9, K.ink); r(c, x + 8, 123, 6, 6, '#fff'); r(c, x + 9, 123, 1, 6, K.red); r(c, x + 12, 123, 1, 6, K.red); r(c, x + 8, 121, 6, 2, '#fff1c4'); }
    });
  }
}
