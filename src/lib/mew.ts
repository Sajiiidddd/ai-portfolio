/* Kaju's voice, made on the spot with no recordings: a throat (a buzz with a throat's falling harmonics and a little breath), shaped by a mouth that opens and shuts (three resonances that slide as it does), and a purr (breath through the chest, pulsed twenty-odd times a second, in and out). A Persian's voice is a small one: soft, low for a cat, and never shouted. */

type Ctx = BaseAudioContext;
/** One sound she can make, as the film and the ship ask for it. */
export type Mew = 'purr' | 'long' | 'belly' | 'cross' | 'meow' | 'trill';

/** Values at even steps through a sound, from a few keyframes [fraction, value]; smooth in between. */
const curve = (keys: [number, number][], n = 96) => { const o = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1); let j = 1; while (j < keys.length - 1 && keys[j][0] < x) j++; const [x0, a] = keys[j - 1], [x1, b] = keys[j], k = Math.min(1, Math.max(0, (x - x0) / Math.max(1e-6, x1 - x0))); o[i] = a + (b - a) * k * k * (3 - 2 * k); } return o; };

export const catVoice = (ac: Ctx, out: AudioNode) => {
  let air: AudioBuffer | undefined, throat: PeriodicWave | undefined, pulse: PeriodicWave | undefined, purring: { g: GainNode; end: number } | undefined;
  const noise = () => { if (!air) { air = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = air.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } const s = ac.createBufferSource(); s.buffer = air; s.loop = true; s.loopStart = Math.random(); return s; };
  const filter = (type: BiquadFilterType, f: number, q = 1) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };

  /** A voiced sound of `len` seconds: pitch and mouth follow their keyframes, `open` is how wide the mouth gets, `rough` rolls an r through the start of it. */
  const voice = (at: number, len: number, o: { pitch: [number, number][]; open: number; vol: number; rough?: number; roughTill?: number; shape?: 'meow' | 'mrrp' }) => {
    if (!throat) { const n = 48, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) im[k] = Math.pow(k, -1.15); throat = ac.createPeriodicWave(re, im); }
    const t = at, end = t + len, buzz = ac.createOscillator(), wob = ac.createOscillator(), wobble = ac.createGain(); buzz.setPeriodicWave(throat); buzz.frequency.setValueCurveAtTime(curve(o.pitch), t, len);
    wob.frequency.value = 5.5 + Math.random() * 1.5; wobble.gain.value = o.pitch[0][1] * 0.012; wob.connect(wobble).connect(buzz.frequency); // a voice is never quite steady
    const src = ac.createGain(), breath = noise(), bg = ac.createGain(); bg.gain.value = 0.05; breath.connect(filter('highpass', 1800)).connect(bg).connect(src); buzz.connect(src);
    // the lips: shut for the m, open through the vowel, closing on the w
    const m = o.shape === 'mrrp', lips = filter('lowpass', 800, 0.7); lips.frequency.setValueCurveAtTime(curve(m ? [[0, 600], [0.5, 1400 * o.open + 600], [1, 900]] : [[0, 650], [0.16, 4200 * o.open + 900], [0.78, 3200 * o.open + 900], [1, 1300]]), t, len); src.connect(lips);
    // the mouth's three resonances, sliding from i to a to u
    const F: [number, number][][] = m ? [[[0, 650], [0.6, 900], [1, 800]], [[0, 1700], [0.6, 2100], [1, 1900]], [[0, 3500], [1, 3600]]] : [[[0, 650], [0.18, 900], [0.45, 700 + 700 * o.open], [0.8, 1000], [1, 700]], [[0, 1800], [0.18, 2600], [0.45, 2000], [0.8, 1500], [1, 1200]], [[0, 3600], [0.2, 3800], [0.5, 3500], [1, 3200]]];
    const mouth = ac.createGain(); [1, 0.75, 0.35].forEach((w, i) => { const b = filter('bandpass', 1000, i ? 5 : 3.5), g = ac.createGain(); b.frequency.setValueCurveAtTime(curve(F[i]), t, len); g.gain.value = w * (i ? 2 : 1.6); lips.connect(b).connect(g).connect(mouth); });
    // how loud, through the sound; with an r, a fast flutter on top for the first part of it
    const amp = ac.createGain(), env = ac.createGain(); env.gain.setValueCurveAtTime(curve(m ? [[0, 0], [0.12, 0.8], [0.7, 1], [1, 0]] : [[0, 0], [0.07, 0.25], [0.2, 1], [0.72, 0.85], [1, 0]]), t, len); mouth.connect(amp).connect(env);
    if (o.rough) { const r = ac.createOscillator(), rg = ac.createGain(), till = t + len * (o.roughTill ?? 1); r.frequency.value = 28 + Math.random() * 6; amp.gain.setValueAtTime(1 - o.rough / 2, t); amp.gain.setValueAtTime(1 - o.rough / 2, till - 0.04); amp.gain.linearRampToValueAtTime(1, till); rg.gain.setValueAtTime(o.rough / 2, t); rg.gain.setValueAtTime(o.rough / 2, till - 0.04); rg.gain.linearRampToValueAtTime(0, till); r.connect(rg).connect(amp.gain); r.start(t); r.stop(end + 0.05); }
    const v = ac.createGain(); v.gain.value = o.vol; env.connect(v).connect(out);
    for (const s of [buzz, wob, breath]) { s.start(t); s.stop(end + 0.05); }
  };

  /** A purr of `len` seconds: out on the breath, then in, a little faster and softer on the way in. A new one takes over from the last. */
  const purr = (at: number, len: number, vol = 1) => {
    if (purring && purring.end > at) { purring.g.gain.cancelScheduledValues(at); purring.g.gain.setTargetAtTime(0, at, 0.05); }
    if (!pulse) { const n = 4, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) re[k] = 1 - k / n; pulse = ac.createPeriodicWave(re, im); }
    const end = at + len, src = noise(), chest = filter('lowpass', 520, 0.9), body = filter('peaking', 170, 1.4), amp = ac.createGain(), beat = ac.createOscillator(), depth = ac.createGain(), env = ac.createGain(), g = ac.createGain();
    body.gain.value = 9; src.connect(chest).connect(body).connect(amp).connect(env).connect(g).connect(out);
    amp.gain.value = 0.22; beat.setPeriodicWave(pulse); depth.gain.value = 0.78; beat.connect(depth).connect(amp.gain);
    // breaths of about 1.4 s: out for 0.8, a catch, in for 0.55
    const K: [number, number][] = [[0, 0]], R: [number, number][] = [[0, 25]]; for (let s = 0; s < len; s += 1.4) { K.push([s + 0.08, 1], [s + 0.7, 0.85], [s + 0.8, 0.15], [s + 0.86, 0.55], [s + 1.3, 0.5], [s + 1.38, 0.1]); R.push([s + 0.05, 25], [s + 0.78, 24], [s + 0.84, 28], [s + 1.38, 28]); }
    const by = (k: [number, number][], cut: number): [number, number][] => { const o = k.filter(([x]) => x < len - cut); return [...o, [len, cut ? 0 : o[o.length - 1][1]] as [number, number]].map(([x, v]) => [x / len, v] as [number, number]); }; // and a slow fade at the end, wherever in a breath that comes
    env.gain.setValueCurveAtTime(curve(by(K, 0.3), Math.max(64, Math.round(len * 60))), at, len); beat.frequency.setValueCurveAtTime(curve(by(R, 0), Math.max(64, Math.round(len * 40))), at, len);
    g.gain.value = vol * 1.6; src.start(at); beat.start(at); src.stop(end + 0.05); beat.stop(end + 0.05); purring = { g, end };
  };

  return {
    ac,
    /** Says one thing, now. */
    say(what: Mew) {
      const t = ac.currentTime + 0.02;
      if (what === 'purr') purr(t, 1.6);
      else if (what === 'long') purr(t, 3);
      else if (what === 'trill') voice(t, 0.3, { pitch: [[0, 430], [0.7, 640], [1, 600]], open: 0.35, vol: 0.45, rough: 0.7, shape: 'mrrp' });
      else if (what === 'belly') { voice(t, 0.3, { pitch: [[0, 450], [0.7, 680], [1, 640]], open: 0.4, vol: 0.45, rough: 0.7, shape: 'mrrp' }); purr(t + 0.35, 2.8); }
      else if (what === 'meow') voice(t, 0.62, { pitch: [[0, 470], [0.35, 640], [0.75, 560], [1, 420]], open: 0.8, vol: 0.5 });
      else { if (purring && purring.end > t) { purring.g.gain.cancelScheduledValues(t); purring.g.gain.setTargetAtTime(0, t, 0.03); } voice(t, 0.78, { pitch: [[0, 330], [0.3, 420], [0.55, 590], [0.8, 520], [1, 330]], open: 1.1, vol: 0.7, rough: 0.8, roughTill: 0.32 }); }
    },
    /** Quiet, now: for when the sound goes off. */
    hush() { const t = ac.currentTime; if (purring && purring.end > t) { purring.g.gain.cancelScheduledValues(t); purring.g.gain.setTargetAtTime(0, t, 0.05); } },
  };
};
export type CatVoice = ReturnType<typeof catVoice>;
