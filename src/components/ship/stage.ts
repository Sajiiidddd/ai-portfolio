import { type Blip, type CatPose, type Ctx, K, drawCat, drawSajid, glow, r, text, tw } from './px';
import { IN, SHAFT, W, hull, shell } from './decksB';
import { type Lamp, Lights } from './light';
import type { Scene } from './scene';
import { Sky } from './sky';
import { sound } from './sound';

/** Something Sajid can use when he stands at it. `near` fires as he arrives and leaves. */
export interface Spot { x: number; y: number; label: string; run?: () => void; near?: (on: boolean) => void }
type Item = { cv: HTMLCanvasElement; c: Ctx; draw: (c: Ctx, top: number) => void; tick?: (dt: number) => void; on: boolean; scene?: Scene; spots: () => Spot[]; stand: number; id: string; since: number; lights?: Lights; met: boolean };
type Talk = { who: Blip | 'me' | 'cat'; item: Item; name: string; text: string; t: number; end: number };

const CAR = 256; /* the middle of the lift, in room coordinates */
/** Shape of the ship's decks: canvas width, where room x = 0 falls, where the lift runs, and the inner face of the left wall. */
const POD = { W, IN, SHAFT, L: IN, bleed: false };

/** One animation loop for the whole page: every deck on screen, the lights, the lift, Sajid, the cat, and who is talking. */
class Stage {
  S = 3; geo = { ...POD }; flight = 0; power = 0; still = false; touch = false; lift = -1; wave = 0; light = 1e9; ground = 1e9; liftMin = 0; liftMax = 1e9; masks: number[][] = [];
  /** False while the visitor is still outside, looking at the rocket. */
  open = true; dark = false;
  /** Sajid: riding the lift when `deck` is null, otherwise walking about on that deck. */
  me = { deck: null as Item | null, x: CAR, dir: -1 as 1 | -1, step: 0, moving: false, to: null as number | null, job: null as Spot | null, z: 0, vz: 0, spot: null as Spot | null, pal: null as Blip | null };
  cat = { deck: null as Item | null, x: CAR, dir: -1 as 1 | -1, pose: 'sit' as CatPose, idle: 0, love: 0, z: 0, wait: 0 };
  /** True while the visitor is steering with the keys; scrolling by hand gives the page back. */
  driving = false; busy = false; keys = { left: false, right: false };
  /** Fires when a deck's lights come on, and when the deck in view changes. */
  onWake: (id: string) => void = () => {}; onHere: (id: string) => void = () => {}; onTalk: (b: Blip, id: string) => string = () => 'Hi.'; opener: (id: string) => [string, string] | undefined = () => undefined;
  bubble: HTMLElement | null = null; voice: HTMLElement | null = null;
  private talk: Talk | null = null; private here = ''; private queue: { at: number; f: () => void }[] = [];
  private at: Item | null = null; private ride_ = 0; private idle = 0; private lastScroll = -1; private greeted = new WeakMap<object, number>(); private hover: Item | null = null;
  private items = new Map<Element, Item>(); private raf = 0; private last = 0; private sky?: Sky; private skyCv?: HTMLCanvasElement; private t = 0; private skyAt = ''; private seen?: IntersectionObserver;

  start(sky: HTMLCanvasElement | null, still: boolean, dark = false) {
    this.still = still; this.dark = dark && !still; this.sky = sky ? new Sky(sky) : undefined; this.skyCv = sky ?? undefined; this.lift = -1; this.skyAt = this.here = ''; this.me.deck = this.cat.deck = null; this.me.x = this.cat.x = CAR; this.me.z = this.me.vz = 0; this.driving = this.busy = false; this.flight = this.power = 0; this.open = true; this.queue = []; this.talk = null;
    this.seen = new IntersectionObserver((es) => es.forEach((e) => { const i = this.items.get(e.target); if (i) i.on = e.isIntersecting; }), { rootMargin: '80px' });
    this.items.forEach((i, el) => { this.seen!.observe(el); i.since = this.dark ? -1 : this.t - 99; if (i.scene && still) { i.scene.still = true; i.scene.settle(); } }); // the decks mount before the page does
    const loop = (now: number) => { this.raf = requestAnimationFrame(loop); if (document.hidden) { this.last = now; return; } const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now; this.frame(dt); };
    this.raf = requestAnimationFrame(loop);
  }
  end() { cancelAnimationFrame(this.raf); this.seen?.disconnect(); this.geo = { ...POD }; }
  /** `bleed` is the number of art pixels across the screen when a deck fills it, or 0 for the small shuttle. */
  shape(bleed: number) { this.geo = bleed ? { W: bleed, IN: bleed - 276, SHAFT: bleed - 32, L: 8, bleed: true } : { ...POD }; }
  add(cv: HTMLCanvasElement, draw: Item['draw'], tick?: Item['tick'], more: Partial<Item> = {}) { const it: Item = { cv, c: cv.getContext('2d')!, draw, tick, on: false, spots: () => [], stand: 226, id: '', since: -1, met: false, ...more }; this.items.set(cv, it); this.seen?.observe(cv); return () => { this.items.delete(cv); this.seen?.unobserve(cv); if (this.me.deck === it) { this.me.deck = null; this.me.x = CAR; } if (this.cat.deck === it) this.cat.deck = null; if (this.at === it) this.at = null; }; }

  /** For visitors whose system asks for less motion, and who choose to see it anyway. */
  wake() { this.still = false; this.lift = -1; this.items.forEach((i) => { if (i.scene) i.scene.still = false; }); }
  private later(s: number, f: () => void) { this.queue.push({ at: this.t + s, f }); }

  /* ---------- steering ---------- */
  private floorOf(i: Item) { return i.cv.getBoundingClientRect().bottom + scrollY - 8 * this.S; }
  private decks() { return [...this.items.values()].filter((i) => i.scene).map((i) => ({ i, f: this.floorOf(i) })).sort((a, b) => a.f - b.f); }
  private nearest() { const want = scrollY + innerHeight * 0.68; let best: Item | null = null, d = 1e9; for (const k of this.decks()) if (k.f > scrollY + 70 && k.f < scrollY + innerHeight + 6 && Math.abs(k.f - want) < d) { best = k.i; d = Math.abs(k.f - want); } return best; }
  private take() { if (!this.open) return false; if (this.driving && this.at) return true; const n = this.me.deck ?? this.nearest(); if (!n) return false; this.at = n; this.driving = true; return true; }
  private get west() { return 9 - (this.geo.IN - this.geo.L); }
  steer(side: 'left' | 'right', down: boolean) { if (down && !this.take()) return false; this.keys[side] = down; if (down) { this.me.to = null; this.me.job = null; } return true; }
  /** Up or down one deck, by lift. */
  ride(d: 1 | -1) { const all = this.decks(), n = all.findIndex((k) => k.i === this.at), next = all[n + d]; if (n >= 0 && next) this.send(next.i); }
  private send(i: Item) { this.at = i; this.ride_ = 1.6; const b = i.cv.getBoundingClientRect(), tall = b.height > innerHeight; window.scrollTo({ top: tall ? b.bottom + scrollY - innerHeight : b.top + scrollY - (innerHeight - b.height) / 2, behavior: this.still ? 'auto' : 'smooth' }); }
  go(id: string) { const i = [...this.items.values()].find((k) => k.id === id && k.scene); if (!i) return false; this.driving = true; this.send(i); return true; }
  release() { this.driving = false; this.keys.left = this.keys.right = false; }
  jump() { if (this.me.deck && this.me.z === 0) { this.me.vz = 108; sound.jump(); } }
  /** The E key: the machine he stands at, or else whoever is beside him. */
  use() {
    const m = this.me, s = m.spot; if (s?.run) { sound.use(); s.run(); return true; }
    if (m.deck && m.pal) { this.chat(m.pal, m.deck); return true; }
    if (m.deck && this.cat.deck === m.deck && Math.abs(this.cat.x - m.x) < 22) { this.pet(); return true; }
    return false;
  }
  private walkTo(i: Item, x: number) {
    const spots = i.spots(), s = spots.filter((k) => Math.abs(k.x - x) < 16).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
    if (this.still) { s?.run?.(); return; }
    if (this.me.deck === i && s && this.me.spot === s && Math.abs(this.me.x - x) < 12) { this.use(); return; }
    this.at = i; this.driving = true; this.keys.left = this.keys.right = false; this.me.to = Math.max(this.west, Math.min(234, s ? s.x : x)); this.me.job = s?.run ? s : null;
  }

  /* ---------- talking ---------- */
  say(who: Talk['who'], item: Item, name: string, text_: string) { this.talk = { who, item, name, text: text_, t: 0, end: 1.6 + text_.length * 0.062 }; const b = this.bubble; if (b) { b.querySelector('b')!.textContent = name; b.querySelector('p')!.textContent = ''; } if (this.voice) this.voice.textContent = `${name}: ${text_}`; if (who !== 'cat') sound.hi(name); }
  chat(b: Blip, item: Item) { if (b.off) { this.say(b, item, b.name, 'Zzz…'); return; } b.hi = 0; if (!b.moving && this.guestX(item) !== null) b.dir = this.guestX(item)! > b.x ? 1 : -1; this.say(b, item, b.name, this.onTalk(b, item.id)); }
  private guestX(item: Item) { return this.me.deck === item ? this.me.x : null; }
  pet() { const k = this.cat; if (!k.deck) return; k.love = 1.6; k.idle = 0; sound.purr(); if (Math.random() < 0.4) this.say('cat', k.deck, 'Cache', ['Prrrp.', 'Mrow.', 'Prrrrrr.'][Math.floor(Math.random() * 3)]); }
  speakAs(name: string, words: string) { const i = this.me.deck ?? this.nearest(); if (!i?.scene) return; const b = i.scene.blips.find((k) => k.name === name); this.say(b ?? 'me', i, b ? b.name : 'Sajid', words); }

  /** The first words on a deck, said once, after the lights have come on. */
  private greet(i: Item) { const op = this.opener(i.id); if (op && !this.still) this.later(1.5, () => { if (!this.open || i.met || !i.on || this.talk) return; const who = i.scene!.blips.find((k) => k.name === op[0]); if (who) { i.met = true; this.say(who, i, who.name, op[1]); } }); }
  /** The visitor has come in from outside, or gone back out. */
  enter(inside: boolean) { if (inside === this.open) return; this.open = inside; if (!inside) { this.release(); return; } const first = this.decks()[0]?.i; if (first && !first.met) this.greet(first); }

  private bubbleAt(dt: number) {
    const el = this.bubble, k = this.talk; if (!el) return; if (!k) { if (el.dataset.on) delete el.dataset.on; return; }
    k.t += dt; const R = k.item.cv.getBoundingClientRect(), g = this.geo, S = this.S; const b = k.who === 'me' ? { x: this.me.x, y: -28 - this.me.z } : k.who === 'cat' ? { x: this.cat.x, y: -14 - this.cat.z } : { x: k.who.x, y: k.who.y - k.who.hop - k.item.scene!.floor - 21 - (k.who.hat ? 6 : 0) - k.who.float * 11 };
    const X = R.left + (g.IN + b.x) * S, Y = R.bottom - 8 * S + b.y * S;
    if (k.t > k.end || (k.who === 'me' && this.me.deck !== k.item) || Y < -40 || Y > innerHeight + 60) { this.talk = null; delete el.dataset.on; return; }
    el.dataset.on = '1'; const n = Math.min(k.text.length, Math.floor(this.still ? 1e9 : k.t * 46)), p = el.querySelector('p')!; if (p.textContent!.length !== n) p.textContent = k.text.slice(0, n);
    const w = el.offsetWidth, left = Math.max(8, Math.min(document.documentElement.clientWidth - w - 8, X - w / 2)); el.style.transform = `translate(${Math.round(left)}px, ${Math.round(Math.max(el.offsetHeight + 8, Y - 8))}px) translateY(-100%)`; el.style.setProperty('--tip', `${Math.max(12, Math.min(w - 12, X - left))}px`);
  }

  private move(dt: number) {
    const m = this.me, vh = innerHeight, scroll = scrollY; this.ride_ = Math.max(0, this.ride_ - dt); this.wave = Math.max(0, this.wave - dt);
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

    if (m.deck && !seen(m.deck)) { m.deck = null; m.x = CAR; m.z = m.vz = 0; this.leave(); this.lift = Math.max(scroll - 80, Math.min(scroll + vh + 80, this.lift)); }
    if (m.deck) {
      const s = m.deck.scene!, home = want !== m.deck && (want !== null || this.idle < 0.1);
      let v = 0;
      if (home) { v = 200; m.to = null; m.job = null; }
      else if (this.keys.left !== this.keys.right) v = this.keys.right ? 84 : -84;
      else if (m.to !== null) { const d = m.to - m.x; if (Math.abs(d) < 1.2) { m.x = m.to; m.to = null; if (m.job) { const job = m.job; m.job = null; sound.use(); job.run?.(); } else if (!this.driving) { this.wave = 1.6; m.dir = -1; } } else v = Math.sign(d) * Math.min(108, Math.abs(d) * 14); }
      m.moving = v !== 0; if (v) { m.dir = v > 0 ? 1 : -1; const a = Math.floor(m.step * 2); m.step += (dt * Math.abs(v)) / 34; if (Math.floor(m.step * 2) !== a && m.z === 0) sound.step(a); }
      m.x = Math.max(this.west, Math.min(home ? CAR : this.driving ? 236 : CAR, m.x + v * dt));
      if (adrift) { m.vz = 0; m.z += (13 + Math.sin(this.t * 1.2) * 5 - m.z) * Math.min(1, dt * 1.5); }
      else if (m.vz !== 0 || m.z > 0) { m.z += m.vz * dt; m.vz -= 420 * dt; if (m.z <= 0) { m.z = 0; m.vz = 0; } }
      if (home && m.x >= CAR - 0.5) { m.deck = null; m.x = CAR; m.moving = false; this.leave(); }
      else {
        const spot = m.x < 240 ? m.deck.spots().filter((k) => Math.abs(k.x - m.x) < 13).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0] ?? null : null;
        if (spot?.label !== m.spot?.label) { m.spot?.near?.(false); spot?.near?.(true); } m.spot = spot;
        m.pal = s.blips.filter((b) => !b.held && b.fall === null && Math.abs(b.x - m.x) < 17 && Math.abs(b.y - s.floor) < 22).sort((a, b) => Math.abs(a.x - m.x) - Math.abs(b.x - m.x))[0] ?? null;
        for (const b of s.blips) if (!b.held && !b.off && b.mood !== 'sleep' && Math.abs(b.x - m.x) < 15 && Math.abs(b.y - s.floor) < 22 && this.t - (this.greeted.get(b) ?? -99) > 14 && this.talk?.who !== b) { this.greeted.set(b, this.t); b.hi = 1.1; sound.hi(b.name); }
      }
      s.guest = m.deck ? { x: m.x, y: s.floor - 18 - m.z } : null;
    } else {
      const goal = want ? this.floorOf(want) : clampY(scroll + vh * 0.62); if (this.lift < 0) this.lift = goal;
      this.lift += (goal - this.lift) * (1 - Math.exp(-dt * (want ? 8 : 5)));
      if (want && Math.abs(goal - this.lift) < this.S * 1.2) { this.lift = goal; m.deck = want; m.x = CAR; if (m.to === null && this.keys.left === this.keys.right) m.to = want.stand; this.cat.deck = null; this.cat.x = CAR; this.cat.wait = 0.45; sound.ding(); }
    }
    if (m.deck) this.lift = this.floorOf(m.deck);
    this.moveCat(dt, adrift);
  }
  private moveCat(dt: number, adrift: boolean) {
    const k = this.cat, m = this.me; k.love = Math.max(0, k.love - dt); if (!m.deck) { k.deck = null; k.x = CAR; k.z = 0; return; }
    if (!k.deck) { k.wait -= dt; if (k.wait > 0) return; k.deck = m.deck; k.x = CAR - 4; k.idle = 0; k.pose = 'walk'; }
    const goal = Math.min(236, m.x - m.dir * 21), d = goal - k.x, far = Math.abs(d) > (k.pose === 'walk' ? 2 : 26) && k.love <= 0;
    if (far) { k.pose = 'walk'; k.idle = 0; k.dir = d > 0 ? 1 : -1; k.x += Math.sign(d) * Math.min(Math.abs(d), (Math.abs(d) > 46 ? 112 : 70) * dt); }
    else { if (k.pose === 'walk') k.dir = m.x > k.x ? 1 : -1; k.idle += dt; k.pose = k.idle > 11 ? 'sleep' : 'sit'; }
    if (adrift) { k.pose = 'air'; k.z += (16 + Math.sin(this.t * 0.9 + 2) * 7 - k.z) * Math.min(1, dt * 1.2); } else k.z = Math.max(0, k.z - 70 * dt);
  }
  private leave() { this.me.spot?.near?.(false); this.me.spot = null; this.me.pal = null; this.me.moving = false; this.items.forEach((i) => { if (i.scene) i.scene.guest = null; }); }

  /* ---------- drawing ---------- */
  private frame(dt: number) {
    this.t += dt; const { S } = this, vw = innerWidth, vh = innerHeight, scroll = scrollY;
    if (this.queue.length) { const due = this.queue.filter((q) => q.at <= this.t); this.queue = this.queue.filter((q) => q.at > this.t); due.forEach((q) => q.f()); }
    this.move(dt);
    this.items.forEach((i) => { if (!i.on) return; if (i.scene) { i.scene.adrift = this.flight > 0.9; i.scene.flight = Math.max(i.scene.cruise, this.flight); } if (!this.still || this.t < 0.2) i.tick?.(dt); i.c.clearRect(0, 0, i.cv.width, i.cv.height); i.draw(i.c, i.cv.getBoundingClientRect().top + scroll); });
    this.bubbleAt(dt);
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
    if (n) { c.save(); c.translate(X + 9, Math.max(14, h - 100)); c.scale(3, 3); text(c, String(n), 0, 0, '#33435e'); c.restore(); }
    if (this.frames.size > 40) this.frames.clear(); this.frames.set(key, f); return f;
  }
  deck(cv: HTMLCanvasElement, s: Scene, o: { spots: () => Spot[]; stand?: number; id?: string; n?: number }) {
    s.still = this.still; s.reach = this.touch ? 15 : 9; let item: Item | undefined; const lights = new Lights(); s.onTalk = (b) => { if (item) this.chat(b, item); };
    const off = this.add(cv, (c, top) => {
      item ??= this.items.get(cv)!; const g = this.geo, H = cv.height, up = H - s.h, ext = g.IN - g.L, m = this.me, k = this.cat, mine = m.deck === item, cat = k.deck === item, age = item.since < 0 ? -1 : this.t - item.since, y = (this.lift - top) / this.S;
      s.fit(ext, up); c.drawImage(this.frameFor(H, o.n ?? 0), 0, 0);
      const inside = (f: () => void) => { c.save(); c.beginPath(); c.rect(g.L, 0, g.SHAFT - 4 - g.L, H - 8); c.clip(); c.translate(g.IN, up); f(); c.restore(); }, at = (f: () => void) => { c.save(); c.translate(g.IN, up); f(); c.restore(); };
      inside(() => s.render(c)); this.car(c, y, H);
      at(() => {
        if (cat) { if (k.z < 2) r(c, k.x - 7, s.floor, 13, 1, 'rgba(0,0,0,.35)'); drawCat(c, k.x, s.floor - k.z, this.t, k.pose, k.dir, k.love); }
        if (mine) { if (m.x < 240 && m.z < 8) r(c, m.x - 6, s.floor, 12, 1, 'rgba(0,0,0,.35)'); drawSajid(c, m.x, s.floor - m.z, this.t, this.wave > 0 && !m.moving, { dir: m.dir, step: m.step, moving: m.moving }, m.z > 6 && this.flight > 0.9); }
      });
      const extra: Lamp[] = []; if (y > -30 && y < H + 30) extra.push({ x: CAR, y: y - up - 16, r: 46, col: '#d9b987' }); if (mine && age > -1) extra.push({ x: m.x, y: s.floor - 16 - m.z, r: 40, col: '#54493a' });
      c.save(); c.beginPath(); if (g.bleed) c.rect(0, 0, g.W, H); else c.rect(13, 0, 286, H); c.clip(); lights.shade(c, g.IN, up, s.lamps, s.ambient, age, extra); c.restore(); // only the ship is lit, not the sky beside it
      inside(() => {
        s.glass(c); if (age > 0.5) s.shine(c);
        if (age < 1.1 && !this.still) { c.globalAlpha = age < 0 ? 1 : Math.max(0, 1 - age); for (const b of s.blips) if ((this.t + b.blink) % 3.7 > 0.14 && b.mood !== 'sleep') { const X = Math.round(b.x) + (b.dir > 0 ? 1 : -1), Y = Math.round(b.y - 10); glow(c, X, Y, 9, b.acc, 0.5); r(c, X - 3, Y, 1, 2, '#f4fbff'); r(c, X + 2, Y, 1, 2, '#f4fbff'); } c.globalAlpha = 1; }
        if (age > 1 && (mine || this.hover === item)) for (const q of item!.spots()) if (q.run && q !== m.spot) this.arrow(c, q);
      });
      if (mine && !m.moving && age > 0.6) at(() => { if (m.spot) this.prompt(c, m.x, s.floor - 34 - m.z, m.spot.label, !!m.spot.run); else if (m.pal && this.driving && this.talk?.who !== m.pal && m.pal.hi <= 0) this.prompt(c, m.x, s.floor - 34 - m.z, 'TALK', true); else if (cat && this.driving && k.love <= 0 && Math.abs(k.x - m.x) < 22 && k.pose === 'sleep') this.prompt(c, m.x, s.floor - 34 - m.z, 'PET THE CAT', true); });
    }, (dt) => s.tick(dt), { scene: s, spots: o.spots, stand: o.stand ?? 226, id: o.id ?? '' });
    item = this.items.get(cv); if (!this.dark) item!.since = this.t - 99; return off;
  }
  /** A press on the deck that no Blip and no machine took: pet the cat, or send Sajid there. */
  press(cv: HTMLCanvasElement, x: number, y: number) { const i = this.items.get(cv); if (!i?.scene) return; const k = this.cat; if (k.deck === i && Math.abs(k.x - x) < 10 && Math.abs(i.scene.floor - 6 - k.z - y) < 12) { this.pet(); return; } if (x > 240) { this.wave = 1.6; return; } this.walkTo(i, x); }
  overCat(cv: HTMLCanvasElement, x: number, y: number) { const i = this.items.get(cv), k = this.cat; return !!i?.scene && k.deck === i && Math.abs(k.x - x) < 10 && Math.abs(i.scene.floor - 6 - k.z - y) < 12; }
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
