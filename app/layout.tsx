import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Toaster } from 'react-hot-toast';
import { SavedProvider } from '@/components/SavedContext';
import './globals.css';

const geistSans = localFont({
  src: './fonts/GeistVF.woff',
  variable: '--font-geist-sans',
  weight: '100 900',
});
const geistMono = localFont({
  src: './fonts/GeistMonoVF.woff',
  variable: '--font-geist-mono',
  weight: '100 900',
});

export const metadata: Metadata = {
  title: {
    default: 'UloFind — Find Verified Housing & Shops in Nsukka',
    template: '%s | UloFind Nsukka',
  },
  description:
    'Verified student lodges, flats, UNN campus shops, and town shops in Nsukka, Enugu State — protected by Ada multimodal AI fraud detection.',
  openGraph: {
    title: 'UloFind — Housing & Shops in Nsukka',
    description:
      'Browse rooms, self-contained lodges, and shops near UNN with Ada AI fraud verification.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <SavedProvider>
          {children}
          <Toaster position="top-center" />
        </SavedProvider>
      </body>
    </html>
  );
}
