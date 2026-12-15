/* What the crew say when you talk to them. Everything about Sajid's work here is true; everything about the Blips is not. */
type Lines = Record<string, string[]>;
export const LINES: Record<string, Lines> = {
  top: {
    Kube: ['Press on. There are nine more decks below, and they’re all asleep.', 'Zenius runs on Kubernetes, deployed with Argo CD. I approve, obviously.', 'When you reach the engine room, pull the lever. I’ll say it was my idea.'],
    Echo: ['Ask me anything about Sajid. I’ve read every project and every post.', 'If I don’t know, I say so. House rule.'],
    Bit: ['Sajid lives in Pune. That clock is real, by the way.', 'PNQ is Pune’s airport code. That’s why she’s called PNQ-01.'],
    Hugo: ['Sajid started an AI club at university. 150 members! I was in charge of snacks.'],
    Visio: ['It’s a telescope. I’ve only ever used it to watch the cat.'],
  },
  zenius: {
    Faiss: ['I find pages that mean the same thing, even when no words match.', 'FAISS is a real vector search library. I’m named after it. No pressure.'],
    Query: ['I look for exact words. The method is called BM25. Old, quick, usually right.'],
    Rooty: ['I follow links from one page to the next. Put me to sleep and watch the answer change.'],
    Sonnet: ['I only write what the pages say, and I number my sources.', 'Zenius moved from OpenAI to Claude on AWS Bedrock. I was in favour. I’m biased.'],
  },
  samiksha: {
    Torch: ['The slow way takes about 10 to the power 15 comparisons. Sajid’s takes two or three hundred thousand.', 'Click any part of truck B. I’ll find it.'],
    Docky: ['It’s patented. I’m not allowed to hum near it.'],
    Tensor: ['100% accurate on more than 20 vehicle configurations. I checked. Twice.'],
  },
  zendesk: {
    Emcee: ['There was no official connector, so Sajid wrote one. It’s open source. Take it home.', 'When Zendesk says slow down, I wait exactly as long as it asks.'],
    Relay: ['Sixty tools on that wall. If none of them fits, there’s raw_api_call.'],
  },
  f1: {
    Pyo: ['Trained on five years of race data. I’ve never finished a lap. Unrelated.'],
    Turbo: ['Safety car! SAFETY CAR! Sorry. Reflex.', 'It calls the podium right about 92 times in 100. I call it zero.'],
    Moss: ['Each prediction takes under 45 milliseconds. On an ordinary processor.'],
  },
  fun: {
    Nimbus: ['Tell me how you feel. No, shorter. Perfect, that’s a painting.', 'The real Picasso reads your text, your voice or your face.'],
    Grub: ['The first game Sajid ever made. I hold the high score. Please don’t check.'],
  },
  earlier: { Dot: ['Six films tonight, and every one is a real demo.', 'LipNet reads lips, so please don’t whisper about the snacks.'] },
  experience: {
    Snooze: ['Zzz… five more minutes…', 'Zzz… is it launch yet…'],
    Moss: ['Seven months as an intern, then full-time. I watched it happen from this desk.'],
    Dot: ['Walk along the wall. Every corner is somewhere Sajid has worked or studied.'],
  },
  writing: { Visio: ['I do the typing. Sajid does the thinking. We split the credit.'] },
  engine: {
    Docky: ['She runs on Python and PyTorch, mostly. And crates.'],
    Pyo: ['Mind the furnace. It’s warmer than it looks. It looks very warm.'],
    Sudo: ['With great power comes one very large lever.', 'Go on. Pull it. I’m not allowed.'],
  },
};
/** The first thing said to a visitor on each deck, as the lights come on. */
export const OPENERS: Record<string, [string, string]> = {
  top: ['Kube', 'Captain on deck! No, wait, that’s me. Welcome aboard.'],
  zenius: ['Faiss', 'A visitor! Lights! Everybody look like you’re reading!'],
  samiksha: ['Torch', 'Two trucks that look the same. They aren’t.'],
  zendesk: ['Emcee', 'Welcome to the dock. The glowing one is Claude. Don’t poke it.'],
  f1: ['Turbo', 'Box, box! Oh. A visitor. Hello!'],
  fun: ['Nimbus', 'You look like a Joy. Or possibly a Rage.'],
  earlier: ['Dot', 'Shh, it’s starting. Sit anywhere.'],
  experience: ['Dot', 'Quiet, please. Snooze is asleep. Snooze is always asleep.'],
  writing: ['Visio', 'One moment, I’m in the middle of a sen'],
  engine: ['Sudo', 'At last. Somebody with hands.'],
};
const turn = new Map<string, number>();
/** Each Blip works through its lines in order, then starts again. */
export const nextLine = (deck: string, name: string) => { const all = LINES[deck]?.[name]; if (!all) return 'Beep.'; const k = deck + name, n = turn.get(k) ?? 0; turn.set(k, n + 1); return all[n % all.length]; };
