'use client';

import Image from 'next/image';
import Link from 'next/link';
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from 'react';
import { EMAIL, F1_LIVE, FUEL, GH, JOBS, LINKEDIN, RESUME } from '@/components/ship/data';
import { blip, drawBlip } from '@/components/ship/px';
import { STORIES, type Story } from './stories';

const Out = ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => <a href={href} target="_blank" rel="noopener" className={className}>{children}</a>;
const MOODS = ['Overwhelmed', 'Rage', 'Grief', 'Lonely'];
const ease = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/** Where each set is held for visitors who ask for less motion, and when each job docks in the last one. */
const HELD = [0, 0.5, 0.87, 0.7, 0.45, 0.6, 0.58, 0.45, 0.62, 0.5, 0.5, 0.76], SETS = HELD.length, DOCK = [0.07, 0.17, 0.27, 0.37, 0.47];
/** The stretch of page a set plays over: from `a` to `b`, with points inside it that must land on an exact moment. */
interface Span { i: number; a: number; b: number; at: [number, number][] }

/** The painter's voice, using whatever the visitor's own device speaks with. Off until asked for. */
const say = (text: string, v: { on: boolean; mood: number }) => { if (!v.on || !('speechSynthesis' in window)) return; const u = new SpeechSynthesisUtterance(text.replace('RAGE', 'rage').replace('Aaargh', 'Argh')), [pitch, rate] = [[1.6, 1.15], [0.9, 1.15], [1.15, 0.78], [1.5, 0.86]][v.mood]; u.lang = 'en-GB'; u.pitch = pitch; u.rate = rate; speechSynthesis.cancel(); speechSynthesis.speak(u); };

/** One project: its set plays behind, its words stay put while it does, and its whole story is a click away. */
const Scene = ({ n, id, left, title, story, children }: { n: number; id?: string; left?: boolean; title: string; story: (id: string) => void; children: ReactNode }) => (
  <section data-set={n} id={id} className={`scene s${n}${left ? ' swap' : ''}`}><div className="say"><h2>{title}</h2>{children}<p className="more"><button type="button" onClick={() => story(STORIES[n - 1].id)}>The full story</button></p></div></section>
);

/** The long version of one project, over the film: four short chapters on the left, the evidence on the right. */
const Panel = ({ story, shut }: { story: Story; shut: () => void }) => (
  <article>
    <header><p className="kind">{story.kind} · {story.when}</p><h2 id="story-name">{story.name}</h2><button type="button" className="shut" onClick={shut}>Close</button></header>
    <div className="cols">
      <ol className="parts">{story.parts.map(([h, t], i) => <li key={h}><em>{String(i + 1).padStart(2, '0')}</em><h3>{h}</h3><p>{t}</p></li>)}</ol>
      <aside className="proof" aria-label="The proof">
        {story.video ? <video src={story.video} poster={story.poster} controls muted autoPlay loop playsInline preload="metadata" aria-label={`${story.name} demo`} /> : story.poster ? <Image src={story.poster} alt={`${story.name}, the live dashboard`} width={1200} height={750} unoptimized /> : null}
        {story.stats && <dl>{story.stats.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>}
        {story.code && <p className="code"><code>{story.code}</code></p>}
        <ul className="stack">{story.stack.map((x) => <li key={x}>{x}</li>)}</ul>
        {story.links.length > 0 && <p className="links">{story.links.map(([l, u]) => <Out key={u} href={u}>{l}</Out>)}</p>}
      </aside>
    </div>
  </article>
);

export default function Brief() {
  const root = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), face = useRef<HTMLCanvasElement>(null), bubble = useRef<HTMLParagraphElement>(null), paint = useRef<(n: number) => void>(undefined), voice = useRef({ on: false, mood: 0 }), [mood, setMood] = useState(0), [loud, setLoud] = useState(false), dlg = useRef<HTMLDialogElement>(null), reading = useRef(false), [story, setStory] = useState<Story | null>(null);
  const tell = (id: string) => setStory(STORIES.find((s) => s.id === id) ?? null), shut = () => dlg.current?.close();
  useEffect(() => { const d = dlg.current; if (!d) return; reading.current = !!story; if (story && !d.open) d.showModal(); }, [story]);

  useEffect(() => {
    const el = root.current!, set = cv.current!, still = matchMedia('(prefers-reduced-motion: reduce)').matches, small = innerWidth < 800 || matchMedia('(pointer: coarse)').matches; let raf = 0, gone = false, film: import('./studio').Studio | undefined, last = 0, born = 0, drawn = '', ys = scrollY, dip = 1, real: [number, number] | undefined;
    const sets = [...el.querySelectorAll<HTMLElement>('[data-set]')]; let spans: Span[] = [];
    const measure = () => {
      spans = sets.map((s) => { const r = s.getBoundingClientRect(), a = r.top + scrollY, b = r.bottom + scrollY; return { i: Number(s.dataset.set), a, b, at: [[a, 0], ...[...s.querySelectorAll<HTMLElement>('[data-at]')].map((m): [number, number] => { const q = m.getBoundingClientRect(); return [q.top + scrollY + q.height / 2, Number(m.dataset.at)]; }), [b, 1]] }; });
      const b = set.getBoundingClientRect(), dpr = devicePixelRatio || 1; film?.size(Math.round(b.width), Math.round(b.height), real?.[0] ?? Math.round(b.width * dpr), real?.[1] ?? Math.round(b.height * dpr)); drawn = '';
    };
    /** The lights only go down next to a part of the page that has no set of its own; everywhere else one set runs into the next. */
    const view = (top: number) => {
      const vh = innerHeight, y = top + vh / 2, n = spans.findIndex((s) => y >= s.a && y < s.b); if (n < 0) return { i: -1, p: 0, k: 0, ratio: 1 }; const s = spans[n], joined = (m: number) => !still && spans[m] && Math.abs(spans[m].a - s.b) + Math.abs(spans[m].b - s.a) > 0 && (m > n ? spans[m].a - s.b < 2 : s.a - spans[m].b < 2), up = n === 0 || joined(n - 1) ? 1 : ease((y - s.a) / vh / 0.24), down = n === spans.length - 1 || joined(n + 1) ? 1 : ease((s.b - y) / vh / 0.24);
      const j = Math.max(1, s.at.findIndex(([m]) => m > y)), [y0, p0] = s.at[j - 1], [y1, p1] = s.at[j], next = spans[n + 1]; return { i: s.i, p: p0 + ((p1 - p0) * (y - y0)) / Math.max(1, y1 - y0), k: Math.min(up, down), ratio: next ? (s.b - s.a) / (next.b - next.a) : 1 };
    };
    // what he says appears letter by letter beside him, with a pause after "Hmm…", and out loud if he has been allowed to
    let said = '', since = 0; const [hear, show] = bubble.current!.children; const speak = (now: number) => { const w = film?.words() ?? null, text = w?.say ?? ''; if (text !== said) { said = text; since = now; bubble.current!.hidden = !text; hear.textContent = text; if (text) say(text, voice.current); } if (!w) return; const n = (now - since) * 0.034, cut = still ? 99 : n < 5 || !text.startsWith('Hmm') ? n : Math.max(4, n - 34); show.textContent = text.slice(0, cut); bubble.current!.style.transform = `translate(${Math.round(Math.max(10, w.x))}px, ${Math.round(w.y)}px) translateY(-50%)`; };
    const echo = blip('Echo', 12, 22, { hat: 'phones' }), fc = face.current!.getContext('2d')!;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop); if (document.hidden || reading.current) { last = now; return; } if (now - last < 9.5 && !(film?.brisk && Math.abs(scrollY - ys) > 1)) return; /* 144 or 165 Hz only while the page is moving, and only where it costs nothing */ const dt = Math.min(0.05, (now - last) / 1000); last = now; fc.clearRect(0, 0, 24, 24); drawBlip(fc, echo, still ? 1 : now / 1000, null);
      if (!film) { ys = scrollY; return; } born ||= now;
      if (still) { const v = view(scrollY), key = `${v.i},${v.k.toFixed(2)}`; if (key !== drawn) { drawn = key; film.draw(v.i, HELD[v.i] ?? 0, v.k, 4, 0); speak(now); } return; }
      // the camera glides after the page; after a long jump it goes dark for a moment instead of racing through every set
      if (Math.abs(scrollY - ys) > innerHeight * 1.6) { ys = scrollY; dip = 0; } ys += (scrollY - ys) * (1 - Math.exp(-dt * 9)); if (Math.abs(scrollY - ys) < 0.3) ys = scrollY; dip = Math.min(1, dip + dt * 2);
      const v = view(ys); film.draw(v.i, v.p, v.k * ease(dip) * ease((now - born) / 1900), now / 1000, dt, v.ratio); speak(now);
    };
    raf = requestAnimationFrame(loop);
    // the words are readable from the first moment; the film arrives when it is ready
    import('./studio').then(async ({ Studio }) => { if (gone) return; try { film = new Studio(set, small, still); } catch { el.classList.add('flat'); return; } paint.current = (n) => { film?.pick(n); drawn = ''; }; measure(); await film.ready(0); if (gone) return; film.tune(); drawn = ''; await film.ready(Math.max(0, view(scrollY).i)); el.classList.add('lit'); for (let i = 0; i < SETS && !gone; i++) { await new Promise((r) => setTimeout(r, 160)); if (!gone) await film.ready(i); } drawn = ''; });
    const at = (e: PointerEvent | MouseEvent) => [(e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2] as const, move = (e: PointerEvent) => { if (!still && e.pointerType === 'mouse') film?.point(...at(e)); }, tap = (e: MouseEvent) => { if (!(e.target as HTMLElement).closest('a, button, dialog')) film?.tap(...at(e)); };
    measure(); const ro = new ResizeObserver((list) => { for (const e of list) if (e.target === set && e.devicePixelContentBoxSize?.[0]) real = [e.devicePixelContentBoxSize[0].inlineSize, e.devicePixelContentBoxSize[0].blockSize]; measure(); }); ro.observe(el); try { ro.observe(set, { box: 'device-pixel-content-box' }); } catch { ro.observe(set); } addEventListener('pointermove', move, { passive: true }); addEventListener('click', tap);
    return () => { gone = true; cancelAnimationFrame(raf); ro.disconnect(); removeEventListener('pointermove', move); removeEventListener('click', tap); window.speechSynthesis?.cancel(); film?.end(); };
  }, []);

  return (
    <div ref={root} className="film">
      <canvas ref={cv} className="set" aria-hidden="true" />
      <header><Link href="/brief" className="me">Sajid Tamboli</Link><nav aria-label="Main"><Link href="#work">Work</Link><Link href="#experience">Experience</Link><Link href="#contact">Contact</Link><Out href={RESUME}>Résumé</Out></nav></header>
      <main>
        <section data-set={0} className="scene first"><div className="say">
          <h1>I take AI from an empty repo to production</h1>
          <p>Sajid Tamboli, AI &amp; Automation Engineer at AppZen, in Pune.</p>
          <div className="acts"><Out href={RESUME} className="btn">Résumé</Out><a href={`mailto:${EMAIL}`} className="btn clear">Email me</a></div>
        </div></section>

        <Scene n={1} id="work" story={tell} title="Answers that show their sources">
          <p><b>Zenius</b> is AppZen’s support chatbot, used by finance teams worldwide. Three kinds of search feed one answer, and every answer cites its pages. That cut made-up answers by almost half.</p>
        </Scene>
        <Scene n={2} story={tell} title={'60,000 parts.\nWhich ones differ?'}>
          <p><b>SAMIKSHA</b> compares two vehicle parts lists at Tata Motors. It used to take hours or days.</p>
          <dl><div><dt>Time it takes now</dt><dd>1–2 min</dd></div><div><dt>Departments using it</dt><dd>5</dd></div><div><dt>Patented</dt><dd>2025</dd></div></dl>
        </Scene>
        <Scene n={3} left story={tell} title={'Claude had no way into Zendesk.\nI built one.'}>
          <p>There was no official connector, so I wrote an open-source one with 60+ tools.</p>
          <p><Out href={`${GH}zendesk-mcp`}>See the code</Out></p>
        </Scene>
        <Scene n={4} story={tell} title="Calling the podium, lap by lap">
          <p><b>F1 Strategy OS</b> is a small Transformer I trained on five years of race data.</p>
          <dl><div><dt>Podiums called right</dt><dd>~92%</dd></div><div><dt>Slowest prediction</dt><dd>45 ms</dd></div></dl>
          <p><Out href={F1_LIVE}>Open the live dashboard</Out> <Out href={`${GH}F1-Prediction`}>See the code</Out></p>
        </Scene>

        <Scene n={5} left story={tell} title={'Tell it how you feel.\nIt paints the feeling.'}>
          <p><b>Picasso</b> reads emotion from text, a voice or a face, paints it with Stable Diffusion XL, and writes a short reading of the picture.</p>
          <div className="moods" role="group" aria-label="Pick a feeling to paint">{MOODS.map((m, i) => <button key={m} type="button" aria-pressed={mood === i} onClick={() => { setMood(i); voice.current.mood = i; paint.current?.(i); }}>{m}</button>)}</div>
          <p className="loud"><button type="button" aria-pressed={loud} onClick={() => { const on = !loud; setLoud(on); voice.current.on = on; if (on) say(bubble.current?.firstElementChild?.textContent || 'Hello! Pick a feeling.', voice.current); else window.speechSynthesis?.cancel(); }}>{loud ? 'Voice on' : 'Voice off'}</button></p>
          <p><Out href={`${GH}emotion-to-art`}>See the code</Out></p>
        </Scene>

        <Scene n={6} story={tell} title={'One photo.\nEvery shirt like it.'}>
          <p><b>Fashion Visual Search</b> finds clothes that look like the one in your photo. A neural network describes each garment, PCA shrinks the description, and FAISS finds the closest matches.</p>
          <p><Out href={`${GH}fashion-visual-search`}>See the code</Out></p>
        </Scene>
        <Scene n={7} story={tell} title={'It reads lips,\nwith the sound off.'}>
          <p><b>LipNet</b> is my rebuild of the LipNet paper. It reads whole sentences from silent video of a mouth.</p>
          <dl><div><dt>Sentences read right</dt><dd>90%</dd></div><div><dt>Clips tested</dt><dd>1,001</dd></div></dl>
        </Scene>
        <Scene n={8} story={tell} title={'Two models guess the price.\nOne of them wins.'}>
          <p><b>Stock Forecasting</b> puts ARIMA against XGBoost on the same Indian stocks. Given lagged and rolling features, XGBoost won.</p>
          <p><Out href={`${GH}-Stock-Analysis-using-ARIMA-and-XGBOOST`}>See the code</Out></p>
        </Scene>
        <Scene n={9} story={tell} title={'A hospital’s records,\nall in one place.'}>
          <p><b>MedLink</b> connects patients, doctors and departments in one system, and writes the reports itself. I built it for the Smart India Hackathon.</p>
          <dl><div><dt>Faster record lookups</dt><dd>40%</dd></div><div><dt>Fewer data errors</dt><dd>30%</dd></div></dl>
        </Scene>
        <Scene n={10} story={tell} title="Where it all began">
          <p><b>Space Invaders</b>, in Python and Pygame, was the first thing I ever built. Click or tap anywhere to fire.</p>
        </Scene>

        <div data-set={11} className="build">
          <section id="experience"><h2>Where I’ve worked</h2>
            <ol className="jobs">{JOBS.map((j, i) => <li key={j.when} data-at={DOCK[i]}><em>{j.when}</em><h3>{j.org}</h3><span>{j.role}</span><p>{j.t}{j.link && <> <Out href={j.link}>Read the paper</Out>.</>}</p></li>)}</ol>
            <div className="fuel" data-at={0.585}><h3>What I work with</h3><ul>{FUEL.map((f, i) => <li key={f} style={{ '--n': i } as CSSProperties}>{f}</li>)}</ul></div>
          </section>
          <section id="contact" className="scene last"><i data-at={0.7} /><div className="say">
            <h2>Got something to ship?</h2>
            <p className="mail"><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
            <p><Out href={LINKEDIN}>LinkedIn</Out> <Out href={GH}>GitHub</Out> <Out href={RESUME}>Résumé</Out></p>
          </div><i data-at={1} /></section>
        </div>
      </main>
      <dialog ref={dlg} className="story" aria-labelledby="story-name" onClose={() => setStory(null)} onClick={(e) => { if (e.target === e.currentTarget) shut(); }}>{story && <Panel story={story} shut={shut} />}</dialog>
      <p ref={bubble} className="bubble" hidden><span className="hear" aria-live="polite" /><span aria-hidden="true" /></p>
      <Link href="/rocket" className="aboard"><canvas ref={face} width={24} height={24} aria-hidden="true" />Board the ship</Link>
    </div>
  );
}
