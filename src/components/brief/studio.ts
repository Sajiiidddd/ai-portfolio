import * as T from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { After } from './after';
import { Arcade } from './arcade';
import { Build } from './build';
import { Candles } from './candles';
import { Door } from './door';
import { type Kit, type Post, type Shot, clamp, mix, smooth } from './gear';
import { Lap } from './lap';
import { Launch } from './launch';
import { Lips } from './lips';
import { Orbit } from './orbit';
import { Pages } from './pages';
import { Paint } from './paint';
import { Rail } from './rail';
import { Records } from './records';
import { Research } from './research';
import { Truck } from './truck';

const MAKE: ((k: Kit) => Shot)[] = [(k) => new Launch(k), (k) => new Pages(k), (k) => new Truck(k), (k) => new Door(k), (k) => new Lap(k), (k) => new Paint(k), (k) => new Rail(k), (k) => new Lips(k), (k) => new Candles(k), (k) => new Records(k), (k) => new Arcade(k), (k) => new Research(k), (k) => new Build(k), (k) => new Orbit(k), (k) => new After(k)];
const V = new T.Vector3();
const QUAD = 'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}', LEVELS = 6;
const pass = (fragmentShader: string, uniforms: Record<string, T.IUniform>, more: Partial<T.ShaderMaterialParameters> = {}) => new FullScreenQuad(new T.ShaderMaterial({ vertexShader: QUAD, fragmentShader: 'varying vec2 vUv; ' + fragmentShader, uniforms, depthTest: false, depthWrite: false, ...more }));
/** What the lens sees before it is developed: this set, with the next one coming through it. */
const LENS = 'uniform sampler2D tex,gate; uniform float over; vec3 raw(vec2 u){vec3 c=texture2D(tex,u).rgb; if(over>0.) c=mix(c,texture2D(gate,u).rgb,over); return c;}';
/** Develops the picture: film response, edges smoothed, then detail brought back (`crisp`), corners a little darker, light falling away on the side where the words are (`calm`), a trace of grain so black never bands, and the house lights (`k`). */
const FILM = `${LENS} uniform sampler2D glow; uniform vec2 px; uniform float k,t,side,calm,power,wash,fx,crisp; vec3 B;
  float hh(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z);}
  vec3 dev(vec2 u){vec3 c=(mix(raw(u),vec3(1.25,.2,.018),wash)+B)*k*k; return pow(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),vec3(1./2.2));} float lu(vec3 c){return dot(c,vec3(.299,.587,.114));}
  void main(){
    B=texture2D(glow,vUv).rgb*power; vec3 m=dev(vUv),n=dev(vUv+px*vec2(-1.,-1.)),e=dev(vUv+px*vec2(1.,-1.)),s=dev(vUv+px*vec2(-1.,1.)),w=dev(vUv+px); float M=lu(m),a=lu(n),b=lu(e),c=lu(s),d=lu(w),lo=min(M,min(min(a,b),min(c,d))),hi=max(M,max(max(a,b),max(c,d))); vec3 o=m;
    if(fx>.5&&hi-lo>max(.035,hi*.1)){vec2 v=vec2(-((a+b)-(c+d)),(a+c)-(b+d)); v=clamp(v/(min(abs(v.x),abs(v.y))+max((a+b+c+d)*.03,.008)),-8.,8.)*px; vec3 A=.5*(dev(vUv-v/6.)+dev(vUv+v/6.)),Z=A*.5+.25*(dev(vUv-v*.5)+dev(vUv+v*.5)); float l=lu(Z); o=l<lo||l>hi?A:Z;}
    vec3 mn=min(m,min(min(n,e),min(s,w))),mx=max(m,max(max(n,e),max(s,w))); o=clamp(o+(o-(n+e+s+w)*.25)*crisp,mn,mx);
    float x=side>0.?vUv.x:1.-vUv.x; vec2 q=vUv-.5; o*=pow(mix(1.,smoothstep(.1,.62,x)*.95+.05,calm)*(1.-dot(q,q)*.85),1./2.2); float g=hh(gl_FragCoord.xy+floor(mod(t*24.,60.))*vec2(37.,17.))-.5; gl_FragColor=vec4(o+g*(.01+.026*k*(1.-o.g)),1.);}`;

/** Draws whichever set the page is passing, with the next one behind its window, page or doorway, and nothing at all when none is lit. */
export class Studio {
  mouse = new T.Vector2(); private goal = new T.Vector2(); private gl: T.WebGLRenderer; private cam = new T.PerspectiveCamera(38, 1, 0.1, 80); private cam2 = new T.PerspectiveCamera(38, 1, 0.1, 80); private kit: Kit; private shots: (Shot | undefined)[] = []; private main: T.WebGLRenderTarget; private gate: T.WebGLRenderTarget; private glow: T.WebGLRenderTarget[] = []; private w = 0; private h = 0; private W = 1; private H = 1; private scale = 1; private fine = false; private dark = true; private trial?: T.WebGLRenderTarget; private warm = new Set<number>(); private over = false; private now = -1; private late = 16; private calm = 0; private clock: { ext: { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number } | null; q: WebGLQuery | null; busy: boolean; ms: number } = { ext: null, q: null, busy: false, ms: 0 };
  private u = { tex: { value: null as T.Texture | null }, gate: { value: null as T.Texture | null }, over: { value: 0 }, glow: { value: null as T.Texture | null }, px: { value: new T.Vector2() }, k: { value: 1 }, t: { value: 0 }, side: { value: 1 }, calm: { value: 0 }, power: { value: 0.4 }, wash: { value: 0 }, fx: { value: 1 }, crisp: { value: 0.4 } }; private film = pass(FILM, this.u); private s = { tex: { value: null as T.Texture | null }, px: { value: new T.Vector2() }, k: { value: 1 } };
  private bright = pass(`${LENS} uniform vec2 px; void main(){vec3 s=vec3(0.); float w=0.; for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.); vec3 c=raw(vUv+o*px); float l=max(c.r,max(c.g,c.b)); c*=clamp((l-.82)/max(l,.001),0.,1.); float a=1./(1.+l); s+=c*a; w+=a;} gl_FragColor=vec4(min(s/w,vec3(24.)),1.);}`, { tex: this.u.tex, gate: this.u.gate, over: this.u.over, px: this.u.px });
  private down = pass('uniform sampler2D tex; uniform vec2 px; void main(){vec3 s=texture2D(tex,vUv).rgb*4.; s+=texture2D(tex,vUv+px*vec2(1.,1.)).rgb+texture2D(tex,vUv+px*vec2(-1.,1.)).rgb+texture2D(tex,vUv+px*vec2(1.,-1.)).rgb+texture2D(tex,vUv-px).rgb; gl_FragColor=vec4(s/8.,1.);}', this.s);
  private up = pass('uniform sampler2D tex; uniform vec2 px; uniform float k; void main(){vec2 h=px*.5; vec3 s=texture2D(tex,vUv+vec2(-h.x*2.,0.)).rgb+texture2D(tex,vUv+vec2(h.x*2.,0.)).rgb+texture2D(tex,vUv+vec2(0.,h.y*2.)).rgb+texture2D(tex,vUv-vec2(0.,h.y*2.)).rgb; s+=2.*(texture2D(tex,vUv+h).rgb+texture2D(tex,vUv-h).rgb+texture2D(tex,vUv+vec2(h.x,-h.y)).rgb+texture2D(tex,vUv+vec2(-h.x,h.y)).rgb); gl_FragColor=vec4(s/12.*k,1.);}', this.s, { blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, transparent: true });
  constructor(cv: HTMLCanvasElement, public small: boolean, private still: boolean, posts: Post[] = [], go: (href: string) => void = () => undefined) {
    const gl = (this.gl = new T.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance' })); gl.setClearColor('#000'); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.NoToneMapping; gl.localClippingEnabled = true; this.clock.ext = gl.getContext().getExtension('EXT_disjoint_timer_query_webgl2');
    // the studio itself: a tall strip light, one overhead, one low behind for the rim
    const room = new T.Scene(), panel = (w: number, h: number, x: number, y: number, z: number, i: number) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(i, i, i * 1.04), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); room.add(m); }; panel(1.6, 11, -8, 1.5, 0.6, 17); panel(7, 1.2, 1, 9, 1, 5); panel(7, 6, -2, 3, 9, 0.5); panel(1.1, 9, 7.5, 1, -5, 12); panel(0.5, 8, -8, 1, -5, 7);
    const pm = new T.PMREMGenerator(gl); this.kit = { env: pm.fromScene(room, 0.012).texture, small, mouse: this.mouse, gate: this.u.gate, res: { value: new T.Vector2(1, 1) }, posts, go }; pm.dispose(); [this.main, this.gate] = this.stock();
  }
  /** The film the picture is taken on: compact by default, finer where the machine can spare it. */
  private stock() { const o = this.fine ? { type: T.HalfFloatType, samples: 4 } : { format: T.RGBFormat, type: T.UnsignedInt101111Type, samples: 0 }; return [new T.WebGLRenderTarget(1, 1, o), new T.WebGLRenderTarget(1, 1, o)]; }
  private shot(i: number) { return (this.shots[i] ??= MAKE[i](this.kit)); }
  /** Builds a set ahead of time and draws it out of sight at several points, so reaching it never stalls the scroll. */
  async ready(i: number) {
    if (this.warm.has(i)) return; this.warm.add(i); const s = this.shot(i), gl = this.gl, out = (this.trial ??= new T.WebGLRenderTarget(32, 18, { type: T.HalfFloatType })), cam = new T.PerspectiveCamera(38, 1.7, 0.1, 80);
    try { await s.load; if (this.over) return; s.frame(cam, 0, 0, 0.5, true); gl.setRenderTarget(out); const done = gl.compileAsync(s.scene, cam); gl.setRenderTarget(null); await done; for (const p of [0.1, 0.4, 0.6, 0.7, 0.8, 0.95]) { if (this.over) return; s.frame(cam, 0, 0, p, true); gl.setRenderTarget(out); gl.render(s.scene, cam); gl.setRenderTarget(null); await new Promise((r) => setTimeout(r, 30)); } } catch { /* it will be prepared when first drawn */ }
  }
  /** `w` by `h` on the page, `W` by `H` in the screen's own pixels. */
  size(w: number, h: number, W: number, H: number) { const cap = Math.min(1, ((this.small ? 1.5 : 2) * w) / W); W = Math.round(W * cap); H = Math.round(H * cap); if (w === this.w && h === this.h && W === this.W) return; this.w = w; this.h = h; this.W = W; this.H = H; this.gl.setPixelRatio(1); this.gl.setSize(W, H, false); this.apply(); }
  private apply() {
    const a = Math.max(2, Math.round(this.W * this.scale)), b = Math.max(2, Math.round(this.H * this.scale)); this.main.setSize(a, b); this.gate.setSize(a, b); this.kit.res.value.set(a, b); this.u.px.value.set(1 / a, 1 / b); this.u.fx.value = this.fine ? 0 : 1; this.u.crisp.value = this.fine ? 0.22 : mix(0.75, 0.42, smooth(0.6, 1, this.scale)); this.cam.aspect = this.cam2.aspect = this.w / this.h;
    if (!this.glow.length) for (let i = 0; i < LEVELS; i++) this.glow.push(new T.WebGLRenderTarget(1, 1, { format: T.RGBFormat, type: T.UnsignedInt101111Type, depthBuffer: false })); const s = Math.min(1, 1100 / b); this.glow.forEach((g, i) => g.setSize(Math.max(2, Math.round((a * s) / 2 ** (i + 1))), Math.max(2, Math.round((b * s) / 2 ** (i + 1)))));
  }
  /** Times a few frames and settles how fine a picture this machine can hold, before anyone is watching. */
  tune() {
    const gl = this.gl.getContext(), px = new Uint8Array(4), run = (n: number) => { const t = performance.now(); for (let i = 0; i < n; i++) this.draw(0, 0, 0.02, 0, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return (performance.now() - t) / n; }, stock = (fine: boolean) => { this.fine = fine; this.main.dispose(); this.gate.dispose(); [this.main, this.gate] = this.stock(); this.apply(); };
    run(3); const ms = run(4); if (ms < 4.5 && !this.small) { stock(true); run(3); if (run(4) > 7) stock(false); } else if (ms > 11) { this.scale = clamp(Math.sqrt(11 / ms), 0.65, 1); this.apply(); } this.dark = false;
  }
  /** True when there is so much room to spare that every frame the screen can show is worth drawing. */
  get brisk() { return this.clock.ms > 0 && this.clock.ms < 3.6; }
  point(x: number, y: number) { this.goal.set(x, y); }
  tap(x: number, y: number) { const s = this.shots[this.now]; if (!s?.tap || this.dark) return; const r = new T.Raycaster(); r.setFromCamera(new T.Vector2(x, y), this.cam); s.tap(r); }
  pick(n: number) { this.shots[5]?.pick?.(n); }
  /** A stroke for the cat on set `n`, for anyone not using a mouse or a finger. */
  pet(n: number) { if (!this.dark) this.shots[n]?.pet?.(); }
  /** What is being said on the set in view, and where on the page it comes from. */
  words() { const s = this.shots[this.now], v = s?.talk; if (!v?.say || this.dark) return null; const q = V.copy(v.at).project(this.cam); return { say: v.say, mew: v.mew, x: ((q.x + 1) / 2) * this.w, y: ((1 - q.y) / 2) * this.h }; }
  /** A slower machine gets a softer picture, not a slower one, and gets the detail back when there is room for it. */
  private pace(dt: number) {
    this.late += (dt * 1000 - this.late) * 0.06; this.calm = Math.max(0, this.calm - dt); if (this.calm > 0) return; const c = this.clock, ms = c.ms; if (this.late > 19 && (!ms || ms > 10)) { if (this.fine) { this.fine = false; this.main.dispose(); this.gate.dispose(); [this.main, this.gate] = this.stock(); } else if (this.scale > 0.6) this.scale = Math.max(0.6, this.scale * (ms ? clamp(Math.sqrt(9.5 / ms), 0.72, 0.92) : 0.85)); else return; this.apply(); this.calm = 1.2; this.late = 16; }
    else if (ms && ms < 7 && this.scale < 1) { this.scale = Math.min(1, this.scale * clamp(Math.sqrt(9 / ms), 1.05, 1.2)); this.apply(); this.calm = 2.5; }
  }
  /** Reads how long the last timed frame took on the graphics chip, without waiting for it. */
  private timed(work: () => void) {
    const c = this.clock, gl = this.gl.getContext() as WebGL2RenderingContext; if (!c.ext) { work(); return; } c.q ??= gl.createQuery(); if (!c.q) { work(); return; }
    if (c.busy) { if (gl.getQueryParameter(c.q, gl.QUERY_RESULT_AVAILABLE)) { c.busy = false; if (!gl.getParameter(c.ext.GPU_DISJOINT_EXT)) { const ms = gl.getQueryParameter(c.q, gl.QUERY_RESULT) / 1e6; c.ms = c.ms ? c.ms + (ms - c.ms) * 0.2 : ms; } } work(); return; } gl.beginQuery(c.ext.TIME_ELAPSED_EXT, c.q); work(); gl.endQuery(c.ext.TIME_ELAPSED_EXT); c.busy = true;
  }
  private take(s: Shot, cam: T.PerspectiveCamera, out: T.WebGLRenderTarget, wide: boolean) { const l = s.lean ?? 1; cam.setViewOffset(this.w, this.h, wide ? -s.side * 0.2 * l * this.w : 0, wide ? 0 : 0.21 * l * this.h, this.w, this.h); cam.updateMatrixWorld(); this.gl.setRenderTarget(out); this.gl.render(s.scene, cam); }
  /** `i` is the set in view, `p` how far through it the page is, `k` how far up the lights are, `ratio` how much longer this set is than the next. */
  draw(i: number, p: number, k: number, t: number, dt: number, ratio = 1) {
    const gl = this.gl; if (k < 0.01 || i < 0) { if (!this.dark) { this.dark = true; gl.setRenderTarget(null); gl.clear(); } return; } if (!this.still && dt) this.pace(dt);
    this.dark = false; this.now = i; this.mouse.lerp(this.goal, this.still ? 1 : Math.min(1, dt * 3.2)); const s = this.shot(i), wide = this.w / this.h > 1.05, u = this.u, next = !this.still && s.next !== undefined && p > s.next ? this.shot(i + 1) : undefined;
    const go = () => {
      if (next) { u.gate.value = null; next.frame(this.cam2, t, dt, (p - 1) * ratio, wide, ratio); this.take(next, this.cam2, this.gate, wide); u.gate.value = this.gate.texture; }
      s.frame(this.cam, t, dt, p, wide); this.take(s, this.cam, this.main, wide); u.tex.value = this.main.texture; u.over.value = next ? (s.over ?? 0) : 0; const e = next ? smooth(0.86, 1, p) : 0;
      // the glow round anything bright: down through smaller and smaller copies, and back up
      const g = this.glow; gl.setRenderTarget(g[0]); this.bright.render(gl); const from = (r: T.WebGLRenderTarget) => { this.s.tex.value = r.texture; this.s.px.value.set(1 / r.width, 1 / r.height); }; for (let j = 1; j < LEVELS; j++) { from(g[j - 1]); gl.setRenderTarget(g[j]); this.down.render(gl); } const keep = gl.autoClear; gl.autoClear = false; for (let j = LEVELS - 1; j > 0; j--) { from(g[j]); this.s.k.value = 0.86; gl.setRenderTarget(g[j - 1]); this.up.render(gl); } gl.autoClear = keep;
      u.glow.value = g[0].texture; u.power.value = mix(s.bloom, next?.bloom ?? s.bloom, e) * 0.5; u.k.value = k; u.side.value = s.side; u.calm.value = wide ? s.calm * (s.lean ?? 1) : 0; u.wash.value = this.still ? 0 : (s.wash ?? 0); u.t.value = this.still ? 0 : t; gl.setRenderTarget(null); this.film.render(gl);
    }; if (dt) this.timed(go); else go();
  }
  end() { this.over = true; [this.trial, this.main, this.gate, ...this.glow].forEach((r) => r?.dispose()); [this.film, this.bright, this.down, this.up].forEach((q) => { (q.material as T.Material).dispose(); q.dispose(); }); this.shots.forEach((s) => s?.scene.traverse((o) => { const m = o as T.Mesh; m.geometry?.dispose(); (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x?.dispose()); })); this.gl.dispose(); }
}
