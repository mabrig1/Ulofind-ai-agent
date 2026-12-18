'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Heart, Trash2 } from 'lucide-react';
import { useSaved } from '@/components/SavedContext';
import ListingCard, { type ListingCardProps } from '@/components/ListingCard';

export default function SavedListingsPage() {
  const { savedIds, clearSaved } = useSaved();
  const [listings, setListings] = useState<ListingCardProps[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (savedIds.length === 0) {
      setListings([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    fetch(`/api/listings?ids=${encodeURIComponent(savedIds.join(','))}`)
      .then((r) => r.json() as Promise<{ listings?: ListingCardProps[] }>)
      .then((d) => setListings(d.listings ?? []))
      .catch(() => setListings([]))
      .finally(() => setLoading(false));
  }, [savedIds]);

  return (
    <main className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">Saved Shortlist</h1>
          <p className="text-sm text-gray-500 mt-1">
            Compare your bookmarked lodges and shops before scheduling inspections.
          </p>
        </div>
        {savedIds.length > 0 && (
          <button
            onClick={clearSaved}
            className="flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 px-3 py-2 rounded-xl border border-red-100 transition-colors"
          >
            <Trash2 size={14} />
            Clear All
          </button>
        )}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-gray-100 animate-pulse aspect-[3/4]" />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-20 border border-dashed border-gray-200 rounded-3xl">
          <Heart size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-lg font-bold text-gray-700">No saved listings yet</p>
          <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
            Tap the heart icon on any room, flat, or shop to shortlist it here.
          </p>
          <div className="flex justify-center gap-3 mt-6">
            <Link
              href="/housing"
              className="px-6 py-2.5 rounded-full text-sm font-semibold text-white bg-brand-green"
            >
              Browse Housing
            </Link>
            <Link
              href="/shops"
              className="px-6 py-2.5 rounded-full text-sm font-semibold border border-gray-200 text-gray-700 hover:bg-gray-50"
            >
              Browse Shops
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {listings.map((l) => (
            <ListingCard key={String(l._id)} {...l} _id={String(l._id)} />
          ))}
        </div>
      )}
    </main>
  );
}
