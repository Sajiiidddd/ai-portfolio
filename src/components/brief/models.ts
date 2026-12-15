import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { drawSajid, text, tw } from '@/components/ship/px';

/** The one colour in the film: lamplight. Deeper than it looks, because the film response lifts it. */
export const AMBER = new T.Color().setRGB(1, 0.135, 0.012, T.LinearSRGBColorSpace);
export type Ctx = CanvasRenderingContext2D;
export const picture = (w: number, h: number, draw: (c: Ctx) => void, crisp = false) => {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d')!); const t = new T.CanvasTexture(cv);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (crisp) { t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.minFilter = T.LinearFilter; } return t;
};
export const mesh = (g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
/** A line of lettering standing in the set, `h` tall. */
export const label = (txt: string, h: number, col = '#f3f1ec', weight = 400, face = 'Figtree') => { const font = `${weight} 88px "${face}", Figtree, sans-serif`, probe = document.createElement('canvas').getContext('2d')!; probe.font = font; const w = Math.ceil(probe.measureText(txt).width) + 16; return new T.Mesh(new T.PlaneGeometry((h * w) / 120, h), new T.MeshBasicMaterial({ map: picture(w, 120, (c) => { c.font = font; c.fillStyle = col; c.textBaseline = 'middle'; c.fillText(txt, 8, 64); }), transparent: true, depthWrite: false, toneMapped: false })); };
export const fade = (m: T.Mesh, k: number, glow = 1) => { const q = m.material as T.MeshBasicMaterial; q.opacity = Math.min(1, k); q.color.setScalar(glow); m.visible = k > 0.01; };
const lamp = (k: number, map?: T.Texture) => new T.MeshBasicMaterial({ color: map ? new T.Color(k, k, k) : AMBER.clone().multiplyScalar(k), map: map ?? null, toneMapped: false });
const black = () => new T.MeshPhysicalMaterial({ color: '#0a0b0e', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });

/* ---------- the same rocket as the ship's, built for the studio ---------- */
const OUTLINE: [number, number][] = [[0.86, 1.1], [1.02, 1.5], [1.15, 2.2], [1.19, 3], [1.13, 3.8], [0.96, 4.6], [0.74, 5.2], [0.47, 5.75], [0.2, 6.2], [0.02, 6.44]];
const curve = new T.SplineCurve(OUTLINE.map(([r, y]) => new T.Vector2(r, y)));
const line = curve.getPoints(160), NOSE = 4.92;
const radius = (y: number) => { let i = line.findIndex((p) => p.y >= y); if (i < 1) i = 1; const a = line[i - 1], b = line[i], k = (y - a.y) / (b.y - a.y); return { r: a.x + (b.x - a.x) * k, slope: (b.x - a.x) / (b.y - a.y) }; };
const marks = (c: Ctx, bump: boolean, name: string) => {
  const W = 2048, H = 1024; c.fillStyle = bump ? '#808080' : '#e7e4dc'; c.fillRect(0, 0, W, H); c.fillStyle = bump ? '#2a2a2a' : 'rgba(40,42,48,.5)';
  for (const y of [120, 330, 610, 840]) c.fillRect(0, y, W, 4); for (let i = 0; i < 12; i++) c.fillRect((i * W) / 12 + (i % 2 ? 24 : 0), i % 2 ? 120 : 330, 3, i % 2 ? 490 : 510);
  c.fillStyle = bump ? '#c8c8c8' : 'rgba(40,42,48,.4)'; for (const y of [108, 344, 598, 852]) for (let x = 10; x < W; x += 34) { c.beginPath(); c.arc(x, y, 3.2, 0, 7); c.fill(); }
  if (bump) return; c.fillStyle = '#101216'; c.fillRect(0, 40, W, 34); c.fillRect(0, 930, W, 52);
  if (name) { c.save(); c.translate(1124 - (tw(name) * 15) / 2, 742); c.scale(15, 15); text(c, name, 0, 0, '#15171c'); c.restore(); }
};
/** Where the rocket comes apart, from the engines up, and what is painted on each section: [text, angle round the hull, height, letter size]. */
const CUTS = [1.1, 2.32, 3.12, 3.64, NOSE, 9], LIVERY: [string, number, number, number][] = [['ADYPU', 0.5, 1.62, 0.046], ['GDG', 0.92, 2.72, 0.064], ['TATA', 0.96, 3.38, 0.056], ['ZENIUS', 1.0, 4.16, 0.044], ['APPZEN', 0.5, 5.2, 0.034]];
export interface Rocket { group: T.Group; glass: T.Mesh; bells: T.Vector3[]; pieces: T.Group[]; panes: T.Mesh[]; radius: (y: number) => number; cuts: number[] }
/** `split` builds her in five sections that dock together, each with its name on it. */
export const rocket = (split = false): Rocket => {
  const group = new T.Group(), dark = black(), cut = line.findIndex((p) => p.y > NOSE), pieces = split ? LIVERY.map(() => new T.Group()) : [], panes: T.Mesh[] = []; if (split) group.add(...pieces); const home = (y: number) => (split ? pieces[CUTS.findIndex((c) => c > y) - 1] : group);
  const paint = new T.MeshPhysicalMaterial({ map: picture(2048, 1024, (c) => marks(c, false, split ? '' : 'PNQ-01')), bumpMap: picture(2048, 1024, (c) => marks(c, true, '')), bumpScale: 1.6, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.18 });
  const steel = new T.MeshStandardMaterial({ color: '#8d9097', metalness: 1, roughness: 0.4, side: T.DoubleSide }), skin = (i0: number, i1: number, m: T.Material, seg: number) => { const g = new T.LatheGeometry(line.slice(i0, i1 + 1), seg), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, (i0 + uv.getY(i) * (i1 - i0)) / cut); const o = new T.Mesh(g, m); o.rotation.y = Math.PI; return o; };
  if (!split) group.add(skin(0, cut, paint, 128)); else { const at = CUTS.slice(0, 5).map((y, i) => (i === 4 ? cut : Math.max(0, line.findIndex((p) => p.y >= y))));
    for (let i = 0; i < 4; i++) { pieces[i].add(skin(at[i], at[i + 1], paint, 128)); const y = line[at[i + 1]].y, r = line[at[i + 1]].x; for (const [p, k] of [[pieces[i], -1], [pieces[i + 1], 1]] as const) { p.add(mesh(new T.CircleGeometry(r - 0.015, 72).rotateX(Math.PI / 2 * k), dark, 0, y + k * 0.03, 0), mesh(new T.TorusGeometry(r - 0.07, 0.035, 12, 96).rotateX(Math.PI / 2), steel, 0, y + k * 0.03, 0), mesh(new T.TorusGeometry(r * 0.5, 0.05, 12, 72).rotateX(Math.PI / 2), steel, 0, y + k * 0.05, 0)); }
      const pin = new T.CylinderGeometry(0.022, 0.03, 0.16, 12); for (let j = 0; j < 12; j++) { const a = (j / 12) * 6.283; pieces[i].add(mesh(pin, steel, Math.cos(a) * (r - 0.16), y + 0.03, Math.sin(a) * (r - 0.16))); } }
    LIVERY.forEach(([name, a, y, k], i) => { const h = k * 7, w = (tw(name) + 2) * k, rr = radius(y).r, pts = Array.from({ length: 9 }, (_, j) => { const yy = y - h / 2 + (j / 8) * h; return new T.Vector2(radius(yy).r + 0.006, yy); }), ink = i === 4 ? '#f1eee6' : '#15171c'; pieces[i].add(new T.Mesh(new T.LatheGeometry(pts, 24, a - w / rr / 2, w / rr), new T.MeshStandardMaterial({ map: picture((tw(name) + 2) * 12, 84, (c) => { c.scale(12, 12); text(c, name, 1, 1, ink); }, true), transparent: true, alphaTest: 0.5, roughness: 0.5 }))); }); }
  const nose = new T.Mesh(new T.LatheGeometry(line.slice(cut), 96), dark); nose.rotation.y = Math.PI; home(NOSE).add(nose, mesh(new T.TorusGeometry(radius(NOSE).r, 0.022, 12, 96).rotateX(Math.PI / 2), dark, 0, NOSE, 0)); home(1.1).add(mesh(new T.CircleGeometry(0.86, 64).rotateX(Math.PI / 2), dark, 0, 1.1, 0));
  const put = (o: T.Object3D, a: number, y: number, out = 0) => { const { r, slope } = radius(y); o.position.set(Math.sin(a) * (r + out), y, Math.cos(a) * (r + out)); o.rotation.order = 'YXZ'; o.rotation.set(Math.atan(slope), a, 0); home(y).add(o); return o; };
  // the big window, with Sajid in it exactly as he looks aboard the ship
  const me = picture(26, 26, (c) => { c.fillStyle = '#ffb65c'; c.fillRect(0, 0, 26, 26); c.fillStyle = '#ffc878'; c.fillRect(0, 0, 26, 9); drawSajid(c, 13, 32, 0, false); }, true);
  const glass = new T.Mesh(new T.CircleGeometry(0.33, 64), lamp(1.5, me)); put(glass, 0, 4.12, 0.03); put(new T.Mesh(new T.TorusGeometry(0.37, 0.06, 20, 72), steel), 0, 4.12, 0.03); put(new T.Mesh(new T.TorusGeometry(0.45, 0.018, 12, 72), dark), 0, 4.12, 0.02);
  const pane = new RoundedBoxGeometry(0.16, 0.21, 0.05, 3, 0.02), frame = new RoundedBoxGeometry(0.24, 0.29, 0.05, 3, 0.03), lit = lamp(2.1); for (let i = 0; i < 4; i++) for (const a of [-0.3, 0.3]) { const y = 2.12 + i * 0.4, m = new T.Mesh(pane, split ? lit.clone() : lit); put(new T.Mesh(frame, dark), a, y); put(m, a, y, 0.014); panes.push(m); }
  const s = new T.Shape(); s.moveTo(0.86, 2.35); s.bezierCurveTo(1.45, 2.1, 1.9, 1.3, 2.02, 0.02); s.lineTo(1.72, 0.02); s.bezierCurveTo(1.6, 0.7, 1.3, 1.05, 0.8, 1.2); const fin = new T.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: true, bevelSize: 0.045, bevelThickness: 0.06, bevelSegments: 6, curveSegments: 40 }); fin.translate(0, 0, -0.03);
  const wing = new T.MeshPhysicalMaterial({ color: '#24262d', roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.35 }); for (const a of [Math.PI / 3, -Math.PI / 3]) { const f = new T.Mesh(fin, wing); f.rotation.y = a - Math.PI / 2; home(1.1).add(f); }
  const bell = new T.LatheGeometry([[0.12, 0.4], [0.15, 0.28], [0.22, 0.1], [0.3, -0.1], [0.35, -0.3], [0.36, -0.36], [0.34, -0.36]].map(([x, y]) => new T.Vector2(x, y)), 64), bells = [0, 2.094, 4.189].map((a) => new T.Vector3(Math.sin(a) * 0.43, 0.86, Math.cos(a) * 0.43)); bells.forEach((b) => home(1.1).add(mesh(bell, steel, b.x, b.y, b.z)));
  return { group, glass, bells, pieces, panes, radius: (y) => radius(y).r, cuts: CUTS };
};

/* ---------- a Blip, photographed as if it were a product ---------- */
export class Robot {
  group = new T.Group(); arms: T.Mesh[] = []; jump = 0; protected eyes: T.Mesh[] = []; protected head = new T.Group(); private look = new T.Vector2(); protected legs: T.Mesh[] = [];
  constructor(hat: 'cap' | 'beret' | 'helmet' | 'none' = 'cap') {
    const shell = new T.MeshPhysicalMaterial({ color: '#dcd8cd', roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.12 }), dark = black(), glow = new T.MeshBasicMaterial({ color: new T.Color(3.2, 3.4, 3.5), toneMapped: false });
    this.head.add(mesh(new RoundedBoxGeometry(0.9, 0.86, 0.66, 8, 0.11), shell, 0, 0.66, 0), mesh(new RoundedBoxGeometry(0.7, 0.44, 0.08, 6, 0.06), dark, 0, 0.6, 0.315));
    for (let i = 0; i < 3; i++) this.head.add(mesh(new RoundedBoxGeometry(0.34, 0.018, 0.02, 2, 0.008), dark, -0.14, 0.955 - i * 0.04, 0.328));
    for (const x of [-0.13, 0.13]) { const e = mesh(new RoundedBoxGeometry(0.07, 0.15, 0.02, 4, 0.02), glow, x, 0.61, 0.362); this.eyes.push(e); this.head.add(e); }
    for (const x of [-0.5, 0.5]) { const g = new RoundedBoxGeometry(0.13, 0.34, 0.2, 5, 0.05); g.translate(0, -0.13, 0); const a = mesh(g, shell, x, 0.68, 0.02); this.arms.push(a); this.head.add(a); }
    if (hat === 'beret') { const wool = new T.MeshStandardMaterial({ color: '#b3261e', roughness: 0.9 }); this.head.add(mesh(new T.SphereGeometry(0.46, 40, 20).scale(1, 0.3, 0.86).rotateZ(0.14), wool, 0.06, 1.12, 0), mesh(new T.CylinderGeometry(0.02, 0.025, 0.1, 10), wool, 0.02, 1.28, 0)); }
    if (hat === 'helmet') { const gloss = new T.MeshPhysicalMaterial({ color: '#ff8a1f', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 }), band = new T.MeshPhysicalMaterial({ color: '#f1eee6', roughness: 0.3, clearcoat: 1 }); this.head.add(mesh(new RoundedBoxGeometry(1.06, 0.42, 0.84, 8, 0.17), gloss, 0, 1.04, -0.03), mesh(new RoundedBoxGeometry(1.06, 0.92, 0.5, 8, 0.17), gloss, 0, 0.76, -0.2), mesh(new RoundedBoxGeometry(0.2, 0.44, 0.86, 6, 0.1), band, 0, 1.045, -0.03), mesh(new RoundedBoxGeometry(0.86, 0.07, 0.06, 4, 0.02), dark, 0, 0.87, 0.375)); this.arms.forEach((a) => { a.position.x *= 1.06; }); }
    if (hat === 'cap') { const felt = new T.MeshStandardMaterial({ color: '#ff9426', roughness: 0.7 }); this.head.add(mesh(new RoundedBoxGeometry(0.84, 0.16, 0.6, 6, 0.07), felt, 0, 1.14, 0), mesh(new RoundedBoxGeometry(0.6, 0.045, 0.3, 4, 0.02), felt, 0, 1.09, 0.42)); }
    for (const x of [-0.2, 0.2]) { const l = mesh(new RoundedBoxGeometry(0.19, 0.24, 0.22, 5, 0.05), shell, x, 0.12, 0); this.legs.push(l); this.group.add(l); }
    this.group.add(this.head); this.group.traverse((o) => { o.castShadow = true; });
  }
  /** Sat down, hands on a wheel. */
  seat() { this.legs.forEach((l) => { l.visible = false; }); }
  drive(t: number, steer: number) { this.arms.forEach((a, i) => { const s = i ? 1 : -1; a.position.set(s * 0.34, 0.4 + s * steer * 0.07, 0.42); a.rotation.set(-1.75, 0, s * -0.35); }); this.head.position.y += Math.sin(t * 33) * 0.008; this.head.rotation.z = steer * 0.16; }
  /** Looks towards x, y (both -1 to 1), blinks, and walks when told to. */
  tick(t: number, dt: number, x: number, y: number, walk = 0) {
    this.look.x += (x - this.look.x) * Math.min(1, dt * 6); this.look.y += (y - this.look.y) * Math.min(1, dt * 6); this.jump = Math.max(0, this.jump - dt * 1.7);
    const blink = (t + 0.7) % 4.1 < 0.12 ? 0.08 : 1, air = Math.abs(Math.sin(this.jump * Math.PI * 2)) * 0.5 * Math.min(1, this.jump * 2);
    this.eyes.forEach((e, i) => { e.position.x = (i ? 0.13 : -0.13) + this.look.x * 0.09; e.position.y = 0.61 + this.look.y * 0.05; e.scale.y = blink; });
    this.head.rotation.set(-this.look.y * 0.12, this.look.x * 0.5, walk ? Math.sin(t * 9) * 0.04 : 0); this.head.position.y = air + (walk ? Math.abs(Math.sin(t * 9)) * 0.03 : Math.sin(t * 1.8) * 0.008); this.legs.forEach((l, i) => { l.position.z = walk ? Math.sin(t * 9 + i * Math.PI) * 0.12 : 0; l.position.y = 0.12 + air; });
  }
}
