'use client';

import { Suspense, useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import ListingCard, { type ListingCardProps } from '@/components/ListingCard';
import { SlidersHorizontal, Search, RotateCcw } from 'lucide-react';

const housingTypes = [
  { value: '', label: 'All' },
  { value: 'room', label: 'Rooms' },
  { value: 'self-contained', label: 'Self-Contained' },
  { value: 'room-and-parlour', label: 'Room & Parlour' },
  { value: 'flat', label: 'Flat' },
  { value: 'apartment', label: 'Apartment' },
  { value: 'mini-flat', label: 'Mini Flat' },
  { value: 'boys-quarter', label: "Boys' Quarter" },
];

const locations = [
  'Hilltop',
  'Odim',
  'Independence Layout',
  'Onuiyi',
  'Ede-Oballa',
  'Other',
];

function SkeletonCard() {
  return <div className="rounded-2xl bg-gray-100 animate-pulse aspect-[3/4]" />;
}

function HousingContent() {
  const searchParams = useSearchParams();

  const [listings, setListings] = useState<ListingCardProps[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const [keyword, setKeyword] = useState(searchParams.get('q') ?? '');
  const [debouncedKeyword, setDebouncedKeyword] = useState(searchParams.get('q') ?? '');
  const [housingType, setHousingType] = useState(searchParams.get('housingType') ?? '');
  const [nearUNN, setNearUNN] = useState(searchParams.get('nearUNN') === 'true');
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [location, setLocation] = useState(searchParams.get('location') ?? '');
  const [sort, setSort] = useState('featured');
  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [showPriceFilter, setShowPriceFilter] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [keyword]);

  const fetchListings = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      category: 'housing',
      page: String(page),
      sort,
    });
    if (debouncedKeyword) params.set('q', debouncedKeyword);
    if (housingType) params.set('housingType', housingType);
    if (nearUNN) params.set('nearUNN', 'true');
    if (verifiedOnly) params.set('verified', 'true');
    if (location) params.set('location', location);
    if (minPrice) params.set('minPrice', minPrice);
    if (maxPrice) params.set('maxPrice', maxPrice);

    try {
      const res = await fetch(`/api/listings?${params}`);
      const data = (await res.json()) as {
        listings?: ListingCardProps[];
        pagination?: { total?: number; totalPages?: number };
      };
      setListings(data.listings ?? []);
      setTotal(data.pagination?.total ?? 0);
      setTotalPages(data.pagination?.totalPages ?? 1);
    } catch {
      setListings([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [
    page,
    sort,
    debouncedKeyword,
    housingType,
    nearUNN,
    verifiedOnly,
    location,
    minPrice,
    maxPrice,
  ]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  function resetFilters() {
    setKeyword('');
    setDebouncedKeyword('');
    setHousingType('');
    setNearUNN(false);
    setVerifiedOnly(false);
    setLocation('');
    setMinPrice('');
    setMaxPrice('');
    setSort('featured');
    setPage(1);
  }

  const hasActiveFilters =
    Boolean(keyword) ||
    Boolean(housingType) ||
    nearUNN ||
    verifiedOnly ||
    Boolean(location) ||
    Boolean(minPrice) ||
    Boolean(maxPrice);

  return (
    <main className="max-w-6xl mx-auto px-4 py-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900">Housing in Nsukka</h1>
          <p className="text-gray-500 mt-1 text-sm">
            Student lodges, self-contained rooms &amp; flats around UNN
          </p>
        </div>

        {/* Keyword search input */}
        <div className="relative w-full sm:w-72">
          <Search
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Search lodge, street, borehole…"
            className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-700"
          />
        </div>
      </div>

      {/* Housing type tabs */}
      <div className="flex flex-wrap gap-2 mb-4">
        {housingTypes.map((t) => (
          <button
            key={t.value}
            onClick={() => {
              setHousingType(t.value);
              setPage(1);
            }}
            className={`px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              housingType === t.value
                ? 'text-white border-brand-green bg-brand-green'
                : 'border-gray-200 text-gray-600 hover:border-gray-300 bg-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Quick filters & sorting */}
      <div className="flex flex-wrap items-center gap-3 mb-6 p-4 bg-gray-50 rounded-2xl border border-gray-100">
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={nearUNN}
            onChange={(e) => {
              setNearUNN(e.target.checked);
              setPage(1);
            }}
            className="w-4 h-4 rounded accent-green-700"
          />
          <span className="text-sm font-medium text-gray-700">Near UNN</span>
        </label>

        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={verifiedOnly}
            onChange={(e) => {
              setVerifiedOnly(e.target.checked);
              setPage(1);
            }}
            className="w-4 h-4 rounded accent-green-700"
          />
          <span className="text-sm font-medium text-gray-700">Verified only</span>
        </label>

        <select
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            setPage(1);
          }}
          className="border border-gray-200 rounded-xl px-3 py-1.5 text-sm text-gray-700 bg-white focus:outline-none"
        >
          <option value="">All Locations</option>
          {locations.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>

        <button
          onClick={() => setShowPriceFilter(!showPriceFilter)}
          className={`flex items-center gap-1.5 text-sm font-medium border rounded-xl px-3 py-1.5 bg-white transition-colors ${
            showPriceFilter || minPrice || maxPrice
              ? 'border-green-700 text-green-700'
              : 'border-gray-200 text-gray-600 hover:border-gray-300'
          }`}
        >
          <SlidersHorizontal size={14} />
          Budget
        </button>

        <div className="ml-auto flex items-center gap-2">
          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            aria-label="Sort listings"
            className="border border-gray-200 rounded-xl px-3 py-1.5 text-sm text-gray-700 bg-white focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Newest First</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="popular">Most Viewed</option>
          </select>

          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-red-600 px-2 py-1.5"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Price range inputs */}
      {showPriceFilter && (
        <div className="mb-6 p-4 bg-white rounded-2xl border border-gray-200 flex flex-wrap gap-4 items-end">
          <div>
            <label className="text-xs text-gray-500 block mb-1">Min Budget (₦)</label>
            <input
              type="number"
              value={minPrice}
              onChange={(e) => {
                setMinPrice(e.target.value);
                setPage(1);
              }}
              placeholder="e.g. 80000"
              step={10000}
              className="border rounded-xl px-3 py-1.5 text-sm w-36 focus:outline-none"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 block mb-1">Max Budget (₦)</label>
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                setPage(1);
              }}
              placeholder="e.g. 600000"
              step={10000}
              className="border rounded-xl px-3 py-1.5 text-sm w-36 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : listings.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <p className="text-lg font-semibold text-gray-600">No matching housing found</p>
          <p className="text-sm mt-1">Try broadening your location or budget filters.</p>
          {hasActiveFilters && (
            <button
              onClick={resetFilters}
              className="mt-4 text-sm font-semibold text-brand-green underline"
            >
              Clear all filters
            </button>
          )}
        </div>
      ) : (
        <>
          <p className="text-sm text-gray-500 mb-4">
            Showing {listings.length} of {total} listing{total !== 1 ? 's' : ''}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
            {listings.map((l) => (
              <ListingCard key={String(l._id)} {...l} _id={String(l._id)} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-10">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-4 py-2 rounded-xl border text-sm font-medium disabled:opacity-40 hover:bg-gray-50"
              >
                ← Previous
              </button>
              <span className="text-sm text-gray-600">
                Page {page} of {totalPages}
              </span>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-4 py-2 rounded-xl border text-sm font-medium disabled:opacity-40 hover:bg-gray-50"
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}

export default function HousingPage() {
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
      <HousingContent />
    </Suspense>
  );
}
