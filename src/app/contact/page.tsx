import Link from 'next/link';
import type { Metadata } from 'next';
import { ContactForm } from '@/features/contact';
import { loadWorks } from '@/shared/content';
import { Footer, Header } from '@/shared/ui';

export const metadata: Metadata = {
  title: 'Contact | Hania Tarek',
  robots: { index: false, follow: false },
};

export default function ContactPage() {
  const content = loadWorks();
  const pinterest = 'https://www.pinterest.com/tarekhania6/';
  return (
    <div className="page page--contact">
      <Header
        title={content.title}
        actions={
          <Link className="btn btn--ghost" href="/">
            ← Back to the museum
          </Link>
        }
      />
      <ContactForm pinterest={pinterest} />
      <Footer pinterest={pinterest} />
    </div>
  );
}
