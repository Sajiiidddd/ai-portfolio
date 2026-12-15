import * as T from 'three';
import { ADD, type Kit, type Post, type Shot, clamp, mix, rnd, set, shader, smooth } from './gear';
import { FIRE, SOFT } from './launch';
import { picture, rocket } from './models';

/** Pages are GAP apart; the camera stops at each with the page NEAR to the right of the middle. */
const W = 1.5, H = 1.94, GAP = 6.5, NEAR = 0.7, FIRST = 3.6;
/** The planet is R across once she is in orbit, and the launch site is the top of it, at SITE. */
const R = 34, SITE = new T.Vector3(0, -7, -16);
/** At lift-off she is S the size she was on the pad, standing at GROUND, on a planet K0 times as big; the camera stands where it stood on the pad. */
const S = 0.36, K0 = 24, GROUND = new T.Vector3(0, -2.6, 0);
/** The sun, just under the horizon at lift-off, and up by the time she is in orbit. */
const DAWN = new T.Vector3(1, -0.22, -0.3).normalize(), DAY = new T.Vector3(0.9, 0.35, -0.3).normalize();
const V = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), D = new T.Vector3(), E = new T.Vector3(), F = new T.Vector3();
/** One post, printed: what it is, its title large, when it was written, and grey lines for the rest. */
const print = (p: Post) => picture(1000, 1294, (c) => {
  c.fillStyle = '#f4f1ea'; c.fillRect(0, 0, 1000, 1294); c.textBaseline = 'alphabetic'; c.fillStyle = '#d9541a'; c.font = '600 30px Figtree, sans-serif'; c.fillText('WRITING', 80, 120);
  c.fillStyle = '#17181c'; c.font = '300 80px "Funnel Display", Figtree, sans-serif'; const words = p.title.split(' '), lines: string[] = []; let line = ''; for (const w of words) { const next = line ? `${line} ${w}` : w; if (c.measureText(next).width > 840 && line) { lines.push(line); line = w; } else line = next; } if (line) lines.push(line); if (lines.length > 5) { lines.length = 5; lines[4] = lines[4].replace(/\s*\S*$/, '…'); }
  lines.forEach((l, i) => c.fillText(l, 80, 230 + i * 90)); let y = 230 + lines.length * 90; c.fillStyle = 'rgba(23,24,28,.55)'; c.font = '400 32px Figtree, sans-serif'; if (p.meta) c.fillText(p.meta, 80, y + 20);
  // how the post opens, in its own words, then grey lines for the rest
  if (p.line) { c.font = 'italic 400 40px Figtree, sans-serif'; const ws = p.line.split(' '), ls: string[] = []; let l = ''; for (const w of ws) { const n = l ? `${l} ${w}` : w; if (c.measureText(n).width > 800 && l) { ls.push(l); l = w; } else l = n; } if (l) ls.push(l); if (ls.length > 6) { ls.length = 6; ls[5] = ls[5].replace(/\s*\S*$/, '…'); } c.fillStyle = '#d9541a'; c.fillRect(80, y + 76, 6, ls.length * 54 - 10); c.fillStyle = 'rgba(23,24,28,.82)'; ls.forEach((t, i) => c.fillText(t, 110, y + 114 + i * 54)); y += ls.length * 54 + 40; }
  c.fillStyle = 'rgba(23,24,28,.16)'; for (let k = y + 90, i = 0; k < 1110; k += 40, i++) c.fillRect(80, k, (i % 5 === 4 ? 460 : 840) - ((i * 53) % 90), 15); c.fillStyle = '#17181c'; c.font = '600 34px Figtree, sans-serif'; c.fillText(p.slug ? 'Read the post →' : 'See every post →', 80, 1200);
});
/** Land, sea, cloud and the lights of towns, with finer and finer detail that only appears once it is bigger than a pixel; the glow of the engines on the ground; and the air at the rim. */
const EARTH = `varying vec3 vN,vP,vL; uniform vec3 l,pad; uniform float burn,glow,t,air,hd;
  float vn(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*f*(f*(f*6.-15.)+10.); return mix(mix(hh(i),hh(i+vec2(1.,0.)),f.x),mix(hh(i+vec2(0.,1.)),hh(i+vec2(1.,1.)),f.x),f.y);}
  float fr(vec2 p){float a=.5,s=0.; for(int i=0;i<5;i++){s+=a*vn(p); p=mat2(.8,-.6,.6,.8)*p*2.03+17.1; a*=.5;} return s/.97;}
  float lay(vec2 q,float f,float px){q=mat2(.8,-.6,.6,.8)*q+f*.013; return (fr(q*f)-.5)*smoothstep(.7,.2,px*f);}
  void main(){
    vec3 n=normalize(vN),v=normalize(cameraPosition-vP),m=normalize(vL); float px=length(fwidth(m.xz))+1e-6;
    float h=fr(m.xz*7.+m.y*2.3+(fr(m.xz*4.+2.)-.5)*.8)-.5+lay(m.xz+3.1,40.,px)*.3+lay(m.xz+7.7,260.,px)*.14+lay(m.xz+1.3,1600.,px)*.06+.3*exp(-dot(m.xz,m.xz)*900.);
    float sea=smoothstep(.03,-.03,h); vec3 alb=mix(mix(vec3(.045,.075,.035),vec3(.13,.11,.07),smoothstep(.02,.3,h)),vec3(.008,.025,.065),sea);
    float cl=smoothstep(.56,.82,fr(m.xz*11.+vec2(t*.004,0.)+5.)+lay(m.xz+2.,70.,px)*.35); alb=mix(alb,vec3(.7,.72,.75),cl*.8);
    float d=dot(n,l),day=max(0.,d); vec3 c=alb*day*2.4+vec3(1.,.85,.6)*pow(max(0.,dot(n,normalize(l+v))),90.)*sea*(1.-cl)*day*2.;
    float pop=smoothstep(.55,.78,fr(m.xz*30.+9.))*(1.-sea)*(1.-cl*.7),dots=smoothstep(.88,.99,vn(m.xz*2400.))*smoothstep(.5,.15,px*2400.); c+=vec3(1.,.42,.1)*pop*smoothstep(.06,-.14,d)*(.1+dots*4.);
    c+=vec3(1.,.38,.1)*burn*exp(-dot(vP-pad,vP-pad)/(glow*glow))*2.5;
    float f=pow(1.-max(0.,dot(n,v)),4.)*air; c+=vec3(.3,.55,1.)*f*(.25+max(0.,d+.3))*1.35+vec3(1.,.35,.08)*f*smoothstep(.3,0.,abs(d))*.35;
    // close to the ground, the air between: dark blue, warmer towards where the sun is coming up
    float fog=(1.-exp(-length(cameraPosition-vP)/hd))*(1.-air); c=mix(c,vec3(.03,.06,.15)+vec3(.45,.16,.04)*pow(max(0.,dot(normalize(vec3(-v.x,0.,-v.z)),normalize(vec3(l.x,0.,l.z)))),4.),fog);
    gl_FragColor=vec4(c,1.);}`;

/* ===== Writing, in orbit. She lifts off the ground where the pad was, the ground falls away and curves into a planet as the sun comes up, and she turns into orbit, where the latest posts drift past as pages. Then she goes on alone. ===== */
export class Orbit implements Shot {
  scene: T.Scene; bloom = 0.4; side = 1; calm = 0.86; lean = 1; next = 0.9; over = 0; load: Promise<void>; private posts: Post[] = []; private pages: T.Mesh[] = []; private ship = rocket(true); private fire: T.Mesh[] = []; private fu = { t: { value: 0 }, k: { value: 1 } }; private cloud: T.InstancedMesh; private bits: { p: T.Vector3; r: T.Vector3; s: number }[] = []; private o = new T.Object3D(); private stars: T.Points; private world = new T.Group(); private sun = new T.DirectionalLight('#ffe4c4', 2.4); private under = new T.PointLight('#ff9a4a', 0, 5, 1.6); private look = new T.Vector3();
  private e = { l: { value: DAWN.clone() }, pad: { value: new T.Vector3() }, burn: { value: 1 }, glow: { value: 1 }, t: { value: 0 }, air: { value: 0 }, hd: { value: 26 } }; private sky: T.Mesh; private su = { l: this.e.l, k: { value: 1 } }; private trail: T.Mesh; private tu = { a: { value: new T.Vector3() }, b: { value: new T.Vector3() }, c: { value: new T.Vector3() }, w0: { value: 1 }, w1: { value: 0.2 }, k: { value: 0 }, t: { value: 0 } };
  constructor(private kit: Kit) {
    const s = (this.scene = set(kit, 0.22)), q = rnd(41); this.posts = [...kit.posts.slice(0, 3), { slug: '', title: 'Everything I have written', meta: '' }];
    // the sky over the launch site, which goes dark as she climbs out of it, and the stars
    this.sky = new T.Mesh(new T.SphereGeometry(50, 48, 24), shader('varying vec3 vD; void main(){vD=position; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}', 'varying vec3 vD; uniform vec3 l; uniform float k; void main(){vec3 d=normalize(vD); float e=d.y,hz=exp(-max(e+.03,0.)*7.),sw=pow(max(0.,dot(normalize(d.xz+1e-4),normalize(l.xz+1e-4))),5.); vec3 c=vec3(.03,.08,.22)*hz+vec3(1.,.36,.08)*hz*hz*sw*1.4+vec3(.01,.02,.06)*exp(-max(e,0.)*2.); gl_FragColor=vec4(c*k,1.);}', this.su, { ...ADD, side: T.BackSide, depthTest: false })); this.sky.renderOrder = -1; this.sky.frustumCulled = false; s.add(this.sky);
    const n = kit.small ? 900 : 1800, star = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = q() * 6.283, b = Math.acos(q() * 2 - 1), r = 70; star.set([Math.sin(b) * Math.cos(a) * r, Math.cos(b) * r * 0.7 + 8, -Math.abs(Math.sin(b) * Math.sin(a)) * r], i * 3); } const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(star, 3)); this.stars = new T.Points(sg, new T.PointsMaterial({ color: '#aab3c6', size: 0.16, sizeAttenuation: true, depthWrite: false })); s.add(this.stars);
    // the planet, with the launch site at its top; it is scaled about that point, so the ground she leaves becomes the planet below
    const planet = new T.Mesh(new T.SphereGeometry(R, 160, 80), shader('varying vec3 vN,vP,vL; void main(){vL=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}', EARTH, this.e)), air = new T.Mesh(new T.SphereGeometry(R * 1.041, 96, 48), shader('varying vec3 vN,vP; void main(){vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w;}', 'varying vec3 vN,vP; uniform vec3 l; void main(){vec3 n=normalize(vN),v=normalize(cameraPosition-vP); float f=pow(max(0.,dot(n,v)),5.); gl_FragColor=vec4(vec3(.35,.6,1.)*f*(.35+max(0.,dot(n,l)+.4))*.9,1.);}', { l: this.e.l }, { ...ADD, side: T.BackSide }));
    planet.frustumCulled = air.frustumCulled = false; this.world.add(planet, air); s.add(this.world);
    // the trail she leaves, from the ground up to her engines: smoke low down, fire at the top
    this.trail = new T.Mesh(new T.PlaneGeometry(1, 2, 96, 1).translate(0.5, 0, 0), shader('uniform vec3 a,b,c; uniform float w0,w1; varying vec2 vQ; void main(){float s=position.x; vec3 p=mix(mix(a,b,s),mix(b,c,s),s),d=normalize(mix(b-a,c-b,s)+1e-5),v=normalize(cameraPosition-p),x=normalize(cross(d,v)+1e-5); p+=x*position.y*mix(w0,w1,pow(s,.5)); vQ=vec2(s,position.y); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', 'varying vec2 vQ; uniform float t,k; void main(){float s=vQ.x,e=1.-vQ.y*vQ.y,f=fbm(vec2(s*24.-t*1.5,vQ.y*1.7+s*3.)),a=smoothstep(.15,.75,e*(.55+f*.9))*k; vec3 c=mix(vec3(.55,.56,.6)*(.35+.65*smoothstep(0.,.4,s))*.45,vec3(1.,.42,.1)*2.2,smoothstep(.82,1.,s)); gl_FragColor=vec4(c*a,1.);}', this.tu, { ...ADD, side: T.DoubleSide })); this.trail.frustumCulled = false; this.trail.renderOrder = 1; s.add(this.trail);
    // her, exactly as she left the pad, with the same three flames
    const ship = this.ship.group; ship.scale.setScalar(S); const g = new T.CylinderGeometry(0.34, 0.06, 3.4, 48, 24, true); g.translate(0, -1.7, 0); this.ship.bells.forEach((b, i) => { const m = new T.Mesh(g, shader(SOFT, FIRE, { ...this.fu, o: { value: i * 7 } }, { ...ADD, side: T.DoubleSide })); m.position.set(b.x, b.y - 0.3, b.z); this.fire.push(m); ship.add(m); }); s.add(ship, this.under);
    // loose sheets drifting in orbit, and the pages that are posts
    const m = kit.small ? 70 : 150, end = FIRST + GAP * (this.posts.length - 1) + 16; this.cloud = new T.InstancedMesh(new T.PlaneGeometry(0.4, 0.52), new T.MeshStandardMaterial({ color: '#a8a296', roughness: 0.92, side: T.DoubleSide }), m); this.cloud.frustumCulled = false; s.add(this.cloud);
    for (let i = 0; i < m; i++) { const far = q(); this.bits.push({ p: new T.Vector3(-8 + q() * (end + 8), -2.5 + q() * 8, mix(-3, -18, Math.pow(far, 0.8))), r: new T.Vector3(q() * 6.3, q() * 6.3, q() * 6.3), s: q() }); }
    const pg = new T.PlaneGeometry(W, H, 16, 1), pa = pg.attributes.position; for (let i = 0; i < pa.count; i++) pa.setZ(i, Math.sin(((pa.getX(i) / W) + 0.5) * Math.PI) * 0.07); pg.computeVertexNormals();
    this.posts.forEach(() => { const p = new T.Mesh(pg, new T.MeshBasicMaterial({ color: new T.Color(0.84, 0.83, 0.8), side: T.DoubleSide, toneMapped: false, transparent: true })); this.pages.push(p); s.add(p); });
    this.sun.position.set(9, 5, 7); s.add(this.sun, this.sun.target);
    this.load = (async () => { try { await Promise.all(['300 80px "Funnel Display"', '400 32px Figtree', '600 34px Figtree'].map((f) => document.fonts.load(f))); } catch { /* the pages print in whatever face is there */ } this.posts.forEach((p, i) => { (this.pages[i].material as T.MeshBasicMaterial).map = print(p); (this.pages[i].material as T.MeshBasicMaterial).needsUpdate = true; }); })();
  }
  /** How far along the camera is: once she is in orbit it moves from one page to the next, and slows down at each so it can be read. */
  private along(p: number) { const n = this.posts.length; let x = 0; for (let i = 0; i < n; i++) { const m = 0.36 + i * (0.4 / Math.max(1, n - 0.4)); x += smooth(m - 0.1, m - 0.02, p) * (i ? GAP : FIRST); } return x + smooth(0.72, 1, p) * 6; }
  frame(cam: T.PerspectiveCamera, t: number, dt: number, p: number, wide: boolean, ratio = 1.2) {
    this.over = smooth(0.93, 1, p); const { mouse } = this.kit, cx = this.along(p), u = clamp(p / 0.26), leave = smooth(0.74, 1, p), go = leave * leave, mx = mouse.x, ship = this.ship.group, o = this.o, f = wide ? 1 : Math.max(1.3, 1.05 / cam.aspect), Z = wide ? 11.6 : 19;
    this.fu.t.value = this.e.t.value = this.tu.t.value = t; this.calm = mix(0.3, 0.86, smooth(0.7, 1, u)); this.e.air.value = smooth(0.05, 0.45, u);
    // until the hand-over is done she does exactly what she did on the pad, a third the size; after it she climbs, and the ground falls away beneath her
    const bp = p < 0 ? 1 + p / ratio : 1, up = Math.pow(clamp((bp - 0.845) / 0.155), 2) * 5.4, fly = smooth(0.84, 1, bp), e = smooth(0, 0.9, u), k = Math.pow(K0, 1 - e);
    const site = A.set(mix(GROUND.x, SITE.x + cx * 0.85, e), mix(GROUND.y, SITE.y, e), mix(GROUND.z, SITE.z, e)); this.world.scale.setScalar(k); this.world.position.set(site.x, site.y - R * k, site.z);
    this.e.l.value.copy(DAWN).lerp(DAY, smooth(0.1, 0.9, u)).normalize(); this.e.pad.value.copy(site); this.e.glow.value = S * 4 * (k / K0); this.e.burn.value = 1 - smooth(0, 0.35, u);
    const base = B; if (p < 0) base.copy(GROUND).add(V.set(0, S * up, 0)); else { const v = 1 - (1 - u) * (1 - u), p0 = V.copy(GROUND).add(C.set(0, S * 5.4, 0)), p1 = C.copy(p0).add(D.set(0, 1.3, 0)), p2 = D.set(cx + 1.6, 4, -6); base.copy(p0).multiplyScalar((1 - v) * (1 - v)).add(p1.multiplyScalar(2 * v * (1 - v))).add(p2.multiplyScalar(v * v)); }
    const turn = smooth(0.25, 0.85, u), settled = smooth(0.8, 1, u); ship.position.set(base.x + go * 10, base.y + Math.sin(t * 0.7) * 0.06 * settled + go * 4, base.z - go * 40); ship.rotation.set(0.12 * turn, mix(-0.42 + mx * 0.1, -0.35, turn), -Math.PI / 2 * turn + Math.sin(t * 0.5) * 0.02 * turn);
    this.fu.k.value = (0.92 + Math.sin(t * 37) * 0.08) * mix(1, 0.6, settled) * (1 + go); this.fire.forEach((m) => m.scale.set(1, p < 0 ? 0.55 + up * 0.14 : mix(1.31, 1.5, u), 1)); this.under.position.copy(base).add(V.set(0, S * 0.5, S * 0.4)); this.under.intensity = 6 * (1 - smooth(0, 0.3, u));
    this.scene.environmentIntensity = mix(0.8, 0.22, smooth(0, 0.5, u)); this.sun.intensity = mix(0.5, 2.4, smooth(0.2, 0.9, u)); this.su.k.value = 1 - smooth(0.05, 0.5, u);
    // the trail: up off the ground, bending over to her engines
    const tail = C.set(0, -S * 0.3, 0).applyEuler(ship.rotation).add(ship.position), rise = site.distanceTo(tail); this.tu.a.value.copy(site); this.tu.b.value.copy(site).add(V.set(0, rise * 0.55, 0)); this.tu.c.value.copy(tail); this.tu.w0.value = mix(S * 1.8, 0.15, e); this.tu.w1.value = S * 0.45; this.tu.k.value = smooth(-0.12, 0, p) * (1 - smooth(0.75, 1, u)); this.trail.visible = this.tu.k.value > 0.01;
    this.stars.position.x = cx * 0.97;
    const sheets = smooth(0.6, 1, u); this.cloud.visible = sheets > 0.01; if (this.cloud.visible) { this.bits.forEach((b, i) => { o.position.set(b.p.x + Math.sin(t * 0.05 + b.s * 9) * 0.5, b.p.y + Math.sin(t * 0.21 + b.s * 30) * 0.12, b.p.z); o.rotation.set(b.r.x + t * 0.11 * (b.s - 0.5), b.r.y + t * 0.07, b.r.z + t * 0.05 * b.s); o.scale.setScalar((0.7 + b.s * 0.6) * sheets); o.updateMatrix(); this.cloud.setMatrixAt(i, o.matrix); }); this.cloud.instanceMatrix.needsUpdate = true; }
    this.pages.forEach((pg, i) => { const x = FIRST + i * GAP + NEAR, w = Math.sin(t * 0.4 + i * 2), mat = pg.material as T.MeshBasicMaterial; pg.position.set(x + Math.sin(t * 0.3 + i) * 0.05, 0.35 + w * 0.06 + (i % 2) * 0.25, 2.7 - (i % 2) * 0.5); pg.rotation.set(0.05 + w * 0.03, -0.32 + mouse.x * 0.12, 0.05 * Math.sin(t * 0.25 + i)); const k = smooth(-2.2, -0.4, x - cx) * smooth(0.7, 0.95, u) * (1 - smooth(0.74, 0.84, p)); mat.opacity = k * k; pg.visible = mat.opacity > 0.002 && !!mat.map; });
    // the camera: where it stood on the pad, then up above her looking down at the ground she has left, then round beside her in orbit; at the end it lets her go and looks back down at the planet
    const cam0 = C.copy(GROUND).add(V.set((-0.8 + mx * 0.2) * S, 1.1 * S, Z * S)), look0 = D.copy(GROUND).add(V.set(-0.5 * S, (2.8 + 0.22 * up * (1 - 0.2 * fly)) * S, 0)); cam.fov = 38;
    if (p < 0) { cam.position.copy(cam0); cam.lookAt(look0); }
    else {
      const a = smooth(0, 0.22, u), b = smooth(0.12, 0.55, u), c = smooth(0.55, 1, u), mid = E.set(0, S * 3.2, 0).applyEuler(ship.rotation).add(ship.position);
      cam.position.copy(cam0).lerp(V.copy(cam0).setY(cam0.y + 0.6), a).lerp(V.copy(mid).add(F.set(-2, 4, 6).multiplyScalar(wide ? 1 : 1.6)), b).lerp(V.set(cx + mx * 0.3, mix(0.45, 1.5, leave) + mouse.y * 0.15, mix(9, 10.5, leave) * f), c);
      this.look.copy(look0).lerp(mid, a).lerp(V.copy(mid).lerp(this.tu.a.value, 0.35), b).lerp(V.set(cx + (wide ? 0.6 : 1.2), mix(0.3, -1.1, leave), 0), c); cam.lookAt(this.look);
    }
    this.sky.position.copy(cam.position);
  }
  tap(ray: T.Raycaster) { const hit = ray.intersectObjects(this.pages.filter((p) => p.visible))[0]; if (!hit) return; const post = this.posts[this.pages.indexOf(hit.object as T.Mesh)]; this.kit.go(post.slug ? `/blogs/${post.slug}` : '/blogs'); }
}
