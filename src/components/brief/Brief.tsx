'use client';

import Image from 'next/image';
import Link from 'next/link';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { EMAIL, F1_LIVE, FUEL, GH, JOBS, LINKEDIN, RESUME } from '@/components/ship/data';
import { blip, drawBlip } from '@/components/ship/px';
import { type CatVoice, catVoice } from '@/lib/mew';
import type { Post } from './gear';
import { ALIAS, CERTS, LEARNING, PAPER, STORIES, type Story, TOOLKIT, usedIn } from './stories';

const Out = ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => <a href={href} target="_blank" rel="noopener" className={className}>{children}</a>;
const MOODS = ['Overwhelmed', 'Rage', 'Grief', 'Lonely'];
const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/** Where each set is held for visitors who ask for less motion, and when each job docks in the last one. */
const HELD = [0, 0.5, 0.87, 0.7, 0.45, 0.6, 0.58, 0.45, 0.62, 0.5, 0.5, 0.55, 0.76, 0.38, 1], SETS = HELD.length, DOCK = [0.07, 0.17, 0.27, 0.37, 0.47];
/** The chapters of the film, for the bar along the top: where each starts, and its name. */
const CHAPTERS: [string, string][] = [['start', 'Start'], ['work', 'Zenius'], ['samiksha', 'SAMIKSHA'], ['zendesk', 'Zendesk'], ['f1', 'F1'], ['picasso', 'Picasso'], ['fashion', 'Fashion search'], ['lipnet', 'LipNet'], ['stocks', 'Stocks'], ['medlink', 'MedLink'], ['invaders', 'Space Invaders'], ['research', 'Research'], ['experience', 'Where I’ve worked'], ['writing', 'Writing'], ['contact', 'Contact'], ['after', 'After hours']];
/** What is open over the film: one project's whole story, or the whole toolkit with one word in it picked out. */
type Open = { kind: 'story'; s: Story } | { kind: 'kit'; at?: string } | null;
/** The stretch of page a set plays over: from `a` to `b`, with points inside it that must land on an exact moment. */
interface Span { i: number; a: number; b: number; at: [number, number][] }

/** The painter's voice, using whatever the visitor's own device speaks with. Off until asked for. */
const say = (text: string, v: { on: boolean; mood: number }) => { if (!v.on || !('speechSynthesis' in window)) return; const u = new SpeechSynthesisUtterance(text.replace('RAGE', 'rage').replace('Aaargh', 'Argh')), [pitch, rate] = [[1.6, 1.15], [0.9, 1.15], [1.15, 0.78], [1.5, 0.86]][v.mood]; u.lang = 'en-GB'; u.pitch = pitch; u.rate = rate; speechSynthesis.cancel(); speechSynthesis.speak(u); };
/** Kaju's voice: cat sounds made on the spot, and only once the visitor has turned the sound on (the browser starts no sound before a click anyway). */
let ears: CatVoice | undefined;
const hearing = (on: boolean) => { if (!on) return ears?.hush(); if (!ears) { const ac = new AudioContext(), g = ac.createGain(); g.gain.value = 0.8; g.connect(ac.destination); ears = catVoice(ac, g); } void (ears.ac as AudioContext).resume(); };

/** One project: its set plays behind, and its words stay put while it does. Scrolling tells its story in the same place, from the short version through its four chapters; the whole story, with the proof, is a click away. */
const Scene = ({ n, id, left, title, story, lead, tell, children }: { n: number; id?: string; left?: boolean; title: string; story: string; lead: ReactNode; tell: (id: string) => void; children?: ReactNode }) => {
  const steps: [string, ReactNode][] = [['In short', lead], ...(STORIES.find((x) => x.id === story)?.parts ?? []).map(([h, t]): [string, ReactNode] => [h, <p key={h}>{t}</p>])];
  return (
    <section data-set={n} id={id ?? story} className={`scene s${n}${left ? ' swap' : ''}`}><div className="say"><h2>{title}</h2>
      <div className="tale" data-ch="0">
        <ol className="steps" aria-label="This story, step by step">{steps.map(([h], k) => <li key={h}><button type="button" data-k={k} aria-current={k ? undefined : 'step'}><i aria-hidden="true" /><span>{h}</span></button></li>)}</ol>
        <div className="slot">{steps.map(([h, body], k) => <div key={h} className="step" data-k={k}>{body}</div>)}</div>
      </div>
      {children}<p className="more"><button type="button" onClick={() => tell(story)}>The full story</button></p></div></section>
  );
};

/** The long version of one project, over the film: four short chapters on the left, the evidence on the right, and the projects either side of it at the foot. */
const Panel = ({ story, shut, tell, kit }: { story: Story; shut: () => void; tell: (id: string) => void; kit: (at: string) => void }) => {
  const i = STORIES.indexOf(story), [back, on] = [STORIES[(i + STORIES.length - 1) % STORIES.length], STORIES[(i + 1) % STORIES.length]];
  return (
    <article>
      <header><p className="kind">{story.kind} · {story.when}</p><h2 id="story-name">{story.name}</h2><button type="button" className="shut" onClick={shut}>Close</button></header>
      <div className="cols">
        <ol className="parts">{story.parts.map(([h, t], k) => <li key={h}><em>{String(k + 1).padStart(2, '0')}</em><h3>{h}</h3><p>{t}</p></li>)}</ol>
        <aside className="proof" aria-label="The proof">
          {story.video ? <video src={story.video} poster={story.poster} controls muted autoPlay loop playsInline preload="metadata" aria-label={`${story.name} demo`} /> : story.poster ? <Image src={story.poster} alt={`${story.name}, the live dashboard`} width={1200} height={750} unoptimized /> : null}
          {story.stats && <dl>{story.stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
          {story.code && <p className="code"><code>{story.code}</code></p>}
          <ul className="stack">{story.stack.map((x) => <li key={x}><button type="button" onClick={() => kit(x)} title={`Where else I used ${x}`}>{x}</button></li>)}</ul>
          {story.links.length > 0 && <p className="links">{story.links.map(([l, u]) => <Out key={u} href={u}>{l}</Out>)}</p>}
        </aside>
      </div>
      <nav className="turn" aria-label="Other projects"><button type="button" onClick={() => tell(back.id)}><span>Previous</span>{back.name}</button><button type="button" onClick={() => tell(on.id)}><span>Next</span>{on.name}</button></nav>
    </article>
  );
};

/** Everything I work with, by kind. Pick a tool and the projects that used it come up, each a click from its story; then what I am learning, and the certificates. */
const Toolkit = ({ at, shut, tell }: { at?: string; shut: () => void; tell: (id: string) => void }) => {
  const [pick, setPick] = useState(at), hit = pick ? (ALIAS[pick] ?? [pick]) : [], proof = pick ? usedIn(pick) : [];
  return (
    <article className="kit">
      <header><p className="kind">{pick ? `${pick}, and everything around it` : 'Everything I work with'}</p><h2 id="story-name">The toolkit</h2><button type="button" className="shut" onClick={shut}>Close</button></header>
      <div className="proof-of" aria-live="polite">{pick ? (proof.length ? <><p><b>{pick}</b> in my projects:</p><ul>{proof.map((s) => <li key={s.id}><button type="button" onClick={() => tell(s.id)}><span>{s.name}</span>{s.kind} · {s.when}</button></li>)}</ul></> : <p><b>{pick}</b> isn’t in one of the projects on this page.</p>) : <p>Pick any tool to see the projects that used it.</p>}</div>
      <div className="groups">
        {TOOLKIT.map(([g, xs]) => <section key={g}><h3>{g}</h3><ul className="stack">{xs.map((x) => { const n = usedIn(x).length; return <li key={x} className={`${hit.includes(x) ? 'on' : ''}${n ? ' used' : ''}` || undefined}><button type="button" aria-pressed={pick === x} onClick={() => setPick(x)}>{x}{n > 0 && <sup aria-label={`, in ${n} project${n > 1 ? 's' : ''}`}>{n}</sup>}</button></li>; })}</ul></section>)}
        <section className="soon"><h3>Learning now</h3><ul className="stack">{LEARNING.map((x) => <li key={x}>{x}</li>)}</ul></section>
      </div>
      <section className="certs" aria-labelledby="certs-name"><h3 id="certs-name">Certificates</h3>
        <ul>{CERTS.map(([t, by, y, img, url]) => <li key={t}><Out href={url}><Image src={img} alt="" width={800} height={566} unoptimized loading="lazy" referrerPolicy="no-referrer" /><b>{t}</b><span>{by} · {y}</span></Out></li>)}</ul>
      </section>
    </article>
  );
};

export default function Brief({ posts = [] }: { posts?: Post[] }) {
  const root = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), face = useRef<HTMLCanvasElement>(null), bubble = useRef<HTMLParagraphElement>(null), paint = useRef<(n: number) => void>(undefined), pet = useRef<(n: number) => void>(undefined), voice = useRef({ on: false, mood: 0 }), [mood, setMood] = useState(0), [loud, setLoud] = useState(false), dlg = useRef<HTMLDialogElement>(null), reel = useRef<HTMLElement>(null), reading = useRef(false), [open, setOpen] = useState<Open>(null), written = useRef(posts);
  const loudly = (on: boolean) => { setLoud(on); voice.current.on = on; hearing(on); if (!on) window.speechSynthesis?.cancel(); };
  /** The same switch, where the cat is: she answers when it goes on. */
  const hear = <><button type="button" className="link" onClick={() => { loudly(!loud); if (!loud) ears?.say('trill'); }}>{loud ? 'Turn the sound off' : 'Turn the sound on'}</button>{loud ? '.' : ' to hear her.'}</>;
  const tell = (id: string) => { const s = STORIES.find((x) => x.id === id); if (s) setOpen({ kind: 'story', s }); }, kit = (at?: string) => setOpen({ kind: 'kit', at }), shut = () => dlg.current?.close();
  // a panel opens over the film and the film stops; moving on to another project starts it from the top
  useEffect(() => {
    const d = dlg.current; if (!d) return; reading.current = !!open; if (!open) return;
    if (!d.open) d.showModal(); else { d.scrollTop = 0; d.querySelector<HTMLElement>('.shut')?.focus({ preventScroll: true }); }
    const on = d.querySelector('.on'); if (on) requestAnimationFrame(() => on.scrollIntoView({ block: 'center' }));
  }, [open]);

  useEffect(() => {
    const el = root.current!, set = cv.current!, still = matchMedia('(prefers-reduced-motion: reduce)').matches, small = innerWidth < 800 || matchMedia('(pointer: coarse)').matches; let raf = 0, gone = false, film: import('./studio').Studio | undefined, last = 0, born = 0, drawn = '', ys = scrollY, dip = 1, real: [number, number] | undefined, settle = 0, calm: number | undefined;
    /** A still picture shows a stroke once, with what she says to it; a little later she settles back, a few seconds on. */
    const stroked = () => { if (!still) return; drawn = ''; clearTimeout(calm); calm = window.setTimeout(() => { settle = 7; drawn = ''; }, 2600); };
    const sets = [...el.querySelectorAll<HTMLElement>('[data-set]')]; let spans: Span[] = [];
    // each project's story moves on a step as the page does, in the stretch while its words are up
    let tales: { el: HTMLElement; a: number; b: number; on: number; off: number; ch: number; btns: HTMLButtonElement[] }[] = [];
    // the bar along the top: how far through the film the page is, and which chapter is in view
    let marks: number[] = [], here = -2, filled = -1; const links = () => [...(reel.current?.querySelectorAll('a') ?? [])];
    const chart = () => { const y = scrollY, f = Math.round((y / Math.max(1, document.documentElement.scrollHeight - innerHeight)) * 1000) / 10; if (f !== filled) { filled = f; reel.current?.style.setProperty('--fill', `${f}%`); } let k = -1; marks.forEach((m, j) => { if (m >= 0 && m <= y + innerHeight / 2) k = j; }); if (k !== here) { here = k; links().forEach((a, j) => { if (j === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); } };
    const stretch = (t: (typeof tales)[number]) => Math.max(0.2, t.off - t.on - 0.06), stepAt = (t: (typeof tales)[number], y: number) => { const c = (y - t.a) / Math.max(1, t.b - t.a - innerHeight); return Math.max(0, Math.min(t.btns.length - 1, Math.floor(((c - t.on) / stretch(t)) * t.btns.length))); };
    const narrate = () => { const y = scrollY; for (const t of tales) { if (y + innerHeight < t.a || y > t.b) continue; const k = stepAt(t, y); if (k === t.ch) continue; t.ch = k; t.el.dataset.ch = String(k); t.btns.forEach((b, j) => { if (j === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); } };
    const step = (e: MouseEvent) => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.tale .steps button'), t = b && tales.find((x) => x.el.contains(b)); if (!b || !t) return; const c = t.on + ((Number(b.dataset.k) + 0.5) / t.btns.length) * stretch(t); scrollTo({ top: t.a + c * (t.b - t.a - innerHeight), behavior: still ? 'auto' : 'smooth' }); };
    const measure = () => {
      spans = sets.map((s) => { const r = s.getBoundingClientRect(), a = r.top + scrollY, b = r.bottom + scrollY; return { i: Number(s.dataset.set), a, b, at: [[a, 0], ...[...s.querySelectorAll<HTMLElement>('[data-at]')].map((m): [number, number] => { const q = m.getBoundingClientRect(); return [q.top + scrollY + q.height / 2, Number(m.dataset.at)]; }), [b, 1]] }; });
      marks = CHAPTERS.map(([id]) => document.getElementById(id)).map((e) => (e ? e.getBoundingClientRect().top + scrollY : -1)); const end = document.documentElement.scrollHeight, bits = [...(reel.current?.querySelectorAll('li') ?? [])]; marks.forEach((m, k) => { const next = marks.slice(k + 1).find((x) => x >= 0) ?? end; bits[k]?.style.setProperty('flex-grow', String(m < 0 ? 0 : Math.max(1, next - m))); }); here = -2;
      tales = sets.flatMap((s) => { const t = s.querySelector<HTMLElement>('.tale'); if (!t) return []; const r = s.getBoundingClientRect(), cs = getComputedStyle(s), pc = (v: string, d: number) => { const x = parseFloat(cs.getPropertyValue(v)); return Number.isFinite(x) ? x / 100 : d; }; return [{ el: t, a: r.top + scrollY, b: r.bottom + scrollY, on: pc('--on', 0.02), off: pc('--off', 0.6), ch: Number(t.dataset.ch) || 0, btns: [...t.querySelectorAll<HTMLButtonElement>('.steps button')] }]; }); narrate();
      const b = set.getBoundingClientRect(), dpr = devicePixelRatio || 1; film?.size(Math.round(b.width), Math.round(b.height), real?.[0] ?? Math.round(b.width * dpr), real?.[1] ?? Math.round(b.height * dpr)); drawn = '';
    };
    /** The lights only go down next to a part of the page that has no set of its own; everywhere else one set runs into the next. */
    const view = (top: number) => {
      const vh = innerHeight, y = top + vh / 2, n = spans.findIndex((s) => y >= s.a && y < s.b); if (n < 0) return { i: -1, p: 0, k: 0, ratio: 1 }; const s = spans[n], joined = (m: number) => !still && spans[m] && Math.abs(spans[m].a - s.b) + Math.abs(spans[m].b - s.a) > 0 && (m > n ? spans[m].a - s.b < 2 : s.a - spans[m].b < 2), up = n === 0 || joined(n - 1) ? 1 : ease((y - s.a) / vh / 0.24), down = n === spans.length - 1 || joined(n + 1) ? 1 : ease((s.b - y) / vh / 0.24);
      const j = Math.max(1, s.at.findIndex(([m]) => m > y)), [y0, p0] = s.at[j - 1], [y1, p1] = s.at[j], next = spans[n + 1]; return { i: s.i, p: p0 + ((p1 - p0) * (y - y0)) / Math.max(1, y1 - y0), k: Math.min(up, down), ratio: next ? (s.b - s.a) / (next.b - next.a) : 1 };
    };
    // what he says appears letter by letter beside him, with a pause after "Hmm…", and out loud if he has been allowed to
    let said = '', since = 0; const [hear, show] = bubble.current!.children; const speak = (now: number) => { const w = film?.words() ?? null, text = w?.say ?? ''; if (text !== said) { said = text; since = now; bubble.current!.hidden = !text; hear.textContent = text; if (w?.mew) { if (voice.current.on) ears?.say(w.mew); } else if (text) say(text, voice.current); } if (!w) return; const n = (now - since) * 0.034, cut = still ? 99 : n < 5 || !text.startsWith('Hmm') ? n : Math.max(4, n - 34); show.textContent = text.slice(0, cut); bubble.current!.style.transform = `translate(${Math.round(Math.max(10, w.x))}px, ${Math.round(w.y)}px) translateY(-50%)`; };
    const echo = blip('Echo', 12, 22, { hat: 'phones' }), fc = face.current!.getContext('2d')!;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); if (document.hidden || reading.current) { last = now; return; } if (now - last < 9.5 && !(film?.brisk && Math.abs(scrollY - ys) > 1)) return; /* 144 or 165 Hz only while the page is moving, and only where it costs nothing */ const dt = Math.min(0.05, (now - last) / 1000); last = now; fc.clearRect(0, 0, 24, 24); drawBlip(fc, echo, still ? 1 : now / 1000, null); narrate(); chart();
      if (!film) { ys = scrollY; return; } born ||= now;
      if (still) { const v = view(scrollY), key = `${v.i},${v.k.toFixed(2)}`; if (key !== drawn) { drawn = key; film.draw(v.i, HELD[v.i] ?? 0, v.k, 4, settle); settle = 0; speak(now); } return; }
      // the camera glides after the page; after a long jump it goes dark for a moment instead of racing through every set
      if (Math.abs(scrollY - ys) > innerHeight * 1.6) { ys = scrollY; dip = 0; } ys += (scrollY - ys) * (1 - Math.exp(-dt * 9)); if (Math.abs(scrollY - ys) < 0.3) ys = scrollY; dip = Math.min(1, dip + dt * 2);
      const v = view(ys); if (small && v.i >= 0 && v.i + 1 < SETS) void film.ready(v.i + 1); film.draw(v.i, v.p, v.k * ease(dip) * ease((now - born) / 1900), now / 1000, dt, v.ratio); speak(now);
    };
    raf = requestAnimationFrame(loop);
    // the words are readable from the first moment; the film arrives when it is ready
    import('./studio').then(async ({ Studio }) => { if (gone) return; try { film = new Studio(set, small, still, written.current, (h) => window.location.assign(h)); } catch { el.classList.add('flat'); return; } paint.current = (n) => { film?.pick(n); drawn = ''; }; pet.current = (n) => { film?.pet(n); stroked(); }; measure(); await film.ready(0); if (gone) return; film.tune(); drawn = ''; await film.ready(Math.max(0, view(scrollY).i)); el.classList.add('lit'); for (let i = 0; i < SETS && !gone; i++) { if (small && Math.abs(i - view(scrollY).i) > 1) continue; await new Promise((r) => setTimeout(r, 160)); if (!gone) await film.ready(i); drawn = ''; } }); // a phone builds only the sets near it, and the next one as it goes
    const at = (e: PointerEvent | MouseEvent) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2] as const, move = (e: PointerEvent) => { if (!still && e.pointerType === 'mouse') film?.point(...at(e)); }, tap = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('a, button, dialog')) { film?.tap(...at(e)); stroked(); } };
    measure(); const ro = new ResizeObserver((list) => { for (const e of list) if (e.target === set && e.devicePixelContentBoxSize?.[0]) real = [e.devicePixelContentBoxSize[0].inlineSize, e.devicePixelContentBoxSize[0].blockSize]; measure(); }); ro.observe(el); try { ro.observe(set, { box: 'device-pixel-content-box' }); } catch { ro.observe(set); } addEventListener('pointermove', move, { passive: true }); addEventListener('click', tap); el.addEventListener('click', step);
    return () => { gone = true; cancelAnimationFrame(raf); clearTimeout(calm); ro.disconnect(); removeEventListener('pointermove', move); removeEventListener('click', tap); el.removeEventListener('click', step); window.speechSynthesis?.cancel(); film?.end(); };
  }, []);

  return (
    <div ref={root} className="film">
      <canvas ref={cv} className="set" aria-hidden="true" />
      <nav ref={reel} className="reel" aria-label="Chapters"><ol>{CHAPTERS.map(([id, name]) => <li key={id}><a href={`#${id}`} aria-label={name}><span aria-hidden="true">{name}</span></a></li>)}</ol></nav>
      <header><Link href="/brief" className="me">Sajid Tamboli</Link><nav aria-label="Main"><Link href="#work">Work</Link><Link href="#experience">Experience</Link><Link href="#writing">Writing</Link><Link href="#contact">Contact</Link><Out href={RESUME}>Résumé</Out></nav></header>
      <main>
        <section data-set={0} id="start" className="scene first"><div className="say">
          <h1>I take AI from an empty repo to production</h1>
          <p>Sajid Tamboli, AI &amp; Automation Engineer at AppZen, in Pune.</p>
          <div className="acts"><Out href={RESUME} className="btn">Résumé</Out><a href={`mailto:${EMAIL}`} className="btn clear">Email me</a></div>
        </div></section>

        <Scene n={1} id="work" story="zenius" tell={tell} title="Answers that show their sources" lead={<p><b>Zenius</b> is AppZen’s support chatbot, used by finance teams worldwide. Three kinds of search feed one answer, and every answer cites its pages. That cut made-up answers by almost half.</p>}>
        </Scene>
        <Scene n={2} story="samiksha" tell={tell} title={'60,000 parts.\nWhich ones differ?'} lead={<p><b>SAMIKSHA</b> compares two vehicle parts lists at Tata Motors. It used to take hours or days.</p>}>
          <dl><div><dt>Time it takes now</dt><dd>1–2 min</dd></div><div><dt>Departments using it</dt><dd>5</dd></div><div><dt>Patented</dt><dd>2025</dd></div></dl>
        </Scene>
        <Scene n={3} left story="zendesk" tell={tell} title={'Claude had no way into Zendesk.\nI built one.'} lead={<p>There was no official connector, so I wrote an open-source one with 60+ tools.</p>}>
          <p><Out href={`${GH}zendesk-mcp`}>See the code</Out></p>
        </Scene>
        <Scene n={4} story="f1" tell={tell} title="Calling the podium, lap by lap" lead={<p><b>F1 Strategy OS</b> is a small Transformer I trained on five years of race data.</p>}>
          <dl><div><dt>Podiums called right</dt><dd>~92%</dd></div><div><dt>Slowest prediction</dt><dd>45 ms</dd></div></dl>
          <p><Out href={F1_LIVE}>Open the live dashboard</Out> <Out href={`${GH}F1-Prediction`}>See the code</Out></p>
        </Scene>

        <Scene n={5} left story="picasso" tell={tell} title={'Tell it how you feel.\nIt paints the feeling.'} lead={<p><b>Picasso</b> reads emotion from text, a voice or a face, paints it with Stable Diffusion XL, and writes a short reading of the picture.</p>}>
          <div className="moods" role="group" aria-label="Pick a feeling to paint">{MOODS.map((m, i) => <button key={m} type="button" aria-pressed={mood === i} onClick={() => { setMood(i); voice.current.mood = i; paint.current?.(i); }}>{m}</button>)}</div>
          <p className="loud"><button type="button" aria-pressed={loud} onClick={() => { const on = !loud; loudly(on); if (on) say(bubble.current?.firstElementChild?.textContent || 'Hello! Pick a feeling.', voice.current); }}>{loud ? 'Voice on' : 'Voice off'}</button></p>
          <p><Out href={`${GH}emotion-to-art`}>See the code</Out></p>
        </Scene>

        <Scene n={6} story="fashion" tell={tell} title={'One photo.\nEvery shirt like it.'} lead={<p><b>Fashion Visual Search</b> finds clothes that look like the one in your photo. A neural network describes each garment, PCA shrinks the description, and FAISS finds the closest matches.</p>}>
          <p><Out href={`${GH}fashion-visual-search`}>See the code</Out></p>
        </Scene>
        <Scene n={7} story="lipnet" tell={tell} title={'It reads lips,\nwith the sound off.'} lead={<p><b>LipNet</b> is my rebuild of the LipNet paper. It reads whole sentences from silent video of a mouth.</p>}>
          <dl><div><dt>Sentences read right</dt><dd>90%</dd></div><div><dt>Clips tested</dt><dd>1,001</dd></div></dl>
        </Scene>
        <Scene n={8} story="stocks" tell={tell} title={'Two models guess the price.\nOne of them wins.'} lead={<p><b>Stock Forecasting</b> puts ARIMA against XGBoost on the same Indian stocks. Given lagged and rolling features, XGBoost won.</p>}>
          <p><Out href={`${GH}-Stock-Analysis-using-ARIMA-and-XGBOOST`}>See the code</Out></p>
          <p className="also">Also from 2024: <button type="button" onClick={() => tell('sentiment')}>Sentiment Analysis</button>, which turns a list of article links into a report on their tone.</p>
        </Scene>
        <Scene n={9} story="medlink" tell={tell} title={'A hospital’s records,\nall in one place.'} lead={<p><b>MedLink</b> connects patients, doctors and departments in one system, and writes the reports itself. I built it for the Smart India Hackathon.</p>}>
          <dl><div><dt>Faster record lookups</dt><dd>40%</dd></div><div><dt>Fewer data errors</dt><dd>30%</dd></div></dl>
        </Scene>
        <Scene n={10} story="invaders" tell={tell} title="Where it all began" lead={<p><b>Space Invaders</b>, in Python and Pygame, was the first thing I ever built.</p>}>
          <p className="also">Click or tap anywhere to fire.</p>
        </Scene>
        <Scene n={11} story="research" tell={tell} title={'A paper on stage,\na patent at work.'} lead={<p><b>MCP Deep Researcher</b>, my final-year project, became a paper. I presented it at ICT4SD 2026, and it is accepted for Springer’s LNNS series.</p>}>
          <dl><div><dt>Oral presentation</dt><dd>2026</dd></div><div><dt>Patent, for SAMIKSHA</dt><dd>2025</dd></div><div><dt>Copyright</dt><dd>2025</dd></div></dl>
          <p><Out href={PAPER}>Read the paper</Out> <button type="button" className="link" onClick={() => tell('samiksha')}>About the patent</button></p>
          <p className="also">Kaju sat on the paper. Click or tap the cat to say hello, or <button type="button" className="link" onClick={() => pet.current?.(11)}>pet Kaju</button>. {hear}</p>
        </Scene>

        <div data-set={12} className="build">
          <section id="experience"><h2>Where I’ve worked</h2>
            <ol className="jobs">{JOBS.map((j, i) => <li key={j.when} data-at={DOCK[i]}><em>{j.when}</em><h3>{j.org}</h3><span>{j.role}</span><p>{j.t}{j.link && <> <Out href={j.link}>Read the paper</Out>.</>}</p></li>)}</ol>
            <div className="fuel" data-at={0.585}><h3>What I work with</h3><ul>{FUEL.map((f, i) => <li key={f} style={{ '--n': i } as CSSProperties}><button type="button" onClick={() => kit(f)}>{f}</button></li>)}</ul><p className="more"><button type="button" onClick={() => kit()}>The whole toolkit</button></p></div>
          </section>
          <section className="lift" aria-hidden="true"><i data-at={0.7} /></section>
        </div>

        <div data-set={13} className="orbit">
          <section id="writing" className="scene s13"><div className="say">
            <h2>{'I write about\nwhat I build'}</h2>
            <p>Long posts on how these were built. Each one starts like this:</p>
            {posts.length > 0 && <ol className="posts">{posts.map((p) => <li key={p.slug}><Link href={`/blogs/${p.slug}`}>{p.title}</Link>{p.line && <q>{p.line}</q>}<span>{p.meta}</span></li>)}</ol>}
            <p><Link href="/blogs">All posts</Link></p>
          </div></section>
          <section id="contact" className="scene last"><i data-at={0.8} /><div className="say">
            <h2>Got something to ship?</h2>
            <p className="mail"><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
            <p className="ways"><Link href="/contact">Contact form</Link> <Out href={LINKEDIN}>LinkedIn</Out> <Out href={GH}>GitHub</Out> <Out href={RESUME}>Résumé</Out></p>
          </div><i data-at={1} /></section>
        </div>

        <section data-set={14} id="after" className="scene s14"><div className="say">
          <h2>After hours</h2>
          <p>When the laptop shuts: a ride on the Classic 350, a coffee, a race on the PC, and Kaju.</p>
          <p className="also">Kaju is asleep on the desk, if you want to say hello: click or tap her, or <button type="button" className="link" onClick={() => pet.current?.(14)}>pet Kaju</button>. {hear} <a href="#start">Back to the start</a></p>
        </div><i data-at={1} /></section>
      </main>
      <dialog ref={dlg} className="story" aria-labelledby="story-name" onClose={() => setOpen(null)} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}>{open?.kind === 'story' ? <Panel key={open.s.id} story={open.s} shut={shut} tell={tell} kit={kit} /> : open?.kind === 'kit' ? <Toolkit key={open.at ?? ''} at={open.at} shut={shut} tell={tell} /> : null}</dialog>
      <p ref={bubble} className="bubble" hidden><span className="hear" aria-live="polite" /><span aria-hidden="true" /></p>
      <Link href="/rocket" className="aboard"><canvas ref={face} width={24} height={24} aria-hidden="true" />Board the ship</Link>
    </div>
  );
}
