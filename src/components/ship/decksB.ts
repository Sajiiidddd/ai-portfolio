/* eslint-disable @typescript-eslint/no-this-alias -- crew scripts are generators, which cannot be arrow functions */
import { BAYER, type Blip, type Co, type Ctx, K, blip, dither, disc, glow, hop, line, r, rng, sign, spr, text, tw, tween, wait, walk } from './px';
import { armchair, barrel, bean, cabinet, canvases, floorLamp, paintPots, plant, plate, shelf, sofa, trailer, tyres } from './props';
import { Scene, crate, lamp, light, pane, room, wall } from './scene';
import type { MoodName } from './data';

/* ===== The simulator: F1 Strategy OS ===== */
const LAP: [number, number][] = [[18, 44], [22, 24], [40, 16], [58, 25], [72, 18], [92, 14], [112, 20], [126, 36], [118, 52], [98, 48], [84, 60], [62, 66], [44, 62], [28, 56]];
const SEG = LAP.map((a, i) => { const b = LAP[(i + 1) % LAP.length]; return { a, b, l: Math.hypot(b[0] - a[0], b[1] - a[1]) }; });
const TRACK = SEG.reduce((s, g) => s + g.l, 0);
const at = (d: number): [number, number] => { d = ((d % TRACK) + TRACK) % TRACK; for (const g of SEG) { if (d <= g.l) return [g.a[0] + ((g.b[0] - g.a[0]) * d) / g.l, g.a[1] + ((g.b[1] - g.a[1]) * d) / g.l]; d -= g.l; } return LAP[0]; };
export class Sim extends Scene {
  safety = 0; onSafety: (on: boolean) => void = () => {};
  private cars = ['#e4402e', '#ff9a2e', '#4fd0c0', '#5db4ff', '#f2e9c9', '#8fe06a'].map((col, i) => ({ col, d: -i * 13, v: 64 - i * 1.3, w: i }));
  private pyo = blip('Pyo', 74, 124, { hat: 'race', seat: 2, pose: 'type' }); private turbo = blip('Turbo', 150, 140, { hat: 'cap' }); private moss = blip('Moss', 196, 140, { hat: 'phones' });
  constructor() {
    super(148); this.ambient = '#8a84b4'; this.blips = [this.pyo, this.turbo, this.moss]; const { turbo, moss } = this;
    this.run((function* (): Co { for (;;) { yield* wait(2 + Math.random() * 3); yield* walk(turbo, 112 + Math.random() * 50, 46); yield* hop(turbo, 2, 5); } })());
    this.run((function* (): Co { for (;;) { yield* walk(moss, 180 + Math.random() * 44, 30); moss.pose = 'reach'; yield* wait(2.5); moss.pose = 'down'; } })());
  }
  paint(c: Ctx) {
    wall(c, 240, 148, '#5c2029', '#3a1219', '#7a2d36', 60);
    r(c, 8, 10, 154, 88, K.ink); r(c, 9, 11, 152, 86, K.steelD); r(c, 11, 13, 148, 82, '#0b0f15'); for (let x = 16; x < 158; x += 8) for (let y = 18; y < 94; y += 8) r(c, x, y, 1, 1, '#1d2733');
    r(c, 168, 10, 66, 88, K.ink); r(c, 169, 11, 64, 86, K.steelD); r(c, 171, 13, 60, 82, '#0b0f15'); text(c, 'PREDICTED', 175, 16, '#8f9aa6');
    if (room.up > 44) { const y = 24 - room.up; r(c, 8, y, 226, 9, K.ink); r(c, 9, y + 1, 224, 7, '#2b323d'); r(c, 9, y + 1, 224, 1, '#62707f'); for (let i = 0; i < 5; i++) { const x = 34 + i * 38; r(c, x + 7, y + 8, 3, 4, K.ink); r(c, x, y + 11, 17, 2 + Sim.bulbs(room.up).length * 12, K.ink); r(c, x + 1, y + 12, 15, Sim.bulbs(room.up).length * 12, '#1a1d24'); for (const k of Sim.bulbs(room.up)) disc(c, x + 8, y + k, 5, '#3a1016'); } }
    const L = -room.ext; for (let x = Math.ceil(L / 8) * 8; x < 240; x += 8) for (let k = 0; k < 2; k++) r(c, x + k * 4, 134 + k * 3, 4, 3, '#f0e6cf'); r(c, L, 133, 240 - L, 1, K.ink);
    r(c, 40, 118, 56, 22, K.ink); r(c, 41, 119, 54, 20, K.red); r(c, 41, 119, 54, 2, '#ff7a5c'); r(c, 41, 133, 54, 6, K.redD); r(c, 58, 104, 9, 34, K.ink); r(c, 59, 105, 7, 32, '#2b323d'); 
    disc(c, 222, 133, 7, K.ink); disc(c, 222, 133, 3, K.yellow); disc(c, 208, 133, 7, K.ink); disc(c, 208, 133, 3, K.yellow); disc(c, 215, 121, 7, K.ink); disc(c, 215, 121, 3, K.yellow);
    light(84, 60, 92, '#a8cdf0'); light(84, 116, 56, '#ffc8a0'); light(201, 56, 70, '#a8cdf0'); light(200, 118, 60); light(140, 122, 44);
    if (L < -90) { // the pit wall and the trophies
      tyres(c, L + 10, 140, 4, K.red); tyres(c, L + 38, 140, 3); tyres(c, L + 66, 140, 3, '#f0e6cf'); barrel(c, L + 100, 140, K.red, '#ff8a70', K.redD); if (L < -190) tyres(c, -50, 140, 2, K.green); shelf(c, -54, 70, 46, ['cup', 'cup', 'cup']); light(L + 60, 112, 72); light(-30, 70, 50);
    }
  }
  step(dt: number) {
    if (this.safety > 0) { this.safety -= dt; if (this.safety <= 0) this.onSafety(false); }
    const s = this.cars.slice().sort((a, b) => b.d - a.d);
    s.forEach((car, i) => { const ahead = s[i - 1]; let v = car.v + Math.sin(this.t * 0.5 + car.w * 1.9) * 9; if (this.safety > 0) v = i === 0 ? 24 : Math.max(24, Math.min(70, 24 + (ahead.d - car.d - 7) * 2.2)); car.d += v * dt; });
  }
  draw(c: Ctx) {
    const ox = 14, oy = 14, warn = this.safety > 0;
    for (let d = 0; d < TRACK; d += 1) { const [x, y] = at(d); r(c, ox + x - 2, oy + y - 2, 5, 5, '#2f3a47'); }
    for (let d = 0; d < TRACK; d += 1) { const [x, y] = at(d); r(c, ox + x - 1, oy + y - 1, 3, 3, warn ? '#8a6a1c' : '#4d5b6b'); }
    for (let d = 0; d < TRACK; d += 9) { const [x, y] = at(d); r(c, ox + x, oy + y, 1, 1, '#93a1ae'); }
    r(c, ox + 16, oy + 40, 5, 1, '#fff');
    const order = this.cars.slice().sort((a, b) => b.d - a.d);
    if (warn) { const [x, y] = at(order[0].d + 11); r(c, ox + x - 2, oy + y - 2, 5, 4, K.yellow); if (Math.floor(this.t * 8) % 2) r(c, ox + x - 1, oy + y - 3, 3, 1, '#fff'); sign(c, 'SAFETY CAR', 62, 84, K.yellow, K.ink); }
    order.slice().reverse().forEach((car) => { for (let k = 4; k > 0; k--) { const [x, y] = at(car.d - k * 2.2); r(c, ox + x, oy + y, 1, 1, car.col); } const [x, y] = at(car.d); r(c, ox + x - 2, oy + y - 2, 5, 4, K.ink); r(c, ox + x - 1, oy + y - 1, 3, 2, car.col); });
    order.forEach((car, i) => { const y = 25 + i * 11, p = Math.max(6, 34 - (order[0].d - car.d) * 0.28); text(c, String(i + 1), 175, y + 1, '#c9d2da'); r(c, 181, y, 3, 7, car.col); r(c, 187, y + 1, p, 5, i < 3 ? '#e8eef2' : '#5b6875'); });
    const flag = this.turbo; if (!flag.held) { const x = flag.x + 9, y = flag.y - 26 - flag.hop; r(c, x, y, 1, 18, '#d8c9a6'); for (let i = 0; i < 12; i++) for (let j = 0; j < 8; j++) r(c, x + 1 + i, y + j + Math.round(Math.sin(this.t * 7 + i * 0.6)), 1, 1, warn ? K.yellow : (Math.floor(i / 2) + Math.floor(j / 2)) % 2 ? K.ink : '#fff'); }
    this.pyo.mood = warn ? 'wow' : 'effort';
  }
  static bulbs(up: number) { return up > 60 ? [18, 30] : [18]; }
  /** Five red lights come on one by one, then go out. A safety car holds them at yellow. */
  shine(c: Ctx) { if (this.up <= 44) return; const y = 24 - this.up, warn = this.safety > 0, n = warn ? (Math.floor(this.t * 3) % 2 ? 5 : 0) : Math.min(5, Math.floor(this.t % 9)), on = warn || this.t % 9 < 7.2, col = warn ? K.yellow : '#ff4a38'; if (on) for (let i = 0; i < n; i++) for (const k of Sim.bulbs(this.up)) { const x = 42 + i * 38; disc(c, x, y + k, 5, col); r(c, x - 2, y + k - 3, 2, 2, '#fff'); glow(c, x, y + k, 18, col, 0.35); } }
  over(c: Ctx) { if (!this.pyo.held && this.pyo.seat) { r(c, 40, 120, 56, 14, K.ink); r(c, 41, 121, 54, 12, K.red); r(c, 41, 121, 54, 2, '#ff7a5c'); text(c, '26', 64, 125, K.cream); r(c, 84, 112, 2, 9, K.ink); r(c, 82, 110, 6, 3, K.ink); } }
  release() { this.safety = 7; this.onSafety(true); }
}

/* ===== The studio and the arcade, side by side ===== */
const INV = [['..#...#..', '...###...', '.#######.', '##.###.##', '#########', '#.#...#.#', '..##.##..'], ['...###...', '.#######.', '###.#.###', '#########', '..#...#..', '.#.###.#.', '#.......#'], ['...##...', '..####..', '.######.', '##.##.##', '########', '..#..#..', '.#.##.#.']];
const PAL: Record<MoodName, string[]> = { Joy: ['#ffd23f', '#ff8a4c', '#f25f5c', '#fff6dd', '#f48fb1'], Calm: ['#2f6f8f', '#5fb0b8', '#a9dbd0', '#e8f3e4', '#24506b'], Awe: ['#1b2a5c', '#3f5fb0', '#ffe08a', '#ffffff', '#6d4fa3'], Rage: ['#2a0d10', '#d9412b', '#ff6a2e', '#7a1420', '#ffc04d'] };
export class Play extends Scene {
  mood: MoodName = 'Joy'; playing = false; score = 0; over_ = false; onScore: (s: number, over: boolean) => void = () => {}; left = false; right = false;
  private art?: HTMLCanvasElement; private done = 0; private brush = { x: 62, y: 50 };
  private nimbus = blip('Nimbus', 24, 140, { hat: 'beret' }); private grub = blip('Grub', 133, 140);
  private ship = 35; private shots: [number, number][] = []; private bombs: [number, number][] = []; private foes: { x: number; y: number; k: number }[] = []; private dir = 1; private cool = 0; private boom: [number, number, number][] = []; private wave = 0; private target: number | null = null;
  static GX = 147; static GY = 34; static GW = 72; static GH = 66;
  constructor() { super(148); this.ambient = '#a29cc8'; this.blips = [this.nimbus, this.grub]; this.reset(); this.paintMood('Joy'); }
  paint(c: Ctx) {
    const L = -room.ext, T = -room.up; r(c, L, T, 118 - L, 148 - T, '#e3d6b8'); dither(c, L, T, 118 - L, 44, '#c4b28a', (_u, v) => 1 - v * 1.1); r(c, L, 108, 118 - L, 32, '#b9895a'); for (let x = Math.ceil(L / 14) * 14; x < 118; x += 14) r(c, x, 108, 1, 32, '#94683f'); r(c, L, 107, 118 - L, 1, K.ink); r(c, L, 102, 118 - L, 5, '#f4ead0'); r(c, L, 102, 118 - L, 1, '#c4b28a'); r(c, L, T, 240 - L, 3, K.ink);
    const q = rng(8), p = ['#d9412b', '#ffd23f', '#3fb8a4', '#4aa3ff', '#f48fb1']; for (let i = 0; i < 34; i++) disc(c, q() * 116, 112 + q() * 26, q() * 2.2, p[Math.floor(q() * 5)]);
    [[6, 14], [6, 42], [98, 16]].forEach(([x, y], i) => { r(c, x, y, 15, 19, K.ink); r(c, x + 1, y + 1, 13, 17, p[i + 1]); for (let k = 0; k < 4; k++) r(c, x + 2 + q() * 8, y + 3 + k * 4, 4, 2, p[(i + k) % 5]); });
    line(c, 40, 92, 30, 138, K.ink, 2); line(c, 84, 92, 94, 138, K.ink, 2); r(c, 29, 92, 68, 4, K.ink); r(c, 30, 93, 66, 2, '#8a4f2e'); r(c, 31, 28, 64, 64, K.ink); r(c, 32, 29, 62, 62, '#fffdf5');
    r(c, 100, 124, 14, 16, K.ink); r(c, 101, 125, 12, 14, '#8fb0b5'); [102, 105, 109].forEach((x, i) => { r(c, x, 114 + i, 1, 11, '#8a4f2e'); r(c, x, 112 + i, 2, 3, p[i]); });
    // the wall between
    r(c, 118, T, 6, 148 - T, K.ink); r(c, 119, T, 4, 148 - T, K.bone); r(c, 121, T, 2, 148 - T, K.boneD); r(c, 117, 100, 8, 40, K.ink); r(c, 118, 102, 6, 38, '#2c2240'); r(c, 117, 100, 8, 1, K.amber);
    // arcade
    r(c, 124, T + 3, 116, 145 - T, '#23234a'); for (let y = 10 - Math.floor(room.up / 9) * 9, k = 0; y < 140; y += 9, k++) for (let x = 128 + (k % 2) * 5; x < 240; x += 10) r(c, x, y, 2, 2, '#3b3b78'); if (T < -20) { plate(c, 'ARCADE', 164, T + 14, '#f48fb1'); light(182, T + 20, 46, '#f48fb1'); }
    r(c, 138, 12, 90, 128, K.ink); r(c, 139, 13, 88, 126, '#c93a5b'); r(c, 139, 13, 4, 126, '#e5647f'); r(c, 223, 13, 4, 126, '#8f2440');
    r(c, 143, 15, 80, 15, K.ink); r(c, 144, 16, 78, 13, K.yellow); text(c, 'SPACE INVADERS', 156, 20, '#8f2440');
    r(c, 144, 31, 78, 72, K.ink); r(c, 140, 106, 86, 13, K.ink); r(c, 141, 107, 84, 10, '#3a3f58'); disc(c, 160, 110, 3, K.red); r(c, 160, 104, 1, 5, '#ddd'); disc(c, 160, 103, 2, K.red); [186, 196, 206].forEach((x, i) => disc(c, x, 111, 2, [K.yellow, K.green, '#4aa3ff'][i]));
    r(c, 172, 124, 22, 10, K.ink); r(c, 176, 126, 2, 6, K.amber); r(c, 187, 126, 2, 6, K.amber); light(183, 66, 78, '#c8d8ff'); light(183, 22, 44, '#ffe08a'); light(183, 126, 50, '#b89ae0');
    lamp(c, 62, 8, K.cream, 96); light(60, 110, 70, '#f0d0a0');
    if (L < -90) { lamp(c, L + 80, 8, K.cream, 96); canvases(c, L + 8, 140); plant(c, L + 54, 140, 32); bean(c, L + 82, 140); paintPots(c, L + 126, 140); if (L < -190) { r(c, -40, 112, 30, 4, K.ink); r(c, -39, 113, 28, 2, '#8a4f2e'); r(c, -36, 116, 3, 24, K.ink); r(c, -17, 116, 3, 24, K.ink); disc(c, -30, 108, 3, '#d9412b'); disc(c, -22, 108, 3, '#ffd23f'); } light(L + 70, 122, 70, '#f0d0a0'); }
  }
  paintMood(m: MoodName) {
    this.mood = m; const a = this.art ?? (typeof document === 'undefined' ? undefined : document.createElement('canvas')); if (!a) return;
    a.width = 60; a.height = 60; this.art = a; const c = a.getContext('2d')!, q = rng(Math.floor(Math.random() * 1e6)), p = PAL[m]; c.fillStyle = p[m === 'Calm' ? 3 : 0]; if (m !== 'Joy') c.fillRect(0, 0, 60, 60); else { c.fillStyle = '#fff6dd'; c.fillRect(0, 0, 60, 60); }
    const mark = (i: number, n: number) => {
      const col = p[Math.floor(q() * p.length)], u = i / n;
      if (m === 'Joy') { const t = q() * 6.28, l = 8 + q() * 34; line(c, 30 + Math.cos(t) * l * 0.2, 34 + Math.sin(t) * l * 0.2, 30 + Math.cos(t) * l, 34 + Math.sin(t) * l, col, 1 + Math.floor(q() * 4)); if (u > 0.8) disc(c, 30, 34, 9, '#ffd23f'); return [30 + Math.cos(t) * l, 34 + Math.sin(t) * l]; }
      if (m === 'Calm') { const y = q() * 60, k = q() * 6, w = 1 + Math.floor(q() * 3); for (let x = 0; x < 60; x++) r(c, x, y + Math.sin(x * 0.11 + k) * 3, 1, w, col); return [50, y]; }
      if (m === 'Awe') { const t = u * 40, l = u * 42; for (let k = 0; k < 14; k++) { const b = t + k * 0.05; r(c, 30 + Math.cos(b) * l, 28 + Math.sin(b) * l * 0.8, 2, 2, col); } if (q() < 0.4) r(c, q() * 60, q() * 60, 1, 1, '#fff'); return [30 + Math.cos(t) * l, 28 + Math.sin(t) * l * 0.8]; }
      let x = q() * 60, y = q() * 60; const X = x, Y = y; for (let k = 0; k < 4; k++) { const nx = x + (q() - 0.5) * 34, ny = y + (q() - 0.3) * 26; line(c, x, y, nx, ny, col, 1 + Math.floor(q() * 3)); x = nx; y = ny; } return [X, Y];
    };
    const n = m === 'Calm' ? 46 : 120; if (this.still) { for (let i = 0; i < n; i++) mark(i, n); return; }
    this.stop(); const s = this;
    this.run((function* (): Co {
      const b = s.nimbus; b.mood = 'effort'; b.pose = 'reach';
      for (let i = 0; i < n; i++) { const [x, y] = mark(i, n); s.brush = { x: 33 + Math.max(2, Math.min(58, x)), y: 30 + Math.max(2, Math.min(58, y)) }; const goal = Math.max(18, Math.min(98, s.brush.x - 10)); b.dir = 1; b.x += (goal - b.x) * 0.12; b.step += 0.03; yield* wait(3.6 / n); s.done = i / n; }
      s.done = 1; b.pose = 'down'; yield* walk(b, 14, 40); b.dir = 1; b.mood = 'happy'; yield* hop(b, 2, 4); yield* wait(3); b.mood = 'ok';
    })());
  }
  settle() { this.paintMood(this.mood); }
  private reset() { this.foes = []; for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) this.foes.push({ x: 4 + i * 12, y: 4 + j * 10, k: j }); this.shots = []; this.bombs = []; this.dir = 1; }
  play() { this.playing = true; this.over_ = false; this.score = 0; this.wave = 0; this.ship = 35; this.reset(); this.onScore(0, false); this.grub.mood = 'wow'; }
  quit() { this.playing = false; this.left = this.right = false; this.target = null; this.grub.mood = 'ok'; }
  hot(x: number, y: number) { return x > 138 && x < 228 && y > 12 && y < 120; }
  hit(x: number, y: number) { if (this.hot(x, y) && !this.playing) { this.play(); } }
  step(dt: number) {
    const W = Play.GW; let move = 0;
    if (this.playing) { move = (this.right ? 1 : 0) - (this.left ? 1 : 0); if (this.ptr && this.hot(this.ptr.x, this.ptr.y)) this.target = this.ptr.x - Play.GX; else if (move) this.target = null; if (!move && this.target !== null) move = Math.max(-1, Math.min(1, (this.target - this.ship) / 3)); }
    else { const b = this.bombs.find((k) => Math.abs(k[0] - this.ship) < 6 && k[1] > 34); const f = this.foes[Math.floor(this.t * 0.7) % Math.max(1, this.foes.length)]; move = b ? (b[0] > this.ship ? -1 : 1) : f ? Math.sign(f.x + 4 - this.ship) * 0.8 : 0; }
    this.ship = Math.max(5, Math.min(W - 5, this.ship + move * 52 * dt));
    this.cool -= dt; if (this.cool <= 0) { this.shots.push([this.ship, 56]); this.cool = this.playing ? 0.32 : 0.55; }
    this.shots.forEach((s) => { s[1] -= 70 * dt; }); this.bombs.forEach((s) => { s[1] += (26 + this.wave * 5) * dt; });
    const v = (5 + (15 - this.foes.length) * 0.9 + this.wave * 3) * dt * this.dir; let turn = false; this.foes.forEach((f) => { f.x += v; if (f.x < 1 || f.x > W - 10) turn = true; }); if (turn) { this.dir *= -1; this.foes.forEach((f) => { f.x += this.dir; f.y += 2; }); }
    if (this.foes.length && Math.random() < dt * (0.7 + this.wave * 0.3)) { const f = this.foes[Math.floor(Math.random() * this.foes.length)]; this.bombs.push([f.x + 4, f.y + 7]); }
    this.shots = this.shots.filter((s) => { const i = this.foes.findIndex((f) => s[0] >= f.x && s[0] <= f.x + 9 && s[1] >= f.y && s[1] <= f.y + 7); if (i < 0) return s[1] > 0; const f = this.foes[i]; this.boom.push([f.x + 4, f.y + 3, 0.3]); this.foes.splice(i, 1); if (this.playing) { this.score += 10 * (3 - f.k); this.onScore(this.score, false); } return false; });
    this.boom = this.boom.filter((b) => (b[2] -= dt) > 0);
    const dead = this.bombs.some((b) => Math.abs(b[0] - this.ship) < 5 && b[1] > 57 && b[1] < 63) || this.foes.some((f) => f.y > 50); this.bombs = this.bombs.filter((b) => b[1] < 66);
    if (!this.foes.length) { this.wave += this.playing ? 1 : 0; this.reset(); }
    if (dead) { this.boom.push([this.ship, 60, 0.6]); if (this.playing) { this.quit(); this.over_ = true; this.onScore(this.score, true); this.grub.mood = 'dizzy'; } this.reset(); this.ship = 35; }
  }
  draw(c: Ctx) {
    if (this.art) c.drawImage(this.art, 33, 30);
    const X = Play.GX, Y = Play.GY; r(c, X, Y, Play.GW, Play.GH, '#071018'); c.save(); c.beginPath(); c.rect(X, Y, Play.GW, Play.GH); c.clip();
    for (let i = 0; i < 16; i++) r(c, X + ((i * 29) % 72), Y + ((i * 17 + this.t * 4) % 66), 1, 1, '#2b4152');
    this.foes.forEach((f) => spr(c, INV[f.k], X + f.x, Y + f.y + (Math.floor(this.t * 3 + f.k) % 2 ? 0 : 1), { '#': ['#f48fb1', '#ffd23f', '#7df0a8'][f.k] }));
    this.shots.forEach((s) => r(c, X + s[0], Y + s[1], 1, 3, '#fff')); this.bombs.forEach((s) => r(c, X + s[0], Y + s[1], 1, 3, '#ff6a5c')); this.boom.forEach((b) => { for (let i = 0; i < 8; i++) { const a = i * 0.785, l = (0.5 - b[2]) * 14; r(c, X + b[0] + Math.cos(a) * l, Y + b[1] + Math.sin(a) * l, 1, 1, K.amber); } });
    spr(c, ['...#...', '..###..', '#######', '#######'], X + this.ship - 3, Y + 59, { '#': '#8fe8ff' });
    if (!this.playing && Math.floor(this.t * 1.4) % 2) sign(c, this.over_ ? 'GAME OVER' : 'PLAY ME', X + (this.over_ ? 15 : 19), Y + 44, '#071018', K.yellow);
    if (this.playing || this.over_) text(c, String(this.score), X + 2, Y + 60, '#8fa3b3'); c.restore();
  }
  over(c: Ctx) { if (this.done > 0 && this.done < 1) { const { x, y } = this.brush; line(c, this.nimbus.x + 8, this.nimbus.y - 9, x, y, '#8a4f2e'); r(c, x - 1, y - 1, 3, 3, PAL[this.mood][1]); } }
}

/* ===== Crew quarters: one corner of the room for each place Sajid has worked ===== */
export class Quarters extends Scene {
  focus = -1;
  static SPOT: [number, number, number, number][] = [[6, 46, 60, 102], [6, 46, 60, 102], [70, 18, 48, 62], [122, 18, 56, 62], [70, 92, 60, 56]];
  private snooze = blip('Snooze', 208, 92, { mood: 'sleep', seat: 2 }); private hugo = blip('Dot', 150, 148); private rooty = blip('Moss', 44, 148, { dir: -1, pose: 'type', hat: 'phones' });
  constructor() { super(156); this.ambient = '#9c90bc'; this.nap = { x: 224, z: 56 }; /* on the bottom bunk, next to Snooze */ this.blips = [this.snooze, this.rooty, this.hugo]; const { hugo } = this; this.run((function* (): Co { for (;;) { yield* walk(hugo, 76 + Math.random() * 96, 34); yield* wait(2 + Math.random() * 3); } })()); }
  paint(c: Ctx) {
    wall(c, 240, 156, '#b57a2a', '#8a5518', '#d1953e', 60); const L = -room.ext; r(c, L, 116, 240 - L, 1, K.ink); for (let x = Math.ceil(L / 7) * 7; x < 240; x += 7) r(c, x, 117, 1, 31, '#8a5518');
    if (room.up > 74) { const h = Math.min(86, room.up - 40), y = -12 - h, b = -12; pane(c, 12, y, 106, h, 36); trailer(c, 3, -room.up + 16, 26); trailer(c, 122, -room.up + 16, 34);
      [['#f6ead0', 138], ['#12161f', 170], ['#e8a13c', 202]].forEach(([bg, X], i) => { const x = X as number, Y = b - 42; r(c, x, Y, 30, 42, K.ink); r(c, x + 1, Y + 1, 28, 40, bg as string); r(c, x + 13, Y - 1, 4, 3, 'rgba(255,255,255,.8)');
        if (i === 0) { disc(c, x + 15, Y + 18, 11, '#f0875a'); for (let k = 0; k < 18; k++) { const w = k < 7 ? k * 0.7 : 5; r(c, x + 15 - w, Y + 8 + k, w * 2 + 1, 1, k < 7 ? K.red : K.ink); if (k >= 7) r(c, x + 16 - w, Y + 8 + k, w * 2 - 1, 1, '#fff'); } r(c, x + 12, Y + 26, 7, 3, K.amber); text(c, 'PNQ', x + 10, Y + 33, K.ink); }
        if (i === 1) { for (let d = 0; d < TRACK; d += 2) { const [a, e] = at(d); r(c, x + 1 + a * 0.2, Y + 6 + e * 0.3, 2, 2, K.red); } text(c, 'LAP 1', x + 6, Y + 33, K.cream); }
        if (i === 2) { r(c, x + 5, Y + 6, 20, 22, '#2f5d8a'); r(c, x + 15, Y + 6, 10, 22, '#d9412b'); disc(c, x + 11, Y + 13, 3, '#fff'); disc(c, x + 19, Y + 17, 3, '#fff'); r(c, x + 11, Y + 13, 1, 1, K.ink); r(c, x + 19, Y + 17, 1, 1, K.ink); line(c, x + 15, Y + 10, x + 12, Y + 21, K.ink); r(c, x + 11, Y + 24, 9, 2, K.ink); text(c, 'MOOD', x + 8, Y + 33, K.ink); } });
      if (h > 70) shelf(c, 136, b - 52, 96, ['books', 'pot', 'box', 'cup', 'books']); light(184, b - 30, 74, '#ffd9a0'); }
    // string lights
    for (let x = L; x < 240; x += 1) r(c, x, 8 + Math.sin((x / 40) * Math.PI) ** 2 * 6, 1, 1, K.ink); for (let x = 8 - Math.floor(room.ext / 12) * 12, k = 0; x < 240; x += 12, k++) { const y = 9 + Math.sin((x / 40) * Math.PI) ** 2 * 6; r(c, x - 1, y, 3, 3, ['#ffd23f', '#f25f5c', '#7fe0cf'][k % 3]); glow(c, x, y + 2, 9, '#ffd98a', 0.5); if (k % 4 === 0) light(x, y + 16, 46, '#e8b070'); }
    light(34, 104, 56, '#b8c8f0'); light(94, 50, 54); light(149, 42, 54); light(100, 122, 56); light(208, 70, 62, '#e0a888'); light(160, 130, 50);
    if (L < -90) { floorLamp(c, L + 8, 148, 50); sofa(c, L + 30, 148); plant(c, L + 102, 148, 34); if (L < -190) { cabinet(c, -60, 148, 3); shelf(c, -62, 84, 46, ['books', 'pot', 'books']); light(-40, 90, 44); } light(L + 80, 126, 60); }
    // the AppZen desk
    r(c, 6, 122, 58, 4, K.ink); r(c, 7, 123, 56, 2, '#f0d9a8'); r(c, 10, 126, 3, 22, K.ink); r(c, 57, 126, 3, 22, K.ink); [[10, 92, 24], [36, 98, 22]].forEach(([x, y, w]) => { r(c, x, y, w, 122 - y - 4, K.ink); r(c, x + 1, y + 1, w - 2, 122 - y - 8, '#123240'); r(c, x + w / 2 - 2, 118, 4, 4, K.ink); }); r(c, 52, 117, 5, 5, K.ink); r(c, 53, 118, 3, 4, K.red); sign(c, 'ZENIUS', 10, 82, '#3340e3', '#fff');
    // the Tata shelf: a patent in a frame, a model truck
    r(c, 74, 20, 40, 30, K.ink); r(c, 75, 21, 38, 28, K.amberD); r(c, 78, 24, 32, 22, '#fff9e6'); text(c, 'PATENT', 83, 27, K.ink); for (let i = 0; i < 2; i++) r(c, 83, 35 + i * 3, 18, 1, '#a89c7c'); disc(c, 105, 42, 3, K.red); r(c, 104, 44, 1, 4, K.red); r(c, 106, 44, 1, 4, K.red);
    r(c, 70, 76, 48, 3, K.ink); r(c, 71, 77, 46, 1, '#f0d9a8'); r(c, 78, 62, 22, 11, K.ink); r(c, 79, 63, 20, 9, '#f0e6cf'); r(c, 79, 66, 20, 2, K.red); r(c, 100, 64, 10, 9, K.ink); r(c, 101, 65, 8, 7, '#dc4a32'); r(c, 104, 66, 4, 3, '#a9dbe6'); [82, 93, 105].forEach((x) => { disc(c, x, 73, 3, K.ink); disc(c, x, 73, 1, K.amber); });
    // the GDG whiteboard, with the network he taught
    r(c, 124, 20, 52, 42, K.ink); r(c, 125, 21, 50, 40, K.steelL); r(c, 127, 23, 46, 36, '#fffef8'); const net = [[134, 3], [146, 4], [158, 4], [168, 2]]; net.forEach(([x, n], i) => { for (let a = 0; a < n; a++) { const y = 41 - (n - 1) * 4 + a * 8; if (net[i + 1]) for (let b = 0; b < net[i + 1][1]; b++) line(c, x, y, net[i + 1][0], 41 - (net[i + 1][1] - 1) * 4 + b * 8, '#c9d4d8'); } }); net.forEach(([x, n], i) => { for (let a = 0; a < n; a++) disc(c, x, 41 - (n - 1) * 4 + a * 8, 2, ['#4285f4', '#ea4335', '#fbbc05', '#34a853'][i]); });
    for (let i = 0; i < 8; i++) { const x = 124 + i * 7; r(c, x, 66, 5, 2, ['#4285f4', '#ea4335', '#fbbc05', '#34a853'][i % 4]); r(c, x + 1, 68, 3, 2, ['#4285f4', '#ea4335', '#fbbc05', '#34a853'][i % 4]); r(c, x + 2, 70, 1, 1, ['#4285f4', '#ea4335', '#fbbc05', '#34a853'][i % 4]); } r(c, 122, 65, 56, 1, K.ink);
    // the degree cabinet
    r(c, 78, 108, 44, 40, K.ink); r(c, 79, 109, 42, 38, '#7a3f22'); r(c, 79, 109, 42, 2, '#a8623a'); r(c, 99, 112, 2, 34, K.ink); r(c, 96, 126, 2, 4, K.amber); r(c, 102, 126, 2, 4, K.amber); r(c, 84, 99, 18, 4, K.ink); r(c, 88, 102, 10, 6, K.ink); r(c, 82, 98, 22, 2, '#27324a'); r(c, 103, 99, 1, 7, K.amber); r(c, 107, 96, 10, 12, K.ink); r(c, 108, 97, 8, 10, '#fff9e6'); r(c, 109, 99, 6, 1, '#4285f4'); r(c, 109, 101, 5, 1, '#a89c7c'); r(c, 109, 103, 6, 1, '#a89c7c');
    // bunks
    r(c, 184, 30, 3, 118, K.ink); r(c, 231, 30, 3, 118, K.ink); [[44, '#d9412b'], [92, '#2f6f8f']].forEach(([y, col]) => { const Y = y as number; r(c, 184, Y, 50, 10, K.ink); r(c, 187, Y + 1, 44, 8, '#e8dcc0'); r(c, 187, Y + 1, 28, 8, col as string); r(c, 187, Y + 7, 44, 2, 'rgba(0,0,0,.25)'); }); r(c, 190, 138, 38, 10, K.ink); r(c, 191, 139, 36, 8, '#8a4f2e');
    r(c, 206, 12, 22, 22, K.ink); disc(c, 217, 23, 9, K.bone); disc(c, 217, 23, 7, '#0b1626'); r(c, 214, 20, 1, 1, '#fff'); r(c, 220, 25, 1, 1, '#fff'); r(c, 218, 19, 1, 1, '#9fb4cc');
  }
  draw(c: Ctx) {
    for (let i = 0; i < 4; i++) { const w = ((this.t * 9 + i * 7) % 18); r(c, 12, 95 + i * 5, 3 + w, 2, i % 2 ? '#8fb7ff' : K.cream); } for (let i = 0; i < 4; i++) r(c, 38, 101 + i * 4, 4 + ((i * 7 + Math.floor(this.t * 2)) % 14), 1, ['#7ac74f', '#ffd23f', '#f48fb1', '#5db4ff'][i]);
    r(c, 187, 82, 22, 8, 'rgba(0,0,0,0)');
    const f = this.focus; if (f >= 0) { const [x, y, w, h] = Quarters.SPOT[f]; const L = -this.ext, T = -this.up; c.fillStyle = 'rgba(40,18,4,.62)'; c.fillRect(L, T, this.w - L, y - T); c.fillRect(L, y, x - L, h); c.fillRect(x + w, y, this.w - x - w, h); c.fillRect(L, y + h, this.w - L, this.h - y - h); }
  }
  over(c: Ctx) { if (!this.snooze.held && Math.abs(this.snooze.y - 92) < 1) { r(c, 196, 86, 24, 7, K.ink); r(c, 196, 87, 24, 6, '#2f6f8f'); r(c, 196, 87, 24, 1, '#5fa8c4'); } }
}

/* ===== The radio room: writing ===== */
const ZONES: [string, string][] = [['PUNE', 'Asia/Kolkata'], ['LONDON', 'Europe/London'], ['NEW YORK', 'America/New_York'], ['SAN JOSE', 'America/Los_Angeles']];
/** Minutes ahead of UTC right now. */
const offset = (timeZone: string) => { const d = new Date(), p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(d).map((x) => [x.type, Number(x.value)])); return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - d.getTime()) / 6e4); };
export class Radio extends Scene {
  private visio = blip('Visio', 92, 120, { hat: 'phones', pose: 'type', dir: 1 }); private paper = 0;
  constructor() { super(128); this.ambient = '#969ebe'; this.blips = [this.visio]; const s = this; this.run((function* (): Co { for (;;) { yield* tween(5, (p) => { s.paper = p; }); s.visio.mood = 'happy'; yield* hop(s.visio, 1, 4); yield* walk(s.visio, 176, 40); s.visio.pose = 'down'; yield* wait(1.4); s.paper = 0; yield* walk(s.visio, 92, 40); s.visio.dir = 1; s.visio.pose = 'type'; s.visio.mood = 'ok'; yield* wait(2); } })()); }
  paint(c: Ctx) {
    wall(c, 240, 128, '#5f6b35', '#414a22', '#7b8a48', 48);
    if (room.up > 50) { const y = Radio.clockY(room.up); ZONES.forEach(([s], i) => { const x = 36 + i * 56; disc(c, x, y, 15, K.ink); disc(c, x, y, 14, K.amberD); disc(c, x, y, 12, K.ink); disc(c, x, y, 11, '#fffbe8'); for (let k = 0; k < 12; k++) r(c, x + Math.cos(k * 0.5236) * 9.4, y + Math.sin(k * 0.5236) * 9.4, 1, 1, k % 3 ? '#a89c7c' : K.ink); const w = tw(s) + 8; r(c, x - w / 2, y + 17, w, 9, K.ink); text(c, s, x - w / 2 + 4, y + 19, i ? K.cream : K.amber); light(x, y, 40, '#d8d0a8'); }); }
    r(c, 8, 14, 70, 106, K.ink); r(c, 9, 15, 68, 104, '#3b4a52'); r(c, 9, 15, 68, 2, '#62757f'); r(c, 14, 22, 58, 24, K.ink); r(c, 15, 23, 56, 22, '#0f2a1c');
    for (let i = 0; i < 3; i++) { disc(c, 22 + i * 21, 58, 7, K.ink); disc(c, 22 + i * 21, 58, 5, K.bone); } for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { r(c, 14 + i * 7, 72 + j * 11, 4, 7, K.ink); r(c, 15 + i * 7, 73 + j * 11, 2, 3, ['#d9412b', '#f0e6cf', '#f0e6cf', '#ffc04d'][(i * 3 + j) % 4]); }
    r(c, 104, 92, 62, 28, K.ink); r(c, 105, 93, 60, 26, '#8a4f2e'); r(c, 105, 93, 60, 2, '#c98653'); r(c, 108, 80, 30, 13, K.ink); r(c, 109, 81, 28, 11, '#b9432f'); r(c, 142, 72, 20, 21, K.ink); r(c, 143, 73, 18, 19, '#3b4a52'); r(c, 112, 102, 46, 1, K.ink);
    // the map, with a pin in Pune
    r(c, 96, 12, 74, 46, K.ink); r(c, 97, 13, 72, 44, '#9cc3c0'); const q = rng(21); for (let i = 0; i < 60; i++) { const x = 100 + q() * 64, y = 17 + q() * 34; disc(c, x, y, 2 + q() * 4, (x + y) % 3 < 1.6 ? '#d8c98e' : '#9cc3c0'); } r(c, 138, 28, 8, 12, '#d8c98e'); r(c, 140, 40, 4, 6, '#d8c98e'); for (let x = 97; x < 168; x += 12) r(c, x, 13, 1, 44, 'rgba(13,17,25,.16)'); for (let y = 21; y < 56; y += 9) r(c, 97, y, 72, 1, 'rgba(13,17,25,.16)');
    r(c, 182, 12, 48, 108, K.ink); r(c, 183, 13, 46, 106, '#7a3f22'); for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) { r(c, 186 + i * 21, 17 + j * 25, 19, 21, K.ink); r(c, 187 + i * 21, 18 + j * 25, 17, 19, '#a8623a'); r(c, 192 + i * 21, 24 + j * 25, 7, 3, K.amber); }
    light(134, 84, 70); light(42, 44, 58, '#a8f0c0'); light(44, 92, 48); light(133, 36, 52, '#e8e0c0'); light(206, 66, 66); light(120, 116, 48);
    if (room.ext > 90) { const L = -room.ext; floorLamp(c, L + 8, 120, 44); armchair(c, L + 30, 120, '#b8622f', '#e8955a', '#7a3c18'); cabinet(c, L + 78, 120, 3); cabinet(c, L + 106, 120, 2); plant(c, L + 106, 92, 20); if (room.ext > 190) { barrel(c, -38, 120, '#3b4a52', '#7f93a0', '#222d34'); shelf(c, -52, 60, 44, ['books', 'books']); light(-30, 56, 46); } light(L + 90, 100, 60); }
  }
  /** The time now in each city, on real hands. */
  private clocks(c: Ctx) { const y = Radio.clockY(this.up), now = Date.now() / 6e4; ZONES.forEach(([, zone], i) => { const x = 36 + i * 56, m = now + (this.off[zone] ??= offset(zone)), a = ((m % 60) / 60) * 6.283 - 1.571, h = ((m % 720) / 720) * 6.283 - 1.571, s = ((now * 60) % 60) * 0.1047 - 1.571; line(c, x, y, x + Math.cos(h) * 5, y + Math.sin(h) * 5, K.ink, 2); line(c, x, y, x + Math.cos(a) * 8, y + Math.sin(a) * 8, K.ink); line(c, x, y, x + Math.cos(s) * 8, y + Math.sin(s) * 8, K.red); r(c, x, y, 1, 1, K.ink); }); }
  private off: Record<string, number> = {}; static clockY(up: number) { return Math.round(12 - up / 2 - 14); }
  draw(c: Ctx) {
    if (this.up > 50) this.clocks(c);
    for (let i = 0; i < 54; i++) { const y = 34 + Math.sin(i * 0.35 + this.t * 5) * 7 * Math.sin(i * 0.06 + this.t * 0.9); r(c, 16 + i, y, 1, 2, '#7df0a8'); }
    [0, 1, 2].forEach((i) => { const a = Math.sin(this.t * (0.6 + i * 0.4) + i) * 1.2 - 1.57; line(c, 22 + i * 21, 58, 22 + i * 21 + Math.cos(a) * 4, 58 + Math.sin(a) * 4, K.red); });
    const beat = (this.t * 0.8) % 1; disc(c, 142, 38, 2, K.red); r(c, 142, 40, 1, 3, K.ink); c.globalAlpha = 1 - beat; const R = 3 + beat * 12; for (let k = 0; k < 20; k++) r(c, 142 + Math.cos(k * 0.314) * R, 38 + Math.sin(k * 0.314) * R * 0.7, 1, 1, K.red); c.globalAlpha = 1;
    if (this.paper > 0) { const h = this.paper * 24; r(c, 114, 80 - h, 18, h + 1, K.ink); r(c, 115, 81 - h, 16, h, K.cream); for (let i = 0; i < h / 4 - 1; i++) r(c, 117, 84 - h + i * 4, 8 + ((i * 5) % 5), 1, '#8b8571'); }
    disc(c, 152, 82, 6, K.ink); disc(c, 152, 82, 4, '#d8c9a6'); const a = this.t * 3; r(c, 152 + Math.cos(a) * 3, 82 + Math.sin(a) * 3, 1, 1, K.ink); r(c, 152 - Math.cos(a) * 3, 82 - Math.sin(a) * 3, 1, 1, K.ink);
  }
}

/* ===== The engine room: contact, and the launch ===== */
export class Engine extends Scene {
  heat = 0; thrown = 0;
  private moss = blip('Docky', 60, 148, { hat: 'hard' }); private dot = blip('Pyo', 80, 148, { hat: 'hard' }); private sudo = blip('Sudo', 206, 148, { hat: 'wizard', dir: -1 });
  private items: { x: number; y: number; p: number; col: string }[] = [];
  constructor() { super(156); this.ambient = '#8676a8'; this.nap = { x: 156, z: 0 }; /* by the furnace, where it's warm */ this.blips = [this.moss, this.dot, this.sudo]; this.work(this.moss, 0); this.work(this.dot, 1.6); }
  private work(b: Blip, delay: number) {
    const s = this, cols = ['#4b8bbe', '#ee4c2c', '#7ac74f', '#ffd23f', '#c3a6ff', '#5db4ff']; let n = 0;
    this.run((function* (): Co { yield* wait(delay); for (;;) { b.mood = 'ok'; yield* walk(b, 26 + Math.random() * 10, 40); const col = cols[n++ % 6]; b.load = [col]; yield* wait(0.3); b.mood = 'effort'; yield* walk(b, 92, 34); s.items.push({ x: b.x, y: b.y - 20, p: 0, col }); b.load = []; b.mood = 'happy'; yield* wait(0.5); s.heat = Math.min(1.2, s.heat + 0.5); } })());
  }
  paint(c: Ctx) {
    wall(c, 240, 156, '#6e3322', '#471d14', '#8f4a30', 30); const L = -room.ext, T = -room.up; for (let y = 12 - Math.floor(Math.max(0, room.up - 14) / 10) * 10, k = 0; y < 148; y += 10, k++) for (let x = -Math.floor(room.ext / 20) * 20 + (k % 2 ? 0 : 10); x < 240; x += 20) { r(c, x, y, 20, 1, '#5a2a1c'); r(c, x, y, 1, 10, '#5a2a1c'); }
    const pipe = (x: number, y: number, w: number, h: number) => { r(c, x - 1, y - 1, w + 2, h + 2, K.ink); r(c, x, y, w, h, '#cf8246'); if (w > h) { r(c, x, y + 1, w, 1, '#ffcf98'); r(c, x, y + h - 2, w, 2, '#94532a'); } else { r(c, x + 1, y, 1, h, '#ffcf98'); r(c, x + w - 2, y, 2, h, '#94532a'); } };
    pipe(L, 18, 228 - L, 7); pipe(34, 18, 7, 40); pipe(194, 18, 7, 46); pipe(112, T + 4, 12, 46 - T); if (L < -90) { pipe(L + 20, 18, 9, 130); pipe(L + 20, 92, 60, 7); pipe(L + 74, 92, 7, 56); disc(c, L + 24, 76, 8, K.ink); for (let i = 0; i < 6; i++) line(c, L + 24, 76, L + 24 + Math.cos(i * 1.047) * 6, 76 + Math.sin(i * 1.047) * 6, K.red, 2); disc(c, L + 24, 76, 2, K.amber); barrel(c, L + 36, 148, '#c9a53c', '#ffe69a', '#8a6d1f'); barrel(c, L + 92, 148); barrel(c, L + 112, 148, '#b94a3a', '#f09a86', '#7a2a20'); crate(c, L + 136, 128, 20, 20, '#8a4f2e', 'rgba(0,0,0,.3)'); if (L < -190) { crate(c, -30, 130, 18, 18, '#59656f', 'rgba(0,0,0,.3)'); crate(c, -28, 114, 16, 16, '#4b8bbe', 'rgba(0,0,0,.3)'); } light(L + 60, 110, 70, '#f0b080'); light(L + 140, 120, 54, '#f0b080'); } [60, 150, 176].forEach((x) => { r(c, x, 15, 5, 13, K.ink); r(c, x + 1, 16, 3, 11, '#94532a'); });
    // furnace
    r(c, 88, 48, 62, 100, K.ink); r(c, 89, 49, 60, 98, '#46525a'); r(c, 89, 49, 60, 3, '#8d9ba2'); r(c, 92, 54, 2, 90, '#5f6d75'); for (let y = 58; y < 142; y += 12) { r(c, 91, y, 1, 1, '#c3ced2'); r(c, 146, y, 1, 1, '#c3ced2'); } disc(c, 119, 100, 25, K.ink); disc(c, 119, 100, 23, '#8d9ba2'); disc(c, 119, 100, 20, K.ink);
    // fuel crates
    [['#4b8bbe', 8, 130], ['#ee4c2c', 8, 112], ['#7ac74f', 27, 130]].forEach(([col, x, y]) => crate(c, x as number, y as number, 18, 18, col as string, 'rgba(0,0,0,.35)'));
    r(c, 6, 60, 60, 11, K.ink); r(c, 7, 61, 58, 9, K.yellow); text(c, 'FUEL: STACK', 14, 63, K.ink);
    // gauge and lever
    disc(c, 176, 66, 15, K.ink); disc(c, 176, 66, 13, K.bone); for (let i = 0; i < 9; i++) { const a = Math.PI * 0.8 + i * 0.175 * Math.PI; r(c, 176 + Math.cos(a) * 10, 66 + Math.sin(a) * 10, 1, 1, i > 6 ? K.red : K.ink); }
    r(c, 166, 124, 34, 24, K.ink); r(c, 167, 125, 32, 22, K.amber); for (let i = 0; i < 34; i += 8) line(c, 167 + i, 146, 173 + i, 140, K.ink, 2); r(c, 167, 125, 32, 2, '#ffe6a8'); sign(c, 'LAUNCH', 168, 129, K.red, '#fff'); light(119, 104, 104, '#ffb070'); light(36, 90, 62, '#f0c090'); light(182, 84, 60); light(190, 130, 54);
  }
  step(dt: number) { this.heat = Math.max(0.35, this.heat - dt * 0.25); this.items = this.items.filter((i) => (i.p += dt / 0.45) < 1); if (this.thrown > 0) { this.heat = 1.4; this.sudo.pose = 'cheer'; this.sudo.mood = 'happy'; } else { this.sudo.pose = 'down'; this.sudo.mood = 'ok'; } }
  draw(c: Ctx) {
    const h = this.heat; c.save(); c.beginPath(); c.arc(119.5, 100.5, 19, 0, 7); c.clip(); r(c, 99, 80, 42, 42, '#5a1208');
    for (let x = 0; x < 42; x++) { const f = (Math.sin(x * 0.7 + this.t * 11) + Math.sin(x * 0.31 - this.t * 7)) * 4 * h + 16 * h + 8; r(c, 99 + x, 121 - f, 1, f, '#d9412b'); r(c, 99 + x, 121 - f * 0.68, 1, f, '#ff8a2e'); r(c, 99 + x, 121 - f * 0.36, 1, f, '#ffe08a'); }
    c.restore(); for (let i = 0; i < 5; i++) r(c, 103 + i * 8, 82, 2, 37, K.ink); glow(c, 119, 104, Math.round(8 + h * 7) * 4, '#ff8a2e', 0.5);
    const a = Math.PI * 0.8 + Math.min(1.35, h) * Math.PI + Math.sin(this.t * 9) * 0.05; line(c, 176, 66, 176 + Math.cos(a) * 9, 66 + Math.sin(a) * 9, K.red); disc(c, 176, 66, 1, K.ink);
    const k = this.thrown > 0 ? 1 : -1; line(c, 183, 124, 183 + k * 10, 104, K.ink, 3); line(c, 183, 124, 183 + k * 10, 104, K.steelL, 1); disc(c, 184 + k * 10, 102, 4, K.ink); disc(c, 184 + k * 10, 102, 3, K.red);
  }
  over(c: Ctx) { this.items.forEach((i) => { const x = i.x + (119 - i.x) * i.p, y = i.y + (98 - i.y) * i.p - Math.sin(i.p * Math.PI) * 16; crate(c, x - 4, y - 4, 9, 9, i.col, 'rgba(0,0,0,.35)'); }); }
  hot(x: number, y: number) { return x > 164 && x < 202 && y > 96 && y < 148; }
  onLever: () => void = () => {};
  hit(x: number, y: number) { if (this.hot(x, y)) this.onLever(); }
}

/* ===== The hull, the nose and the tail ===== */
/** The shell around a deck that runs the full width of the screen: just the cut edges, the floor and the lift shaft. */
export function shell(c: Ctx, w: number, h: number, X: number) {
  r(c, 0, 0, w, h, K.ink); r(c, 0, 0, 3, h, K.bone); r(c, 0, 0, 1, h, '#fffaf0'); r(c, 4, 0, 3, h, K.red); for (let y = 0; y < h; y += 4) r(c, 4, y, 3, 1, '#ff9a80');
  r(c, w - 3, 0, 3, h, K.boneD); r(c, w - 7, 0, 3, h, K.red); for (let y = 0; y < h; y += 4) r(c, w - 7, y, 3, 1, '#ff9a80'); for (let y = 5; y < h; y += 9) { r(c, 1, y, 1, 1, K.boneDD); r(c, w - 2, y, 1, 1, K.boneDD); }
  r(c, X - 3, 0, 2, h, K.boneD); r(c, X, 0, 24, h, '#1a2230'); for (let y = h % 8; y < h; y += 8) r(c, X, y, 24, 1, '#253044'); r(c, X + 2, 0, 1, h, '#56657a'); r(c, X + 21, 0, 1, h, '#56657a');
  const y = h - 8; r(c, 7, y, X - 7, 8, K.ink); r(c, 8, y + 1, X - 9, 6, K.boneD); r(c, 8, y + 1, X - 9, 1, '#fffaf0'); r(c, 8, y + 5, X - 9, 2, K.red); for (let x = 8; x < X - 2; x += 4) r(c, x, y + 5, 1, 2, '#ff9a80');
}
export const W = 312, IN = 22, SHAFT = 266; /* art width of the ship; where decks start; where the lift runs */
export function hull(c: Ctx, h: number, last = false) {
  r(c, 13, 0, 286, h, K.ink); r(c, 14, 0, 284, h, K.bone); r(c, 14, 0, 2, h, '#fffaf0'); r(c, 293, 0, 5, h, K.boneD);
  for (let y = 5; y < h; y += 9) { r(c, 16, y, 1, 1, K.boneDD); r(c, 295, y, 1, 1, K.boneDD); }
  // the cut edge, striped the way cutaway drawings mark sliced metal
  r(c, 18, 0, 276, h, K.ink); r(c, 19, 0, 2, h, K.red); r(c, 291, 0, 2, h, K.red); for (let y = 0; y < h; y += 4) { r(c, 19, y, 2, 1, '#ff9a80'); r(c, 291, y, 2, 1, '#ff9a80'); }
  r(c, SHAFT - 4, 0, 4, h, K.ink); r(c, SHAFT - 3, 0, 2, h, K.boneD);
  r(c, SHAFT, 0, 24, h, '#1a2230'); for (let y = 0; y < h; y += 8) r(c, SHAFT, y, 24, 1, '#253044'); r(c, SHAFT + 2, 0, 1, h, '#56657a'); r(c, SHAFT + 21, 0, 1, h, '#56657a');
  if (!last) { const y = h - 8; r(c, 18, y, 248, 8, K.ink); r(c, 19, y + 1, 246, 6, K.boneD); r(c, 19, y + 1, 246, 1, '#fffaf0'); r(c, 19, y + 5, 246, 2, K.red); for (let x = 19; x < 264; x += 4) r(c, x, y + 5, 1, 2, '#ff9a80'); }
}
/* The shuttle: one room with its own little hull, for the pages away from the ship. */
export const CAP = 46, BASE = 44;
export function cap(c: Ctx) {
  const cx = 156; r(c, cx + 60, 0, 1, 20, K.ink); r(c, cx + 61, 2, 1, 18, K.steelL); r(c, cx + 57, 6, 8, 1, K.ink);
  for (let y = 10; y < CAP; y++) { const h = Math.round(143 * Math.sqrt(1 - Math.pow((CAP - y) / (CAP - 9), 2.6))); r(c, cx - h, y, h * 2, 1, K.ink); if (h < 3) continue; const red = y > 30 && y < 37; r(c, cx - h + 1, y, h * 2 - 2, 1, red ? K.red : K.bone); r(c, cx - h + 1, y, 3, 1, red ? '#ff8a70' : '#fffaf0'); for (let i = 0; i < 70; i++) if (i / 70 > BAYER[(y & 3) * 4 + ((i + h) & 3)] * 1.2) r(c, cx + h - 71 + i, y, 1, 1, red ? K.redD : K.boneD); }
  for (let x = -110; x <= 110; x += 12) r(c, cx + x, 41, 1, 1, K.boneDD); r(c, 18, CAP - 1, 276, 1, K.ink);
}
export function base(c: Ctx) {
  const cx = 156; for (let y = 0; y < 16; y++) { const h = Math.round(143 - Math.pow(y / 16, 2) * 14); r(c, cx - h, y, h * 2, 1, K.ink); r(c, cx - h + 1, y, h * 2 - 2, 1, K.bone); r(c, cx - h + 1, y, 3, 1, '#fffaf0'); for (let i = 0; i < 70; i++) if (i / 70 > BAYER[(y & 3) * 4 + ((i + h) & 3)] * 1.2) r(c, cx + h - 71 + i, y, 1, 1, K.boneD); }
  r(c, cx - 129, 16, 258, 2, K.ink); for (const o of [-84, 84]) for (let y = 0; y < 12; y++) { const h = 9 + Math.round(Math.sqrt(y) * 3.4); r(c, cx + o - h - 1, 18 + y, h * 2 + 2, 1, K.ink); if (y < 10) for (let x = -h; x < h; x++) r(c, cx + o + x, 18 + y, 1, 1, x % 5 === 0 ? '#2a323b' : x < -h * 0.4 ? '#b9c3c4' : x < h * 0.3 ? '#667680' : '#3d4750'); }
}
export function jets(c: Ctx, t: number) { for (const o of [-84, 84]) for (let x = -15; x <= 15; x++) { const u = 1 - (x / 16) ** 2, l = u * (9 + Math.sin(x * 0.7 + t * 19 + o) * 2 + Math.sin(t * 13 - x) * 1.5); r(c, 156 + o + x, 30, 1, l, '#ff8a2e'); r(c, 156 + o + x, 30, 1, l * 0.55, '#ffe08a'); } }
