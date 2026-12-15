'use client';

import { type CSSProperties, useEffect, useRef } from 'react';
import { W } from './decksB';
import type { Scene } from './scene';
import { type Spot, stage } from './stage';

/** A deck's canvas. The scene is created in the browser and handed back through `use`. It fills its box, and the room grows to match. */
export function Deck<T extends Scene>({ make, h, label, use, spots, stand, id, n }: { make: () => T; h: number; label: string; use?: (s: T) => void; spots?: Spot[]; stand?: number; id?: string; n?: number }) {
  const ref = useRef<HTMLCanvasElement>(null), fns = useRef({ make, use }), here = useRef(spots);
  useEffect(() => { here.current = spots; });
  useEffect(() => {
    const cv = ref.current!, s = fns.current.make(), off = stage.deck(cv, s, { spots: () => here.current ?? [], stand, id, n }); fns.current.use?.(s); let held = false;
    const size = () => { const w = stage.geo.W, t = Math.max(s.h, Math.ceil(cv.parentElement!.clientHeight / stage.S - 0.01)); if (cv.width !== w || cv.height !== t) { cv.width = w; cv.height = t; } cv.style.width = `${w * stage.S}px`; cv.style.height = `${t * stage.S}px`; };
    size(); const ro = new ResizeObserver(size); ro.observe(cv.parentElement!); addEventListener('ship:fit', size);
    const at = (e: { clientX: number; clientY: number }) => { const b = cv.getBoundingClientRect(); return [((e.clientX - b.left) / b.width) * cv.width - stage.geo.IN, ((e.clientY - b.top) / b.height) * cv.height - (cv.height - s.h)] as const; };
    const send = (kind: 'down' | 'move' | 'up' | 'leave') => (e: PointerEvent) => {
      const p = at(e);
      if (stage.dragging) { s.pointer('move', ...p); if (kind === 'move') cv.style.cursor = stage.drag('move', ...p); else if (kind === 'up') { stage.drag('up', ...p); cv.style.cursor = stage.cursor(cv, ...p); } return; } // Sajid or the cat is in the visitor's hand
      // Sajid and the cat come before a Blip standing in front of them
      if (kind === 'down' && stage.pick(cv, ...p)) { s.pointer('move', ...p); held = true; cv.setPointerCapture(e.pointerId); e.preventDefault(); cv.style.cursor = 'grabbing'; return; }
      const cur = s.pointer(kind, ...p);
      cv.style.cursor = cur || stage.cursor(cv, ...p); if (e.pointerType === 'mouse') stage.point(kind === 'leave' ? null : cv);
      if (kind === 'down') held = cur === 'grabbing'; if (held && kind === 'down') { cv.setPointerCapture(e.pointerId); e.preventDefault(); }
    };
    const click = (e: MouseEvent) => { if (held) return; const [x, y] = at(e); if (s.hot(x, y)) s.hit(x, y); else stage.press(cv, x, y); };
    // on a touch screen, a finger that lands on someone holds the page still, so they can be dragged
    const touch = (e: TouchEvent) => { const f = e.touches[0]; if (!f || e.touches.length > 1) return; const [x, y] = at(f); if (s.near(x, y) || stage.someone(cv, x, y)) e.preventDefault(); };
    cv.addEventListener('touchstart', touch, { passive: false });
    const on = { click, pointerdown: send('down'), pointermove: send('move'), pointerup: send('up'), pointercancel: send('up'), pointerleave: send('leave') };
    Object.entries(on).forEach(([k, f]) => cv.addEventListener(k, f as EventListener));
    return () => { off(); ro.disconnect(); removeEventListener('ship:fit', size); stage.point(null); cv.removeEventListener('touchstart', touch); Object.entries(on).forEach(([k, f]) => cv.removeEventListener(k, f as EventListener)); };
  }, [stand, id, n]);
  return <div className="cv" style={{ '--h': h } as CSSProperties}><canvas ref={ref} className="deck" width={W} height={h} role="img" aria-label={label} /></div>;
}

/** Art-pixel size on phones: whole screen pixels when that fits, otherwise an exact fit, so the lift is never cropped off. */
export const phoneScale = (vw: number, dpr: number) => { const k = Math.max(1, Math.round((vw * dpr) / (W - 26))); return (vw * dpr) / k >= 280 ? k / dpr : vw / (W - 24); };

/** Keys for steering Sajid, shared by every page that has a deck on it. */
export function useSteering() {
  useEffect(() => { // steer Sajid: left and right to walk, up and down for the lift, E to use what he is standing at
    const side = (k: string) => (k === 'ArrowLeft' || k === 'a' || k === 'A' ? 'left' : k === 'ArrowRight' || k === 'd' || k === 'D' ? 'right' : null);
    const down = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement; if (stage.busy || stage.still || e.ctrlKey || e.metaKey || e.altKey || el.closest?.('input, textarea, select, dialog, .log, .term, video')) return;
      const s = side(e.key), idle = !el.closest?.('a, button'); if (s) { if (stage.steer(s, true)) e.preventDefault(); return; }
      if (!stage.driving) return;
      if (e.key === 'ArrowUp' || e.key === 'w') stage.ride(-1); else if (e.key === 'ArrowDown' || e.key === 's') stage.ride(1); else if (e.key === 'e' || e.key === 'E' || (e.key === 'Enter' && idle)) { if (!e.repeat) stage.use(); } else if (e.key === ' ' && idle) stage.jump(); else { if (e.key === 'Escape') stage.release(); return; }
      e.preventDefault();
    };
    const up = (e: KeyboardEvent) => { const s = side(e.key); if (s) stage.keys[s] = false; }, quit = () => { stage.keys.left = stage.keys.right = false; }, hand = () => stage.release();
    addEventListener('keydown', down); addEventListener('keyup', up); addEventListener('blur', quit); addEventListener('wheel', hand, { passive: true }); addEventListener('touchmove', hand, { passive: true });
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); removeEventListener('blur', quit); removeEventListener('wheel', hand); removeEventListener('touchmove', hand); };
  }, []);
}
