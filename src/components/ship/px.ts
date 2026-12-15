// Drawing kit for the ship: everything on the homepage is painted pixel by pixel, no image files.
export type Ctx = CanvasRenderingContext2D;

export const K = {
  ink: '#0d1119', bone: '#efe6d0', boneD: '#cdbf9f', boneDD: '#9c8e73', red: '#d9412b', redD: '#a32c20',
  amber: '#ffc04d', amberD: '#d98a2b', cream: '#fff6dd', steel: '#7f8b91', steelD: '#4b565e', steelL: '#b9c3c4',
  blue: '#4aa3ff', yellow: '#ffd23f', green: '#7ac74f', orange: '#ff8a4c', pink: '#f48fb1', teal: '#3fb8a4', lilac: '#c3a6ff',
};

export const r = (c: Ctx, x: number, y: number, w: number, h: number, col: string) => {
  c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};
export const disc = (c: Ctx, cx: number, cy: number, rad: number, col: string) => {
  c.fillStyle = col; cx = Math.round(cx); cy = Math.round(cy);
  for (let y = -Math.ceil(rad); y <= rad; y++) { const w = Math.floor(Math.sqrt(Math.max(0, rad * rad - y * y))); if (rad * rad >= y * y) c.fillRect(cx - w, cy + y, w * 2 + 1, 1); }
};
export const line = (c: Ctx, x0: number, y0: number, x1: number, y1: number, col: string, w = 1) => {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  c.fillStyle = col;
  for (let i = 0; i <= n; i++) c.fillRect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), w, w);
};
export const spr = (c: Ctx, rows: string[], x: number, y: number, map: Record<string, string>, flip = false) => {
  x = Math.round(x); y = Math.round(y);
  rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const col = map[row[flip ? row.length - 1 - i : i]]; if (col) { c.fillStyle = col; c.fillRect(x + i, y + j, 1, 1); } } });
};

// 4x4 ordered dither: the whole ship is lit and shaded with it, so light falls off in dots instead of blur.
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const dither = (c: Ctx, x: number, y: number, w: number, h: number, col: string, at: (u: number, v: number) => number) => {
  c.fillStyle = col;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (at(i / w, j / h) > BAYER[((y + j) & 3) * 4 + ((x + i) & 3)]) c.fillRect(x + i, y + j, 1, 1);
};

const glows = new Map<string, HTMLCanvasElement>();
export const glow = (c: Ctx, x: number, y: number, rad: number, col: string, a = 0.35) => {
  rad = Math.round(rad); if (rad < 2) return;
  const key = rad + col; let g = glows.get(key);
  if (!g) {
    g = document.createElement('canvas'); g.width = g.height = rad * 2;
    const k = g.getContext('2d')!; k.fillStyle = col;
    for (let j = 0; j < rad * 2; j++) for (let i = 0; i < rad * 2; i++) { const d = 1 - Math.hypot(i - rad + 0.5, j - rad + 0.5) / rad; if (d > 0 && d * 1.15 > BAYER[(j & 3) * 4 + (i & 3)]) k.fillRect(i, j, 1, 1); }
    if (glows.size > 160) glows.clear();
    glows.set(key, g);
  }
  c.save(); c.globalAlpha = a; c.globalCompositeOperation = 'screen';
  // snap to the dither grid so moving lights do not shimmer
  c.drawImage(g, Math.round((x - rad) / 4) * 4, Math.round((y - rad) / 4) * 4); c.restore();
};

export const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

// 3x5 letters for signs inside the ship. Everything that matters is also real text on the page.
const G: Record<string, number[]> = {
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7], J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7], M: [5, 7, 7, 5, 5], N: [6, 5, 5, 5, 5], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4], Q: [2, 5, 5, 6, 3], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5], Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
  0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [6, 1, 2, 4, 7], 3: [6, 1, 2, 1, 6], 4: [5, 5, 7, 1, 1], 5: [7, 4, 6, 1, 6], 6: [3, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 6],
  ' ': [0, 0, 0, 0, 0], '.': [0, 0, 0, 0, 2], '!': [2, 2, 2, 0, 2], '?': [6, 1, 2, 0, 2], '-': [0, 0, 7, 0, 0], '+': [0, 2, 7, 2, 0], '%': [5, 1, 2, 4, 5], '/': [1, 1, 2, 4, 4], ':': [0, 2, 0, 2, 0], '=': [0, 7, 0, 7, 0],
};
export const tw = (s: string) => s.length * 4 - 1;
export const text = (c: Ctx, s: string, x: number, y: number, col: string) => {
  c.fillStyle = col; x = Math.round(x); y = Math.round(y);
  for (const ch of s.toUpperCase()) { const g = G[ch] ?? G['?']; g.forEach((row, j) => { for (let i = 0; i < 3; i++) if (row & (4 >> i)) c.fillRect(x + i, y + j, 1, 1); }); x += 4; }
};
export const sign = (c: Ctx, s: string, x: number, y: number, bg: string, fg: string) => { r(c, x, y, tw(s) + 6, 9, bg); text(c, s, x + 3, y + 2, fg); };

/* ---------- the crew ---------- */
export type Mood = 'ok' | 'happy' | 'sleep' | 'wow' | 'effort' | 'dizzy' | 'angry';
export type Pose = 'down' | 'carry' | 'reach' | 'cheer' | 'type';
export type Hat = 'hard' | 'race' | 'wizard' | 'phones' | 'beret' | 'cap' | 'band';
export interface Blip {
  name: string; acc: string; x: number; y: number; dir: 1 | -1; step: number; moving: boolean; climbing: boolean;
  pose: Pose; mood: Mood; hat?: Hat; load: string[]; hop: number; held: boolean; fall: number | null; dizzy: number; blink: number; off: boolean; seat: number; hi: number; float: number;
  /** Seconds left of being cross with the visitor, and the placard held up meanwhile. */
  mad: number; sign: string;
}
export const CREW = {
  Pyo: K.blue, Torch: K.orange, Tensor: K.teal, Faiss: '#5db4ff', Query: K.yellow, Rooty: K.green, Sonnet: '#e8825a', Docky: '#b7c0c4', Nimbus: '#a9b8ff',
  Emcee: '#f0997b', Hugo: K.pink, Visio: '#f5a623', Kube: '#ffe08a', Snooze: K.lilac, Grub: '#b6f09c', Sudo: K.lilac,
  Relay: '#8fd3c7', Turbo: '#ffffff', Echo: '#9fd0ff', Bit: '#ffb3a0', Moss: '#a8c96a', Dot: '#ffd98a', Brew: '#d9925a', Rev: '#ff6a4a', Volt: '#9df06a',
} as const;
export const blip = (name: keyof typeof CREW, x: number, y: number, o: Partial<Blip> = {}): Blip => ({
  name, acc: CREW[name], x, y, dir: 1, step: 0, moving: false, climbing: false, pose: 'down', mood: 'ok', load: [], hop: 0, held: false, fall: null, dizzy: 0, blink: Math.random() * 4, off: false, seat: 0, hi: 0, float: 0, mad: 0, sign: '', ...o,
});

/** The little red mark of a temper, drawn above a head. */
const VEIN = [[1, 0], [3, 0], [0, 1], [1, 1], [3, 1], [4, 1], [0, 3], [1, 3], [3, 3], [4, 3], [1, 4], [3, 4]];
export const vein = (c: Ctx, x: number, y: number) => { VEIN.forEach(([a, b]) => r(c, x + a + 1, y + b + 1, 1, 1, K.ink)); VEIN.forEach(([a, b]) => r(c, x + a, y + b, 1, 1, '#ff4a3a')); };
/** A placard on a stick, for protests. */
export const placard = (c: Ctx, s: string, x: number, y: number, stick: number) => { const w = tw(s) + 6; r(c, x, y + 8, 1, stick, '#8a5a2b'); r(c, x - Math.floor(w / 2) - 1, y - 1, w + 2, 11, K.ink); r(c, x - Math.floor(w / 2), y, w, 9, K.cream); text(c, s, x - Math.floor(w / 2) + 3, y + 2, K.redD); };

export function drawBlip(c: Ctx, b: Blip, t: number, look: { x: number; y: number } | null) {
  const air = b.held || b.fall !== null, mad = b.mad > 0 && !air && b.dizzy <= 0 && !b.off, x = Math.round(b.x) + (mad && Math.floor(t * 15) % 2 ? 1 : 0), adrift = b.float > 0.25;
  const bob = b.moving ? (Math.floor(b.step * 7) % 2) : (b.mood === 'sleep' ? Math.round(Math.sin(t * 1.6) * 0.6 + 0.4) : 0);
  const y = Math.round(b.y - b.hop - (b.seat ? 0 : b.float * (11 + Math.sin(t * 1.1 + b.blink * 4) * 6))), by = y - 15 + bob + b.seat, D = b.dir > 0;
  const fx = D ? x - 4 : x - 6, body = b.off ? '#b9b4a3' : '#ebe5d3', shade = b.off ? '#827d6f' : '#aca58f', limb = b.off ? '#8d8878' : '#c9c2ad';
  // shadow, outline
  if (!air && !adrift && !b.climbing) r(c, x - 6, b.y, 13, 1, 'rgba(0,0,0,.35)');
  // legs
  if (b.seat === 0) {
    const k = b.moving || b.climbing ? Math.floor(b.step * 7) % 2 : 0, dangle = air ? Math.round(Math.sin(t * 14)) : adrift ? Math.round(Math.sin(t * 2 + b.blink)) : 0;
    r(c, x - 5, y - 4, 4, 4, K.ink); r(c, x + 1, y - 4, 4, 4, K.ink);
    r(c, x - 4 + dangle, y - 4, 2, k ? 2 : 3, limb); r(c, x + 2 - dangle, y - 4, 2, k ? 3 : b.moving ? 2 : 3, limb);
    r(c, x - 4 + dangle, y - (k ? 2 : 1), 3, 1, '#5b5648'); r(c, x + 2 - dangle, y - (k || !b.moving ? 1 : 2), 3, 1, '#5b5648');
  }
  r(c, x - 7, by - 1, 14, 13, K.ink); r(c, x - 6, by - 2, 12, 1, K.ink);
  // box body: front, side, top
  r(c, D ? x - 6 : x + 5 - 1, by, 2, 11, shade); r(c, fx, by, 10, 11, body); r(c, x - 6, by - 1, 12, 1, '#fffbea');
  r(c, fx + 1, by + 1, 8, 1, b.acc);
  r(c, fx + 1, by + 3, 8, 5, mad ? '#3d0f10' : '#141922'); r(c, fx + 1, by + 9, 3, 1, b.acc); r(c, fx + 7, by + 9, 2, 1, shade);
  // eyes
  let ex = D ? 0.6 : -0.6, ey = 0;
  if (look && !b.moving) { const dx = look.x - b.x, dy = look.y - (b.y - 9), d = Math.hypot(dx, dy) || 1; ex = (dx / d) * 1.3; ey = (dy / d) * 1.2; }
  const e1 = fx + 2 + Math.round(ex), e2 = e1 + 4, yy = by + 4 + Math.round(ey), W = '#f4fbff';
  const mood = b.off ? 'sleep' : b.dizzy > 0 ? 'dizzy' : air ? 'wow' : mad ? 'angry' : b.mood;
  if (mood === 'angry') { const E = '#ff7a5c'; for (const [a, k] of [[2, 4], [3, 5], [7, 4], [6, 5]]) r(c, fx + a, by + k, 1, 1, E); r(c, fx + 2, by + 6, 2, 1, E); r(c, fx + 6, by + 6, 2, 1, E); }
  else if (mood === 'sleep' || (mood === 'ok' && (t + b.blink) % 3.7 < 0.12)) { r(c, e1, by + 6, 2, 1, W); r(c, e2 - 0, by + 6, 2, 1, W); }
  else if (mood === 'happy') { [e1, e2].forEach((e) => { r(c, e - 1, by + 6, 1, 1, W); r(c, e, by + 5, 1, 1, W); r(c, e + 1, by + 6, 1, 1, W); }); }
  else if (mood === 'wow') { r(c, e1, by + 4, 2, 3, W); r(c, e2, by + 4, 2, 3, W); }
  else if (mood === 'effort') { r(c, e1 - 1, by + 4, 1, 1, W); r(c, e1, by + 5, 2, 1, W); r(c, e2 + 2, by + 4, 1, 1, W); r(c, e2, by + 5, 2, 1, W); }
  else if (mood === 'dizzy') { const k = Math.floor(t * 8) % 2; [e1, e2].forEach((e) => { r(c, e, by + 4 + k, 1, 1, W); r(c, e + 1, by + 5 - k, 1, 1, W); r(c, e, by + 6, 1, 1, W); }); }
  else { r(c, e1, yy, 1, 2, W); r(c, e2, yy, 1, 2, W); }
  // arms
  const swing = b.moving ? (Math.floor(b.step * 7) % 2 ? 1 : -1) : 0;
  const arm = (ax: number, ay: number, w: number, h: number) => { r(c, ax - 1, ay - 1, w + 2, h + 2, K.ink); r(c, ax, ay, w, h, limb); };
  if (b.load.length || b.pose === 'carry' || (air && b.held)) { arm(x - 9, by - 2, 2, 8); arm(x + 7, by - 2, 2, 8); }
  else if (mad) { const k = Math.floor(t * 9) % 2, q = b.sign ? 0 : k; arm(x - 9, by - 2 + k, 2, 7); arm(x + 7, by - 2 + q, 2, 7); arm(x - 10, by - 5 + k, 4, 3); arm(x + 6, by - 5 + q, 4, 3); }
  else if (b.pose === 'cheer') { const k = Math.floor(t * 8) % 2; arm(x - 9, by - 3 + k, 2, 8); arm(x + 7, by - 2 - k, 2, 8); }
  else if (b.pose === 'reach') arm(D ? x + 6 : x - 9, by + 4, 4, 2);
  else if (b.pose === 'type') { const k = Math.floor(t * 12) % 2; arm(D ? x + 6 : x - 9, by + 6 + k, 4, 2); }
  else { arm(x - 8, by + 5 + swing, 2, 4); arm(x + 6, by + 5 - swing, 2, 4); }
  // hats
  if (b.hat === 'hard') { r(c, x - 6, by - 4, 12, 3, K.ink); r(c, x - 5, by - 4, 10, 2, K.amber); r(c, x - 3, by - 5, 6, 1, K.amber); r(c, D ? x - 5 : x - 8, by - 2, 13, 1, K.amberD); }
  if (b.hat === 'race') { r(c, x - 7, by - 3, 14, 5, K.red); r(c, x - 5, by - 4, 10, 1, K.red); r(c, x - 1, by - 4, 2, 6, K.cream); }
  if (b.hat === 'cap') { r(c, x - 6, by - 4, 12, 3, K.red); r(c, D ? x + 4 : x - 9, by - 2, 5, 1, K.redD); }
  if (b.hat === 'band') r(c, x - 7, by + 1, 14, 2, K.red);
  if (b.hat === 'beret') { r(c, x - 7, by - 4, 13, 3, '#2d3f7a'); r(c, x - 1, by - 5, 2, 1, '#2d3f7a'); }
  if (b.hat === 'phones') { r(c, x - 6, by - 3, 12, 2, '#2a2f3a'); r(c, x - 8, by + 3, 3, 5, K.red); r(c, x + 5, by + 3, 3, 5, K.red); }
  if (b.hat === 'wizard') { for (let i = 0; i < 11; i++) r(c, x - Math.ceil(i * 0.62) - (i < 4 ? 1 - Math.round(i / 3) : 0), by - 13 + i, Math.ceil(i * 1.24) + 1, 1, i === 8 ? K.amber : '#6a4fb3'); r(c, x - 9, by - 2, 18, 1, '#4d3890'); r(c, x - 1, by - 6, 2, 2, K.amber); }
  // load, carried overhead
  b.load.forEach((col, i) => { const ly = by - 6 - i * 4 - (b.hat ? 3 : 0); r(c, x - 7, ly, 14, 5, K.ink); r(c, x - 6, ly + 1, 12, 3, col); r(c, x - 4, ly + 1, 1, 3, 'rgba(255,255,255,.55)'); });
  if (mad) { const top = by - (b.hat === 'wizard' ? 14 : b.hat ? 4 : 0); if (b.sign) placard(c, b.sign, x + 8, top - 24, 17); else vein(c, x + 3, top - 9); }
  if (b.hi > 0 && !mad) { const hy = by - 15 - (b.hat ? 4 : 0) - Math.round((1.1 - b.hi) * 4); r(c, x - 6, hy - 1, 13, 10, K.ink); r(c, x - 5, hy, 11, 8, '#fff'); r(c, x - 1, hy + 8, 3, 2, '#fff'); text(c, 'HI', x - 3, hy + 2, K.ink); }
  if (mood === 'sleep' && !b.off) zzz(c, x + 6, by - 4, t + b.blink);
  if (b.off) zzz(c, x + 6, by - 4, t + b.blink);
}
export const zzz = (c: Ctx, x: number, y: number, t: number) => { for (let i = 0; i < 2; i++) { const p = (t * 0.5 + i * 0.5) % 1; text(c, 'Z', x + p * 5 + i, y - p * 13, p > 0.8 ? '#8a93a8' : '#e7edf7'); } };

/* ---------- sprites with a drawn outline, baked once per frame ---------- */
const baked = new Map<string, HTMLCanvasElement>();
/** Draws `rows` into a small canvas and puts a one-pixel ink line around whatever was drawn. */
const inked = (key: string, w: number, h: number, paint: (c: Ctx) => void) => {
  let b = baked.get(key); if (b) return b;
  b = document.createElement('canvas'); b.width = w + 2; b.height = h + 2; const c = b.getContext('2d')!; c.translate(1, 1); paint(c); c.setTransform(1, 0, 0, 1, 0, 0);
  const d = c.getImageData(0, 0, w + 2, h + 2).data, on = (x: number, y: number) => x >= 0 && y >= 0 && x < w + 2 && y < h + 2 && d[(y * (w + 2) + x) * 4 + 3] > 0;
  for (let y = 0; y < h + 2; y++) for (let x = 0; x < w + 2; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) r(c, x, y, 1, 1, K.ink);
  baked.set(key, b); return b;
};

/* ---------- Sajid ---------- */
/** Curls on top, moustache and goatee, facing left. */
const HEAD = ['..h.hh.hh...', '.hhhhhhhhhh.', 'hhHhhHhhHhhh', 'hHhhHhhhhHhh', 'hhshhshhhhhh', '.sssssshhhh.', '.hhshhsssh..', '.skssksssh..', '.sssdssssd..', '.bbbbssssd..', '.bmmbsssd...', '..sbbssd....', '...bbdd.....'];
/** A green polo: collar, a placket with one button. */
const BODY = ['..GGgggGG...', '.gggGBGggD..', '.ggggBgggD..', '.ggggggggD..', '.ggggggggD..', '.ggggggggD..', '.DggggggDD..'];
const LEG = [
  ['..nnnnnnN...', '..nnn.nnN...', '..nn..nnN...', '..nn..nnN...', '..nn..nnN...', '.www.wwww...'],
  ['..nnnnnnN...', '..nnnnnNN...', '.nnn..nNN...', '.nn....NN...', 'nnn....NNN..', 'www.....www.'],
  ['..nnnnnnN...', '..nnnnnN....', '...nnnnN....', '...nnnN.....', '...nn.NN....', '..www..w....'],
];
const SKIN: Record<string, string> = { h: '#1a1210', H: '#3a2a22', s: '#b47a55', d: '#8d5a3c', k: '#14100e', b: '#2b1d17', m: '#9a5a4a', g: '#3f6a45', D: '#2d4e33', G: '#2d4e33', B: '#efe6d0', n: '#2c3a5e', N: '#1d2742', w: '#f2efe6' };
/** `held`: dangling from the visitor's hand, both arms up and legs kicking. `dazed`: eyes swirled after a fall. */
export const drawSajid = (c: Ctx, x: number, y: number, t: number, wave: boolean, go?: { dir: 1 | -1; step: number; moving: boolean }, drift = false, held = false, dazed = false) => {
  const R = (go?.dir ?? -1) > 0, phase = go?.moving ? Math.floor(go.step * 4) % 4 : -1, leg = held ? 1 + (Math.floor(t * 9) % 2) : drift ? 1 : phase < 0 ? 0 : phase % 2 ? 2 : 1, swing = held || phase < 0 ? 0 : [2, 0, -2, 0][phase];
  const shut = dazed || t % 4.1 < 0.12, up = held ? 2 : wave ? 1 + (Math.floor(t * 6) % 2) : 0, bob = leg === 2 && !held ? 1 : 0;
  const pic = inked(`s${leg}${swing}${shut}${up}${held ? 'h' : ''}`, 17, 27, (k) => {
    k.translate(1, 0); const map = shut ? { ...SKIN, k: SKIN.d } : SKIN; spr(k, HEAD, 1, 1, map); spr(k, LEG[leg], 1, 21, map); spr(k, BODY, 1, 14, map);
    if (up) { r(k, 10, 9, 2, 5, SKIN.s); r(k, 10, 14, 2, 2, SKIN.D); r(k, 10 + up, 5, 2, 4, SKIN.s); r(k, 10 + up, 4, 3, 2, SKIN.s); }
    if (held) { r(k, 1, 12, 2, 3, SKIN.D); r(k, 0, 10, 2, 3, SKIN.s); r(k, -1, 7, 2, 3, SKIN.s); r(k, -1, 6, 3, 2, SKIN.s); }
    else if (!up) for (let j = 0; j < 7; j++) r(k, 7 + Math.round((swing * j) / 6), 15 + j, 2, 1, j > 2 ? SKIN.s : j ? SKIN.D : SKIN.g);
  });
  c.save(); c.translate(Math.round(x), Math.round(y) - 28 - bob); if (R) c.scale(-1, 1); c.drawImage(pic, -8, 0); c.restore();
  if (dazed) stars(c, x, y - 31, t);
};
/** Three little stars going round a head. */
export const stars = (c: Ctx, x: number, y: number, t: number) => { for (let i = 0; i < 3; i++) { const a = t * 7 + i * 2.094, X = Math.round(x + Math.cos(a) * 7), Y = Math.round(y + Math.sin(a) * 2); r(c, X - 1, Y, 3, 1, K.yellow); r(c, X, Y - 1, 1, 3, K.yellow); r(c, X, Y, 1, 1, '#fffbe8'); } };
/** A mug of coffee in his hand, steaming. */
export const mug = (c: Ctx, x: number, y: number, t: number, dir: 1 | -1) => { const X = Math.round(x + (dir > 0 ? -1 : -2)), Y = Math.round(y); r(c, X - 1, Y - 1, 6, 6, K.ink); r(c, X, Y, 4, 4, K.cream); r(c, X, Y, 4, 1, '#6b3a1f'); r(c, dir > 0 ? X - 2 : X + 4, Y + 1, 2, 2, K.ink); for (let i = 0; i < 2; i++) { const p = (t * 0.9 + i * 0.5) % 1; r(c, X + 1 + i + Math.round(Math.sin(p * 9 + i) * 1), Y - 3 - p * 7, 1, 2, p > 0.6 ? 'rgba(255,255,255,.35)' : 'rgba(255,255,255,.7)'); } };

/** A spare part lying on a deck: a brass cog. With `shine` it draws only the twinkle, which goes over the deck's lighting. */
const COG = ['..o.o..', '.ooooo.', 'ooHHHoo', '.oH.Ho.', 'ooHHHoo', '.ooooo.', '..o.o..'];
export const part = (c: Ctx, x: number, floor: number, t: number, shine: boolean) => {
  const X = Math.round(x);
  if (!shine) { c.drawImage(inked('cog', 7, 7, (k) => spr(k, COG, 0, 0, { o: '#d9a441', H: '#7a5418' })), X - 4, floor - 8); return; }
  const p = (t * 0.6 + X * 0.037) % 1; if (p > 0.3) return; const a = 1 - Math.abs(p - 0.15) / 0.15;
  glow(c, X + 1, floor - 6, 7, '#ffd37a', 0.4 * a); if (a > 0.35) { r(c, X + 1, floor - 10, 1, 5, '#fff6d8'); r(c, X - 1, floor - 8, 5, 1, '#fff6d8'); }
};
/** Sajid on the bike, in an open-face helmet: seated, arms out to the bars. `x` is the seat, `y` the top of it. */
const HELMET = ['..tttttttt...', '.tTTtttttttt.', 'tTtttttttttt.', 'tttttttttttt.', 'bbbb.........'];
export const drawRider = (c: Ctx, x: number, y: number, t: number, dir: 1 | -1) => {
  const shut = t % 4.1 < 0.12, pic = inked(`ride${shut}`, 17, 26, (k) => {
    k.translate(2, 0); const map = shut ? { ...SKIN, k: SKIN.d } : SKIN; spr(k, HEAD.slice(1), 0, 0, map); spr(k, HELMET, -1, 0, { t: '#efe6d0', T: '#fffbea', b: '#2a1d17' }); r(k, 4, 0, 2, 4, K.red); spr(k, BODY, 1, 12, map);
    r(k, 1, 13, 2, 2, SKIN.D); r(k, -1, 14, 3, 2, SKIN.s); r(k, -2, 15, 2, 2, SKIN.s); // the arm, short sleeve, out to the bars
    r(k, 0, 19, 9, 3, SKIN.n); r(k, 0, 19, 9, 1, '#3d4d7a'); r(k, -1, 19, 3, 6, SKIN.n); r(k, 1, 21, 1, 4, SKIN.N); r(k, -2, 24, 4, 2, SKIN.w);
  });
  c.save(); c.translate(Math.round(x), Math.round(y) - 20); if (dir > 0) c.scale(-1, 1); c.drawImage(pic, -6, 0); c.restore();
};

/* ---------- the ship's cat: a cream Persian, drawn from the real one. Copper eyes, a pink nose, a white muzzle, faint stripes on the forehead, and a pale plume of a tail (T). ---------- */
export type CatPose = 'sit' | 'walk' | 'sleep' | 'air' | 'hiss' | 'belly' | 'grab' | 'hang' | 'crouch';
const CAT: Record<string, string[]> = {
  hiss0: ['........o.o..TT.', '.....ooooooo.TwT', '....ooSooSoooTwT', '...oooooooooooS.', '.o.oooooooooooo.', 'oooooooooooooo..', 'okooko....ooo...', 'owpwoo....ooo...', 'wwwww......oo...', '.ww........oo...', '.ww........oo...', '.ww.......www...'],
  hiss1: ['.......o.o.o.T.T', '.....ooooooo.TwT', '....ooSooSoooTwT', '...oooooooooooS.', '.o.oooooooooooo.', 'oooooooooooooo..', 'okooko....ooo...', 'owpwoo....ooo...', 'wwwww......oo...', '.ww........oo...', '.ww........oo...', '.ww.......www...'],
  belly0: ['..w.w...w.w...', '..o.o...o.o...', 'oooowwwwwwoooS', 'okkowwwwwwwooS', 'owpoooooooooSS', '.oooooooooooS.'],
  belly1: ['.w.w.....w.w..', '.o.o.....o.o..', 'oooowwwwwwoooS', 'okkowwwwwwwooS', 'owpoooooooooSS', '.oooooooooooS.'],
  hang0: ['.o..o..', 'oooooo.', 'okooko.', 'owpwoo.', 'wwwwwo.', 'wwwooo.', 'oooooS.', 'ooooSo.', 'oooooS.', '.ooooo.', '.w..ow.', '.w...w.', '....oo.', '....oS.', '....SS.'],
  hang1: ['.o..o..', 'oooooo.', 'okooko.', 'owpwoo.', 'wwwwwo.', 'wwwooo.', 'oooooS.', 'ooooSo.', 'oooooS.', '.ooooo.', '.w...w.', 'w....w.', '...oo..', '...oS..', '...SS..'],
  sit0: ['..o...o.......', '.oooSooo......', 'ooSoSoooo.....', 'okoookooo.....', 'owwpwwoooo..T.', 'wwwwwwooooo.TT', '.wwwwoooooo.Tw', 'w.wwoSoooooTw.', '.wwoooSooooTw.', '.ww.wwooooTw..'],
  sit1: ['..o...o.......', '.oooSooo......', 'ooSoSoooo.....', 'okoookooo.....', 'owwpwwoooo...T', 'wwwwwwooooo.TT', '.wwwwoooooo.Tw', 'w.wwoSoooooTw.', '.wwoooSooooTw.', '.ww.wwooooTw..'],
  walk0: ['.o...o.......T', 'ooSooo......TT', 'okooko.....TT.', 'owpwooooooooo.', 'wwwwoooooSoooS', '.wwooooooooooS', '..oo.o...oo.o.', '.ww...w.ww..w.'],
  walk1: ['.o...o......T.', 'ooSooo.....TT.', 'okooko.....TT.', 'owpwooooooooo.', 'wwwwoooooSoooS', '.wwooooooooooS', '...oo.....oo..', '...ww.....ww..'],
  sleep0: ['.....oooooo...', '.o.ooooooSooo.', 'oooooooooooooo', 'oKoKooooooooSo', 'wwpwwSSSSSSSo.'],
  sleep1: ['..............', '.o.ooooooooo..', 'oooooooooooooo', 'oKoKooooooooSo', 'wwpwwSSSSSSSo.'],
};
export const drawCat = (c: Ctx, x: number, y: number, t: number, pose: CatPose, dir: 1 | -1, love = 0) => {
  const f = (n: number) => Math.floor(t * n) % 2, key = pose === 'sleep' ? `sleep${f(0.8)}` : pose === 'sit' ? `sit${f(0.7)}` : pose === 'hiss' ? `hiss${f(6)}` : pose === 'belly' ? `belly${f(1.4)}` : pose === 'grab' ? `belly${f(12)}` : pose === 'hang' ? `hang${f(5)}` : `walk${pose === 'air' ? f(1.5) : pose === 'crouch' ? 1 : f(9)}`;
  const rows = CAT[key], shut = pose !== 'hiss' && t % 5.3 < 0.14, w = rows[0].length, low = pose === 'crouch' ? 1 : 0, wig = pose === 'crouch' ? f(14) : 0;
  const pic = inked(`c${key}${shut}`, w, rows.length, (k) => spr(k, rows, 0, 0, { o: '#e6bf98', S: '#c48c5f', w: '#f7ece0', T: '#efd9bf', k: shut ? '#c48c5f' : '#b5601a', K: '#a8774f', p: '#d9968f' }));
  c.save(); c.translate(Math.round(x) + wig, Math.round(y) - rows.length - 1 + low); if (dir > 0) c.scale(-1, 1); c.drawImage(pic, pose === 'hang' ? -4 : -8, 0); c.restore();
  if (pose === 'hiss' && f(3)) text(c, 'HSS', x + (dir > 0 ? 6 : -18), y - 19, '#ffd6c8');
  for (let i = 0; i < 3 && love > 0; i++) { const p = (1.6 - love) * 0.8 - i * 0.22; if (p > 0 && p < 1) spr(c, ['r.r', 'rrr', '.r.'], x - 5 + i * 5 + Math.sin(p * 6 + i) * 2, y - 14 - p * 12, { r: K.red }); }
  if (pose === 'sleep') zzz(c, x + dir * 6, y - 9, t);
};

/* ---------- little scripts: each crew member runs a generator, one step per frame ---------- */
export type Co = Generator<void, void, number>;
export function* wait(s: number): Co { let t = 0; while (t < s) t += yield; }
export function* walk(b: Blip, x: number, v = 52): Co {
  while (Math.abs(b.x - x) > 0.5) { const dt: number = yield; if (b.held || b.fall !== null || b.dizzy > 0 || b.mad > 0) { b.moving = false; continue; } const d = x - b.x; b.dir = d > 0 ? 1 : -1; b.moving = true; b.step += dt * (v / 52); b.x += Math.sign(d) * Math.min(Math.abs(d), v * dt); }
  b.moving = false;
}
export function* climb(b: Blip, y: number, v = 46): Co {
  b.climbing = true;
  while (Math.abs(b.y - y) > 0.5) { const dt: number = yield; if (b.held || b.fall !== null) continue; const d = y - b.y; b.step += dt; b.y += Math.sign(d) * Math.min(Math.abs(d), v * dt); }
  b.climbing = false;
}
export function* hop(b: Blip, n = 2, h = 6): Co { for (let i = 0; i < n; i++) { let t = 0; while (t < 0.28) { t += yield; b.hop = Math.sin(Math.min(1, t / 0.28) * Math.PI) * h; } } b.hop = 0; }
export function* all(...gs: Co[]): Co { let live = gs.slice(); live.forEach((g) => { if (g.next(0).done) live = live.filter((x) => x !== g); }); while (live.length) { const dt: number = yield; live = live.filter((g) => !g.next(dt).done); } }
export function* tween(s: number, f: (p: number) => void): Co { let t = 0; while (t < s) { f(t / s); t += yield; } f(1); }
export const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
