import { type Co, type Ctx, K, blip, glow, hop, line, r, text, wait, walk } from './px';
import { Scene, lamp, light, room, wall } from './scene';
import { cut } from './view';

/* ===== The bridge: one long window over the desert. The crew flies from here, and answers visitors' questions. ===== */
export class Bridge extends Scene {
  mode: 'idle' | 'think' | 'talk' = 'idle';
  private kube = blip('Kube', 120, 106, { hat: 'cap' }); private echo = blip('Echo', 66, 120, { dir: -1, pose: 'type', hat: 'phones' }); private bit = blip('Bit', 176, 120, { pose: 'type' }); private hugo = blip('Hugo', 100, 120); private visio = blip('Visio', -60, 120, { pose: 'reach', dir: -1 });
  constructor() {
    super(128); this.ambient = '#8488bc'; this.blips = [this.kube, this.echo, this.bit, this.hugo, this.visio]; this.nap = { x: 212, z: 26 }; // on the console, naturally
    const { hugo, kube, visio } = this, s = this; // eslint-disable-line @typescript-eslint/no-this-alias -- generators cannot be arrow functions
    this.stroll(hugo, () => Math.max(-s.ext + 20, -150), () => 224, 40);
    this.run((function* (): Co { for (;;) { yield* wait(3 + Math.random() * 4); kube.dir = kube.dir > 0 ? -1 : 1; if (Math.random() < 0.3) yield* hop(kube, 1, 4); } })());
    this.run((function* (): Co { for (;;) { visio.pose = 'reach'; visio.dir = -1; yield* wait(5); visio.pose = 'down'; yield* walk(visio, visio.x + 18, 30); yield* wait(1.5); yield* walk(visio, visio.x - 18, 30); } })());
  }
  paint(c: Ctx) {
    const L = -room.ext, T = -room.up; wall(c, 240, 128, '#1f4b58', '#13323d', '#2d6473'); this.blips = this.blips.filter((b) => b !== this.visio); if (room.ext > 90) { this.visio.x = L + 62; this.blips.push(this.visio); }
    // the window: a frame with struts, and a view painted once
    const x = L + 10, y = T + 20, w = 230 - x, h = 72 - y; room.wins.push({ ...cut(c, { x, y, w, h }), strut: 58 });
    for (let k = x + 20; k < x + w; k += 64) light(k, y + h * 0.62, 70, '#ff9d6b'); light(120, 108, 60, '#e8c79a'); light(30, 104, 48, '#7fc8c0'); light(206, 104, 48, '#7fc8c0');
    const desk = (X: number, flip: boolean) => { r(c, X, 94, 50, 26, K.ink); r(c, X + 1, 96, 48, 23, '#8c3a2c'); r(c, X + 1, 96, 48, 2, '#c45a42'); r(c, X + 4, 84, 42, 12, K.ink); r(c, X + 5, 85, 40, 10, '#0d2730'); r(c, X + 1, 112, 48, 7, '#6b2a20'); r(c, flip ? X + 44 : X + 2, 100, 4, 10, '#6b2a20'); };
    desk(8, false); desk(184, true); for (let X = -54; X > L + 84; X -= 58) desk(X, false);
    r(c, 90, 106, 60, 14, K.ink); r(c, 91, 107, 58, 12, '#2b5d6b'); r(c, 91, 107, 58, 1, '#6cb1bd'); for (let i = 0; i < 5; i++) r(c, 96 + i * 11, 112, 6, 2, K.amber);
    if (room.ext > 90) { const X = L + 14, Y = 120; line(c, X + 30, Y - 2, X + 22, Y - 18, K.ink, 2); line(c, X + 12, Y - 2, X + 22, Y - 18, K.ink, 2); line(c, X - 2, Y - 44, X + 38, Y - 14, K.ink, 9); line(c, X - 1, Y - 43, X + 38, Y - 14, '#d98a2b', 7); line(c, X, Y - 43, X + 38, Y - 15, '#ffcf7a', 2); line(c, X - 4, Y - 47, X + 3, Y - 42, K.ink, 11); line(c, X - 3, Y - 46, X + 3, Y - 42, K.bone, 9); }
    if (room.up > 30) for (const X of [40, 200]) lamp(c, X, T + 4 + room.up - room.up, K.amber, 60);
  }
  shine(c: Ctx) {
    if (this.mode !== 'idle') {
      const X = 60, Y = 20; r(c, X, Y, 120, 46, 'rgba(6,20,26,.86)'); for (let i = 0; i < 28; i++) { const a = this.mode === 'talk' ? 4 + Math.abs(Math.sin(this.t * 9 + i * 0.9)) * 14 : 2 + (Math.floor(this.t * 14) % 28 === i ? 12 : 0); r(c, X + 5 + i * 4, Y + 23 - a, 2, a * 2, this.mode === 'talk' ? K.amber : '#5fd0d0'); }
    }
    for (let i = 0; i < 18; i++) { const on = Math.sin(this.t * (1.5 + (i % 5)) + i * 2) > 0.2, q = (i % 9) * 4 + (i < 9 ? 15 : 191); r(c, q, 88 + (i % 2) * 4, 2, 1, on ? [K.amber, K.teal, K.red][i % 3] : '#1c4048'); }
    for (let X = -54, k = 0; X > -this.ext + 84; X -= 58, k++) for (let i = 0; i < 9; i++) r(c, X + 7 + i * 4, 88 + (i % 2) * 4, 2, 1, Math.sin(this.t * (1.2 + ((i + k) % 5)) + i) > 0.1 ? [K.teal, K.amber, K.green][(i + k) % 3] : '#1c4048');
  }
  draw(c: Ctx) {
    const now = new Date(Date.now() + 5.5 * 3600e3), hh = String(now.getUTCHours()).padStart(2, '0'), mm = String(now.getUTCMinutes()).padStart(2, '0'); r(c, 99, 78, 42, 12, K.ink); r(c, 100, 79, 40, 10, '#0c1f27'); text(c, `PUNE`, 103, 82, '#5fb3b8'); text(c, `${hh}${Math.floor(this.t) % 2 ? ':' : ' '}${mm}`, 121, 82, K.amber); glow(c, 120, 84, 14, '#ffc04d', 0.2);
    const busy = this.mode !== 'idle'; this.echo.mood = busy ? 'effort' : 'ok'; this.kube.pose = this.mode === 'talk' ? 'reach' : 'down';
  }
}
