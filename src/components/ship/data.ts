/** Sajid's own details for the off-duty deck. The empty ones are still to come: until they are filled in, the deck stays general and invents nothing. */
export const ME = {
  cat: 'Kaju', // the cat's name: a cream Persian, the colour of a cashew
  bike: '', // the Classic 350's colour, as Royal Enfield names it
  coffee: '', // his usual order, written to follow "Brew makes", e.g. 'a flat white'
  games: [] as string[], // what's on the rig
  trips: [] as string[], // places for the trip planner to name
};
const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
/** The off-duty deck's notes, using the details above when there are any. */
export const OFF = {
  ride: () => `Sajid takes his ${ME.bike ? `${ME.bike} ` : ''}Royal Enfield Classic 350 for a lap of the deck. Listen for the thump.`,
  coffee: () => `Brew makes ${ME.coffee || 'a coffee'} and hands it to Sajid. He walks faster for a while.`,
  boot: (again: boolean) => (again ? `The rig is already running. Volt ${ME.games.length ? 'picks something else to play' : 'starts a new race'}.` : `The rig boots: fans spin up, the lights cycle, and ${ME.games.length ? any(ME.games) : 'a racing game'} starts.`),
  trip: () => `A paper plane leaves Pune, and a new pin goes on the map: ${ME.trips.length ? any(ME.trips) : 'somewhere new'}.`,
  laser: () => `Laser pointer on. ${ME.cat} chases the red dot for a little while.`,
};
export const EMAIL = 'tambolisajid65@gmail.com';
export const RESUME = 'https://drive.google.com/file/d/1dsQ68O5jGJnARZ-Iyz-LewcEGRuH9JER/view?usp=sharing';
export const GH = 'https://github.com/Sajiiidddd/';
export const LINKEDIN = 'https://www.linkedin.com/in/sajid-tamboli-b505022a8/';
export const F1_LIVE = 'https://f1-strategy-dashboard.vercel.app';

/* Zenius. The questions and pages come from this ship's made-up handbook, nothing to do with AppZen; the way the searches are combined is the real method. */
export type SearchId = 'faiss' | 'query' | 'rooty';
export const SEARCHERS: { id: SearchId; name: string; how: string; col: string }[] = [
  { id: 'faiss', name: 'Faiss', how: 'finds similar meaning', col: '#5db4ff' },
  { id: 'query', name: 'Query', how: 'finds exact words', col: '#ffd23f' },
  { id: 'rooty', name: 'Rooty', how: 'follows linked pages', col: '#7ac74f' },
];
export interface Asked { q: string; docs: { title: string; says: string }[]; found: Record<SearchId, number[]> }
export const QUESTIONS: Asked[] = [
  {
    q: 'Can I bring my cat on board?',
    docs: [
      { title: 'Pets in zero gravity', says: 'Cats are welcome, as long as they wear a harness for launch.' },
      { title: 'The cat form', says: 'Hand in the cat form a week before you fly.' },
      { title: 'Allergies on board', says: 'Ask the crew first, because everyone breathes the same air.' },
      { title: 'Hand luggage', says: 'A cat counts as hand luggage, up to 8 kg.' },
      { title: 'Things that float', says: 'Water bowls need a lid.' },
    ],
    found: { faiss: [0, 1, 2, 3], query: [0, 2, 4], rooty: [1, 0, 3] },
  },
  {
    q: 'The coffee machine floated away. What now?',
    docs: [
      { title: 'Catching loose equipment', says: 'Use the long net by the airlock, and never chase it through the engine room.' },
      { title: 'Who looks after the coffee', says: 'Tell Grub, who keeps a spare machine and strong opinions.' },
      { title: 'Magnetic mugs', says: 'Pour hot drinks into magnetic mugs only.' },
      { title: 'Lost property', says: 'Anything missing for a full orbit counts as lost.' },
      { title: 'Tying down the galley', says: 'Strap it to the counter before the next launch.' },
    ],
    found: { faiss: [1, 0, 4], query: [0, 3, 2], rooty: [0, 1, 4, 2] },
  },
];
/* Reciprocal Rank Fusion: a document scores 1 / (60 + its position) in every search that found it. */
export const fuse = (a: Asked, on: SearchId[]) => {
  const score = a.docs.map(() => 0);
  on.forEach((s) => a.found[s].forEach((d, i) => { score[d] += 1 / (61 + i); }));
  return score.map((s, d) => ({ d, s })).filter((x) => x.s > 0).sort((x, y) => y.s - x.s);
};

/* SAMIKSHA: a sample truck, nine parts. */
export const PARTS = ['Cargo box', 'Cab', 'Exhaust', 'Fuel tank', 'Headlamp', 'Bumper', 'Front wheel', 'Middle wheel', 'Rear wheel'];

/* Zendesk MCP. Tool names, arguments and behaviour match the public repo; the ticket data is invented. */
export const CALLS = [
  { ask: 'Get ticket 8821 with readable field names', call: 'get_ticket_custom_fields\n{ "ticket_id": 8821 }', note: 'Two fetches at once: the ticket, and your field names.', out: '{ "ticket_id": 8821,\n  "subject": "Invoice shows the wrong tier",\n  "custom_fields": [{\n    "field_label": "Account Tier",\n    "value_label": "Enterprise" }] }' },
  { ask: 'Find billing tickets from the last 7 days', call: 'search_tickets\n{ "query": "billing created>7days" }', note: 'Takes the full Zendesk search syntax.', out: '{ "count": 23, "results": [\n  { "id": 9014, "subject": "Charged twice" },\n  { "id": 9002, "subject": "Update billing email" },\n  … ] }' },
  { ask: 'Who changed ticket 8821, and when?', call: 'raw_api_call\n{ "method": "GET",\n  "path": "/tickets/8821/audits" }', note: 'No dedicated tool covers this, so Claude calls Zendesk directly.', out: '{ "audits": [{ "author_id": 41,\n  "created_at": "2026-12-01",\n  "events": [{ "field_name": "priority",\n    "value": "urgent" }] }] }' },
];
/* From the repo: the name "zendesk-mcp" on PyPI belongs to someone else's package. */
export const INSTALL = 'uvx --from git+https://github.com/Sajiiidddd/zendesk-mcp zendesk-mcp';

export const MOODS = ['Joy', 'Calm', 'Awe', 'Rage'] as const;
export type MoodName = (typeof MOODS)[number];

export const EARLIER: { n: string; d: string; t: string; v: string; p: string; src?: string }[] = [
  { n: 'Picasso', d: 'Tell it how you feel and it paints the feeling.', t: 'It reads emotion from text, voice or a face, paints it with Stable Diffusion XL and writes a short reading of the picture.', v: 'Picasso', p: 'image2.jpg', src: `${GH}emotion-to-art` },
  { n: 'Fashion Visual Search', d: 'Finds similar clothes from one photo.', t: 'A neural network describes each garment, PCA shrinks the description, and FAISS finds the closest matches.', v: 'fashion_visual', p: 'fashion_visual_upscaled.jpg', src: `${GH}fashion-visual-search` },
  { n: 'LipNet', d: 'Reads sentences from silent video of lips.', t: 'A rebuild of the LipNet paper: 90% accurate across 1,001 clips.', v: 'lipnet', p: 'lipnet_upscaled.jpg' },
  { n: 'Stock Forecasting', d: 'Puts ARIMA against XGBoost on Indian stocks.', t: 'Both models on the same data. XGBoost, given lagged and rolling features, won.', v: 'stock_market', p: 'stock_market.jpg', src: `${GH}-Stock-Analysis-using-ARIMA-and-XGBOOST` },
  { n: 'MedLink', d: 'Runs a hospital’s records.', t: 'Built for the Smart India Hackathon: patients, doctors and departments in one system, with automatic PDF reports.', v: 'hms', p: 'hms.png' },
  { n: 'Space Invaders', d: 'The first thing I ever built.', t: 'Python and Pygame, 2023. The cabinet on this deck is a tribute to it.', v: 'space_invaders', p: 'space_invaders.jpg' },
];

export const JOBS: { org: string; role: string; when: string; t: string; link?: string }[] = [
  { org: 'AppZen', role: 'AI & Automation Engineer I', when: 'September 2026 to now', t: 'Full-time, after seven months as an intern on the Global Support team.' },
  { org: 'AppZen', role: 'Automation Intern, Global Support', when: 'February to August 2026', t: 'Took Zenius from an empty repo to production on Kubernetes, and wrote two open-source Zendesk MCP servers with 77+ tools between them.' },
  { org: 'Tata Motors', role: 'AIML Intern, Engineering Change Management', when: 'July 2025 to January 2026', t: 'Built and patented SAMIKSHA, plus three more tools the engineering change and finance teams use.' },
  { org: 'Google Developer Group, ADYPU', role: 'AI/ML Lead', when: 'December 2024 to December 2025', t: 'Founded a club of 150+ members and taught 100+ students PyTorch from scratch.' },
  { org: 'ADYPU, Pune', role: 'B.Tech, AI & Data Science, minor in Robotics', when: '2023 to 2026', t: 'Graduated with a CGPA of 8.26. Presented my paper, MCP Deep Researcher, at ICT4SD 2026.', link: 'https://drive.google.com/file/d/1w342xDIS8TA1plpcMys6CfAS76Y7Wj38/view?usp=sharing' },
];
export const FUEL = ['Python', 'PyTorch', 'FAISS', 'GraphRAG', 'MCP', 'Claude on Bedrock', 'Postgres', 'FastAPI', 'Docker', 'Kubernetes', 'Next.js'];
