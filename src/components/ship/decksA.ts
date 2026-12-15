/* eslint-disable @typescript-eslint/no-this-alias -- crew scripts are generators, which cannot be arrow functions */
import { type Co, type Ctx, K, all, blip, climb, dither, disc, ease, glow, hop, line, r, rng, sign, text, tw, tween, wait, walk } from './px';
import { barrel, books, armchair, floorLamp, globe, ladder, plant, plate, server, shelf, toolchest, tyres } from './props';
import { Scene, crate, lamp, light, pane, room, wall } from './scene';
import { PARTS, QUESTIONS, SEARCHERS, type SearchId, fuse } from './data';

/* ===== The archive: how Zenius answers ===== */
type Pile = { d: number; x: number; votes: string[] };
type Fly = { x0: number; y0: number; x1: number; y1: number; p: number; col: string; done: () => void };
export class Archive extends Scene {
  on: Record<SearchId, boolean> = { faiss: true, query: true, rooty: true }; phase = 0; onPhase: (p: number) => void = () => {};
  private page = 0; private card = -1; private piles: Pile[] = []; private fly: Fly[] = [];
  private crew = { faiss: blip('Faiss', 30, 172), query: blip('Query', 46, 172), rooty: blip('Rooty', 62, 172) };
  private sonnet = blip('Sonnet', 190, 172);
  static LADDER = [40, 120, 200];
  constructor() { super(180); this.ambient = '#9288b6'; this.nap = { x: 13, z: 20 }; this.blips = [this.sonnet, this.crew.rooty, this.crew.query, this.crew.faiss]; this.run(this.idle()); }
  paint(c: Ctx) {
    wall(c, 240, 180, '#5a2d2a', '#3b1b1d', '#743b34', 78);
    const q = rng(11), cols = ['#b8492f', '#d98a2b', '#3f7f73', '#2f5d8a', '#e2c98f', '#7a3550', '#8aa14a', '#c9683b'];
    const T = 12 - Math.floor(Math.max(0, room.up - 14) / 18) * 18, tall = Math.ceil((30 - T) / 18) - 1; // shelves run up to the ceiling and off to the left
    for (let bay = -Math.ceil(room.ext / 78); bay < 3; bay++) {
      const x0 = 5 + bay * 78;
      r(c, x0, T, 74, 140 - T, K.ink); r(c, x0 + 1, T + 1, 72, 138 - T, '#3a1c15');
      for (let row = -tall; row < 7; row++) {
        const y = 30 + row * 18; r(c, x0 + 1, y, 72, 2, '#9a5b35'); r(c, x0 + 1, y + 2, 72, 1, '#5f3420');
        let x = x0 + 3;
        while (x < x0 + 68) { if (q() < 0.12) { x += 4 + q() * 5; continue; } const w = 2 + Math.floor(q() * 3), h = 9 + Math.floor(q() * 5), col = cols[Math.floor(q() * cols.length)]; r(c, x, y - h, w, h, col); r(c, x + w - 1, y - h, 1, h, 'rgba(0,0,0,.28)'); if (w > 2) r(c, x, y - h + 2, w, 1, 'rgba(255,240,200,.5)'); x += w + (q() < 0.15 ? 1 : 0); }
      }
      r(c, x0, T, 2, 140 - T, '#8a4f2e'); r(c, x0 + 72, T, 2, 140 - T, '#8a4f2e');
    }
    Archive.LADDER.forEach((x) => { r(c, x - 5, T + 8, 1, 164 - T, K.ink); r(c, x + 5, T + 8, 1, 164 - T, K.ink); r(c, x - 4, T + 8, 1, 164 - T, '#e0b777'); r(c, x + 4, T + 8, 1, 164 - T, '#e0b777'); for (let y = T + 12; y < 170; y += 6) { r(c, x - 3, y, 7, 1, '#c08f50'); r(c, x - 3, y + 1, 7, 1, K.ink); } });
    ['MEANING', 'WORDS', 'LINKS'].forEach((s, bay) => { const x = 42 + bay * 78 - (tw(s) + 12) / 2, y = room.up > 40 ? -6 : 8; if (y < 0) for (const k of [8, tw(s) + 3]) r(c, x + k, y - 12, 1, 12, K.ink); plate(c, s, x, y, SEARCHERS[bay].col); });
    dither(c, -room.ext, 140, 240 + room.ext, 32, '#2a1214', (_u, v) => 0.55 + v * 0.3);
    r(c, 6, 3 - room.up, 14, 136 + room.up, K.ink); r(c, 7, 3 - room.up, 12, 135 + room.up, '#9fb7b3'); r(c, 9, 3 - room.up, 2, 135 + room.up, '#e4f1ee'); for (let y = 20 - Math.floor(room.up / 24) * 24; y < 136; y += 24) r(c, 5, y, 16, 3, '#8a4f2e');
    r(c, 3, 152, 20, 20, K.ink); r(c, 4, 153, 18, 18, '#8a4f2e'); r(c, 4, 153, 18, 2, '#c98653');
    r(c, 78, 148, 104, 4, K.ink); r(c, 79, 149, 102, 2, '#d99a5a'); r(c, 84, 152, 3, 20, K.ink); r(c, 173, 152, 3, 20, K.ink);
    for (let i = 0; i < 5; i++) { r(c, 82 + i * 20, 152, 16, 7, '#5f3420'); text(c, String(i + 1), 89 + i * 20, 153, i < 2 ? K.amber : '#b98a63'); }
    r(c, 200, 152, 38, 20, K.ink); r(c, 201, 153, 36, 18, '#2f5d5a'); r(c, 201, 153, 36, 2, '#5fa39b'); r(c, 206, 142, 22, 10, K.ink); r(c, 207, 145, 20, 6, '#d8c9a6'); r(c, 209, 147, 16, 1, '#8d7f60'); r(c, 209, 149, 16, 1, '#8d7f60');
    lamp(c, 79, 4, K.amber, 92); lamp(c, 157, 4, K.amber, 92); light(130, 140, 74, '#e6b88a'); glow(c, 218, 138, 34, K.amber, 0.3); light(216, 140, 56);
    if (room.ext > 90) { const L = -room.ext; ladder(c, -30, 172, 120); floorLamp(c, L + 8, 172); armchair(c, L + 30, 172, '#2f6f5a', '#5fae8f', '#1c4a3b'); books(c, L + 74, 172, 6); globe(c, L + 106, 172); if (room.ext > 190) books(c, -60, 172, 4); light(L + 70, 150, 60, '#c99a6a'); }
  }
  draw(c: Ctx) {
    if (this.card >= 0) { const y = this.card * 144; r(c, 8, y, 10, 8, K.ink); r(c, 9, y + 1, 8, 6, K.cream); r(c, 10, y + 3, 6, 1, K.red); r(c, 10, y + 5, 4, 1, K.red); }
    if (this.page > 0) { const h = Math.round(this.page * 26); r(c, 211, 143 - h, 13, h + 1, K.ink); r(c, 212, 144 - h, 11, h, K.cream); for (let i = 0; i < h / 3 - 1; i++) r(c, 213, 146 - h + i * 3, i % 4 === 3 ? 5 : 9, 1, '#8b8571'); if (this.phase >= 5) { r(c, 220, 146 - h, 2, 2, K.red); r(c, 220, 152 - h, 2, 2, K.red); } }
    this.piles.forEach((p) => p.votes.forEach((col, i) => { const y = 144 - i * 5; r(c, p.x - 7, y - 1, 15, 6, K.ink); r(c, p.x - 6, y, 13, 4, col); r(c, p.x - 4, y, 1, 4, 'rgba(255,255,255,.6)'); r(c, p.x + 5, y + 1, 2, 2, K.cream); }));
  }
  over(c: Ctx) { this.fly.forEach((f) => { const x = f.x0 + (f.x1 - f.x0) * f.p, y = f.y0 + (f.y1 - f.y0) * f.p - Math.sin(f.p * Math.PI) * 22; r(c, x - 7, y - 1, 15, 6, K.ink); r(c, x - 6, y, 13, 4, f.col); }); }
  step(dt: number) {
    this.fly = this.fly.filter((f) => { f.p += dt / 0.38; if (f.p >= 1) { f.done(); return false; } return true; });
    SEARCHERS.forEach((s) => { const b = this.crew[s.id]; b.off = !this.on[s.id] && !b.held; });
  }
  private set(p: number) { this.phase = p; this.onPhase(p); }
  private toss(x0: number, y0: number, x1: number, y1: number, col: string, done: () => void) { this.fly.push({ x0, y0, x1, y1, p: 0, col, done }); }
  private slot(i: number) { return 90 + i * 20; }

  ask(i: number) {
    this.stop(); this.fly = []; this.piles = []; this.page = 0; this.card = -1;
    this.blips.forEach((b) => { b.load = []; b.moving = b.climbing = false; b.pose = 'down'; b.mood = 'ok'; b.hop = 0; if (!b.held && b.fall === null) b.y = this.floor; });
    const ids = SEARCHERS.filter((s) => this.on[s.id]).map((s) => s.id), Q = QUESTIONS[i], rank = fuse(Q, ids);
    const colour = (id: SearchId) => SEARCHERS.find((k) => k.id === id)!.col;
    if (this.still) { this.piles = rank.map((x, n) => ({ d: x.d, x: this.slot(n), votes: ids.filter((s) => Q.found[s].includes(x.d)).map(colour) })); this.page = 1; this.set(5); return; }
    const self = this, home = { faiss: 30, query: 46, rooty: 62 };
    const order: number[] = []; // articles in the order they land on the table
    function* fetch(id: SearchId, bay: number): Co {
      const b = self.crew[id], col = colour(id), lx = Archive.LADDER[bay], found = Q.found[id];
      yield* hop(b, 1, 5); b.mood = 'effort';
      yield* walk(b, lx, id === 'faiss' ? 105 : 82); yield* climb(b, 50 + bay * 18, 74);
      b.pose = 'reach'; for (let k = 0; k < found.length; k++) { b.dir = k % 2 ? -1 : 1; yield* wait(0.16); b.load = [...b.load, col]; }
      b.pose = 'down'; yield* climb(b, self.floor, 90); yield* walk(b, 84 + bay * 14, 70); b.mood = 'happy';
      for (const d of found) {
        if (!order.includes(d)) { order.push(d); self.piles.push({ d, x: self.slot(order.length - 1), votes: [] }); }
        const p = self.piles.find((z) => z.d === d)!; b.load = b.load.slice(1);
        self.toss(b.x, b.y - 24, p.x, 144 - p.votes.length * 5, col, () => p.votes.push(col)); yield* wait(0.17);
      }
      yield* wait(0.35); yield* walk(b, home[id], 80); b.dir = 1; b.mood = 'ok';
    }
    this.set(1);
    this.run((function* (): Co {
      const go = ids.map((id) => ({ id, bay: SEARCHERS.findIndex((s) => s.id === id) }));
      yield* all(...go.map((g) => walk(self.crew[g.id], home[g.id], 110)), tween(0.7, (p) => { self.card = p * p; }));
      yield* wait(0.45);
      self.set(2); yield* all(...go.map((g) => fetch(g.id, g.bay)));
      self.set(3); const from = self.piles.map((p) => p.x);
      yield* tween(0.8, (p) => self.piles.forEach((z, n) => { z.x = from[n] + (self.slot(rank.findIndex((x) => x.d === z.d)) - from[n]) * ease(p); }));
      yield* wait(0.5); self.sonnet.mood = 'wow'; self.sonnet.dir = 1;
      rank.slice(0, 2).forEach((x, n) => { const p = self.piles.find((z) => z.d === x.d)!; self.toss(p.x, 130, 206 + n * 6, 138, K.cream, () => {}); });
      yield* wait(0.5); self.set(4); self.sonnet.mood = 'ok'; self.sonnet.pose = 'type';
      yield* tween(1.7, (p) => { self.page = p; });
      self.sonnet.pose = 'cheer'; self.sonnet.mood = 'happy'; self.set(5); yield* hop(self.sonnet, 2, 5); self.sonnet.pose = 'down'; self.sonnet.mood = 'ok';
      yield* self.idle();
    })());
  }
  private *idle(): Co {
    const self = this;
    const pace = function* (id: SearchId, a: number, z: number): Co { for (;;) { yield* wait(2 + Math.random() * 4); if (self.on[id]) yield* walk(self.crew[id], a + Math.random() * (z - a), 30); } };
    yield* all(pace('faiss', 26, 44), pace('query', 48, 100), pace('rooty', 104, 176));
  }
}

/* ===== The vehicle bay: SAMIKSHA compares two trucks part by part ===== */
type Box = [x: number, y: number, w: number, h: number];
const BOX: Box[] = [[0, 2, 56, 27], [61, 5, 24, 27], [57, -4, 3, 32], [31, 34, 15, 7], [83, 24, 3, 5], [78, 32, 10, 4], [65, 33, 13, 13], [17, 33, 13, 13], [2, 33, 13, 13]];
const OUT: [number, number][] = [[-2, -38], [4, -34], [2, -22], [2, 8], [9, -6], [8, 4], [7, 9], [-1, 9], [-6, 9]];
export class Bay extends Scene {
  state = [0, 0, 0, 1, 2, 0, 0, 0, 0]; /* each part on the right-hand truck: 0 same, 1 other revision, 2 missing */
  onChange: (s: number[]) => void = () => {};
  private checked = PARTS.length; private e = 0; private scan = -1;
  private torch = blip('Torch', 126, 160, { hat: 'hard' }); private docky = blip('Docky', 90, 160); private tensor = blip('Tensor', 48, 160, { hat: 'band' });
  static AX = 14; static BX = 138; static Y = 88;
  constructor() { super(168); this.ambient = '#94a2c6'; this.blips = [this.docky, this.tensor, this.torch]; this.work(); }
  private work() {
    const { docky, tensor } = this;
    this.run((function* (): Co { for (;;) { yield* walk(docky, 70 + Math.random() * 20, 34); docky.pose = 'type'; yield* wait(2); docky.pose = 'down'; yield* walk(docky, 150 + Math.random() * 60, 34); docky.pose = 'type'; yield* wait(2.4); docky.pose = 'down'; } })());
    this.run((function* (): Co { for (;;) { tensor.mood = 'effort'; for (let i = 0; i < 4; i++) { tensor.load = ['#59656f']; yield* wait(0.7); tensor.load = []; yield* wait(0.5); } tensor.mood = 'happy'; yield* wait(2.5); } })());
  }
  paint(c: Ctx) {
    wall(c, 240, 168, '#46605a', '#31453f', '#57766e', 48);
    const L = -room.ext; r(c, L, 12, 240 - L, 5, K.ink); r(c, L, 13, 240 - L, 3, K.amber); for (let x = L - 4; x < 240; x += 12) for (let i = 0; i < 3; i++) r(c, x + i, 13 + i, 6, 1, K.ink);
    for (let i = 0; i < 6; i++) { const X = 106 + (i % 2) * 14, Y = 30 + Math.floor(i / 2) * 16; r(c, X, Y, 13, 14, K.ink); r(c, X + 1, Y + 1, 11, 12, ['#b8492f', '#d98a2b', '#2f5d8a', '#7f8b91', '#3f7f73', '#c9b27c'][i]); r(c, X + 1, Y + 6, 11, 1, 'rgba(0,0,0,.3)'); }
    [Bay.AX, Bay.BX].forEach((x, i) => { [18, 62].forEach((d) => { r(c, x + d, 138, 8, 22, K.ink); r(c, x + d + 1, 138, 6, 22, K.steelL); r(c, x + d + 4, 138, 3, 22, K.steel); }); r(c, x - 6, 134, 98, 5, K.ink); r(c, x - 5, 135, 96, 3, K.amber); for (let k = 0; k < 96; k += 8) r(c, x - 5 + k, 135, 4, 3, K.ink); sign(c, i ? 'TRUCK B' : 'TRUCK A', x - 4, 22, K.bone, K.ink); });
    if (room.up > 44) { const y = 22 - room.up; r(c, 0, y, 240, 7, K.ink); r(c, 0, y + 1, 240, 5, K.amberD); r(c, 0, y + 1, 240, 1, K.amber); for (let x = 4; x < 240; x += 8) r(c, x, y + 3, 4, 2, '#7a4a16'); }
    lamp(c, 60, 16, K.cream, 96); lamp(c, 182, 16, K.cream, 96); light(120, 130, 70, '#c9b894');
    if (L < -90) { lamp(c, L + 70, 16, K.cream, 96); toolchest(c, L + 12, 160); tyres(c, L + 56, 160, 3); tyres(c, L + 84, 160, 2, K.red); barrel(c, L + 122, 160, '#c9683b', '#f0a070', '#8a4020'); if (L < -190) { crate(c, -44, 140, 20, 20, '#a8813a', 'rgba(0,0,0,.3)'); crate(c, -40, 124, 16, 16, '#3f7f73', 'rgba(0,0,0,.3)'); } plate(c, 'TWO LISTS IN, ONE ANSWER OUT', -126, 4 - Math.min(22, room.up), K.bone); }
  }
  private part(c: Ctx, i: number, x: number, y: number, st: number) {
    const [bx, by, w, h] = BOX[i], X = Math.round(x + bx), Y = Math.round(y + by), alt = st === 1;
    if (st === 2) { c.fillStyle = K.amber; for (let k = 0; k < w; k += 3) { c.fillRect(X + k, Y, 1, 1); c.fillRect(X + k, Y + h - 1, 1, 1); } for (let k = 0; k < h; k += 3) { c.fillRect(X, Y + k, 1, 1); c.fillRect(X + w - 1, Y + k, 1, 1); } return; }
    if (i >= 6) { disc(c, X + 6, Y + 6, 7, K.ink); disc(c, X + 6, Y + 6, 6, '#262d36'); disc(c, X + 6, Y + 6, 3, alt ? '#f5f0e2' : '#e0a63a'); r(c, X + 6, Y + 6, 1, 1, K.ink); return; }
    r(c, X - 1, Y - 1, w + 2, h + 2, K.ink);
    if (i === 0) { r(c, X, Y, w, h, alt ? '#3fb8a4' : '#f0e6cf'); r(c, X, Y, w, 2, alt ? '#7fe0cf' : '#fffaf0'); r(c, X, Y + h - 5, w, 5, alt ? '#2b8073' : '#cfc09c'); if (!alt) r(c, X, Y + 10, w, 4, K.red); for (let k = 7; k < w; k += 8) r(c, X + k, Y + 2, 1, h - 4, 'rgba(0,0,0,.16)'); }
    if (i === 1) { const d = alt ? '#325a99' : '#a5331f'; r(c, X, Y, w, h, alt ? '#4a7fd0' : '#dc4a32'); r(c, X, Y + h - 6, w, 6, d); r(c, X + w - 3, Y, 3, 4, K.ink); r(c, X + 9, Y + 4, 13, 10, K.ink); r(c, X + 10, Y + 5, 11, 8, '#a9dbe6'); r(c, X + 12, Y + 5, 3, 8, '#e3f6fa'); r(c, X + 3, Y + 16, 5, 1, K.ink); r(c, X + 12, Y + 17, 10, 1, d); }
    if (i === 2) { r(c, X, Y, w, h, alt ? '#d08a4c' : K.steelL); r(c, X + 2, Y, 1, h, alt ? '#8a5527' : K.steel); }
    if (i === 3) { r(c, X, Y, w, h, alt ? '#f08a3c' : K.steelL); r(c, X, Y + 1, w, 1, '#fff'); r(c, X + 4, Y, 1, h, K.ink); r(c, X + 10, Y, 1, h, K.ink); }
    if (i === 4) r(c, X, Y, w, h, alt ? '#8fe06a' : '#ffe68a');
    if (i === 5) { r(c, X, Y, w, h, alt ? '#e2c98f' : K.steelD); r(c, X, Y, w, 1, K.steelL); }
  }
  /** A hoist that carries a spare wheel up and down the roof. */
  private hoist(c: Ctx) { const y = 22 - this.up, u = (this.t * 0.035) % 2, x = 24 + (u < 1 ? ease(u) : ease(2 - u)) * 190, s = Math.sin(this.t * 1.6) * 1.5, l = 14; r(c, x - 9, y - 2, 19, 10, K.ink); r(c, x - 8, y - 1, 17, 8, K.red); r(c, x - 8, y - 1, 17, 2, '#ff8a70'); line(c, x, y + 8, x + s, y + l, K.ink, 2); disc(c, x + s, y + l + 7, 8, K.ink); disc(c, x + s, y + l + 7, 7, '#262d36'); disc(c, x + s, y + l + 7, 4, K.amber); disc(c, x + s, y + l + 7, 1, K.ink); }
  draw(c: Ctx) {
    if (this.up > 44) this.hoist(c);
    const e = ease(this.e), frame = (X: number, Y: number, W: number, H: number, col: string) => { r(c, X, Y, W, 1, col); r(c, X, Y + H - 1, W, 1, col); r(c, X, Y, 1, H, col); r(c, X + W - 1, Y, 1, H, col); };
    const over = this.ptr ? this.partAt(this.ptr.x, this.ptr.y) : -1;
    [Bay.AX, Bay.BX].forEach((x0, side) => {
      r(c, x0 - 1, Bay.Y + 29, 88, 5, K.ink); r(c, x0, Bay.Y + 30, 86, 3, K.steelD);
      [0, 2, 1, 3, 5, 4, 8, 7, 6].forEach((i) => {
        const x = x0 + OUT[i][0] * e, y = Bay.Y + OUT[i][1] * e, [bx, by, w, h] = BOX[i], bad = this.state[i] !== 0;
        this.part(c, i, x, y, side ? this.state[i] : 0);
        if (i < this.checked && bad && Math.floor(this.t * 3) % 2 === 0) frame(Math.round(x + bx) - 3, Math.round(y + by) - 3, w + 6, h + 6, K.yellow);
        else if (side && over === i) frame(Math.round(x + bx) - 3, Math.round(y + by) - 3, w + 6, h + 6, K.cream);
      });
      if (this.scan >= 0) { const x = x0 - 8 + this.scan * 108; r(c, x, 22, 1, 112, '#baf3ff'); c.globalAlpha = 0.25; r(c, x - 8, 22, 8, 112, '#6fdcf0'); c.globalAlpha = 1; glow(c, x, 80, 30, '#6fdcf0', 0.3); }
    });
    const bad = this.state.filter((s) => s).length, scanning = this.checked < PARTS.length;
    sign(c, scanning ? 'SCAN' : bad + ' DIFF', scanning ? 109 : 107, 82, scanning ? '#baf3ff' : bad ? K.yellow : K.green, K.ink);
  }
  private partAt(x: number, y: number) { for (const i of [6, 7, 8, 3, 4, 5, 2, 1, 0]) { const [bx, by, w, h] = BOX[i], e = ease(this.e), X = Bay.BX + bx + OUT[i][0] * e, Y = Bay.Y + by + OUT[i][1] * e; if (x >= X - 1 && x <= X + w + 1 && y >= Y - 1 && y <= Y + h + 1) return i; } return -1; }
  hot(x: number, y: number) { return this.partAt(x, y) >= 0; }
  hit(x: number, y: number) { const i = this.partAt(x, y); if (i >= 0) this.swap(i); }
  swap(i: number) { this.state = this.state.map((s, k) => (k === i ? (s + 1) % 3 : s)); this.compare(); }
  compare() {
    this.onChange(this.state);
    if (this.still) { this.checked = PARTS.length; return; }
    this.stop(); this.work();
    const s = this; s.checked = 0;
    this.run((function* (): Co {
      const e0 = s.e; s.torch.pose = 'cheer';
      yield* tween(0.55, (p) => { s.e = e0 + (1 - e0) * p; });
      yield* tween(1.1, (p) => { s.scan = p; s.checked = Math.floor(p * (PARTS.length - 0.5)); }); s.scan = -1; s.checked = PARTS.length;
      s.torch.mood = s.state.some((k) => k) ? 'wow' : 'happy'; yield* wait(1.5); s.torch.pose = 'down'; s.torch.mood = 'ok';
      yield* tween(0.7, (p) => { s.e = 1 - p; });
    })());
  }
}

/* ===== The docking bay: Claude on one side, Zendesk on the other, Emcee in between ===== */
type Bit = { x: number; y: number; tx: number; ty: number; p: number; col: string };
export class Dock extends Scene {
  phase = 3; onPhase: (p: number) => void = () => {};
  private pulse = 0; private door = 0; private gone: number[] = []; private bits: Bit[] = [];
  private emcee = blip('Emcee', 62, 136); private relay = blip('Relay', 80, 136);
  static USE = [[17, 41], [8], [52]]; /* which tools each example takes off the wall */
  constructor() { super(144); this.ambient = '#8490c4'; this.blips = [this.relay, this.emcee]; this.idle(); }
  private cell(i: number): [number, number] { return [70 + (i % 15) * 7, 26 + Math.floor(i / 15) * 14]; }
  private idle() { const { relay } = this; this.run((function* (): Co { for (;;) { yield* wait(2 + Math.random() * 3); yield* walk(relay, 80 + Math.random() * 90, 30); } })()); }
  paint(c: Ctx) {
    wall(c, 240, 144, '#2a4668', '#1b2f49', '#3a5d85');
    const tall = room.up - 40; if (tall > 24) { const h = Math.min(96, tall); pane(c, 10, -14 - h, 220, h, 44); }
    r(c, 6, 14, 48, 122, K.ink); r(c, 7, 15, 46, 120, '#14202f'); for (let i = 0; i < 4; i++) { r(c, 9, 24 + i * 28, 3, 14, K.steelD); r(c, 48, 24 + i * 28, 3, 14, K.steelD); }
    r(c, 16, 104, 28, 32, K.ink); r(c, 17, 105, 26, 30, '#8a4f2e'); r(c, 17, 105, 26, 3, '#d98a5a'); sign(c, 'CLAUDE', 16, 116, K.cream, '#b3431f');
    r(c, 64, 18, 112, 62, K.ink); r(c, 65, 19, 110, 60, '#6b4a33'); dither(c, 65, 19, 110, 60, '#553826', (u, v) => ((u * 110) % 10 < 5 ? 0.25 : 0.1) + v * 0.2); sign(c, '60 TOOLS', 101, 12, K.amber, K.ink);
    r(c, 184, 14, 52, 122, K.ink); r(c, 185, 15, 50, 120, '#16283c'); disc(c, 210, 58, 24, K.boneD); disc(c, 210, 58, 22, K.bone); disc(c, 210, 58, 18, K.ink); disc(c, 210, 58, 17, '#060b16');
    for (let i = 0; i < 8; i++) disc(c, 210 + Math.cos(i * 0.785) * 20, 58 + Math.sin(i * 0.785) * 20, 1, K.boneDD); sign(c, 'ZENDESK', 194, 88, '#a8d08d', '#17351f');
    r(c, 188, 104, 44, 32, K.ink); r(c, 189, 105, 42, 30, '#3f6b4a'); for (let i = 0; i < 3; i++) { r(c, 192, 108 + i * 9, 36, 6, K.ink); r(c, 193, 109 + i * 9, 34, 4, '#8fc27a'); r(c, 195, 110 + i * 9, 16, 1, '#2b5233'); }
    r(c, 54, 90, 132, 8, K.ink); r(c, 54, 91, 132, 6, '#9fb7b3'); r(c, 54, 92, 132, 1, '#eef8f6'); for (let x = 66; x < 184; x += 26) r(c, x, 89, 3, 10, K.steelD);
    light(30, 66, 84, '#ffb48a'); light(120, 60, 96); light(90, 112, 60); light(150, 112, 60); light(210, 60, 78, '#cfe8c0'); light(210, 120, 50, '#b8e0a8');
    if (room.ext > 90) { const L = -room.ext; server(c, L + 10, 136, 74); server(c, L + 44, 136, 62); barrel(c, L + 84, 136, '#59656f', '#93a1ae', '#39434c'); crate(c, L + 108, 116, 20, 20, '#8a4f2e', 'rgba(0,0,0,.3)'); crate(c, L + 130, 120, 16, 16, '#a8813a', 'rgba(0,0,0,.3)'); if (room.ext > 190) plant(c, -34, 136, 26); light(L + 40, 100, 66, '#7fb4d8'); light(L + 120, 116, 54); shelf(c, -58, 40, 50, ['box', 'pot']); }
  }
  draw(c: Ctx) {
    const cols = [K.amber, '#e4604a', '#7fc8c0', '#f0e6cf', '#8fc27a', '#5db4ff'];
    for (let i = 0; i < 60; i++) {
      if (this.gone.includes(i)) continue;
      const [x, y] = this.cell(i), col = cols[(i * 7) % 6], k = (i * 5) % 4; r(c, x + 1, y - 2, 1, 2, K.ink);
      if (k === 0) { r(c, x, y, 3, 3, col); r(c, x + 1, y + 3, 1, 5, col); } else if (k === 1) { r(c, x + 1, y, 1, 8, col); r(c, x, y + 5, 3, 3, col); } else if (k === 2) { r(c, x, y, 3, 8, col); r(c, x, y + 3, 3, 1, K.ink); } else { r(c, x, y, 1, 4, col); r(c, x + 2, y, 1, 4, col); r(c, x + 1, y + 3, 1, 5, col); }
    }
    const g = 13 + Math.sin(this.t * 2.2) * 1.2 + this.pulse * 5; glow(c, 30, 66, 38, '#ff8a4c', 0.5 + this.pulse * 0.3);
    for (let i = 0; i < 12; i++) { const a = i * 0.5236 + this.t * 0.35, l = g + 4 + (i % 2) * 3; line(c, 30 + Math.cos(a) * 5, 66 + Math.sin(a) * 5, 30 + Math.cos(a) * l, 66 + Math.sin(a) * l, '#f0784a', 2); }
    disc(c, 30, 66, 8, '#ffd9b8'); disc(c, 30, 66, 5, '#fffaf0');
    c.save(); c.beginPath(); c.arc(210.5, 58.5, 17, 0, 7); c.clip(); for (let i = 0; i < 14; i++) r(c, 194 + ((i * 37) % 33), 42 + ((i * 23) % 33), 1, 1, '#9fb4cc');
    const d = 8 - this.door * 8 + Math.sin(this.t) * 0.8; disc(c, 211, 60 + d, 13, '#5f9b5a'); disc(c, 209, 57 + d, 9, '#8fc27a'); r(c, 206, 56 + d, 9, 6, K.ink); r(c, 207, 57 + d, 7, 4, '#e8ffd9'); c.restore();
    if (this.door > 0) glow(c, 210, 58, 30, '#a8e08d', this.door * 0.6);
    const busy = this.phase === 2, flow = busy ? 5 : 1; for (let i = 0; i < flow; i++) { const p = (this.t * (busy ? 0.9 : 0.25) + i / flow) % 1; r(c, 56 + p * 124, 93, 6, 2, busy ? K.red : '#6f8783'); }
  }
  /** The crane outside the glass, moving tickets about. */
  private crane(c: Ctx) { const w = this.wins[0]; if (!w) return; const y = w.y - 9, u = (this.t * 0.04) % 2, x = 34 + (u < 1 ? ease(u) : ease(2 - u)) * 164, s = Math.sin(this.t * 1.3) * 2, l = Math.min(w.h * 0.42, 34); r(c, x - 10, y - 2, 21, 9, K.ink); r(c, x - 9, y - 1, 19, 7, K.amber); r(c, x - 9, y - 1, 19, 1, K.cream); line(c, x - 4, y + 7, x - 7 + s, y + l, K.ink); line(c, x + 4, y + 7, x + 7 + s, y + l, K.ink); crate(c, x - 15 + s, y + l, 30, 18, '#3f6b4a', '#2b5233'); for (let i = 0; i < 4; i++) r(c, x - 11 + s + i * 7, y + l + 3, 1, 11, '#2b5233'); }
  shine(c: Ctx) { this.crane(c); if (this.ext > 90) for (let k = 0; k < 2; k++) for (let i = 0; i < 24; i++) if (Math.sin(this.t * (2 + (i % 5)) + i * 1.7 + k) > 0.3) r(c, -this.ext + 15 + k * 34 + (i % 4) * 3, this.floor - (k ? 56 : 68) + Math.floor(i / 4) * 8, 2, 1, [K.green, K.amber, K.teal][i % 3]); }
  over(c: Ctx) { this.bits.forEach((b) => { const x = b.x + (b.tx - b.x) * b.p, y = b.y + (b.ty - b.y) * b.p - Math.sin(b.p * Math.PI) * 14; r(c, x - 4, y - 3, 9, 7, K.ink); r(c, x - 3, y - 2, 7, 5, b.col); }); }
  step(dt: number) { this.bits = this.bits.filter((b) => (b.p += dt / 0.4) < 1); this.pulse = Math.max(0, this.pulse - dt); }
  private set(p: number) { this.phase = p; this.onPhase(p); }
  call(i: number) {
    this.stop(); this.gone = []; this.bits = []; this.door = 0; [this.emcee, this.relay].forEach((b) => { b.load = []; b.moving = false; b.mood = 'ok'; b.hop = 0; });
    if (this.still) { this.set(3); return; }
    const s = this, use = Dock.USE[i]; s.pulse = 1; s.set(1);
    function* trip(b: typeof s.emcee, tool: number, lane: number): Co {
      const [x, y] = s.cell(tool);
      yield* walk(b, x + 2, 95); s.gone.push(tool); s.bits.push({ x, y, tx: b.x, ty: b.y - 20, p: 0, col: K.amber }); yield* hop(b, 1, 8); b.load = [K.amber];
      yield* walk(b, 176 - lane, 95); b.mood = 'effort'; yield* tween(0.35, (p) => { s.door = Math.max(s.door, p); }); s.pulse = 0.4; yield* wait(0.55);
      b.load = ['#f4fbe8']; b.mood = 'happy'; yield* walk(b, 62 + lane, 100); s.bits.push({ x: b.x, y: b.y - 22, tx: 30, ty: 66, p: 0, col: '#f4fbe8' }); b.load = []; s.gone = s.gone.filter((g) => g !== tool); yield* wait(0.35); s.pulse = 1;
    }
    this.run((function* (): Co {
      s.bits.push({ x: 30, y: 66, tx: s.emcee.x, ty: 112, p: 0, col: '#ffd9b8' }); yield* wait(0.5); s.set(2);
      yield* all(...use.map((tool, n) => trip(n ? s.relay : s.emcee, tool, n * 16)));
      s.set(3); yield* tween(0.4, (p) => { s.door = 1 - p; }); yield* hop(s.emcee, 2, 5); s.emcee.mood = 'ok'; s.idle();
    })());
  }
}
