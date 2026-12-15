'use client';

import Link from 'next/link';
import { type CSSProperties, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { useHydrated } from '@/hooks/useHydrated';
import { Bridge } from './bridge';
import { Archive, Bay, Dock } from './decksA';
import { Engine, Play, Quarters, Radio, Sim } from './decksB';
import { CALLS, EARLIER, EMAIL, F1_LIVE, FUEL, GH, INSTALL, JOBS, LINKEDIN, MOODS, type MoodName, PARTS, QUESTIONS, RESUME, SEARCHERS, type SearchId, fuse } from './data';
import Chat from './Chat';
import Logbook from './Logbook';
import { Deck, phoneScale, useSteering } from './Deck';
import { Cinema } from './cinema';
import { Den } from './den';
import { OPENERS, SPARES, nextLine } from './lines';
import { memory } from './memory';
import { Outside } from './outside';
import { K, r } from './px';
import { sound } from './sound';
import { type Spot, stage } from './stage';

export interface Post { slug: string; title: string; description: string | null; meta: string }
const Out = ({ href, children, className }: { href: string; children: ReactNode; className?: string }) => <a href={href} target="_blank" rel="noopener" className={className}>{children}</a>;
const ALL_SPARES = Object.keys(SPARES).length;
const DECKS: [string, string][] = [['top', 'Bridge'], ['zenius', 'Zenius'], ['samiksha', 'SAMIKSHA'], ['zendesk', 'Zendesk for Claude'], ['f1', 'F1 Strategy OS'], ['fun', 'Studio and arcade'], ['earlier', 'Earlier work'], ['experience', 'Where I’ve worked'], ['offduty', 'Off duty'], ['writing', 'Writing'], ['engine', 'Engine room']];
type Open = (v: ReactNode, label: string) => void;

/** One deck: the room fills the screen, and the words hang on its wall. */
const Room = ({ id, h, on, board, deck, children }: { id: string; h: number; on: boolean; board: string; deck: ReactNode; children: ReactNode }) => (
  <section id={id === 'top' ? undefined : id} className={`room${on ? ' on' : ''}`} style={{ '--h': h } as CSSProperties}>{deck}<div className="wall"><div className={`board ${board}`}>{children}</div></div></section>
);

/* ---------- decks ---------- */
function Zenius({ ready, on: lit }: { ready: boolean; on: boolean }) {
  const scene = useRef<Archive | null>(null), asked = useRef(false), [q, setQ] = useState(0), [phase, setPhase] = useState(5), [on, setOn] = useState<SearchId[]>(SEARCHERS.map((s) => s.id));
  const run = useCallback((i: number, ids?: SearchId[]) => { const s = scene.current; if (!s) return; asked.current = true; if (ids) SEARCHERS.forEach((x) => { s.on[x.id] = ids.includes(x.id); }); setQ(i); s.ask(i); }, []);
  useEffect(() => { if (!lit || stage.still) return; const t = setTimeout(() => { if (!asked.current) run(0); }, 1600); return () => clearTimeout(t); }, [lit, run]); // the crew answers the first question once the lights are on
  const flip = (id: SearchId) => { const next = on.includes(id) ? on.filter((x) => x !== id) : [...on, id]; if (!next.length) return; setOn(next); run(q, next); };
  const Q = QUESTIONS[q], top = fuse(Q, on).slice(0, 2), names = SEARCHERS.filter((s) => on.includes(s.id)).map((s) => s.name);
  const status = ['', 'A question comes down the tube.', `${names.join(', ').replace(/, ([^,]*)$/, ' and $1')} ${names.length > 1 ? 'are' : 'is'} pulling pages.`, 'Pages found by more than one searcher move to the front.', 'Sonnet is writing from the top two.'][phase];
  return (
    <Room id="zenius" h={180} on={lit} board="card" deck={<Deck id="zenius" n={2} make={() => new Archive()} h={180} label="A library deck. Three robots climb ladders to fetch pages, pile them on a table, and a fourth types the answer." spots={[{ x: 13, y: 150, label: 'NEXT QUESTION', run: () => run((q + 1) % QUESTIONS.length) }]} use={(s) => { scene.current = s; s.onPhase = setPhase; }} />}>
      <h2>Zenius answers, and shows its sources</h2>
      <p>AppZen’s support chatbot, used by finance teams worldwide. I took it from an empty repo to production. Here, the same kind of search runs this ship’s own handbook. Ask it something:</p>
      <div className="stack">{QUESTIONS.map((x, i) => <button key={x.q} type="button" className="pick" aria-pressed={q === i} disabled={!ready} onClick={() => run(i)}>{x.q}</button>)}</div>
      <div className="answer" aria-live="polite">
        {phase < 5 ? <p className="busy">{status}</p> : <p>{top.map(({ d }, i) => <span key={d}>{Q.docs[d].says}<sup>{i + 1}</sup> </span>)}<span className="refs">{top.map(({ d }, i) => <span key={d}><b>{i + 1}</b> {Q.docs[d].title}</span>)}</span></p>}
      </div>
      <div className="crew" role="group" aria-label="Searchers on duty">{SEARCHERS.map((s) => <button key={s.id} type="button" aria-pressed={on.includes(s.id)} disabled={!ready} onClick={() => flip(s.id)} style={{ '--c': s.col } as CSSProperties}><b>{s.name}</b> {s.how}</button>)}</div>
      <p className="note">Send a searcher to sleep and the answer changes. On the real one, making every answer cite its pages cut made-up answers by almost half.</p>
    </Room>
  );
}

function Samiksha({ ready, on }: { ready: boolean; on: boolean }) {
  const scene = useRef<Bay | null>(null), [state, setState] = useState([0, 0, 0, 1, 2, 0, 0, 0, 0]);
  const swap = () => scene.current?.swap(Math.floor(Math.random() * PARTS.length));
  const diff = state.map((s, i) => (s ? `${PARTS[i].toLowerCase()} (${s === 1 ? 'different revision' : 'missing'})` : '')).filter(Boolean);
  useEffect(() => { if (!on || stage.still) return; const t = setTimeout(() => scene.current?.compare(), 1900); return () => clearTimeout(t); }, [on]);
  return (
    <Room id="samiksha" h={168} on={on} board="blue" deck={<Deck id="samiksha" n={3} make={() => new Bay()} h={168} label="A vehicle bay. Two trucks on lifts are pulled apart and scanned, and the parts that differ flash yellow." spots={[{ x: 60, y: 84, label: 'COMPARE', run: () => scene.current?.compare() }, { x: 182, y: 84, label: 'SWAP A PART', run: swap }]} use={(s) => { scene.current = s; s.onChange = setState; }} />}>
      <h2>SAMIKSHA finds every part that differs</h2>
      <p>At Tata Motors, comparing two parts lists of 60,000 to 70,000 parts took hours or days.</p>
      <dl className="stats"><div><dt>Now</dt><dd>1–2 min</dd></div><div><dt>Departments using it</dt><dd>5</dd></div><div><dt>Patented</dt><dd>2025</dd></div></dl>
      <div className="answer" aria-live="polite"><p><b>{diff.length ? `${diff.length} of 9 parts differ` : 'The trucks match'}</b>{diff.length ? `: ${diff.join(', ')}.` : '.'}</p></div>
      <div className="acts"><button type="button" className="btn" disabled={!ready} onClick={swap}>Swap a random part</button><button type="button" className="btn line" disabled={!ready} onClick={() => scene.current?.compare()}>Compare again</button></div>
      <p className="note">Or click any part of truck B yourself. Patent record: CIP 20251027 TML 15884.</p>
    </Room>
  );
}

function Zendesk({ ready, on }: { ready: boolean; on: boolean }) {
  const scene = useRef<Dock | null>(null), [i, setI] = useState(0), [phase, setPhase] = useState(3), [copied, setCopied] = useState(false), c = CALLS[i];
  const give = (n: number) => { setI(n); scene.current?.call(n); };
  const copy = async () => { try { await navigator.clipboard.writeText(INSTALL); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch { /* blocked: the command can still be selected */ } };
  return (
    <Room id="zendesk" h={144} on={on} board="crt" deck={<Deck id="zendesk" n={4} make={() => new Dock()} h={144} label="A docking bay. A robot takes a tool from a wall of sixty, runs it from Claude's reactor to the Zendesk airlock, and brings back a ticket." spots={[{ x: 30, y: 102, label: 'GIVE CLAUDE A JOB', run: () => give((i + 1) % CALLS.length) }, { x: 210, y: 120, label: 'SEE THE CODE', run: () => window.open(`${GH}zendesk-mcp`, '_blank', 'noopener') }]} use={(s) => { scene.current = s; s.onPhase = setPhase; }} />}>
      <h2>Claude had no way into Zendesk. I built one.</h2>
      <p>There was no official connector, so I wrote an open-source one with 60+ tools. Give Emcee a job:</p>
      <div className="stack">{CALLS.map((x, n) => <button key={x.ask} type="button" className="pick" aria-pressed={i === n} disabled={!ready} onClick={() => give(n)}>{x.ask}</button>)}</div>
      <pre className="term" aria-live="polite" tabIndex={0}><b>{c.call}</b>{'\n'}<i>{phase < 3 ? 'Emcee is on it…' : c.note}</i>{phase < 3 ? '' : `\n${c.out}`}</pre>
      <div className="acts"><button type="button" className="btn line" onClick={copy} aria-live="polite">{copied ? 'Copied' : 'Copy install command'}</button><Out href={`${GH}zendesk-mcp`} className="link">See the code</Out></div>
    </Room>
  );
}

function F1({ ready, on, open }: { ready: boolean; on: boolean; open: Open }) {
  const scene = useRef<Sim | null>(null), [sc, setSc] = useState(false), real = () => open(<iframe src={F1_LIVE} title="F1 Strategy OS, the live dashboard" />, 'F1 Strategy OS, live');
  return (
    <Room id="f1" h={148} on={on} board="pit" deck={<Deck id="f1" n={5} make={() => new Sim()} h={148} label="A racing simulator. Six cars lap a circuit on a big screen while a predicted order updates beside it." spots={[{ x: 68, y: 102, label: 'RUN THE REAL ONE', run: real }, { x: 215, y: 112, label: 'SAFETY CAR', run: () => scene.current?.release() }]} use={(s) => { scene.current = s; s.onSafety = setSc; }} />}>
      <h2>F1 Strategy OS calls the finishing order, lap by lap</h2>
      <dl className="stats"><div><dt>of podiums right, roughly</dt><dd>92%</dd></div><div><dt>per prediction, at most</dt><dd>45 ms</dd></div><div><dt>of race data behind it</dt><dd>5 years</dd></div></dl>
      <p>A small Transformer I trained on five years of telemetry. It watches the last ten laps and predicts what happens next.</p>
      <div className="acts"><button type="button" className="btn" disabled={!ready} onClick={real}>Run the real one</button><button type="button" className="btn line" disabled={!ready || sc} onClick={() => scene.current?.release()}>{sc ? 'Safety car is out' : 'Send out the safety car'}</button></div>
      <p className="note">The race on this deck is just for show. <Out href={`${GH}F1-Prediction`}>The code is on GitHub</Out>.</p>
    </Room>
  );
}

function Fun({ ready, on }: { ready: boolean; on: boolean }) {
  const scene = useRef<Play | null>(null), [mood, setMood] = useState<MoodName>('Joy'), [game, setGame] = useState({ on: false, score: 0, over: false });
  const paint = (m: MoodName) => { setMood(m); scene.current?.paintMood(m); };
  useEffect(() => {
    stage.busy = game.on; if (!game.on) return;
    const key = (down: boolean) => (e: KeyboardEvent) => { const s = scene.current; if (!s) return; if (e.key === 'ArrowLeft' || e.key === 'a') s.left = down; else if (e.key === 'ArrowRight' || e.key === 'd') s.right = down; else if (e.key === 'Escape' && down) { s.quit(); setGame((g) => ({ ...g, on: false })); } else return; e.preventDefault(); };
    const d = key(true), u = key(false); addEventListener('keydown', d); addEventListener('keyup', u); return () => { removeEventListener('keydown', d); removeEventListener('keyup', u); };
  }, [game.on]);
  return (
    <Room id="fun" h={148} on={on} board="kraft" deck={<Deck id="fun" n={6} make={() => new Play()} h={148} label="Two rooms. On the left a robot in a beret paints a canvas. On the right is a working Space Invaders cabinet." spots={[{ x: 62, y: 26, label: 'PAINT A FEELING', run: () => paint(MOODS[(MOODS.indexOf(mood) + 1) % MOODS.length]) }, { x: 183, y: 126, label: 'PLAY', run: () => scene.current?.play() }]} use={(s) => { scene.current = s; s.onScore = (score, over) => setGame({ on: !over, score, over }); }} />}>
      <h2>Pick a feeling, or play my first game</h2>
      <p>Picasso, my emotion-to-art project, turns how you feel into a painting. Nimbus does a quick pixel version here:</p>
      <div className="acts moods">{MOODS.map((m) => <button key={m} type="button" className={`btn line ${m}`} aria-pressed={mood === m} disabled={!ready} onClick={() => paint(m)}>{m}</button>)}</div>
      <p>Space Invaders is the first thing I ever built, in Python, in 2023.</p>
      <div className="acts"><button type="button" className="btn" disabled={!ready || game.on} onClick={() => scene.current?.play()}>{game.over ? 'Play again' : 'Play it'}</button><span className="score" aria-live="polite">{game.on ? `Score ${game.score}. Move with the arrow keys or your pointer.` : game.over ? `Game over. You scored ${game.score}.` : ''}</span></div>
    </Room>
  );
}

function Screening({ ready, on, open }: { ready: boolean; on: boolean; open: Open }) {
  const scene = useRef<Cinema | null>(null), box = useRef<HTMLDivElement>(null), vid = useRef<HTMLVideoElement>(null), [i, setI] = useState(0), [near, setNear] = useState(false), e = EARLIER[i], pick = (n: number) => { setI(n); scene.current?.show(n); };
  useEffect(() => { const io = new IntersectionObserver(([x]) => { if (x.isIntersecting) setNear(true); const v = vid.current; if (!v) return; if (x.isIntersecting && !stage.still) v.play().catch(() => {}); else v.pause(); }, { rootMargin: '200px' }); if (box.current) io.observe(box.current); return () => io.disconnect(); }, []);
  useEffect(() => { if (near && vid.current) { vid.current.load(); if (!stage.still) vid.current.play().catch(() => {}); } if (scene.current) scene.current.video = vid.current; }, [i, near]);
  return (
    <Room id="earlier" h={156} on={on} board="marquee" deck={<div ref={box} className="screen"><Deck id="earlier" n={7} make={() => new Cinema()} h={156} label={`A small cinema. Five robots watch the ${e.n} demo.`} spots={[{ x: 120, y: 116, label: 'NEXT FILM', run: () => pick((i + 1) % EARLIER.length) }]} use={(s) => { scene.current = s; s.video = vid.current; }} /><video ref={vid} muted loop playsInline preload={near ? 'auto' : 'none'} src={near ? `/videos/mini/${e.v}.mp4` : undefined} hidden aria-hidden="true" /></div>}>
      <h2>Earlier work, now showing</h2>
      <ul className="films">{EARLIER.map((x, n) => <li key={x.n}><button type="button" aria-pressed={n === i} disabled={!ready} onClick={() => pick(n)}><b>{x.n}</b> <span>{x.d}</span></button></li>)}</ul>
      <div className="answer" aria-live="polite"><p>{e.t}</p></div>
      <div className="acts"><button type="button" className="btn" disabled={!ready} onClick={() => open(<video controls autoPlay playsInline poster={`/images/${e.p}`} src={`/videos/${e.v}.mp4`} aria-label={`${e.n} demo`} />, `${e.n} demo`)}>Watch full size</button>{e.src && <Out href={e.src} className="link">See the code</Out>}</div>
    </Room>
  );
}

function Crew({ on }: { on: boolean }) {
  const scene = useRef<Quarters | null>(null), [lit, setLit] = useState(-1), focus = (n: number) => () => { setLit(n); if (scene.current) scene.current.focus = n; };
  const corner = (x: number, label: string, n: number): Spot => ({ x, y: 0, label, near: (at) => focus(at ? n : -1)() });
  return (
    <Room id="experience" h={156} on={on} board="cork" deck={<Deck id="experience" n={8} make={() => new Quarters()} h={156} label="Crew quarters, with a corner for each job: a desk, a framed patent and model truck, a whiteboard, and a degree." spots={[corner(34, 'APPZEN', 0), corner(88, 'TATA MOTORS', 2), corner(116, 'DEGREE', 4), corner(152, 'GOOGLE DEV GROUP', 3)]} use={(s) => { scene.current = s; }} />}>
      <h2>Where I’ve worked</h2>
      <ol className="jobs">{JOBS.map((j, i) => <li key={j.when} className={lit === i ? 'lit' : undefined} onPointerEnter={focus(i)} onPointerLeave={focus(-1)}><b>{j.org}</b> <span>{j.role}</span><em>{j.when}</em><p>{j.t}{j.link && <> <Out href={j.link}>Read the paper</Out>.</>}</p></li>)}</ol>
    </Room>
  );
}

/** What Sajid does when he isn't building. Each button walks him to the thing and has him do it. */
type Toy = 'trip' | 'ride' | 'coffee' | 'laser' | 'boot';
const TOYS: { k: Toy; label: string; x: number; y: number; name: string }[] = [
  { k: 'trip', label: 'PLAN A TRIP', x: 22, y: 16, name: 'Plan a trip' }, { k: 'ride', label: 'TAKE THE BIKE OUT', x: 74, y: 114, name: 'Take the bike out' }, { k: 'coffee', label: 'MAKE COFFEE', x: 125, y: 90, name: 'Make a coffee' },
  { k: 'laser', label: 'LASER POINTER', x: 164, y: 80, name: 'Laser pointer for the cat' }, { k: 'boot', label: 'BOOT THE RIG', x: 212, y: 84, name: 'Boot the rig' },
];
function OffDuty({ ready, on }: { ready: boolean; on: boolean }) {
  const scene = useRef<Den | null>(null), [note, setNote] = useState(''), act = (k: Toy) => scene.current?.[k]();
  return (
    <Room id="offduty" h={156} on={on} board="peg" deck={<Deck id="offduty" n={9} make={() => new Den()} h={156} stand={212} label="The off-duty deck: a world map and a suitcase, Sajid’s Royal Enfield Classic 350 under a pegboard of tools, a coffee bar, a cat tree beside the box a graphics card came in, and a gaming rig. Three robots look after it." spots={TOYS.map((t) => ({ x: t.x, y: t.y, label: t.label, run: () => act(t.k) }))}
      use={(s) => { scene.current = s; s.onNote = setNote; s.onRide = (o, x) => stage.away(o, x, 'offduty'); s.onCoffee = () => stage.coffee(); s.onLaser = () => stage.laser(); s.onSay = (who, w) => stage.sayOn('offduty', who, w); }} />}>
      <h2>Off duty</h2>
      <p>When I’m not shipping AI, I’m out on my Royal Enfield Classic 350, planning the next trip, gaming, making coffee, hanging out with cats, or opening up hardware to see how it works.</p>
      <div className="acts toys">{TOYS.map((t) => <button key={t.k} type="button" className="btn line" disabled={!ready} onClick={() => { if (!stage.reach('offduty', t.x)) act(t.k); }}>{t.name}</button>)}</div>
      <div className="answer" aria-live="polite"><p>{note || 'Everything down here works. Try it.'}</p></div>
      <Logbook on={on} ready={ready} />
    </Room>
  );
}

/** A small drawing of the ship at the edge of the screen. Its windows light up as you visit, and each one takes you there. */
function Map({ awake, here, spares, show }: { awake: Set<string>; here: string; spares: number; show: boolean }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = cv.current!.getContext('2d')!; c.clearRect(0, 0, 24, 180);
    for (let y = 4; y < 24; y++) { const h = Math.round(10 * (1 - Math.pow(1 - (y - 4) / 20, 1.9))); r(c, 12 - h - 1, y, h * 2 + 2, 1, K.ink); if (h > 0) { r(c, 12 - h, y, h * 2, 1, K.red); r(c, 12 - h, y, Math.max(1, h * 0.5), 1, '#ff8a70'); r(c, 12 + h * 0.5, y, h * 0.5, 1, K.redD); } } r(c, 11, 0, 2, 5, K.ink);
    r(c, 1, 24, 22, 142, K.ink); r(c, 2, 24, 20, 141, K.bone); r(c, 2, 24, 3, 141, '#fffaf0'); r(c, 18, 24, 4, 141, K.boneD); r(c, 2, 24, 20, 1, K.ink);
    for (let y = 148; y < 174; y++) { const w = Math.round(((y - 148) / 26) * 2); r(c, 0, y, 3 - w + 1, 1, y > 170 ? K.ink : K.red); r(c, 20 + w, y, 4 - w, 1, y > 170 ? K.ink : K.redD); }
    for (const x of [4, 13]) { r(c, x, 166, 7, 6, K.ink); r(c, x + 1, 166, 5, 5, K.steel); }
  }, []);
  return (
    <nav className={`map${show ? ' in' : ''}`} aria-label="Decks" inert={!show}>
      <canvas ref={cv} width={24} height={176} aria-hidden="true" />
      <ol>{DECKS.map(([id, name]) => <li key={id}><a href={id === 'top' ? '#inside' : `#${id}`} className={`${awake.has(id) ? 'on' : ''}${here === id ? ' here' : ''}`} aria-current={here === id ? 'true' : undefined} onClick={(e) => { if (stage.go(id)) e.preventDefault(); }}><span>{name}</span></a></li>)}</ol>
      <p>{awake.size}/{DECKS.length}<span className="sr"> decks awake</span></p>
      <p className={`spares${spares >= ALL_SPARES ? ' all' : ''}`} title="Spare parts found">{spares}/{ALL_SPARES}<span className="sr"> spare parts found</span></p>
    </nav>
  );
}

/** On a phone the map is hidden, so the lift gets two big buttons of its own. */
function Lift({ here, spares, show }: { here: string; spares: number; show: boolean }) {
  const n = Math.max(0, DECKS.findIndex(([id]) => id === here)), go = (d: number) => { const t = DECKS[n + d]; if (t && !stage.go(t[0])) document.getElementById(t[0] === 'top' ? 'inside' : t[0])?.scrollIntoView(); };
  const arrow = (up: boolean) => <svg viewBox="0 0 10 8" aria-hidden="true"><path d={up ? 'M5 0 10 8H0z' : 'M0 0h10L5 8z'} /></svg>;
  return (
    <nav className={`lift${show ? ' in' : ''}`} aria-label="Lift" inert={!show}>
      <button type="button" aria-label="Up one deck" disabled={n <= 0} onClick={() => go(-1)}>{arrow(true)}</button>
      <p className={`spares${spares >= ALL_SPARES ? ' all' : ''}`}>{spares}/{ALL_SPARES}<span className="sr"> spare parts found</span></p>
      <button type="button" aria-label="Down one deck" disabled={n >= DECKS.length - 1} onClick={() => go(1)}>{arrow(false)}</button>
    </nav>
  );
}

/* ---------- the page ---------- */
const INTRO = 1.6; /* screens of scrolling between the desert and the bridge */
export default function Ship({ posts }: { posts: Post[] }) {
  const ready = useHydrated(), root = useRef<HTMLDivElement>(null), bridge = useRef<Bridge | null>(null), engine = useRef<Engine | null>(null), outCv = useRef<HTMLCanvasElement>(null), endCv = useRef<HTMLCanvasElement>(null), title = useRef<HTMLDivElement>(null), inside = useRef<HTMLDivElement>(null), bubble = useRef<HTMLDivElement>(null), voice = useRef<HTMLParagraphElement>(null), outs = useRef<{ day: Outside; night: Outside } | null>(null);
  const [fly, setFly] = useState<'ground' | 3 | 2 | 1 | 'up' | 'space'>('ground'), [show, setShow] = useState<{ v: ReactNode; label: string } | null>(null), [chat, setChat] = useState(false), [loud, setLoud] = useState(false), [calm, setCalm] = useState(false), [live, setLive] = useState(false), [aboard, setAboard] = useState(false), [home, setHome] = useState({ pad: false, yard: false }), [awake, setAwake] = useState(() => new Set<string>()), [here, setHere] = useState('top'), [spares, setSpares] = useState(0), dlg = useRef<HTMLDialogElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]), was = useRef(0);
  const open: Open = (v, label) => setShow({ v, label });

  useEffect(() => {
    const el = root.current!, still = matchMedia('(prefers-reduced-motion: reduce)').matches, day = new Outside(false), night = new Outside(true); outs.current = { day, night };
    // choose an art-pixel size that lands exactly on screen pixels, so nothing is ever blurry
    const fit = () => {
      stage.touch = matchMedia('(pointer: coarse)').matches; const dpr = devicePixelRatio || 1, vw = document.documentElement.clientWidth, wide = vw >= 1100;
      const S = wide ? Math.max(1, Math.floor(Math.min(((vw - 510) * dpr) / 284, (innerHeight * dpr) / 196))) / dpr : phoneScale(vw, dpr), cols = Math.ceil(vw / S - 0.01);
      stage.S = S; stage.shape(wide ? cols : 0); el.style.setProperty('--S', `${S}px`);
      for (const cv of [outCv.current!, endCv.current!]) { const h = Math.ceil(cv.parentElement!.clientHeight / S); if (cv.width !== cols || cv.height !== h) { cv.width = cols; cv.height = h; } cv.style.width = `${cols * S}px`; cv.style.height = `${h * S}px`; }
      day.size(outCv.current!.width, outCv.current!.height); night.size(endCv.current!.width, endCv.current!.height);
      const top = inside.current!.getBoundingClientRect().top + scrollY; stage.liftMin = top; stage.liftMax = top + el.scrollHeight; dispatchEvent(new Event('ship:fit'));
    };
    stage.opener = (id) => OPENERS[id]; stage.onTalk = (b, id) => nextLine(id, b.name, stage.launched); stage.bubble = bubble.current; stage.voice = voice.current;
    setSpares(memory.load().parts.length); stage.onParts = setSpares;
    stage.onWake = (id) => { day.awake.add(id); night.awake.add(id); setAwake((a) => new Set(a).add(id)); }; stage.onHere = setHere;
    fit(); const ro = new ResizeObserver(fit); ro.observe(el); addEventListener('resize', fit);
    stage.start(null, still, true); stage.open = still; setCalm(still); setLive(!still); if (still) { DECKS.forEach(([id]) => { day.awake.add(id); night.awake.add(id); }); setAboard(true); }
    const through = () => { const p = stage.still ? 0 : Math.max(0, Math.min(1, scrollY / (innerHeight * INTRO))); return p; };
    const a = stage.add(outCv.current!, (c) => {
      const p = through(); c.clearRect(0, 0, c.canvas.width, c.canvas.height); if (p < 1) day.arrive(c, p);
      if (stage.still) return; const t = title.current!, q = Math.max(0, 1 - p * 5); t.style.opacity = String(q); t.style.transform = `translateY(${-p * 60}vh)`; t.style.visibility = q ? '' : 'hidden';
      const k = 1 - 0.42 * Math.pow(1 - Math.min(1, p / 0.7), 2); inside.current!.style.transform = p < 0.72 ? `scale(${k})` : ''; outCv.current!.style.pointerEvents = p > 0.9 ? 'none' : '';
      const now = p > 0.9; if (now !== stage.open) { stage.enter(now); setAboard(now); }
    }, (dt) => day.tick(dt, 0, 0));
    const b = stage.add(endCv.current!, (c) => night.depart(c, stage.flight, stage.power), (dt) => night.tick(dt, stage.power, stage.flight));
    const lean = (e: PointerEvent) => { if (e.pointerType === 'mouse') day.pointer = night.pointer = (e.clientX / innerWidth - 0.5) * 2; }; addEventListener('pointermove', lean, { passive: true });
    const yard = new IntersectionObserver((es) => es.forEach((e) => setHome((h) => ({ ...h, [e.target === endCv.current ? 'yard' : 'pad']: e.isIntersecting }))), { rootMargin: '0px 0px -35% 0px' }); yard.observe(endCv.current!); if (still) yard.observe(outCv.current!); // the map belongs to the rooms, not the ground outside
    const list = timers.current; return () => { yard.disconnect(); a(); b(); stage.end(); ro.disconnect(); removeEventListener('resize', fit); removeEventListener('pointermove', lean); list.forEach(clearTimeout); };
  }, []);
  useEffect(() => { if (show) dlg.current?.showModal(); }, [show]);
  useEffect(() => { if (!live) return; if (awake.size === DECKS.length && was.current < DECKS.length) timers.current.push(setTimeout(() => stage.speakAs('Sajid', 'That’s every deck awake. She’s ready to fly.'), 6500)); was.current = awake.size; }, [awake, live]);
  useSteering();

  const ramp = (ms: number, f: (p: number) => void, end?: () => void) => { if (stage.still) { f(1); end?.(); return; } const t0 = performance.now(); const go = () => { const p = Math.min(1, (performance.now() - t0) / ms); f(p); sound.engines(stage.power); if (p < 1) requestAnimationFrame(go); else end?.(); }; go(); };
  const board = () => { if (stage.still) { inside.current?.scrollIntoView(); return; } const from = scrollY, to = innerHeight * INTRO + 2, html = document.documentElement; html.style.scrollBehavior = 'auto'; ramp(3200, (p) => { scrollTo(0, from + (to - from) * (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2)); }, () => { html.style.scrollBehavior = ''; }); };
  const launch = () => {
    if (fly !== 'ground') return; const still = stage.still, later = (ms: number, f: () => void) => timers.current.push(setTimeout(f, still ? 0 : ms));
    if (engine.current) engine.current.thrown = 1; document.getElementById('contact')?.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); stage.release();
    later(900, () => { setFly(3); sound.count(); }); later(1900, () => { setFly(2); sound.count(); }); later(2900, () => { setFly(1); sound.count(); });
    later(2300, () => ramp(1600, (p) => { stage.power = p * 0.8; }));
    later(3900, () => { setFly('up'); ramp(8500, (p) => { stage.flight = p * p * (3 - 2 * p); stage.power = p < 0.8 ? 0.85 + Math.sin(p * Math.PI) * 0.35 : 1.2 * (1 - p) * 4; }, () => { stage.power = 0; stage.launched = true; setFly('space'); sound.engines(0); }); });
  };
  const land = () => { setFly('ground'); if (engine.current) engine.current.thrown = 0; ramp(3400, (p) => { stage.flight = 1 - p * p * (3 - 2 * p); stage.power = 0.7 * Math.sin(p * Math.PI); }, () => { stage.power = 0; sound.engines(0); }); };
  const left = DECKS.length - awake.size;

  return (
    <div ref={root} className={`ship deep${live ? ' live' : ''}${calm ? ' calm' : ''}${aboard && !(calm && home.pad) ? ' aboard' : ''}${fly !== 'ground' && fly !== 'space' ? ' shake' : ''}`}>
      <header><Link href="#top" className="me">Sajid Tamboli</Link><nav aria-label="Main"><Link href="#zenius">Work</Link><Link href="#experience">Experience</Link><Link href="/blogs">Writing</Link><Link href="#contact">Contact</Link><Out href={RESUME}>Résumé</Out></nav></header>
      <main id="top">
        <div className="open" style={{ '--intro': INTRO } as CSSProperties}><div className="pin">
          <div ref={inside} id="inside" className="inside" inert={live && !aboard}>
            <Room id="top" h={128} on board="hud" deck={<Deck id="top" n={1} make={() => new Bridge()} h={128} label="The bridge. A captain and crew stand at their consoles under a long window." stand={150} spots={[{ x: 70, y: 98, label: 'ASK THE CREW', run: () => setChat(true) }]} use={(s) => { bridge.current = s; }} />}>
              <h2>Welcome aboard</h2>
              <p>Each deck below is something I built, and every machine on it works. The crew are called Blips. Talk to them.</p>
              <p>Kube has lost {ALL_SPARES} spare parts, one on every deck. Pick them up on your way down.</p>
              <p className="keys"><span className="mouse"><kbd>←</kbd> <kbd>→</kbd> walk me around <kbd>↑</kbd> <kbd>↓</kbd> take the lift <kbd>E</kbd> use things and talk <kbd>Space</kbd> jump</span><span className="mouse">Or just scroll, and click what looks interesting. Drag anyone to pick them up.</span><span className="touch">Scroll to go down. Tap anywhere and I’ll walk there. Tap a Blip to talk, or hold and drag to pick one up.</span></p>
              <div className="acts"><button type="button" className="btn" disabled={!ready} onClick={() => setChat(true)}>Ask the crew about me</button></div>
            </Room>
          </div>
          <div className="outside"><canvas ref={outCv} aria-hidden="true" /></div>
          <div className="title" ref={title}>
            <h1>I’m Sajid. <span>I&nbsp;ship&nbsp;AI.</span></h1>
            <p className="lead">AI &amp; Automation Engineer at AppZen, in Pune. This rocket holds everything I’ve built. Come aboard.</p>
            <div className="acts"><button type="button" className="btn" disabled={!ready} onClick={board}>Climb in</button><Link href="/brief" className="btn line">In a hurry? Read this</Link></div>
            {calm && <p className="note">Your system asks for less motion, so the ship is holding still. <button type="button" className="link wake" onClick={() => { stage.wake(); setCalm(false); }}>Bring it to life</button></p>}
          </div>
        </div></div>
        <Zenius ready={ready} on={awake.has('zenius')} /><Samiksha ready={ready} on={awake.has('samiksha')} /><Zendesk ready={ready} on={awake.has('zendesk')} /><F1 ready={ready} on={awake.has('f1')} open={open} /><Fun ready={ready} on={awake.has('fun')} /><Screening ready={ready} on={awake.has('earlier')} open={open} /><Crew on={awake.has('experience')} /><OffDuty ready={ready} on={awake.has('offduty')} />
        <Room id="writing" h={128} on={awake.has('writing')} board="print" deck={<Deck id="writing" n={10} make={() => new Radio()} h={128} label="The radio room. A robot in headphones types up a message beneath a map with a pin in Pune." spots={[{ x: 134, y: 70, label: 'READ THE LATEST', run: () => { if (posts[0]) window.location.assign(`/blogs/${posts[0].slug}`); } }, { x: 205, y: 70, label: 'ALL POSTS', run: () => window.location.assign('/blogs') }]} />}>
          <h2>Writing</h2>
          <ul className="posts">{posts.map((p) => <li key={p.slug}><Link href={`/blogs/${p.slug}`}>{p.title}</Link>{p.description && <p>{p.description}</p>}<em>{p.meta}</em></li>)}</ul>
          <div className="acts"><Link href="/blogs" className="link">All posts</Link></div>
        </Room>
        <Room id="engine" h={156} on={awake.has('engine')} board="steel" deck={<Deck id="engine" n={11} make={() => new Engine()} h={156} label="The engine room. Two robots feed crates into a furnace while a wizard stands by the launch lever." spots={[{ x: 183, y: 98, label: 'LAUNCH', run: launch }]} use={(s) => { engine.current = s; s.onLever = launch; }} />}>
          <h2>What she runs on</h2>
          <ul className="fuel">{FUEL.map((f) => <li key={f}>{f}</li>)}</ul>
          <p>{left > 0 ? `${left === 1 ? 'One deck is' : `${left} decks are`} still asleep. She’ll fly anyway.` : 'Every deck is awake. All that’s left is the lever.'}</p>
          <div className="acts"><button type="button" className="btn go" disabled={!ready || fly !== 'ground'} onClick={launch}>Pull the lever</button></div>
        </Room>
        <section id="contact" className={`end${fly === 'space' ? ' orbit' : ''}`}>
          <div className="outside"><canvas ref={endCv} aria-hidden="true" /></div>
          <div className="copy">
            <h2>{fly === 'space' ? 'We’re in orbit' : fly === 'up' ? 'Liftoff' : typeof fly === 'number' ? 'Stand back' : 'Got something to ship?'}</h2>
            <p className="mail"><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
            <p><Out href={LINKEDIN}>LinkedIn</Out>, <Out href={GH}>GitHub</Out>, <Out href={RESUME}>résumé</Out>, or <Link href="/contact">the contact form</Link>.</p>
            <div className="acts">{fly === 'space' ? <button type="button" className="btn" onClick={land}>Bring her home</button> : <button type="button" className="btn go" disabled={!ready || fly !== 'ground'} onClick={launch}>Launch the ship</button>}</div>
            <p className="note">{fly === 'space' ? 'Scroll up. There’s no gravity in there now.' : left > 0 ? `${DECKS.length - left} of her ${DECKS.length} decks are lit.` : `All ${DECKS.length} decks are lit.`}</p>
          </div>
        </section>
      </main>
      {typeof fly === 'number' && <div className="count" key={fly} aria-hidden="true">{fly}</div>}
      <Map awake={awake} here={here} spares={spares} show={aboard && !home.pad && !home.yard} />
      <Lift here={here} spares={spares} show={aboard && !home.pad && !home.yard} />
      <div ref={bubble} className="say" aria-hidden="true"><b /><p /></div><p ref={voice} className="sr" aria-live="polite" />
      <Chat open={chat} setOpen={setChat} ready={ready} mode={(m) => { if (bridge.current) bridge.current.mode = m; }}><button type="button" className="snd" aria-pressed={loud} disabled={!ready} onClick={() => { sound.set(!loud); setLoud(!loud); }}>Sound {loud ? 'on' : 'off'}</button></Chat>
      <dialog ref={dlg} className="show" aria-label={show?.label} onClose={() => setShow(null)} onClick={(e) => { if (e.target === dlg.current) dlg.current.close(); }}><div className="bar"><b>{show?.label}</b><button type="button" className="btn line" onClick={() => dlg.current?.close()}>Close</button></div>{show?.v}</dialog>
    </div>
  );
}
