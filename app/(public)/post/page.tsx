'use client';

import { Fragment, useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { CheckCircle, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import UploadZone from '@/components/UploadZone';

type Category = 'housing' | 'campus-shop' | 'town-shop' | '';

interface FormData {
  category: Category;
  title: string;
  description: string;
  price: string;
  priceType: 'per-year' | 'per-month';
  negotiable: boolean;
  housingType: string;
  location: string;
  nearUNN: boolean;
  distanceFromGate: string;
  amenities: string[];
  furnished: boolean;
  campusZone: string;
  allocationLetterAvailable: boolean;
  townArea: string;
  shopType: string;
  agentName: string;
  agentPhone: string;
  agentWhatsApp: string;
  agentEmail: string;
}

const AMENITIES = [
  'water',
  'light',
  'security',
  'borehole',
  'parking',
  'kitchen',
  'bathroom-inside',
  'fence',
];
const HOUSING_TYPES = [
  'room',
  'self-contained',
  'room-and-parlour',
  'flat',
  'apartment',
  'boys-quarter',
  'mini-flat',
];
const CAMPUS_ZONES = [
  'SUB',
  'faculty-canteen',
  'hostel-area',
  'library-axis',
  'engineering-area',
  'medical-area',
  'main-gate',
  'back-gate',
  'sports-complex',
  'other',
];
const TOWN_AREAS = [
  'ogige-market',
  'international-market',
  'university-road',
  'hilltop',
  'odim',
  'town-center',
  'enugu-road',
  'other',
];
const LOCATIONS = [
  'Hilltop',
  'Odim',
  'Independence Layout',
  'Onuiyi',
  'Ede-Oballa',
  'Other',
];

const INITIAL: FormData = {
  category: '',
  title: '',
  description: '',
  price: '',
  priceType: 'per-year',
  negotiable: false,
  housingType: '',
  location: '',
  nearUNN: false,
  distanceFromGate: '',
  amenities: [],
  furnished: false,
  campusZone: '',
  allocationLetterAvailable: false,
  townArea: '',
  shopType: '',
  agentName: '',
  agentPhone: '',
  agentWhatsApp: '',
  agentEmail: '',
};

function StepIndicator({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-2 mb-8">
      {[1, 2, 3].map((s, i) => (
        <Fragment key={s}>
          <div
            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
              step >= s ? 'text-white bg-brand-green' : 'bg-gray-200 text-gray-400'
            }`}
          >
            {step > s ? '✓' : s}
          </div>
          {i < 2 && (
            <div
              className={`flex-1 h-0.5 rounded ${
                step > s ? 'bg-brand-green' : 'bg-gray-200'
              }`}
            />
          )}
        </Fragment>
      ))}
    </div>
  );
}

export default function PostPage() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(INITIAL);
  const [photos, setPhotos] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [createdId, setCreatedId] = useState('');

  // Clean up object URLs on unmount to prevent memory leaks
  useEffect(() => {
    return () => {
      previews.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [previews]);

  function set<K extends keyof FormData>(key: K, value: FormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function toggleAmenity(a: string) {
    set(
      'amenities',
      form.amenities.includes(a)
        ? form.amenities.filter((x) => x !== a)
        : [...form.amenities, a]
    );
  }

  function handleFiles(files: File[]) {
    previews.forEach((url) => URL.revokeObjectURL(url));
    const next = [...photos, ...files].slice(0, 5);
    setPhotos(next);
    setPreviews(next.map((f) => URL.createObjectURL(f)));
  }

  function removePhoto(i: number) {
    URL.revokeObjectURL(previews[i]);
    setPhotos(photos.filter((_, j) => j !== i));
    setPreviews(previews.filter((_, j) => j !== i));
  }

  async function handleSubmit() {
    if (!form.agentName.trim() || !form.agentPhone.trim() || !form.price || !form.title.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }
    if (Number(form.price) <= 0) {
      toast.error('Please enter a valid price in Naira');
      return;
    }

    setLoading(true);
    try {
      const uploadedUrls: string[] = [];
      for (let i = 0; i < photos.length; i++) {
        setStatusText(`Uploading photo ${i + 1} of ${photos.length}…`);
        const fd = new FormData();
        fd.append('file', photos[i]);
        const res = await fetch('/api/upload', { method: 'POST', body: fd });
        const data = (await res.json()) as { url?: string; error?: string };
        if (!res.ok) throw new Error(data.error || 'Photo upload failed');
        if (data.url) uploadedUrls.push(data.url);
      }

      setStatusText('Publishing listing…');
      const res = await fetch('/api/listings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          photos: uploadedUrls,
        }),
      });
      const data = (await res.json()) as { _id?: string; error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not publish listing');
      setCreatedId(String(data._id));
      toast.success('Listing published!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setLoading(false);
      setStatusText('');
    }
  }

  if (createdId) {
    const baseUrl =
      typeof window !== 'undefined'
        ? window.location.origin
        : process.env.NEXT_PUBLIC_SITE_URL ?? 'https://ulofind.fintigen.com';
    const listingUrl = `${baseUrl}/listing/${createdId}`;
    const shareText = encodeURIComponent(
      `Check out "${form.title}" on UloFind: ${listingUrl}`
    );

    return (
      <main className="max-w-lg mx-auto px-4 py-16 text-center">
        <CheckCircle size={56} className="mx-auto mb-4 text-brand-green" />
        <h1 className="text-2xl font-extrabold text-gray-900 mb-2">Your listing is live!</h1>
        <p className="text-gray-500 mb-8">
          Students and shop seekers in Nsukka can now view and contact you directly.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href={`/listing/${createdId}`}
            className="inline-flex items-center justify-center gap-2 bg-brand-green text-white px-7 py-3 rounded-full font-semibold hover:opacity-90 transition-opacity"
          >
            View Your Listing <ExternalLink size={16} />
          </Link>
          <a
            href={`https://wa.me/?text=${shareText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white px-7 py-3 rounded-full font-semibold transition-colors"
          >
            Share on WhatsApp
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-extrabold text-gray-900 mb-1">Post a Listing</h1>
      <p className="text-gray-500 text-sm mb-6">
        Free. No account needed. Live in minutes across Nsukka.
      </p>
      <StepIndicator step={step} />

      {/* ── Step 1: Category ── */}
      {step === 1 && (
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-4">What are you listing?</h2>
          <div className="grid gap-3">
            {(
              [
                {
                  value: 'housing',
                  label: '🏠 Housing',
                  desc: 'Room, self-contained lodge, flat, apartment',
                },
                {
                  value: 'campus-shop',
                  label: '🏫 UNN Campus Shop',
                  desc: 'SUB, hostel areas, faculty canteens, library axis',
                },
                {
                  value: 'town-shop',
                  label: '🏪 Nsukka Town Shop',
                  desc: 'Ogige Market, University Road, Hilltop, Enugu Road',
                },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => set('category', opt.value)}
                className={`text-left p-4 rounded-2xl border-2 transition-colors ${
                  form.category === opt.value
                    ? 'border-brand-green bg-green-50'
                    : 'border-gray-200 hover:border-gray-300 bg-white'
                }`}
              >
                <p className="font-semibold text-gray-900">{opt.label}</p>
                <p className="text-sm text-gray-500 mt-0.5">{opt.desc}</p>
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={!form.category}
            onClick={() => setStep(2)}
            className="mt-6 w-full text-white py-3 rounded-2xl font-bold disabled:opacity-40 bg-brand-green"
          >
            Continue →
          </button>
        </div>
      )}

      {/* ── Step 2: Details ── */}
      {step === 2 && (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-gray-900">Property Details</h2>

          <input
            type="text"
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="Listing title *  e.g. Clean Self-Contained 5 Mins from UNN Back Gate"
            className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
          />

          {/* Housing fields */}
          {form.category === 'housing' && (
            <>
              <div className="grid sm:grid-cols-2 gap-3">
                <select
                  value={form.housingType}
                  onChange={(e) => set('housingType', e.target.value)}
                  className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none bg-white"
                >
                  <option value="">Select housing type</option>
                  {HOUSING_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t.replace(/-/g, ' ')}
                    </option>
                  ))}
                </select>
                <select
                  value={form.location}
                  onChange={(e) => set('location', e.target.value)}
                  className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none bg-white"
                >
                  <option value="">Select location</option>
                  {LOCATIONS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={form.distanceFromGate}
                onChange={(e) => set('distanceFromGate', e.target.value)}
                placeholder="Distance from UNN gate (optional, e.g. 5 mins walk from Back Gate)"
                className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none"
              />
              <div className="flex flex-wrap gap-5">
                <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.nearUNN}
                    onChange={(e) => set('nearUNN', e.target.checked)}
                    className="w-4 h-4 accent-green-700"
                  />
                  Near UNN campus
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={form.furnished}
                    onChange={(e) => set('furnished', e.target.checked)}
                    className="w-4 h-4 accent-green-700"
                  />
                  Furnished
                </label>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">Amenities</p>
                <div className="flex flex-wrap gap-2">
                  {AMENITIES.map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => toggleAmenity(a)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors capitalize ${
                        form.amenities.includes(a)
                          ? 'text-white border-brand-green bg-brand-green'
                          : 'border-gray-200 text-gray-600 bg-white'
                      }`}
                    >
                      {a.replace(/-/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Campus shop fields */}
          {form.category === 'campus-shop' && (
            <>
              <select
                value={form.campusZone}
                onChange={(e) => set('campusZone', e.target.value)}
                className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none bg-white"
              >
                <option value="">Select UNN campus zone</option>
                {CAMPUS_ZONES.map((z) => (
                  <option key={z} value={z}>
                    {z.replace(/-/g, ' ')}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={form.shopType}
                onChange={(e) => set('shopType', e.target.value)}
                placeholder="Shop type  e.g. Food canteen, Photocopy/Stationery, Boutique"
                className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none"
              />
              <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={form.allocationLetterAvailable}
                  onChange={(e) => set('allocationLetterAvailable', e.target.checked)}
                  className="w-4 h-4 accent-green-700"
                />
                Official UNN Allocation Letter available for inspection
              </label>
            </>
          )}

          {/* Town shop fields */}
          {form.category === 'town-shop' && (
            <>
              <select
                value={form.townArea}
                onChange={(e) => set('townArea', e.target.value)}
                className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none bg-white"
              >
                <option value="">Select Nsukka town area</option>
                {TOWN_AREAS.map((a) => (
                  <option key={a} value={a}>
                    {a.replace(/-/g, ' ')}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={form.shopType}
                onChange={(e) => set('shopType', e.target.value)}
                placeholder="Shop type  e.g. Lock-up shop, Plaza suite, Provision store"
                className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none"
              />
            </>
          )}

          {/* Price */}
          <div className="flex gap-3">
            <input
              type="number"
              min="1"
              value={form.price}
              onChange={(e) => set('price', e.target.value)}
              placeholder="Rent Price (₦) *"
              className="flex-1 border rounded-xl px-4 py-2.5 text-sm focus:outline-none"
            />
            <select
              value={form.priceType}
              onChange={(e) => set('priceType', e.target.value as 'per-year' | 'per-month')}
              className="border rounded-xl px-3 py-2.5 text-sm focus:outline-none bg-white"
            >
              <option value="per-year">/ Year</option>
              <option value="per-month">/ Month</option>
            </select>
          </div>
          <label className="flex items-center gap-2 cursor-pointer text-sm text-gray-700">
            <input
              type="checkbox"
              checked={form.negotiable}
              onChange={(e) => set('negotiable', e.target.checked)}
              className="w-4 h-4 accent-green-700"
            />
            Price is negotiable
          </label>

          <textarea
            value={form.description}
            onChange={(e) => set('description', e.target.value)}
            rows={4}
            placeholder="Describe power supply, water, total package/subsequent rent, landmarks…"
            className="w-full border rounded-xl px-4 py-2.5 text-sm resize-none focus:outline-none"
          />

          {/* Agent info */}
          <div className="border-t border-gray-100 pt-4 space-y-3">
            <p className="text-sm font-bold text-gray-800">Your Contact Details</p>
            <input
              type="text"
              value={form.agentName}
              onChange={(e) => set('agentName', e.target.value)}
              placeholder="Your full name *"
              className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none"
            />
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                type="tel"
                value={form.agentPhone}
                onChange={(e) => set('agentPhone', e.target.value)}
                placeholder="Phone number * (e.g. 0803...)"
                className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none"
              />
              <input
                type="tel"
                value={form.agentWhatsApp}
                onChange={(e) => set('agentWhatsApp', e.target.value)}
                placeholder="WhatsApp number (if different)"
                className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none"
              />
            </div>
            <input
              type="email"
              value={form.agentEmail}
              onChange={(e) => set('agentEmail', e.target.value)}
              placeholder="Email for inquiry alerts (optional)"
              className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none"
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="px-5 py-3 rounded-2xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              disabled={
                !form.title.trim() ||
                !form.price ||
                Number(form.price) <= 0 ||
                !form.agentName.trim() ||
                !form.agentPhone.trim()
              }
              className="flex-1 text-white py-3 rounded-2xl font-bold disabled:opacity-40 bg-brand-green"
            >
              Continue →
            </button>
          </div>
        </div>
      )}

      {/* ── Step 3: Photos ── */}
      {step === 3 && (
        <div className="space-y-5">
          <h2 className="text-lg font-bold text-gray-900">Upload Photos</h2>
          <p className="text-sm text-gray-500">
            Add up to 5 clear photos of the room, bathroom, compound, or shop front.
          </p>
          <UploadZone onFilesAccepted={handleFiles} />
          {previews.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {previews.map((src, i) => (
                <div
                  key={src}
                  className="relative aspect-square rounded-xl overflow-hidden bg-gray-100"
                >
                  <Image
                    src={src}
                    alt={`Preview ${i + 1}`}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(i)}
                    className="absolute top-1.5 right-1.5 bg-black/60 text-white text-xs w-6 h-6 rounded-full flex items-center justify-center hover:bg-black/80"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setStep(2)}
              disabled={loading}
              className="px-5 py-3 rounded-2xl border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              ← Back
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 text-white py-3 rounded-2xl font-bold disabled:opacity-50 bg-brand-green"
            >
              {loading ? statusText || 'Publishing…' : 'Post Listing Free'}
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
