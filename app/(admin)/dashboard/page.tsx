'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Sparkles,
  Trash2,
  Eye,
  Lock,
  LogOut,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { formatNaira, formatWhatsAppNumber } from '@/lib/utils';

interface Kpis {
  totalListings: number;
  activeListings: number;
  verifiedListings: number;
  totalViews: number;
  totalLeads: number;
  uncontactedLeads: number;
  totalFraudReports: number;
  dangerFraudReports: number;
}

interface AdminListing {
  _id: string;
  title: string;
  category: string;
  price: number;
  priceType: string;
  agentName: string;
  agentPhone: string;
  available: boolean;
  verified: boolean;
  featured: boolean;
  views: number;
  postedAt: string;
}

interface AdminLead {
  _id: string;
  buyerName: string;
  buyerPhone: string;
  buyerEmail?: string;
  message?: string;
  contacted: boolean;
  createdAt: string;
  listingId?: {
    _id: string;
    title: string;
    category: string;
  } | null;
}

interface AdminFraudReport {
  _id: string;
  propertyType: string;
  userDescription?: string;
  documentsUploaded: string[];
  createdAt: string;
  aiAnalysis?: {
    riskLevel: 'safe' | 'caution' | 'danger';
    score: number;
    redFlags: string[];
    recommendation: string;
  };
}

const SESSION_KEY = 'ulofind_admin_secret';

export default function DashboardPage() {
  const [adminKey, setAdminKey] = useState('');
  const [inputKey, setInputKey] = useState('');
  const [tab, setTab] = useState<'listings' | 'leads' | 'fraud'>('listings');
  const [loading, setLoading] = useState(false);

  const [kpis, setKpis] = useState<Kpis | null>(null);
  const [listings, setListings] = useState<AdminListing[]>([]);
  const [leads, setLeads] = useState<AdminLead[]>([]);
  const [fraudReports, setFraudReports] = useState<AdminFraudReport[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) setAdminKey(saved);
  }, []);

  const loadDashboard = useCallback(async (key: string) => {
    if (!key) return;
    setLoading(true);
    try {
      const headers = { 'x-admin-key': key };
      const [statsRes, listingsRes, leadsRes] = await Promise.all([
        fetch('/api/admin/stats', { headers }),
        fetch('/api/listings?includeAll=true&limit=100', { headers }),
        fetch('/api/leads', { headers }),
      ]);

      if (statsRes.status === 401) {
        sessionStorage.removeItem(SESSION_KEY);
        setAdminKey('');
        toast.error('Invalid ADMIN_SECRET');
        return;
      }

      const [statsData, listingsData, leadsData] = await Promise.all([
        statsRes.json() as Promise<{
          kpis?: Kpis;
          recentFraudReports?: AdminFraudReport[];
        }>,
        listingsRes.json() as Promise<{ listings?: AdminListing[] }>,
        leadsRes.json() as Promise<{ leads?: AdminLead[] }>,
      ]);

      setKpis(statsData.kpis ?? null);
      setFraudReports(statsData.recentFraudReports ?? []);
      setListings(listingsData.listings ?? []);
      setLeads(leadsData.leads ?? []);
    } catch {
      toast.error('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminKey) loadDashboard(adminKey);
  }, [adminKey, loadDashboard]);

  function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!inputKey.trim()) return;
    sessionStorage.setItem(SESSION_KEY, inputKey.trim());
    setAdminKey(inputKey.trim());
    setInputKey('');
  }

  function handleLogout() {
    sessionStorage.removeItem(SESSION_KEY);
    setAdminKey('');
    setKpis(null);
  }

  async function patchListing(id: string, updates: Partial<AdminListing>) {
    try {
      const res = await fetch(`/api/listings/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify(updates),
      });
      if (!res.ok) throw new Error();
      const updated = (await res.json()) as Partial<AdminListing>;
      setListings((prev) => prev.map((l) => (l._id === id ? { ...l, ...updated } : l)));
      toast.success('Listing updated');
    } catch {
      toast.error('Update failed');
    }
  }

  async function deleteListing(id: string) {
    if (!confirm('Permanently delete this listing?')) return;
    try {
      const res = await fetch(`/api/listings/${id}`, {
        method: 'DELETE',
        headers: { 'x-admin-key': adminKey },
      });
      if (!res.ok) throw new Error();
      setListings((prev) => prev.filter((l) => l._id !== id));
      toast.success('Listing deleted');
    } catch {
      toast.error('Delete failed');
    }
  }

  async function toggleLeadContacted(leadId: string, contacted: boolean) {
    try {
      const res = await fetch('/api/leads', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-key': adminKey,
        },
        body: JSON.stringify({ leadId, contacted }),
      });
      if (!res.ok) throw new Error();
      setLeads((prev) =>
        prev.map((l) => (l._id === leadId ? { ...l, contacted } : l))
      );
      toast.success(contacted ? 'Marked contacted' : 'Marked pending');
    } catch {
      toast.error('Could not update lead');
    }
  }

  if (!adminKey) {
    return (
      <main className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md bg-white rounded-2xl border border-gray-200 shadow-sm p-7 space-y-4"
        >
          <div className="w-12 h-12 rounded-xl bg-brand-green text-white flex items-center justify-center">
            <Lock size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">UloFind Admin</h1>
            <p className="text-sm text-gray-500 mt-1">
              Enter your <code className="bg-gray-100 px-1.5 py-0.5 rounded">ADMIN_SECRET</code> to
              manage listings, leads, and Ada fraud reports.
            </p>
          </div>
          <input
            type="password"
            value={inputKey}
            onChange={(e) => setInputKey(e.target.value)}
            placeholder="ADMIN_SECRET"
            className="w-full border rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-700"
          />
          <button
            type="submit"
            className="w-full bg-brand-green text-white font-bold py-3 rounded-xl hover:opacity-90 transition-opacity"
          >
            Unlock Dashboard
          </button>
          <Link href="/" className="block text-center text-xs text-gray-400 hover:underline">
            ← Back to UloFind Marketplace
          </Link>
        </form>
      </main>
    );
  }

  const filteredListings = listings.filter(
    (l) =>
      !search.trim() ||
      l.title.toLowerCase().includes(search.toLowerCase()) ||
      l.agentName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-xl font-extrabold text-brand-green">
              UloFind
            </Link>
            <span className="text-xs font-bold uppercase tracking-wider bg-green-100 text-brand-green px-2.5 py-0.5 rounded-full">
              Admin Console
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => loadDashboard(adminKey)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 text-xs font-semibold border border-gray-200 px-3 py-1.5 rounded-lg hover:bg-gray-50"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
              Refresh
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 border border-red-100 px-3 py-1.5 rounded-lg hover:bg-red-50"
            >
              <LogOut size={13} />
              Lock
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* KPI Grid */}
        {kpis && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
              <p className="text-xs text-gray-400 uppercase">Active / Total Listings</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">
                {kpis.activeListings}{' '}
                <span className="text-sm font-normal text-gray-400">/ {kpis.totalListings}</span>
              </p>
              <p className="text-xs text-emerald-700 mt-1">
                {kpis.verifiedListings} verified badges
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
              <p className="text-xs text-gray-400 uppercase">Listing Views</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">
                {kpis.totalViews.toLocaleString()}
              </p>
              <p className="text-xs text-gray-400 mt-1">Across all properties</p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
              <p className="text-xs text-gray-400 uppercase">Buyer Inquiries</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">{kpis.totalLeads}</p>
              <p className="text-xs text-amber-600 mt-1">
                {kpis.uncontactedLeads} awaiting follow-up
              </p>
            </div>
            <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
              <p className="text-xs text-gray-400 uppercase">Ada Fraud Scans</p>
              <p className="text-2xl font-extrabold text-gray-900 mt-1">
                {kpis.totalFraudReports}
              </p>
              <p className="text-xs text-red-600 mt-1">
                {kpis.dangerFraudReports} flagged high-risk
              </p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 border-b border-gray-200">
          {(
            [
              { id: 'listings', label: `Listings (${listings.length})` },
              { id: 'leads', label: `Buyer Leads (${leads.length})` },
              { id: 'fraud', label: `Ada Fraud Reports (${fraudReports.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition-colors ${
                tab === t.id
                  ? 'border-brand-green text-brand-green'
                  : 'border-transparent text-gray-500 hover:text-gray-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Listings Tab */}
        {tab === 'listings' && (
          <div className="space-y-4">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter listings by title or agent name…"
              className="w-full sm:w-80 border border-gray-200 rounded-xl px-3.5 py-2 text-sm bg-white focus:outline-none"
            />
            <div className="bg-white rounded-2xl border border-gray-200 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="px-4 py-3">Property</th>
                    <th className="px-4 py-3">Price</th>
                    <th className="px-4 py-3">Agent</th>
                    <th className="px-4 py-3">Views</th>
                    <th className="px-4 py-3">Status &amp; Badges</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredListings.map((l) => (
                    <tr key={l._id} className="hover:bg-gray-50/60">
                      <td className="px-4 py-3 max-w-xs">
                        <Link
                          href={`/listing/${l._id}`}
                          className="font-semibold text-gray-900 hover:underline line-clamp-1 flex items-center gap-1"
                        >
                          {l.title} <ExternalLink size={12} className="text-gray-400" />
                        </Link>
                        <span className="text-xs text-gray-400 capitalize">
                          {l.category.replace(/-/g, ' ')}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-brand-green whitespace-nowrap">
                        {formatNaira(l.price)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-medium text-gray-800">{l.agentName}</p>
                        <p className="text-xs text-gray-400">{l.agentPhone}</p>
                      </td>
                      <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Eye size={13} /> {l.views ?? 0}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            onClick={() => patchListing(l._id, { available: !l.available })}
                            className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                              l.available
                                ? 'bg-green-50 text-green-700 border-green-200'
                                : 'bg-gray-100 text-gray-600 border-gray-300'
                            }`}
                          >
                            {l.available ? 'Available' : 'Taken'}
                          </button>
                          <button
                            onClick={() => patchListing(l._id, { verified: !l.verified })}
                            className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${
                              l.verified
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-white text-gray-500 border-gray-200'
                            }`}
                          >
                            <ShieldCheck size={12} />
                            {l.verified ? 'Verified' : 'Verify'}
                          </button>
                          <button
                            onClick={() => patchListing(l._id, { featured: !l.featured })}
                            className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full border ${
                              l.featured
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-white text-gray-500 border-gray-200'
                            }`}
                          >
                            <Sparkles size={12} />
                            {l.featured ? 'Featured' : 'Feature'}
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => deleteListing(l._id)}
                          className="text-gray-400 hover:text-red-600 p-1.5"
                          title="Delete listing"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {filteredListings.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-gray-400">
                        No listings found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Leads Tab */}
        {tab === 'leads' && (
          <div className="grid gap-3">
            {leads.map((lead) => {
              const wa = formatWhatsAppNumber(lead.buyerPhone);
              return (
                <div
                  key={lead._id}
                  className="bg-white rounded-2xl border border-gray-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-gray-900">{lead.buyerName}</span>
                      <span className="text-xs text-gray-500">{lead.buyerPhone}</span>
                      {lead.contacted ? (
                        <span className="text-[11px] bg-green-50 text-green-700 px-2 py-0.5 rounded-full font-semibold">
                          Contacted
                        </span>
                      ) : (
                        <span className="text-[11px] bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full font-semibold">
                          New Inquiry
                        </span>
                      )}
                    </div>
                    {lead.listingId && (
                      <p className="text-xs text-brand-green font-medium">
                        Listing: {lead.listingId.title}
                      </p>
                    )}
                    {lead.message && (
                      <p className="text-sm text-gray-600">{lead.message}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {wa && (
                      <a
                        href={`https://wa.me/${wa}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs font-semibold bg-green-500 hover:bg-green-600 text-white px-3 py-2 rounded-xl"
                      >
                        WhatsApp Buyer
                      </a>
                    )}
                    <button
                      onClick={() => toggleLeadContacted(lead._id, !lead.contacted)}
                      className="text-xs font-semibold border border-gray-200 px-3 py-2 rounded-xl hover:bg-gray-50 inline-flex items-center gap-1"
                    >
                      <CheckCircle2 size={13} />
                      {lead.contacted ? 'Mark Pending' : 'Mark Contacted'}
                    </button>
                  </div>
                </div>
              );
            })}
            {leads.length === 0 && (
              <p className="text-center py-12 text-gray-400 text-sm">
                No buyer inquiries recorded yet.
              </p>
            )}
          </div>
        )}

        {/* Fraud Reports Tab */}
        {tab === 'fraud' && (
          <div className="grid gap-3">
            {fraudReports.map((r) => {
              const risk = r.aiAnalysis?.riskLevel ?? 'caution';
              const badge =
                risk === 'danger'
                  ? 'bg-red-50 text-red-700 border-red-200'
                  : risk === 'safe'
                  ? 'bg-green-50 text-green-700 border-green-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200';
              return (
                <div
                  key={r._id}
                  className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs font-bold uppercase px-2.5 py-0.5 rounded-full border ${badge}`}
                      >
                        {risk} · {r.aiAnalysis?.score ?? '—'}/100
                      </span>
                      <span className="text-xs font-semibold text-gray-500 capitalize">
                        {r.propertyType.replace(/-/g, ' ')}
                      </span>
                    </div>
                    <span className="text-xs text-gray-400">
                      {new Date(r.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {r.userDescription && (
                    <p className="text-sm text-gray-700 line-clamp-2">{r.userDescription}</p>
                  )}
                  {(r.aiAnalysis?.redFlags?.length ?? 0) > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {r.aiAnalysis!.redFlags.slice(0, 3).map((flag, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1 text-xs bg-red-50 text-red-700 px-2 py-0.5 rounded-md"
                        >
                          <AlertTriangle size={11} /> {flag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {fraudReports.length === 0 && (
              <p className="text-center py-12 text-gray-400 text-sm">
                No fraud checks logged yet.
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
