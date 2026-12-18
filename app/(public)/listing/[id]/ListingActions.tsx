'use client';

import { Heart, Share2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSaved } from '@/components/SavedContext';

export default function ListingActions({
  listingId,
  title,
}: {
  listingId: string;
  title: string;
}) {
  const { isSaved, toggleSaved } = useSaved();
  const saved = isSaved(listingId);

  async function handleShare() {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // user cancelled
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast.success('Link copied to clipboard');
    } catch {
      toast.error('Could not copy link');
    }
  }

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={() => toggleSaved(listingId)}
        className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border transition-colors ${
          saved
            ? 'border-red-200 bg-red-50 text-red-600'
            : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
        }`}
      >
        <Heart size={14} className={saved ? 'fill-red-500 text-red-500' : ''} />
        {saved ? 'Saved' : 'Save'}
      </button>
      <button
        type="button"
        onClick={handleShare}
        className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 transition-colors"
      >
        <Share2 size={14} />
        Share
      </button>
    </div>
  );
}
