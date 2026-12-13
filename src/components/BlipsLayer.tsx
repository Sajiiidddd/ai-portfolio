"use client";

import { useEffect, useRef } from "react";
import { createBlips } from "../../blips/blipsEngine";

/**
 * The Blips crew, playing in the free space beside the hero copy. The Developer
 * Pass is always visible; the crew boots and then wanders around it. Skipped on
 * screens without room (<1100px) and for prefers-reduced-motion, and paused
 * once the hero scrolls out of view.
 */
export default function BlipsLayer() {
  const regionRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const region = regionRef.current;
    const canvas = canvasRef.current;
    if (!region || !canvas) return;

    const allowed = matchMedia("(min-width: 1100px) and (prefers-reduced-motion: no-preference)");
    let engine: ReturnType<typeof createBlips> | null = null;
    const seen = new IntersectionObserver(([entry]) => engine?.setPaused(!entry.isIntersecting));

    const sync = () => {
      if (allowed.matches && !engine) {
        engine = createBlips(canvas, {
          film: false,
          getSize: () => ({ w: region.clientWidth, h: region.clientHeight }),
        });
        seen.observe(region);
      } else if (!allowed.matches && engine) {
        seen.disconnect();
        engine.destroy();
        engine = null;
      }
    };
    sync();
    allowed.addEventListener("change", sync);

    return () => {
      allowed.removeEventListener("change", sync);
      seen.disconnect();
      engine?.destroy();
    };
  }, []);

  return (
    <div ref={regionRef} className="ab-crew" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
