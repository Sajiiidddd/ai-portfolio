import * as T from 'three';
import { clamp, mix, smooth } from './gear';
import { type Ctx, Robot, mesh } from './models';

type Look = 'calm' | 'think' | 'work' | 'over' | 'rage' | 'grief' | 'lone';
const W = 264, H = 160, UP = new T.Vector3(0, 0, 0);
/** What each feeling does to him: his face, how long he paints, how wildly, the paint on the brush, and what he has to say. */
export const MOODS: { look: Look; time: number; mess: number; paint: string; feel: string; after: string }[] = [
  { look: 'over', time: 2.8, mess: 1.35, paint: '#3c7ba3', feel: 'Hmm… I feel overwhelmed.', after: 'Too many thoughts, and none of them will sit still.' },
  { look: 'rage', time: 1.9, mess: 1.6, paint: '#e0281a', feel: 'Hmm… I feel RAGE!', after: 'Aaargh! Okay. Better out than in.' },
  { look: 'grief', time: 4, mess: 0.55, paint: '#8d7b48', feel: 'Hmm… I feel grief.', after: 'Someone should be here, and isn’t.' },
  { look: 'lone', time: 3.4, mess: 0.4, paint: '#a5abb4', feel: 'Hmm… I feel lonely.', after: 'It’s a big room for one.' },
];
const THINK = 1.35, FEEL = 3.1, BACK = 1, TELL = 8;

/** His screen: two eyes and a mouth, drawn fresh whenever he feels something. */
const face = (c: Ctx, look: Look, t: number, x: number, y: number, shut: number) => {
  c.clearRect(0, 0, W, H); c.save(); c.translate(W / 2 + x * 26, H * 0.42 - y * 14); c.lineJoin = c.lineCap = 'round'; const col = look === 'rage' ? '#ff5a30' : look === 'grief' ? '#a9d4ff' : look === 'lone' ? '#cfd8e6' : '#f2fbff'; c.fillStyle = c.strokeStyle = col;
  const eye = (s: number, pts: [number, number][]) => { c.save(); c.translate(s * 50, 0); c.scale(s, Math.max(0.06, shut)); c.lineWidth = 8; c.beginPath(); pts.forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.fill(); c.stroke(); c.restore(); }, both = (pts: [number, number][]) => { eye(-1, pts); eye(1, pts); };
  if (look === 'calm' || look === 'work') both(look === 'work' ? [[-11, -8], [11, -8], [11, 14], [-11, 14]] : [[-9, -26], [9, -26], [9, 26], [-9, 26]]);
  if (look === 'think') { eye(-1, [[-9, -22], [9, -22], [9, 22], [-9, 22]]); eye(1, [[-9, -8], [9, -12], [9, 18], [-9, 18]]); c.lineWidth = 8; c.beginPath(); c.moveTo(-4, 60); c.lineTo(26, 56); c.stroke(); }
  if (look === 'work') { c.lineWidth = 8; c.beginPath(); c.moveTo(-14, 56); c.lineTo(14, 56); c.stroke(); c.fillRect(4, 56, 12, 16); }
  if (look === 'rage') { const j = Math.sin(t * 46) * 2.5; c.translate(j, 0); both([[-20, -2], [22, -26], [22, 20], [-18, 20]]); c.lineWidth = 8; c.beginPath(); for (let i = 0; i <= 8; i++) c.lineTo(-48 + i * 12, 58 + (i % 2 ? 11 : -9)); c.stroke(); }
  if (look === 'grief') { both([[-18, -20], [20, 2], [18, 16], [-18, 16]]); c.lineWidth = 8; c.beginPath(); c.arc(0, 82, 26, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); for (const [s, o] of [[-1, 0], [1, 0.45]]) { const k = (t * 0.42 + o) % 1, a = s * 56, b = 22 + k * 66; c.globalAlpha = Math.min(1, k * 6) * (1 - smooth(0.8, 1, k)); c.fillStyle = '#63b4ff'; c.beginPath(); c.moveTo(a, b - 15); c.quadraticCurveTo(a + 11, b + 1, a, b + 9); c.quadraticCurveTo(a - 11, b + 1, a, b - 15); c.fill(); } }
  if (look === 'lone') { const away = smooth(0.2, 0.3, (t * 0.16) % 1) * (1 - smooth(0.62, 0.72, (t * 0.16) % 1)); c.translate(away * 34, 12 - away * 6); both([[-7, -4], [7, -4], [7, 14], [-7, 14]]); c.lineWidth = 7; c.beginPath(); c.arc(0, 66, 14, Math.PI * 1.25, Math.PI * 1.75); c.stroke(); }
  if (look === 'over') { for (const s of [-1, 1]) { c.save(); c.translate(s * 50, 0); c.rotate(s * t * 5); c.scale(1, Math.max(0.06, shut)); c.lineWidth = 6.5; c.beginPath(); for (let i = 0; i <= 46; i++) { const a = i * 0.33, r = i * 0.66; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.stroke(); c.restore(); } c.lineWidth = 8; c.beginPath(); for (let i = 0; i <= 20; i++) c.lineTo(-36 + i * 3.6, 60 + Math.sin(i * 0.9 + t * 9) * 7); c.stroke(); }
  c.restore();
};

/** The painter. Give him a feeling: he thinks, it shows, he paints it, and he is still in it when he comes back. */
export class Artist extends Robot {
  say = ''; mood = 0; q = 1; private c: Ctx; private map: T.CanvasTexture; private look0: Look = 'calm'; private swap = 1; private at = 99; private painting = false; private done = true; private tip: T.MeshStandardMaterial; private next = -1; private x = -2.3;
  constructor(wood: T.Material) {
    super('beret'); const cv = document.createElement('canvas'); cv.width = W; cv.height = H; this.c = cv.getContext('2d')!; this.map = new T.CanvasTexture(cv); this.map.colorSpace = T.SRGBColorSpace; this.eyes.forEach((e) => { e.visible = false; });
    const screen = mesh(new T.PlaneGeometry(0.66, 0.4), new T.MeshBasicMaterial({ map: this.map, color: new T.Color(3, 3, 3), transparent: true, depthWrite: false, toneMapped: false }), 0, 0.6, 0.362); screen.castShadow = false; this.head.add(screen);
    this.tip = new T.MeshStandardMaterial({ color: MOODS[0].paint, roughness: 0.4 }); const brush = new T.Group(); brush.add(mesh(new T.CylinderGeometry(0.018, 0.026, 0.62, 12), wood, 0, 0.2, 0), mesh(new T.CylinderGeometry(0.034, 0.03, 0.09, 14), new T.MeshStandardMaterial({ color: '#c9ccd2', metalness: 1, roughness: 0.3 }), 0, 0.54, 0), mesh(new T.ConeGeometry(0.045, 0.19, 16), this.tip, 0, 0.68, 0)); brush.position.set(0, -0.3, 0.1); brush.rotation.x = 2.5; this.arms[1].add(brush);
  }
  /** A new feeling. If he is still painting the last one he finishes it first, quickly. */
  feel(n: number, paint: boolean) { this.next = n; this.at = 0; this.painting = paint; this.done = !paint; this.say = ''; }
  /** Whether he should start on the canvas now, and with which picture. */
  begins() { if (this.done || this.at < FEEL || this.q < 1) return false; this.done = true; this.q = 0; return true; }
  /** One moment of it. `busy` is how much the first picture still keeps him working; `gaze` is where the visitor points. */
  act(t: number, dt: number, busy: number, gaze: T.Vector2, wide: boolean) {
    const spot = wide ? -2.16 : -1.75, near = wide ? 1.3 : 1.8; if (!dt) { this.mood = this.next < 0 ? this.mood : this.next; this.q = 1; this.at = 99; this.say = MOODS[this.mood].after; }
    this.at += dt; if (this.next >= 0 && this.at > THINK) { this.mood = this.next; this.next = -1; this.tip.color.set(MOODS[this.mood].paint); } const m = MOODS[this.mood], a = this.at, thinking = a < THINK, at = FEEL + (this.painting ? m.time + BACK : 0.4); if (this.q < 1) this.q = Math.min(1, this.q + dt / (a < FEEL ? 0.9 : m.time));
    if (dt) this.say = a < 0.2 ? '' : a < FEEL - 0.15 ? MOODS[this.next >= 0 ? this.next : this.mood].feel : a > at && a < at + TELL ? m.after : '';
    // he walks along the canvas as the paint goes on, hopping for the high parts
    const go = this.painting && a > FEEL ? clamp((a - FEEL) / m.time) : 0, work = this.painting && a > FEEL && a < FEEL + m.time ? smooth(0, 0.12, go) * (1 - smooth(0.94, 1, go)) : 0, want = work > 0 ? mix(-1.75, 1.7, smooth(0.05, 1, go)) : spot, step = Math.abs(want - this.x) > 0.04, speed = work ? 7 : 4.2; this.x += clamp(want - this.x, -dt * speed, dt * speed); if (!dt) this.x = spot;
    const away = this.painting && a > FEEL && (work > 0 || Math.abs(this.x - spot) > 0.1), feeling = !thinking && a < 90 && a > 0 && !away ? smooth(THINK, THINK + 0.5, a) : dt ? 0 : 1, turn = away ? (work > 0 ? 2.75 : -1.1) : busy > 0.5 ? 0.95 : 0.3; this.group.rotation.y += (turn - this.group.rotation.y) * (dt ? Math.min(1, dt * 9) : 1); const hop = work * Math.abs(Math.sin(t * (m.look === 'rage' ? 11 : 6.5))) * (m.look === 'grief' ? 0.12 : 0.5);
    this.group.position.set(this.x, hop, mix(near, 0.95, work || (away ? 0.3 : 0)));
    const look: Look = busy > 0.5 || work > 0 ? 'work' : thinking ? 'think' : a < 99 || !dt ? m.look : 'calm'; if (look !== this.look0) { this.look0 = look; this.swap = 0; } this.swap = dt ? Math.min(1, this.swap + dt * 6) : 1;
    const k = feeling, r = m.look === 'rage' ? k : 0, g = m.look === 'grief' ? k : 0, l = m.look === 'lone' ? k : 0, o = m.look === 'over' ? k : 0, hush = 1 - Math.min(1, a / (at + TELL + 6)) * 0.5; this.tick(t, dt, thinking ? 0.4 : away ? 0 : gaze.x * 0.5, thinking ? 0.9 : gaze.y * 0.6, step || work ? 1 : 0);
    this.head.rotation.x += g * 0.24 + l * 0.14 + (thinking && dt ? -0.06 : 0); this.head.rotation.z += (thinking && dt ? 0.12 : 0) + o * Math.sin(t * 3.1) * 0.13 + g * Math.sin(t * 0.9) * 0.04; this.head.rotation.y += l * 0.25 + o * Math.sin(t * 2.3) * 0.22; this.head.position.x = r * Math.sin(t * 43) * 0.014 * hush; this.head.position.y += r * Math.abs(Math.sin(t * 9)) * 0.09 * hush - g * 0.035; this.legs.forEach((v, i) => { v.position.y += r * Math.max(0, Math.sin(t * 9 + i * Math.PI)) * 0.1 * hush; if (l && i) v.position.z += Math.max(0, Math.sin(t * 1.7)) * 0.1 * l; });
    const [left, right] = this.arms, swing = work || busy; right.rotation.set(swing ? -2.35 + Math.sin(t * (m.look === 'rage' ? 17 : 9)) * 0.42 * swing : mix(-0.35, r ? -2.3 + Math.sin(t * 13) * 0.35 : o ? -2.5 : g ? 0.05 : -0.2, k), 0, swing ? Math.sin(t * 5.3) * 0.35 : 0); left.rotation.set(thinking && dt ? -2.2 : r ? -2.3 + Math.sin(t * 13 + 2) * 0.35 * r : 0, 0, thinking && dt ? 0.35 : -o * 2.7);
    const lid = (t + 0.7) % 4.1 < 0.12 && m.look !== 'over' ? 0.08 : 1; face(this.c, this.look0, t, thinking ? 0.5 : gaze.x * 0.4, thinking ? 0.8 : gaze.y * 0.3, Math.min(lid, this.swap)); this.map.needsUpdate = true;
  }
  /** Where his words come from. */
  mouth(out: T.Vector3, wide: boolean) { return out.copy(UP).set(this.x + 0.66, wide ? 0.5 : 1.7, wide ? 1.3 : 1.8); }
  get mess() { return MOODS[this.mood].mess; }
}
