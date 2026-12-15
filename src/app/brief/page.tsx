import type { Metadata } from 'next';
import Brief from '@/components/brief/Brief';
import { filmHead, shipBody, shipHead } from '@/app/fonts';
import '@/styles/brief.css';

export const metadata: Metadata = {
  title: 'The short version',
  description: 'Sajid Tamboli, AI & Automation Engineer at AppZen: Zenius, SAMIKSHA, Zendesk for Claude and F1 Strategy OS, in about a minute.',
  alternates: { canonical: '/brief' },
};

export default function BriefPage() {
  return <div className={`${filmHead.variable} ${shipBody.variable} ${shipHead.variable}`}><Brief /></div>;
}
