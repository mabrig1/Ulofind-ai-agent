'use client';

import { Suspense, useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { Shield, FileText, ExternalLink, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import UploadZone from '@/components/UploadZone';
import FraudReport, { type AiAnalysis } from '@/components/FraudReport';

type PropertyType = 'housing' | 'campus-shop' | 'town-shop' | '';

const LOADING_TEXTS = [
  'Ada is inspecting your property details…',
  'Scanning uploaded documents with Claude Vision & PDF analysis…',
  'Checking for Nsukka double-renting & fee scam patterns…',
  'Verifying UNN allocation & tenancy agreement clauses…',
  'Compiling your safety score and next steps…',
];

function AdaAvatar({ pulse = false }: { pulse?: boolean }) {
  return (
    <div
      className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto bg-brand-green shadow-lg shadow-green-950/50 ${
        pulse ? 'animate-pulse' : ''
      }`}
    >
      <Shield size={32} className="text-white" />
    </div>
  );
}

function LoadingState() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % LOADING_TEXTS.length), 2000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="text-center py-14">
      <AdaAvatar pulse />
      <p className="text-green-400 font-semibold text-lg mt-5 transition-all">
        {LOADING_TEXTS[idx]}
      </p>
      <p className="text-gray-400 text-sm mt-2">
        Multimodal document &amp; scam check takes 8–18 seconds.
      </p>
      <div className="flex justify-center gap-1.5 mt-6">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-2 h-2 rounded-full bg-green-500 animate-bounce"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
}

function SectionLabel({ number, label }: { number: number; label: string }) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold flex-shrink-0 bg-brand-green text-white">
        {number}
      </span>
      <h2 className="text-white font-bold text-base">{label}</h2>
    </div>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="rounded-2xl border border-gray-800 p-5"
      style={{ backgroundColor: '#0d1f3c' }}
    >
      {children}
    </div>
  );
}

function VerifyContent() {
  const searchParams = useSearchParams();
  const linkedListingId = searchParams.get('listingId') ?? '';
  const linkedTitle = searchParams.get('title') ?? '';
  const initialType = (searchParams.get('type') ?? '') as PropertyType;

  const [propertyType, setPropertyType] = useState<PropertyType>(
    ['housing', 'campus-shop', 'town-shop'].includes(initialType) ? initialType : ''
  );
  const [description, setDescription] = useState(
    linkedTitle ? `Checking UloFind listing: "${linkedTitle}".

Agent told me: ` : ''
  );
  const [engisResult, setEngisResult] = useState('');
  const [docFiles, setDocFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ aiAnalysis: AiAnalysis } | null>(null);

  const showEngis = propertyType === 'campus-shop' || propertyType === 'town-shop';

  function handleDocs(files: File[]) {
    setDocFiles((prev) => [...prev, ...files].slice(0, 3));
  }

  async function handleSubmit() {
    if (!propertyType) {
      toast.error('Please select a property type');
      return;
    }
    if (!description.trim()) {
      toast.error('Please describe the property and agent claims');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const uploadedUrls: string[] = [];
      for (const file of docFiles) {
        const fd = new FormData();
        fd.append('file', file);
        const uploadRes = await fetch('/api/upload', { method: 'POST', body: fd });
        const uploadData = (await uploadRes.json()) as { url?: string; error?: string };
        if (!uploadRes.ok) {
          throw new Error(uploadData.error || 'Document upload failed');
        }
        if (uploadData.url) uploadedUrls.push(uploadData.url);
      }

      const res = await fetch('/api/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId: linkedListingId || undefined,
          propertyType,
          userDescription: description,
          engisResult: engisResult.trim() || undefined,
          documentsUploaded: uploadedUrls,
        }),
      });

      const data = (await res.json()) as { error?: string; aiAnalysis: AiAnalysis };
      if (!res.ok) throw new Error(data.error || 'Verification failed');
      setResult(data);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : 'Ada encountered an error. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-brand-navy">
      <div className="max-w-2xl mx-auto px-4 py-10">
        {/* ── Ada header ── */}
        <div className="text-center mb-10">
          <AdaAvatar />
          <div className="inline-flex items-center gap-1.5 bg-green-950/80 border border-green-800/60 text-green-300 text-xs font-semibold px-3 py-1 rounded-full mt-4">
            <Sparkles size={12} /> Multimodal Document &amp; Scam Inspector
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-white mt-3">
            Ada — Property Fraud Detector
          </h1>
          <p className="text-gray-400 mt-2 text-sm max-w-md mx-auto leading-relaxed">
            Upload tenancy agreements, receipts, or UNN allocation letters (PDF/JPG/PNG) and
            describe what the agent told you.
          </p>
        </div>

        {linkedTitle && !result && !loading && (
          <div className="mb-5 rounded-xl border border-emerald-700/60 bg-emerald-950/40 px-4 py-3 text-xs text-emerald-200">
            Linked to UloFind listing: <strong>{linkedTitle}</strong>. Add what the agent
            requested or upload documents they sent you.
          </div>
        )}

        {!loading && !result && (
          <div className="space-y-5">
            {/* ── Step 1: Property type ── */}
            <Card>
              <SectionLabel number={1} label="What type of property is this?" />
              <div className="grid grid-cols-3 gap-3">
                {(
                  [
                    { value: 'housing', label: '🏠', sub: 'Housing' },
                    { value: 'campus-shop', label: '🏫', sub: 'Campus Shop' },
                    { value: 'town-shop', label: '🏪', sub: 'Town Shop' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPropertyType(opt.value)}
                    className={`py-4 rounded-xl border-2 text-center transition-all ${
                      propertyType === opt.value
                        ? 'border-green-500 bg-green-900/40'
                        : 'border-gray-700 hover:border-gray-600 bg-white/5'
                    }`}
                  >
                    <span className="text-2xl block">{opt.label}</span>
                    <span
                      className={`text-xs font-semibold mt-1 block ${
                        propertyType === opt.value ? 'text-green-300' : 'text-gray-400'
                      }`}
                    >
                      {opt.sub}
                    </span>
                  </button>
                ))}
              </div>
            </Card>

            {/* ── Step 2: Description ── */}
            <Card>
              <SectionLabel number={2} label="Describe the property & payment terms" />
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={6}
                placeholder={`Tell Ada about this property — address, rent & caution fees, whose bank account you were asked to pay into, and anything suspicious.

e.g. Caretaker says the lodge is at Hilltop behind Fidelity. Asking for ₦25k inspection + form fee before showing the room or meeting the landlord…`}
                className="w-full rounded-xl px-4 py-3 text-sm text-gray-200 resize-none focus:outline-none focus:ring-2 focus:ring-green-600 border border-gray-700 placeholder-gray-500 bg-brand-navy"
              />
              <p className="text-xs text-gray-400 mt-2">
                Include exact fees, account name mismatches, or pressure tactics for the sharpest analysis.
              </p>
            </Card>

            {/* ── Step 3: Documents ── */}
            <Card>
              <SectionLabel number={3} label="Upload documents for visual AI scan (optional)" />
              <p className="text-gray-400 text-xs mb-3">
                Ada directly reads PDFs &amp; photos of Tenancy Agreements, UNN Allocation Letters,
                Receipts, or C of O.
              </p>
              <UploadZone
                onFilesAccepted={handleDocs}
                accept={{ 'image/*': [], 'application/pdf': [] }}
                maxFiles={3}
                label="Drag & drop PDFs or photos, or click to browse (max 3)"
                dark
              />
              {docFiles.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {docFiles.map((f, i) => (
                    <li
                      key={`${f.name}-${i}`}
                      className="flex items-center gap-2 text-xs text-gray-300 bg-white/5 px-3 py-2 rounded-lg"
                    >
                      <FileText size={14} className="text-green-400 flex-shrink-0" />
                      <span className="truncate">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => setDocFiles(docFiles.filter((_, j) => j !== i))}
                        className="text-gray-400 hover:text-red-400 ml-auto flex-shrink-0 font-bold"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            {/* ── Step 4: ENGIS (shops only) ── */}
            {showEngis && (
              <Card>
                <SectionLabel number={4} label="ENGIS Land Registry / UNN Estate Check" />
                <textarea
                  value={engisResult}
                  onChange={(e) => setEngisResult(e.target.value)}
                  rows={3}
                  placeholder="Optional: Paste any Enugu State Geographic Information System (ENGIS) or UNN Estate Dept reference details…"
                  className="w-full rounded-xl px-4 py-3 text-sm text-gray-200 resize-none focus:outline-none focus:ring-2 focus:ring-green-600 border border-gray-700 placeholder-gray-500 bg-brand-navy"
                />
                <a
                  href="https://engis.en.gov.ng"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-green-400 text-xs mt-2 hover:underline"
                >
                  <ExternalLink size={11} />
                  Search Enugu Land Registry (engis.en.gov.ng)
                </a>
              </Card>
            )}

            {/* ── Submit ── */}
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!propertyType || !description.trim()}
              className="w-full py-4 rounded-2xl font-extrabold text-white text-base tracking-wide disabled:opacity-40 hover:opacity-90 transition-opacity flex items-center justify-center gap-2 bg-brand-green shadow-lg"
            >
              <Shield size={20} />
              Run Ada Fraud Check — Free
            </button>
          </div>
        )}

        {loading && <LoadingState />}

        {result && !loading && (
          <div>
            <div className="flex items-center gap-3 mb-6">
              <AdaAvatar />
              <div>
                <p className="text-white font-bold">Ada&apos;s Fraud Assessment</p>
                <p className="text-gray-400 text-xs">Nsukka &amp; UNN Scam Pattern Analysis</p>
              </div>
            </div>

            <FraudReport
              aiAnalysis={result.aiAnalysis}
              userDescription={description}
              propertyType={propertyType}
            />

            <button
              type="button"
              onClick={() => {
                setResult(null);
                setDocFiles([]);
              }}
              className="mt-6 w-full py-3 rounded-2xl border border-gray-700 text-gray-300 text-sm font-medium hover:bg-white/5 transition-colors"
            >
              Run another check
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-brand-navy" />}>
      <VerifyContent />
    </Suspense>
  );
}
