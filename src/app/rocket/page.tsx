import type { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import Ship, { type Post } from '@/components/ship/Ship';
import { shipBody, shipHead, siteCode } from '@/app/fonts';
import '@/styles/ship.css';
import '@/styles/decks.css';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'The rocket',
  description: 'Sajid Tamboli\'s work as a playable rocket ship: one working room per project, crewed by robots.',
  alternates: { canonical: '/rocket' },
};

async function latestPosts(): Promise<Post[]> {
  try {
    const posts = await prisma.blog.findMany({
      where: { published: true }, orderBy: { createdAt: 'desc' }, take: 2,
      select: { slug: true, title: true, description: true, readTime: true, createdAt: true },
    });
    return posts.map((p) => ({
      slug: p.slug, title: p.title, description: p.description,
      meta: `${p.createdAt.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })}${p.readTime ? `, ${p.readTime} minute read` : ''}`,
    }));
  } catch (e) {
    console.error('[/rocket] database unavailable:', e); // the page still works, with a link to all posts
    return [];
  }
}

export default async function RocketPage() {
  return <div className={`${shipBody.variable} ${shipHead.variable} ${siteCode.variable}`}><Ship posts={await latestPosts()} /></div>;
}
