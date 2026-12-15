import * as T from 'three';
import type { Mew } from '@/lib/mew';
import { type Field, type Paint, carve, egg, path, rod, sculptSoon, smin } from './sdf';

/* ===== Kaju, a Persian cat, drawn from the real one: cream with a peach cast, a white muzzle, faint stripes on the forehead and back, big copper eyes, a small pink nose, small round ears set wide, and a pale plume of a tail. She sits, loafs or flops, facing +z, on the ground at the origin. ===== */

type V3 = [number, number, number];
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Faint stripes across the back: `u` runs along the spine, `v` across it. */
const stripes = (u: number, v: number) => ss(0.5, 1, Math.sin(u * 95 + Math.sin(v * 40)));

const headField: Field = (x, y, z) => {
  const ax = Math.abs(x);
  let d = egg(x, y, z, 0, 0, 0, 0.085, 0.075, 0.072); // a round head, wider than it is tall
  d = smin(d, egg(ax, y, z, 0.045, -0.025, 0.035, 0.05, 0.042, 0.045), 0.03); // full cheeks
  d = smin(d, egg(x, y, z, 0, -0.022, 0.06, 0.034, 0.024, 0.02), 0.02); // the short muzzle
  d = carve(d, egg(x, y, z, 0, -0.005, 0.11, 0.07, 0.05, 0.028), 0.03); // pushed-in face
  d = smin(d, rod(ax, y, z, 0.05, 0.045, 0.005, 0.068, 0.078, -0.008, 0.024, 0.004), 0.02); // small ears, set low and wide
  return d;
};
/** How long the fur grows at each point, 0 to 1: short on the face and round the eyes, long on the cheeks and the ruff. */
const headLen: Paint = (x, y, z) => { const face = Math.max(0, Math.min(1, (z - 0.035) / 0.035)) * Math.max(0, 1 - Math.hypot(x / 0.075, (y + 0.005) / 0.06)); const ear = y > 0.04 ? 0.45 : 1, eye = Math.min(Math.hypot(x - 0.032, y - 0.006, z - 0.06), Math.hypot(x + 0.032, y - 0.006, z - 0.06)), open = Math.min(1, Math.max(0, (eye - 0.02) / 0.028)); return [Math.max(0.04, Math.max(0.12, (1 - face * 0.92) * ear) * (0.08 + 0.92 * open)), 0, 0]; };
const tailLen: Paint = () => [1.35, 0, 0];

/** One way of lying about: the body, and how its fur grows (`paint` gives length, then how white, then how striped); where the head goes and which way it faces; the tail; and the reach of a hand. */
type Pose = { body: Field; paint: Paint; lo: V3; hi: V3; head: V3; face: T.Quaternion; tail: V3; tailField: Field; tlo: V3; thi: V3; hit: V3; reach: number };

/** Sat up, paws together, the tail along one side. */
const SIT: Pose = {
  body: (x, y, z) => {
    const ax = Math.abs(x);
    let d = egg(x, y, z, 0, 0.12, -0.03, 0.12, 0.12, 0.15); // haunches and back, sat down
    d = smin(d, egg(x, y, z, 0, 0.2, 0.05, 0.1, 0.11, 0.085), 0.08); // chest
    d = smin(d, egg(x, y, z, 0, 0.25, 0.07, 0.1, 0.06, 0.075), 0.05); // the ruff round the neck
    d = smin(d, egg(ax, y, z, 0.045, 0.03, 0.11, 0.032, 0.03, 0.045), 0.03); // front paws
    return Math.max(d, -y);
  },
  paint: (x, y, z) => { const paw = y < 0.06 && z > 0.06; return [paw ? 0.5 : 1, ss(0.05, 0.11, z) * ss(0.11, 0.17, y) * (1 - ss(0.25, 0.3, y)) * 0.65 + (paw ? 0.5 : 0), stripes(y, x) * ss(0, -0.06, z) * ss(0.1, 0.18, y) * 0.7]; },
  lo: [-0.16, -0.01, -0.2], hi: [0.16, 0.36, 0.2], head: [0, 0.32, 0.075], face: new T.Quaternion(),
  tail: [0.02, 0.03, -0.15], tailField: (x, y, z) => path(x, y, z, [[0, 0, 0], [0.06, 0.0, 0.02], [0.12, 0.01, 0.07], [0.15, 0.015, 0.13], [0.14, 0.02, 0.19]], 0.046, 0.036), tlo: [-0.06, -0.06, -0.06], thi: [0.21, 0.08, 0.25],
  hit: [0, 0.18, 0], reach: 0.22,
};
/** A loaf: paws tucked away under the chest, head up, the tail wrapped round to the front. */
const LOAF: Pose = {
  body: (x, y, z) => {
    const ax = Math.abs(x);
    let d = egg(x, y, z, 0, 0.095, -0.02, 0.13, 0.1, 0.17); // the loaf itself
    d = smin(d, egg(x, y, z, 0, 0.12, 0.09, 0.105, 0.085, 0.085), 0.06); // chest and ruff, up under the chin
    d = smin(d, egg(ax, y, z, 0.042, 0.022, 0.15, 0.03, 0.022, 0.032), 0.03); // the tips of the front paws, just showing
    return Math.max(d, -y);
  },
  paint: (x, y, z) => { const paw = y < 0.05 && z > 0.12; return [paw ? 0.5 : 1, ss(0.07, 0.15, z) * ss(0.05, 0.1, y) * 0.65 + (paw ? 0.6 : 0), stripes(z, x) * ss(0.12, 0.19, y) * (1 - ss(0.02, 0.1, z)) * 0.7]; },
  lo: [-0.16, -0.01, -0.21], hi: [0.16, 0.23, 0.2], head: [0, 0.235, 0.115], face: new T.Quaternion().setFromEuler(new T.Euler(0.08, 0, 0)),
  tail: [0.06, 0.045, -0.15], tailField: (x, y, z) => path(x, y, z, [[0, 0, 0], [0.06, 0, 0.02], [0.105, 0, 0.09], [0.11, 0, 0.17], [0.075, 0, 0.25]], 0.046, 0.036), tlo: [-0.06, -0.06, -0.06], thi: [0.19, 0.06, 0.31],
  hit: [0, 0.14, 0.02], reach: 0.22,
};
/** Flopped on her left side: the spine along x, head towards +x, back to -z and belly to +z, legs out in front, the tail curled round her feet. */
const FRONT: V3[] = [[0.15, 0.1, 0.2], [0.32, 0.032, 0.13]], HIND: V3[] = [[-0.12, 0.11, 0.195], [-0.18, 0.032, 0.17]];
/** The flopped head rests on its cheek, tipped half over, the face turned to the belly side. */
const cheek = (() => { const f = new T.Vector3(0.35, 0.08, 0.93).normalize(), up = new T.Vector3(0.72, 0.69, 0), u = up.sub(f.clone().multiplyScalar(up.dot(f))).normalize(); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(u.clone().cross(f), u, f)); })();
const FLOP: Pose = {
  body: (x, y, z) => {
    let d = egg(x, y, z, 0, 0.088, 0, 0.155, 0.088, 0.115); // the body, on its side
    d = smin(d, egg(x, y, z, -0.1, 0.092, 0.005, 0.095, 0.092, 0.11), 0.06); // haunch
    d = smin(d, egg(x, y, z, 0.09, 0.088, 0.015, 0.09, 0.085, 0.1), 0.06); // shoulder and chest
    d = smin(d, egg(x, y, z, 0.16, 0.088, 0.03, 0.06, 0.075, 0.08), 0.04); // the ruff
    for (const [i, [px, py, pz]] of FRONT.entries()) { d = smin(d, rod(x, y, z, 0.12, py, 0.06, px - 0.01, py, pz - 0.01, 0.032, 0.025), 0.03); d = smin(d, egg(x, y, z, px, py, pz, 0.03, 0.026, 0.03), 0.02 + i * 0.005); }
    for (const [px, py, pz] of HIND) { d = smin(d, rod(x, y, z, -0.1, py, 0.06, px, py, pz - 0.02, 0.04, 0.026), 0.035); d = smin(d, egg(x, y, z, px, py, pz, 0.028, 0.026, 0.04), 0.02); }
    return Math.max(d, -y);
  },
  paint: (x, y, z) => { const paw = Math.min(...[...FRONT, ...HIND].map(([a, b, c]) => Math.hypot(x - a, y - b, z - c))) < 0.05; return [paw ? 0.5 : 1, ss(0.07, 0.15, x) * ss(0.0, 0.07, z) * 0.65 + ss(0.05, 0.11, z) * 0.3 + (paw ? 0.6 : 0), Math.min(0.4, ss(0.3, 1, stripes(x, y)) * (ss(-0.01, -0.07, z) * 0.4 + ss(0.12, 0.17, y) * 0.2) * (1 - ss(0.1, 0.17, x)))]; },
  lo: [-0.29, -0.01, -0.14], hi: [0.29, 0.21, 0.25], head: [0.25, 0.1, 0.05], face: cheek,
  tail: [-0.23, 0.05, 0], tailField: (x, y, z) => path(x, y, z, [[0, 0, 0], [-0.06, -0.004, 0.04], [-0.09, -0.004, 0.11], [-0.07, -0.004, 0.18], [-0.01, -0.004, 0.22]], 0.046, 0.036), tlo: [-0.16, -0.06, -0.06], thi: [0.06, 0.06, 0.29],
  hit: [0.02, 0.1, 0.04], reach: 0.25,
};
const POSES = { sit: SIT, loaf: LOAF, flop: FLOP };
export type Lying = keyof typeof POSES;

/** Long fur as shells: the surface repeated outwards, each layer keeping only the hairs that reach it. Long guard hairs over a fine, dense undercoat, so it reads as soft rather than bristly; darker at the roots, cream at the tips, with a little sheen where it turns away. White on the muzzle and the chest, paler on the tail, pink inside the ears, with faint stripes. `part` says which piece a hair grows on: 0 body, 1 head, 2 tail; the body says for itself where it is white and striped (`tint`). */
const fur = (layers: number, reach: number, small: boolean) => {
  const out: T.MeshStandardMaterial[] = [];
  for (let i = 0; i < layers; i++) {
    const h = i / (layers - 1), m = new T.MeshStandardMaterial({ roughness: 0.97, color: new T.Color('#ffffff'), alphaTest: 0.5, transparent: false });
    m.onBeforeCompile = (s) => {
      s.uniforms.h = { value: h }; s.uniforms.reach = { value: reach }; s.uniforms.dense = { value: small ? 520 : 900 };
      // gravity pulls the hair down in the room, whichever way up the piece it grows on is lying
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float h,reach; attribute float furlen, part; attribute vec2 tint; varying vec3 vP, vN; varying float vH, vPart; varying vec2 vTint;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN = normal; vH = h; vPart = part; vTint = tint; float L = reach * furlen; vec3 down = normalize(transpose(mat3(modelMatrix)) * vec3(0.0, -1.0, 0.0)); transformed += normal * h * L; transformed += down * h * h * L * 0.6; transformed.z -= h * h * L * 0.25; transformed += normal * sin(dot(position, vec3(61.0, 47.0, 53.0))) * h * L * 0.16;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float h,dense; varying vec3 vP, vN; varying float vH, vPart; varying vec2 vTint;
float hs(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 hair(vec3 p, vec3 n){ vec3 c = floor(p), f = fract(p) - 0.5 - (vec3(hs(c + 3.1), hs(c + 5.7), hs(c + 9.3)) - 0.5) * 0.7; f -= dot(f, n) * n; return vec3(length(f), hs(c), 0.55 + 0.45 * hs(c + 7.1)); }`)
        .replace('#include <color_fragment>', `#include <color_fragment>
vec3 n = normalize(vN), g = hair(vP * dense, n), u = hair(vP * dense * 1.9 + 0.37, n); float r = g.y;
float guard = pow(max(0.0, 1.0 - vH / g.z), 0.8) * 0.5 * (0.7 + 0.3 * r), under = pow(max(0.0, 1.0 - vH / (u.z * 0.6)), 0.7) * 0.62;
if (vH > 0.0 && g.x > guard && u.x > under) discard;
float head = step(0.5, vPart) * step(vPart, 1.5), tail = step(1.5, vPart), body = 1.0 - head - tail;
float white = head * smoothstep(0.056, 0.028, length((vP - vec3(0.0, -0.036, 0.066)) * vec3(1.0, 1.1, 1.0))) + body * vTint.x;
float stripe = head * smoothstep(0.55, 1.0, sin(vP.x * 210.0)) * smoothstep(0.0, 0.035, vP.y) * smoothstep(0.02, 0.06, vP.z) * (1.0 - smoothstep(0.025, 0.045, abs(vP.x))) + body * vTint.y;
float ear = head * smoothstep(0.048, 0.062, vP.y) * smoothstep(0.1, 0.6, n.z);
vec3 coat = vec3(0.83, 0.57, 0.36); coat = mix(coat, vec3(0.58, 0.29, 0.13), stripe * 0.6); coat = mix(coat, vec3(0.92, 0.85, 0.77), clamp(white + tail * 0.5, 0.0, 1.0)); coat = mix(coat, vec3(0.86, 0.5, 0.45), ear * 0.75);
vec3 root = coat * vec3(0.62, 0.5, 0.42), mid = coat * vec3(0.9, 0.82, 0.74);
diffuseColor.rgb = mix(mix(root, mid, smoothstep(0.0, 0.35, vH)), coat, smoothstep(0.3, 1.0, vH)) * (0.8 + 0.2 * vH) * (0.94 + 0.12 * r);`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0) * 0.05 * vH;');
    };
    m.customProgramCacheKey = () => `fur${small}`; out.push(m);
  }
  return out;
};
const shells = (g: T.BufferGeometry, mats: T.Material[], part: number) => { const o = new T.Group(), c = g.getAttribute('color'), n = g.getAttribute('position').count, len = new Float32Array(n), tint = new Float32Array(n * 2); for (let i = 0; i < n; i++) { len[i] = c ? c.getX(i) : 1; tint[i * 2] = c && part === 0 ? c.getY(i) : 0; tint[i * 2 + 1] = c && part === 0 ? c.getZ(i) : 0; } g.setAttribute('furlen', new T.BufferAttribute(len, 1)); g.setAttribute('tint', new T.BufferAttribute(tint, 2)); g.setAttribute('part', new T.BufferAttribute(new Float32Array(n).fill(part), 1)); g.deleteAttribute('color'); mats.forEach((m, i) => { const k = new T.Mesh(g, m); k.renderOrder = i; k.castShadow = i === 0; o.add(k); }); return o; };

export class Persian {
  root = new T.Group(); hit: T.Mesh; ready: Promise<void>; said = ''; /** What that sounds like, for anyone who has the sound on. */ mew: Mew | '' = ''; /** How far the eyes stay shut while nobody is paying attention: 0 wide awake, 1 asleep. Hers rest a quarter shut, which is where the stern look comes from. */ sleepy = 0.25;
  private body = new T.Group(); private neck = new T.Group(); private head = new T.Group(); private tail = new T.Group(); private lids: T.Mesh[] = []; private eyes: T.Object3D[] = []; private dozing: T.Mesh[] = []; private blink = 2; private love = 0; private belly = 0; private huff = 0; private pets: number[] = []; private pose: Pose; private lying: Lying;
  constructor(small = false, lying: Lying = 'sit') {
    const pose = (this.pose = POSES[lying]); this.lying = lying;
    this.root.add(this.body); this.body.add(this.neck, this.tail); this.neck.add(this.head); this.neck.position.set(...pose.head); this.neck.quaternion.copy(pose.face); this.tail.position.set(...pose.tail);
    this.hit = new T.Mesh(new T.SphereGeometry(pose.reach, 8, 6), new T.MeshBasicMaterial({ visible: false })); this.hit.position.set(...pose.hit); this.root.add(this.hit);
    const mats = fur(small ? 14 : 32, 0.038, small);
    // big round copper eyes with wide pupils, a small pink nose, long white whiskers
    const iris = (() => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const c = cv.getContext('2d')!; const g = c.createRadialGradient(64, 64, 14, 64, 64, 44); g.addColorStop(0, '#e9a13e'); g.addColorStop(0.55, '#cf7a1d'); g.addColorStop(0.9, '#9a4c12'); g.addColorStop(1, '#5e2c0a'); c.fillStyle = '#5e2c0a'; c.fillRect(0, 0, 256, 128); c.fillStyle = g; c.beginPath(); c.arc(64, 64, 44, 0, 7); c.fill(); c.strokeStyle = 'rgba(120,58,14,.35)'; c.lineWidth = 1.5; for (let a = 0; a < 6.28; a += 0.16) { c.beginPath(); c.moveTo(64 + Math.cos(a) * 22, 64 + Math.sin(a) * 22); c.lineTo(64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42); c.stroke(); } c.fillStyle = '#050403'; c.beginPath(); c.ellipse(64, 64, 19, 21, 0, 0, 7); c.fill(); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; return t; })();
    const eyeM = new T.MeshPhysicalMaterial({ map: iris, roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02 }), lidM = new T.MeshStandardMaterial({ color: '#e2b993', roughness: 1 }), rimM = new T.MeshStandardMaterial({ color: '#3a2414', roughness: 0.8 });
    for (const s of [-1, 1]) {
      const e = new T.Mesh(new T.SphereGeometry(0.019, 32, 20), eyeM); e.position.set(s * 0.032, 0.006, 0.057); e.rotation.y = s * 0.15; this.head.add(e); this.eyes.push(e);
      // asleep, an eye is only a curve in the fur
      const z = new T.Mesh(new T.TorusGeometry(0.015, 0.0017, 6, 24, Math.PI * 0.75).rotateZ(-Math.PI * 0.875), rimM); z.position.set(s * 0.032, 0.018, 0.0735); z.rotation.set(-0.2, s * 0.25, s * 0.12); z.visible = false; this.dozing.push(z); this.head.add(z);
      const l = new T.Mesh(new T.SphereGeometry(0.0202, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), lidM); l.position.copy(e.position); l.rotation.set(-1.25, s * 0.15, 0); l.add(new T.Mesh(new T.TorusGeometry(0.0203, 0.0009, 6, 32, Math.PI).rotateX(Math.PI / 2), rimM)); this.lids.push(l); this.head.add(l); this.eyes.push(l);
    }
    const nose = new T.Mesh(new T.SphereGeometry(0.0062, 16, 10), new T.MeshStandardMaterial({ color: '#cf968d', roughness: 0.45 })); nose.position.set(0, -0.012, 0.083); nose.scale.set(1.3, 0.8, 0.5); this.head.add(nose);
    const hair: number[] = []; for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const y = -0.028 + i * 0.004, out = 0.1 + i * 0.008; hair.push(s * 0.02, y, 0.074, s * out * 0.55, y - 0.004 + i * 0.003, 0.07, s * out * 0.55, y - 0.004 + i * 0.003, 0.07, s * out, y - 0.016 + i * 0.008, 0.05); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(hair, 3)); this.head.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: '#f6f1ea', transparent: true, opacity: 0.7 })));
    const { body, head, tail } = this;
    this.ready = (async () => {
      const b = await sculptSoon(pose.body, pose.lo, pose.hi, small ? 48 : 64, pose.paint), h = await sculptSoon(headField, [-0.12, -0.1, -0.1], [0.12, 0.11, 0.12], small ? 44 : 60, headLen), t = await sculptSoon(pose.tailField, pose.tlo, pose.thi, small ? 36 : 48, tailLen);
      body.add(shells(b, mats, 0)); head.add(shells(h, mats, 1)); tail.add(shells(t, mats, 2));
    })();
  }
  /** A stroke. Three in a few seconds and over it goes; a stroke on the belly is a mistake. */
  pet(t: number) {
    if (this.belly > 0) { this.belly = 0; this.love = 0; this.huff = 1.6; this.said = 'MRRAOW!'; this.mew = 'cross'; return 'trap'; }
    this.pets = [...this.pets.filter((x) => t - x < 6), t]; this.love = 2.4;
    if (this.pets.length >= 3) { this.pets = []; this.belly = 6; this.said = 'Prrrrrr. Belly’s out.'; this.mew = 'belly'; return 'belly'; }
    this.said = this.pets.length === 1 ? 'Prrr.' : 'Prrrrrr.'; this.mew = this.pets.length === 1 ? 'purr' : 'long'; return 'pet';
  }
  frame(t: number, dt: number) {
    this.love = Math.max(0, this.love - dt); this.belly = Math.max(0, this.belly - dt); this.huff = Math.max(0, this.huff - dt); if (this.love <= 0 && this.belly <= 0 && this.huff <= 0) this.said = this.mew = '';
    const flop = this.lying === 'flop', awake = 1 - this.sleepy, k = 1 - Math.exp(-dt * 5), purr = this.love > 0 ? Math.sin(t * 70) * 0.0008 : 0, breathe = Math.sin(t * mix(1.3, 2.2, awake)) * mix(0.016, 0.012, awake);
    // asleep on her side the flank rises and falls; sat up, the whole of her does
    if (flop) this.body.scale.set(1, 1 + breathe, 1 + breathe * 0.7); else this.body.scale.set(1 + breathe, 1 + breathe * 0.6, 1 + breathe);
    // the belly trick: sat up she rolls onto her side; flopped, she rolls further, belly to the sky
    const roll = this.belly > 0 ? 1 : 0; if (flop) { this.body.rotation.x += (-0.45 * roll - this.body.rotation.x) * k; this.body.position.y = purr + 0.03 * Math.abs(this.body.rotation.x) / 0.45; } else { this.body.rotation.z += (1.35 * roll - this.body.rotation.z) * k; this.body.position.y = purr; }
    const look = this.love > 0 ? 0 : (Math.sin(t * 0.33) * 0.5 + Math.sin(t * 0.9) * 0.08) * awake;
    this.head.rotation.set(this.love > 0 ? -0.28 * (flop ? 0.5 : 1) : Math.sin(t * 0.21) * 0.06 * awake, look, this.love > 0 ? Math.sin(t * 1.6) * 0.15 : Math.sin(t * 0.27) * 0.05 * awake);
    const swish = this.belly > 0 ? 0.5 : mix(0.05, 0.18, awake);
    this.tail.rotation.set(0, Math.sin(t * (this.belly > 0 ? 3 : 0.9)) * swish, flop ? 0 : Math.sin(t * 0.7) * 0.06);
    this.blink -= dt; if (this.blink < -0.16) this.blink = 2 + ((t * 7.3) % 1) * 4; const shut = this.love > 0 || this.blink < 0 ? 1 : this.sleepy;
    this.lids.forEach((l) => { l.rotation.x = -1.25 + shut * 1.9; });
    const asleep = this.sleepy > 0.95; this.eyes.forEach((e) => { e.visible = !asleep; }); this.dozing.forEach((z) => { z.visible = asleep; });
  }
}
