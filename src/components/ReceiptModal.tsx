import { Download, Printer, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ngoApi } from '../services/api.ts';
import type { Donation, DonationReceipt } from '../types/ngo.ts';

interface ReceiptModalProps {
  donation: Donation | null;
  onClose: () => void;
}

export function ReceiptModal({ donation, onClose }: ReceiptModalProps) {
  const [receipt, setReceipt] = useState<DonationReceipt | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!donation) {
      setReceipt(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    ngoApi
      .getReceipt(donation.id, donation.donorEmail)
      .then((res) => {
        if (active) setReceipt(res.receipt);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load receipt.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [donation]);

  if (!donation) return null;

  const handleDownloadText = () => {
    if (!receipt) return;
    const content = [
      `${receipt.ngo.name.toUpperCase()} — OFFICIAL DONATION RECEIPT`,
      `============================================================`,
      `Receipt Number:     ${receipt.receiptNumber}`,
      `Date Issued:        ${new Date(receipt.issuedAt).toLocaleString()}`,
      `NGO Registration:   ${receipt.ngo.registrationNumber}`,
      `Tax Exemption Code: ${receipt.ngo.taxExemptionCode}`,
      ``,
      `DONOR INFORMATION`,
      `Name:               ${receipt.donation.donorName}`,
      `Email:              ${receipt.donation.donorEmail}`,
      `Address:            ${receipt.donorAddress}`,
      ``,
      `CONTRIBUTION SUMMARY`,
      `Campaign:           ${receipt.donation.campaignTitle}`,
      `Purpose:            ${receipt.donation.purpose}`,
      `Amount:             $${receipt.donation.amount.toFixed(2)} ${receipt.donation.currency}`,
      `Frequency:          ${receipt.donation.frequency}`,
      `Payment Method:     ${receipt.donation.paymentMethod} (${receipt.donation.simulatedRef})`,
      `Status:             ${receipt.donation.status}`,
      receipt.donation.dedicationNote ? `Note:               ${receipt.donation.dedicationNote}` : '',
      ``,
      `TAX ACKNOWLEDGEMENT`,
      receipt.taxNotice,
      ``,
      `Contact: ${receipt.ngo.email} | ${receipt.ngo.address}`,
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${receipt.receiptNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl my-8">
        {/* Top Action Bar */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 no-print">
          <h2 className="font-display text-base font-bold text-slate-900">
            Official Donation Receipt
          </h2>
          <div className="flex items-center gap-2">
            {receipt && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadText}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  <Printer className="h-3.5 w-3.5" />
                  Print / Save PDF
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close receipt"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Receipt Body */}
        <div className="p-6 sm:p-8">
          {loading && (
            <div className="py-12 text-center text-sm text-slate-500">
              Generating official receipt...
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          {receipt && (
            <div id="printable-receipt" className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-slate-200 pb-6">
                <div>
                  <h3 className="font-display text-2xl font-bold text-slate-900">
                    {receipt.ngo.name}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">{receipt.ngo.address}</p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Reg: {receipt.ngo.registrationNumber} · Tax ID: {receipt.ngo.taxExemptionCode}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs font-semibold text-blue-700">CONTRIBUTION RECEIPT</p>
                  <p className="mt-1 font-mono text-base font-bold text-slate-900">
                    {receipt.receiptNumber}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    Issued {new Date(receipt.issuedAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div>
                  <p className="text-xs font-semibold text-slate-500">Received From</p>
                  <p className="mt-1 font-semibold text-slate-900">{receipt.donation.donorName}</p>
                  <p className="text-sm text-slate-600">{receipt.donation.donorEmail}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{receipt.donorAddress}</p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs font-semibold text-slate-500">Contribution Amount</p>
                  <p className="mt-1 font-display text-3xl font-bold text-emerald-600 tabular-nums">
                    ${receipt.donation.amount.toFixed(2)}
                    <span className="ml-1.5 text-sm font-medium text-slate-500">
                      {receipt.donation.currency}
                    </span>
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {receipt.donation.frequency} Contribution · Status: {receipt.donation.status}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-slate-500">Designated Campaign</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {receipt.donation.campaignTitle}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Donation Purpose</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {receipt.donation.purpose}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Payment Method</dt>
                    <dd className="mt-0.5 text-slate-800">{receipt.donation.paymentMethod}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Transaction Reference</dt>
                    <dd className="mt-0.5 font-mono text-slate-800">
                      {receipt.donation.simulatedRef}
                    </dd>
                  </div>
                </dl>
                {receipt.donation.dedicationNote && (
                  <div className="mt-3 border-t border-slate-200 pt-3 text-xs text-slate-600">
                    <span className="font-semibold text-slate-700">Note: </span>
                    {receipt.donation.dedicationNote}
                  </div>
                )}
              </div>

              <div className="flex items-start gap-2.5 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <p>{receipt.taxNotice}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
