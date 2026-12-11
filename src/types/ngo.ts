export type UserRole = 'donor' | 'admin';

export interface NgoInfo {
  name: string;
  tagline: string;
  registrationNumber: string;
  taxExemptionCode: string;
  mission: string;
  vision: string;
  email: string;
  phone: string;
  address: string;
  programAllocationPct: number;
  operationsPct: number;
  fundraisingPct: number;
}

export type CampaignCategory =
  | 'Clean Water'
  | 'Education'
  | 'Healthcare'
  | 'Environment'
  | 'Emergency Relief';

export type CampaignStatus = 'Active' | 'Completed' | 'Paused';

export interface Campaign {
  id: string;
  title: string;
  slug: string;
  category: CampaignCategory;
  location: string;
  summary: string;
  description: string;
  goalAmount: number;
  raisedAmount: number;
  donorCount: number;
  status: CampaignStatus;
  imageUrl: string;
  endDate: string;
  createdAt: string;
}

export interface DonorProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  phone: string;
  address: string;
  city: string;
  country: string;
  newsletterOptIn: boolean;
  status: 'Active' | 'Suspended';
  createdAt: string;
  totalDonated?: number;
  donationCount?: number;
}

export type PaymentMethodLabel =
  | 'Simulated Card'
  | 'Simulated Bank Transfer'
  | 'Simulated Digital Wallet';

export type DonationFrequency = 'One-Time' | 'Monthly';

export type DonationStatus = 'Completed' | 'Pending' | 'Refunded';

export interface Donation {
  id: string;
  receiptNumber: string;
  donorId: string | null;
  donorName: string;
  donorEmail: string;
  campaignId: string | null;
  campaignTitle: string;
  purpose: string;
  amount: number;
  currency: string;
  frequency: DonationFrequency;
  paymentMethod: PaymentMethodLabel;
  simulatedRef: string;
  dedicationNote: string;
  status: DonationStatus;
  createdAt: string;
}

export interface DonationReceipt {
  receiptNumber: string;
  issuedAt: string;
  ngo: NgoInfo;
  donation: Donation;
  donorAddress: string;
  taxNotice: string;
}

export interface MonthlyMetric {
  month: string;
  amount: number;
  count: number;
}

export interface CategoryMetric {
  category: string;
  amount: number;
  count: number;
}

export interface AdminAnalytics {
  totalRaised: number;
  totalDonations: number;
  totalDonors: number;
  activeCampaigns: number;
  averageDonation: number;
  monthlyTrend: MonthlyMetric[];
  byCategory: CategoryMetric[];
  byPaymentMethod: { method: string; amount: number; count: number }[];
}

export interface AuthSession {
  token: string;
  user: DonorProfile;
}
