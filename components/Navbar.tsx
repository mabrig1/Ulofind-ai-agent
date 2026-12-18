'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Menu, X, Heart, Shield } from 'lucide-react';
import { useState } from 'react';
import { useSaved } from './SavedContext';

const navLinks = [
  { href: '/housing', label: 'Housing' },
  { href: '/shops', label: 'Shops' },
  { href: '/verify', label: 'Ada Fraud Check', icon: true },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const { savedIds } = useSaved();

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-gray-100 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2" onClick={() => setOpen(false)}>
          <span className="p-1.5 rounded-lg text-white bg-brand-green">
            <Home size={18} />
          </span>
          <div className="leading-tight">
            <p className="text-xl font-extrabold tracking-tight text-brand-green">
              UloFind
            </p>
            <p className="text-[10px] text-gray-400 hidden sm:block">
              Find it. Verify it. Move in.
            </p>
          </div>
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-5 text-sm font-medium">
          {navLinks.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex items-center gap-1.5 transition-colors ${
                  active
                    ? 'font-bold text-brand-green underline underline-offset-8 decoration-2'
                    : 'text-gray-700 hover:text-brand-green'
                }`}
              >
                {l.icon && <Shield size={15} className="text-brand-green" />}
                {l.label}
              </Link>
            );
          })}

          <Link
            href="/saved"
            className="relative flex items-center gap-1 text-gray-700 hover:text-brand-green transition-colors px-2 py-1"
            aria-label="Saved listings"
          >
            <Heart
              size={17}
              className={savedIds.length > 0 ? 'fill-red-500 text-red-500' : ''}
            />
            <span className="text-xs font-semibold">Saved</span>
            {savedIds.length > 0 && (
              <span className="ml-0.5 bg-brand-green text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                {savedIds.length}
              </span>
            )}
          </Link>

          <Link
            href="/post"
            className="text-white px-5 py-2 rounded-full font-semibold hover:opacity-90 transition-opacity bg-brand-green shadow-sm"
          >
            + Post Listing
          </Link>
        </div>

        {/* Mobile actions */}
        <div className="flex md:hidden items-center gap-3">
          <Link
            href="/saved"
            onClick={() => setOpen(false)}
            className="relative p-1.5 text-brand-green"
            aria-label="Saved listings"
          >
            <Heart
              size={20}
              className={savedIds.length > 0 ? 'fill-red-500 text-red-500' : ''}
            />
            {savedIds.length > 0 && (
              <span className="absolute -top-0.5 -right-1 bg-brand-green text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {savedIds.length}
              </span>
            )}
          </Link>
          <button
            className="text-brand-green"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-5 flex flex-col gap-3.5">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="text-base font-medium py-1.5 border-b border-gray-50 text-brand-green flex items-center gap-2"
              onClick={() => setOpen(false)}
            >
              {l.icon && <Shield size={16} />}
              {l.label}
            </Link>
          ))}
          <Link
            href="/saved"
            className="text-base font-medium py-1.5 border-b border-gray-50 text-brand-green flex items-center justify-between"
            onClick={() => setOpen(false)}
          >
            <span>Saved Shortlist</span>
            {savedIds.length > 0 && (
              <span className="bg-green-100 text-brand-green text-xs font-bold px-2 py-0.5 rounded-full">
                {savedIds.length}
              </span>
            )}
          </Link>
          <Link
            href="/post"
            className="text-white text-center py-3 rounded-full font-bold bg-brand-green mt-1"
            onClick={() => setOpen(false)}
          >
            Post Listing Free
          </Link>
        </div>
      )}
    </nav>
  );
}
