import { ME } from './data';

/* What the crew say. Everything about Sajid's work here is true; everything about the Blips is not.
   Each Blip starts with the facts, then, if you keep talking, tells you a little about themselves. */
type Lines = Record<string, string[]>;
export const LINES: Record<string, Lines> = {
  top: {
    Kube: ['Press on. There are ten more decks below, and they’re all asleep.', 'Zenius runs on Kubernetes, deployed with Argo CD. I approve, obviously.', 'When you reach the engine room, pull the lever. I’ll say it was my idea.', 'Between us, I’m not really the captain. I found the cap on a chair.', 'Sajid knows about the cap. He lets me keep it. Best boss on any ship.'],
    Echo: ['Ask me anything about Sajid. I’ve read every project and every post.', 'If I don’t know, I say so. House rule.', 'The crew ask me things too. Mostly where Hugo hides the snacks.'],
    Bit: ['Sajid lives in Pune. That clock is real, by the way.', 'PNQ is Pune’s airport code. That’s why she’s called PNQ-01.', 'Nobody asked me to keep the clock right. I just like knowing what time it is at home.'],
    Hugo: ['Sajid started an AI club at university. 150 members! I was in charge of snacks.', 'I’m still in charge of snacks. Nobody has checked.', 'Fine. They’re under the console. Don’t tell Echo.'],
    Visio: ['It’s a telescope. I’ve only ever used it to watch the cat.', 'The cat likes the off-duty deck best. There’s a box down there.'],
  },
  zenius: {
    Faiss: ['I find pages that mean the same thing, even when no words match.', 'FAISS is a real vector search library. I’m named after it. No pressure.', 'Query says I guess. I don’t guess. I estimate, confidently.'],
    Query: ['I look for exact words. The method is called BM25. Old, quick, usually right.', 'Faiss guesses. Lovely robot. Guesses.'],
    Rooty: ['I follow links from one page to the next. Put me to sleep and watch the answer change.', 'Every page links to another page. I’ve never reached the last one. I hope I never do.'],
    Sonnet: ['I only write what the pages say, and I number my sources.', 'Zenius moved from OpenAI to Claude on AWS Bedrock. I was in favour. I’m biased.', 'I even number my thoughts. This one is number three.'],
  },
  samiksha: {
    Torch: ['The slow way takes about 10 to the power 15 comparisons. Sajid’s takes two or three hundred thousand.', 'Click any part of truck B. I’ll find it.', 'I compare trucks all day. At night I dream about trucks. In my dreams they all match.'],
    Docky: ['It’s patented. I’m not allowed to hum near it.', 'I hum near everything else. The crates don’t mind. The crates love it.'],
    Tensor: ['100% accurate on more than 20 vehicle configurations. I checked. Twice.', 'I checked again while you were reading that. Still 100%.'],
  },
  zendesk: {
    Emcee: ['There was no official connector, so Sajid wrote one. It’s open source. Take it home.', 'When Zendesk says slow down, I wait exactly as long as it asks.', 'I carry the tools and Claude uses them. Good arrangement. I get the walking.'],
    Relay: ['Sixty tools on that wall. If none of them fits, there’s raw_api_call.', 'My favourite is tool 41. Nobody ever asks for tool 41.'],
  },
  f1: {
    Pyo: ['Trained on five years of race data. I’ve never finished a lap. Unrelated.', 'Turbo wants to drive. We don’t have a car. We have a chair, and I’m in it.'],
    Turbo: ['Safety car! SAFETY CAR! Sorry. Reflex.', 'It calls the podium right about 92 times in 100. I call it zero.', 'Everything is a race to me. Even this sentence. I won.'],
    Moss: ['Each prediction takes under 45 milliseconds. On an ordinary processor.', 'I wear the headphones for the telemetry. Also so I can’t hear Turbo.'],
  },
  fun: {
    Nimbus: ['Tell me how you feel. No, shorter. Perfect, that’s a painting.', 'The real Picasso reads your text, your voice or your face.', 'Grub keeps asking me to paint ‘hungry’. There is no ‘hungry’. There are four feelings.'],
    Grub: ['The first game Sajid ever made. I hold the high score. Please don’t check.', 'I also make the coffee. Made. Someone took my machine.', 'If you see it, it’s the shiny one with the little gauge.'],
  },
  earlier: { Dot: ['Six films tonight, and every one is a real demo.', 'LipNet reads lips, so please don’t whisper about the snacks.', 'I’ve seen every film a hundred times. The space invaders still make me jump.'] },
  experience: {
    Snooze: ['Zzz… five more minutes…', 'Zzz… is it launch yet…', 'Zzz… tell the cat… it can have… my blanket…'],
    Moss: ['Seven months as an intern, then full-time. I watched it happen from this desk.', 'Snooze is my desk partner. Very quiet. Excellent listener.'],
    Dot: ['Walk along the wall. Every corner is somewhere Sajid has worked or studied.', 'I usher in here too. Nobody ever sits down. It’s a bedroom.'],
  },
  offduty: {
    Rev: ['That’s Sajid’s bike, a Royal Enfield Classic 350. One cylinder, one big heartbeat.', 'Take it out and listen. Thump, thump, thump. Best sound on the ship.', 'I polish the tank every morning. It’s never dirty. I polish it anyway.'],
    Brew: ['Welcome to the off-duty deck. Everything down here is something Sajid loves.', 'Make him a coffee and watch him go. He walks faster for a while.', 'The machine? Borrowed. From Grub. Long-term.'],
    Volt: ['Sajid likes proper hardware. Real parts, real fans, real heat.', 'Boot the rig. I’ll watch the temperatures. I always watch the temperatures.', 'I open things up to see how they work. Then I put them back. Mostly.'],
  },
  writing: { Visio: ['I do the typing. Sajid does the thinking. We split the credit.', 'Sajid writes long posts. I type them up. I don’t have fingers, so it takes a while.'] },
  engine: {
    Docky: ['She runs on Python and PyTorch, mostly. And crates.', 'The blue and yellow crates are Python. I can carry two. Please don’t ask about three.'],
    Pyo: ['Mind the furnace. It’s warmer than it looks. It looks very warm.', 'I work two decks. Same pay on both. The pay is snacks.'],
    Sudo: ['With great power comes one very large lever.', 'Go on. Pull it. I’m not allowed.'],
  },
};
/** Said once, the first time you talk to them after the ship has flown. */
export const LATE: Record<string, Record<string, string>> = {
  top: { Kube: 'Captain’s log: we reached orbit. I didn’t do anything, but I’m writing it down.' },
  experience: { Snooze: 'Did we launch? Did I miss it? I missed it, didn’t I.' },
  engine: { Sudo: 'You pulled it! I always knew it would be you.' },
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
  offduty: ['Brew', 'Off-duty deck! Shoes off, coffee on.'],
  writing: ['Visio', 'One moment, I’m in the middle of a sen'],
  engine: ['Sudo', 'At last. Somebody with hands.'],
};
const turn = new Map<string, number>(), heard = new Set<string>();
/** Each Blip works through its lines in order, then starts again. After the launch, a few have something new to say first. */
export const nextLine = (deck: string, name: string, late = false) => {
  const k = deck + name, then = LATE[deck]?.[name]; if (late && then && !heard.has(k)) { heard.add(k); return then; }
  const all = LINES[deck]?.[name]; if (!all) return 'Beep.'; const n = turn.get(k) ?? 0; turn.set(k, n + 1); return all[n % all.length];
};

/** A line of a conversation: who says it (a Blip's name, 'me' for Sajid, 'cat' for Kaju) and what. */
export type Line = [who: string, text: string];
/** What the crew say to each other when you stand still and listen. */
export const CHATTER: Record<string, Line[][]> = {
  top: [
    [['Kube', 'Crew, look busy. We have a visitor.'], ['Echo', 'We are busy.'], ['Kube', 'Look busier.']],
    [['Bit', 'Kube, why do you wear the captain’s cap?'], ['Kube', 'It was on the captain’s chair.'], ['Bit', 'That’s Sajid’s chair.'], ['Kube', 'Then it’s a very lucky cap.']],
    [['Hugo', 'Snack report: three biscuits and one cat.'], ['Echo', 'The cat is not a snack.'], ['Hugo', 'The cat is not a snack. Noted.']],
  ],
  zenius: [
    [['Query', 'I found the exact words.'], ['Faiss', 'I found what they meant.'], ['Rooty', 'I found where they lead.'], ['Sonnet', 'And I’ll write the answer. With sources, before anyone asks.']],
    [['Faiss', 'Query, do you ever guess?'], ['Query', 'Never.'], ['Faiss', 'Not even a little?'], ['Query', 'That’s your department.']],
  ],
  samiksha: [
    [['Tensor', 'Truck B has a different headlamp.'], ['Torch', 'How can you tell?'], ['Tensor', 'I compared all nine parts. Twice. Then once more, for fun.']],
    [['Docky', 'Can I hum near the patent yet?'], ['Torch', 'No.'], ['Docky', 'Quietly?'], ['Torch', 'Docky.']],
  ],
  zendesk: [
    [['Relay', 'Sixty tools, and you always take the same three.'], ['Emcee', 'They’re the ones that work.'], ['Relay', 'They all work.'], ['Emcee', 'Then I have favourites.']],
    [['Emcee', 'Zendesk says slow down.'], ['Relay', 'How slow?'], ['Emcee', 'It tells me exactly. I wait exactly that long. Then off we go.']],
  ],
  f1: [
    [['Turbo', 'Box, box!'], ['Moss', 'We don’t have a car, Turbo.'], ['Turbo', 'Box, box, emotionally.']],
    [['Pyo', 'My model says Turbo shouts again in three, two…'], ['Turbo', 'SAFETY CAR!'], ['Pyo', 'Right again.']],
  ],
  fun: [
    [['Grub', 'Nimbus, paint me.'], ['Nimbus', 'How do you feel?'], ['Grub', 'Hungry.'], ['Nimbus', 'That’s not one of the four.']],
    [['Grub', 'Has anyone seen my coffee machine?'], ['Nimbus', 'Which one?'], ['Grub', 'The shiny one. The spare’s gone too.'], ['Nimbus', 'Try the off-duty deck. Sajid keeps his bike down there.']],
  ],
  earlier: [
    [['Dot', 'Popcorn, Sajid?'], ['me', 'Maybe after this one.'], ['Dot', 'I’ll put it on your tab. You don’t have a tab. I’ll start one.']],
    [['Dot', 'Which one’s your favourite?'], ['me', 'Whichever one I build next.'], ['Dot', 'Everyone says that.']],
  ],
  experience: [
    [['Dot', 'Should we wake Snooze?'], ['Moss', 'Only for the launch.'], ['Snooze', 'Zzz… launch?… Zzz…']],
    [['Moss', 'Intern in February, full-time by September.'], ['Dot', 'Did we have a party?'], ['Moss', 'We gave Snooze a blanket. Same thing.']],
  ],
  offduty: [
    [['Rev', 'Hear that? Thump, thump.'], ['Volt', 'The engine isn’t running.'], ['Rev', 'I can still hear it.']],
    [['Rev', 'Brew, is that Grub’s coffee machine?'], ['Brew', 'Borrowed.'], ['Rev', 'For how long?'], ['Brew', 'Long-term.']],
    [['Volt', 'The cat’s in the box again.'], ['Brew', 'Cats love boxes.'], ['Volt', 'It’s the box my graphics card came in.'], ['cat', 'Mrrp.']],
    [['Volt', 'The rig runs hot when it games.'], ['Brew', 'Can it warm a cup?'], ['Volt', 'Please don’t put coffee on the rig.']],
  ],
  writing: [
    [['Visio', 'Sajid, what’s the next post about?'], ['me', 'Whatever I build next.'], ['Visio', 'So, everything. Got it.']],
    [['Visio', 'I typed ‘launch’ three hundred times.'], ['me', 'Why?'], ['Visio', 'Practice.']],
  ],
  engine: [
    [['Sudo', 'Nobody touches the lever.'], ['Pyo', 'You said ‘somebody with hands’.'], ['Sudo', 'Somebody. Not anybody.']],
    [['Docky', 'More crates?'], ['Pyo', 'More crates.'], ['Docky', 'Python again?'], ['Pyo', 'It’s always Python.']],
  ],
};

/* When the visitor picks Sajid up and drops him. It gets worse each time, and is forgotten after a while. */
export const FURY = [
  ['Hey! Careful with him!', 'Oi! That’s our engineer!', 'We saw that. Gently, next time.', 'He has work to do, you know!'],
  ['Again?!', 'That’s twice now!', 'He’s not a toy!', 'Stop dropping Sajid!'],
  ['Right. Everyone, signs up.', 'This is now a protest.', 'We’ve formed a union. It has one rule.'],
  ['That’s it. Force field.', 'Shield’s up. Try it now.', 'Sudo, the shield, please!'],
];
export const OUCH = ['Ow. I’m fine. I’m fine.', 'The floor and I are getting to know each other.', 'Please. I have a launch to finish.', 'Thanks, crew.'];
export const SIGNS = ['NO', 'HANDS OFF', 'BOO', 'UNFAIR', 'GENTLY'];
export const GENTLE = ['Gently does it. Thank you.', 'Smooth landing.', 'That’s how you put an engineer down.'];
export const HELD = { grab: ['Whoa!', 'Hey! Put me down!', 'Whoa, whoa, whoa.'], long: ['I can see my desk from up here.', 'This isn’t in my job description.', 'OK, I’ve seen enough. Down, please.'] };
export const SHIELD = ['Nice try.', 'Force field. Sorry.', 'Not today.'];
export const POKE = { mouse: ['Hi! Click the floor and I’ll walk there.', 'You can pick me up. The crew won’t like it.', 'That tickles.'], touch: ['Hi! Tap the floor and I’ll walk there.', 'Hold and drag to pick me up. The crew won’t like it.', 'That tickles.'] };
/** A Blip that was dropped from a height. */
export const BUMP = ['Ow.', 'I was busy!', 'Rude.', 'Gently, please. I’m mostly box.', 'I’m telling Kube.'];
export const CAT = { pet: ['Prrrp.', 'Mrow.', 'Prrrrrr.'], belly: 'Prrrrrrrrr.', trap: 'MRRAOW!', caught: 'Every time.', refuse: 'Hss.', land: 'Cats always land on their feet. Still rude.', chase: 'Mrrp?!', lost: 'Mrrrow…?' };
/** The off-duty deck. */
export const DEN = {
  ride: ['Thump, thump. Best sound there is.', 'One lap of the deck. Felt like a highway.', 'Rev polished it again. I can tell.'],
  coffee: ['Coffee first. Then code.', 'Another one? Another one.', 'Is it too late to stop? It’s too late to stop.'],
  rig: ['It booted first try. Nobody tell it.', 'Fans up, temperatures fine. Let’s play.'],
  trip: ['Somewhere new. I’ll check the oil.', 'I’ll pack the coffee.', 'Is there Wi-Fi there?'],
};
/** The spare parts: one on every deck below the bridge. Kube wants them all before launch, but she flies without them. */
export const SPARES: Record<string, { name: string; found: Line[] }> = {
  zenius: { name: 'STAR CHART', found: [['me', 'A star chart, filed under S for ship.'], ['Faiss', 'I was going to read that.']] },
  samiksha: { name: 'SPARE BOLT', found: [['me', 'One spare bolt.'], ['Tensor', 'It matches. I checked. Twice.']] },
  zendesk: { name: 'POWER CABLE', found: [['me', 'A power cable.'], ['Emcee', 'That one’s not Claude’s. Probably. Take it.']] },
  f1: { name: 'FUEL CELL', found: [['Turbo', 'A fresh fuel cell! Fit it before the next stint.'], ['me', 'Copy that.']] },
  fun: { name: 'TIN OF PAINT', found: [['Nimbus', 'Hull paint. My best colour. It’s grey.'], ['me', 'It’s lovely.']] },
  earlier: { name: 'SPARE LENS', found: [['me', 'The projector’s spare lens.'], ['Dot', 'Shh. Take it quietly.']] },
  experience: { name: 'COMPASS', found: [['me', 'A compass. Points at the engine room, mostly.'], ['Dot', 'Don’t wake Snooze.']] },
  offduty: { name: 'SPARK PLUG', found: [['Rev', 'That’s from the bike! Fine. The ship needs it more.'], ['me', 'I’ll buy you a new one.']] },
  writing: { name: 'ANTENNA', found: [['me', 'A spare antenna. Now we’ll hear Pune from orbit.']] },
  engine: { name: 'IGNITION KEY', found: [['Sudo', 'The ignition key. I keep it somewhere safe. On the floor.'], ['me', 'Very safe.']] },
};
const WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'], word = (n: number) => WORDS[n] ?? String(n);
export const QUEST = {
  ask: 'One more thing. We’re missing ten spare parts, one on every deck. Pick them up on your way down?',
  left: (n: number) => { const w = word(n); return `${w[0].toUpperCase()}${w.slice(1)} ${n === 1 ? 'part is' : 'parts are'} still lying about down there.`; },
  done: 'That’s all ten parts. Kube’s going to be unbearable.',
  fitted: 'All ten parts fitted. She’s never run better.',
};
/** Signing the logbook on the off-duty deck. */
export const LOGBOOK = { signed: ['Brew', 'Signed and stamped. You’re crew now.'] as Line };
/** Said on the bridge to someone who has been aboard before. */
export const BACK = {
  dropped: (n: number) => `You’re back. Last time you dropped him ${n === 1 ? 'once' : n === 2 ? 'twice' : `${word(n)} times`}. We remember.`,
  kind: 'You’re back! Sajid said you were gentle last time.',
  hello: 'Welcome back aboard. The crew remember you.',
  fond: 'Mrrp! Mrrp!',
  wary: `${ME.cat} remembers last time. Give it a minute.`,
};
export const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
