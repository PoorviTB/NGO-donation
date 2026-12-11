import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Campaign, CampaignCategory } from '../types/ngo.ts';
import { CampaignImage, formatCurrency } from './LandingPage.tsx';

interface CampaignsPageProps {
  campaigns: Campaign[];
  onDonateToCampaign: (campaign: Campaign) => void;
}

const CATEGORIES: ('All' | CampaignCategory)[] = [
  'All',
  'Clean Water',
  'Education',
  'Healthcare',
  'Environment',
  'Emergency Relief',
];

export function CampaignsPage({ campaigns, onDonateToCampaign }: CampaignsPageProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | CampaignCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Completed'>('All');

  const filtered = useMemo(() => {
    return campaigns.filter((c) => {
      if (selectedCategory !== 'All' && c.category !== selectedCategory) return false;
      if (statusFilter !== 'All' && c.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.title.toLowerCase().includes(q) ||
          c.location.toLowerCase().includes(q) ||
          c.summary.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [campaigns, selectedCategory, statusFilter, searchQuery]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-blue-700">Campaign Directory</p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
          Humanitarian & Community Programs
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl">
          Browse verified NGO initiatives, inspect real-time fundraising progress, and allocate your contribution directly to a program.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-white text-blue-700 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search campaigns or locations..."
              aria-label="Search campaigns"
              className="w-full sm:w-64 rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'All' | 'Active' | 'Completed')}
            aria-label="Filter by status"
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="All">All Statuses</option>
            <option value="Active">Active Only</option>
            <option value="Completed">Completed Only</option>
          </select>
        </div>
      </div>

      {/* Campaigns Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">No campaigns match your filters</p>
          <p className="mt-1 text-sm text-slate-500">
            Try clearing the search query or switching back to all categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('All');
              setStatusFilter('All');
              setSearchQuery('');
            }}
            className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((camp) => {
            const pct = Math.min(100, Math.round((camp.raisedAmount / camp.goalAmount) * 100));
            return (
              <article
                key={camp.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-blue-300"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <CampaignImage
                    src={camp.imageUrl}
                    alt={camp.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-blue-700">{camp.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{camp.status}</span>
                  </div>

                  <h2 className="mt-2 font-display text-lg font-bold text-slate-900">
                    {camp.title}
                  </h2>
                  <p className="mt-1 text-xs font-medium text-slate-500">{camp.location}</p>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed flex-1">
                    {camp.description}
                  </p>

                  <div className="mt-5">
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(camp.raisedAmount)}
                      </span>
                      <span className="text-slate-500 tabular-nums">
                        Goal {formatCurrency(camp.goalAmount)} ({pct}%)
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-600"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <span className="text-xs text-slate-500 tabular-nums">
                      {camp.donorCount} donors
                    </span>
                    <button
                      type="button"
                      disabled={camp.status === 'Paused'}
                      onClick={() => onDonateToCampaign(camp)}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:bg-slate-300 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {camp.status === 'Paused' ? 'Paused' : 'Contribute'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
