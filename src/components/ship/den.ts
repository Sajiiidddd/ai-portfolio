/* eslint-disable @typescript-eslint/no-this-alias -- crew scripts are generators, which cannot be arrow functions */
import { type Co, type Ctx, K, blip, disc, drawRider, glow, hop, line, r, text, tween, wait, walk } from './px';
import { floorLamp, plant, shelf, sofa, tyres } from './props';
import { Scene, crate, lamp, light, pane, room, wall } from './scene';
import { sound } from './sound';

/* ===== Off duty: the things Sajid does when he isn't building. Every piece of it does something. ===== */
const F = 148; /* the floor */
/** A small world map, one character per 13 degrees. */
const WORLD = ['...........................', '.#######.###..############.', '.###########.##############', '..########..##############.', '...######...############...', '....####....###########....', '.....##.....###########....', '......####..######.#.##....', '.......####...####...####..', '.......####...###.....###..', '........###...###....####..', '........##....##......###..', '........#..................', '........#..................', '...........................', '...........................'];
const MX = 8, MY = 22; /* where the map starts on the wall */
const PUNE: [number, number] = [MX + 19 * 2 + 1, MY + 6 * 2 + 1];
const LAND = WORLD.flatMap((row, j) => [...row].map((ch, i) => (ch === '#' && Math.abs(i - 19) + Math.abs(j - 6) > 4 ? [MX + i * 2 + 1, MY + j * 2 + 1] as [number, number] : null)).filter((p): p is [number, number] => !!p));
type Puff = { x: number; y: number; vx: number; vy: number; p: number; col: string };

export class Den extends Scene {
  /** What just happened, in words, for the board and for screen readers. */
  onNote: (s: string) => void = () => {};
  /** The stage takes Sajid away while he rides, and puts him back at `x`. */
  onRide: (on: boolean, x: number) => void = () => {};
  onCoffee: () => void = () => {};
  onLaser: () => void = () => {};
  onSay: (who: string, words: string) => void = () => {};
  /** How the bike stands: centre, facing, wheel turn, speed. */
  bike = { x: 74, dir: 1 as 1 | -1, roll: 0, v: 0 };
  riding = false; private brewing = false; private fill = 0; private steam = 0; private puffs: Puff[] = []; private cups = 0;
  private rig = 0; private booted = 0; private fan = 0; private road = 0;
  private pins: [number, number][] = []; private plane: { a: [number, number]; b: [number, number]; p: number } | null = null; private trips = 0;
  private rev = blip('Rev', 102, F, { hat: 'band', dir: -1 }); private brew = blip('Brew', 144, F, { dir: -1 }); private volt = blip('Volt', 194, F, { hat: 'phones' });
  constructor() {
    super(156); this.ambient = '#9a86b4'; this.blips = [this.rev, this.brew, this.volt]; this.nap = { x: 187, z: 5, clip: F - 12 };
    const { rev, brew, volt } = this, s = this;
    this.run((function* (): Co { for (;;) { if (!s.riding) { yield* walk(rev, 96 + Math.random() * 10, 30); rev.dir = -1; rev.pose = 'reach'; yield* wait(2.6); rev.pose = 'down'; } yield* wait(1.5 + Math.random() * 3); } })());
    this.run((function* (): Co { for (;;) { yield* wait(2 + Math.random() * 3); if (!s.brewing) { yield* walk(brew, 136 + Math.random() * 14, 24); brew.dir = -1; } } })());
    this.run((function* (): Co { for (;;) { yield* walk(volt, 192 + Math.random() * 20, 28); volt.dir = 1; volt.pose = 'type'; yield* wait(3 + Math.random() * 2); volt.pose = 'down'; yield* wait(1); } })());
  }

  paint(c: Ctx) {
    wall(c, 240, 156, '#4a3350', '#321f38', '#634670', 52); const L = -room.ext;
    if (room.up > 74) { const h = Math.min(86, room.up - 40); pane(c, 76, -12 - h, 96, h, 48); }
    // a rug under the rig, and wood boards along the floor
    r(c, L, F - 1, 240 - L, 1, '#2a1a2f'); for (let x = 188; x < 238; x += 4) r(c, x, F - 2, 2, 1, (x / 4) % 2 ? '#c94f6d' : '#f0c75e');
    // the map
    r(c, MX - 3, MY - 3, 60, 38, K.ink); r(c, MX - 2, MY - 2, 58, 36, '#b9895a'); r(c, MX - 1, MY - 1, 56, 34, K.ink); r(c, MX, MY, 54, 32, '#2f6587');
    WORLD.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') r(c, MX + i * 2, MY + j * 2, 2, 2, (i + j) % 5 ? '#d8c98e' : '#bfb173'); }));
    for (let x = MX + 9; x < MX + 54; x += 9) r(c, x, MY, 1, 32, 'rgba(13,17,25,.18)'); r(c, MX, MY + 16, 54, 1, 'rgba(13,17,25,.25)'); text(c, 'GO', MX + 2, MY + 26, '#fff6dd');
    // the suitcase, with stickers from wherever
    r(c, 8, F - 24, 28, 24, K.ink); r(c, 9, F - 23, 26, 22, '#a8623a'); r(c, 9, F - 23, 26, 2, '#d98a5a'); r(c, 9, F - 12, 26, 1, '#6b3a1f'); r(c, 18, F - 28, 9, 5, K.ink); r(c, 19, F - 27, 7, 3, '#a8623a'); r(c, 20, F - 26, 5, 2, K.ink);
    [['#3fb8a4', 11, -21], ['#f48fb1', 26, -20], ['#ffd23f', 13, -9], ['#5db4ff', 25, -8]].forEach(([col, x, y]) => { r(c, (x as number) - 1, F + (y as number) - 1, 7, 6, K.ink); r(c, x as number, F + (y as number), 5, 4, col as string); });
    disc(c, 12, F - 1, 2, K.ink); disc(c, 32, F - 1, 2, K.ink);
    // the pegboard of tools, and the hook the helmet hangs on
    r(c, 64, 42, 38, 38, K.ink); r(c, 65, 43, 36, 36, '#c49a64'); for (let y = 46; y < 78; y += 5) for (let x = 68; x < 100; x += 5) r(c, x, y, 1, 1, '#7a5a34');
    line(c, 69, 48, 69, 70, K.steelL, 2); r(c, 67, 46, 6, 3, K.steelL); line(c, 76, 48, 82, 66, K.steelL, 2); disc(c, 83, 68, 3, K.steelL); disc(c, 83, 68, 1, '#c49a64'); r(c, 88, 48, 3, 18, K.red); r(c, 88, 66, 3, 6, K.ink); line(c, 94, 50, 98, 72, '#ffd23f', 2); r(c, 92, 48, 6, 3, K.ink);
    r(c, 52, 92, 2, 4, K.ink); r(c, 50, 92, 6, 1, K.ink);
    // the coffee bar: a counter, mugs on a shelf, and a sign
    r(c, 106, 120, 44, 28, K.ink); r(c, 107, 121, 42, 26, '#6b3a2a'); r(c, 107, 121, 42, 2, '#a8623a'); r(c, 104, 118, 48, 4, K.ink); r(c, 105, 119, 46, 2, '#e8dcc0'); for (const x of [110, 128]) { r(c, x, 126, 16, 18, '#5a2f22'); r(c, x + 7, 133, 2, 3, K.amber); }
    r(c, 108, 82, 40, 3, K.ink); r(c, 109, 83, 38, 1, '#b9895a'); [['#fff6dd', 111], ['#d9412b', 120], ['#5db4ff', 129], ['#ffd23f', 138]].forEach(([col, x]) => { r(c, (x as number) - 1, 75, 7, 7, K.ink); r(c, x as number, 76, 5, 6, col as string); r(c, (x as number) + 5, 77, 2, 3, K.ink); });
    r(c, 108, 54, 40, 15, K.ink); r(c, 109, 55, 38, 13, '#2a1530'); text(c, 'COFFEE', 117, 59, '#ffb86b'); light(128, 62, 52, '#ffb86b');
    // the espresso machine
    r(c, 112, 98, 26, 21, K.ink); r(c, 113, 99, 24, 19, K.steelL); r(c, 113, 99, 24, 2, '#f4f8f8'); r(c, 113, 99, 3, 19, '#e4eaea'); r(c, 132, 99, 5, 19, K.steel); r(c, 114, 94, 22, 5, K.ink); r(c, 115, 95, 20, 3, K.red);
    disc(c, 130, 104, 3, K.ink); disc(c, 130, 104, 2, '#fffbe8'); r(c, 130, 103, 1, 2, K.red); r(c, 118, 107, 12, 3, K.ink); r(c, 119, 108, 10, 1, K.steelD); r(c, 122, 110, 4, 2, K.ink); line(c, 134, 108, 137, 115, K.ink); r(c, 114, 116, 22, 2, K.steelD);
    r(c, 140, 102, 9, 16, K.ink); r(c, 141, 103, 7, 14, '#3b2a2a'); r(c, 141, 97, 7, 6, K.ink); r(c, 142, 98, 5, 4, '#6b3a1f');
    // the cat corner: a tree with two shelves, and the box the graphics card came in
    r(c, 152, F - 4, 26, 4, K.ink); r(c, 153, F - 3, 24, 2, '#8a6a9c'); for (const x of [157, 170]) { r(c, x, 88, 5, F - 92, K.ink); r(c, x + 1, 88, 3, F - 92, '#d8c49a'); for (let y = 90; y < F - 4; y += 3) r(c, x + 1, y, 3, 1, '#a88c5c'); }
    r(c, 150, 114, 28, 5, K.ink); r(c, 151, 115, 26, 3, '#8a6a9c'); r(c, 151, 115, 26, 1, '#b89cc8'); r(c, 154, 84, 22, 5, K.ink); r(c, 155, 85, 20, 3, '#8a6a9c'); r(c, 155, 85, 20, 1, '#b89cc8'); line(c, 174, 118, 174, 128, K.ink); disc(c, 174, 130, 2, '#9c8e73'); r(c, 152, 124, 22, 20, K.ink); r(c, 153, 125, 20, 18, '#8a6a9c'); r(c, 153, 125, 20, 2, '#b89cc8'); disc(c, 163, 135, 5, K.ink); disc(c, 163, 135, 4, '#24162a'); r(c, 158, 138, 11, 5, '#24162a');
    r(c, 178, F - 13, 21, 13, K.ink); r(c, 179, F - 12, 19, 12, '#c9a46a'); r(c, 179, F - 12, 19, 2, '#e0c08a'); r(c, 178, F - 15, 6, 3, K.ink); r(c, 193, F - 15, 6, 3, K.ink); text(c, 'GPU', 183, F - 8, '#6b4a22');
    // the rig: desk, monitor, tower, chair
    r(c, 196, 116, 44, 4, K.ink); r(c, 197, 117, 42, 2, '#3b3448'); r(c, 199, 120, 3, F - 120, K.ink); r(c, 234, 120, 3, F - 120, K.ink);
    r(c, 199, 88, 28, 22, K.ink); r(c, 200, 89, 26, 20, '#1a1d26'); r(c, 211, 110, 4, 4, K.ink); r(c, 206, 113, 14, 3, K.ink); r(c, 201, 113, 4, 3, '#2a2f3a');
    r(c, 227, 86, 12, 30, K.ink); r(c, 228, 87, 10, 28, '#20232c'); r(c, 229, 88, 8, 26, '#0e1016');
    r(c, 206, 124, 12, 16, K.ink); r(c, 207, 125, 10, 14, '#c94f6d'); r(c, 207, 125, 10, 2, '#f07a94'); r(c, 211, 139, 2, 6, K.ink); r(c, 206, F - 3, 12, 2, K.ink);
    lamp(c, 128, 6, K.amber, 84); light(40, 60, 70, '#e8d8a8'); light(80, 110, 64); light(128, 110, 60, '#ffc890'); light(212, 100, 66, '#a8c8ff'); light(165, 120, 54, '#d8b8e8'); light(24, 132, 48);
    if (L < -90) { floorLamp(c, L + 8, F, 48); sofa(c, L + 28, F, 58, '#3f6f5a', '#6fae8f', '#264a3b'); plant(c, L + 92, F, 30); tyres(c, L + 124, F, 2, K.red); if (L < -190) { shelf(c, -60, 70, 48, ['cup', 'books', 'box']); crate(c, -44, F - 16, 16, 16, '#8a4f2e', 'rgba(0,0,0,.3)'); light(-36, 76, 46); } light(L + 70, 124, 64); }
  }

  /** The open-face helmet, cream with a red stripe, hanging on its hook. */
  private helmet(c: Ctx, x: number, y: number) {
    const rows = [4, 8, 10, 10, 10, 10]; r(c, x, y - 5, 1, 4, K.ink); rows.forEach((w, j) => { r(c, x - w / 2 - 1, y + j - 1, w + 2, 2, K.ink); }); rows.forEach((w, j) => { r(c, x - w / 2, y + j, w, 1, j < 2 ? '#fffbea' : '#efe6d0'); });
    r(c, x - 1, y, 2, 6, K.red); r(c, x - 7, y + 5, 4, 2, K.ink); r(c, x + 3, y + 6, 1, 4, '#5a3a24'); r(c, x - 4, y + 6, 1, 3, '#5a3a24');
  }
  /* ---------- the bike ---------- */
  private drawBike(c: Ctx) {
    const { x: cx, dir, roll } = this.bike, X = (dx: number) => Math.round(cx + dx * dir), M = '#7d2228', ML = '#c04a48', MD = '#4e1418', CH = '#d6dde1', CD = '#8d989f';
    const wheel = (dx: number) => { const x = X(dx), y = F - 8; disc(c, x, y, 8, K.ink); disc(c, x, y, 7, '#1d2127'); disc(c, x, y, 5, CD); disc(c, x, y, 4, '#2a2f36'); for (let i = 0; i < 6; i++) { const a = roll + i * 1.047; line(c, x, y, x + Math.cos(a) * 4, y + Math.sin(a) * 4, CH); } disc(c, x, y, 1, CH); };
    const fender = (dx: number) => { for (let i = -8; i <= 8; i++) { const h = Math.round(Math.sqrt(Math.max(0, 90 - i * i))), x = X(dx + i); r(c, x, F - 8 - h - 1, 1, 3, K.ink); r(c, x, F - 8 - h, 1, 1, ML); r(c, x, F - 7 - h, 1, 1, M); } };
    wheel(-14); wheel(14);
    // exhaust: down from the engine, then back past the rear wheel
    for (let i = 0; i <= 24; i++) { const x = X(6 - i), y = i < 4 ? F - 12 + i : F - 8; r(c, x, y - 1, 1, 4, K.ink); r(c, x, y, 1, 2, i > 16 ? CH : CD); } r(c, Math.min(X(-14), X(-20)), F - 10, 7, 1, '#fff');
    // frame, engine, toolbox
    line(c, X(-14), F - 8, X(-4), F - 21, K.ink, 2); line(c, X(-12), F - 18, X(-6), F - 24, CD, 2);
    r(c, Math.min(X(-3), X(7)), F - 20, 11, 9, K.ink); r(c, Math.min(X(-2), X(6)), F - 19, 9, 7, '#2d3138'); for (let k = 0; k < 4; k++) r(c, Math.min(X(-2), X(6)), F - 19 + k * 2, 9, 1, CD);
    r(c, Math.min(X(-4), X(8)), F - 12, 13, 5, K.ink); r(c, Math.min(X(-3), X(7)), F - 11, 11, 3, CH); disc(c, X(4), F - 10, 2, CD);
    r(c, Math.min(X(-9), X(-4)), F - 22, 6, 6, K.ink); r(c, Math.min(X(-8), X(-5)), F - 21, 4, 4, M); r(c, X(-6), F - 19, 1, 1, K.cream);
    line(c, X(-12), F - 22, X(-13), F - 10, CH);
    fender(-14); fender(14); disc(c, X(-22), F - 19, 2, K.ink); r(c, X(-22), F - 20, 1, 2, K.red);
    // tank, seat with its springs, pillion
    for (let k = 0; k < 7; k++) { const w = [10, 13, 14, 14, 13, 11, 8][k], a = X(2 - Math.floor(w / 2) + 2), b = X(2 + Math.ceil(w / 2) + 2); r(c, Math.min(a, b) - 1, F - 29 + k, Math.abs(b - a) + 2, 1, K.ink); r(c, Math.min(a, b), F - 29 + k, Math.abs(b - a), 1, k === 0 ? ML : k > 4 ? MD : M); }
    r(c, Math.min(X(0), X(8)), F - 26, 9, 1, '#e0b04a'); r(c, X(4) - 1, F - 25, 3, 2, K.cream);
    r(c, Math.min(X(-9), X(-3)), F - 28, 7, 3, K.ink); r(c, Math.min(X(-8), X(-4)), F - 27, 5, 2, '#5a3a24'); for (const d of [-7, -4]) { r(c, X(d), F - 25, 1, 3, CH); } r(c, Math.min(X(-17), X(-10)), F - 25, 8, 3, K.ink); r(c, Math.min(X(-16), X(-11)), F - 24, 6, 1, '#3a2a1c');
    // fork, headlamp, bars, speedometer
    line(c, X(14), F - 8, X(10), F - 28, K.ink, 3); line(c, X(14), F - 9, X(10), F - 28, CH, 1);
    line(c, X(10), F - 30, X(5), F - 33, K.ink, 2); r(c, X(5) - 1, F - 34, 3, 2, K.ink);
    disc(c, X(13), F - 27, 4, K.ink); disc(c, X(13), F - 27, 3, CH); r(c, X(15) + (dir > 0 ? 0 : -1), F - 29, 2, 5, '#fff6d8'); disc(c, X(9), F - 31, 2, K.ink); r(c, X(9), F - 31, 1, 1, CH);
    if (this.riding) glow(c, X(18), F - 27, 14, '#fff2c0', 0.5);
  }
  private *drive(to: number): Co {
    const b = this.bike; b.dir = to > b.x ? 1 : -1; let t = 0;
    while (Math.abs(to - b.x) > 1) {
      const dt: number = yield; t += dt; const left = Math.abs(to - b.x); b.v = Math.min(78, Math.min(t * 90, left * 3 + 8)); const d = Math.min(left, b.v * dt); b.x += d * b.dir; b.roll += (d / 7) * b.dir;
      if (Math.random() < dt * 14) this.puffs.push({ x: b.x - b.dir * 22, y: F - 9, vx: -b.dir * (10 + Math.random() * 10), vy: -6 - Math.random() * 8, p: 0, col: Math.random() < 0.5 ? '#b9b4c8' : '#8d88a0' });
      for (const k of this.blips) if (k.hop === 0 && !k.held && Math.abs(k.x - (b.x + b.dir * 24)) < 8 && Math.abs(k.y - F) < 2) this.run(hop(k, 1, 12));
    }
    b.v = 0;
  }
  ride() {
    if (this.riding) return; const s = this, b = this.bike; this.onNote('Sajid takes his Royal Enfield Classic 350 for a lap of the deck. Listen for the thump.');
    if (this.still) { this.onSay('me', 'Thump, thump. Best sound there is.'); return; }
    this.riding = true; this.onRide(true, b.x);
    this.run((function* (): Co {
      sound.bike(3.4); yield* wait(0.9); sound.bike(7.5);
      yield* s.drive(208); yield* wait(0.25); yield* s.drive(Math.max(30, -s.ext + 30)); yield* wait(0.25); yield* s.drive(74); b.dir = 1;
      sound.bike(3.2); yield* wait(0.6); sound.bike(0); s.riding = false; s.onRide(false, b.x + 16);
    })());
  }

  /* ---------- coffee ---------- */
  coffee() {
    if (this.brewing) return; this.onNote('Brew makes a coffee and hands it to Sajid. He walks faster for a while.');
    if (this.still) { this.onCoffee(); return; }
    const s = this, b = this.brew; this.brewing = true;
    this.run((function* (): Co {
      yield* walk(b, 140, 60); b.dir = -1; b.pose = 'type'; b.mood = 'effort'; sound.steam();
      yield* tween(1.1, (p) => { s.steam = 1 - p * 0.4; }); sound.pour();
      yield* tween(1.3, (p) => { s.fill = p; s.steam = 0.6 * (1 - p); }); s.steam = 0;
      b.pose = 'down'; b.mood = 'happy'; s.fill = 0; s.cups++; s.onCoffee(); yield* hop(b, 1, 4); b.mood = 'ok'; s.brewing = false;
    })());
  }

  /* ---------- the rig ---------- */
  boot() {
    const again = this.rig > 0; this.onNote(again ? 'The rig is already running. Volt starts a new race.' : 'The rig boots: fans spin up, the lights cycle, and a racing game starts.');
    if (this.still) { this.rig = 2; this.booted = 9; return; }
    if (again) { this.road = 0; this.run(hop(this.volt, 2, 5)); return; }
    const s = this, v = this.volt; sound.boot(); this.rig = 1; this.booted = 0;
    this.run((function* (): Co { v.mood = 'wow'; yield* wait(1.8); s.rig = 2; v.mood = 'happy'; v.pose = 'cheer'; yield* hop(v, 2, 5); v.pose = 'down'; v.mood = 'ok'; s.onSay('Volt', 'It booted first try. Nobody tell it.'); })());
  }

  /* ---------- the map ---------- */
  trip() {
    if (this.plane) return; const to = LAND[Math.floor(Math.random() * LAND.length)]; this.trips++; this.onNote('A paper plane leaves Pune, and a new pin goes on the map: somewhere new.');
    if (this.still) { this.pins = [...this.pins, to].slice(-5); return; }
    this.plane = { a: PUNE, b: to, p: 0 }; sound.whoosh();
  }

  laser() { this.onNote('Laser pointer on. Cache chases the red dot for a little while.'); this.onLaser(); }

  step(dt: number) {
    this.puffs = this.puffs.filter((p) => { p.p += dt / 0.9; p.x += p.vx * dt; p.y += p.vy * dt; return p.p < 1; });
    if (this.plane) { this.plane.p += dt / 1.8; if (this.plane.p >= 1) { this.pins = [...this.pins, this.plane.b].slice(-5); this.plane = null; const who = ['Rev', 'Brew', 'Volt'][this.trips % 3]; this.onSay(who, ['Somewhere new. I’ll check the oil.', 'I’ll pack the coffee.', 'Is there Wi-Fi there?'][this.trips % 3]); } }
    if (this.rig) { this.fan = Math.min(1, this.fan + dt * 0.6); this.booted += dt; this.road += dt; } if (this.steam > 0 && Math.random() < dt * 30) this.puffs.push({ x: 116 + Math.random() * 18, y: 93, vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 10, p: 0, col: 'rgba(255,255,255,.7)' });
  }

  /** The screen: a boot check, then a road racing towards you. */
  private screen(c: Ctx) {
    const X = 201, Y = 90, W = 24, H = 18;
    if (this.rig === 1) { ['BOOT', 'CPU OK', 'GPU OK'].forEach((s, i) => { if (this.booted > 0.4 + i * 0.45) text(c, s, X + 1, Y + 1 + i * 6, '#7df0a8'); }); return; }
    if (this.rig !== 2) return;
    c.save(); c.beginPath(); c.rect(X, Y, W, H); c.clip(); const hz = Y + 6, bend = Math.sin(this.road * 0.5) * 6;
    r(c, X, Y, W, 6, '#3a6ea8'); r(c, X, Y + 4, W, 2, '#ffb86b'); r(c, X, hz, W, H - 6, '#3f8a4a');
    for (let j = 0; j < H - 6; j++) { const u = (j + 1) / (H - 6), w = 2 + u * 22, cx = X + W / 2 + bend * (1 - u) * (1 - u), stripe = Math.floor(1 / (u + 0.08) + this.road * 9) % 2; r(c, cx - w / 2, hz + j, w, 1, '#55555f'); if (stripe) { r(c, cx - w / 2, hz + j, Math.max(1, u * 3), 1, '#fff'); r(c, cx + w / 2 - Math.max(1, u * 3), hz + j, Math.max(1, u * 3), 1, K.red); r(c, cx, hz + j, 1, 1, '#f0e6cf'); } }
    const bx = X + W / 2 - 1 + Math.round(Math.sin(this.road * 1.3) * 3); r(c, bx - 2, Y + H - 6, 5, 5, K.ink); r(c, bx - 1, Y + H - 6, 3, 2, '#7d2228'); r(c, bx, Y + H - 4, 1, 3, '#d6dde1'); c.restore();
  }
  draw(c: Ctx) {
    // pins on the map, and the plane on its way
    const pin = (x: number, y: number, col: string) => { r(c, x, y - 3, 1, 3, K.ink); disc(c, x, y - 4, 1, col); };
    pin(PUNE[0], PUNE[1], K.red); this.pins.forEach(([x, y]) => pin(x, y, K.yellow));
    if (this.plane) { const { a, b, p } = this.plane, mx = (a[0] + b[0]) / 2, my = Math.min(a[1], b[1]) - 10, at = (u: number) => [(1 - u) * (1 - u) * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], (1 - u) * (1 - u) * a[1] + 2 * u * (1 - u) * my + u * u * b[1]];
      for (let u = 0; u < p; u += 0.06) { const [x, y] = at(u); if (Math.floor(u / 0.06) % 2 === 0) r(c, x, y, 1, 1, '#fff6dd'); } const [x, y] = at(p); r(c, x - 2, y - 1, 5, 3, K.ink); r(c, x - 1, y, 3, 1, '#fff'); }
    // the machine: steam, the pour and the cup
    if (this.fill > 0) { r(c, 123, 112, 1, 4, '#6b3a1f'); r(c, 120, 113, 7, 6, K.ink); r(c, 121, 114, 5, 4, K.cream); r(c, 121, 117 - Math.round(this.fill * 3), 5, 1 + Math.round(this.fill * 3), '#6b3a1f'); }
    // the rig: power light, fans, and the lights that cycle through colours
    const on = this.rig > 0, hue = (k: number) => `hsl(${Math.round((this.t * 90 + k * 40) % 360)},90%,60%)`;
    r(c, 236, 112, 1, 1, on ? K.green : '#3b3448');
    for (let i = 0; i < 2; i++) { const y = 94 + i * 11; disc(c, 233, y, 4, on ? hue(i * 3) : '#2a2f3a'); disc(c, 233, y, 3, '#11131a'); const a = this.t * 18 * this.fan + i; for (let k = 0; k < 3; k++) line(c, 233, y, 233 + Math.cos(a + k * 2.09) * 3, y + Math.sin(a + k * 2.09) * 3, on ? '#c9d2da' : '#4a5260'); }
    if (on) { for (let k = 0; k < 10; k++) r(c, 229 + (k % 8), 112, 1, 1, hue(k)); for (let k = 0; k < 40; k++) r(c, 197 + k, 119, 1, 1, hue(k * 0.4)); }
    this.screen(c);
  }
  shine(c: Ctx) { if (this.rig > 0) { glow(c, 213, 99, 22, '#8fb7ff', 0.4); glow(c, 233, 100, 14, `hsl(${Math.round((this.t * 90) % 360)},90%,60%)`, 0.45); } glow(c, 128, 62, 22, '#ffb86b', 0.35); }
  over(c: Ctx) {
    this.drawBike(c); if (this.riding) drawRider(c, this.bike.x - this.bike.dir * 3, F - 25, this.t, this.bike.dir); else this.helmet(c, 53, 97);
    this.puffs.forEach((p) => { const R = 1 + p.p * 3; c.globalAlpha = 1 - p.p; disc(c, p.x, p.y, R, p.col); c.globalAlpha = 1; });
  }
  settle() { this.rig = 2; this.booted = 9; }
}
