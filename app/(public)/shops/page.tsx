'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import ListingCard, { type ListingCardProps } from '@/components/ListingCard';
import { Search, RotateCcw } from 'lucide-react';

type Tab = 'campus' | 'town';

const campusZones = [
  { value: '', label: 'All Zones' },
  { value: 'SUB', label: 'SUB' },
  { value: 'hostel-area', label: 'Hostel Areas' },
  { value: 'faculty-canteen', label: 'Faculty Canteens' },
  { value: 'library-axis', label: 'Library Axis' },
  { value: 'main-gate', label: 'Main Gate' },
  { value: 'back-gate', label: 'Back Gate' },
  { value: 'engineering-area', label: 'Engineering' },
  { value: 'medical-area', label: 'Medical Area' },
  { value: 'sports-complex', label: 'Sports Complex' },
];

const townAreas = [
  { value: '', label: 'All Areas' },
  { value: 'ogige-market', label: 'Ogige Market' },
  { value: 'international-market', label: "Int'l Market" },
  { value: 'university-road', label: 'University Rd' },
  { value: 'hilltop', label: 'Hilltop' },
  { value: 'odim', label: 'Odim' },
  { value: 'town-center', label: 'Town Center' },
  { value: 'enugu-road', label: 'Enugu Road' },
  { value: 'other', label: 'Other' },
];

function SkeletonCard() {
  return <div className="rounded-2xl bg-gray-100 animate-pulse aspect-[3/4]" />;
}

function ShopsContent() {
  const searchParams = useSearchParams();
  const initialCategory = searchParams.get('category');

  const [tab, setTab] = useState<Tab>(
    initialCategory === 'town-shop' ? 'town' : 'campus'
  );
  const [keyword, setKeyword] = useState(searchParams.get('q') ?? '');
  const [debouncedKeyword, setDebouncedKeyword] = useState(searchParams.get('q') ?? '');
  const [campusZone, setCampusZone] = useState('');
  const [townArea, setTownArea] = useState('');
  const [sort, setSort] = useState('featured');
  const [listings, setListings] = useState<ListingCardProps[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialCategory === 'town-shop') setTab('town');
    else if (initialCategory === 'campus-shop') setTab('campus');
  }, [initialCategory]);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedKeyword(keyword.trim()), 300);
    return () => clearTimeout(t);
  }, [keyword]);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      category: tab === 'campus' ? 'campus-shop' : 'town-shop',
      sort,
    });
    if (debouncedKeyword) params.set('q', debouncedKeyword);
    if (tab === 'campus' && campusZone) params.set('campusZone', campusZone);
    if (tab === 'town' && townArea) params.set('townArea', townArea);
    try {
      const res = await fetch(`/api/listings?${params}`);
      const data = (await res.json()) as {
        listings?: ListingCardProps[];
        pagination?: { total?: number };
      };
      setListings(data.listings ?? []);
      setTotal(data.pagination?.total ?? 0);
    } catch {
      setListings([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [tab, campusZone, townArea, debouncedKeyword, sort]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const filters = tab === 'campus' ? campusZones : townAreas;
  const activeFilter = tab === 'campus' ? campusZone : townArea;
  const setFilter = tab === 'campus' ? setCampusZone : setTownArea;

  return (
    <main className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">Shops in Nsukka</h1>
          <p className="text-gray-500 mt-1 text-sm">
            UNN campus kiosks, canteens &amp; Nsukka town commercial shops
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search boutique, canteen, plaza…"
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-700"
          />
        </div>
      </div>

      {/* Tab switcher + sort */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex border border-gray-200 rounded-2xl overflow-hidden w-fit shadow-sm">
          <button
            onClick={() => {
              setTab('campus');
              setCampusZone('');
            }}
            className={`px-5 py-2.5 text-sm font-semibold transition-colors ${
              tab === 'campus'
                ? 'text-white bg-brand-green'
                : 'text-gray-600 hover:bg-gray-50 bg-white'
            }`}
          >
            🏫 Inside UNN Campus
          </button>
          <button
            onClick={() => {
              setTab('town');
              setTownArea('');
            }}
            className={`px-5 py-2.5 text-sm font-semibold transition-colors ${
              tab === 'town'
                ? 'text-white bg-brand-green'
                : 'text-gray-600 hover:bg-gray-50 bg-white'
            }`}
          >
            🏪 Nsukka Town
          </button>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-700 bg-white focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Newest First</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>
          {(keyword || activeFilter) && (
            <button
              onClick={() => {
                setKeyword('');
                setDebouncedKeyword('');
                setCampusZone('');
                setTownArea('');
              }}
              className="flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-red-600 px-2 py-1.5"
            >
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>
      </div>

      {/* Zone/area filter chips */}
      <div className="flex flex-wrap gap-2 mb-6">
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              activeFilter === f.value
                ? 'text-white border-brand-green bg-brand-green'
                : 'border-gray-200 text-gray-600 hover:border-gray-300 bg-white'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-lg font-semibold text-gray-600">No shops found</p>
          <p className="text-sm mt-1">Try switching between UNN Campus and Nsukka Town.</p>
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500 mb-4">
            {total} shop{total !== 1 ? 's' : ''} available
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {listings.map((l) => (
              <ListingCard key={String(l._id)} {...l} _id={String(l._id)} />
            ))}
          </div>
        </>
      )}
    </main>
  );
}

export default function ShopsPage() {
  return (
    <Suspense
      fallback={
        <div className="max-w-6xl mx-auto px-4 py-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      }
    >
      <ShopsContent />
    </Suspense>
  );
}
