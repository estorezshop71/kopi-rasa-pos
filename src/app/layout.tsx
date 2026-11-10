import './globals.css';
import type { ReactNode } from 'react';
import { Inter, JetBrains_Mono, Playfair_Display } from 'next/font/google';
import { AppProvider } from './AppProvider';

// next/font mengunduh saat build dan menyajikan font dari origin sendiri (tanpa CDN runtime; Security.md §8).
const serif = Playfair_Display({ subsets: ['latin'], variable: '--font-serif', display: 'swap' });
const sans = Inter({ subsets: ['latin'], variable: '--font-sans', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono', display: 'swap' });

export const metadata = { title: 'Kopi & Rasa POS', description: 'Aplikasi kasir (POS) demo untuk cafe — data tersimpan di browser.' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body><AppProvider>{children}</AppProvider></body>
    </html>
  );
}
