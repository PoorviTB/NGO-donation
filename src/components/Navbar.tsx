import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import type { DonorProfile } from '../types/ngo.ts';

export type ActivePage = 'home' | 'campaigns' | 'about' | 'donor' | 'admin';

interface NavbarProps {
  activePage: ActivePage;
  user: DonorProfile | null;
  onNavigate: (page: ActivePage) => void;
  onOpenDonate: () => void;
  onOpenAuth: (defaultTab?: 'login' | 'register' | 'admin') => void;
  onLogout: () => void;
}

export function Navbar({
  activePage,
  user,
  onNavigate,
  onOpenDonate,
  onOpenAuth,
  onLogout,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (page: ActivePage) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
        >
          Verdant Hope
        </button>

        {/* Zone 2: 4-5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600" aria-label="Main navigation">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-blue-700 py-1 border-b-2 ${
              activePage === 'home'
                ? 'border-blue-700 text-blue-700 font-semibold'
                : 'border-transparent'
            }`}
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('campaigns')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-blue-700 py-1 border-b-2 ${
              activePage === 'campaigns'
                ? 'border-blue-700 text-blue-700 font-semibold'
                : 'border-transparent'
            }`}
          >
            Campaigns
          </button>
          <button
            type="button"
            onClick={() => handleNav('about')}
            className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-blue-700 py-1 border-b-2 ${
              activePage === 'about'
                ? 'border-blue-700 text-blue-700 font-semibold'
                : 'border-transparent'
            }`}
          >
            Transparency
          </button>

          {user ? (
            <>
              <button
                type="button"
                onClick={() => handleNav(user.role === 'admin' ? 'admin' : 'donor')}
                className={`whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-blue-700 py-1 border-b-2 ${
                  activePage === 'donor' || activePage === 'admin'
                    ? 'border-blue-700 text-blue-700 font-semibold'
                    : 'border-transparent'
                }`}
              >
                {user.role === 'admin' ? 'Admin Console' : 'Donor Portal'}
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-slate-900 py-1 border-b-2 border-transparent text-slate-500"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-blue-700 py-1 border-b-2 border-transparent"
              >
                Donor Sign In
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('admin')}
                className="whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-blue-700 py-1 border-b-2 border-transparent"
              >
                Admin Console
              </button>
            </>
          )}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenDonate}
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-2"
          >
            Donate Now
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-100 cursor-pointer min-h-[40px] min-w-[40px]"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Home
          </button>
          <button
            type="button"
            onClick={() => handleNav('campaigns')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Campaigns
          </button>
          <button
            type="button"
            onClick={() => handleNav('about')}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            Transparency
          </button>
          {user ? (
            <>
              <button
                type="button"
                onClick={() => handleNav(user.role === 'admin' ? 'admin' : 'donor')}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-semibold text-blue-700 hover:bg-blue-50"
              >
                {user.role === 'admin' ? 'Admin Console' : 'Donor Portal'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onLogout();
                }}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('login');
                }}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Donor Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth('admin');
                }}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                Admin Console
              </button>
            </>
          )}
          <div className="pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenDonate();
              }}
              className="w-full rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Donate Now
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
