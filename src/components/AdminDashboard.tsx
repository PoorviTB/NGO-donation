import {
  BarChart3,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  FolderKanban,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ngoApi } from '../services/api.ts';
import type {
  AdminAnalytics,
  Campaign,
  CampaignCategory,
  CampaignStatus,
  Donation,
  DonationStatus,
  DonorProfile,
  NgoInfo,
} from '../types/ngo.ts';
import { formatCurrency } from './LandingPage.tsx';

interface AdminDashboardProps {
  ngoInfo: NgoInfo;
  campaigns: Campaign[];
  onNgoInfoUpdated: (info: NgoInfo) => void;
  onCampaignsChanged: () => void;
  onViewReceipt: (donation: Donation) => void;
}

type AdminTab = 'analytics' | 'campaigns' | 'donations' | 'donors';

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) return `"${str.replace(/"/g, '""')}"`;
    return str;
  };
  const csv = [headers.join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function AdminDashboard({
  ngoInfo,
  campaigns,
  onNgoInfoUpdated,
  onCampaignsChanged,
  onViewReceipt,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<AdminTab>('analytics');
  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [donors, setDonors] = useState<DonorProfile[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filters
  const [donationSearch, setDonationSearch] = useState('');
  const [donationStatusFilter, setDonationStatusFilter] = useState<'All' | DonationStatus>('All');
  const [donorSearch, setDonorSearch] = useState('');

  // New Campaign form
  const [showCreateCampaign, setShowCreateCampaign] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<CampaignCategory>('Clean Water');
  const [newLocation, setNewLocation] = useState('');
  const [newGoal, setNewGoal] = useState('50000');
  const [newEndDate, setNewEndDate] = useState('2027-09-30');
  const [newSummary, setNewSummary] = useState('');
  const [newDescription, setNewDescription] = useState('');

  // NGO Info edit state
  const [editNgo, setEditNgo] = useState<NgoInfo>(ngoInfo);

  useEffect(() => {
    setEditNgo(ngoInfo);
  }, [ngoInfo]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [aRes, dRes, donRes] = await Promise.all([
        ngoApi.getAdminAnalytics(),
        ngoApi.getAdminDonors(),
        ngoApi.getAdminDonations(),
      ]);
      setAnalytics(aRes.analytics);
      setDonors(dRes.donors);
      setDonations(donRes.donations);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const filteredDonations = useMemo(() => {
    return donations.filter((d) => {
      if (donationStatusFilter !== 'All' && d.status !== donationStatusFilter) return false;
      if (donationSearch.trim()) {
        const q = donationSearch.toLowerCase();
        return (
          d.donorName.toLowerCase().includes(q) ||
          d.donorEmail.toLowerCase().includes(q) ||
          d.receiptNumber.toLowerCase().includes(q) ||
          d.campaignTitle.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [donations, donationSearch, donationStatusFilter]);

  const filteredDonors = useMemo(() => {
    if (!donorSearch.trim()) return donors;
    const q = donorSearch.toLowerCase();
    return donors.filter(
      (u) =>
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.city.toLowerCase().includes(q)
    );
  }, [donors, donorSearch]);

  const handleDonationStatus = async (id: string, status: DonationStatus) => {
    const res = await ngoApi.updateDonationStatus(id, status);
    setDonations((prev) => prev.map((d) => (d.id === id ? res.donation : d)));
    const aRes = await ngoApi.getAdminAnalytics();
    setAnalytics(aRes.analytics);
    onCampaignsChanged();
    setFeedback(`Updated donation ${res.donation.receiptNumber} to ${status}.`);
  };

  const handleDonorStatus = async (id: string, status: 'Active' | 'Suspended') => {
    const res = await ngoApi.updateDonorStatus(id, status);
    setDonors((prev) => prev.map((u) => (u.id === id ? res.donor : u)));
    setFeedback(`Donor ${res.donor.fullName} marked as ${status}.`);
  };

  const handleCreateCampaign = async (e: FormEvent) => {
    e.preventDefault();
    await ngoApi.createCampaign({
      title: newTitle,
      category: newCategory,
      location: newLocation,
      summary: newSummary,
      description: newDescription || newSummary,
      goalAmount: Number(newGoal),
      endDate: newEndDate,
    });
    setNewTitle('');
    setNewLocation('');
    setNewSummary('');
    setNewDescription('');
    setShowCreateCampaign(false);
    onCampaignsChanged();
    await loadAdminData();
    setFeedback('New campaign created and published.');
  };

  const handleCampaignStatus = async (id: string, status: CampaignStatus) => {
    await ngoApi.updateCampaign(id, { status });
    onCampaignsChanged();
    await loadAdminData();
    setFeedback(`Campaign status updated to ${status}.`);
  };

  const handleDeleteCampaign = async (id: string) => {
    await ngoApi.deleteCampaign(id);
    onCampaignsChanged();
    await loadAdminData();
    setFeedback('Campaign removed.');
  };

  const handleSaveNgoInfo = async (e: FormEvent) => {
    e.preventDefault();
    const res = await ngoApi.updateNgoInfo(editNgo);
    onNgoInfoUpdated(res.ngoInfo);
    setFeedback('NGO organization details updated.');
  };

  const maxMonthly = Math.max(100, ...(analytics?.monthlyTrend.map((m) => m.amount) || [100]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Admin Top Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-semibold text-blue-700">Administrator Console</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
            NGO Operations & Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {[
            { id: 'analytics' as AdminTab, label: 'Analytics & Reports', icon: BarChart3 },
            { id: 'campaigns' as AdminTab, label: 'Campaigns & NGO', icon: FolderKanban },
            { id: 'donations' as AdminTab, label: 'Donations', icon: FileText },
            { id: 'donors' as AdminTab, label: 'Donors', icon: Users },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === id ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="mt-4 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          <span>{feedback}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-emerald-700 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading && !analytics ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading administrator metrics...</div>
      ) : (
        <div className="mt-8 space-y-8">
          {/* Analytics & Reports Tab */}
          {tab === 'analytics' && analytics && (
            <>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Total Funds Recorded</p>
                  <p className="mt-2 font-display text-2xl font-bold text-emerald-600 tabular-nums">
                    {formatCurrency(analytics.totalRaised)}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Verified Gifts</p>
                  <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                    {analytics.totalDonations}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Registered Donors</p>
                  <p className="mt-2 font-display text-2xl font-bold text-blue-700 tabular-nums">
                    {analytics.totalDonors}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Active Campaigns</p>
                  <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                    {analytics.activeCampaigns}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <p className="text-xs font-medium text-slate-500">Average Gift</p>
                  <p className="mt-2 font-display text-2xl font-bold text-slate-900 tabular-nums">
                    {formatCurrency(analytics.averageDonation)}
                  </p>
                </div>
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900">
                        Monthly Donation Velocity
                      </h2>
                      <p className="text-xs text-slate-500">Aggregated receipts by month</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        downloadCsv(
                          'ngo_donations_report.csv',
                          ['Receipt', 'Donor', 'Email', 'Campaign', 'Purpose', 'Amount', 'Method', 'Status', 'Date'],
                          donations.map((d) => [
                            d.receiptNumber,
                            d.donorName,
                            d.donorEmail,
                            d.campaignTitle,
                            d.purpose,
                            d.amount,
                            d.paymentMethod,
                            d.status,
                            d.createdAt,
                          ])
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Export CSV
                    </button>
                  </div>

                  <div className="mt-6 flex items-end gap-4 h-52 border-b border-slate-200 pb-2 overflow-x-auto">
                    {analytics.monthlyTrend.map((m) => {
                      const height = Math.max(16, Math.round((m.amount / maxMonthly) * 155));
                      return (
                        <div key={m.month} className="flex flex-col items-center min-w-[60px] flex-1">
                          <span className="text-[11px] font-mono font-semibold text-slate-700 tabular-nums mb-1.5">
                            ${m.amount}
                          </span>
                          <div
                            className="w-10 rounded-t-md bg-gradient-to-t from-blue-700 to-emerald-500 transition-all duration-300"
                            style={{ height: `${height}px` }}
                          />
                          <span className="mt-2 text-xs text-slate-500 whitespace-nowrap">
                            {m.month}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-6 space-y-6">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Funding by Program Category
                    </h2>
                    <div className="mt-4 space-y-3">
                      {analytics.byCategory.map((cat) => {
                        const pct = analytics.totalRaised
                          ? Math.round((cat.amount / analytics.totalRaised) * 100)
                          : 0;
                        return (
                          <div key={cat.category}>
                            <div className="flex justify-between text-xs font-medium">
                              <span className="text-slate-700">{cat.category}</span>
                              <span className="font-mono text-slate-900 tabular-nums">
                                {formatCurrency(cat.amount)} ({pct}%)
                              </span>
                            </div>
                            <div className="mt-1 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full bg-blue-700"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="border-t border-slate-200 pt-5">
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Simulated Payment Channels
                    </h3>
                    <div className="mt-3 space-y-2 text-xs">
                      {analytics.byPaymentMethod.map((pm) => (
                        <div key={pm.method} className="flex justify-between text-slate-600">
                          <span>{pm.method}</span>
                          <span className="font-mono font-semibold text-slate-900 tabular-nums">
                            {pm.count} gifts · {formatCurrency(pm.amount)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}

          {/* Campaigns & NGO Info Management */}
          {tab === 'campaigns' && (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Manage Campaigns ({campaigns.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => setShowCreateCampaign((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    {showCreateCampaign ? 'Close Form' : 'New Campaign'}
                  </button>
                </div>

                {showCreateCampaign && (
                  <form
                    onSubmit={handleCreateCampaign}
                    className="rounded-xl border border-blue-200 bg-white p-5 space-y-3"
                  >
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Create Fundraising Campaign
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={newTitle}
                        onChange={(e) => setNewTitle(e.target.value)}
                        placeholder="Campaign Title"
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as CampaignCategory)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      >
                        <option value="Clean Water">Clean Water</option>
                        <option value="Education">Education</option>
                        <option value="Healthcare">Healthcare</option>
                        <option value="Environment">Environment</option>
                        <option value="Emergency Relief">Emergency Relief</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={newLocation}
                        onChange={(e) => setNewLocation(e.target.value)}
                        placeholder="Field Location"
                        className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          required
                          min={100}
                          value={newGoal}
                          onChange={(e) => setNewGoal(e.target.value)}
                          placeholder="Goal USD"
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm tabular-nums"
                        />
                        <input
                          type="date"
                          required
                          value={newEndDate}
                          onChange={(e) => setNewEndDate(e.target.value)}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                        />
                      </div>
                    </div>
                    <input
                      type="text"
                      required
                      value={newSummary}
                      onChange={(e) => setNewSummary(e.target.value)}
                      placeholder="Short one-sentence summary"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <textarea
                      rows={2}
                      value={newDescription}
                      onChange={(e) => setNewDescription(e.target.value)}
                      placeholder="Detailed field impact description"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                      >
                        Publish Campaign
                      </button>
                    </div>
                  </form>
                )}

                <div className="space-y-3">
                  {campaigns.map((camp) => (
                    <div
                      key={camp.id}
                      className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-blue-700">
                          {camp.category} · {camp.location}
                        </p>
                        <h3 className="mt-0.5 font-display text-base font-bold text-slate-900 truncate">
                          {camp.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 tabular-nums">
                          {formatCurrency(camp.raisedAmount)} raised of {formatCurrency(camp.goalAmount)} · {camp.donorCount} donors
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={camp.status}
                          onChange={(e) =>
                            handleCampaignStatus(camp.id, e.target.value as CampaignStatus)
                          }
                          aria-label={`Change status for ${camp.title}`}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
                        >
                          <option value="Active">Active</option>
                          <option value="Completed">Completed</option>
                          <option value="Paused">Paused</option>
                        </select>
                        <button
                          type="button"
                          onClick={() => handleDeleteCampaign(camp.id)}
                          aria-label={`Delete ${camp.title}`}
                          className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5">
                <form
                  onSubmit={handleSaveNgoInfo}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                >
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    NGO Organization Profile
                  </h2>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">NGO Name</label>
                    <input
                      type="text"
                      value={editNgo.name}
                      onChange={(e) => setEditNgo({ ...editNgo, name: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Registration Number
                    </label>
                    <input
                      type="text"
                      value={editNgo.registrationNumber}
                      onChange={(e) =>
                        setEditNgo({ ...editNgo, registrationNumber: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Mission</label>
                    <textarea
                      rows={3}
                      value={editNgo.mission}
                      onChange={(e) => setEditNgo({ ...editNgo, mission: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
                    <input
                      type="email"
                      value={editNgo.email}
                      onChange={(e) => setEditNgo({ ...editNgo, email: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Update NGO Details
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* Donations Ledger */}
          {tab === 'donations' && (
            <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    All Donations Ledger ({filteredDonations.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Verify statuses and generate receipts across all donors
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={donationSearch}
                      onChange={(e) => setDonationSearch(e.target.value)}
                      placeholder="Search donor or receipt..."
                      className="w-56 rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm"
                    />
                  </div>
                  <select
                    value={donationStatusFilter}
                    onChange={(e) =>
                      setDonationStatusFilter(e.target.value as 'All' | DonationStatus)
                    }
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Completed">Completed</option>
                    <option value="Pending">Pending</option>
                    <option value="Refunded">Refunded</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-5 py-3">Receipt #</th>
                      <th className="px-5 py-3">Donor</th>
                      <th className="px-5 py-3">Campaign</th>
                      <th className="px-5 py-3">Method</th>
                      <th className="px-5 py-3 text-right">Amount</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDonations.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3 font-mono text-xs font-medium text-slate-700 whitespace-nowrap">
                          {d.receiptNumber}
                        </td>
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{d.donorName}</p>
                          <p className="text-xs text-slate-500">{d.donorEmail}</p>
                        </td>
                        <td className="px-5 py-3">
                          <p className="text-slate-800">{d.campaignTitle}</p>
                          <p className="text-xs text-slate-500">{d.purpose}</p>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600 whitespace-nowrap">
                          {d.paymentMethod.replace('Simulated ', '')}
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          ${d.amount.toFixed(2)}
                        </td>
                        <td className="px-5 py-3 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {d.status === 'Completed' && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
                            {d.status === 'Pending' && <Clock className="h-3.5 w-3.5 text-amber-600" />}
                            {d.status === 'Refunded' && <RotateCcw className="h-3.5 w-3.5 text-red-600" />}
                            <select
                              value={d.status}
                              onChange={(e) =>
                                handleDonationStatus(d.id, e.target.value as DonationStatus)
                              }
                              aria-label={`Status for ${d.receiptNumber}`}
                              className="rounded border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700"
                            >
                              <option value="Completed">Completed</option>
                              <option value="Pending">Pending</option>
                              <option value="Refunded">Refunded</option>
                            </select>
                          </div>
                        </td>
                        <td className="px-5 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onViewReceipt(d)}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Donor Directory */}
          {tab === 'donors' && (
            <section className="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <div className="flex flex-col gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Registered Donor Directory ({filteredDonors.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage donor profiles and export verified contributor records
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={donorSearch}
                      onChange={(e) => setDonorSearch(e.target.value)}
                      placeholder="Search donor name or city..."
                      className="w-56 rounded-lg border border-slate-300 pl-9 pr-3 py-1.5 text-sm"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      downloadCsv(
                        'ngo_donors_directory.csv',
                        ['Name', 'Email', 'Phone', 'City', 'Country', 'Total Donated', 'Gifts', 'Status'],
                        donors.map((u) => [
                          u.fullName,
                          u.email,
                          u.phone,
                          u.city,
                          u.country,
                          u.totalDonated ?? 0,
                          u.donationCount ?? 0,
                          u.status,
                        ])
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Export CSV
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-5 py-3">Donor Name</th>
                      <th className="px-5 py-3">Location</th>
                      <th className="px-5 py-3 text-right">Gifts</th>
                      <th className="px-5 py-3 text-right">Total Contributed</th>
                      <th className="px-5 py-3">Account Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDonors.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-slate-900">{u.fullName}</p>
                          <p className="text-xs text-slate-500">{u.email}</p>
                        </td>
                        <td className="px-5 py-3 text-xs text-slate-600">
                          {[u.city, u.country].filter(Boolean).join(', ') || 'Not specified'}
                        </td>
                        <td className="px-5 py-3 text-right font-mono text-xs text-slate-700 tabular-nums">
                          {u.donationCount ?? 0}
                        </td>
                        <td className="px-5 py-3 text-right font-mono font-semibold text-emerald-600 tabular-nums">
                          {formatCurrency(u.totalDonated ?? 0)}
                        </td>
                        <td className="px-5 py-3">
                          <select
                            value={u.status}
                            onChange={(e) =>
                              handleDonorStatus(u.id, e.target.value as 'Active' | 'Suspended')
                            }
                            aria-label={`Status for ${u.fullName}`}
                            className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                          >
                            <option value="Active">Active</option>
                            <option value="Suspended">Suspended</option>
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
