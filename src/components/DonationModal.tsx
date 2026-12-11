import { CheckCircle2, CreditCard, Landmark, ShieldCheck, Wallet, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ngoApi } from '../services/api.ts';
import type {
  Campaign,
  Donation,
  DonationFrequency,
  DonorProfile,
  PaymentMethodLabel,
} from '../types/ngo.ts';
import { formatCurrency } from './LandingPage.tsx';

interface DonationModalProps {
  isOpen: boolean;
  campaigns: Campaign[];
  initialCampaign: Campaign | null;
  user: DonorProfile | null;
  onClose: () => void;
  onSuccess: (donation: Donation, updatedCampaign: Campaign | null) => void;
  onViewReceipt: (donation: Donation) => void;
}

const PRESET_AMOUNTS = [25, 50, 100, 250, 500];

const PURPOSES = [
  'Direct Campaign Allocation',
  'Emergency Field Relief',
  'Community Equipment & Supplies',
  'Education & Training Grant',
  'General Humanitarian Operations',
];

export function DonationModal({
  isOpen,
  campaigns,
  initialCampaign,
  user,
  onClose,
  onSuccess,
  onViewReceipt,
}: DonationModalProps) {
  const [selectedCampaignId, setSelectedCampaignId] = useState<string>(
    initialCampaign?.id || campaigns[0]?.id || 'general'
  );
  const [amount, setAmount] = useState<string>('100');
  const [frequency, setFrequency] = useState<DonationFrequency>('One-Time');
  const [purpose, setPurpose] = useState<string>(PURPOSES[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodLabel>('Simulated Card');
  const [donorName, setDonorName] = useState<string>(user?.fullName || '');
  const [donorEmail, setDonorEmail] = useState<string>(user?.email || '');
  const [dedicationNote, setDedicationNote] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedDonation, setCompletedDonation] = useState<Donation | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedCampaignId(initialCampaign?.id || campaigns[0]?.id || 'general');
    setDonorName(user?.fullName || '');
    setDonorEmail(user?.email || '');
    setError(null);
    setCompletedDonation(null);
  }, [isOpen, initialCampaign, user, campaigns]);

  if (!isOpen) return null;

  const activeCampaigns = campaigns.filter((c) => c.status !== 'Paused');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount < 1) {
      setError('Please enter a valid donation amount of at least $1.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await ngoApi.createDonation({
        campaignId: selectedCampaignId === 'general' ? null : selectedCampaignId,
        purpose,
        amount: numAmount,
        frequency,
        paymentMethod,
        donorName: donorName.trim(),
        donorEmail: donorEmail.trim(),
        dedicationNote: dedicationNote.trim(),
      });
      setCompletedDonation(res.donation);
      onSuccess(res.donation, res.campaign);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to process simulated donation.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setCompletedDonation(null);
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto no-print">
      <div className="relative w-full max-w-xl rounded-xl border border-slate-200 bg-white shadow-xl my-8">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {completedDonation ? 'Contribution Confirmed' : 'Make a Donation'}
            </h2>
            <p className="text-xs text-slate-500">
              {completedDonation
                ? `Receipt ${completedDonation.receiptNumber} issued`
                : 'Simulated checkout — no sensitive card details collected'}
            </p>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close donation dialog"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {completedDonation ? (
          <div className="p-6 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold text-slate-900">
              Thank you, {completedDonation.donorName}
            </h3>
            <p className="mt-2 text-sm text-slate-600">
              Your simulated {completedDonation.frequency.toLowerCase()} gift of{' '}
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatCurrency(completedDonation.amount)}
              </span>{' '}
              for <span className="font-semibold text-blue-700">{completedDonation.campaignTitle}</span> has been recorded.
            </p>

            <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-4 text-left text-xs space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Receipt Number</span>
                <span className="font-mono font-semibold text-slate-900">{completedDonation.receiptNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Simulated Reference</span>
                <span className="font-mono text-slate-700">{completedDonation.simulatedRef}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment Channel</span>
                <span className="text-slate-700">{completedDonation.paymentMethod}</span>
              </div>
            </div>

            <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => {
                  const don = completedDonation;
                  resetAndClose();
                  onViewReceipt(don);
                }}
                className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                View & Print Receipt
              </button>
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}

            {/* Frequency segmented toggle */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Contribution Frequency
              </label>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
                {(['One-Time', 'Monthly'] as DonationFrequency[]).map((freq) => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setFrequency(freq)}
                    className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      frequency === freq
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {freq}
                  </button>
                ))}
              </div>
            </div>

            {/* Amount selection */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Donation Amount (USD)
              </label>
              <div className="grid grid-cols-5 gap-2">
                {PRESET_AMOUNTS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmount(String(preset))}
                    className={`rounded-lg border py-2 text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                      Number(amount) === preset
                        ? 'border-blue-700 bg-blue-50 text-blue-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    ${preset}
                  </button>
                ))}
              </div>
              <div className="mt-2.5 relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-400">
                  $
                </span>
                <input
                  type="number"
                  min={1}
                  max={1000000}
                  step="any"
                  required
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white pl-7 pr-4 py-2 text-sm font-semibold tabular-nums text-slate-900 focus:border-blue-600 focus:outline-none"
                  placeholder="Enter custom amount"
                />
              </div>
            </div>

            {/* Campaign & Purpose */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Target Campaign
                </label>
                <select
                  value={selectedCampaignId}
                  onChange={(e) => setSelectedCampaignId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="general">General Humanitarian Fund</option>
                  {activeCampaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Donation Purpose
                </label>
                <select
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  {PURPOSES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Donor Contact Details */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Donor Full Name
                </label>
                <input
                  type="text"
                  required
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  placeholder="Full legal name for receipt"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Receipt Email Address
                </label>
                <input
                  type="email"
                  required
                  value={donorEmail}
                  onChange={(e) => setDonorEmail(e.target.value)}
                  placeholder="you@example.org"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Simulated Payment Channel */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Simulated Payment Channel
              </label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {[
                  { label: 'Simulated Card' as PaymentMethodLabel, icon: CreditCard },
                  { label: 'Simulated Bank Transfer' as PaymentMethodLabel, icon: Landmark },
                  { label: 'Simulated Digital Wallet' as PaymentMethodLabel, icon: Wallet },
                ].map(({ label, icon: Icon }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setPaymentMethod(label)}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer ${
                      paymentMethod === label
                        ? 'border-blue-700 bg-blue-50 text-blue-800 font-semibold'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className="truncate">{label.replace('Simulated ', '')}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                Simulation mode active: no card numbers, CVVs, or bank secrets are requested or saved.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Dedication or Note (Optional)
              </label>
              <input
                type="text"
                maxLength={240}
                value={dedicationNote}
                onChange={(e) => setDedicationNote(e.target.value)}
                placeholder="Optional note for field partners"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
              <button
                type="button"
                onClick={resetAndClose}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Processing...' : `Complete Simulated Gift (${formatCurrency(Number(amount) || 0)})`}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
