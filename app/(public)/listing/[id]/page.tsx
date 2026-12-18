import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import mongoose from 'mongoose';
import Link from 'next/link';
import { MapPin, Phone, Shield, ShieldCheck, Eye } from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import Listing from '@/models/Listing';
import { formatWhatsAppNumber, formatNaira, formatLabel } from '@/lib/utils';
import LeadForm from './LeadForm';
import SimilarListings from './SimilarListings';
import PhotoGallery from './PhotoGallery';
import ListingActions from './ListingActions';

interface Props {
  params: Promise<{ id: string }>;
}

async function fetchListingById(id: string, incrementViews = false) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  try {
    await connectDB();
    const doc = incrementViews
      ? await Listing.findByIdAndUpdate(id, { $inc: { views: 1 } }, { new: true }).lean()
      : await Listing.findById(id).lean();
    return doc ? (JSON.parse(JSON.stringify(doc)) as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const listing = await fetchListingById(id, false);
  if (!listing) return { title: 'Listing Not Found' };

  const title = `${listing.title as string} — ${formatNaira(listing.price as number)}`;
  const description =
    (listing.description as string)?.slice(0, 155) ||
    `View ${listing.title as string} in Nsukka on UloFind.`;
  const photos = (listing.photos as string[]) ?? [];

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: photos.length > 0 ? [{ url: photos[0] }] : undefined,
    },
  };
}

function WaIcon() {
  return (
    <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" xmlns="http://www.w3.org/2000/svg">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
    </svg>
  );
}

export default async function ListingDetailPage({ params }: Props) {
  const { id } = await params;
  const listing = await fetchListingById(id, true);
  if (!listing) notFound();

  const photos = (listing.photos as string[]) ?? [];
  const waNumber = formatWhatsAppNumber(
    (listing.agentWhatsApp as string) || (listing.agentPhone as string)
  );
  const waLink = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Hi, I'm interested in "${listing.title}" listed on UloFind.`
  )}`;

  const rawLocation = (listing.location ?? listing.campusZone ?? listing.townArea ?? '') as string;
  const displayLocation = formatLabel(rawLocation);
  const category = listing.category as string;
  const isShop = category.includes('shop');

  const detailRows = [
    listing.housingType ? ['Housing Type', formatLabel(listing.housingType as string)] : null,
    listing.campusZone ? ['UNN Campus Zone', formatLabel(listing.campusZone as string)] : null,
    listing.townArea ? ['Town Area', formatLabel(listing.townArea as string)] : null,
    listing.location ? ['Location', listing.location] : null,
    listing.nearUNN ? ['Near UNN Campus', 'Yes ✓'] : null,
    listing.furnished ? ['Furnished', 'Yes ✓'] : null,
    listing.distanceFromGate ? ['Distance from Gate', listing.distanceFromGate] : null,
    listing.negotiable ? ['Negotiable', 'Yes'] : null,
    listing.allocationLetterAvailable ? ['UNN Allocation Letter', 'Available ✓'] : null,
    listing.shopType ? ['Shop Type', listing.shopType] : null,
  ].filter(Boolean) as [string, unknown][];

  const verifyUrl = `/verify?listingId=${encodeURIComponent(String(listing._id))}&type=${encodeURIComponent(category)}&title=${encodeURIComponent(String(listing.title))}`;

  return (
    <main className="max-w-5xl mx-auto px-4 py-6">
      {/* Breadcrumb + Save/Share */}
      <div className="flex items-center justify-between gap-3 flex-wrap mb-5">
        <nav className="text-xs text-gray-400 flex gap-1.5 flex-wrap items-center">
          <Link href="/" className="hover:underline">
            Home
          </Link>
          <span>/</span>
          <Link href={isShop ? `/shops?category=${category}` : '/housing'} className="hover:underline capitalize">
            {category.replace(/-/g, ' ')}
          </Link>
          <span>/</span>
          <span className="text-gray-600 truncate max-w-[200px]">{listing.title as string}</span>
        </nav>

        <ListingActions listingId={String(listing._id)} title={listing.title as string} />
      </div>

      {!listing.available && (
        <div className="mb-5 p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-sm font-semibold text-center">
          This property has been marked as TAKEN and is no longer available.
        </div>
      )}

      <div className="grid md:grid-cols-3 gap-7">
        {/* ── Left col: media + details ── */}
        <div className="md:col-span-2 space-y-6">
          <PhotoGallery photos={photos} title={listing.title as string} />

          {/* Title + badges + price */}
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {Boolean(listing.verified) && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                  <ShieldCheck size={13} /> UloFind Verified
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs text-gray-400">
                <Eye size={13} /> {Number(listing.views || 0).toLocaleString()} views
              </span>
            </div>

            <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 leading-tight">
              {listing.title as string}
            </h1>

            {displayLocation && (
              <div className="flex items-center gap-1.5 text-gray-500 text-sm mt-1.5">
                <MapPin size={15} />
                <span>{displayLocation}, Nsukka</span>
              </div>
            )}

            <div className="flex items-baseline gap-2 mt-3 flex-wrap">
              <p className="text-3xl font-extrabold text-brand-green">
                {formatNaira(listing.price as number)}
              </p>
              <span className="text-base text-gray-400">
                /{listing.priceType === 'per-year' ? 'per year' : 'per month'}
              </span>
              {Boolean(listing.negotiable) && (
                <span className="text-xs font-semibold text-green-700 bg-green-50 px-2.5 py-0.5 rounded-full">
                  Negotiable
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          {Boolean(listing.description) && (
            <div>
              <h2 className="font-bold text-gray-900 mb-2">Description</h2>
              <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">
                {listing.description as string}
              </p>
            </div>
          )}

          {/* Details table */}
          {(detailRows.length > 0 || ((listing.amenities as string[]) ?? []).length > 0) && (
            <div>
              <h2 className="font-bold text-gray-900 mb-3">Property Details</h2>
              <div className="rounded-2xl border border-gray-100 divide-y divide-gray-50 overflow-hidden bg-white">
                {detailRows.map(([key, val]) => (
                  <div key={key} className="flex justify-between px-4 py-2.5 text-sm">
                    <span className="text-gray-500">{key}</span>
                    <span className="font-medium text-gray-900 text-right">{String(val)}</span>
                  </div>
                ))}
                {((listing.amenities as string[]) ?? []).length > 0 && (
                  <div className="px-4 py-3 text-sm">
                    <span className="text-gray-500 block mb-2">Amenities</span>
                    <div className="flex flex-wrap gap-1.5">
                      {(listing.amenities as string[]).map((a) => (
                        <span
                          key={a}
                          className="bg-green-50 text-brand-green text-xs font-medium px-2.5 py-1 rounded-full capitalize"
                        >
                          {a.replace(/-/g, ' ')}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Contextual Verify CTA */}
          <Link
            href={verifyUrl}
            className="flex items-start gap-3 p-4 rounded-2xl border-2 border-amber-200 bg-amber-50 hover:bg-amber-100/80 transition-colors"
          >
            <Shield size={22} className="text-amber-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-bold text-amber-900 text-sm">
                Verify &ldquo;{listing.title as string}&rdquo; with Ada AI before paying
              </p>
              <p className="text-xs text-amber-700 mt-0.5">
                Upload the tenancy agreement or allocation letter to scan for Nsukka scam patterns →
              </p>
            </div>
          </Link>
        </div>

        {/* ── Right col: contact card ── */}
        <div>
          <div className="border border-gray-100 rounded-2xl p-5 shadow-sm sticky top-20 bg-white">
            <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">Listed by</p>
            <p className="font-bold text-gray-900 text-lg">{listing.agentName as string}</p>

            <div className="flex flex-col gap-2.5 mt-4">
              <a
                href={`tel:${listing.agentPhone as string}`}
                className="flex items-center justify-center gap-2 border-2 border-brand-green text-brand-green py-2.5 rounded-xl font-semibold text-sm transition-colors hover:bg-green-50"
              >
                <Phone size={16} />
                {listing.agentPhone as string}
              </a>
              {waNumber && (
                <a
                  href={waLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 text-white py-2.5 rounded-xl font-semibold text-sm hover:bg-green-600 transition-colors bg-green-500"
                >
                  <WaIcon />
                  Chat on WhatsApp
                </a>
              )}
            </div>

            <div className="mt-5 border-t border-gray-100 pt-5">
              <p className="text-sm font-bold text-gray-900 mb-3">Send an inquiry</p>
              <LeadForm listingId={String(listing._id)} listingTitle={listing.title as string} />
            </div>
          </div>
        </div>
      </div>

      {/* Similar listings */}
      <SimilarListings category={category} excludeId={String(listing._id)} />
    </main>
  );
}
