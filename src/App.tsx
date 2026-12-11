import { useCallback, useEffect, useState } from 'react';
import { AboutNgoPage } from './components/AboutNgoPage.tsx';
import { AdminDashboard } from './components/AdminDashboard.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { CampaignsPage } from './components/CampaignsPage.tsx';
import { DonationModal } from './components/DonationModal.tsx';
import { DonorDashboard } from './components/DonorDashboard.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { Navbar, type ActivePage } from './components/Navbar.tsx';
import { ReceiptModal } from './components/ReceiptModal.tsx';
import { ngoApi, setAuthToken } from './services/api.ts';
import type { Campaign, Donation, DonorProfile, NgoInfo } from './types/ngo.ts';

const FALLBACK_NGO_INFO: NgoInfo = {
  name: 'Verdant Hope Foundation',
  tagline: 'Transparent community infrastructure for clean water, rural education, and primary care.',
  registrationNumber: 'NGO-REG-2019-88412',
  taxExemptionCode: '501(c)(3) / 80G-CERT-9042',
  mission:
    'Verdant Hope partners directly with local engineering teams, educators, and health clinics to deliver measurable, community-owned infrastructure with full public ledger transparency.',
  vision:
    'A resilient future where every rural community controls safe drinking water, modern classrooms, and accessible primary healthcare.',
  email: 'grants@verdanthope.org',
  phone: '+1 (415) 555-0194',
  address: '620 Montgomery Street, Floor 9, San Francisco, CA 94111',
  programAllocationPct: 86,
  operationsPct: 9,
  fundraisingPct: 5,
};

export default function App() {
  const [activePage, setActivePage] = useState<ActivePage>('home');
  const [ngoInfo, setNgoInfo] = useState<NgoInfo>(FALLBACK_NGO_INFO);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [stats, setStats] = useState({
    totalRaised: 334450,
    totalContributors: 1137,
    activeCampaigns: 4,
    programAllocationPct: 86,
  });

  const [user, setUser] = useState<DonorProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authDefaultTab, setAuthDefaultTab] = useState<'login' | 'register' | 'admin'>('login');

  const [donateModalOpen, setDonateModalOpen] = useState(false);
  const [donateCampaign, setDonateCampaign] = useState<Campaign | null>(null);

  const [receiptDonation, setReceiptDonation] = useState<Donation | null>(null);

  const loadPublicData = useCallback(async () => {
    try {
      const [ngoRes, cmpRes, statsRes] = await Promise.all([
        ngoApi.getNgoInfo(),
        ngoApi.getCampaigns(),
        ngoApi.getPublicStats(),
      ]);
      setNgoInfo(ngoRes.ngoInfo);
      setCampaigns(cmpRes.campaigns);
      setStats(statsRes);
    } catch (err) {
      console.error('Failed to load initial NGO data:', err);
    }
  }, []);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  const handleOpenDonate = (campaign: Campaign | null = null) => {
    setDonateCampaign(campaign);
    setDonateModalOpen(true);
  };

  const handleOpenAuth = (defaultTab: 'login' | 'register' | 'admin' = 'login') => {
    setAuthDefaultTab(defaultTab);
    setAuthModalOpen(true);
  };

  const handleAuthenticated = (authenticatedUser: DonorProfile) => {
    setUser(authenticatedUser);
    setActivePage(authenticatedUser.role === 'admin' ? 'admin' : 'donor');
  };

  const handleLogout = () => {
    setAuthToken(null);
    setUser(null);
    setActivePage('home');
  };

  const handleDonationSuccess = async () => {
    await loadPublicData();
    if (user) {
      try {
        const me = await ngoApi.getMe();
        setUser(me.user);
      } catch {
        // Ignore if session expired
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activePage={activePage}
        user={user}
        onNavigate={(page) => {
          if (page === 'donor' && (!user || user.role !== 'donor')) {
            handleOpenAuth('login');
            return;
          }
          if (page === 'admin' && (!user || user.role !== 'admin')) {
            handleOpenAuth('admin');
            return;
          }
          setActivePage(page);
        }}
        onOpenDonate={() => handleOpenDonate(null)}
        onOpenAuth={handleOpenAuth}
        onLogout={handleLogout}
      />

      <main className="flex-1">
        {activePage === 'home' && (
          <LandingPage
            ngoInfo={ngoInfo}
            campaigns={campaigns}
            stats={stats}
            onDonateToCampaign={(c) => handleOpenDonate(c)}
            onOpenDonate={() => handleOpenDonate(null)}
            onViewCampaigns={() => setActivePage('campaigns')}
            onOpenRegister={() => handleOpenAuth('register')}
          />
        )}

        {activePage === 'campaigns' && (
          <CampaignsPage
            campaigns={campaigns}
            onDonateToCampaign={(c) => handleOpenDonate(c)}
          />
        )}

        {activePage === 'about' && (
          <AboutNgoPage ngoInfo={ngoInfo} onOpenDonate={() => handleOpenDonate(null)} />
        )}

        {activePage === 'donor' && user && (
          <DonorDashboard
            user={user}
            onUserUpdated={setUser}
            onOpenDonate={() => handleOpenDonate(null)}
            onViewReceipt={setReceiptDonation}
          />
        )}

        {activePage === 'admin' && user && user.role === 'admin' && (
          <AdminDashboard
            ngoInfo={ngoInfo}
            campaigns={campaigns}
            onNgoInfoUpdated={setNgoInfo}
            onCampaignsChanged={loadPublicData}
            onViewReceipt={setReceiptDonation}
          />
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white no-print">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <span className="font-display font-bold text-slate-900">{ngoInfo.name}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{ngoInfo.registrationNumber}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{ngoInfo.email}</span>
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => setActivePage('campaigns')}
              className="hover:text-blue-700 cursor-pointer"
            >
              Campaigns
            </button>
            <button
              type="button"
              onClick={() => setActivePage('about')}
              className="hover:text-blue-700 cursor-pointer"
            >
              Transparency Policy
            </button>
            <button
              type="button"
              onClick={() => handleOpenAuth('login')}
              className="hover:text-blue-700 cursor-pointer"
            >
              Donor Portal
            </button>
            <button
              type="button"
              onClick={() => handleOpenAuth('admin')}
              className="hover:text-blue-700 cursor-pointer"
            >
              Admin Console
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <DonationModal
        isOpen={donateModalOpen}
        campaigns={campaigns}
        initialCampaign={donateCampaign}
        user={user}
        onClose={() => setDonateModalOpen(false)}
        onSuccess={handleDonationSuccess}
        onViewReceipt={(don) => setReceiptDonation(don)}
      />

      <AuthModal
        isOpen={authModalOpen}
        defaultTab={authDefaultTab}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      <ReceiptModal
        donation={receiptDonation}
        onClose={() => setReceiptDonation(null)}
      />
    </div>
  );
}
