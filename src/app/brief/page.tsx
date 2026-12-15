import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import Brief from '@/components/brief/Brief';
import type { Post } from '@/components/brief/gear';
import { filmHead, shipBody, shipHead } from '@/app/fonts';
import '@/styles/brief.css';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'The short version',
  description: 'Sajid Tamboli, AI & Automation Engineer at AppZen: Zenius, SAMIKSHA, Zendesk for Claude and F1 Strategy OS, in about a minute.',
  alternates: { canonical: '/brief' },
};

async function latestPosts(): Promise<Post[]> {
  try {
    const posts = await prisma.blog.findMany({
      where: { published: true }, orderBy: { createdAt: 'desc' }, take: 3,
      select: { slug: true, title: true, readTime: true, createdAt: true },
    });
    return posts.map((p) => ({
      slug: p.slug, title: p.title,
      meta: `${p.createdAt.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}${p.readTime ? `, ${p.readTime} minute read` : ''}`,
    }));
  } catch (e) {
    console.error('[/brief] database unavailable:', e); // the page still works, with a link to all posts
    return [];
  }
}

export default async function BriefPage() {
  return <div className={`${filmHead.variable} ${shipBody.variable} ${shipHead.variable}`}><Brief posts={await latestPosts()} /></div>;
}
