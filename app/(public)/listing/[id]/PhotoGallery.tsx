'use client';

import { useState } from 'react';
import Image from 'next/image';
import { X, Expand } from 'lucide-react';

interface PhotoGalleryProps {
  photos: string[];
  title: string;
}

export default function PhotoGallery({ photos, title }: PhotoGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  if (!photos || photos.length === 0) {
    return (
      <div className="aspect-video rounded-2xl bg-gray-100 flex items-center justify-center text-gray-400 text-sm">
        No photos uploaded
      </div>
    );
  }

  const current = photos[activeIndex] ?? photos[0];

  return (
    <div className="space-y-2.5">
      <div
        onClick={() => setLightboxOpen(true)}
        className="group relative aspect-video rounded-2xl overflow-hidden bg-gray-100 cursor-zoom-in"
      >
        <Image
          src={current}
          alt={`${title} — photo ${activeIndex + 1}`}
          fill
          className="object-cover"
          priority
          sizes="(max-width: 768px) 100vw, 66vw"
        />
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxOpen(true);
          }}
          className="absolute bottom-3 right-3 bg-black/60 hover:bg-black/80 text-white text-xs px-3 py-1.5 rounded-full flex items-center gap-1.5 transition-colors"
        >
          <Expand size={13} />
          {activeIndex + 1} / {photos.length}
        </button>
      </div>

      {photos.length > 1 && (
        <div className="grid grid-cols-5 gap-2">
          {photos.map((p, i) => (
            <button
              key={`${p}-${i}`}
              type="button"
              onClick={() => setActiveIndex(i)}
              className={`relative aspect-square rounded-xl overflow-hidden bg-gray-100 border-2 transition-all ${
                i === activeIndex
                  ? 'border-brand-green ring-2 ring-brand-green/30'
                  : 'border-transparent opacity-75 hover:opacity-100'
              }`}
            >
              <Image src={p} alt={`Thumbnail ${i + 1}`} fill className="object-cover" sizes="120px" />
            </button>
          ))}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxOpen && (
        <div
          onClick={() => setLightboxOpen(false)}
          className="fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 text-white bg-white/10 hover:bg-white/20 p-2 rounded-full"
            aria-label="Close gallery"
          >
            <X size={22} />
          </button>
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl aspect-video rounded-xl overflow-hidden"
          >
            <Image src={current} alt={title} fill className="object-contain" sizes="100vw" />
          </div>
          {photos.length > 1 && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex gap-2 mt-4 overflow-x-auto max-w-full py-1"
            >
              {photos.map((p, i) => (
                <button
                  key={`lb-${i}`}
                  type="button"
                  onClick={() => setActiveIndex(i)}
                  className={`relative w-16 h-16 rounded-lg overflow-hidden border-2 flex-shrink-0 ${
                    i === activeIndex ? 'border-white' : 'border-transparent opacity-50'
                  }`}
                >
                  <Image src={p} alt="" fill className="object-cover" sizes="64px" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
