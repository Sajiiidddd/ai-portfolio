/** What the ship remembers about a visitor between visits. It stays in their own browser and is never sent anywhere. */
export type Log = { visits: number; drops: number; lastDrops: number; pets: number; parts: string[] };
const KEY = 'ship-log', VISIT = 'ship-visit';
const blank = (): Log => ({ visits: 0, drops: 0, lastDrops: 0, pets: 0, parts: [] });
const num = (v: unknown) => (typeof v === 'number' && v >= 0 && v < 1e6 ? Math.floor(v) : 0);

class Memory {
  log = blank();
  private loaded = false;
  /** Reads the log once. A new browser tab counts as a new visit, and last visit's drops move to `lastDrops`. */
  load() {
    if (this.loaded) return this.log; this.loaded = true;
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (s && typeof s === 'object') this.log = { visits: num(s.visits), drops: num(s.drops), lastDrops: num(s.lastDrops), pets: num(s.pets), parts: Array.isArray(s.parts) ? s.parts.filter((p: unknown) => typeof p === 'string').slice(0, 20) : [] };
      if (!sessionStorage.getItem(VISIT)) { sessionStorage.setItem(VISIT, '1'); this.log.visits++; this.log.lastDrops = this.log.drops; this.log.drops = 0; this.save(); }
    } catch { /* storage is off: the crew simply forget */ }
    return this.log;
  }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.log)); } catch { /* nothing to do */ } }
  get back() { return this.log.visits > 1; }
}
export const memory = new Memory();
