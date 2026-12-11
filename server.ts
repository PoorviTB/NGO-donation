import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AdminAnalytics,
  Campaign,
  CampaignCategory,
  CampaignStatus,
  Donation,
  DonationFrequency,
  DonationStatus,
  DonorProfile,
  NgoInfo,
  PaymentMethodLabel,
  UserRole,
} from './src/types/ngo.ts';

dotenv.config();

interface StoredUser {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  phone: string;
  address: string;
  city: string;
  country: string;
  newsletterOptIn: boolean;
  status: 'Active' | 'Suspended';
  createdAt: string;
}

interface StoreData {
  ngoInfo: NgoInfo;
  users: StoredUser[];
  campaigns: Campaign[];
  donations: Donation[];
  receiptCounter: number;
}

interface AuthenticatedRequest extends Request {
  authUser?: {
    id: string;
    email: string;
    role: UserRole;
  };
}

const PORT = Number(process.env.PORT) || 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'ngo_store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const ENV_ADMIN_PASSCODE = (process.env.ADMIN_PASSCODE || '').trim();

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, originalHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const original = Buffer.from(originalHex, 'hex');
  if (derived.length !== original.length) return false;
  return crypto.timingSafeEqual(derived, original);
}

function signToken(payload: { id: string; email: string; role: UserRole }): string {
  const exp = Date.now() + 1000 * 60 * 60 * 12; // 12 hours
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): { id: string; email: string; role: UserRole } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.exp !== 'number') return null;
    if (Date.now() > parsed.exp) return null;
    return { id: parsed.id, email: parsed.email, role: parsed.role };
  } catch {
    return null;
  }
}

function createInitialStore(): StoreData {
  const demoDonorHash = hashPassword('DonorDemo!2026');
  const donorTwoHash = hashPassword('CommunityCare!2026');
  const donorThreeHash = hashPassword('GreenFuture!2026');

  const users: StoredUser[] = [
    {
      id: 'usr_donor_demo',
      fullName: 'Ananya Sharma',
      email: 'donor@verdanthope.org',
      passwordHash: demoDonorHash,
      role: 'donor',
      phone: '+1 (415) 890-3412',
      address: '440 Market Street, Suite 210',
      city: 'San Francisco',
      country: 'United States',
      newsletterOptIn: true,
      status: 'Active',
      createdAt: '2026-01-12T09:30:00.000Z',
    },
    {
      id: 'usr_donor_2',
      fullName: 'Marcus Lindqvist',
      email: 'marcus.lindqvist@example.org',
      passwordHash: donorTwoHash,
      role: 'donor',
      phone: '+46 70 412 8890',
      address: '18 Sveavägen',
      city: 'Stockholm',
      country: 'Sweden',
      newsletterOptIn: true,
      status: 'Active',
      createdAt: '2026-02-04T14:15:00.000Z',
    },
    {
      id: 'usr_donor_3',
      fullName: 'Priya Nair',
      email: 'priya.nair@example.org',
      passwordHash: donorThreeHash,
      role: 'donor',
      phone: '+91 98450 22190',
      address: '72 Indiranagar 100 Feet Rd',
      city: 'Bengaluru',
      country: 'India',
      newsletterOptIn: false,
      status: 'Active',
      createdAt: '2026-03-19T11:00:00.000Z',
    },
  ];

  const campaigns: Campaign[] = [
    {
      id: 'cmp_clean_water',
      title: 'Solar-Powered Clean Water Wells',
      slug: 'solar-clean-water-wells',
      category: 'Clean Water',
      location: 'Northern Rift Valley & Rural Districts',
      summary: 'Installing deep-bore solar pumping stations and community tap stands for 14 underserved villages.',
      description:
        'Safe drinking water transforms every indicator of community health and school attendance. Each solar-powered filtration hub delivers 18,000 liters of tested clean water daily with zero diesel emissions, operated and maintained by trained local water committees.',
      goalAmount: 120000,
      raisedAmount: 92450,
      donorCount: 318,
      status: 'Active',
      imageUrl: '/src/assets/images/campaign_clean_water_1797005392316.jpg',
      endDate: '2027-06-30',
      createdAt: '2026-01-10T08:00:00.000Z',
    },
    {
      id: 'cmp_rural_edu',
      title: 'Digital STEM & Community Classrooms',
      slug: 'digital-stem-classrooms',
      category: 'Education',
      location: 'Eastern Highlands & Coastal Schools',
      summary: 'Equipping rural primary schools with solar charging kits, offline science libraries, and teacher training.',
      description:
        'Over 2,400 primary students lack access to up-to-date science textbooks and laboratory equipment. This program funds rugged solar-charged learning tablets, local-language STEM workbooks, and year-round pedagogical mentorship for rural educators.',
      goalAmount: 85000,
      raisedAmount: 64800,
      donorCount: 214,
      status: 'Active',
      imageUrl: '/src/assets/images/campaign_rural_education_1797005392945.jpg',
      endDate: '2027-05-15',
      createdAt: '2026-02-01T08:00:00.000Z',
    },
    {
      id: 'cmp_mobile_clinic',
      title: 'Mobile Maternal & Pediatric Clinics',
      slug: 'mobile-maternal-clinics',
      category: 'Healthcare',
      location: 'Remote Agricultural Belt',
      summary: 'Deploying solar-refrigerated outreach vans for prenatal care, vaccinations, and pediatric checkups.',
      description:
        'Distance should never determine whether a mother receives safe prenatal monitoring. Our mobile health units visit 26 remote settlements on a bi-weekly schedule, staffed by licensed nurse-midwives and stocked with essential diagnostics.',
      goalAmount: 150000,
      raisedAmount: 118300,
      donorCount: 409,
      status: 'Active',
      imageUrl: '/src/assets/images/campaign_mobile_clinic_1797005393805.jpg',
      endDate: '2027-08-31',
      createdAt: '2026-02-18T08:00:00.000Z',
    },
    {
      id: 'cmp_reforest',
      title: 'Terraced Watershed Reforestation',
      slug: 'terraced-watershed-reforestation',
      category: 'Environment',
      location: 'Highland Basin & Buffer Zones',
      summary: 'Planting 250,000 native drought-resilient saplings with local farming cooperatives to restore topsoil.',
      description:
        'Healthy watersheds protect crops from seasonal flash floods and replenish groundwater aquifers. Participating farming families receive nursery stipends and agroforestry training to intercrop nitrogen-fixing trees alongside food crops.',
      goalAmount: 75000,
      raisedAmount: 58900,
      donorCount: 196,
      status: 'Active',
      imageUrl: '/src/assets/images/campaign_reforestation_1797005392873.jpg',
      endDate: '2027-04-22',
      createdAt: '2026-03-05T08:00:00.000Z',
    },
  ];

  const donations: Donation[] = [
    {
      id: 'don_1001',
      receiptNumber: 'VH-2026-001001',
      donorId: 'usr_donor_demo',
      donorName: 'Ananya Sharma',
      donorEmail: 'donor@verdanthope.org',
      campaignId: 'cmp_clean_water',
      campaignTitle: 'Solar-Powered Clean Water Wells',
      purpose: 'Community Filtration Unit',
      amount: 250,
      currency: 'USD',
      frequency: 'One-Time',
      paymentMethod: 'Simulated Card',
      simulatedRef: 'SIM-4242',
      dedicationNote: 'In support of village water committees',
      status: 'Completed',
      createdAt: '2026-07-14T10:20:00.000Z',
    },
    {
      id: 'don_1002',
      receiptNumber: 'VH-2026-001002',
      donorId: 'usr_donor_2',
      donorName: 'Marcus Lindqvist',
      donorEmail: 'marcus.lindqvist@example.org',
      campaignId: 'cmp_mobile_clinic',
      campaignTitle: 'Mobile Maternal & Pediatric Clinics',
      purpose: 'Cold-Chain Vaccine Kit',
      amount: 500,
      currency: 'USD',
      frequency: 'One-Time',
      paymentMethod: 'Simulated Bank Transfer',
      simulatedRef: 'SIM-8891',
      dedicationNote: '',
      status: 'Completed',
      createdAt: '2026-08-03T15:45:00.000Z',
    },
    {
      id: 'don_1003',
      receiptNumber: 'VH-2026-001003',
      donorId: 'usr_donor_demo',
      donorName: 'Ananya Sharma',
      donorEmail: 'donor@verdanthope.org',
      campaignId: 'cmp_rural_edu',
      campaignTitle: 'Digital STEM & Community Classrooms',
      purpose: 'Classroom Science Kits',
      amount: 120,
      currency: 'USD',
      frequency: 'Monthly',
      paymentMethod: 'Simulated Digital Wallet',
      simulatedRef: 'SIM-1904',
      dedicationNote: 'For student STEM notebooks',
      status: 'Completed',
      createdAt: '2026-09-11T09:12:00.000Z',
    },
    {
      id: 'don_1004',
      receiptNumber: 'VH-2026-001004',
      donorId: 'usr_donor_3',
      donorName: 'Priya Nair',
      donorEmail: 'priya.nair@example.org',
      campaignId: 'cmp_reforest',
      campaignTitle: 'Terraced Watershed Reforestation',
      purpose: 'Native Sapling Nursery',
      amount: 350,
      currency: 'USD',
      frequency: 'One-Time',
      paymentMethod: 'Simulated Card',
      simulatedRef: 'SIM-7731',
      dedicationNote: '',
      status: 'Completed',
      createdAt: '2026-10-08T16:30:00.000Z',
    },
    {
      id: 'don_1005',
      receiptNumber: 'VH-2026-001005',
      donorId: 'usr_donor_demo',
      donorName: 'Ananya Sharma',
      donorEmail: 'donor@verdanthope.org',
      campaignId: 'cmp_clean_water',
      campaignTitle: 'Solar-Powered Clean Water Wells',
      purpose: 'Solar Pump Maintenance',
      amount: 175,
      currency: 'USD',
      frequency: 'One-Time',
      paymentMethod: 'Simulated Bank Transfer',
      simulatedRef: 'SIM-3310',
      dedicationNote: '',
      status: 'Completed',
      createdAt: '2026-11-19T12:05:00.000Z',
    },
    {
      id: 'don_1006',
      receiptNumber: 'VH-2026-001006',
      donorId: 'usr_donor_2',
      donorName: 'Marcus Lindqvist',
      donorEmail: 'marcus.lindqvist@example.org',
      campaignId: 'cmp_rural_edu',
      campaignTitle: 'Digital STEM & Community Classrooms',
      purpose: 'Teacher Mentorship Stipend',
      amount: 420,
      currency: 'USD',
      frequency: 'One-Time',
      paymentMethod: 'Simulated Card',
      simulatedRef: 'SIM-5120',
      dedicationNote: '',
      status: 'Completed',
      createdAt: '2026-12-02T14:50:00.000Z',
    },
    {
      id: 'don_1007',
      receiptNumber: 'VH-2026-001007',
      donorId: 'usr_donor_3',
      donorName: 'Priya Nair',
      donorEmail: 'priya.nair@example.org',
      campaignId: 'cmp_mobile_clinic',
      campaignTitle: 'Mobile Maternal & Pediatric Clinics',
      purpose: 'Prenatal Screening Supplies',
      amount: 300,
      currency: 'USD',
      frequency: 'One-Time',
      paymentMethod: 'Simulated Digital Wallet',
      simulatedRef: 'SIM-6402',
      dedicationNote: '',
      status: 'Pending',
      createdAt: '2026-12-09T08:15:00.000Z',
    },
  ];

  return {
    ngoInfo: {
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
    },
    users,
    campaigns,
    donations,
    receiptCounter: 1007,
  };
}

function loadStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    const initial = createInitialStore();
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(raw) as StoreData;
  } catch {
    const initial = createInitialStore();
    fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
}

function saveStore(store: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function sanitizeUser(user: StoredUser, donations: Donation[]): DonorProfile {
  const userDonations = donations.filter(
    (d) => d.donorId === user.id && d.status !== 'Refunded'
  );
  const totalDonated = userDonations.reduce((sum, d) => sum + d.amount, 0);
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    phone: user.phone,
    address: user.address,
    city: user.city,
    country: user.country,
    newsletterOptIn: user.newsletterOptIn,
    status: user.status,
    createdAt: user.createdAt,
    totalDonated,
    donationCount: userDonations.length,
  };
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const payload = verifyToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Invalid or expired session token' });
    return;
  }
  req.authUser = payload;
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'Administrator access required' });
    return;
  }
  next();
}

function isNonEmptyString(val: unknown, maxLen = 300): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.trim().length <= maxLen;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Public NGO Info & Campaigns
  app.get('/api/ngo-info', (_req, res) => {
    const store = loadStore();
    res.json({ ngoInfo: store.ngoInfo });
  });

  app.get('/api/campaigns', (req, res) => {
    const store = loadStore();
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    let list = store.campaigns;
    if (category && category !== 'All') {
      list = list.filter((c) => c.category === category);
    }
    if (status && status !== 'All') {
      list = list.filter((c) => c.status === status);
    }
    res.json({ campaigns: list });
  });

  // Public recent non-PII impact stats
  app.get('/api/public-stats', (_req, res) => {
    const store = loadStore();
    const campaignTotal = store.campaigns.reduce((s, c) => s + c.raisedAmount, 0);
    const campaignDonors = store.campaigns.reduce((s, c) => s + c.donorCount, 0);
    res.json({
      totalRaised: campaignTotal,
      totalContributors: campaignDonors,
      activeCampaigns: store.campaigns.filter((c) => c.status === 'Active').length,
      programAllocationPct: store.ngoInfo.programAllocationPct,
    });
  });

  // Auth Status (checks if admin credential exists or ENV passcode is configured)
  app.get('/api/auth/admin-status', (_req, res) => {
    const store = loadStore();
    const hasClaimedAdmin = store.users.some((u) => u.role === 'admin');
    res.json({
      configured: hasClaimedAdmin || ENV_ADMIN_PASSCODE.length > 0,
      hasEnvPasscode: ENV_ADMIN_PASSCODE.length > 0,
    });
  });

  // First-Run Admin Claim (only when no admin exists and ADMIN_PASSCODE is unset)
  app.post('/api/auth/admin-bootstrap', (req, res) => {
    const store = loadStore();
    if (ENV_ADMIN_PASSCODE.length > 0 || store.users.some((u) => u.role === 'admin')) {
      res.status(409).json({ error: 'Administrator account is already configured.' });
      return;
    }

    const { fullName, email, password } = req.body ?? {};
    if (!isNonEmptyString(fullName, 120) || !isNonEmptyString(email, 160) || !isNonEmptyString(password, 128)) {
      res.status(400).json({ error: 'Full name, email, and password are required.' });
      return;
    }
    if (password.trim().length < 8) {
      res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const adminUser: StoredUser = {
      id: `usr_admin_${crypto.randomBytes(4).toString('hex')}`,
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role: 'admin',
      phone: store.ngoInfo.phone,
      address: store.ngoInfo.address,
      city: 'San Francisco',
      country: 'United States',
      newsletterOptIn: true,
      status: 'Active',
      createdAt: new Date().toISOString(),
    };

    store.users.push(adminUser);
    saveStore(store);

    const token = signToken({ id: adminUser.id, email: adminUser.email, role: 'admin' });
    res.status(201).json({ token, user: sanitizeUser(adminUser, store.donations) });
  });

  // Donor Registration
  app.post('/api/auth/register', (req, res) => {
    const store = loadStore();
    const { fullName, email, password, phone = '', address = '', city = '', country = '' } = req.body ?? {};

    if (!isNonEmptyString(fullName, 120) || !isNonEmptyString(email, 160) || !isNonEmptyString(password, 128)) {
      res.status(400).json({ error: 'Full name, email, and password are required.' });
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (store.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'A donor account with this email already exists.' });
      return;
    }

    const newUser: StoredUser = {
      id: `usr_${crypto.randomBytes(5).toString('hex')}`,
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash: hashPassword(password),
      role: 'donor',
      phone: typeof phone === 'string' ? phone.trim().slice(0, 40) : '',
      address: typeof address === 'string' ? address.trim().slice(0, 200) : '',
      city: typeof city === 'string' ? city.trim().slice(0, 80) : '',
      country: typeof country === 'string' ? country.trim().slice(0, 80) : '',
      newsletterOptIn: true,
      status: 'Active',
      createdAt: new Date().toISOString(),
    };

    store.users.push(newUser);
    saveStore(store);

    const token = signToken({ id: newUser.id, email: newUser.email, role: 'donor' });
    res.status(201).json({ token, user: sanitizeUser(newUser, store.donations) });
  });

  // Login (Donor or Admin)
  app.post('/api/auth/login', (req, res) => {
    const store = loadStore();
    const { email, password, portal } = req.body ?? {};
    if (!isNonEmptyString(email, 160) || !isNonEmptyString(password, 128)) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    // If ADMIN_PASSCODE is configured in env and caller signs into admin portal
    if (portal === 'admin' && ENV_ADMIN_PASSCODE.length > 0) {
      const envBuf = Buffer.from(ENV_ADMIN_PASSCODE);
      const passBuf = Buffer.from(password);
      if (envBuf.length === passBuf.length && crypto.timingSafeEqual(envBuf, passBuf)) {
        let admin = store.users.find((u) => u.role === 'admin');
        if (!admin) {
          admin = {
            id: 'usr_admin_env',
            fullName: 'NGO Administrator',
            email: normalizedEmail,
            passwordHash: hashPassword(password),
            role: 'admin',
            phone: store.ngoInfo.phone,
            address: store.ngoInfo.address,
            city: 'San Francisco',
            country: 'United States',
            newsletterOptIn: true,
            status: 'Active',
            createdAt: new Date().toISOString(),
          };
          store.users.push(admin);
          saveStore(store);
        }
        const token = signToken({ id: admin.id, email: admin.email, role: 'admin' });
        res.json({ token, user: sanitizeUser(admin, store.donations) });
        return;
      }
    }

    const user = store.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (user.status === 'Suspended') {
      res.status(403).json({ error: 'This account has been suspended. Please contact the NGO administrator.' });
      return;
    }

    if (portal === 'admin' && user.role !== 'admin') {
      res.status(403).json({ error: 'This account does not have administrator privileges.' });
      return;
    }

    const token = signToken({ id: user.id, email: user.email, role: user.role });
    res.json({ token, user: sanitizeUser(user, store.donations) });
  });

  // Current Authenticated User
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    res.json({ user: sanitizeUser(user, store.donations) });
  });

  // Donor Profile Management
  app.put('/api/donor/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user) {
      res.status(404).json({ error: 'Donor account not found' });
      return;
    }

    const { fullName, phone, address, city, country, newsletterOptIn, newPassword } = req.body ?? {};
    if (isNonEmptyString(fullName, 120)) user.fullName = fullName.trim();
    if (typeof phone === 'string') user.phone = phone.trim().slice(0, 40);
    if (typeof address === 'string') user.address = address.trim().slice(0, 200);
    if (typeof city === 'string') user.city = city.trim().slice(0, 80);
    if (typeof country === 'string') user.country = country.trim().slice(0, 80);
    if (typeof newsletterOptIn === 'boolean') user.newsletterOptIn = newsletterOptIn;

    if (typeof newPassword === 'string' && newPassword.trim().length > 0) {
      if (newPassword.trim().length < 6) {
        res.status(400).json({ error: 'New password must be at least 6 characters.' });
        return;
      }
      user.passwordHash = hashPassword(newPassword);
    }

    saveStore(store);
    res.json({ user: sanitizeUser(user, store.donations) });
  });

  // Donor Donation History
  app.get('/api/donor/donations', requireAuth, (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const list = store.donations
      .filter((d) => d.donorId === req.authUser!.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ donations: list });
  });

  // Create Simulated Donation (Public guest or Authenticated donor)
  app.post('/api/donations', (req, res) => {
    const store = loadStore();

    // Optional auth attachment if Bearer header present
    let authUserId: string | null = null;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const payload = verifyToken(authHeader.slice('Bearer '.length).trim());
      if (payload) authUserId = payload.id;
    }

    const {
      campaignId,
      purpose,
      amount,
      frequency = 'One-Time',
      paymentMethod = 'Simulated Card',
      donorName,
      donorEmail,
      dedicationNote = '',
    } = req.body ?? {};

    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount < 1 || numericAmount > 1000000) {
      res.status(400).json({ error: 'Donation amount must be between $1 and $1,000,000.' });
      return;
    }

    const allowedMethods: PaymentMethodLabel[] = [
      'Simulated Card',
      'Simulated Bank Transfer',
      'Simulated Digital Wallet',
    ];
    const safeMethod: PaymentMethodLabel = allowedMethods.includes(paymentMethod)
      ? paymentMethod
      : 'Simulated Card';

    const allowedFreq: DonationFrequency[] = ['One-Time', 'Monthly'];
    const safeFreq: DonationFrequency = allowedFreq.includes(frequency) ? frequency : 'One-Time';

    let finalName = typeof donorName === 'string' ? donorName.trim().slice(0, 120) : '';
    let finalEmail = typeof donorEmail === 'string' ? donorEmail.trim().toLowerCase().slice(0, 160) : '';

    if (authUserId) {
      const account = store.users.find((u) => u.id === authUserId);
      if (account) {
        if (!finalName) finalName = account.fullName;
        if (!finalEmail) finalEmail = account.email;
      }
    }

    if (!finalName || !finalEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(finalEmail)) {
      res.status(400).json({ error: 'Valid donor name and email are required for receipt generation.' });
      return;
    }

    let targetCampaign: Campaign | undefined;
    if (typeof campaignId === 'string' && campaignId.trim().length > 0 && campaignId !== 'general') {
      targetCampaign = store.campaigns.find((c) => c.id === campaignId);
      if (!targetCampaign) {
        res.status(404).json({ error: 'Selected campaign was not found.' });
        return;
      }
    }

    store.receiptCounter += 1;
    const receiptNumber = `VH-2026-${String(store.receiptCounter).padStart(6, '0')}`;
    const simDigits = String(1000 + crypto.randomInt(0, 9000));

    const newDonation: Donation = {
      id: `don_${crypto.randomBytes(5).toString('hex')}`,
      receiptNumber,
      donorId: authUserId,
      donorName: finalName,
      donorEmail: finalEmail,
      campaignId: targetCampaign ? targetCampaign.id : null,
      campaignTitle: targetCampaign ? targetCampaign.title : 'General Humanitarian Fund',
      purpose: isNonEmptyString(purpose, 120)
        ? purpose.trim()
        : targetCampaign
          ? targetCampaign.category
          : 'General Relief',
      amount: Math.round(numericAmount * 100) / 100,
      currency: 'USD',
      frequency: safeFreq,
      paymentMethod: safeMethod,
      simulatedRef: `SIM-${simDigits}`,
      dedicationNote: typeof dedicationNote === 'string' ? dedicationNote.trim().slice(0, 240) : '',
      status: 'Completed',
      createdAt: new Date().toISOString(),
    };

    if (targetCampaign) {
      targetCampaign.raisedAmount = Math.round((targetCampaign.raisedAmount + newDonation.amount) * 100) / 100;
      targetCampaign.donorCount += 1;
    }

    store.donations.unshift(newDonation);
    saveStore(store);

    res.status(201).json({
      donation: newDonation,
      campaign: targetCampaign ?? null,
    });
  });

  // Receipt Lookup (authenticated donor owns donation, admin can view any, or newly issued guest receipt by matching email query)
  app.get('/api/receipts/:donationId', (req, res) => {
    const store = loadStore();
    const donation = store.donations.find(
      (d) => d.id === req.params.donationId || d.receiptNumber === req.params.donationId
    );
    if (!donation) {
      res.status(404).json({ error: 'Receipt not found.' });
      return;
    }

    let authorized = false;
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const payload = verifyToken(authHeader.slice('Bearer '.length).trim());
      if (payload && (payload.role === 'admin' || payload.id === donation.donorId)) {
        authorized = true;
      }
    }
    const emailQuery = typeof req.query.email === 'string' ? req.query.email.trim().toLowerCase() : '';
    if (emailQuery && emailQuery === donation.donorEmail.toLowerCase()) {
      authorized = true;
    }

    if (!authorized) {
      res.status(403).json({ error: 'Not authorized to view this receipt.' });
      return;
    }

    const donorUser = donation.donorId ? store.users.find((u) => u.id === donation.donorId) : null;
    const donorAddress = donorUser
      ? [donorUser.address, donorUser.city, donorUser.country].filter(Boolean).join(', ') || 'Registered Donor'
      : 'Online Guest Supporter';

    res.json({
      receipt: {
        receiptNumber: donation.receiptNumber,
        issuedAt: donation.createdAt,
        ngo: store.ngoInfo,
        donation,
        donorAddress,
        taxNotice: `Official simulated contribution acknowledgement issued under ${store.ngoInfo.taxExemptionCode}. No goods or services were provided in exchange for this contribution.`,
      },
    });
  });

  // ================= ADMIN ROUTES =================

  app.get('/api/admin/analytics', requireAuth, requireAdmin, (_req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const validDonations = store.donations.filter((d) => d.status !== 'Refunded');
    const totalRaised = validDonations.reduce((sum, d) => sum + d.amount, 0);
    const donors = store.users.filter((u) => u.role === 'donor');

    const monthMap = new Map<string, { amount: number; count: number }>();
    for (const d of validDonations) {
      const date = new Date(d.createdAt);
      const key = date.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      const prev = monthMap.get(key) || { amount: 0, count: 0 };
      monthMap.set(key, { amount: prev.amount + d.amount, count: prev.count + 1 });
    }
    const monthlyTrend = Array.from(monthMap.entries()).map(([month, v]) => ({
      month,
      amount: Math.round(v.amount * 100) / 100,
      count: v.count,
    }));

    const catMap = new Map<string, { amount: number; count: number }>();
    for (const d of validDonations) {
      const camp = store.campaigns.find((c) => c.id === d.campaignId);
      const cat = camp ? camp.category : 'General Fund';
      const prev = catMap.get(cat) || { amount: 0, count: 0 };
      catMap.set(cat, { amount: prev.amount + d.amount, count: prev.count + 1 });
    }
    const byCategory = Array.from(catMap.entries()).map(([category, v]) => ({
      category,
      amount: Math.round(v.amount * 100) / 100,
      count: v.count,
    }));

    const methodMap = new Map<string, { amount: number; count: number }>();
    for (const d of validDonations) {
      const prev = methodMap.get(d.paymentMethod) || { amount: 0, count: 0 };
      methodMap.set(d.paymentMethod, { amount: prev.amount + d.amount, count: prev.count + 1 });
    }
    const byPaymentMethod = Array.from(methodMap.entries()).map(([method, v]) => ({
      method,
      amount: Math.round(v.amount * 100) / 100,
      count: v.count,
    }));

    const analytics: AdminAnalytics = {
      totalRaised: Math.round(totalRaised * 100) / 100,
      totalDonations: validDonations.length,
      totalDonors: donors.length,
      activeCampaigns: store.campaigns.filter((c) => c.status === 'Active').length,
      averageDonation: validDonations.length
        ? Math.round((totalRaised / validDonations.length) * 100) / 100
        : 0,
      monthlyTrend,
      byCategory,
      byPaymentMethod,
    };

    res.json({ analytics });
  });

  app.get('/api/admin/donors', requireAuth, requireAdmin, (_req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const donors = store.users
      .filter((u) => u.role === 'donor')
      .map((u) => sanitizeUser(u, store.donations))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({ donors });
  });

  app.patch('/api/admin/donors/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const donor = store.users.find((u) => u.id === req.params.id && u.role === 'donor');
    if (!donor) {
      res.status(404).json({ error: 'Donor not found.' });
      return;
    }
    const { status } = req.body ?? {};
    if (status === 'Active' || status === 'Suspended') {
      donor.status = status;
    }
    saveStore(store);
    res.json({ donor: sanitizeUser(donor, store.donations) });
  });

  app.get('/api/admin/donations', requireAuth, requireAdmin, (_req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const list = [...store.donations].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    res.json({ donations: list });
  });

  app.patch('/api/admin/donations/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const donation = store.donations.find((d) => d.id === req.params.id);
    if (!donation) {
      res.status(404).json({ error: 'Donation record not found.' });
      return;
    }
    const { status } = req.body ?? {};
    const validStatuses: DonationStatus[] = ['Completed', 'Pending', 'Refunded'];
    if (!validStatuses.includes(status)) {
      res.status(400).json({ error: 'Invalid donation status.' });
      return;
    }
    const prevStatus = donation.status;
    donation.status = status;

    if (donation.campaignId && prevStatus !== status) {
      const camp = store.campaigns.find((c) => c.id === donation.campaignId);
      if (camp) {
        if (prevStatus !== 'Refunded' && status === 'Refunded') {
          camp.raisedAmount = Math.max(0, Math.round((camp.raisedAmount - donation.amount) * 100) / 100);
          camp.donorCount = Math.max(0, camp.donorCount - 1);
        } else if (prevStatus === 'Refunded' && status !== 'Refunded') {
          camp.raisedAmount = Math.round((camp.raisedAmount + donation.amount) * 100) / 100;
          camp.donorCount += 1;
        }
      }
    }

    saveStore(store);
    res.json({ donation });
  });

  app.put('/api/admin/ngo-info', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const body = req.body ?? {};
    const fields: (keyof NgoInfo)[] = [
      'name',
      'tagline',
      'registrationNumber',
      'taxExemptionCode',
      'mission',
      'vision',
      'email',
      'phone',
      'address',
    ];
    for (const key of fields) {
      if (isNonEmptyString(body[key], 600)) {
        (store.ngoInfo[key] as string) = body[key].trim();
      }
    }
    if (typeof body.programAllocationPct === 'number' && typeof body.operationsPct === 'number' && typeof body.fundraisingPct === 'number') {
      const total = body.programAllocationPct + body.operationsPct + body.fundraisingPct;
      if (total === 100) {
        store.ngoInfo.programAllocationPct = body.programAllocationPct;
        store.ngoInfo.operationsPct = body.operationsPct;
        store.ngoInfo.fundraisingPct = body.fundraisingPct;
      }
    }
    saveStore(store);
    res.json({ ngoInfo: store.ngoInfo });
  });

  app.post('/api/admin/campaigns', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const { title, category, location, summary, description, goalAmount, endDate, imageUrl } = req.body ?? {};
    if (!isNonEmptyString(title, 140) || !isNonEmptyString(summary, 300) || !isNonEmptyString(location, 120)) {
      res.status(400).json({ error: 'Title, location, and summary are required.' });
      return;
    }
    const goal = Number(goalAmount);
    if (!Number.isFinite(goal) || goal < 100) {
      res.status(400).json({ error: 'Goal amount must be at least $100.' });
      return;
    }

    const allowedCategories: CampaignCategory[] = [
      'Clean Water',
      'Education',
      'Healthcare',
      'Environment',
      'Emergency Relief',
    ];
    const safeCategory: CampaignCategory = allowedCategories.includes(category) ? category : 'Clean Water';

    const defaultImages: Record<CampaignCategory, string> = {
      'Clean Water': '/src/assets/images/campaign_clean_water_1797005392316.jpg',
      Education: '/src/assets/images/campaign_rural_education_1797005392945.jpg',
      Healthcare: '/src/assets/images/campaign_mobile_clinic_1797005393805.jpg',
      Environment: '/src/assets/images/campaign_reforestation_1797005392873.jpg',
      'Emergency Relief': '/src/assets/images/ngo_hero_impact_1797005392807.jpg',
    };

    const newCampaign: Campaign = {
      id: `cmp_${crypto.randomBytes(4).toString('hex')}`,
      title: title.trim(),
      slug: title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60),
      category: safeCategory,
      location: location.trim(),
      summary: summary.trim(),
      description: isNonEmptyString(description, 1200) ? description.trim() : summary.trim(),
      goalAmount: Math.round(goal * 100) / 100,
      raisedAmount: 0,
      donorCount: 0,
      status: 'Active',
      imageUrl:
        typeof imageUrl === 'string' && imageUrl.startsWith('/src/assets/images/')
          ? imageUrl
          : defaultImages[safeCategory],
      endDate: isNonEmptyString(endDate, 20) ? endDate.trim() : '2027-12-31',
      createdAt: new Date().toISOString(),
    };

    store.campaigns.unshift(newCampaign);
    saveStore(store);
    res.status(201).json({ campaign: newCampaign });
  });

  app.put('/api/admin/campaigns/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const campaign = store.campaigns.find((c) => c.id === req.params.id);
    if (!campaign) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    const { title, category, location, summary, description, goalAmount, status, endDate } = req.body ?? {};
    if (isNonEmptyString(title, 140)) campaign.title = title.trim();
    if (isNonEmptyString(location, 120)) campaign.location = location.trim();
    if (isNonEmptyString(summary, 300)) campaign.summary = summary.trim();
    if (isNonEmptyString(description, 1200)) campaign.description = description.trim();
    if (isNonEmptyString(endDate, 20)) campaign.endDate = endDate.trim();
    if (typeof goalAmount === 'number' && goalAmount >= 100) {
      campaign.goalAmount = Math.round(goalAmount * 100) / 100;
    }
    const allowedCategories: CampaignCategory[] = [
      'Clean Water',
      'Education',
      'Healthcare',
      'Environment',
      'Emergency Relief',
    ];
    if (allowedCategories.includes(category)) campaign.category = category;
    const allowedStatuses: CampaignStatus[] = ['Active', 'Completed', 'Paused'];
    if (allowedStatuses.includes(status)) campaign.status = status;

    saveStore(store);
    res.json({ campaign });
  });

  app.delete('/api/admin/campaigns/:id', requireAuth, requireAdmin, (req: AuthenticatedRequest, res) => {
    const store = loadStore();
    const idx = store.campaigns.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Campaign not found.' });
      return;
    }
    store.campaigns.splice(idx, 1);
    saveStore(store);
    res.json({ deleted: true });
  });

  // Vite integration in development, static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Verdant Hope NGO Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
