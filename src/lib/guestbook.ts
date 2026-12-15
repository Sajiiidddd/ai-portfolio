// src/lib/guestbook.ts — the crew's logbook on the ship's off-duty deck.
// Entries are comments on one hidden, unpublished post, so they get the same moderation as blog comments (hide them in the admin).
import { prisma } from '@/lib/prisma';

export const GUESTBOOK = 'guestbook';
export const ENTRY_MAX = 140;
export const NAME_MAX = 40;

/** The hidden post the entries hang off. Made the first time someone signs. */
export const guestbookPost = () =>
  prisma.blog.upsert({
    where: { slug: GUESTBOOK },
    update: {},
    create: { slug: GUESTBOOK, title: 'Ship’s logbook', content: 'Signed by visitors from the off-duty deck of the ship.', published: false },
    select: { id: true },
  });
