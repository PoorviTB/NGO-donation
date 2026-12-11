import { ArrowRight, CheckCircle2, FileCheck2, Globe2, HeartHandshake, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import type { Campaign, NgoInfo } from '../types/ngo.ts';

interface LandingPageProps {
  ngoInfo: NgoInfo;
  campaigns: Campaign[];
  stats: {
    totalRaised: number;
    totalContributors: number;
    activeCampaigns: number;
    programAllocationPct: number;
  };
  onDonateToCampaign: (campaign: Campaign) => void;
  onOpenDonate: () => void;
  onViewCampaigns: () => void;
  onOpenRegister: () => void;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function CampaignImage({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div className={`flex flex-col items-center justify-center bg-gradient-to-br from-blue-50 via-slate-100 to-emerald-50 text-slate-500 p-6 ${className}`}>
        <Globe2 className="h-9 w-9 text-blue-600 mb-2" />
        <span className="text-xs font-medium text-center text-slate-600">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export function LandingPage({
  ngoInfo,
  campaigns,
  stats,
  onDonateToCampaign,
  onOpenDonate,
  onViewCampaigns,
  onOpenRegister,
}: LandingPageProps) {
  const featuredCampaigns = campaigns.filter((c) => c.status === 'Active').slice(0, 4);

  return (
    <div className="bg-slate-50">
      {/* Split Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex flex-col justify-center"
            >
              <p className="text-xs font-semibold tracking-wide text-blue-700 mb-3">
                {ngoInfo.registrationNumber} · Verified Public Ledger
              </p>
              <h1
                className="font-display font-bold tracking-tight text-slate-900 leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 3.8vw, 3.5rem)', textWrap: 'balance' }}
              >
                Direct community funding built for measurable impact
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-600 max-w-xl">
                {ngoInfo.mission}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={onOpenDonate}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Make a Contribution
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onOpenRegister}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Create Donor Account
                </button>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-blue-700" />
                  Instant Tax Receipt Generation
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  {ngoInfo.programAllocationPct}% Direct Field Allocation
                </span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 flex"
            >
              <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <CampaignImage
                  src="/src/assets/images/ngo_hero_impact_1797005392807.jpg"
                  alt="Community volunteers and field engineers installing solar clean water panels"
                  className="h-72 w-full object-cover sm:h-96 lg:h-full"
                />
              </div>
            </motion.div>
          </div>

          {/* Full-width 4-column Impact Strip below Hero Split */}
          <div className="mt-10 grid grid-cols-2 gap-4 border-t border-slate-200 pt-8 lg:grid-cols-4 lg:gap-8">
            <div>
              <p className="text-xs font-medium text-slate-500">Total Campaign Funding</p>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums sm:text-3xl">
                {formatCurrency(stats.totalRaised)}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Verified Contributions</p>
              <p className="mt-1 font-display text-2xl font-bold text-blue-700 tabular-nums sm:text-3xl">
                {stats.totalContributors.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Program Allocation</p>
              <p className="mt-1 font-display text-2xl font-bold text-emerald-600 tabular-nums sm:text-3xl">
                {stats.programAllocationPct}%
              </p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Active Field Initiatives</p>
              <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums sm:text-3xl">
                {stats.activeCampaigns}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Active Campaigns Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold text-blue-700">01. Active Field Programs</p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Current Fundraising Campaigns
            </h2>
          </div>
          <button
            type="button"
            onClick={onViewCampaigns}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 cursor-pointer whitespace-nowrap shrink-0"
          >
            Explore all campaigns
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {featuredCampaigns.map((camp) => {
            const pct = Math.min(100, Math.round((camp.raisedAmount / camp.goalAmount) * 100));
            return (
              <article
                key={camp.id}
                className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-blue-300"
              >
                <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100">
                  <CampaignImage
                    src={camp.imageUrl}
                    alt={camp.title}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <span className="text-blue-700 font-semibold">{camp.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{camp.location}</span>
                  </div>

                  <h3 className="mt-2 font-display text-xl font-bold text-slate-900">
                    {camp.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 flex-1">
                    {camp.summary}
                  </p>

                  <div className="mt-6">
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(camp.raisedAmount)} raised
                      </span>
                      <span className="text-xs text-slate-500 tabular-nums">
                        of {formatCurrency(camp.goalAmount)} goal · {pct}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-5 flex items-center justify-between pt-4 border-t border-slate-100">
                      <span className="text-xs text-slate-500 tabular-nums">
                        {camp.donorCount} donors · Ends {camp.endDate}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDonateToCampaign(camp)}
                        className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-800 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        Donate to Campaign
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Transparency & Stewardship Band */}
      <section className="bg-slate-900 text-white border-y border-slate-800">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold text-emerald-400">02. Financial Stewardship</p>
              <h2 className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Every contribution is tracked from checkout to field disbursement
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-300 max-w-2xl">
                {ngoInfo.vision} All donations issue an automated, uniquely numbered receipt and appear immediately inside your personal Donor Portal ledger.
              </p>

              <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-3">
                <div className="border-t border-slate-700 pt-4">
                  <p className="font-display text-2xl font-bold text-emerald-400 tabular-nums">
                    {ngoInfo.programAllocationPct}%
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">Direct Field Programs</p>
                  <p className="mt-1 text-xs text-slate-400">Water systems, classrooms, clinics, and saplings</p>
                </div>
                <div className="border-t border-slate-700 pt-4">
                  <p className="font-display text-2xl font-bold text-blue-400 tabular-nums">
                    {ngoInfo.operationsPct}%
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">Operations & Audits</p>
                  <p className="mt-1 text-xs text-slate-400">Independent verification and engineering oversight</p>
                </div>
                <div className="border-t border-slate-700 pt-4">
                  <p className="font-display text-2xl font-bold text-slate-200 tabular-nums">
                    {ngoInfo.fundraisingPct}%
                  </p>
                  <p className="mt-1 text-sm font-medium text-white">Donor Outreach</p>
                  <p className="mt-1 text-xs text-slate-400">Platform hosting and annual reporting</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-800 bg-slate-800/50 p-6 sm:p-8">
              <h3 className="font-display text-lg font-bold text-white">
                How our donor workflow operates
              </h3>
              <ol className="mt-5 space-y-5 text-sm">
                <li className="flex gap-3.5">
                  <HeartHandshake className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Select a verified purpose</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Choose a specific regional campaign or contribute to the general emergency fund.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3.5">
                  <ShieldCheck className="h-5 w-5 text-blue-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Privacy-first simulated checkout</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Sensitive card or bank credentials are never collected or stored in our database.
                    </p>
                  </div>
                </li>
                <li className="flex gap-3.5">
                  <FileCheck2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-white">Instant receipt & tax ledger</p>
                    <p className="text-xs text-slate-300 mt-0.5">
                      Print or download numbered receipts anytime from your Donor Dashboard.
                    </p>
                  </div>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
