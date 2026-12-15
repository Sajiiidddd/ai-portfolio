import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ADD, FLAT, type Kit, type Shot, mix, set, shader, smooth } from './gear';
import { AMBER, mesh } from './models';
import { Persian } from './persian';

/** Where things are in the room: the bike by the wall, the desk under the window, the cat on the desk. The floor is at 0. */
const BIKE = new T.Vector3(-3.1, 0, -0.9), DESK = new T.Vector3(1.25, 0.75, -1.6), CAT = new T.Vector3(1.98, 0.752, -1.47), MUG = new T.Vector3(0.5, 0.75, -1.38), WIN = { x0: 0.15, x1: 2.35, y0: 0.95, y1: 2.45, z: -2.2 };
const V = new T.Vector3(), W = new T.Vector3(), LOOK = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
/** A straight piece between two points. */
const rod = (a: T.Vector3, b: T.Vector3, r: number) => { const d = new T.Vector3().subVectors(b, a), g = new T.CylinderGeometry(r, r, d.length(), 14); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(UP, d.clone().normalize())); return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); };
const tube = (pts: number[][], r: number) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x, y, z = 0]) => new T.Vector3(x, y, z))), 48, r, 10);
const P = (x: number, y: number, z = 0) => new T.Vector3(x, y, z);

/** A retro single-cylinder motorbike, parked on its stand: front wheel towards +x, the exhaust on the side facing the camera. */
const motorbike = () => {
  const g = new T.Group(), paint = new T.MeshPhysicalMaterial({ color: '#141519', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 }), chrome = new T.MeshStandardMaterial({ color: '#dcdee3', metalness: 1, roughness: 0.12 }), rubber = new T.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.88 }), metal = new T.MeshStandardMaterial({ color: '#4d5057', metalness: 0.85, roughness: 0.42 }), leather = new T.MeshStandardMaterial({ color: '#2a1d15', roughness: 0.62 });
  const add = (geo: T.BufferGeometry, m: T.Material) => { const o = new T.Mesh(geo, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  for (const x of [-0.69, 0.69]) {
    add(new T.TorusGeometry(0.29, 0.045, 14, 56).translate(x, 0.335, 0), rubber); add(new T.TorusGeometry(0.245, 0.011, 8, 56).translate(x, 0.335, 0), chrome); add(new T.CylinderGeometry(0.055, 0.055, 0.11, 20).rotateX(Math.PI / 2).translate(x, 0.335, 0), metal);
    add(mergeGeometries(Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * Math.PI * 2, s = i % 2 ? 0.035 : -0.035; return rod(P(x + Math.cos(a) * 0.05, 0.335 + Math.sin(a) * 0.05, s), P(x + Math.cos(a + 0.3) * 0.24, 0.335 + Math.sin(a + 0.3) * 0.24, 0), 0.0024); })), chrome);
  }
  // mudguards over both wheels
  add(new T.CylinderGeometry(0.36, 0.36, 0.11, 36, 1, true, Math.PI * 0.42, Math.PI * 0.78).rotateX(Math.PI / 2).translate(0.69, 0.335, 0), paint); add(new T.CylinderGeometry(0.37, 0.37, 0.13, 36, 1, true, Math.PI * 0.78, Math.PI * 0.95).rotateX(Math.PI / 2).translate(-0.69, 0.335, 0), paint);
  // the frame, the forks and the rear springs
  add(tube([[0.5, 1.0], [0.1, 0.93], [-0.3, 0.86], [-0.64, 0.7]], 0.02), paint); add(tube([[0.5, 0.95], [0.41, 0.55], [0.3, 0.27], [0, 0.25], [-0.2, 0.36]], 0.022), paint);
  for (const z of [-0.085, 0.085]) { add(rod(P(-0.18, 0.4, z), P(-0.69, 0.335, z), 0.018), paint); add(rod(P(0.69, 0.335, z * 0.85), P(0.5, 1.02, z * 0.85), 0.021), chrome); add(rod(P(-0.62, 0.37, z * 1.2), P(-0.42, 0.82, z * 1.2), 0.024), chrome); }
  // the engine, finned, and the long exhaust
  add(new RoundedBoxGeometry(0.34, 0.25, 0.2, 2, 0.03).translate(0.1, 0.42, 0), metal); for (let i = 0; i < 7; i++) add(new T.BoxGeometry(0.2, 0.009, 0.19).translate(0.2, 0.55 + i * 0.026, 0), metal);
  add(tube([[0.27, 0.6, 0.07], [0.32, 0.42, 0.13], [0.16, 0.27, 0.15], [-0.3, 0.29, 0.15], [-0.52, 0.34, 0.15]], 0.022), chrome); add(rod(P(-0.42, 0.335, 0.15), P(-0.98, 0.43, 0.15), 0.045), chrome);
  // tank, seat, side box, the headlamp in its nacelle, the bars
  const tank = add(new T.SphereGeometry(1, 40, 24).scale(0.3, 0.135, 0.145), paint); tank.position.set(0.16, 0.99, 0); tank.rotation.z = -0.07; add(new T.BoxGeometry(0.16, 0.012, 0.15).translate(0.16, 1.13, 0), chrome);
  add(new RoundedBoxGeometry(0.36, 0.06, 0.24, 2, 0.025).translate(-0.27, 0.92, 0), leather); add(new RoundedBoxGeometry(0.2, 0.17, 0.19, 2, 0.02).translate(-0.15, 0.65, 0), paint);
  add(new T.CylinderGeometry(0.09, 0.085, 0.13, 32).rotateZ(Math.PI / 2).translate(0.6, 1.05, 0), paint); add(new T.TorusGeometry(0.086, 0.01, 8, 40).rotateY(Math.PI / 2).translate(0.667, 1.05, 0), chrome);
  add(new T.CircleGeometry(0.08, 32).rotateY(Math.PI / 2).translate(0.668, 1.05, 0), new T.MeshPhysicalMaterial({ color: '#1c1d20', roughness: 0.05, clearcoat: 1, metalness: 0.4 }));
  add(tube([[0.44, 1.13, -0.34], [0.5, 1.11, -0.2], [0.53, 1.09, 0], [0.5, 1.11, 0.2], [0.44, 1.13, 0.34]], 0.012), chrome); for (const z of [-0.32, 0.32]) add(new T.CylinderGeometry(0.019, 0.019, 0.11, 14).rotateX(Math.PI / 2).translate(0.445, 1.13, z), rubber);
  add(rod(P(-0.05, 0.3, -0.1), P(-0.2, 0.01, -0.24), 0.012), metal); g.rotation.x = -0.06; return g;
};

/* ===== after hours: the room at night. The bike, a coffee still steaming, a race on the PC, and the cat asleep on the desk, all under the street lamp through the window. ===== */
export class After implements Shot {
  scene: T.Scene; bloom = 0.42; side = 1; calm = 0.85; lean = 1; load?: Promise<unknown>; talk = { say: '', at: new T.Vector3(), mew: '' as Persian['mew'] };
  private cat: Persian; private t = 0; private u = { t: { value: 0 } }; private screen = { t: this.u.t, dim: { value: 1 } }; private steam: T.Mesh[] = []; private fans: T.Mesh[] = [];
  constructor(private kit: Kit) {
    const cat = (this.cat = new Persian(kit.small, 'flop')), s = (this.scene = set(kit, 0.1)), wall = new T.MeshStandardMaterial({ color: '#232120', roughness: 0.9 }), dark = new T.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.5 }), wood = new T.MeshStandardMaterial({ color: '#2a2019', roughness: 0.48 });
    const solid = (w: number, h: number, x: number, y: number) => { const m = mesh(new T.BoxGeometry(w, h, 0.16), wall, x, y, WIN.z); m.castShadow = m.receiveShadow = true; s.add(m); };
    // the floor, and the wall with the window in it
    const ground = mesh(new T.PlaneGeometry(24, 16).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#141416', roughness: 0.5 })); ground.receiveShadow = true; s.add(ground);
    solid(WIN.x0 + 8, 7, (WIN.x0 - 8) / 2, 3.5); solid(8 - WIN.x1, 7, (WIN.x1 + 8) / 2, 3.5); solid(WIN.x1 - WIN.x0, WIN.y0, (WIN.x0 + WIN.x1) / 2, WIN.y0 / 2); solid(WIN.x1 - WIN.x0, 7 - WIN.y1, (WIN.x0 + WIN.x1) / 2, (7 + WIN.y1) / 2);
    const bar = (w: number, h: number, x: number, y: number) => { const m = mesh(new T.BoxGeometry(w, h, 0.05), dark, x, y, WIN.z); m.castShadow = true; s.add(m); }; bar(0.045, WIN.y1 - WIN.y0, (WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2); bar(WIN.x1 - WIN.x0, 0.045, (WIN.x0 + WIN.x1) / 2, 1.72);
    // outside: the city at night, out of focus, with rain running down the glass
    s.add(mesh(new T.PlaneGeometry(4.2, 3), shader(FLAT, `varying vec2 vUv; uniform float t; void main(){vec2 u=vUv; vec3 c=mix(vec3(.008,.009,.02),vec3(.02,.02,.035),u.y);
      for(int i=0;i<3;i++){float s=5.+float(i)*4.; vec2 g=u*vec2(s*1.4,s),id=floor(g),f=fract(g)-.5; float h=hh(id+float(i)*7.); if(h>.5){vec2 o=(vec2(hh(id+1.3),hh(id+2.7))-.5)*.5; float r=.16+.16*hh(id+4.1),d=length(f-o),a=smoothstep(r,r*.75,d)*(.3+.7*(h-.5)*2.)*smoothstep(.85,.25,u.y); c+=mix(vec3(1.,.42,.1),vec3(.75,.8,1.),step(.78,hh(id+9.)))*a*.55/(1.+float(i)*.6);}}
      c+=vec3(1.,.5,.14)*1.6*exp(-dot((u-vec2(.22,.8))*vec2(5.,7.),(u-vec2(.22,.8))*vec2(5.,7.)));
      float x=u.x*70.,lane=floor(x),y=fract(u.y*1.3+t*(.12+.3*hh(vec2(lane,3.)))+hh(vec2(lane,1.))); c+=vec3(.55,.62,.7)*smoothstep(.12,0.,abs(fract(x)-.5))*smoothstep(0.,.03,y)*smoothstep(.3,0.,y)*.06; gl_FragColor=vec4(c,1.);}`, this.u), (WIN.x0 + WIN.x1) / 2, (WIN.y0 + WIN.y1) / 2 + 0.2, WIN.z - 0.5));
    // the street lamp outside, coming in through the window and across the floor
    const lamp = new T.SpotLight('#ffb36b', 90, 22, 0.62, 0.55, 1.2); lamp.position.set(4.2, 3.1, -4.4); lamp.target.position.set(-2.5, 0, 0.5); lamp.castShadow = true; lamp.shadow.mapSize.setScalar(kit.small ? 1024 : 2048); lamp.shadow.camera.near = 2; lamp.shadow.camera.far = 16; lamp.shadow.bias = -0.0004; lamp.shadow.radius = 3; s.add(lamp, lamp.target);
    const bike = motorbike(); bike.position.copy(BIKE); bike.rotation.y = 0.18; s.add(bike);
    const hall = new T.SpotLight('#ffd2a1', 26, 9, 0.5, 0.85, 1.4); hall.position.set(BIKE.x + 0.4, 3.4, BIKE.z + 1.6); hall.target.position.set(BIKE.x, 0.3, BIKE.z); hall.castShadow = true; hall.shadow.mapSize.setScalar(1024); hall.shadow.radius = 5; hall.shadow.bias = -0.0005; s.add(hall, hall.target); // a lamp over the bike, low
    const wash = new T.SpotLight('#ffc48a', 70, 7, 0.95, 1, 1.3); wash.position.set(-1.1, 3.7, -1.55); wash.target.position.set(-1.1, 0.2, -2.15); s.add(wash, wash.target); // a scallop of light on the wall between the bike and the desk
    // the desk: a monitor with a race on it, the keyboard, the PC with its fans lit, a mug of coffee
    const top = mesh(new RoundedBoxGeometry(1.9, 0.04, 0.75, 2, 0.01), wood, DESK.x, DESK.y - 0.02, DESK.z); top.castShadow = top.receiveShadow = true; s.add(top); for (const [x, z] of [[-0.88, -0.32], [0.88, -0.32], [-0.88, 0.32], [0.88, 0.32]]) s.add(mesh(new T.BoxGeometry(0.04, DESK.y - 0.04, 0.04), dark, DESK.x + x, (DESK.y - 0.04) / 2, DESK.z + z));
    s.add(mesh(new T.BoxGeometry(0.66, 0.39, 0.025), dark, DESK.x - 0.05, DESK.y + 0.34, DESK.z - 0.15), mesh(new T.BoxGeometry(0.05, 0.18, 0.03), dark, DESK.x - 0.05, DESK.y + 0.09, DESK.z - 0.18), mesh(new T.BoxGeometry(0.24, 0.012, 0.16), dark, DESK.x - 0.05, DESK.y + 0.006, DESK.z - 0.16));
    s.add(mesh(new T.PlaneGeometry(0.62, 0.35), shader(FLAT, `varying vec2 vUv; uniform float t,dim; void main(){vec2 u=vUv; vec3 c; float hz=.52;
      if(u.y>hz){float k=(u.y-hz)/(1.-hz); c=mix(vec3(1.,.36,.08),vec3(.06,.03,.1),smoothstep(0.,.8,k)); vec2 q=(u-vec2(.5,.62))*vec2(1.6,1.); float r=length(q); c=mix(c,vec3(1.,.72,.3),smoothstep(.13,.12,r)*step(.0,sin((u.y-hz)*160.)+.6-k*2.));}
      else{float d=hz-u.y,w=d*1.15,x=abs(u.x-.5),z=1./max(d,.004),run=fract(z*.5+t*2.6); c=vec3(.03,.02,.04)+vec3(.12,.05,.02)*step(.5,fract(z*.25+t*1.3))*.4; if(x<w){c=vec3(.07,.07,.08); if(x<w*.03&&run<.5)c=vec3(.9,.85,.7); if(x>w*.9)c=run<.5?vec3(.85,.1,.06):vec3(.9);}} gl_FragColor=vec4(c*1.15*dim,1.);}`, this.screen, { toneMapped: false }), DESK.x - 0.05, DESK.y + 0.34, DESK.z - 0.136));
    s.add(mesh(new RoundedBoxGeometry(0.44, 0.022, 0.14, 2, 0.006), dark, DESK.x - 0.05, DESK.y + 0.011, DESK.z + 0.18), mesh(new RoundedBoxGeometry(0.06, 0.03, 0.1, 2, 0.014), dark, DESK.x + 0.22, DESK.y + 0.015, DESK.z + 0.2));
    const glow = new T.PointLight('#ffb27a', 1.6, 2.6, 1.6); glow.position.set(DESK.x - 0.05, DESK.y + 0.3, DESK.z + 0.25); s.add(glow);
    const pc = mesh(new RoundedBoxGeometry(0.22, 0.46, 0.44, 2, 0.012), new T.MeshStandardMaterial({ color: '#0e0f11', roughness: 0.35, metalness: 0.5 }), DESK.x + 1.08, DESK.y + 0.23, DESK.z - 0.05); pc.castShadow = true; s.add(pc);
    for (let i = 0; i < 3; i++) { const f = mesh(new T.TorusGeometry(0.06, 0.006, 8, 40), new T.MeshBasicMaterial({ color: AMBER, toneMapped: false }), DESK.x + 1.08, DESK.y + 0.09 + i * 0.14, DESK.z + 0.172); this.fans.push(f); s.add(f); }
    const fanLight = new T.PointLight('#ff8a3a', 0.9, 1.6, 1.4); fanLight.position.set(DESK.x + 1.08, DESK.y + 0.25, DESK.z + 0.35); s.add(fanLight);
    const cup = new T.MeshPhysicalMaterial({ color: '#e9e6df', roughness: 0.25, clearcoat: 0.6 }); s.add(mesh(new T.CylinderGeometry(0.045, 0.04, 0.1, 32, 1, true), cup, MUG.x, MUG.y + 0.05, MUG.z), mesh(new T.TorusGeometry(0.028, 0.007, 8, 24, Math.PI).rotateZ(-Math.PI / 2).translate(0.045, 0, 0), cup, MUG.x, MUG.y + 0.055, MUG.z), mesh(new T.CircleGeometry(0.043, 32).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#2b160b', roughness: 0.15 }), MUG.x, MUG.y + 0.088, MUG.z), mesh(new T.CircleGeometry(0.04, 32).rotateX(-Math.PI / 2), cup, MUG.x, MUG.y + 0.001, MUG.z));
    // steam off the coffee, curling as it rises
    const vapour = shader(FLAT, 'varying vec2 vUv; uniform float t,s; void main(){vec2 u=vUv; float x=u.x-.5-sin(u.y*7.-t*1.6+s*4.)*.16*u.y-sin(u.y*13.-t*2.3+s)*.04; float w=.06+.16*u.y; float a=exp(-x*x/(w*w))*smoothstep(0.,.18,u.y)*smoothstep(1.,.45,u.y)*(.45+.55*puff(vec2(u.x*3.,u.y*2.-t*.5+s*9.))); gl_FragColor=vec4(vec3(1.,.86,.7)*a*.11,1.);}', {}, { ...ADD, side: T.DoubleSide });
    for (let i = 0; i < 3; i++) { const m = vapour.clone(); m.uniforms = { t: this.u.t, s: { value: i * 1.7 } }; const p = mesh(new T.PlaneGeometry(0.16, 0.34), m, MUG.x + (i - 1) * 0.012, MUG.y + 0.26, MUG.z); this.steam.push(p); s.add(p); }
    // the cat, flopped on her side and fast asleep along the front of the desk, her head by the mouse and her tail by the warm PC (turned the other way about, so she faces the room)
    cat.root.position.copy(CAT); cat.root.scale.x = -1; cat.sleepy = 1; s.add(cat.root);
    this.load = cat.ready;
  }
  frame(cam: T.PerspectiveCamera, t: number, dt: number, p: number, wide: boolean) {
    const { mouse } = this.kit; this.t = t; this.u.t.value = t; this.fans.forEach((f, i) => (f.material as T.MeshBasicMaterial).color.copy(AMBER).multiplyScalar(1.1 + Math.sin(t * 1.3 + i * 2.1) * 0.35));
    this.cat.frame(t, dt); this.talk.say = this.cat.said; this.talk.mew = this.cat.mew; this.cat.hit.getWorldPosition(this.talk.at); this.talk.at.add(V.set(0.1, 0.16, 0));
    // along the bike, across to the coffee, back to see the desk, then in to the cat
    const a = smooth(0, 0.3, p), b = smooth(0.26, 0.45, p), c = smooth(0.52, 0.76, p), d = smooth(0.78, 1, p), f = wide ? 1 : 1.55;
    LOOK.set(BIKE.x + 0.05, 0.6, BIKE.z).lerp(W.set(BIKE.x + 0.25, 0.78, BIKE.z), a).lerp(W.set(MUG.x + 0.05, MUG.y + 0.12, MUG.z), b).lerp(W.set(DESK.x + 0.1, DESK.y + 0.3, DESK.z), c).lerp(W.set(CAT.x - (wide ? 0.06 : 0.16), CAT.y + (wide ? 0.1 : 0.16), CAT.z + 0.03), d);
    V.set(BIKE.x + 1.3, 1.25, BIKE.z + 2.7).lerp(W.set(BIKE.x + 0.75, 1.05, BIKE.z + 1.95), a).lerp(W.set(MUG.x - 0.55, MUG.y + 0.38, MUG.z + 0.95), b).lerp(W.set(DESK.x + 0.1, 1.35, DESK.z + 2.3), c).lerp(W.set(CAT.x - 0.35, CAT.y + 0.5, CAT.z + 1.4), d);
    V.x += mouse.x * 0.25; V.y += mouse.y * 0.1 + Math.sin(t * 0.35) * 0.015; cam.fov = mix(38, 32, d); this.screen.dim.value = 1 - d * 0.5; /* the race dims behind the words once the camera is in close */ cam.position.copy(LOOK).addScaledVector(V.sub(LOOK), f); cam.lookAt(LOOK);
    this.steam.forEach((m) => m.quaternion.copy(cam.quaternion));
  }
  tap(ray: T.Raycaster) { if (ray.intersectObject(this.cat.hit).length) this.cat.pet(this.t); }
  pet() { this.cat.pet(this.t); }
}
