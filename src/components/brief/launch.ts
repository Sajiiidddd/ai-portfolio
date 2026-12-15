import * as T from 'three';
import { drawSajid } from '@/components/ship/px';
import { ADD, type Kit, type Shot, aim, clamp, dive, floor, haze, mix, portal, rnd, set, shader, smooth } from './gear';
import { type Rocket, Robot, picture, rocket } from './models';

export const SOFT = 'varying vec2 vUv; varying float vE; void main(){vUv=uv; vec4 m=modelViewMatrix*vec4(position,1.); vE=abs(dot(normalize(normalMatrix*normal),normalize(m.xyz))); gl_Position=projectionMatrix*m;}';
export const FIRE = 'varying vec2 vUv; varying float vE; uniform float t,k,o; void main(){float y=1.-vUv.y; float f=fbm(vec2(vUv.x*9.+o,y*3.2-t*5.5)); float b=smoothstep(1.,.0,y+f*.55)*k; vec3 c=mix(vec3(1.,.28,.05),vec3(1.,.86,.6),smoothstep(.35,1.,b)); gl_FragColor=vec4(c*b*b*4.2*vE*vE*smoothstep(0.,.13,y+(f-.5)*.1),1.);}';
const face = (duck = 0) => picture(26, 26, (c) => drawSajid(c, 13, 32 + duck, 0, false), true);

/** The launch pad: wet floor, haze and a Blip, ready for a rocket. */
export class Pad {
  bot = new Robot(); back; fire: T.Mesh[] = []; u = { t: { value: 0 }, k: { value: 0 }, o: { value: 0 } }; puff: T.InstancedMesh; smoke = { t: { value: 0 }, k: { value: 0 } }; under = new T.PointLight('#ff9a4a', 0, 14, 1.6);
  constructor(kit: Kit, s: T.Scene, ship: T.Group, bells: T.Vector3[], glow: number) {
    this.bot.group.position.set(-2.15, 0, 1.5); this.bot.group.rotation.y = 0.35; this.bot.group.scale.setScalar(0.92); this.back = haze(26, 15, glow); this.back.position.set(0, 4.2, -7); s.add(this.bot.group, this.back, floor(kit, 40, 0.85), this.under);
    const g = new T.CylinderGeometry(0.34, 0.06, 3.4, 48, 24, true); g.translate(0, -1.7, 0); bells.forEach((b, i) => { const m = new T.Mesh(g, shader(SOFT, FIRE, { ...this.u, o: { value: i * 7 } }, { ...ADD, side: T.DoubleSide })); m.position.set(b.x, b.y - 0.3, b.z); m.visible = false; this.fire.push(m); ship.add(m); });
    // ground smoke, lit from inside by the engines
    const n = kit.small ? 44 : 84, q = rnd(5), seed = new Float32Array(n * 4); for (let i = 0; i < n; i++) seed.set([q(), q(), q(), q()], i * 4); const pg = new T.PlaneGeometry(1, 1); pg.setAttribute('aS', new T.InstancedBufferAttribute(seed, 4));
    this.puff = new T.InstancedMesh(pg, shader('attribute vec4 aS; uniform float t,k; varying vec2 vUv; varying vec3 vI; void main(){vUv=uv; float l=fract(aS.x+t*(.1+.07*aS.y)); float a=aS.z*6.283; float r=.5+pow(l,.6)*(3.2+3.4*aS.w); vec3 c=vec3(cos(a)*r,.12+l*(.5+1.1*aS.y),sin(a)*r*.8); float z=(.7+l*2.3)*(.7+.6*aS.w)*min(1.,k*1.6); vI=vec3(l,r,aS.y); vec4 v=viewMatrix*vec4(c,1.); v.xy+=position.xy*z; gl_Position=projectionMatrix*v;}', 'varying vec2 vUv; varying vec3 vI; uniform float t,k; void main(){vec2 q=(vUv-.5)*2.; float f=puff(vUv*2.6+vI.z*31.+t*.16); float a=smoothstep(1.,.15,length(q)+f*.55-.2)*(1.-vI.x)*min(1.,vI.x*7.)*.5*k; vec3 c=mix(vec3(1.,.52,.2)*1.5,vec3(.1,.105,.12),smoothstep(.5,3.6,vI.y))*(.45+f); gl_FragColor=vec4(c,a);}', this.smoke, { transparent: true, depthWrite: false }), n); this.puff.frustumCulled = false; this.puff.visible = false; s.add(this.puff);
  }
  /** `go` is how hard the engines burn, `up` how far off the ground she is. */
  burn(t: number, go: number, up: number) {
    this.u.t.value = this.smoke.t.value = t; this.u.k.value = go * (0.92 + Math.sin(t * 37) * 0.08); this.smoke.k.value = go; this.fire.forEach((f) => { f.visible = go > 0.01; f.scale.set(1, 0.55 + up * 0.14, 1); }); this.puff.visible = go > 0.01; this.under.intensity = go * (30 + Math.sin(t * 29) * 5); this.under.position.set(0, 0.5 + up * 0.8, 0.4);
  }
  light(s: T.Scene, t: number, mouse: T.Vector2, turn: number) { this.back.u.t.value = t; this.back.u.at.value.set(-0.25 + mouse.x * 0.35 + Math.sin(t * 0.11) * 0.15, 0.1 + mouse.y * 0.15); s.environmentRotation.y = mouse.x * 0.55 + Math.sin(t * 0.13) * 0.3 + turn; }
  tap(ray: T.Raycaster) { if (ray.intersectObject(this.bot.group, true).length) this.bot.jump = 1; }
}

/* ===== the opening: the rocket on its pad, and in through the window ===== */
export class Launch implements Shot {
  scene: T.Scene; bloom = 0.42; side = 1; calm = 0.3; lean = 1; next = 0.5; private ship: Rocket; private pad: Pad; private glass: T.Mesh; private g = { me: { value: face() as T.Texture }, open: { value: 0 }, duck: { value: 0 } }; private from = new T.Vector3(); private look = new T.Vector3(); private at = new T.Vector3(); private way = new T.Vector3(); private q = new T.Quaternion();
  constructor(private kit: Kit) {
    const s = (this.scene = set(kit, 0.9)); this.ship = rocket(); this.ship.group.rotation.y = -0.42; s.add(this.ship.group); this.pad = new Pad(kit, s, this.ship.group, this.ship.bells, 0.34);
    // lamplight behind the glass until you come close; then what is really in there, and Sajid ducks out of the way
    this.glass = this.ship.glass; this.glass.material = portal(kit, 'vec3 w=mix(vec3(1.35,.62,.14),vec3(1.5,.86,.3),smoothstep(.3,.9,vUv.y)); c=mix(w,g,open); c+=vec3(.5,.22,.05)*open*(1.-open)*2.; vec2 u=(vUv-.5)+.5; u.y+=duck; vec4 m=u.y<1.?texture2D(me,u):vec4(0.); c=mix(c,m.rgb*1.15,step(.5,m.a));', this.g);
  }
  frame(cam: T.PerspectiveCamera, t: number, dt: number, p: number, wide: boolean) {
    const { mouse } = this.kit, ship = this.ship.group, q = clamp((p - 0.32) / 0.67), k = q * q * (1.7 - 0.7 * q), calmer = 1 - smooth(0.1, 0.6, k); this.lean = 1 - smooth(0.05, 0.6, k);
    ship.rotation.y = -0.42 + (mouse.x * 0.1 + Math.sin(t * 0.16) * 0.05) * calmer; this.pad.burn(t, 0, 0); this.pad.light(this.scene, t, mouse, -0.2 + k * 0.9); this.pad.bot.tick(t, dt, mix(mouse.x * 0.9, 0.7, smooth(0, 0.3, k)), mix(mouse.y * 0.8, 0.9, smooth(0, 0.3, k)));
    this.g.open.value = smooth(0.42, 0.74, k); this.g.duck.value = smooth(0.5, 0.7, k) * 0.95;
    cam.fov = 36; this.from.set(-1.1 + mouse.x * 0.35 * calmer, 1.15, wide ? 12.9 : 22); this.look.set(-0.45, 3.05, 0); if (k <= 0) { aim(cam, this.from.x, this.from.y, this.from.z, this.look.x, this.look.y, 0, 36); return; }
    ship.updateMatrixWorld(); this.glass.getWorldPosition(this.at); this.way.set(0, 0, 1).applyQuaternion(this.glass.getWorldQuaternion(this.q)); dive(cam, this.from, this.look, this.at, this.way, 0.26, k);
  }
  tap(ray: T.Raycaster) { this.pad.tap(ray); }
}
