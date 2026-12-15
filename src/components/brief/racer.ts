import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { text } from '@/components/ship/px';
import { Robot, mesh, picture } from './models';

/** A smooth body through a row of cross-sections: [along, half width, bottom, top, how square]. */
const loft = (cuts: [number, number, number, number, number][], x = 0, seg = 40) => {
  const curve = cuts.map((c) => c), P: number[] = [], I: number[] = [], at = (k: number, j: number) => { const n = curve.length, f = k * (n - 1), i = Math.min(n - 2, Math.floor(f)), u = f - i, g = (q: number) => curve[Math.max(0, Math.min(n - 1, q))][j], a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); return 0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u * u * u); }, rows = 48;
  for (let r = 0; r <= rows; r++) { const k = r / rows, z = at(k, 0), w = Math.max(0.01, at(k, 1)), lo = at(k, 2), hi = at(k, 3), e = 2 / at(k, 4); for (let s = 0; s <= seg; s++) { const a = (s / seg) * Math.PI * 2, c = Math.cos(a), n = Math.sin(a); P.push(x + w * Math.sign(c) * Math.pow(Math.abs(c), e), (lo + hi) / 2 + ((hi - lo) / 2) * Math.sign(n) * Math.pow(Math.abs(n), e), z); } }
  for (let r = 0; r < rows; r++) for (let s = 0; s < seg; s++) { const a = r * (seg + 1) + s, b = a + seg + 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  for (const r of [0, rows]) { const m = P.length / 3, b = r * (seg + 1); P.push(x, (P[b * 3 + 1] + P[(b + seg / 2) * 3 + 1]) / 2, P[b * 3 + 2]); for (let s = 0; s < seg; s++) I.push(...(r ? [m, b + s + 1, b + s] : [m, b + s, b + s + 1])); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
};
const all = (...g: T.BufferGeometry[]) => mergeGeometries(g.map((q) => { const n = q.index ? q.toNonIndexed() : q; n.deleteAttribute('uv'); n.clearGroups(); return n; }))!;
const slab = (w: number, h: number, d: number, x: number, y: number, z: number, rx = 0) => new RoundedBoxGeometry(w, h, d, 2, Math.min(w, h, d) * 0.42).rotateX(rx).translate(x, y, z);
const rod = (a: [number, number, number], b: [number, number, number], r = 0.016) => { const p = new T.Vector3(...a), q = new T.Vector3(...b), l = p.distanceTo(q), g = new T.CylinderGeometry(r, r, l, 8); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), q.clone().sub(p).normalize())); return g.translate(...p.lerp(q, 0.5).toArray()); };

/** A Formula 1 car in the rocket's colours, with a Blip at the wheel. It points along +z and is about 5.6 long. */
export class Racer {
  group = new T.Group(); bot = new Robot('helmet'); private wheels: T.Group[] = []; private lamp = new T.MeshBasicMaterial({ color: new T.Color(4, 0.16, 0.08), toneMapped: false }); private tilt = 0;
  constructor() {
    const cream = new T.MeshPhysicalMaterial({ color: '#e7e4dc', roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }), black = new T.MeshPhysicalMaterial({ color: '#0c0d10', roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.1 }), orange = new T.MeshPhysicalMaterial({ color: '#ff8a1f', roughness: 0.34, clearcoat: 0.9, clearcoatRoughness: 0.08 }), rubber = new T.MeshStandardMaterial({ color: '#141518', roughness: 0.82 }), steel = new T.MeshStandardMaterial({ color: '#9a9da4', metalness: 1, roughness: 0.3 }), add = (m: T.Material, ...g: T.BufferGeometry[]) => this.group.add(new T.Mesh(all(...g), m));
    add(cream, loft([[2.86, 0.09, 0.27, 0.4, 2.4], [2.3, 0.16, 0.27, 0.52, 2.6], [1.6, 0.25, 0.23, 0.66, 3], [0.95, 0.35, 0.17, 0.76, 3.4], [0.5, 0.42, 0.13, 0.76, 3.6], [-0.4, 0.43, 0.12, 0.74, 3.4], [-1.3, 0.3, 0.14, 0.62, 2.8], [-2.2, 0.15, 0.24, 0.5, 2.4]]));
    add(cream, loft([[0.62, 0.2, 0.3, 0.56, 3], [0.4, 0.3, 0.2, 0.62, 3.4], [-0.3, 0.3, 0.16, 0.6, 3.4], [-1.1, 0.2, 0.14, 0.46, 3], [-1.8, 0.07, 0.16, 0.3, 2.6]], 0.6), loft([[0.62, 0.2, 0.3, 0.56, 3], [0.4, 0.3, 0.2, 0.62, 3.4], [-0.3, 0.3, 0.16, 0.6, 3.4], [-1.1, 0.2, 0.14, 0.46, 3], [-1.8, 0.07, 0.16, 0.3, 2.6]], -0.6));
    add(black, slab(0.34, 0.2, 0.06, 0.62, 0.44, 0.6), slab(0.34, 0.2, 0.06, -0.62, 0.44, 0.6)); // air intakes
    add(orange, loft([[-0.42, 0.17, 0.6, 1.2, 2.6], [-0.7, 0.2, 0.5, 1.18, 2.6], [-1.3, 0.12, 0.45, 0.98, 2.4], [-2, 0.035, 0.4, 0.72, 2.2]]), slab(0.5, 0.012, 1.25, 0, 0.62, 1.62, 0.17)); add(black, slab(0.2, 0.2, 0.03, 0, 1.0, -0.41));
    add(black, slab(1.5, 0.045, 3.3, 0, 0.1, -0.5), slab(0.42, 0.05, 0.9, 0, 0.14, 1.5), slab(0.72, 0.05, 0.95, 0, 0.765, 0.08), loft([[0.55, 0.3, 0.66, 0.8, 3], [0.1, 0.33, 0.66, 0.83, 3], [-0.4, 0.28, 0.66, 0.9, 3]]));
    add(black, slab(1.94, 0.03, 0.3, 0, 0.13, 2.82, 0.06), slab(1.9, 0.028, 0.2, 0, 0.19, 2.6, 0.24), slab(0.05, 0.16, 0.3, 0.12, 0.23, 2.78), slab(0.05, 0.16, 0.3, -0.12, 0.23, 2.78), slab(0.98, 0.04, 0.34, 0, 0.96, -2.42, -0.2), slab(0.1, 0.5, 0.16, 0, 0.6, -2.25)); add(orange, slab(1.86, 0.026, 0.17, 0, 0.26, 2.46, 0.4), slab(0.98, 0.034, 0.2, 0, 1.08, -2.62, -0.62), ...[-1, 1].flatMap((s) => [slab(0.03, 0.24, 0.46, s * 0.96, 0.21, 2.66), slab(0.034, 0.52, 0.62, s * 0.5, 0.87, -2.5)]));
    const halo = new T.CatmullRomCurve3([[0.36, 0.8, -0.35], [0.37, 1.0, -0.1], [0.3, 1.06, 0.32], [0, 1.08, 0.56], [-0.3, 1.06, 0.32], [-0.37, 1.0, -0.1], [-0.36, 0.8, -0.35]].map((v) => new T.Vector3(...v))); add(black, new T.TubeGeometry(halo, 60, 0.034, 12), rod([0, 1.06, 0.55], [0, 0.72, 0.78], 0.03));
    add(steel, ...[-1, 1].flatMap((s) => [rod([s * 0.2, 0.5, 1.9], [s * 0.72, 0.46, 1.78]), rod([s * 0.2, 0.5, 1.5], [s * 0.72, 0.46, 1.7]), rod([s * 0.2, 0.28, 1.95], [s * 0.72, 0.26, 1.78]), rod([s * 0.2, 0.28, 1.5], [s * 0.72, 0.26, 1.7]), rod([s * 0.18, 0.46, -1.3], [s * 0.7, 0.48, -1.55]), rod([s * 0.15, 0.46, -1.9], [s * 0.7, 0.48, -1.6]), rod([s * 0.15, 0.24, -1.6], [s * 0.7, 0.26, -1.55])]));
    const tag = picture(88, 64, (c) => { c.scale(8, 8); text(c, '01', 2, 1, '#15171c'); }, true), plate = new T.MeshStandardMaterial({ map: tag, transparent: true, alphaTest: 0.5, roughness: 0.5 }); const no = mesh(new T.PlaneGeometry(0.36, 0.26), plate, 0, 0.604, 2.02); no.rotation.set(-1.39, 0, 0); this.group.add(no); for (const s of [-1, 1]) { const q = mesh(new T.PlaneGeometry(0.3, 0.218), plate, s * 0.914, 0.39, 0.02); q.rotation.y = (s * Math.PI) / 2; this.group.add(q); }
    // tyres, with the soft compound's coloured ring
    const tyre = (r: number, w: number) => { const g = new T.Group(), prof = [[r * 0.6, -w / 2], [r * 0.92, -w / 2], [r, -w * 0.34], [r, w * 0.34], [r * 0.92, w / 2], [r * 0.6, w / 2]].map(([a, b]) => new T.Vector2(a, b)); g.add(new T.Mesh(new T.LatheGeometry(prof, 48).rotateZ(Math.PI / 2), rubber)); const rim: T.BufferGeometry[] = [new T.CylinderGeometry(r * 0.6, r * 0.6, w * 0.86, 40).rotateZ(Math.PI / 2)]; g.add(new T.Mesh(all(...rim), black)); for (const s of [-1, 1]) { g.add(new T.Mesh(new T.TorusGeometry(r * 0.76, 0.014, 8, 56).rotateY(Math.PI / 2).translate(s * (w / 2 + 0.002), 0, 0), orange)); g.add(new T.Mesh(all(...Array.from({ length: 10 }, (_, i) => slab(0.02, r * 1.08, 0.028, s * w * 0.44, 0, 0).rotateX((i / 10) * Math.PI))), steel)); } return g; };
    for (const [x, y, z, r, w] of [[0.82, 0.36, 1.74, 0.36, 0.32], [-0.82, 0.36, 1.74, 0.36, 0.32], [0.8, 0.38, -1.58, 0.38, 0.42], [-0.8, 0.38, -1.58, 0.38, 0.42]]) { const hub = new T.Group(), w0 = tyre(r, w); hub.add(w0); hub.position.set(x, y, z); this.wheels.push(hub); this.group.add(hub); }
    this.group.add(mesh(slab(0.16, 0.13, 0.04, 0, 0.42, -2.36), this.lamp)); for (const s of [-1, 1]) this.group.add(mesh(slab(0.03, 0.16, 0.02, s * 0.5, 0.9, -2.82), this.lamp));
    this.bot.seat(); this.bot.group.scale.setScalar(0.64); this.bot.group.position.set(0, 0.5, -0.02); this.group.add(this.bot.group);
  }
  /** `steer` from -1 to 1, `go` how fast the wheels turn. */
  tick(t: number, dt: number, steer: number, go: number, gaze: T.Vector2) {
    this.tilt += (steer - this.tilt) * Math.min(1, dt * 5); this.wheels.forEach((w, i) => { w.rotation.y = i < 2 ? this.tilt * 0.3 : 0; w.children[0].rotation.x = (t * go) % (Math.PI * 2); }); this.group.position.y = Math.sin(t * 31) * 0.006; this.group.rotation.z = this.tilt * 0.02; this.bot.tick(t, dt, this.tilt * 0.9 + gaze.x * 0.35, gaze.y * 0.3); this.bot.drive(t, this.tilt); this.lamp.color.setRGB(4 + Math.sin(t * 22), 0.16, 0.08);
  }
}
