// Built-in answers, used when the model behind /api/ask is unavailable.
const KB: { k: string[]; src: string; a: string }[] = [
  { k: ['now', 'current', 'appzen', 'zenius', 'work', 'doing'], src: 'experience/appzen', a: "Right now I'm an AI & Automation Engineer I at AppZen — full-time since September 2026, after seven months as an Automation Intern. I took Zenius, our AI support chatbot, from an empty repo to production (Claude Sonnet 4.6 on AWS Bedrock). Hybrid GraphRAG across 150+ KB articles; token cost down ~90%, fabrication 28%→<15%." },
  { k: ['mcp', 'zendesk', 'protocol', 'guardrail'], src: 'projects/zendesk-mcp', a: "I built the Zendesk MCP that didn't exist — two open-source servers, 77+ tools, with guard-rails, 429-aware retries, bounded pagination, and a firewall against derailment. I also presented my paper, MCP Deep Researcher, at ICT4SD 2026 (accepted for Springer LNNS)." },
  { k: ['patent', 'bom', 'tata', 'samiksha'], src: 'projects/bom-comparator', a: "My proudest ship is SAMIKSHA (patented) — an NLP BOM comparator at Tata Motors, live across 5 departments, cutting comparison from hours to 1–2 minutes at 100% accuracy." },
  { k: ['f1', 'formula', 'race', 'strategy'], src: 'projects/f1-strategy-os', a: "F1 Strategy OS is a 64-dim Transformer on 5 years of FastF1 telemetry, <45ms CPU inference, ~92% podium accuracy, with a Next.js dashboard." },
  { k: ['education', 'degree', 'college', 'university', 'study', 'cgpa', 'btech'], src: 'about/education', a: "I hold a B.Tech in AI & Data Science with a Minor in Robotics from ADYPU, Pune — graduated June 2026, final CGPA 8.26 (Semester 8: 9.90). I also founded and taught a 150+ member AI/ML club." },
  { k: ['skill', 'stack', 'tech', 'tools'], src: 'toolkit', a: "Core stack: PyTorch, GraphRAG, MCP, FAISS, Docker, AWS, Postgres, Next.js. I care most about the plumbing around the model — reliability and guardrails." },
  { k: ['contact', 'reach', 'hire', 'github', 'resume', 'email'], src: 'contact', a: "Grab the résumé below, or find me as @Sajiiidddd on GitHub. Open to AI/ML roles and collaborations." },
  { k: ['who', 'about', 'jedi', 'force', 'yourself'], src: 'about', a: "I'm Sajid — strong with the Source, both the Force and open source. An AI/ML engineer in Pune who ships production intelligence and teaches it." },
];

const GENERIC = "I only know about Sajid's work — try asking about his AppZen role, the Zendesk MCP, the Tata Motors patent, F1 Strategy OS, his education, his stack, or how to reach him.";

export function canned(q: string) {
  const t = q.toLowerCase();
  let best: (typeof KB)[number] | null = null, sc = 0;
  for (const e of KB) { const s = e.k.reduce((a, w) => a + (t.includes(w) ? 1 : 0), 0); if (s > sc) { sc = s; best = e; } }
  return best && sc > 0 ? { a: best.a, src: best.src } : { a: GENERIC, src: null };
}
