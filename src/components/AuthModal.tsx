import { Lock, ShieldAlert, UserCheck, UserPlus, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { ngoApi, setAuthToken } from '../services/api.ts';
import type { DonorProfile } from '../types/ngo.ts';

interface AuthModalProps {
  isOpen: boolean;
  defaultTab: 'login' | 'register' | 'admin';
  onClose: () => void;
  onAuthenticated: (user: DonorProfile) => void;
}

export function AuthModal({ isOpen, defaultTab, onClose, onAuthenticated }: AuthModalProps) {
  const [tab, setTab] = useState<'login' | 'register' | 'admin'>(defaultTab);
  const [adminConfigured, setAdminConfigured] = useState<boolean>(true);
  const [loadingAdminStatus, setLoadingAdminStatus] = useState(false);

  // Login fields
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Registration fields
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regCity, setRegCity] = useState('');
  const [regCountry, setRegCountry] = useState('');

  // Admin bootstrap/login fields
  const [adminName, setAdminName] = useState('NGO Program Administrator');
  const [adminEmail, setAdminEmail] = useState('admin@verdanthope.org');
  const [adminPassword, setAdminPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTab(defaultTab);
    setError(null);
  }, [defaultTab, isOpen]);

  useEffect(() => {
    if (!isOpen || tab !== 'admin') return;
    setLoadingAdminStatus(true);
    ngoApi
      .getAdminStatus()
      .then((res) => setAdminConfigured(res.configured))
      .catch(() => setAdminConfigured(true))
      .finally(() => setLoadingAdminStatus(false));
  }, [isOpen, tab]);

  if (!isOpen) return null;

  const handleDonorLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const session = await ngoApi.login({
        email: loginEmail.trim(),
        password: loginPassword,
        portal: 'donor',
      });
      setAuthToken(session.token);
      onAuthenticated(session.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoDonorLogin = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const session = await ngoApi.login({
        email: 'donor@verdanthope.org',
        password: 'DonorDemo!2026',
        portal: 'donor',
      });
      setAuthToken(session.token);
      onAuthenticated(session.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in with sample donor.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const session = await ngoApi.registerDonor({
        fullName: regName.trim(),
        email: regEmail.trim(),
        password: regPassword,
        phone: regPhone.trim(),
        city: regCity.trim(),
        country: regCountry.trim(),
      });
      setAuthToken(session.token);
      onAuthenticated(session.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const session = adminConfigured
        ? await ngoApi.login({
            email: adminEmail.trim(),
            password: adminPassword,
            portal: 'admin',
          })
        : await ngoApi.bootstrapAdmin({
            fullName: adminName.trim(),
            email: adminEmail.trim(),
            password: adminPassword,
          });
      setAuthToken(session.token);
      onAuthenticated(session.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Administrator authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 overflow-y-auto no-print">
      <div className="relative w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl my-8">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Account Access
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Segmented Tab Bar */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setError(null);
              }}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'login' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Donor Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('register');
                setError(null);
              }}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'register' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('admin');
                setError(null);
              }}
              className={`rounded-md py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                tab === 'admin' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Admin Console
            </button>
          </div>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleDonorLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Donor Email
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="donor@verdanthope.org"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
              >
                <UserCheck className="h-4 w-4" />
                {submitting ? 'Signing in...' : 'Sign In to Donor Portal'}
              </button>

              <div className="border-t border-slate-200 pt-4">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDemoDonorLogin}
                  className="w-full rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 cursor-pointer"
                >
                  Quick Demo: Sign in as Sample Donor (Ananya Sharma)
                </button>
              </div>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  placeholder="you@example.org"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Password (min 6 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  placeholder="Create a secure password"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={regCity}
                    onChange={(e) => setRegCity(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Country</label>
                  <input
                    type="text"
                    value={regCountry}
                    onChange={(e) => setRegCountry(e.target.value)}
                    placeholder="Optional"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="tel"
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="Optional contact number"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                {submitting ? 'Creating Account...' : 'Create Donor Account'}
              </button>
            </form>
          )}

          {tab === 'admin' && (
            <form onSubmit={handleAdminSubmit} className="space-y-4">
              {loadingAdminStatus ? (
                <p className="text-xs text-slate-500">Checking administrator status...</p>
              ) : !adminConfigured ? (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900">
                  <p className="font-semibold flex items-center gap-1.5">
                    <ShieldAlert className="h-4 w-4 text-blue-700 shrink-0" />
                    First-Run Administrator Setup
                  </p>
                  <p className="mt-1 text-blue-800">
                    No administrator account has been claimed yet. Choose your administrator email and password below to initialize and lock the Admin Console.
                  </p>
                </div>
              ) : null}

              {!adminConfigured && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Administrator Name
                  </label>
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Administrator Email
                </label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  {adminConfigured ? 'Password / Passcode' : 'Choose Admin Password (min 8 chars)'}
                </label>
                <input
                  type="password"
                  required
                  minLength={adminConfigured ? 1 : 8}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder={adminConfigured ? 'Enter admin password' : 'Minimum 8 characters'}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || loadingAdminStatus}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
              >
                <Lock className="h-4 w-4" />
                {submitting
                  ? 'Verifying...'
                  : adminConfigured
                    ? 'Sign In to Admin Console'
                    : 'Claim & Open Admin Console'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
