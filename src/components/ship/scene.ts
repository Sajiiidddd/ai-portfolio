import { type Lamp } from './light';
import { sound } from './sound';
import { type Blip, type Co, type Ctx, K, dither, drawBlip, glow, r, wait, walk } from './px';
import { type Win, cut, look } from './view';

/** The room being painted: how far its wall runs to the left of x = 0 and above y = 0, and the lamps hung in it so far. */
export const room = { ext: 0, up: 0, lamps: [] as Lamp[], wins: [] as (Win & { strut: number })[] };
/** Records a light without drawing anything: a window, a screen, a fire. */
export const light = (x: number, y: number, rad: number, col = '#ffd9a0') => { room.lamps.push({ x, y, r: rad, col }); };

/** A window in the upper wall, where the room is tall enough for one. The evening comes in through it. */
export const pane = (c: Ctx, x: number, y: number, w: number, h: number, strut = 44, round = false) => { room.wins.push({ ...cut(c, { x, y, w, h, round }, 7 + room.wins.length), strut: round ? 0 : strut }); for (let k = x + Math.min(30, w / 2); k < x + w; k += 60) light(k, y + h * 0.6, Math.max(52, h * 0.9), '#f0a07a'); };

/** One deck: a painted background, a crew, and scripts that run the crew. Coordinates are art pixels, 240 wide. */
export abstract class Scene {
  w = 240; t = 0; floor: number; blips: Blip[] = []; ptr: { x: number; y: number } | null = null; still = false; reach = 9;
  /** Extra wall to the left and above, when the room is wider than its machinery. */
  ext = 0; up = 0; lamps: Lamp[] = []; ambient = '#7f82b4'; wins: (Win & { strut: number })[] = [];
  /** 0 on the ground, 1 in orbit: what the windows look out on. `cruise` is the least it can be, for a room that is already up there. */
  flight = 0; cruise = 0;
  /** No gravity. */
  adrift = false;
  /** Where Sajid is, when he is on this deck. The crew look at him, or at the pointer. */
  guest: { x: number; y: number } | null = null;
  /** Where the cat curls up on this deck when nobody needs it: `z` above the floor, and `clip`, if set, the line below which it is hidden inside something. */
  nap: { x: number; z: number; clip?: number } | null = null;
  onTalk: (b: Blip) => void = () => {};
  /** A crew member hit the floor hard. */
  onBump: (b: Blip) => void = () => {};
  private cos: Co[] = []; private grab: Blip | null = null; private from = { x: 0, y: 0 }; private bg?: HTMLCanvasElement;
  constructor(public h: number) { this.floor = h - 8; }
  abstract paint(c: Ctx): void;
  /** Called once when motion is off: jump to a finished picture. */
  settle(): void {}
  /* eslint-disable @typescript-eslint/no-unused-vars -- empty defaults that decks override */
  draw(_c: Ctx): void {}
  over(_c: Ctx): void {}
  /** Drawn after the light, so it glows: screens, fire, stars. */
  shine(_c: Ctx): void {}
  step(_dt: number): void {}
  /** A click at x,y on the deck itself. */
  hit(_x: number, _y: number): void {}
  hot(_x: number, _y: number): boolean { return false; }
  /* eslint-enable @typescript-eslint/no-unused-vars */
  run(g: Co) { if (!g.next().done) this.cos.push(g); }
  stop() { this.cos = []; this.dropped = true; }
  fit(ext: number, up: number) { if (ext !== this.ext || up !== this.up) { this.ext = ext; this.up = up; this.bg = undefined; } }
  /** A crew member with nothing to do but wander between a and z. */
  stroll(b: Blip, a: () => number, z: () => number, v = 32) { this.run((function* (): Co { for (;;) { yield* wait(1 + Math.random() * 4); yield* walk(b, a() + Math.random() * (z() - a()), v); } })()); }

  tick(dt: number) {
    this.t += dt; this.dropped = false;
    const now = this.cos; this.cos = [];
    const live = now.filter((g) => !g.next(dt).done);
    // a script may call stop() and start others while running: keep only what it started
    this.cos = this.dropped ? this.cos : [...live, ...this.cos];
    for (const b of this.blips) {
      if (b.hi > 0) b.hi -= dt;
      if (b.mad > 0) { b.mad -= dt; if (b.mad <= 0) { b.mad = 0; b.sign = ''; } else if (this.ptr && !b.held && b.seat === 0) b.dir = this.ptr.x > b.x ? 1 : -1; }
      b.float += ((this.adrift && !b.held ? 1 : 0) - b.float) * Math.min(1, dt * 1.4);
      if (b.held && this.ptr) { b.x = Math.max(8 - this.ext, Math.min(this.w - 8, this.ptr.x)); b.y = Math.max(16 - this.up, Math.min(this.floor, this.ptr.y + 8)); }
      else if (b.fall !== null) { b.fall += (this.adrift ? 40 : 420) * dt; b.y += b.fall * dt; if (b.y >= this.floor) { b.y = this.floor; b.dizzy = b.fall > 120 ? 1.3 : 0; if (b.fall > 120) { sound.drop(); this.onBump(b); } b.fall = null; } }
      else if (b.dizzy > 0) b.dizzy -= dt;
    }
    this.step(dt);
  }
  private dropped = false;
  render(c: Ctx) {
    if (!this.bg) {
      this.bg = document.createElement('canvas'); this.bg.width = this.w + this.ext; this.bg.height = this.h + this.up; const k = this.bg.getContext('2d')!; k.translate(this.ext, this.up);
      room.ext = this.ext; room.up = this.up; room.lamps = []; room.wins = []; this.paint(k); this.lamps = room.lamps; this.wins = room.wins; room.ext = room.up = 0; room.lamps = []; room.wins = [];
    }
    c.drawImage(this.bg, -this.ext, -this.up);
    this.draw(c);
    for (const b of this.blips) drawBlip(c, b, this.t, b.mad > 0 && this.ptr ? this.ptr : this.guest && (!this.ptr || Math.abs(this.guest.x - b.x) < 40) ? this.guest : this.ptr);
    this.over(c);
  }
  /** The windows, drawn after the light so that they glow even while the room is dark. */
  glass(c: Ctx) { const v = Math.min(1, Math.sin(Math.min(1, this.flight) * Math.PI) * 1.4); this.wins.forEach((o) => look(c, o, this.flight, this.t, v, o.strut)); }
  /** The Blip under a point, if any. */
  near(x: number, y: number) { return this.blips.find((b) => { const up = b.float * 11; return Math.abs(b.x - x) < this.reach && y > b.y - 11 - this.reach - up && y < b.y - 7 + this.reach - up; }); }
  /** Returns the cursor to show. A press that does not move is a chat; a press that moves picks the Blip up. */
  pointer(kind: 'down' | 'move' | 'up' | 'leave', x: number, y: number): string {
    if (kind === 'leave') { if (!this.grab) this.ptr = null; return ''; }
    this.ptr = { x, y };
    if (kind === 'down') { const b = this.near(x, y); if (b) { this.grab = b; this.from = { x, y }; return 'grabbing'; } }
    const g = this.grab;
    if (kind === 'move' && g && !g.held && Math.hypot(x - this.from.x, y - this.from.y) > 3) { sound.grab(); g.held = true; g.seat = 0; g.climbing = false; }
    if (kind === 'up' && g) { if (g.held) { g.held = false; g.fall = g.y < this.floor ? 0 : null; } else this.onTalk(g); this.grab = null; }
    return this.grab ? 'grabbing' : this.near(x, y) ? 'grab' : this.hot(x, y) ? 'pointer' : '';
  }
}

/** A back wall with panel seams, and, where the room is tall, a ceiling with beams, pipes and cables. */
export const wall = (c: Ctx, w: number, h: number, base: string, dark: string, pale: string, panel = 40) => {
  const L = -room.ext, T = -room.up, W = w + room.ext, H = h + room.up;
  r(c, L, T, W, H, base);
  for (let x = w - (w % panel); x > L; x -= panel) if (x < w) { r(c, x, T, 1, H, dark); r(c, x + 1, T, 1, H, pale); }
  if (room.up > 20) { for (let y = -Math.floor(room.up / 46) * 46 + 4; y < 12; y += 46) { r(c, L, y, W, 1, dark); r(c, L, y + 1, W, 1, pale); } }
  dither(c, L, T, W, 40, dark, (_u, v) => 1 - v * 1.1);
  dither(c, L, h - 40, W, 34, dark, (_u, v) => v * 0.7);
  r(c, L, T, W, 3, K.ink); r(c, L, T + 3, W, 1, pale);
  if (room.up > 26) { const y = T + 8; r(c, L, y, W, 6, K.ink); r(c, L, y + 1, W, 4, dark); r(c, L, y + 1, W, 1, pale); for (let x = w - 18; x > L; x -= 52) { r(c, x, T + 3, 8, 13, K.ink); r(c, x + 1, T + 4, 6, 11, pale); r(c, x + 5, T + 4, 2, 11, dark); r(c, x + 3, y + 2, 2, 2, K.ink); } }
  if (room.up > 26) for (let x = w - 44; x > L; x -= 104) { light(x, T + 30 + room.up * 0.3, 88, '#b9a48c'); if (room.up > 100) light(x + 30, T + 24 + room.up * 0.8, 84, '#b9a48c'); }
};
export const lamp = (c: Ctx, x: number, len: number, col: string = K.amber, rad = 78) => {
  r(c, x, 3 - room.up, 1, len + room.up, K.ink); r(c, x - 4, len + 3, 9, 1, K.ink); r(c, x - 6, len + 4, 13, 1, K.ink); r(c, x - 5, len + 4, 11, 3, '#39424f'); r(c, x - 4, len + 4, 3, 2, '#62707f'); r(c, x - 3, len + 7, 7, 1, '#fffbe8'); r(c, x - 2, len + 8, 5, 1, K.cream); glow(c, x, len + 9, 16, col, 0.5); light(x, len + 22, rad);
};
export const crate = (c: Ctx, x: number, y: number, w: number, h: number, col: string, dark: string) => { r(c, x, y, w, h, K.ink); r(c, x + 1, y + 1, w - 2, h - 2, col); r(c, x + 1, y + h - 3, w - 2, 2, dark); r(c, x + 1, y + 1, w - 2, 1, 'rgba(255,255,255,.3)'); };
