import type {
  AdminAnalytics,
  AuthSession,
  Campaign,
  CampaignCategory,
  CampaignStatus,
  Donation,
  DonationFrequency,
  DonationReceipt,
  DonationStatus,
  DonorProfile,
  NgoInfo,
  PaymentMethodLabel,
} from '../types/ngo.ts';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '/api';

// Bearer session token is kept strictly in JS memory (never localStorage or sessionStorage)
let memoryToken: string | null = null;

export function setAuthToken(token: string | null): void {
  memoryToken = token;
}

export function getAuthToken(): string | null {
  return memoryToken;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (typeof options.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(typeof data.error === 'string' ? data.error : `Request failed (${res.status})`);
  }
  return data as T;
}

export const ngoApi = {
  // Public endpoints
  getNgoInfo: () => request<{ ngoInfo: NgoInfo }>('/ngo-info'),

  getPublicStats: () =>
    request<{
      totalRaised: number;
      totalContributors: number;
      activeCampaigns: number;
      programAllocationPct: number;
    }>('/public-stats'),

  getCampaigns: (params?: { category?: string; status?: string }) => {
    const query = new URLSearchParams();
    if (params?.category && params.category !== 'All') query.set('category', params.category);
    if (params?.status && params.status !== 'All') query.set('status', params.status);
    const qs = query.toString();
    return request<{ campaigns: Campaign[] }>(`/campaigns${qs ? `?${qs}` : ''}`);
  },

  // Auth endpoints
  getAdminStatus: () =>
    request<{ configured: boolean; hasEnvPasscode: boolean }>('/auth/admin-status'),

  bootstrapAdmin: (payload: { fullName: string; email: string; password: string }) =>
    request<AuthSession>('/auth/admin-bootstrap', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  registerDonor: (payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    address?: string;
    city?: string;
    country?: string;
  }) =>
    request<AuthSession>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string; portal?: 'donor' | 'admin' }) =>
    request<AuthSession>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getMe: () => request<{ user: DonorProfile }>('/auth/me'),

  // Donor profile & history
  updateProfile: (payload: {
    fullName?: string;
    phone?: string;
    address?: string;
    city?: string;
    country?: string;
    newsletterOptIn?: boolean;
    newPassword?: string;
  }) =>
    request<{ user: DonorProfile }>('/donor/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  getDonorDonations: () => request<{ donations: Donation[] }>('/donor/donations'),

  // Donations & Receipts
  createDonation: (payload: {
    campaignId: string | null;
    purpose: string;
    amount: number;
    frequency: DonationFrequency;
    paymentMethod: PaymentMethodLabel;
    donorName: string;
    donorEmail: string;
    dedicationNote?: string;
  }) =>
    request<{ donation: Donation; campaign: Campaign | null }>('/donations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getReceipt: (donationId: string, email?: string) => {
    const qs = email ? `?email=${encodeURIComponent(email)}` : '';
    return request<{ receipt: DonationReceipt }>(`/receipts/${encodeURIComponent(donationId)}${qs}`);
  },

  // Admin endpoints
  getAdminAnalytics: () => request<{ analytics: AdminAnalytics }>('/admin/analytics'),

  getAdminDonors: () => request<{ donors: DonorProfile[] }>('/admin/donors'),

  updateDonorStatus: (id: string, status: 'Active' | 'Suspended') =>
    request<{ donor: DonorProfile }>(`/admin/donors/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  getAdminDonations: () => request<{ donations: Donation[] }>('/admin/donations'),

  updateDonationStatus: (id: string, status: DonationStatus) =>
    request<{ donation: Donation }>(`/admin/donations/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  updateNgoInfo: (payload: Partial<NgoInfo>) =>
    request<{ ngoInfo: NgoInfo }>('/admin/ngo-info', {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  createCampaign: (payload: {
    title: string;
    category: CampaignCategory;
    location: string;
    summary: string;
    description: string;
    goalAmount: number;
    endDate: string;
  }) =>
    request<{ campaign: Campaign }>('/admin/campaigns', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateCampaign: (
    id: string,
    payload: Partial<{
      title: string;
      category: CampaignCategory;
      location: string;
      summary: string;
      description: string;
      goalAmount: number;
      status: CampaignStatus;
      endDate: string;
    }>
  ) =>
    request<{ campaign: Campaign }>(`/admin/campaigns/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteCampaign: (id: string) =>
    request<{ deleted: boolean }>(`/admin/campaigns/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
