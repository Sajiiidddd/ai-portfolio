import { type Blip, type CatPose, type Ctx, K, drawCat, drawSajid, glow, hop, mug, part, r, text, tw } from './px';
import { IN, SHAFT, W, hull, shell } from './decksB';
import { type Lamp, Lights } from './light';
import { BACK, BUMP, CAT, CHATTER, DEN, FURY, GENTLE, HELD, type Line, OUCH, SPARES, POKE, QUEST, SHIELD, SIGNS, pick } from './lines';
import { ME } from './data';
import { memory } from './memory';
import type { Scene } from './scene';
import { Sky } from './sky';
import { sound } from './sound';

/** Something Sajid can use when he stands at it. `near` fires as he arrives and leaves. */
export interface Spot { x: number; y: number; label: string; run?: () => void; near?: (on: boolean) => void }
type Item = { cv: HTMLCanvasElement; c: Ctx; draw: (c: Ctx, top: number) => void; tick?: (dt: number) => void; on: boolean; scene?: Scene; spots: () => Spot[]; stand: number; id: string; since: number; lights?: Lights; met: boolean };
type Talk = { who: Blip | 'me' | 'cat'; item: Item; name: string; text: string; t: number; end: number };
type Grab = { who: 'me' | 'cat'; item: Item; x: number; y: number; moved: boolean; no: boolean };

const CAR = 256; /* the middle of the lift, in room coordinates */
const G = 420; /* gravity, art pixels per second squared */
/** Shape of the ship's decks: canvas width, where room x = 0 falls, where the lift runs, and the inner face of the left wall. */
const POD = { W, IN, SHAFT, L: IN, bleed: false };

/** One animation loop for the whole page: every deck on screen, the lights, the lift, Sajid, the cat, and who is talking. */
class Stage {
  S = 3; geo = { ...POD }; flight = 0; power = 0; still = false; touch = false; lift = -1; wave = 0; light = 1e9; ground = 1e9; liftMin = 0; liftMax = 1e9; masks: number[][] = [];
  /** False while the visitor is still outside, looking at the rocket. */
  open = true; dark = false;
  /** True once the ship has been to orbit: a few of the crew notice. */
  launched = false;
  /** Sajid: riding the lift when `deck` is null, otherwise walking about on that deck. `held` while the visitor has him; `away` while he is out on the bike. */
  me = { deck: null as Item | null, x: CAR, dir: -1 as 1 | -1, step: 0, moving: false, to: null as number | null, job: null as Spot | null, z: 0, vz: 0, spot: null as Spot | null, pal: null as Blip | null,
    held: false, falling: false, from: 0, dizzy: 0, shield: 0, away: false, buzz: 0, cup: 0, hang: 0, moaned: false };
  cat = { deck: null as Item | null, x: CAR, dir: -1 as 1 | -1, pose: 'sit' as CatPose, idle: 0, love: 0, z: 0, vz: 0, wait: 0, mad: 0, pets: 0, petAt: -9, belly: 0, trap: 0, huff: 0, held: false, falling: false, nap: false };
  /** True while the visitor is steering with the keys; scrolling by hand gives the page back. */
  driving = false; busy = false; keys = { left: false, right: false };
  /** Fires when a deck's lights come on, and when the deck in view changes. */
  onWake: (id: string) => void = () => {}; onHere: (id: string) => void = () => {}; onParts: (n: number) => void = () => {}; onTalk: (b: Blip, id: string) => string = () => 'Hi.'; opener: (id: string) => [string, string] | undefined = () => undefined;
  bubble: HTMLElement | null = null; voice: HTMLElement | null = null;
  private talk: Talk | null = null; private here = ''; private queue: { at: number; f: () => void }[] = [];
  /** A conversation in progress: each line waits for the one before to finish. */
  private thread: { item: Item; lines: Line[]; gap: number; stay?: boolean } | null = null; private quiet = 0; private chats = new Map<string, number>();
  private grab: Grab | null = null; private drops = 0; private lastDrop = -99; private thanked = false; private pokes = 0; private coffees = 0; private laserTo = -1; private catMet = false; private aside: { lines: Line[]; until: number } | null = null; private partAt = new Map<string, number>(); private partSpots = new Map<string, Spot>();
  private at: Item | null = null; private ride_ = 0; private idle = 0; private lastScroll = -1; private greeted = new WeakMap<object, number>(); private hover: Item | null = null;
  private items = new Map<Element, Item>(); private raf = 0; private last = 0; private sky?: Sky; private skyCv?: HTMLCanvasElement; private t = 0; private skyAt = ''; private seen?: IntersectionObserver;

  start(sky: HTMLCanvasElement | null, still: boolean, dark = false) {
    this.still = still; this.dark = dark && !still; this.sky = sky ? new Sky(sky) : undefined; this.skyCv = sky ?? undefined; this.lift = -1; this.skyAt = this.here = ''; this.me.deck = this.cat.deck = null; this.me.x = this.cat.x = CAR; this.me.z = this.me.vz = 0; this.driving = this.busy = false; this.flight = this.power = 0; this.open = true; this.queue = []; this.talk = null; this.thread = null; this.grab = null;
    Object.assign(this.me, { held: false, falling: false, dizzy: 0, shield: 0, away: false, buzz: 0, cup: 0 }); Object.assign(this.cat, { mad: 0, belly: 0, trap: 0, huff: 0, held: false, falling: false, nap: false });
    this.seen = new IntersectionObserver((es) => es.forEach((e) => { const i = this.items.get(e.target); if (i) i.on = e.isIntersecting; }), { rootMargin: '80px' });
    this.items.forEach((i, el) => { this.seen!.observe(el); i.since = this.dark ? -1 : this.t - 99; if (i.scene && still) { i.scene.still = true; i.scene.settle(); } }); // the decks mount before the page does
    const loop = (now: number) => { this.raf = requestAnimationFrame(loop); if (document.hidden) { this.last = now; return; } const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.frame(dt); };
    this.raf = requestAnimationFrame(loop);
  }
  end() { cancelAnimationFrame(this.raf); this.seen?.disconnect(); this.geo = { ...POD }; sound.bike(0); }
  /** `bleed` is the number of art pixels across the screen when a deck fills it, or 0 for the small shuttle. */
  shape(bleed: number) { this.geo = bleed ? { W: bleed, IN: bleed - 276, SHAFT: bleed - 32, L: 8, bleed: true } : { ...POD }; }
  add(cv: HTMLCanvasElement, draw: Item['draw'], tick?: Item['tick'], more: Partial<Item> = {}) { const it: Item = { cv, c: cv.getContext('2d')!, draw, tick, on: false, spots: () => [], stand: 226, id: '', since: -1, met: false, ...more }; this.items.set(cv, it); this.seen?.observe(cv); return () => { this.items.delete(cv); this.seen?.unobserve(cv); if (this.me.deck === it) { this.me.deck = null; this.me.x = CAR; } if (this.cat.deck === it) this.cat.deck = null; if (this.at === it) this.at = null; }; }

  /** For visitors whose system asks for less motion, and who choose to see it anyway. */
  wake() { this.still = false; this.lift = -1; this.items.forEach((i) => { if (i.scene) i.scene.still = false; }); }
  private later(s: number, f: () => void) { this.queue.push({ at: this.t + s, f }); }
  private byId(id: string) { return [...this.items.values()].find((k) => k.id === id && k.scene); }

  /* ---------- steering ---------- */
  private floorOf(i: Item) { return i.cv.getBoundingClientRect().bottom + scrollY - 8 * this.S; }
  private decks() { return [...this.items.values()].filter((i) => i.scene).map((i) => ({ i, f: this.floorOf(i) })).sort((a, b) => a.f - b.f); }
  private nearest() { const want = scrollY + innerHeight * 0.68; let best: Item | null = null, d = 1e9; for (const k of this.decks()) if (k.f > scrollY + 70 && k.f < scrollY + innerHeight + 6 && Math.abs(k.f - want) < d) { best = k.i; d = Math.abs(k.f - want); } return best; }
  private take() { if (!this.open) return false; if (this.driving && this.at) return true; const n = this.me.deck ?? this.nearest(); if (!n) return false; this.at = n; this.driving = true; return true; }
  private get west() { return 9 - (this.geo.IN - this.geo.L); }
  private get free() { const m = this.me; return !m.held && !m.away && m.dizzy <= 0; }
  steer(side: 'left' | 'right', down: boolean) { if (down && !this.take()) return false; this.keys[side] = down; this.quiet = 0; if (down) { this.me.to = null; this.me.job = null; } return true; }
  /** Up or down one deck, by lift. */
  ride(d: 1 | -1) { if (!this.free) return; const all = this.decks(), n = all.findIndex((k) => k.i === this.at), next = all[n + d]; if (n >= 0 && next) this.send(next.i); }
  private send(i: Item) { this.at = i; this.ride_ = 1.6; const b = i.cv.getBoundingClientRect(), tall = b.height > innerHeight; window.scrollTo({ top: tall ? b.bottom + scrollY - innerHeight : b.top + scrollY - (innerHeight - b.height) / 2, behavior: this.still ? 'auto' : 'smooth' }); }
  go(id: string) { const i = this.byId(id); if (!i) return false; this.driving = true; this.send(i); return true; }
  release() { this.driving = false; this.keys.left = this.keys.right = false; }
  jump() { if (this.me.deck && this.me.z === 0 && this.free) { this.me.vz = 108; sound.jump(); } }
  /** The E key: the machine he stands at, or else whoever is beside him. */
  use() {
    const m = this.me, s = m.spot; if (!this.free) return false; if (s?.run) { sound.use(); s.run(); return true; }
    if (m.deck && m.pal) { this.chat(m.pal, m.deck); return true; }
    if (m.deck && this.cat.deck === m.deck && Math.abs(this.cat.x - m.x) < 22) { this.pet(); return true; }
    return false;
  }
  private walkTo(i: Item, x: number) {
    const spots = i.spots(), s = spots.filter((k) => Math.abs(k.x - x) < 16).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    if (this.still) { s?.run?.(); return; }
    if (!this.free) return;
    if (this.me.deck === i && s && this.me.spot === s && Math.abs(this.me.x - x) < 12) { this.use(); return; }
    this.at = i; this.driving = true; this.keys.left = this.keys.right = false; this.me.to = Math.max(this.west, Math.min(234, s ? s.x : x)); this.me.job = s?.run ? s : null;
  }
  /** A button on a deck's board: if Sajid is standing on that deck he walks over and does it himself. Returns false when the caller should just do it. */
  reach(id: string, x: number) { const i = this.byId(id), m = this.me; if (!i || this.still || m.deck !== i || !this.free) return false; this.walkTo(i, x); return true; }

  /* ---------- talking ---------- */
  say(who: Talk['who'], item: Item, name: string, text_: string) { this.talk = { who, item, name, text: text_, t: 0, end: 1.6 + text_.length * 0.062 }; this.quiet = 0; const b = this.bubble; if (b) { b.querySelector('b')!.textContent = name; b.querySelector('p')!.textContent = ''; } if (this.voice) this.voice.textContent = `${name}: ${text_}`; if (who === 'cat') sound.meow(); else sound.hi(name); }
  chat(b: Blip, item: Item) { this.thread = null; if (b.off) { this.say(b, item, b.name, 'Zzz…'); return; } if (b.mad > 0) { this.say(b, item, b.name, pick(['Hmph.', 'I’m not talking to you.', 'Not now.'])); return; } b.hi = 0; if (!b.moving && this.guestX(item) !== null) b.dir = this.guestX(item)! > b.x ? 1 : -1; this.say(b, item, b.name, this.onTalk(b, item.id)); }
  private guestX(item: Item) { return this.me.deck === item ? this.me.x : null; }
  speakAs(name: string, words: string) { const i = this.me.deck ?? this.nearest(); if (!i?.scene) return; const b = i.scene.blips.find((k) => k.name === name); this.say(b ?? 'me', i, b ? b.name : 'Sajid', words); }
  /** Starts a conversation on a deck. `now` cuts off whoever is talking. */
  converse(i: Item, lines: Line[], now = false, stay = false) { this.thread = { item: i, lines: [...lines], gap: 0, stay }; if (now) this.talk = null; }
  /** Said by someone on the deck called `id`. */
  sayOn(id: string, who: string, words: string, stay = false) { const i = this.byId(id); if (i) this.converse(i, [[who, words]], false, stay); }
  private voiceOf(i: Item, who: string, words: string) {
    if (who === 'me') { if (this.me.deck !== i || this.me.away) return false; this.say('me', i, 'Sajid', words); return true; }
    if (who === 'cat') { if (this.cat.deck !== i) return false; this.say('cat', i, ME.cat, words); return true; }
    const b = i.scene?.blips.find((k) => k.name === who); if (!b || b.off || b.held) return false; if (!b.moving && b.mad <= 0 && this.me.deck === i) b.dir = this.me.x > b.x ? 1 : -1; this.say(b, i, b.name, words); return true;
  }
  private converseOn(dt: number) {
    const a = this.aside, here = this.me.deck; if (a && !this.thread && !this.talk) { if (this.t > a.until) this.aside = null; else if (here && !this.me.away && this.cat.deck === here) { this.aside = null; this.converse(here, a.lines); } } // the cat's remark waits for a quiet moment
    const th = this.thread; if (!th || this.talk) return; if (th.stay ? !th.item.on : this.me.deck !== th.item) { this.thread = null; return; } th.gap -= dt; // walking off ends the chat if (th.gap > 0) return;
    while (th.lines.length) { const [who, words] = th.lines.shift()!; if (this.voiceOf(th.item, who, words)) { th.gap = 0.35; return; } }
    this.thread = null;
  }

  /* ---------- picking people up ---------- */
  private overMe(i: Item | undefined, x: number, y: number) { const m = this.me, f = i?.scene?.floor ?? 0; return !!i && m.deck === i && !m.away && Math.abs(m.x - x) < (this.touch ? 10 : 7) && y > f - 30 - m.z && y < f + 2 - m.z; }
  private overCat_(i: Item | undefined, x: number, y: number) { const k = this.cat, f = i?.scene?.floor ?? 0; return !!i && k.deck === i && Math.abs(k.x - x) < 10 && Math.abs(f - 6 - k.z - y) < 12; }
  /** Whether a press here would land on Sajid or the cat. */
  someone(cv: HTMLCanvasElement, x: number, y: number) { const i = this.items.get(cv); return !this.still && (this.overMe(i, x, y) || this.overCat_(i, x, y)); }
  get dragging() { return !!this.grab; }
  /** A press that no Blip took. If it is on Sajid or the cat, they can be picked up. */
  pick(cv: HTMLCanvasElement, x: number, y: number) {
    const i = this.items.get(cv); if (!i?.scene || this.still || !this.open) return false;
    const who = this.overMe(i, x, y) ? 'me' : this.overCat_(i, x, y) && !this.cat.held ? 'cat' : null; if (!who) return false;
    this.grab = { who, item: i, x, y, moved: false, no: false }; this.quiet = 0; return true;
  }
  /** The pointer moving while something is held, and letting go. A press that never moved is a poke, or a pet. */
  drag(kind: 'move' | 'up', x: number, y: number) {
    const g = this.grab; if (!g) return '';
    if (kind === 'move') { if (!g.moved && !g.no && Math.hypot(x - g.x, y - g.y) > 3) this.lift_(g); if (g.moved) { g.x = x; g.y = y; } return 'grabbing'; }
    this.grab = null; if (g.moved) this.letGo(g); else if (!g.no) { if (g.who === 'me') this.poke(g.item); else this.pet(); }
    return '';
  }
  private lift_(g: Grab) {
    const m = this.me, k = this.cat, s = g.item.scene!;
    if (g.who === 'cat') { g.moved = true; k.held = true; k.nap = false; k.belly = k.trap = 0; sound.meow(); return; }
    if (m.shield > 0 || m.away) { g.no = true; this.say('me', g.item, 'Sajid', pick(SHIELD)); return; }
    g.moved = true; m.held = true; m.falling = false; m.to = null; m.job = null; m.moving = false; m.vz = 0; m.hang = 0; m.moaned = false; m.spot?.near?.(false); m.spot = null; this.thread = null; sound.grab();
    this.say('me', g.item, 'Sajid', pick(HELD.grab));
    for (const b of s.blips) if (!b.off && b.mood !== 'sleep' && !b.held && b.hop === 0) s.run(hop(b, 1, 5));
    if (k.deck === g.item && !k.held) k.mad = Math.max(k.mad, 2);
  }
  private letGo(g: Grab) {
    const m = this.me, k = this.cat;
    if (g.who === 'cat') { k.held = false; k.falling = k.z > 0.5; k.vz = 0; return; }
    if (!m.held) return; m.held = false; m.vz = 0; m.from = m.z; m.falling = m.z > 0.5 && this.flight <= 0.9;
  }
  private poke(i: Item) { const lines = this.touch ? POKE.touch : POKE.mouse; this.wave = 1.6; this.say('me', i, 'Sajid', lines[this.pokes++ % lines.length]); }

  /** Sajid has hit the floor. Hard, and the crew take it personally. */
  private landed(i: Item, speed: number) {
    const m = this.me, s = i.scene!, crew = s.blips.filter((b) => !b.off && b.mood !== 'sleep' && !b.held && b.fall === null), near = crew.slice().sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0];
    if (speed < 150) { if (m.from > 8) { crew.forEach((b) => { b.mood = 'happy'; this.later(1.6, () => { if (b.mood === 'happy') b.mood = 'ok'; }); }); if (!this.thanked && near) { this.thanked = true; this.converse(i, [[near.name, pick(GENTLE)], ['me', 'Thanks for the lift.']], true); } } return; }
    m.dizzy = 1.7; sound.drop(); this.wave = 0; memory.log.drops++; memory.save();
    if (this.t - this.lastDrop > 75) this.drops = 0; this.drops++; this.lastDrop = this.t; const lv = Math.min(4, this.drops);
    crew.forEach((b, n) => { b.mad = 3.4 + n * 0.3 + (lv >= 3 ? 3 : 0); b.sign = lv >= 3 ? SIGNS[(n + this.drops) % SIGNS.length] : ''; b.hi = 0; });
    if (lv >= 4) m.shield = 24; if (this.touch) navigator.vibrate?.(lv >= 3 ? [60, 40, 90] : 45);
    const k = this.cat, cat = k.deck === i; if (cat) { k.mad = 5; k.belly = k.trap = 0; k.nap = false; sound.hiss(); }
    sound.grumble();
    const lines: Line[] = near ? [[near.name, pick(FURY[lv - 1])]] : []; if (cat && lv >= 2) lines.push(['cat', 'HSSS!']); lines.push(['me', OUCH[lv - 1]]);
    this.converse(i, lines, true);
  }
  /** A Blip dropped from a height: dizzy, then cross. */
  private bumped(b: Blip, i: Item) { b.mad = 3.5; this.later(1.4, () => { if (!this.talk && !this.thread) this.say(b, i, b.name, pick(BUMP)); }); }

  /** On a return visit the cat remembers too: fond if it was petted, wary if Sajid was dropped a lot. */
  private catRecall() {
    const m = memory.log, k = this.cat; if (!memory.back || this.still) return;
    if (m.lastDrops >= 3) { k.huff = 14; this.aside = { lines: [['cat', CAT.refuse], ['me', BACK.wary]], until: this.t + 25 }; return; }
    if (m.pets >= 3) { k.love = 1.6; this.aside = { lines: [['cat', BACK.fond]], until: this.t + 25 }; }
  }
  /* ---------- the spare parts ---------- */
  /** Where a deck's part lies: as far as the floor allows from everything else there is to use. */
  private partX(id: string, spots: Spot[]) {
    let x = this.partAt.get(id); if (x !== undefined) return x; let best = 0; x = 120;
    for (let c = 30; c <= 206; c += 2) { const d = Math.min(...spots.map((q) => Math.abs(q.x - c)), Math.abs(226 - c)); if (d > best + 0.5) { best = d; x = c; } }
    this.partAt.set(id, x); return x;
  }
  private partSpot(i: Item, spots: Spot[]): Spot[] {
    const p = SPARES[i.id]; if (!p || memory.log.parts.includes(i.id) || !i.scene) return [];
    let q = this.partSpots.get(i.id); if (!q) { q = { x: this.partX(i.id, spots), y: i.scene.floor - 6, label: `PICK UP ${p.name}`, run: () => this.collect(i) }; this.partSpots.set(i.id, q); } return [q];
  }
  private collect(i: Item) {
    const p = SPARES[i.id], log = memory.log; if (!p || log.parts.includes(i.id)) return;
    log.parts.push(i.id); memory.save(); sound.use(); if (this.touch) navigator.vibrate?.(15); this.wave = 1.2; this.onParts(log.parts.length);
    const all = log.parts.length >= Object.keys(SPARES).length; this.converse(i, all ? [...p.found, ['me', QUEST.done]] : p.found, true);
  }

  /** The cat's two moods: content, and not. */
  pet() {
    const k = this.cat, i = k.deck; if (!i) return;
    if (k.mad > 0 || k.huff > 0) { sound.hiss(); k.mad = Math.max(k.mad, 0.9); this.say('cat', i, ME.cat, CAT.refuse); return; }
    if (k.belly > 0) { k.belly = 0; k.trap = 1.4; k.pets = 0; sound.hiss(); this.converse(i, [['cat', CAT.trap], ['me', CAT.caught]], true); return; }
    k.pets = this.t - k.petAt < 6 ? k.pets + 1 : 1; k.petAt = this.t; k.love = 1.6; k.idle = 0; sound.purr(); memory.log.pets++; memory.save();
    if (k.pets >= 3 && k.z < 1 && !k.nap) { k.belly = 6; k.pets = 0; this.say('cat', i, ME.cat, CAT.belly); return; }
    if (Math.random() < 0.4) this.say('cat', i, ME.cat, pick(CAT.pet));
  }
  /** A cup from the off-duty deck: he holds it, and walks faster for a while. */
  coffee() { const m = this.me, i = this.byId('offduty'); m.cup = 16; m.buzz = 16; this.coffees++; if (!i) return; const n = this.coffees; this.converse(i, n === 1 ? [['Brew', 'One coffee, strong.'], ['me', DEN.coffee[0]]] : [['me', DEN.coffee[n >= 4 ? 2 : 1]]]); }
  /** Sajid takes the bike out: he is drawn by the deck meanwhile. */
  away(on: boolean, x: number, id: string) {
    const i = this.byId(id), m = this.me; if (!i) return;
    if (on) { if (m.deck !== i) { m.deck = i; this.cat.deck = null; this.cat.wait = 3; } m.away = true; m.held = false; m.to = null; m.job = null; m.moving = false; m.z = 0; m.spot?.near?.(false); m.spot = null; m.pal = null; return; }
    m.away = false; if (m.deck === i) { m.x = x; m.dir = -1; m.z = 0; this.wave = 1.2; this.converse(i, [['me', pick(DEN.ride)]]); }
  }
  /** Fourteen seconds of the red dot. */
  laser() { this.laserTo = this.t + 14; const k = this.cat, i = k.deck ?? this.me.deck; k.nap = false; k.belly = 0; if (i) this.converse(i, [['cat', CAT.chase]]); this.later(14.3, () => { if (this.cat.deck && this.laserTo <= this.t) this.converse(this.cat.deck, [['cat', CAT.lost]]); }); }
  private get lasing() { return this.laserTo > this.t; }
  /** Where the red dot is on a deck: at the pointer if it is over the deck, otherwise wandering about. */
  private dot(i: Item) { const s = i.scene!, p = s.ptr, f = s.floor; if (p && this.hover === i) return { x: Math.max(this.west, Math.min(236, p.x)), y: Math.max(f - 70, Math.min(f - 1, p.y)) }; const t = this.t; return { x: 120 + Math.sin(t * 1.1) * 86 + Math.sin(t * 2.9) * 18, y: f - 1 - Math.max(0, Math.sin(t * 1.7)) * 26 }; }

  /** The first words on a deck, said once, after the lights have come on. */
  private greet(i: Item) { const op = this.opener(i.id); if (op && !this.still) this.later(1.5, () => { if (!this.open || i.met || !i.on || this.talk) return; const who = i.scene!.blips.find((k) => k.name === op[0]); if (who) { i.met = true; if (i.id === 'top') this.converse(i, this.welcome(who.name, op[1]), true, true); else this.say(who, i, who.name, op[1]); } }); }
  /** The captain's first words: the mission for a new visitor, and what the crew remember about one who has been before. */
  private welcome(who: string, first: string): Line[] {
    const m = memory.log, n = m.parts.length, all = Object.keys(SPARES).length;
    if (!memory.back) return [[who, first], [who, QUEST.ask]];
    const hi = m.lastDrops > 0 ? BACK.dropped(m.lastDrops) : m.pets > 0 ? BACK.kind : BACK.hello;
    return [[who, hi], [who, n >= all ? QUEST.fitted : n ? QUEST.left(all - n) : QUEST.ask]];
  }
  /** The visitor has come in from outside, or gone back out. */
  enter(inside: boolean) { if (inside === this.open) return; this.open = inside; if (!inside) { this.release(); return; } const first = this.decks()[0]?.i; if (first && !first.met) this.greet(first); }

  private bubbleAt(dt: number) {
    const el = this.bubble, k = this.talk; if (!el) return; if (!k) { if (el.dataset.on) delete el.dataset.on; return; }
    k.t += dt; const R = k.item.cv.getBoundingClientRect(), g = this.geo, S = this.S; const b = k.who === 'me' ? { x: this.me.x, y: -28 - this.me.z } : k.who === 'cat' ? { x: this.cat.x, y: -14 - this.cat.z } : { x: k.who.x, y: k.who.y - k.who.hop - k.item.scene!.floor - 21 - (k.who.hat ? 6 : 0) - k.who.float * 11 - (k.who.sign ? 16 : 0) };
    const X = R.left + (g.IN + b.x) * S, Y = R.bottom - 8 * S + b.y * S;
    if (k.t > k.end || (k.who === 'me' && (this.me.deck !== k.item || this.me.away)) || Y < -40 || Y > innerHeight + 60) { this.talk = null; delete el.dataset.on; return; }
    el.dataset.on = '1'; const n = Math.min(k.text.length, Math.floor(this.still ? 1e9 : k.t * 46)), p = el.querySelector('p')!; if (p.textContent!.length !== n) p.textContent = k.text.slice(0, n);
    const w = el.offsetWidth, left = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, X - w / 2)); el.style.transform = `translate(${Math.round(left)}px, ${Math.round(Math.max(el.offsetHeight + 8, Y - 8))}px) translateY(-100%)`; el.style.setProperty('--tip', `${Math.max(12, Math.min(w - 12, X - left))}px`);
  }

  private move(dt: number) {
    const m = this.me, vh = innerHeight, scroll = scrollY; this.ride_ = Math.max(0, this.ride_ - dt); this.wave = Math.max(0, this.wave - dt);
    m.dizzy = Math.max(0, m.dizzy - dt); m.shield = Math.max(0, m.shield - dt); m.buzz = Math.max(0, m.buzz - dt); m.cup = Math.max(0, m.cup - dt);
    this.idle = Math.abs(scroll - this.lastScroll) > 0.5 ? 0 : this.idle + dt; this.lastScroll = scroll;
    const clampY = (y: number) => Math.max(this.liftMin, Math.min(this.liftMax, y)), near_ = this.nearest();
    if (near_ && near_.id !== this.here) { this.here = near_.id; this.onHere(near_.id); }
    this.items.forEach((i) => {
      if (!i.scene || i.since >= 0 || !i.on) return; const b = i.cv.getBoundingClientRect(), shown = Math.min(b.bottom, vh) - Math.max(b.top, 0); if (shown < Math.min(b.height, vh) * 0.5) return;
      i.since = this.t; this.onWake(i.id); if (this.dark && this.open) sound.power(); this.greet(i);
    });
    if (this.still) { this.lift = near_ ? this.floorOf(near_) : clampY(scroll + vh * 0.6); return; }
    if (!this.open) { const b = this.decks()[0]; if (b) this.lift = b.f; return; }
    const seen = (i: Item) => { const f = this.floorOf(i); return f > scroll + 40 && f < scroll + vh + 40; };
    if (this.driving && this.at && this.ride_ <= 0 && !seen(this.at)) this.release();
    const want = this.driving ? this.at : this.idle > 0.5 ? near_ : null, adrift = this.flight > 0.9;

    if (m.deck && !seen(m.deck) && !m.held) { m.deck = null; m.x = CAR; m.z = m.vz = 0; m.falling = false; m.away = false; this.leave(); this.lift = Math.max(scroll - 80, Math.min(scroll + vh + 80, this.lift)); }
    if (m.deck) {
      const s = m.deck.scene!, home = want !== m.deck && (want !== null || this.idle < 0.1) && !m.held && !m.away && !m.falling;
      if (m.away) { m.moving = false; s.guest = null; }
      else if (m.held) {
        const g = this.grab; if (g) { const tx = Math.max(this.west, Math.min(236, g.x)), tz = Math.max(0, Math.min(s.floor + s.up - 34, s.floor - g.y - 22)); m.x += (tx - m.x) * Math.min(1, dt * 22); m.z += (tz - m.z) * Math.min(1, dt * 22); if (tx !== m.x) m.dir = tx > m.x ? 1 : -1; }
        m.hang += dt; if (m.hang > 3.2 && !m.moaned && !this.talk) { m.moaned = true; this.say('me', m.deck, 'Sajid', pick(HELD.long)); }
        s.guest = { x: m.x, y: s.floor - 18 - m.z };
      } else {
        let v = 0; const fast = m.buzz > 0 ? 1.6 : 1;
        if (home) { v = 200; m.to = null; m.job = null; }
        else if (m.dizzy > 0) v = 0;
        else if (this.keys.left !== this.keys.right) v = (this.keys.right ? 84 : -84) * fast;
        else if (m.to !== null) { const d = m.to - m.x; if (Math.abs(d) < 1.2) { m.x = m.to; m.to = null; if (m.job) { const job = m.job; m.job = null; sound.use(); job.run?.(); } else if (!this.driving) { this.wave = 1.6; m.dir = -1; } } else v = Math.sign(d) * Math.min(108 * fast, Math.abs(d) * 14); }
        m.moving = v !== 0; if (v) { m.dir = v > 0 ? 1 : -1; const a = Math.floor(m.step * 2); m.step += (dt * Math.abs(v)) / 34; if (Math.floor(m.step * 2) !== a && m.z === 0) sound.step(a); }
        m.x = Math.max(this.west, Math.min(home ? CAR : this.driving ? 236 : CAR, m.x + v * dt));
        if (adrift) { m.vz = 0; m.falling = false; m.z += (13 + Math.sin(this.t * 1.2) * 5 - m.z) * Math.min(1, dt * 1.5); }
        else if (m.vz !== 0 || m.z > 0) { m.z += m.vz * dt; m.vz -= G * dt; if (m.z <= 0) { const hit = -m.vz; m.z = 0; m.vz = 0; if (m.falling) { m.falling = false; this.landed(m.deck, hit); } } }
        if (home && m.x >= CAR - 0.5) { m.deck = null; m.x = CAR; m.moving = false; this.leave(); }
        else {
          const spot = m.x < 240 ? m.deck.spots().filter((k) => Math.abs(k.x - m.x) < 13).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0] ?? null : null;
          if (spot?.label !== m.spot?.label) { m.spot?.near?.(false); spot?.near?.(true); } m.spot = spot;
          m.pal = s.blips.filter((b) => !b.held && b.fall === null && Math.abs(b.x - m.x) < 17 && Math.abs(b.y - s.floor) < 22).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0] ?? null;
          for (const b of s.blips) if (!b.held && !b.off && b.mad <= 0 && b.mood !== 'sleep' && Math.abs(b.x - m.x) < 15 && Math.abs(b.y - s.floor) < 22 && this.t - (this.greeted.get(b) ?? -99) > 14 && this.talk?.who !== b) { this.greeted.set(b, this.t); b.hi = 1.1; sound.hi(b.name); }
        }
        if (m.deck) s.guest = { x: m.x, y: s.floor - 18 - m.z };
      }
    } else {
      const goal = want ? this.floorOf(want) : clampY(scroll + vh * 0.62); if (this.lift < 0) this.lift = goal;
      this.lift += (goal - this.lift) * (1 - Math.exp(-dt * (want ? 8 : 5)));
      if (want && Math.abs(goal - this.lift) < this.S * 1.2) { this.lift = goal; m.deck = want; m.x = CAR; if (m.to === null && this.keys.left === this.keys.right) m.to = want.stand; this.cat.deck = null; this.cat.x = CAR; this.cat.wait = 0.45; sound.ding(); }
    }
    if (m.deck) this.lift = this.floorOf(m.deck);
    // the crew talk among themselves when nothing else is happening
    this.quiet = this.talk || this.thread || m.held || m.moving || m.away ? 0 : this.quiet + dt;
    if (m.deck && this.quiet > 9 && this.idle > 2) { this.quiet = 0; const id = m.deck.id, all = CHATTER[id], n = this.chats.get(id) ?? 0, b = m.deck.cv.getBoundingClientRect(); if (all && n < all.length && b.top > -b.height * 0.25 && b.bottom < vh + b.height * 0.25) { this.chats.set(id, n + 1); this.converse(m.deck, all[n]); } }
    this.moveCat(dt, adrift);
  }
  private moveCat(dt: number, adrift: boolean) {
    const k = this.cat, m = this.me; k.love = Math.max(0, k.love - dt); k.mad = Math.max(0, k.mad - dt); k.belly = Math.max(0, k.belly - dt); k.huff = Math.max(0, k.huff - dt);
    if (k.trap > 0) { k.trap -= dt; if (k.trap <= 0) k.huff = 3.5; }
    if (!m.deck) { k.deck = null; k.x = CAR; k.z = 0; k.held = k.falling = k.nap = false; return; }
    if (!k.deck) { k.wait -= dt; if (k.wait > 0) return; k.deck = m.deck; k.x = CAR - 4; k.idle = 0; k.pose = 'walk'; k.z = 0; if (!this.catMet) { this.catMet = true; this.catRecall(); } }
    const s = k.deck.scene!, f = s.floor, near = (goal: number, v: number) => { const d = goal - k.x; if (Math.abs(d) < 1) return true; k.dir = d > 0 ? 1 : -1; k.x += Math.sign(d) * Math.min(Math.abs(d), v * dt); return false; };
    if (k.deck !== m.deck) { k.deck = null; k.wait = 0.45; return; }
    if (k.held) { const g = this.grab; if (g) { k.x += (Math.max(this.west, Math.min(236, g.x)) - k.x) * Math.min(1, dt * 22); k.z = Math.max(0, Math.min(f + s.up - 20, f - g.y - 13)); } k.pose = 'hang'; return; }
    if (k.falling) { k.vz -= G * dt; k.z += k.vz * dt; k.pose = 'air'; if (k.z <= 0) { const hard = -k.vz > 120; k.z = 0; k.vz = 0; k.falling = false; k.pose = 'sit'; if (hard) { k.mad = 2.5; if (this.touch) navigator.vibrate?.(30); this.converse(k.deck, [['cat', 'Mrrrow.'], ['me', CAT.land]], true); } } return; }
    if (adrift) { k.pose = 'air'; k.z += (16 + Math.sin(this.t * 0.9 + 2) * 7 - k.z) * Math.min(1, dt * 1.2); return; }
    const drop = () => { k.z = Math.max(0, k.z - 90 * dt); };
    if (k.trap > 0) { k.pose = 'grab'; return; }
    if (k.belly > 0) { k.pose = 'belly'; return; }
    if (k.mad > 0) { drop(); const side = (this.grab?.x ?? s.ptr?.x ?? m.x + 30) > m.x ? 1 : -1; if (near(m.x + side * 14, 120)) k.dir = side; k.pose = 'hiss'; k.nap = false; return; }
    if (this.lasing) {
      const d = this.dot(k.deck), dx = d.x - k.x; k.idle = 0; k.nap = false; k.dir = dx > 0 ? 1 : -1;
      if (Math.abs(dx) > 5) { k.x += Math.sign(dx) * Math.min(Math.abs(dx), 150 * dt); drop(); k.pose = k.z > 2 ? 'air' : 'walk'; }
      else { const up = Math.max(0, f - d.y - 3); if (up > 5) { k.z += (Math.min(up, 48) - k.z) * Math.min(1, dt * 9); k.pose = 'air'; } else { drop(); k.pose = 'crouch'; } }
      return;
    }
    if (k.huff > 0) { drop(); const goal = m.x + (m.x > 120 ? -46 : 46); if (near(goal, 70)) { k.dir = goal > m.x ? 1 : -1; k.pose = 'sit'; } else k.pose = 'walk'; return; }
    const nap = s.nap; if (nap && (k.nap || k.idle > 8) && Math.abs(m.x - nap.x) < 96 && !m.moving) {
      k.nap = true; if (near(nap.x, 70) && k.z >= nap.z - 0.5) { k.z = nap.z; k.idle += dt; k.pose = nap.clip || k.idle < 11 ? 'sit' : 'sleep'; if (!nap.clip) k.dir = -1; }
      else if (Math.abs(nap.x - k.x) < 1) { k.z = Math.min(nap.z, k.z + 160 * dt); k.pose = 'air'; } else { drop(); k.pose = k.z > 1 ? 'air' : 'walk'; }
      return;
    }
    if (k.nap) { k.nap = false; k.idle = 0; }
    const goal = Math.min(236, m.x - m.dir * 21), d = goal - k.x, far = Math.abs(d) > (k.pose === 'walk' ? 2 : 26) && k.love <= 0;
    if (far || k.z > 0) { if (k.z > 0) { drop(); k.pose = 'air'; } else k.pose = 'walk'; k.idle = 0; if (far) { k.dir = d > 0 ? 1 : -1; k.x += Math.sign(d) * Math.min(Math.abs(d), (Math.abs(d) > 46 ? 112 : 70) * dt); } }
    else { if (k.pose === 'walk' || k.pose === 'air' || k.pose === 'hiss' || k.pose === 'crouch') k.dir = m.x > k.x ? 1 : -1; k.idle += dt; k.pose = k.idle > 11 ? 'sleep' : 'sit'; }
  }
  private leave() { this.me.spot?.near?.(false); this.me.spot = null; this.me.pal = null; this.me.moving = false; this.items.forEach((i) => { if (i.scene) i.scene.guest = null; }); }

  /* ---------- drawing ---------- */
  private frame(dt: number) {
    this.t += dt; const { S } = this, vw = innerWidth, vh = innerHeight, scroll = scrollY;
    if (this.queue.length) { const due = this.queue.filter((q) => q.at <= this.t); this.queue = this.queue.filter((q) => q.at > this.t); due.forEach((q) => q.f()); }
    this.move(dt);
    this.items.forEach((i) => { if (!i.on) return; if (i.scene) { i.scene.adrift = this.flight > 0.9; i.scene.flight = Math.max(i.scene.cruise, this.flight); } if (!this.still || this.t < 0.2) i.tick?.(dt); i.c.clearRect(0, 0, i.cv.width, i.cv.height); i.draw(i.c, i.cv.getBoundingClientRect().top + scroll); });
    this.bubbleAt(dt); this.converseOn(dt);
    // the sky only repaints when it moved, plus a few times a second so the stars twinkle
    const key = [scroll, vw, vh, S, this.light, this.ground, this.flight, this.masks.length, this.still ? 0 : Math.floor(this.t * (this.flight > 0 ? 30 : 6))].join();
    if (key !== this.skyAt && this.sky && this.skyCv) { this.skyAt = key; this.sky.size(Math.ceil(vw / S), Math.ceil(vh / S)); this.sky.draw({ masks: this.masks, scroll, S, light: this.light, ground: this.ground, flight: this.flight, t: this.still ? 0 : this.t }); }
  }

  private frames = new Map<string, HTMLCanvasElement>();
  private frameFor(h: number, n: number) {
    const g = this.geo, key = `${g.W},${h},${n}`; let f = this.frames.get(key); if (f) return f;
    f = document.createElement('canvas'); f.width = g.W; f.height = h; const c = f.getContext('2d')!; if (g.bleed) shell(c, g.W, h, g.SHAFT); else hull(c, h);
    // the doorway between the deck and the lift
    const y = h - 8, X = g.SHAFT; r(c, X - 5, y - 36, 6, 36, K.ink); r(c, X - 4, y - 34, 4, 34, '#243149'); r(c, X - 5, y - 36, 5, 2, K.amber); r(c, X - 5, y, 6, 1, K.ink); r(c, X - 5, y + 1, 6, 2, '#fffaf0');
    if (n) { c.save(); c.translate(X + 9, Math.max(14, h - 100)); c.scale(3, 3); text(c, String(n), n > 9 ? -2 : 0, 0, '#33435e'); c.restore(); }
    if (this.frames.size > 40) this.frames.clear(); this.frames.set(key, f); return f;
  }
  /** Sajid, the cat and the red dot, on a deck. */
  private people(c: Ctx, s: Scene, item: Item) {
    const m = this.me, k = this.cat, t = this.t;
    if (k.deck === item) {
      if (k.z < 2 && k.pose !== 'hang') r(c, k.x - 7, s.floor, 13, 1, 'rgba(0,0,0,.35)');
      const inside = k.nap && s.nap?.clip && Math.abs(k.x - s.nap.x) < 1; if (inside) { c.save(); c.beginPath(); c.rect(-400, -400, 900, s.nap!.clip! + 400); c.clip(); }
      drawCat(c, k.x, s.floor - k.z, t, k.pose, k.dir, k.love); if (inside) c.restore();
    }
    if (m.deck !== item || m.away) return;
    if (m.x < 240 && m.z < 8 && !m.held) r(c, m.x - 6, s.floor, 12, 1, 'rgba(0,0,0,.35)');
    if (m.held) r(c, m.x - 5, s.floor, 10, 1, 'rgba(0,0,0,.25)');
    const jit = m.buzz > 0 && this.coffees >= 4 && Math.floor(t * 20) % 2 ? 1 : 0, y = s.floor - m.z;
    drawSajid(c, m.x + jit, y, t, this.wave > 0 && !m.moving && !m.held, { dir: m.dir, step: m.step, moving: m.moving }, m.z > 6 && this.flight > 0.9, m.held, m.dizzy > 0);
    if (m.cup > 0 && !m.held) mug(c, m.x + jit + (m.dir > 0 ? -2 : 2), y - 9, t, m.dir);
    if (m.shield > 0 && (m.shield > 3 || Math.floor(t * 8) % 2)) for (let a = 0; a < 6.28; a += 0.21) { const X = Math.round(m.x + Math.cos(a + t) * 13), Y = Math.round(y - 14 + Math.sin(a + t) * 17); r(c, X, Y, 1, 1, (Math.floor(a * 3 + t * 6) % 3) ? '#8fe8ff' : '#e8fbff'); }
  }
  deck(cv: HTMLCanvasElement, s: Scene, o: { spots: () => Spot[]; stand?: number; id?: string; n?: number }) {
    s.still = this.still; s.reach = this.touch ? 15 : 9; let item: Item | undefined; const lights = new Lights(); s.onTalk = (b) => { if (item) this.chat(b, item); }; s.onBump = (b) => { if (item) this.bumped(b, item); };
    const off = this.add(cv, (c, top) => {
      item ??= this.items.get(cv)!; const g = this.geo, H = cv.height, up = H - s.h, ext = g.IN - g.L, m = this.me, k = this.cat, mine = m.deck === item && !m.away, cat = k.deck === item, age = item.since < 0 ? -1 : this.t - item.since, y = (this.lift - top) / this.S;
      s.fit(ext, up); c.drawImage(this.frameFor(H, o.n ?? 0), 0, 0);
      const inside = (f: () => void) => { c.save(); c.beginPath(); c.rect(g.L, 0, g.SHAFT - 4 - g.L, H - 8); c.clip(); c.translate(g.IN, up); f(); c.restore(); }, at = (f: () => void) => { c.save(); c.translate(g.IN, up); f(); c.restore(); };
      inside(() => s.render(c)); this.car(c, y, H);
      const loose = SPARES[item.id] && !memory.log.parts.includes(item.id) ? this.partX(item.id, o.spots()) : null;
      if (loose !== null) inside(() => part(c, loose, s.floor, this.t, false));
      at(() => this.people(c, s, item!));
      const extra: Lamp[] = []; if (y > -30 && y < H + 30) extra.push({ x: CAR, y: y - up - 16, r: 46, col: '#d9b987' }); if (mine && age > -1) extra.push({ x: m.x, y: s.floor - 16 - m.z, r: 40, col: '#54493a' });
      c.save(); c.beginPath(); if (g.bleed) c.rect(0, 0, g.W, H); else c.rect(13, 0, 286, H); c.clip(); lights.shade(c, g.IN, up, s.lamps, s.ambient, age, extra); c.restore(); // only the ship is lit, not the sky beside it
      inside(() => {
        s.glass(c); if (age > 0.5) s.shine(c);
        if (age < 1.1 && !this.still) { c.globalAlpha = age < 0 ? 1 : Math.max(0, 1 - age); for (const b of s.blips) if ((this.t + b.blink) % 3.7 > 0.14 && b.mood !== 'sleep') { const X = Math.round(b.x) + (b.dir > 0 ? 1 : -1), Y = Math.round(b.y - 10); glow(c, X, Y, 9, b.acc, 0.5); r(c, X - 3, Y, 1, 2, '#f4fbff'); r(c, X + 2, Y, 1, 2, '#f4fbff'); } c.globalAlpha = 1; }
        if (loose !== null && age > 0.5) part(c, loose, s.floor, this.t, true);
        if (age > 1 && (mine || this.hover === item)) for (const q of item!.spots()) if (q.run && q !== m.spot) this.arrow(c, q);
        if (this.lasing && cat) { const d = this.dot(item!); glow(c, d.x, d.y, 8, '#ff3030', 0.7); r(c, d.x - 1, d.y - 1, 2, 2, '#ff2a2a'); r(c, d.x - 1, d.y - 1, 1, 1, '#ffd0d0'); }
      });
      if (mine && !m.moving && !m.held && age > 0.6 && this.talk?.item !== item) at(() => { // a speech bubble on this deck hides the key hint under it
        if (m.spot) this.prompt(c, m.x, s.floor - 34 - m.z, m.spot.label, !!m.spot.run); else if (m.pal && this.driving && this.talk?.who !== m.pal && m.pal.hi <= 0) this.prompt(c, m.x, s.floor - 34 - m.z, 'TALK', true); else if (cat && this.driving && k.love <= 0 && Math.abs(k.x - m.x) < 22 && k.pose === 'sleep') this.prompt(c, m.x, s.floor - 34 - m.z, 'PET THE CAT', true); });
    }, (dt) => s.tick(dt), { scene: s, spots: () => { const base = o.spots(); return item ? [...base, ...this.partSpot(item, base)] : base; }, stand: o.stand ?? 226, id: o.id ?? '' });
    item = this.items.get(cv); if (!this.dark) item!.since = this.t - 99; return off;
  }
  /** A press on the deck that no Blip and no machine took: pet the cat, or send Sajid there. */
  press(cv: HTMLCanvasElement, x: number, y: number) { const i = this.items.get(cv); if (!i?.scene) return; this.quiet = 0; if (this.overCat_(i, x, y)) { this.pet(); return; } if (x > 240) { this.wave = 1.6; return; } this.walkTo(i, x); }
  /** The cursor to show over a deck, for whatever is under the pointer. */
  cursor(cv: HTMLCanvasElement, x: number, y: number) { const i = this.items.get(cv); return this.still ? (this.overCat_(i, x, y) ? 'pointer' : '') : this.overMe(i, x, y) || this.overCat_(i, x, y) ? 'grab' : ''; }
  point(cv: HTMLCanvasElement | null) { this.hover = cv ? this.items.get(cv) ?? null : null; }
  private arrow(c: Ctx, k: Spot) { const y = Math.round(k.y - 8 + Math.sin(this.t * 5 + k.x) * 1.6); r(c, k.x - 4, y - 5, 9, 4, K.ink); for (let i = 0; i < 5; i++) r(c, k.x - 4 + i, y - 1 + i, 9 - i * 2, 1, K.ink); r(c, k.x - 3, y - 4, 7, 2, K.amber); for (let i = 0; i < 4; i++) r(c, k.x - 3 + i, y - 2 + i, 7 - i * 2, 1, K.amber); }
  private prompt(c: Ctx, x: number, y: number, label: string, run: boolean) {
    const key = run && !this.touch ? 10 : 0, w = tw(label) + 8 + key, X = Math.max(this.west - 6, Math.min(238 - w, Math.round(x - w / 2)));
    r(c, X - 1, y - 12, w + 2, 13, K.ink); r(c, x - 2, y + 1, 5, 2, K.ink); r(c, X, y - 11, w, 11, K.cream); r(c, x - 1, y, 3, 2, K.cream);
    if (key) { r(c, X + 2, y - 10, 9, 9, K.ink); text(c, 'E', X + 5, y - 8, K.amber); } text(c, label, X + 4 + key, y - 8, K.ink);
  }
  /** The lift. Each deck draws whatever part of it is passing through. */
  car(c: Ctx, y: number, h: number) {
    if (y < -60 || y > h + 60) return; const x = this.geo.SHAFT;
    r(c, x + 11, 0, 1, Math.max(0, y - 34), K.ink); r(c, x + 12, 0, 1, Math.max(0, y - 34), '#8794a6');
    r(c, x + 1, y - 36, 22, 40, K.ink); r(c, x + 2, y - 35, 20, 38, K.amber); r(c, x + 2, y - 35, 20, 2, '#ffe6a8'); r(c, x + 4, y - 31, 16, 31, K.ink); r(c, x + 5, y - 30, 14, 30, '#3a4d6b'); r(c, x + 5, y - 30, 14, 3, '#ffe9b5');
    if (!this.me.deck) { c.save(); c.beginPath(); c.rect(x + 4, y - 31, 17, 31); c.clip(); drawSajid(c, x + 13, y, this.t, this.wave > 0); drawCat(c, x + 8, y, this.t, 'sit', -1); c.restore(); }
    r(c, x + 2, y, 20, 3, K.amberD);
  }
}
export const stage = new Stage();
