import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { ADD, FLAT, type Kit, type Shot, clamp, floor, haze, mix, rnd, set, shader, smooth } from './gear';
import { CELL, GRID, WALL, bug } from './invader';
import { Robot, mesh, picture } from './models';

/** The fleet: five across, three deep, each invader eleven pixels wide. The two from the hospital wall take these places in it. */
const COLS = 5, ROWS = 3, PITCH = 0.115, GAP = [1.4, 1.12], TOP = 1.6, GROUND = -3, KIND = [1, 0, 0], HERO: [number, number][] = [[1, 1], [0, 3]], WORTH = [30, 20, 10], EDGE = 4.1;
const CHEER = ['Got one!', 'Ha! Another!', 'Too easy.', 'Still got it.', 'Bullseye!'];
/** Three by five letters, the way the first one drew its score. */
const FONT: Record<string, string> = { 0: '111101101101111', 1: '010110010010111', 2: '111001111100111', 3: '111001111001111', 4: '101101111001001', 5: '111100111001111', 6: '111100111101111', 7: '111001001001001', 8: '111101111101111', 9: '111101111001111', S: '111100111001111', C: '111100100100111', O: '111101101101111', R: '110101110101101', E: '111100110100111', ' ': '000000000000000' };
const VOX = 'attribute vec4 aC; varying vec3 vN,vP; varying vec4 vC; void main(){vC=aC; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix*instanceMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w;}';
const LIT = 'varying vec3 vN,vP; varying vec4 vC; void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP); float d=max(0.,dot(n,normalize(vec3(-.45,.6,.75)))),f=max(0.,dot(n,v)),r=pow(1.-f,3.); gl_FragColor=vec4(vC.rgb*(.1+d*.95)+r*vec3(.07,.08,.1)+vC.a*vec3(1.25,.2,.018)*(.45+.55*f),1.);}';

interface Bug { row: number; home: T.Vector2; alive: boolean; dead: number; back: number; flash: number }
interface Vox { b: number; x: number; y: number; wall: T.Vector3; size: T.Vector3; hero: boolean; delay: number; s: number; pos: T.Vector3; vel: T.Vector3 }

/* ===== Space Invaders: the drawers of the hospital wall come loose and fall in as a fleet. Blip mans the cannon; move to aim, click to fire. Then one long shot up, to the rocket. ===== */
export class Arcade implements Shot {
  scene: T.Scene; bloom = 0.46; side = 1; calm = 0.9; lean = 0; next = 0.86; over = 0; talk = { say: '', at: new T.Vector3() };
  private bugs: Bug[] = []; private vox: Vox[] = []; private all: T.InstancedMesh; private info: T.InstancedBufferAttribute; private o = new T.Object3D(); private home = new T.Vector3();
  private gun = new T.Group(); private barrel = new T.Group(); private bot = new Robot('cap'); private x = 0; private v = 0; private goal = 0; private cool = 0; private kick = 0; private hand = 0; private mx = 0; private queued = false;
  private shots: T.Vector3[] = []; private bombs: T.Vector3[] = []; private bolt: T.InstancedMesh; private drop: T.InstancedMesh; private beam: T.Mesh; private bu = { t: { value: 0 }, k: { value: 0 } }; private zap = new T.PointLight('#ff9a4a', 0, 7, 1.6); private fire = new T.PointLight('#ffb070', 0, 10, 1.4);
  private ox = 0; private oy = 0; private dir = 1; private step = 0; private clock = 0; private bombIn = 1.5; private clear = 0; private score = 0; private shown = -1; private board: T.CanvasTexture; private line = ''; private until = 0; private stars: T.Points; private sign: T.Mesh; private back; private q = rnd(5); private ray = new T.Raycaster(); private plane = new T.Plane(new T.Vector3(0, 0, 1), 0); private hit = new T.Vector3(); private from = new T.Vector3(); private look = new T.Vector3(); private key = new T.SpotLight('#ffe9cf', 0, 30, 0.5, 0.8, 1.2);
  constructor(private kit: Kit) {
    const s = (this.scene = set(kit, 0.35)), q = rnd(17), mid = (GRID.y - 1) / 2, mx = (GRID.x - 1) / 2;
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) this.bugs.push({ row: r, home: new T.Vector2((c - (COLS - 1) / 2) * GAP[0], TOP - r * GAP[1]), alive: true, dead: 9, back: 1, flash: 0 });
    // every pixel starts as a drawer: the two invaders' own, then the rest of the wall, shuffled
    const taken = new Set<string>(), add = (b: number, x: number, y: number, at: T.Vector3, hero: boolean) => this.vox.push({ b, x, y, wall: at, size: hero ? new T.Vector3(CELL.w - 0.035, CELL.h - 0.035, 0.9) : new T.Vector3(CELL.w - 0.035, CELL.h - 0.035, 0.9), hero, delay: 0.02 + q() * 0.1, s: q(), pos: new T.Vector3(), vel: new T.Vector3() });
    HERO.forEach(([r, c], h) => { const [kind, cx, cy] = WALL[h]; bug(kind).forEach(([x, y]) => { const gx = cx + x, gy = Math.round(cy + y + mid) - mid; taken.add(`${gx},${gy}`); add(r * COLS + c, x, y, new T.Vector3(gx * CELL.w, gy * CELL.h, 0.1), true); }); });
    const free: T.Vector3[] = []; for (let gy = -mid; gy <= mid; gy++) for (let gx = -mx; gx <= mx; gx++) if (!taken.has(`${gx},${gy}`)) free.push(new T.Vector3(gx * CELL.w, gy * CELL.h, -0.45)); for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(q() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
    let k = 0; this.bugs.forEach((b, i) => { if (HERO.some(([r, c]) => r * COLS + c === i)) return; bug(KIND[b.row]).forEach(([x, y]) => add(i, x, y, free[k++ % free.length], false)); });
    const g = new RoundedBoxGeometry(1, 1, 1, 2, 0.07); this.info = new T.InstancedBufferAttribute(new Float32Array(this.vox.length * 4), 4); g.setAttribute('aC', this.info); this.all = new T.InstancedMesh(g, shader(VOX, LIT, {}), this.vox.length); this.all.frustumCulled = false; s.add(this.all);
    // the cannon, with Blip at the controls
    const shell = new T.MeshPhysicalMaterial({ color: '#dcd8cd', roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.12 }), dark = new T.MeshStandardMaterial({ color: '#111216', roughness: 0.5 }), orange = new T.MeshPhysicalMaterial({ color: '#ff8a1f', roughness: 0.32, clearcoat: 1 });
    this.gun.add(mesh(new RoundedBoxGeometry(1.5, 0.26, 0.92, 4, 0.1), dark, 0, 0.13, 0), mesh(new RoundedBoxGeometry(1.26, 0.3, 0.8, 5, 0.12), shell, 0, 0.4, 0), mesh(new RoundedBoxGeometry(1.28, 0.06, 0.82, 2, 0.03), orange, 0, 0.3, 0));
    for (const x of [-0.55, -0.18, 0.18, 0.55]) this.gun.add(mesh(new T.CylinderGeometry(0.1, 0.1, 0.94, 20).rotateX(Math.PI / 2), dark, x, 0.12, 0));
    this.barrel.add(mesh(new RoundedBoxGeometry(0.34, 0.2, 0.34, 4, 0.07), shell, 0, 0.1, 0), mesh(new T.CylinderGeometry(0.075, 0.09, 0.56, 24), shell, 0, 0.42, 0), mesh(new T.TorusGeometry(0.085, 0.028, 10, 30).rotateX(Math.PI / 2), orange, 0, 0.68, 0)); this.barrel.position.set(0.4, 0.5, 0.05); this.gun.add(this.barrel);
    this.bot.seat(); this.bot.group.scale.setScalar(0.5); this.bot.group.position.set(-0.2, 0.5, 0.02); this.gun.add(this.bot.group); this.gun.traverse((m) => { m.castShadow = true; }); this.gun.position.y = GROUND; s.add(this.gun);
    // shots up, bombs down, and the last long one
    this.bolt = new T.InstancedMesh(new T.BoxGeometry(0.05, 0.34, 0.05), new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.5, 1.7), toneMapped: false }), 6); this.drop = new T.InstancedMesh(new T.BoxGeometry(0.06, 0.06, 0.06), new T.MeshBasicMaterial({ color: new T.Color(2.6, 0.42, 0.05), toneMapped: false }), 6 * 4); for (const m of [this.bolt, this.drop]) { m.count = 0; m.frustumCulled = false; s.add(m); }
    this.beam = new T.Mesh(new T.PlaneGeometry(0.9, 40).translate(0, 20, 0), shader(FLAT, 'varying vec2 vUv; uniform float t,k; void main(){float x=abs(vUv.x-.5)*2., y=vUv.y*40.; float core=exp(-x*x*90.), glow=exp(-x*x*9.)*.35, run=.8+.2*sin(y*3.-t*40.); float tip=smoothstep(k*40.,k*40.-1.5,y); gl_FragColor=vec4((vec3(2.4,1.6,.9)*core+vec3(1.,.2,.02)*glow)*run*tip*smoothstep(0.,.05,k),1.);}', this.bu, ADD)); this.beam.renderOrder = 5; s.add(this.beam);
    // the score, in its own pixels
    this.board = picture(160, 20, () => undefined, true); const sign = (this.sign = mesh(new T.PlaneGeometry(1.6, 0.2), new T.MeshBasicMaterial({ map: this.board, color: new T.Color(1.5, 1.42, 1.3), transparent: true, depthWrite: false, toneMapped: false }), -EDGE + 0.8, TOP + 0.95, 0)); s.add(sign);
    const n = kit.small ? 260 : 520, star = new Float32Array(n * 3); for (let i = 0; i < n; i++) star.set([(q() - 0.5) * 70, -14 + q() * 44, -16 - q() * 8], i * 3); const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(star, 3)); this.stars = new T.Points(sg, new T.PointsMaterial({ color: '#9aa3b5', size: 0.07, transparent: true, opacity: 0, depthWrite: false })); s.add(this.stars);
    this.key.position.set(-4, GROUND + 6, 9); this.key.target.position.set(0, GROUND + 0.6, 0); this.back = haze(36, 18, 0.08, new T.Color('#c98a5a')); this.back.position.set(0, 0, -8); const wet = floor(kit, 40, 0.7); wet.position.y = GROUND; s.add(this.key, this.key.target, this.zap, this.fire, this.back, wet);
  }
  /** Everyone back in their places, as if nothing had happened. */
  private reset() { this.bugs.forEach((b) => { b.alive = true; b.dead = 9; b.back = 1; b.flash = 0; }); this.ox = this.oy = this.clock = this.clear = 0; this.dir = 1; this.shots.length = this.bombs.length = 0; this.score = 0; this.line = ''; this.queued = false; }
  private where(b: Bug, out: T.Vector3) { return out.set(b.home.x + this.ox, b.home.y + this.oy, 0); }
  private say(line: string, t: number, long = 1.3) { this.line = line; this.until = t + long; }
  private shoot() { if (this.cool > 0 || this.shots.length > 1) return false; this.shots.push(new T.Vector3(this.x + 0.4, GROUND + 1.2, 0.05)); this.cool = 0.32; this.kick = 1; this.queued = false; return true; }
  private kill(b: Bug, t: number) {
    b.alive = false; b.dead = 0; b.flash = 1; this.score += WORTH[b.row]; this.where(b, this.zap.position); this.zap.position.z = 0.8; this.zap.intensity = 26; if (t > this.until - 0.4) this.say(CHEER[Math.floor(this.q() * CHEER.length)], t);
    this.vox.forEach((v) => { if (this.bugs[v.b] !== b) return; v.pos.set(b.home.x + this.ox + v.x * PITCH, b.home.y + this.oy + v.y * PITCH, 0); v.vel.set(v.x * 0.35 + (this.q() - 0.5) * 2.2, 1.6 + v.y * 0.3 + this.q() * 2.4, (this.q() - 0.3) * 3.2); });
  }
  private play(t: number, dt: number, p: number, cam: T.PerspectiveCamera) {
    const { mouse } = this.kit, alive = this.bugs.filter((b) => b.alive), late = p > 0.78, P = this.home;
    // the fleet steps across, and down a little at each edge, faster as it thins out
    this.clock += dt; if (this.clock > 0.62 - (this.bugs.length - alive.length) * 0.024) { this.clock = 0; this.step++; this.ox += 0.14 * this.dir; if (Math.abs(this.ox) > 0.62) { this.dir *= -1; this.oy = Math.max(-0.6, this.oy - 0.12); } }
    // whoever moves the pointer has the cannon; otherwise Blip plays on his own
    if (Math.abs(mouse.x - this.mx) > 0.002) this.hand = 2.4; this.mx = mouse.x; this.hand -= dt;
    if (this.hand > 0 && !late) { this.ray.setFromCamera(mouse, cam); if (this.ray.ray.intersectPlane(this.plane, this.hit)) this.goal = clamp(this.hit.x - 0.4, -EDGE + 0.7, EDGE - 1.1); }
    else if (late) this.goal = -0.4;
    else if (alive.length) { let best = alive[0], d = 99; for (const b of alive) { const low = !alive.some((o) => o.home.x === b.home.x && o.row > b.row), e = Math.abs(b.home.x + this.ox - this.x - 0.4) - (low ? 9 : 0); if (e < d) { d = e; best = b; } } this.goal = clamp(best.home.x + this.ox + this.dir * 0.12 - 0.4, -EDGE + 0.7, EDGE - 1.1); if (Math.abs(this.goal - this.x) < 0.1 && this.clear === 0) this.shoot(); }
    this.v = clamp((this.goal - this.x) * 7, -5.5, 5.5); this.x += this.v * dt; this.cool -= dt; this.kick = Math.max(0, this.kick - dt * 5); if (this.queued) this.shoot();
    this.shots = this.shots.filter((s) => { s.y += 12 * dt; for (const b of alive) { if (!b.alive) continue; this.where(b, P); if (Math.abs(s.x - P.x) < 0.66 && Math.abs(s.y - P.y) < 0.5) { this.kill(b, t); return false; } } return s.y < TOP + 1.6; });
    this.bombIn -= dt; if (this.bombIn < 0 && alive.length && !late) { this.bombIn = 1.6 + this.q() * 1.8; const low = alive.filter((b) => !alive.some((o) => o.home.x === b.home.x && o.row > b.row)), b = low[Math.floor(this.q() * low.length)]; this.where(b, P); this.bombs.push(new T.Vector3(P.x, P.y - 0.5, 0.05)); }
    this.bombs = this.bombs.filter((s) => { s.y -= 3.4 * dt; if (Math.abs(s.x - this.x) < 0.7 && s.y < GROUND + 1.05) { this.bot.jump = 1; this.say('Hey!', t, 1); return false; } return s.y > GROUND + 0.05; });
    // what is left of each one falls, bounces and goes out
    const g = 9.8, low = GROUND + PITCH * 0.44; for (const v of this.vox) { const b = this.bugs[v.b]; if (b.alive) continue; v.vel.y -= g * dt; v.pos.addScaledVector(v.vel, dt); if (v.pos.y < low) { v.pos.y = low; v.vel.y *= -0.32; v.vel.x *= 0.6; v.vel.z *= 0.6; } }
    this.bugs.forEach((b) => { b.dead += dt; b.flash = Math.max(0, b.flash - dt * 4); if (b.alive && b.back < 1) b.back = Math.min(1, b.back + dt * 1.1); });
    if (!alive.length && !late) { if (this.clear === 0) this.say('Wave cleared!', t, 1.8); this.clear += dt; if (this.clear > 1.8) { this.bugs.forEach((b) => { b.alive = true; b.back = 0; }); this.ox = this.oy = 0; this.dir = 1; this.clear = 0; } }
  }
  tap(ray: T.Raycaster) { if (ray.ray.intersectPlane(this.plane, this.hit)) { this.goal = clamp(this.hit.x - 0.4, -EDGE + 0.7, EDGE - 1.1); this.hand = 2.4; this.queued = true; } }
  frame(cam: T.PerspectiveCamera, t: number, dt: number, p: number, wide: boolean) {
    const { mouse } = this.kit, on = smooth(0.18, 0.26, p), up = smooth(0.8, 1, p), o = this.o, a = this.info.array as Float32Array, P = PITCH * 0.88, leg = (this.step % 2 ? 1 : -1) * PITCH * 0.45 * on;
    if (p < 0.2 || !dt) this.reset(); if (dt && p > 0.22) this.play(t, dt, p, cam); if (!dt) { this.x = -0.4; this.v = 0; }
    this.lean = smooth(0.04, 0.22, p) * (1 - smooth(0.82, 0.96, p)); this.over = smooth(0.9, 1, p); this.bu.t.value = t; this.bu.k.value = smooth(0.8, 0.9, p); this.back.u.t.value = t; this.back.u.k.value = 0.08 * on; (this.stars.material as T.PointsMaterial).opacity = smooth(0.1, 0.3, p); (this.sign.material as T.MeshBasicMaterial).opacity = on; this.sign.visible = on > 0.01;
    this.vox.forEach((v, i) => {
      const b = this.bugs[v.b], k = v.hero ? smooth(0.02, 0.2, p) : smooth(v.delay, v.delay + 0.13, p), h = this.home.set(b.home.x + this.ox * on + v.x * PITCH + (v.y < -3 ? leg * Math.sign(v.x) : 0), b.home.y + this.oy * on + v.y * PITCH, 0); let glow: number;
      if (!b.alive) { o.position.copy(v.pos); o.rotation.set(b.dead * 7 * (v.s - 0.5), b.dead * 5 * v.s, 0); o.scale.setScalar(P * (1 - smooth(0.7, 1.4, b.dead))); glow = 1.6 * (1 - smooth(0, 1.2, b.dead)); }
      else if (b.back < 1) { const e = smooth(0, 1, b.back); o.position.copy(v.pos).lerp(h, e); o.position.z += Math.sin(e * Math.PI) * (0.6 + v.s); o.rotation.set((1 - e) * 3 * (v.s - 0.5), 0, 0); o.scale.setScalar(P * mix(0.4, 1, e)); glow = 1.5 * e; }
      else { o.position.copy(v.wall).lerp(h, k); o.position.z += Math.sin(k * Math.PI) * (0.8 + 1.6 * v.s); const spin = Math.sin(k * Math.PI) * (v.s - 0.5) * 5; o.rotation.set(spin, spin * 0.7, 0); o.scale.set(mix(v.size.x, P, k), mix(v.size.y, P, k), mix(v.size.z, P, k)); glow = v.hero ? mix(0.9, 1.5, k) : 1.5 * smooth(0.3, 1, k); }
      o.updateMatrix(); this.all.setMatrixAt(i, o.matrix); const f = b.flash * 3, w = v.hero ? 1 : smooth(0.2, 0.9, k); a.set([mix(0.05, 0.34, w) + f, mix(0.05, 0.29, w) + f, mix(0.055, 0.25, w) + f, glow], i * 4);
    }); this.all.instanceMatrix.needsUpdate = this.info.needsUpdate = true;
    // the cannon, its shots, the bombs, and the score
    this.gun.position.set(this.x, GROUND, 0.9); this.gun.visible = p > 0.04; this.barrel.position.y = 0.5 - this.kick * 0.08; const tx = this.bugs.find((b) => b.alive) ? clamp(this.goal - this.x, -1, 1) : 0; this.bot.tick(t, dt, tx * 0.8 + mouse.x * 0.2, 0.7 - up * 0.2); this.bot.drive(t, clamp(this.v * 0.12, -1, 1));
    this.bolt.count = this.shots.length; this.shots.forEach((s, i) => { o.position.copy(s); o.rotation.set(0, 0, 0); o.scale.setScalar(1); o.updateMatrix(); this.bolt.setMatrixAt(i, o.matrix); }); this.bolt.instanceMatrix.needsUpdate = true;
    this.drop.count = this.bombs.length * 4; this.bombs.forEach((s, i) => { for (let j = 0; j < 4; j++) { o.position.set(s.x + ((j + Math.floor(t * 12)) % 2 ? 0.045 : -0.045), s.y + j * 0.065, s.z); o.updateMatrix(); this.drop.setMatrixAt(i * 4 + j, o.matrix); } }); this.drop.instanceMatrix.needsUpdate = true;
    if (this.score !== this.shown) { this.shown = this.score; const c = (this.board.image as HTMLCanvasElement).getContext('2d')!, txt = `SCORE ${String(this.score % 10000).padStart(4, '0')}`; c.clearRect(0, 0, 160, 20); c.fillStyle = '#fff'; [...txt].forEach((ch, n) => [...FONT[ch]].forEach((bit, j) => { if (bit === '1') c.fillRect(n * 16 + (j % 3) * 4, Math.floor(j / 3) * 4, 4, 4); })); this.board.needsUpdate = true; }
    this.zap.intensity *= dt ? Math.exp(-dt * 9) : 0; this.beam.position.set(this.x + 0.4, GROUND + 1.18, 0.95); this.beam.visible = up > 0; this.fire.position.set(this.x + 0.4, GROUND + 1.4, 1.4); this.fire.intensity = 30 * smooth(0.8, 0.84, p); this.key.intensity = 40 * on; this.key.position.x = this.x - 4; this.key.target.position.x = this.x;
    // what Blip has to say about it
    this.talk.say = !dt || p < 0.2 || p > 0.92 ? '' : p > 0.76 ? 'Right. Time to build something bigger.' : t < this.until ? this.line : p < 0.36 ? 'My first game! Does it still work?' : ''; this.talk.at.set(this.x + 0.1, GROUND + 1.55, 1.2);
    // from the wall to the whole game, and at the end, up along the shot
    const D = (wide ? 14.5 : 13 * Math.max(1.05, 1.12 / cam.aspect)), Z0 = 12.5 * Math.max(1, 1.55 / cam.aspect), k = smooth(0, 0.26, p), e = up * up; cam.fov = 34;
    this.from.set(mix(0, 0.3 + mouse.x * 0.35, k), mix(0, -0.4 + mouse.y * 0.2, k) + e * 5, mix(Z0, D, k) - e * D * 0.15); this.look.set(0, mix(0, -0.55, k) + e * 18, 0); cam.position.copy(this.from); cam.lookAt(this.look);
  }
}
