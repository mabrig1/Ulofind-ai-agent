import Link from 'next/link';
import { Shield, Search, CheckCircle, Building2, Store } from 'lucide-react';
import { connectDB } from '@/lib/mongodb';
import Listing from '@/models/Listing';
import ListingCard, { type ListingCardProps } from '@/components/ListingCard';
import HomeSearch from '@/components/HomeSearch';

export const dynamic = 'force-dynamic';

async function getHomeData(): Promise<{
  featured: ListingCardProps[];
  activeCount: number;
}> {
  try {
    await connectDB();
    const activeFilter = {
      available: true,
      $or: [
        { expiresAt: { $exists: false } },
        { expiresAt: null },
        { expiresAt: { $gt: new Date() } },
      ],
    };

    const [featuredDocs, activeCount] = await Promise.all([
      Listing.find(activeFilter)
        .sort({ featured: -1, verified: -1, postedAt: -1 })
        .limit(6)
        .lean(),
      Listing.countDocuments(activeFilter),
    ]);

    return {
      featured: JSON.parse(JSON.stringify(featuredDocs)) as ListingCardProps[],
      activeCount,
    };
  } catch {
    return { featured: [], activeCount: 0 };
  }
}

export default async function HomePage() {
  const { featured, activeCount } = await getHomeData();

  return (
    <main>
      {/* ── Hero ── */}
      <section className="text-white text-center px-4 pt-16 pb-24 bg-brand-green">
        <p className="text-green-300 text-xs font-semibold uppercase tracking-widest mb-3">
          Nsukka · UNN Campus · Enugu State
        </p>
        <h1 className="text-4xl md:text-5xl font-extrabold leading-tight max-w-2xl mx-auto text-balance">
          Find Verified Housing &amp; Shops in Nsukka
        </h1>
        <p className="mt-4 text-green-100 text-base md:text-lg max-w-lg mx-auto">
          Rooms, self-contained lodges, flats &amp; campus shops — with multimodal Ada AI
          scam detection built in.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center mt-8">
          <Link
            href="/housing"
            className="bg-white font-bold px-8 py-3.5 rounded-full hover:bg-green-50 transition-colors text-brand-green inline-flex items-center justify-center gap-2"
          >
            <Building2 size={18} />
            Browse Housing
          </Link>
          <Link
            href="/shops"
            className="text-white font-bold px-8 py-3.5 rounded-full hover:opacity-90 transition-opacity bg-brand-gold inline-flex items-center justify-center gap-2"
          >
            <Store size={18} />
            Browse Shops
          </Link>
        </div>
      </section>

      {/* ── Floating search ── */}
      <HomeSearch />

      {/* ── Stats ── */}
      <section className="max-w-4xl mx-auto px-4 mt-12 mb-12">
        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            {
              stat: activeCount > 0 ? `${activeCount}+` : 'Nsukka',
              label: activeCount > 0 ? 'Live Listings' : 'Local Marketplace',
            },
            { stat: 'UNN + Town', label: 'Zones Covered' },
            { stat: 'Ada Vision', label: 'AI Document Check' },
          ].map((s) => (
            <div
              key={s.label}
              className="py-5 px-2 rounded-2xl border border-green-100 bg-green-50/70"
            >
              <p className="text-xl sm:text-2xl font-extrabold text-brand-green">{s.stat}</p>
              <p className="text-xs text-gray-500 mt-1">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Featured listings ── */}
      {featured.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 mb-14">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-xl md:text-2xl font-extrabold text-gray-900">
                Featured &amp; Recent Listings
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Handpicked rooms, lodges, and commercial spaces around UNN
              </p>
            </div>
            <Link
              href="/housing"
              className="text-sm font-semibold hover:underline text-brand-green"
            >
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {featured.map((l) => (
              <ListingCard key={String(l._id)} {...l} _id={String(l._id)} />
            ))}
          </div>
        </section>
      )}

      {/* ── How Ada protects you ── */}
      <section className="bg-gray-50 py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-2xl font-extrabold text-center text-gray-900 mb-2">
            How Ada AI Protects You
          </h2>
          <p className="text-center text-gray-500 text-sm mb-8 max-w-md mx-auto">
            Ada inspects tenancy agreements, allocation letters, and agent claims for Nsukka
            real estate red flags.
          </p>
          <div className="grid md:grid-cols-3 gap-5">
            {[
              {
                icon: <Search size={28} className="text-brand-green" />,
                title: '1. Search & Shortlist',
                desc: 'Filter lodges and shops by exact Nsukka area, budget, UNN proximity, and verified status.',
              },
              {
                icon: <Shield size={28} className="text-brand-green" />,
                title: '2. Scan Documents with Ada',
                desc: 'Upload PDFs or photos of tenancy agreements and UNN allocation letters for visual AI inspection.',
              },
              {
                icon: <CheckCircle size={28} className="text-brand-green" />,
                title: '3. Move In Safely',
                desc: 'Review your 0–100 safety score, red flags, and Nsukka legal verification steps before paying.',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm"
              >
                <div className="mb-3">{card.icon}</div>
                <h3 className="font-bold text-gray-900 mb-2">{card.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Fraud CTA banner ── */}
      <section className="bg-red-600 text-white py-12 px-4 text-center">
        <p className="text-xs uppercase tracking-widest text-red-200 mb-2">Stay Protected</p>
        <h2 className="text-2xl md:text-3xl font-extrabold mb-3">
          Pressured to pay inspection or key money fast?
        </h2>
        <p className="text-red-100 text-sm max-w-md mx-auto mb-7">
          Run a free multimodal fraud check powered by Ada AI — trained on fake landlords,
          double-renting, and forged UNN shop allocation letters.
        </p>
        <Link
          href="/verify"
          className="inline-block bg-white text-red-600 font-bold px-8 py-3.5 rounded-full hover:bg-red-50 transition-colors shadow-sm"
        >
          Run a Free Fraud Check →
        </Link>
      </section>
    </main>
  );
}
