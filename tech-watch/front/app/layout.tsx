import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tech Watch',
  description: 'Agrégateur de veille tech : Hacker News, GitHub Trending et flux RSS.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <nav className="nav">
          <Link href="/" className="brand">
            Tech Watch
          </Link>
          <div className="nav-links">
            <Link href="/">Feed</Link>
            <Link href="/favorites">Favoris</Link>
            <Link href="/sources">Sources</Link>
            <Link href="/login">Connexion</Link>
          </div>
        </nav>
        <main className="container">{children}</main>
      </body>
    </html>
  );
}
