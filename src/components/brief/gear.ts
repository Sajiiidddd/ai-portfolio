import * as T from 'three';
import type { Mew } from '@/lib/mew';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export const NOISE = `float hh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float nn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+vec2(1.,1.)),f.x),f.y);} float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*nn(p);p=p*2.03+17.1;a*=.52;}return s;} float puff(vec2 p){return .58*nn(p)+.3*nn(p*2.1+9.)+.12*nn(p*4.3+3.);}`;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const smooth = (a: number, b: number, x: number) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
export const rnd = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** `gate` is the picture of the set that comes next, so one set can show it through a window, a page or a doorway. `res` is its size in pixels. */
/** A post as the page knows it: where it lives, its title, when it was written, and the line it opens with. */
export interface Post { slug: string; title: string; meta: string; line?: string }
/** `posts` are the latest few, `go` opens a page of the site. */
export interface Kit { env: T.Texture; small: boolean; mouse: T.Vector2; gate: T.IUniform<T.Texture | null>; res: T.IUniform<T.Vector2>; posts: Post[]; go: (href: string) => void }
/**
 * One set in the studio. `p` runs 0 to 1 as its part of the page goes by, and dips below 0 while the set before it is still looking in.
 * `side` is where the subject stands (1 right, -1 left), `lean` how much of that off-centre framing is left, `calm` how dark the side with the words stays.
 * `next` is the point from which the following set is needed, `over` dissolves it over everything, `wash` floods the frame with lamplight. `talk` is what someone on the set is saying, and from where.
 */
export interface Shot { scene: T.Scene; bloom: number; side: number; calm: number; lean?: number; next?: number; over?: number; wash?: number; load?: Promise<unknown>; frame(cam: T.PerspectiveCamera, t: number, dt: number, p: number, wide: boolean, ratio?: number): void; tap?(ray: T.Raycaster): void; pet?(): void; pick?(n: number): void; talk?: { say: string; at: T.Vector3; mew?: Mew | '' } }

export const set = (kit: Kit, light: number) => { const s = new T.Scene(); s.background = new T.Color('#000'); s.environment = kit.env; s.environmentIntensity = light; return s; };
export const shader = (vertexShader: string, fragmentShader: string, uniforms: Record<string, T.IUniform>, more: Partial<T.ShaderMaterialParameters> = {}) => new T.ShaderMaterial({ vertexShader, fragmentShader: NOISE + fragmentShader, uniforms, ...more });
export const ADD: Partial<T.ShaderMaterialParameters> = { transparent: true, depthWrite: false, blending: T.AdditiveBlending };
/** Drawn lines that cross must not add up to white. */
export const INK: Partial<T.ShaderMaterialParameters> = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor };
export const FLAT = 'varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
/** A surface that shows the next set exactly where it will be when the camera goes through. `body` sets `vec3 c` starting from that picture `g`. */
export const portal = (kit: Kit, body: string, uniforms: Record<string, T.IUniform> = {}, more: Partial<T.ShaderMaterialParameters> = {}) => {
  const names = Object.entries(uniforms).map(([n, u]) => `uniform ${u.value instanceof T.Texture ? 'sampler2D' : u.value instanceof T.Vector2 ? 'vec2' : 'float'} ${n};`).join(' ');
  return shader(FLAT, `varying vec2 vUv; uniform sampler2D gate; uniform vec2 res; ${names} void main(){vec3 g=texture2D(gate,gl_FragCoord.xy/res).rgb,c=g; ${body} gl_FragColor=vec4(c,1.);}`, { gate: kit.gate, res: kit.res, ...uniforms }, more);
};

/** Lit haze behind the subject: the soft light that moves through the room. */
export const haze = (w: number, h: number, power: number, col = new T.Color('#b9c6da')) => { const u = { t: { value: 0 }, at: { value: new T.Vector2(0, 0) }, k: { value: power }, col: { value: col } }; const m = new T.Mesh(new T.PlaneGeometry(w, h), shader(FLAT, 'varying vec2 vUv; uniform float t,k; uniform vec2 at; uniform vec3 col; void main(){vec2 q=(vUv-.5)*2.; float f=fbm(vUv*vec2(2.4,1.7)+vec2(t*.021,-t*.013)+.7*puff(vUv*3.1+t*.017)); float l=exp(-dot((q-at)*vec2(1.9,1.5),(q-at)*vec2(1.9,1.5))); float e=smoothstep(1.,.55,abs(q.x))*smoothstep(1.,.5,abs(q.y)); gl_FragColor=vec4(col*l*e*smoothstep(.22,1.,f)*k,1.);}', u, ADD)); return Object.assign(m, { u }); };
/** A wet black floor: it mirrors the set, softly, and fades with distance. */
export const floor = (kit: Kit, size: number, shine: number) => {
  const f = new Reflector(new T.PlaneGeometry(size, size), { textureWidth: kit.small ? 512 : 768, textureHeight: kit.small ? 512 : 768, multisample: 0, shader: { name: 'wet', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, k: { value: shine }, reach: { value: size * 0.42 } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vR; varying vec3 vP; void main(){vR=textureMatrix*vec4(position,1.); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: NOISE + 'uniform sampler2D tDiffuse; uniform vec3 color; uniform float k,reach; varying vec4 vR; varying vec3 vP; void main(){vec2 uv=vR.xy/vR.w; float g=fbm(vP.xz*.9); uv+=(vec2(nn(vP.xz*7.),nn(vP.xz*7.+9.))-.5)*.006; vec3 s=vec3(0.); for(int i=0;i<8;i++){float a=float(i)*2.4,r=sqrt(float(i)/8.)*(.004+.011*g); s+=texture2D(tDiffuse,uv+vec2(cos(a)*r,sin(a)*r*2.2)).rgb;} float d=length(vP.xz); gl_FragColor=vec4(s/8.*color*k*(.45+.8*g)*smoothstep(reach,reach*.25,d),1.);}' } });
  f.rotation.x = -Math.PI / 2; return f;
};
export const aim = (cam: T.PerspectiveCamera, x: number, y: number, z: number, tx: number, ty: number, tz: number, fov: number) => { cam.position.set(x, y, z); cam.fov = fov; cam.lookAt(tx, ty, tz); };

/** Flies from wherever the camera is to a point just in front of `goal`, closing the distance at a steady rate of zoom so it never lurches. */
const A = new T.Vector3(), B = new T.Vector3(), LOOK = new T.Vector3();
export const dive = (cam: T.PerspectiveCamera, from: T.Vector3, look: T.Vector3, goal: T.Vector3, facing: T.Vector3, near: number, k: number) => {
  const far = A.copy(from).sub(goal).length(), d = far * Math.pow(near / far, k); A.divideScalar(far); B.copy(facing).normalize(); A.lerp(B, smooth(0, 0.85, k)).normalize();
  cam.position.copy(goal).addScaledVector(A, d); LOOK.copy(look).sub(goal).multiplyScalar((d / far) * (1 - smooth(0.5, 1, k))).add(goal); cam.lookAt(LOOK);
};
