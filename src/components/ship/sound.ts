/* Sound is made on the spot, no audio files. It stays silent until the visitor turns it on. */
let ac: AudioContext | null = null, out: GainNode | null = null, on = false, rumble: { g: GainNode; f: BiquadFilterNode } | null = null;

const beep = (f0: number, f1: number, len: number, type: OscillatorType = 'square', vol = 0.1, delay = 0) => {
  if (!on || !ac || !out) return; const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.02);
};
const noise = () => { const b = ac!.createBuffer(1, ac!.sampleRate * 2, ac!.sampleRate), d = b.getChannelData(0); let v = 0; for (let i = 0; i < d.length; i++) { v = v * 0.97 + (Math.random() * 2 - 1) * 0.3; d[i] = v; } return b; };

/* The ship's radio: a slow four-chord loop with a melody that is never quite the same twice. */
const CHORDS = [[45, 60, 64, 67, 71], [41, 57, 60, 64, 67], [48, 60, 64, 67, 74], [43, 59, 62, 66, 69]], hz = (n: number) => 440 * Math.pow(2, (n - 69) / 12);
let band: { gain: GainNode; soft: BiquadFilterNode } | null = null, next = 0, beat = 0, clock: ReturnType<typeof setInterval> | undefined, last = 0;
const note = (n: number, at: number, len: number, type: OscillatorType, vol: number) => { const o = ac!.createOscillator(), g = ac!.createGain(); o.type = type; o.frequency.value = hz(n); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + len); o.connect(g).connect(band!.soft); o.start(at); o.stop(at + len + 0.05); };
const play = () => {
  if (!ac || !out) return;
  if (!band) { const gain = ac.createGain(), soft = ac.createBiquadFilter(), echo = ac.createDelay(1), back = ac.createGain(); gain.gain.value = 0.3; soft.type = 'lowpass'; soft.frequency.value = 1500; echo.delayTime.value = 0.39; back.gain.value = 0.34; soft.connect(gain).connect(out); soft.connect(echo); echo.connect(back).connect(echo); back.connect(gain); band = { gain, soft }; }
  clearInterval(clock); next = ac.currentTime + 0.6; beat = 0;
  clock = setInterval(() => {
    if (!ac || ac.state !== 'running') return; if (next < ac.currentTime) next = ac.currentTime + 0.05;
    while (next < ac.currentTime + 0.3) {
      const c = CHORDS[Math.floor(beat / 16) % 4], k = beat % 16; if (k === 0 || k === 10) note(c[0], next, 1.5, 'triangle', 0.5);
      if (k % 2 === 0 || Math.random() < 0.2) { last = Math.max(1, Math.min(4, last + Math.floor(Math.random() * 3) - 1)); if (Math.random() < 0.78) note(c[last] + (Math.random() < 0.22 ? 12 : 0), next, 0.5, 'square', 0.07); }
      if (k === 0) c.slice(1, 4).forEach((n) => note(n, next, 2.6, 'sine', 0.1)); beat++; next += 0.195;
    }
  }, 90);
};

export const sound = {
  set(v: boolean) {
    on = v; if (v && !ac) { ac = new AudioContext(); out = ac.createGain(); out.gain.value = 0.5; out.connect(ac.destination); }
    if (v) { void ac!.resume(); this.ding(); play(); } else { clearInterval(clock); if (rumble) rumble.g.gain.value = 0; }
  },
  step(n: number) { beep(n % 2 ? 150 : 120, 70, 0.05, 'triangle', 0.16); },
  ding() { beep(880, 880, 0.18, 'sine', 0.12); beep(1318, 1318, 0.3, 'sine', 0.1, 0.1); },
  hi(name: string) { const p = 420 + ((name.charCodeAt(0) * 53 + name.length * 91) % 420); beep(p, p * 1.5, 0.07, 'square', 0.05); beep(p * 1.25, p * 1.9, 0.09, 'square', 0.05, 0.09); },
  grab() { beep(500, 1250, 0.16, 'square', 0.06); },
  drop() { beep(300, 60, 0.16, 'triangle', 0.2); },
  use() { beep(330, 330, 0.06, 'square', 0.06); beep(495, 495, 0.06, 'square', 0.06, 0.07); beep(660, 660, 0.12, 'square', 0.06, 0.14); },
  jump() { beep(220, 520, 0.14, 'square', 0.05); },
  count() { beep(440, 440, 0.16, 'square', 0.09); },
  zap() { beep(900, 180, 0.1, 'square', 0.03); },
  purr() { for (let i = 0; i < 9; i++) beep(58, 46, 0.07, 'sawtooth', 0.05, i * 0.085); },
  /** The lights coming on: a relay clacks, then a hum climbs. */
  power() { beep(90, 60, 0.05, 'square', 0.1); beep(130, 70, 0.05, 'square', 0.08, 0.14); beep(70, 180, 0.5, 'sawtooth', 0.025, 0.2); },
  /** The engines: 0 is off, 1 is full thrust. */
  engines(p: number) {
    if (!ac || !out || (!on && !rumble)) return;
    if (!rumble) { const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); s.buffer = noise(); s.loop = true; f.type = 'lowpass'; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(); rumble = { g, f }; }
    rumble.g.gain.setTargetAtTime(on ? p * 1.1 : 0, ac.currentTime, 0.08); rumble.f.frequency.setTargetAtTime(90 + p * 620, ac.currentTime, 0.1);
  },
};
