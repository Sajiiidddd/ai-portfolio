'use client';

import { useCallback, useEffect, useState } from 'react';
import Turnstile from '@/components/Turnstile';
import { LOGBOOK } from './lines';
import { stage } from './stage';

type Entry = { id: string; text: string; name: string; at: string };
const MAX = 140;
const day = (at: string) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

/** The crew's logbook on the off-duty deck: visitors leave a line, and the latest ones are shown. */
export default function Logbook({ on, ready }: { on: boolean; ready: boolean }) {
  const [list, setList] = useState<Entry[] | null>(null), [text, setText] = useState(''), [name, setName] = useState(''), [website, setWebsite] = useState(''), [token, setToken] = useState(''), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [signed, setSigned] = useState(false);
  const onToken = useCallback((t: string) => setToken(t), []);
  useEffect(() => {
    if (!on || list) return; let gone = false;
    fetch('/api/guestbook').then((r) => (r.ok ? r.json() : [])).then((d) => { if (!gone) setList(Array.isArray(d) ? d : []); }).catch(() => { if (!gone) setList([]); });
    return () => { gone = true; };
  }, [on, list]);
  const sign = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return; if (!text.trim()) { setMsg('Write something first.'); return; }
    setBusy(true); setMsg('');
    try {
      const r = await fetch('/api/guestbook', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ text, name, website, turnstileToken: token }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setMsg(typeof d.error === 'string' ? d.error : 'That didn’t go through. Try again.'); return; }
      setList((l) => [d as Entry, ...(l ?? [])]); setText(''); setSigned(true); stage.sayOn('offduty', LOGBOOK.signed[0], LOGBOOK.signed[1], true);
    } catch { setMsg('That didn’t go through. Try again.'); } finally { setBusy(false); }
  };
  return (
    <section className="logbook" aria-labelledby="logbook-title">
      <h3 id="logbook-title">The crew’s logbook</h3>
      {list && (list.length ? <ol className="entries">{list.slice(0, 12).map((e) => <li key={e.id}><b>{e.name}</b> {e.text} <time dateTime={e.at}>{day(e.at)}</time></li>)}</ol> : <p>No one has signed it yet. You could be first.</p>)}
      {signed ? <p role="status" className="done">Signed. Thanks for coming aboard.</p> : (
        <form onSubmit={sign}>
          <label><span>Your name <i>(optional)</i></span><input type="text" value={name} maxLength={40} autoComplete="nickname" disabled={!ready} onChange={(e) => setName(e.target.value)} /></label>
          <label><span>Leave a line before you go</span><textarea value={text} maxLength={MAX} rows={2} required disabled={!ready} onChange={(e) => { setText(e.target.value); setMsg(''); }} /></label>
          <input type="text" value={website} onChange={(e) => setWebsite(e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden="true" className="trap" />
          <Turnstile onToken={onToken} />
          <div className="row"><button type="submit" className="btn" disabled={!ready || busy}>{busy ? 'Signing…' : 'Sign the logbook'}</button><span className="left" aria-hidden="true">{MAX - text.length} left</span></div>
          {msg && <p role="alert" className="err">{msg}</p>}
        </form>
      )}
    </section>
  );
}
