'use client';

import { type ReactNode, useEffect, useRef, useState } from 'react';
import { canned } from '@/lib/agentFallback';
import { blip, drawBlip } from './px';

const SUGGEST = ['What does Zenius do?', 'What is patented?', 'What are you working on now?'];
const bold = (t: string) => t.split(/\*\*(.+?)\*\*/g).map((p, i) => (i % 2 ? <b key={i}>{p}</b> : p));
type Mode = 'idle' | 'think' | 'talk';

export default function Chat({ open, setOpen, ready, mode, children }: { open: boolean; setOpen: (v: boolean) => void; ready: boolean; mode: (m: Mode) => void; children?: ReactNode }) {
  const [log, setLog] = useState<{ q: string; a: string }[]>([]), [text, setText] = useState(''), [state, setState] = useState<Mode>('idle');
  const box = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), face = useRef<HTMLCanvasElement>(null), timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined), now = useRef<Mode>('idle');
  const set = (m: Mode) => { now.current = m; setState(m); mode(m); };

  useEffect(() => { // Echo, the radio operator, sits on the button and watches the pointer
    const cv = face.current!, c = cv.getContext('2d')!, e = blip('Echo', 12, 22, { hat: 'phones' }), p = { x: 60, y: 0 }; let raf = 0; const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const look = (ev: PointerEvent) => { const b = cv.getBoundingClientRect(); p.x = 12 + (ev.clientX - b.left - b.width / 2) / 3; p.y = 13 + (ev.clientY - b.top - b.height / 2) / 3; };
    const draw = (t: number) => { if (!still) raf = requestAnimationFrame(draw); c.clearRect(0, 0, 24, 24); e.mood = now.current === 'think' ? 'effort' : now.current === 'talk' ? 'happy' : 'ok'; e.hop = now.current === 'talk' ? Math.abs(Math.sin(t / 130)) * 2 : 0; drawBlip(c, e, still ? 1 : t / 1000, p); };
    raf = requestAnimationFrame(draw); addEventListener('pointermove', look, { passive: true });
    return () => { cancelAnimationFrame(raf); removeEventListener('pointermove', look); clearInterval(timer.current); };
  }, []);
  useEffect(() => { if (open) input.current?.focus(); }, [open]);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [log]);

  const ask = async (q: string) => {
    q = q.trim(); if (!q || state !== 'idle') return;
    setText(''); set('think'); setLog((l) => [...l, { q, a: '' }]);
    let a = '';
    try { const r = await fetch('/api/ask', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q }) }); const d = await r.json().catch(() => ({})); a = r.ok && d.answer ? d.answer : canned(q).a; } catch { a = canned(q).a; }
    const put = (t: string) => setLog((l) => l.map((m, i) => (i === l.length - 1 ? { ...m, a: t } : m)));
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { put(a); set('idle'); return; }
    set('talk'); let n = 0; timer.current = setInterval(() => { n += 3; put(a.slice(0, n)); if (n >= a.length) { clearInterval(timer.current); set('idle'); } }, 16);
  };

  return (
    <div className={`comms${open ? ' open' : ''}`}>
      {open && (
        <div className="panel" role="dialog" aria-label="Ask the crew" onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
          <div className="log" ref={box} aria-live="polite" aria-busy={state !== 'idle'} tabIndex={0} role="region" aria-label="Conversation">
            {log.length === 0 && <><p>Echo here, on the radio. I answer from Sajid’s projects, résumé and posts, and I’ll say so when I don’t know.</p><div className="stack">{SUGGEST.map((s) => <button key={s} type="button" className="pick" onClick={() => ask(s)}>{s}</button>)}</div></>}
            {log.map((m, i) => <div key={i}><p className="q">{m.q}</p><p className="a">{m.a ? bold(m.a) : 'Looking it up…'}</p></div>)}
          </div>
          <form onSubmit={(e) => { e.preventDefault(); ask(text); }}><input ref={input} aria-label="Your question" placeholder="Ask about my work" maxLength={500} value={text} onChange={(e) => setText(e.target.value)} /><button className="btn" disabled={state !== 'idle' || !text.trim()}>Ask</button></form>
        </div>
      )}
      <div className="dock">{children}<button type="button" className="call" aria-expanded={open} disabled={!ready} onClick={() => setOpen(!open)}><canvas ref={face} width={24} height={24} aria-hidden="true" /><span>{open ? 'Close' : 'Ask the crew'}</span></button></div>
    </div>
  );
}
