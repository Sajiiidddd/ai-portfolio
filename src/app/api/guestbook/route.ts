// src/app/api/guestbook/route.ts — read and sign the crew's logbook on the ship's off-duty deck.
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUserId } from '@/lib/auth';
import { attachUserCookie } from '@/lib/identity';
import { rateLimit, ipOf } from '@/lib/ratelimit';
import { sendMail, mailReady, siteUrl, emailShell, btn, escapeHtml } from '@/lib/mailer';
import { verifyTurnstile } from '@/lib/turnstile';
import { ENTRY_MAX, GUESTBOOK, NAME_MAX, guestbookPost } from '@/lib/guestbook';

export const dynamic = 'force-dynamic';

const shape = (c: { id: string; content: string; createdAt: Date; user: { name: string | null } | null }) => ({
  id: c.id, text: c.content, name: c.user?.name?.trim() || 'A visitor', at: c.createdAt.toISOString(),
});

// GET: the latest entries, newest first
export async function GET() {
  try {
    const post = await prisma.blog.findUnique({ where: { slug: GUESTBOOK }, select: { id: true } });
    if (!post) return NextResponse.json([]);
    const rows = await prisma.comment.findMany({
      where: { blogId: post.id, hidden: false },
      orderBy: { createdAt: 'desc' },
      take: 30,
      select: { id: true, content: true, createdAt: true, user: { select: { name: true } } },
    });
    return NextResponse.json(rows.map(shape));
  } catch (error) {
    console.error('[GET /api/guestbook]', error);
    return NextResponse.json({ error: 'The logbook is out of reach right now.' }, { status: 500 });
  }
}

// POST: sign it
export async function POST(request: NextRequest) {
  try {
    const { text, name, website, turnstileToken } = (await request.json().catch(() => null)) ?? {};

    // Honeypot: real visitors never fill this hidden field.
    if (typeof website === 'string' && website.trim() !== '') {
      return NextResponse.json({ error: 'Rejected' }, { status: 422 });
    }
    if (!(await rateLimit(`g:${ipOf(request)}`, 3, 60_000))) {
      return NextResponse.json({ error: 'That’s a lot of signing. Try again in a minute.' }, { status: 429 });
    }
    if (!(await verifyTurnstile(turnstileToken, ipOf(request)))) {
      return NextResponse.json({ error: 'Verification failed. Please retry.' }, { status: 403 });
    }
    const entry = typeof text === 'string' ? text.trim() : '';
    if (!entry) return NextResponse.json({ error: 'Write something first.' }, { status: 400 });
    if (entry.length > ENTRY_MAX) return NextResponse.json({ error: `Keep it under ${ENTRY_MAX} characters.` }, { status: 400 });
    if (name != null && (typeof name !== 'string' || name.length > NAME_MAX)) {
      return NextResponse.json({ error: `Names can be up to ${NAME_MAX} characters.` }, { status: 400 });
    }
    const who = typeof name === 'string' ? name.trim() : '';

    const { userId, isNew } = await getCurrentUserId();
    await prisma.user.upsert({
      where: { id: userId },
      update: who ? { name: who } : {},
      create: { id: userId, name: who || null, email: `${userId}@local.fake` },
    });
    const post = await guestbookPost();
    const made = await prisma.comment.create({
      data: { content: entry, blogId: post.id, userId },
      select: { id: true, content: true, createdAt: true, user: { select: { name: true } } },
    });

    // Tell the owner (best effort; never blocks the entry).
    try {
      const owner = process.env.OWNER_EMAIL;
      if (owner && mailReady()) {
        const signer = who || 'A visitor';
        await sendMail({
          to: owner,
          subject: `${signer} signed the ship’s logbook`,
          html: emailShell(
            'Logbook',
            `<p><strong style="color:#ece9e1">${escapeHtml(signer)}</strong> signed the logbook on the off-duty deck:</p>
             <blockquote style="margin:14px 0;padding:12px 16px;border-left:3px solid #ffc04d;background:#0c0c0c;border-radius:4px;color:#c9c9bf;white-space:pre-wrap">${escapeHtml(entry)}</blockquote>
             <p>${btn(`${siteUrl()}/admin`, 'Moderate in the admin →')}</p>`,
            'You receive these because OWNER_EMAIL is set on your site.'
          ),
          text: `${signer} signed the ship’s logbook:\n\n${entry}`,
        });
      }
    } catch (e) {
      console.error('[guestbook notify]', e);
    }

    const res = NextResponse.json(shape(made), { status: 201 });
    if (isNew) attachUserCookie(res, userId);
    return res;
  } catch (error) {
    console.error('[POST /api/guestbook]', error);
    return NextResponse.json({ error: 'The logbook is out of reach right now.' }, { status: 500 });
  }
}
