import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ADD, type Kit, type Shot, mix, rnd, set, shader, smooth } from './gear';
import { AMBER, type Ctx, mesh, picture } from './models';
import { Persian } from './persian';

/** Where things stand in the hall: the screen on the back wall, the lectern and the cat on the stage, the projector up in the ceiling. The stage floor is at 0.9. */
const SCREEN = new T.Vector3(-1.3, 3.85, -5.95), SW = 6.4, SH = 3.6, LECTERN = new T.Vector3(2.55, 0.9, -1.35), CAT = new T.Vector3(1.2, 0.9, -0.5), BEAM = new T.Vector3(-0.8, 6.4, 10.5);
/** The seats: rows from the stage back, an aisle down the middle for the camera. */
const ROWS = 9, PER = 6, AISLE = -0.15, RISE = 0.16, ROW = 1.05;
const FACE = '"Funnel Display", Figtree, sans-serif', BODY = 'Figtree, sans-serif';
const V = new T.Vector3(), W = new T.Vector3(), LOOK = new T.Vector3();

/** The talk as it was shown: the title, how it works, and the last slide. */
const slide = (n: number) => picture(1600, 900, (c) => {
  const say = (s: string, x: number, y: number, font: string, col: string, align: CanvasTextAlign = 'left') => { c.font = font; c.fillStyle = col; c.textAlign = align; c.fillText(s, x, y); return c.measureText(s).width; };
  c.fillStyle = '#f2f0eb'; c.fillRect(0, 0, 1600, 900); c.fillStyle = '#e0761e'; c.fillRect(110, n === 1 ? 118 : 238, 110, 9);
  if (n === 0) { say('MCP Deep Researcher', 102, 390, `300 126px ${FACE}`, '#141519'); say('Smart Search, Reliable Research, Strong Collaboration', 110, 478, `400 44px ${BODY}`, '#4a4d55'); }
  else if (n === 1) {
    say('How it works', 104, 232, `300 92px ${FACE}`, '#141519');
    ([['Retrieval', 'finds the papers'], ['Storage', 'keeps what it read'], ['Indexing', 'makes it searchable'], ['Inference', 'writes the answer']] as const).forEach(([h, s], i) => {
      const x = 110 + i * 352; c.strokeStyle = '#141519'; c.lineWidth = 4; c.strokeRect(x, 320, 300, 190); say(h, x + 150, 410, `600 44px ${BODY}`, '#141519', 'center'); say(s, x + 150, 462, `400 28px ${BODY}`, '#5d6068', 'center');
      if (i < 3) { c.fillStyle = '#e0761e'; c.beginPath(); c.moveTo(x + 314, 400); c.lineTo(x + 340, 415); c.lineTo(x + 314, 430); c.fill(); }
    });
    say('An adaptive similarity threshold: how strict it is', 110, 626, `400 40px ${BODY}`, '#141519'); say('about relevance depends on the question.', 110, 678, `400 40px ${BODY}`, '#141519');
  } else { say('Thank you.', 100, 420, `300 156px ${FACE}`, '#141519'); say('Questions?', 110, 512, `400 54px ${BODY}`, '#4a4d55'); }
  const w = say('ICT4SD 2026', 110, 820, `600 30px ${BODY}`, '#141519'); say('Oral presentation', 110 + w + 26, 820, `400 30px ${BODY}`, '#6b6e76');
});
/** The printed paper the cat has sat down on, and the folder beside it. */
const page = (title: boolean) => picture(300, 424, (c: Ctx) => {
  c.fillStyle = '#ebe8e1'; c.fillRect(0, 0, 300, 424); c.fillStyle = '#1a1b1f'; c.textAlign = 'center';
  if (title) { c.font = `600 17px ${BODY}`; ['MCP Deep Researcher: Smart', 'Search, Reliable Research,', 'Strong Collaboration'].forEach((l, i) => c.fillText(l, 150, 50 + i * 21)); }
  c.fillStyle = '#a3a5ab'; for (let i = 0; i < 24; i++) { const y = (title ? 140 : 44) + i * 12.5; if (y > 396 || i % 8 === 7) continue; c.fillRect(30, y, i % 8 === 6 ? 130 : 240, 4); }
});
const folder = () => picture(340, 240, (c: Ctx) => {
  c.fillStyle = '#b8935a'; c.fillRect(0, 0, 340, 240); c.fillStyle = 'rgba(0,0,0,.12)'; c.fillRect(0, 0, 340, 8); c.fillStyle = '#f1ede4'; c.fillRect(40, 70, 260, 92);
  c.fillStyle = '#1a1b1f'; c.textAlign = 'left'; c.font = `600 26px ${BODY}`; c.fillText('SAMIKSHA', 58, 108); c.font = `400 19px ${BODY}`; c.fillStyle = '#3a3c42'; c.fillText('Patent CIP 20251027 TML 15884', 58, 140);
});

/* ===== the research: a paper I presented at ICT4SD 2026. The hall is dark, the slides are up, and the camera goes down the aisle to the stage, where the cat has sat down on the paper. ===== */
export class Research implements Shot {
  scene: T.Scene; bloom = 0.34; side = 1; calm = 0.7; lean = 1; next = 0.9; over = 0; load?: Promise<unknown>; talk = { say: '', at: new T.Vector3(), mew: '' as Persian['mew'] };
  private screen: T.Mesh; private slides: T.Texture[] = []; private shown = -1; private flick = 9; private cat: Persian; private t = 0;
  private spot = new T.SpotLight('#ffe7cc', 0, 30, 0.36, 0.65, 1.1); private glow = new T.SpotLight('#dfe7f5', 0, 40, 1.05, 1, 1.2); private air = { t: { value: 0 }, k: { value: 0 } };
  private axis = new T.Vector3();
  constructor(private kit: Kit) {
    const cat = (this.cat = new Persian(kit.small, 'loaf')), s = (this.scene = set(kit, 0.12)), q = rnd(17), dark = new T.MeshStandardMaterial({ color: '#0d0e10', roughness: 0.92 });
    // the hall: a raked floor, the stage with a line of light along its edge, the back wall
    const tiers = mergeGeometries(Array.from({ length: ROWS }, (_, r) => new T.BoxGeometry(18, 0.02 + r * RISE, ROW).translate(0, (0.02 + r * RISE) / 2, 1.2 + r * ROW))), hall = mesh(tiers, dark); hall.receiveShadow = true; s.add(hall);
    const stage = mesh(new T.BoxGeometry(18, 0.9, 7), new T.MeshStandardMaterial({ color: '#141417', roughness: 0.86, metalness: 0.02 }), 0, 0.45, -3.5); stage.receiveShadow = true; s.add(stage);
    s.add(mesh(new T.BoxGeometry(18, 0.014, 0.014), new T.MeshBasicMaterial({ color: AMBER.clone().multiplyScalar(0.3), toneMapped: false }), 0, 0.9, 0.01), mesh(new T.PlaneGeometry(18, 10), dark, 0, 5, -6.3));
    // the screen, with a black border, and the light it throws back into the room
    s.add(mesh(new T.PlaneGeometry(SW + 0.18, SH + 0.18), new T.MeshBasicMaterial({ color: '#030303' }), SCREEN.x, SCREEN.y, SCREEN.z - 0.02));
    this.screen = mesh(new T.PlaneGeometry(SW, SH), new T.MeshBasicMaterial({ color: '#000', toneMapped: false }), SCREEN.x, SCREEN.y, SCREEN.z); s.add(this.screen);
    this.glow.position.copy(SCREEN).add(V.set(0, -0.4, 0.4)); this.glow.target.position.set(AISLE, 0.5, 9); s.add(this.glow, this.glow.target);
    // the lectern, with its microphone
    const wood = new T.MeshPhysicalMaterial({ color: '#1d1916', roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.3 }), metal = new T.MeshStandardMaterial({ color: '#202226', roughness: 0.35, metalness: 0.9 }), desk = new T.Group();
    const body = mesh(new RoundedBoxGeometry(0.62, 1.02, 0.44, 3, 0.02), wood, 0, 0.51, 0), top = mesh(new RoundedBoxGeometry(0.7, 0.035, 0.52, 2, 0.012), wood, 0, 1.06, -0.02); top.rotation.x = 0.24;
    const neck = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-0.22, 1.1, 0.12), new T.Vector3(-0.2, 1.26, 0.08), new T.Vector3(-0.14, 1.36, -0.06)]), 24, 0.006, 8), metal), head = mesh(new T.CapsuleGeometry(0.014, 0.05, 4, 12), metal, -0.13, 1.37, -0.09); head.rotation.x = 1.1;
    const led = mesh(new T.SphereGeometry(0.004, 8, 6), new T.MeshBasicMaterial({ color: AMBER.clone().multiplyScalar(4), toneMapped: false }), -0.13, 1.385, -0.06);
    [body, top].forEach((m) => { m.castShadow = m.receiveShadow = true; }); desk.add(body, top, neck, head, led); desk.position.copy(LECTERN); desk.rotation.y = -0.35; s.add(desk);
    // the seats, and the people in them, dark against the screen
    const seat = mergeGeometries([new RoundedBoxGeometry(0.5, 0.1, 0.46, 2, 0.03).translate(0, 0.45, 0), new RoundedBoxGeometry(0.5, 0.58, 0.08, 2, 0.03).translate(0, 0.76, 0.22).rotateX(-0.12)]);
    const person = mergeGeometries([new T.CapsuleGeometry(0.17, 0.3, 4, 12).scale(1.3, 1, 0.85).translate(0, 0.8, 0.06), new T.SphereGeometry(0.105, 18, 12).scale(1, 1.12, 1.05).translate(0, 1.24, 0.02)]);
    const n = ROWS * PER * 2, seats = new T.InstancedMesh(seat, new T.MeshStandardMaterial({ color: '#16171b', roughness: 0.85 }), n), folk = new T.InstancedMesh(person, new T.MeshStandardMaterial({ color: '#0b0b0d', roughness: 0.7 }), n), o = new T.Object3D(); let k = 0;
    for (let r = 0; r < ROWS; r++) for (let j = 0; j < PER * 2; j++) {
      const left = j < PER, x = left ? AISLE - 0.95 - (PER - 1 - j) * 0.6 : AISLE + 0.95 + (j - PER) * 0.6, y = 0.02 + r * RISE, z = 1.2 + r * ROW; o.position.set(x, y, z); o.rotation.set(0, (left ? 1 : -1) * 0.04, 0); o.scale.setScalar(1); o.updateMatrix(); seats.setMatrixAt(r * PER * 2 + j, o.matrix);
      if (q() < (r < 5 ? 0.55 : 0.35)) { o.rotation.set((q() - 0.5) * 0.1, (q() - 0.5) * 0.4, (q() - 0.5) * 0.08); o.scale.setScalar(0.9 + q() * 0.18); o.updateMatrix(); folk.setMatrixAt(k++, o.matrix); }
    }
    folk.count = k; seats.receiveShadow = true; s.add(seats, folk);
    // the paper on the floor of the stage, the folder beside it, and the cat on top
    const sheet = (map: T.Texture, w: number, h: number, x: number, z: number, a: number, y = 0.902) => { const m = mesh(new T.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ map, roughness: 0.9 }), x, y, z); m.rotation.y = a; m.receiveShadow = true; s.add(m); return m; };
    this.load = (async () => {
      try { await Promise.all([`300 92px ${FACE}`, `400 44px ${BODY}`, `600 44px ${BODY}`].map((f) => document.fonts.load(f))); } catch { /* the slides show in whatever face is there */ }
      this.slides = [0, 1, 2].map(slide); sheet(folder(), 0.34, 0.24, CAT.x + 0.3, CAT.z + 0.12, -0.5, 0.901); sheet(page(false), 0.21, 0.297, CAT.x - 0.18, CAT.z - 0.05, 0.6); sheet(page(true), 0.21, 0.297, CAT.x - 0.06, CAT.z + 0.3, -0.2, 0.903);
      await cat.ready;
    })();
    this.cat.root.position.copy(CAT).add(V.set(0, 0.004, 0)); this.cat.root.rotation.y = -0.3; this.cat.sleepy = 0.35; s.add(this.cat.root);
    const sp = this.spot; sp.position.set(CAT.x + 0.2, 7.6, 3); sp.target.position.set(CAT.x + 0.25, 0.9, CAT.z - 0.15); sp.castShadow = true; sp.shadow.mapSize.setScalar(kit.small ? 1024 : 2048); sp.shadow.camera.near = 3; sp.shadow.camera.far = 14; sp.shadow.bias = -0.0004; sp.shadow.radius = 4; s.add(sp, sp.target);
    // the projector's light in the air over the seats, in thin slices
    this.axis.copy(SCREEN).sub(BEAM);
    const air = shader('varying vec2 vUv; varying float vS; uniform float s; void main(){vUv=uv; vS=s; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', 'uniform float t,k,s; varying vec2 vUv; void main(){vec2 e2=abs(vUv-.5)*2.; float e=smoothstep(1.,.9,e2.x)*smoothstep(1.,.86,e2.y); float f=puff(vUv*vec2(3.,2.)+vec2(t*.03,-t*.02)+s*3.); gl_FragColor=vec4(vec3(.78,.85,1.)*e*(.2+f)*k*smoothstep(0.,.25,s)*smoothstep(1.,.85,s),1.);}', this.air, { ...ADD, side: T.DoubleSide });
    const slices = kit.small ? 10 : 16; for (let i = 0; i < slices; i++) { const f = 0.08 + (i / (slices - 1)) * 0.88, m = air.clone(); m.uniforms = { t: this.air.t, k: this.air.k, s: { value: f } }; const p = mesh(new T.PlaneGeometry(SW * f, SH * f), m); p.position.copy(BEAM).addScaledVector(this.axis, f); p.lookAt(V.copy(p.position).add(this.axis)); s.add(p); }
  }
  frame(cam: T.PerspectiveCamera, t: number, dt: number, p: number, wide: boolean) {
    const { mouse } = this.kit; this.t = t; this.over = smooth(0.93, 1, p); this.air.t.value = t;
    // the slides move on with the talk; the projector blinks as each one comes up
    const n = p < 0.5 ? 0 : p < 0.62 ? 1 : 2, mat = this.screen.material as T.MeshBasicMaterial; if (n !== this.shown && this.slides[n]) { this.shown = n; mat.map = this.slides[n]; mat.needsUpdate = true; this.flick = 0; } this.flick += dt;
    const lit = this.slides.length ? 0.84 * (dt ? smooth(0, 0.18, this.flick) * 0.85 + 0.15 : 1) * (1 + Math.sin(t * 50) * 0.004) : 0; mat.color.setScalar(lit); const b = smooth(0.74, 0.88, p); this.glow.intensity = lit * 12 * (1 - 0.75 * b); this.air.k.value = lit * (this.kit.small ? 0.05 : 0.036) * (1 - 0.5 * b); // down at the stage the screen's spill lets the cat have the light
    this.spot.intensity = mix(16, 52, smooth(0.45, 0.8, p));
    this.cat.frame(t, dt); this.talk.say = this.cat.said; this.talk.mew = this.cat.mew; this.cat.hit.getWorldPosition(this.talk.at); this.talk.at.add(V.set(0.16, 0.3, 0));
    // from the back of the hall, down the aisle with the screen to the right of the words; once they have gone, down to the edge of the stage, where the cat is
    const a = smooth(0.02, 0.62, p), f = wide ? 1 : 1.5; this.lean = 1 - smooth(0.78, 0.9, p);
    LOOK.set(SCREEN.x - 0.6, SCREEN.y - 0.6, SCREEN.z).lerp(W.set(SCREEN.x - 0.5, SCREEN.y - 0.8, SCREEN.z), a).lerp(W.set(CAT.x + 0.1, CAT.y + 0.2, CAT.z), b);
    V.set(AISLE + 0.15, 2.6, 14.5).lerp(W.set(AISLE + 0.1, 2.1, 7.2), a).lerp(W.set(CAT.x - 0.5, CAT.y + 0.8, CAT.z + 1.9), b); V.x += mouse.x * mix(0.35, 0.12, b); V.y += mouse.y * 0.12 + Math.sin(t * 0.4) * 0.02; if (!wide) { LOOK.y -= 0.9 * (1 - b); V.y += 0.5 * (1 - b); } // a phone's words sit low, so the screen goes higher, over the heads
    cam.fov = mix(40, 34, b); cam.position.copy(LOOK).addScaledVector(V.sub(LOOK), f); cam.lookAt(LOOK);
  }
  tap(ray: T.Raycaster) { if (ray.intersectObject(this.cat.hit).length) this.cat.pet(this.t); }
  pet() { this.cat.pet(this.t); }
}
