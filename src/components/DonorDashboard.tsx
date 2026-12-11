import { CheckCircle2, Clock, FileText, Plus, RotateCcw, Search, UserCog } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ngoApi } from '../services/api.ts';
import type { Donation, DonorProfile } from '../types/ngo.ts';
import { formatCurrency } from './LandingPage.tsx';

interface DonorDashboardProps {
  user: DonorProfile;
  onUserUpdated: (user: DonorProfile) => void;
  onOpenDonate: () => void;
  onViewReceipt: (donation: Donation) => void;
}

export function DonorDashboard({
  user,
  onUserUpdated,
  onOpenDonate,
  onViewReceipt,
}: DonorDashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'profile'>('overview');
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Profile form state
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [address, setAddress] = useState(user.address);
  const [city, setCity] = useState(user.city);
  const [country, setCountry] = useState(user.country);
  const [newsletterOptIn, setNewsletterOptIn] = useState(user.newsletterOptIn);
  const [newPassword, setNewPassword] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setFullName(user.fullName);
    setPhone(user.phone);
    setAddress(user.address);
    setCity(user.city);
    setCountry(user.country);
    setNewsletterOptIn(user.newsletterOptIn);
  }, [user]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    ngoApi
      .getDonorDonations()
      .then((res) => {
        if (active) setDonations(res.donations);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user.id, user.donationCount]);

  const metrics = useMemo(() => {
    const active = donations.filter((d) => d.status !== 'Refunded');
    const total = active.reduce((s, d) => s + d.amount, 0);
    const campaigns = new Set(active.map((d) => d.campaignTitle)).size;
    return {
      total,
      count: active.length,
      campaigns,
      latest: active[0]?.createdAt ?? null,
    };
  }, [donations]);

  const monthlySeries = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of [...donations].reverse()) {
      if (d.status === 'Refunded') continue;
      const m = new Date(d.createdAt).toLocaleString('en-US', { month: 'short', year: '2-digit' });
      map.set(m, (map.get(m) || 0) + d.amount);
    }
    return Array.from(map.entries()).map(([month, amount]) => ({ month, amount }));
  }, [donations]);

  const filteredDonations = useMemo(() => {
    if (!search.trim()) return donations;
    const q = search.toLowerCase();
    return donations.filter(
      (d) =>
        d.campaignTitle.toLowerCase().includes(q) ||
        d.purpose.toLowerCase().includes(q) ||
        d.receiptNumber.toLowerCase().includes(q)
    );
  }, [donations, search]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileMessage(null);
    setSavingProfile(true);
    try {
      const res = await ngoApi.updateProfile({
        fullName,
        phone,
        address,
        city,
        country,
        newsletterOptIn,
        newPassword: newPassword.trim() || undefined,
      });
      onUserUpdated(res.user);
      setNewPassword('');
      setProfileMessage({ type: 'ok', text: 'Donor profile updated successfully.' });
    } catch (err) {
      setProfileMessage({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save profile changes.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const maxChartVal = Math.max(100, ...monthlySeries.map((m) => m.amount));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-blue-700">Donor Portal</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            Welcome, {user.fullName}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {user.email} · Member since {new Date(user.createdAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'overview' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Giving & Receipts
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === 'profile' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Profile Settings
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenDonate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            New Donation
          </button>
        </div>
      </div>

      {activeTab === 'overview' ? (
        <div className="mt-8 space-y-8">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Total Contributed</p>
              <p className="mt-2 font-display text-2xl font-bold text-emerald-600 tabular-nums">
                {formatCurrency(metrics.total)}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Completed Gifts</p>
              <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                {metrics.count}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Campaigns Supported</p>
              <p className="mt-2 font-display text-2xl font-bold text-blue-700 tabular-nums">
                {metrics.campaigns}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-medium text-slate-500">Latest Contribution</p>
              <p className="mt-2 font-display text-lg font-bold text-slate-900 tabular-nums">
                {metrics.latest
                  ? new Date(metrics.latest).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  : 'No gifts yet'}
              </p>
            </div>
          </div>

          {/* Monthly Giving Chart */}
          {monthlySeries.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Your Contribution Timeline
                  </h2>
                  <p className="text-xs text-slate-500">Monthly giving totals in USD</p>
                </div>
              </div>

              <div className="mt-6 flex items-end gap-4 h-44 border-b border-slate-200 pb-2 overflow-x-auto">
                {monthlySeries.map((pt) => {
                  const barHeight = Math.max(12, Math.round((pt.amount / maxChartVal) * 130));
                  return (
                    <div key={pt.month} className="flex flex-col items-center min-w-[64px] flex-1">
                      <span className="text-[11px] font-mono font-semibold text-slate-700 tabular-nums mb-1.5">
                        ${pt.amount}
                      </span>
                      <div
                        className="w-10 rounded-t-md bg-blue-700 transition-all duration-300"
                        style={{ height: `${barHeight}px` }}
                      />
                      <span className="mt-2 text-xs text-slate-500 whitespace-nowrap">{pt.month}</span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Donation History Table */}
          <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">Donation History</h2>
                <p className="text-xs text-slate-500">
                  Access official tax receipts for all recorded contributions
                </p>
              </div>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search receipt or campaign..."
                  aria-label="Search donation history"
                  className="w-full sm:w-64 rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-1.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            {loading ? (
              <div className="p-8 text-center text-sm text-slate-500">Loading your donations...</div>
            ) : filteredDonations.length === 0 ? (
              <div className="p-10 text-center">
                <p className="font-display text-base font-semibold text-slate-900">
                  No donations recorded yet
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Start by contributing to any active NGO campaign.
                </p>
                <button
                  type="button"
                  onClick={onOpenDonate}
                  className="mt-4 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                >
                  Make Your First Gift
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-5 py-3">Receipt #</th>
                      <th className="px-5 py-3">Campaign & Purpose</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Method</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Amount</th>
                      <th className="px-5 py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDonations.map((don) => (
                      <tr key={don.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                          {don.receiptNumber}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{don.campaignTitle}</p>
                          <p className="text-xs text-slate-500">{don.purpose} · {don.frequency}</p>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {new Date(don.createdAt).toLocaleDateString()}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {don.paymentMethod.replace('Simulated ', '')}
                        </td>
                        <td className="px-5 py-3.5 text-xs whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                            {don.status === 'Completed' && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                            {don.status === 'Pending' && <Clock className="h-3.5 w-3.5 text-amber-600" />}
                            {don.status === 'Refunded' && <RotateCcw className="h-3.5 w-3.5 text-red-600" />}
                            {don.status}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          ${don.amount.toFixed(2)}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(don)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            View Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* Donor Profile Management */
        <div className="mt-8 max-w-2xl rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
          <div className="flex items-center gap-2.5 border-b border-slate-200 pb-4">
            <UserCog className="h-5 w-5 text-blue-700" />
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Donor Profile Management
              </h2>
              <p className="text-xs text-slate-500">
                Update your contact address for official tax receipts and impact updates
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-6 space-y-4">
            {profileMessage && (
              <div
                className={`rounded-lg border px-4 py-3 text-xs font-medium ${
                  profileMessage.type === 'ok'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                {profileMessage.text}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone Number</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Street Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">City</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Country</label>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                New Password (leave blank to keep current)
              </label>
              <input
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={newsletterOptIn}
                onChange={(e) => setNewsletterOptIn(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
              />
              Receive quarterly field impact reports by email
            </label>

            <div className="pt-4 border-t border-slate-200 flex justify-end">
              <button
                type="submit"
                disabled={savingProfile}
                className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                {savingProfile ? 'Saving...' : 'Save Profile Changes'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
