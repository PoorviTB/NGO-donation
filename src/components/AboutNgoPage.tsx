import { Building2, FileSpreadsheet, Mail, MapPin, Phone, ShieldCheck } from 'lucide-react';
import type { NgoInfo } from '../types/ngo.ts';

interface AboutNgoPageProps {
  ngoInfo: NgoInfo;
  onOpenDonate: () => void;
}

export function AboutNgoPage({ ngoInfo, onOpenDonate }: AboutNgoPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-blue-700">Governance & Accountability</p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
          {ngoInfo.name}
        </h1>
        <p className="mt-2 text-base text-slate-600 max-w-3xl">{ngoInfo.tagline}</p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">Mission & Mandate</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">{ngoInfo.mission}</p>
            <h3 className="mt-6 font-display text-base font-bold text-slate-900">Long-Term Vision</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{ngoInfo.vision}</p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Annual Fund Allocation Policy
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Audited percentage split across every dollar contributed
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex justify-between text-sm font-medium">
                  <span className="text-slate-800">Direct Community Programs</span>
                  <span className="font-mono font-semibold text-emerald-600 tabular-nums">
                    {ngoInfo.programAllocationPct}%
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-emerald-600"
                    style={{ width: `${ngoInfo.programAllocationPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm font-medium">
                  <span className="text-slate-800">Engineering Oversight & Audits</span>
                  <span className="font-mono font-semibold text-blue-700 tabular-nums">
                    {ngoInfo.operationsPct}%
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-700"
                    style={{ width: `${ngoInfo.operationsPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-sm font-medium">
                  <span className="text-slate-800">Outreach & Administration</span>
                  <span className="font-mono font-semibold text-slate-600 tabular-nums">
                    {ngoInfo.fundraisingPct}%
                  </span>
                </div>
                <div className="mt-1.5 h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-slate-500"
                    style={{ width: `${ngoInfo.fundraisingPct}%` }}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Registration & Contact
            </h2>

            <dl className="space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Building2 className="h-4 w-4 text-blue-700 mt-1 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Registration Number</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {ngoInfo.registrationNumber}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldCheck className="h-4 w-4 text-emerald-600 mt-1 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Tax Exemption Identifier</dt>
                  <dd className="font-mono font-semibold text-slate-900">
                    {ngoInfo.taxExemptionCode}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="h-4 w-4 text-blue-700 mt-1 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Grants & Donor Desk</dt>
                  <dd className="text-slate-800">{ngoInfo.email}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="h-4 w-4 text-blue-700 mt-1 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Telephone</dt>
                  <dd className="text-slate-800 tabular-nums">{ngoInfo.phone}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-blue-700 mt-1 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Headquarters</dt>
                  <dd className="text-slate-800">{ngoInfo.address}</dd>
                </div>
              </div>
            </dl>

            <div className="pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onOpenDonate}
                className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 cursor-pointer"
              >
                Support a Campaign Today
              </button>
            </div>
          </section>

          <section className="rounded-xl border border-slate-200 bg-slate-900 p-6 text-white">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
              <FileSpreadsheet className="h-4 w-4" />
              Payment Privacy Commitment
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              This platform uses simulated payment channels for safe verification and receipt generation. Sensitive payment credentials (card PANs, CVVs, PINs, or bank routing secrets) are never collected or persisted.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
