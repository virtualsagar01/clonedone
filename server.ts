import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import type {
  BootstrapPayload,
  StatementTransaction,
  TransactionChannel,
  PfmCategory,
  TransactionStatus,
  LinkedBank,
  FavoriteQr,
  SavedPayment,
} from './src/types/esewa.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.join(__dirname, 'data');
const STORE_PATH = path.join(DATA_DIR, 'esewa_store.json');
const PORT = Number(process.env.PORT) || 3000;

function ensureDir(dir: string) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function makeTxnCode(prefix = 'ESW'): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 7; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}${out}`;
}

function hoursAgoIso(hours: number): string {
  return new Date(Date.now() - hours * 3600 * 1000).toISOString();
}

function daysAheadIso(days: number): string {
  return new Date(Date.now() + days * 86400 * 1000).toISOString();
}

function createInitialSeed(): BootstrapPayload {
  return {
    user: {
      esewaId: '9841234567',
      name: 'Sagar Adhikari',
      email: 'sagar.adhikari@esewa-demo.np',
      kycStatus: 'VERIFIED',
      tier: 'Gold Verified',
      mpin: '1234',
      biometricEnabled: true,
      avatarInitials: 'SA',
    },
    balances: {
      available: 48750.5,
      lien: 1200.0,
      secondary: 0.0,
      rewardPoints: 1420,
      fonepoints: 685,
      savingsTotal: 15500.0,
      balanceVisible: true,
    },
    limits: {
      p2pPerTxn: 25000,
      p2pDailyMax: 100000,
      p2pDailyUsed: 4500,
      qrDailyMax: 100000,
      qrDailyUsed: 1850,
      offlinePerTxn: 5000,
    },
    preferences: {
      theme: 'light',
      smsModeEnabled: false,
      offlinePayActivated: true,
      monthlyBudget: 45000,
    },
    linkedBanks: [
      {
        id: 'bnk_nabil',
        bankName: 'Nabil Bank Ltd.',
        shortCode: 'NABIL',
        accountNumberMasked: '0110 •••• •••• 4821',
        accountHolder: 'Sagar Adhikari',
        verified: true,
        isDefault: true,
      },
      {
        id: 'bnk_global',
        bankName: 'Global IME Bank Ltd.',
        shortCode: 'GBIME',
        accountNumberMasked: '0780 •••• •••• 9134',
        accountHolder: 'Sagar Adhikari',
        verified: true,
        isDefault: false,
      },
    ],
    statements: [
      {
        code: '0D9K4M2P',
        title: 'Himalayan Java Coffee',
        subtitle: 'Fonepay Dynamic QR · Durbar Marg',
        counterparty: 'Himalayan Java Coffee Pvt. Ltd.',
        counterpartyId: 'FP-409128',
        amount: 640,
        charge: 0,
        cashback: 32,
        type: 'DEBIT',
        channel: 'QR',
        status: 'COMPLETE',
        pfmCategory: 'Food & Dining',
        remarks: 'Latte & Croissant',
        timestamp: hoursAgoIso(2.4),
        balanceAfter: 48750.5,
      },
      {
        code: '0D9J8Q1X',
        title: 'Fund Load via Nabil Bank',
        subtitle: 'Linked Bank Direct Debit',
        counterparty: 'Nabil Bank Ltd. (4821)',
        counterpartyId: 'NABIL-DD-882',
        amount: 15000,
        charge: 0,
        cashback: 0,
        type: 'CREDIT',
        channel: 'LOAD',
        status: 'COMPLETE',
        pfmCategory: 'Income & Loads',
        remarks: 'Monthly wallet topup',
        timestamp: hoursAgoIso(9),
        balanceAfter: 49358.5,
      },
      {
        code: '0D9G2R7L',
        title: 'NEA Electricity Bill',
        subtitle: 'Ratnapark Counter · SC 012.04.881',
        counterparty: 'Nepal Electricity Authority',
        counterpartyId: 'NEA-225',
        amount: 2145,
        charge: 0,
        cashback: 0,
        type: 'DEBIT',
        channel: 'UTILITY',
        status: 'COMPLETE',
        pfmCategory: 'Utilities & Bills',
        remarks: 'Magh electricity bill',
        timestamp: hoursAgoIso(26),
        balanceAfter: 34358.5,
      },
      {
        code: '0D9F5W3N',
        title: 'Transfer to Aarav Shrestha',
        subtitle: 'eSewa P2P · 9849001122',
        counterparty: 'Aarav Shrestha',
        counterpartyId: '9849001122',
        amount: 4500,
        charge: 0,
        cashback: 0,
        type: 'DEBIT',
        channel: 'P2P',
        status: 'COMPLETE',
        pfmCategory: 'Transfers',
        remarks: 'Trekking gear share',
        purpose: 'Bill Share',
        timestamp: hoursAgoIso(52),
        balanceAfter: 36503.5,
      },
      {
        code: '0D9C1T8V',
        title: 'Bhat-Bhateni Supermarket',
        subtitle: 'eSewa QR · Maharajgunj',
        counterparty: 'Bhat-Bhateni Super Store',
        counterpartyId: 'ESW-BBSM-04',
        amount: 3280,
        charge: 0,
        cashback: 65,
        type: 'DEBIT',
        channel: 'QR',
        status: 'COMPLETE',
        pfmCategory: 'Shopping',
        remarks: 'Weekly groceries',
        timestamp: hoursAgoIso(76),
        balanceAfter: 41003.5,
      },
      {
        code: '0D9A6Z9B',
        title: 'WorldLink Fiber Renewal',
        subtitle: '200 Mbps Quarterly Plan',
        counterparty: 'WorldLink Communications',
        counterpartyId: 'WLINK-sagar99',
        amount: 4200,
        charge: 0,
        cashback: 100,
        type: 'DEBIT',
        channel: 'UTILITY',
        status: 'COMPLETE',
        pfmCategory: 'Utilities & Bills',
        remarks: 'Home internet renewal',
        timestamp: hoursAgoIso(124),
        balanceAfter: 44218.5,
      },
      {
        code: '0D8X4K2C',
        title: 'Buddha Air KTM → PKR',
        subtitle: 'Flight U4-607 · PNR 8K4M2P',
        counterparty: 'Buddha Air Pvt. Ltd.',
        counterpartyId: 'U4-AIR-607',
        amount: 4850,
        charge: 0,
        cashback: 150,
        type: 'DEBIT',
        channel: 'TRAVEL',
        status: 'COMPLETE',
        pfmCategory: 'Transport & Travel',
        remarks: 'Pokhara weekend flight',
        timestamp: hoursAgoIso(190),
        balanceAfter: 48318.5,
      },
      {
        code: '0D8U9H5D',
        title: 'NTC Prepaid Topup',
        subtitle: '9841234567 · Bonus +2% pts',
        counterparty: 'Nepal Telecom',
        counterpartyId: '9841234567',
        amount: 500,
        charge: 0,
        cashback: 10,
        type: 'DEBIT',
        channel: 'UTILITY',
        status: 'COMPLETE',
        pfmCategory: 'Utilities & Bills',
        remarks: 'Mobile recharge',
        timestamp: hoursAgoIso(240),
        balanceAfter: 53018.5,
      },
    ],
    savedPayments: [
      {
        id: 'sav_1',
        label: 'My NTC Mobile',
        serviceType: 'TOPUP',
        identifier: '9841234567',
        meta: 'Nepal Telecom',
        defaultAmount: 500,
      },
      {
        id: 'sav_2',
        label: 'Home NEA Meter',
        serviceType: 'NEA',
        identifier: '012.04.881',
        meta: 'RATNAPARK (225) · Cons: 104921',
        defaultAmount: 2145,
      },
      {
        id: 'sav_3',
        label: 'Aarav Shrestha',
        serviceType: 'P2P',
        identifier: '9849001122',
        meta: 'eSewa Verified',
        defaultAmount: 1000,
      },
      {
        id: 'sav_4',
        label: 'Home WorldLink',
        serviceType: 'ISP',
        identifier: 'sagar_wlink99',
        meta: 'WorldLink 200 Mbps',
        defaultAmount: 1450,
      },
    ],
    favoriteQrs: [
      {
        id: 'fqr_1',
        merchantName: 'Himalayan Java Coffee',
        merchantCode: 'FP-409128',
        network: 'FONEPAY',
        category: 'Food & Dining',
        payload: JSON.stringify({
          network: 'FONEPAY',
          merchantName: 'Himalayan Java Coffee',
          merchantCode: 'FP-409128',
          location: 'Durbar Marg, Kathmandu',
          category: 'Food & Dining',
        }),
        lastPaidAmount: 640,
      },
      {
        id: 'fqr_2',
        merchantName: 'Bhat-Bhateni Supermarket',
        merchantCode: 'ESW-BBSM-04',
        network: 'ESEWA',
        category: 'Shopping',
        payload: JSON.stringify({
          network: 'ESEWA',
          merchantName: 'Bhat-Bhateni Supermarket',
          merchantCode: 'ESW-BBSM-04',
          location: 'Maharajgunj, Kathmandu',
          category: 'Shopping',
        }),
        lastPaidAmount: 3280,
      },
    ],
    securedTransfers: [
      {
        id: 'sec_101',
        recipientName: 'Sita Gurung',
        recipientId: '9803344556',
        amount: 1200,
        purpose: 'Marketplace Purchase',
        remarks: 'Handmade Pashmina scarf - release on delivery',
        status: 'HELD_IN_ESCROW',
        createdAt: hoursAgoIso(14),
        expiresAt: daysAheadIso(5),
      },
    ],
    moneyRequests: [
      {
        id: 'req_1',
        direction: 'INCOMING',
        partyName: 'Prakash Tamang',
        partyId: '9818765432',
        amount: 850,
        remarks: 'Friday Thakali dinner split',
        status: 'PENDING',
        createdAt: hoursAgoIso(5),
      },
      {
        id: 'req_2',
        direction: 'OUTGOING',
        partyName: 'Nisha Karki',
        partyId: '9851122334',
        amount: 1500,
        remarks: 'Concert ticket share',
        status: 'PENDING',
        createdAt: hoursAgoIso(20),
      },
    ],
    notifications: [
      {
        id: 'not_1',
        title: 'Cashback Credited: NPR 32.00',
        body: 'You earned 5% Fonepay cashback on your payment to Himalayan Java Coffee.',
        category: 'PROMO',
        read: false,
        createdAt: hoursAgoIso(2.4),
      },
      {
        id: 'not_2',
        title: 'Secured Transfer Held in Lien',
        body: 'NPR 1,200.00 for Sita Gurung is protected in escrow until you confirm delivery.',
        category: 'SECURITY',
        read: false,
        createdAt: hoursAgoIso(14),
      },
      {
        id: 'not_3',
        title: 'Prakash Tamang requested NPR 850',
        body: 'Tap Send Money → Requests to review and settle your dinner split.',
        category: 'TRANSACTION',
        read: true,
        createdAt: hoursAgoIso(5),
      },
    ],
    savingsGoals: [
      {
        id: 'sav_goal_1',
        name: 'Mustang Ride Fund (SAYP)',
        planType: 'SAYP_RECURRING',
        interestRate: 7.5,
        currentAmount: 15500,
        targetAmount: 35000,
        monthlyInstallment: 2500,
        nextDebitDate: daysAheadIso(12).slice(0, 10),
      },
    ],
    loans: [
      {
        id: 'loan_1',
        productName: 'eSewa Quick Credit',
        partnerBank: 'Nabil FinHub',
        principal: 10000,
        outstanding: 6850,
        interestRate: 13.5,
        tenureMonths: 6,
        monthlyEmi: 1730,
        nextDueDate: daysAheadIso(9).slice(0, 10),
        status: 'ACTIVE',
      },
    ],
    friends: [
      { id: 'fr_1', name: 'Aarav Shrestha', esewaId: '9849001122', initials: 'AS' },
      { id: 'fr_2', name: 'Prakash Tamang', esewaId: '9818765432', initials: 'PT' },
      { id: 'fr_3', name: 'Nisha Karki', esewaId: '9851122334', initials: 'NK' },
      { id: 'fr_4', name: 'Sita Gurung', esewaId: '9803344556', initials: 'SG' },
      { id: 'fr_5', name: 'Bikash Thapa', esewaId: '9860445566', initials: 'BT' },
    ],
    splitBills: [
      {
        id: 'spl_1',
        title: 'Thamel Friday Dinner',
        totalAmount: 2550,
        paidBy: 'Prakash Tamang',
        perPerson: 850,
        participants: [
          { name: 'Prakash Tamang', esewaId: '9818765432', settled: true },
          { name: 'Sagar Adhikari', esewaId: '9841234567', settled: false },
          { name: 'Aarav Shrestha', esewaId: '9849001122', settled: true },
        ],
        createdAt: hoursAgoIso(5),
      },
    ],
    supportTickets: [
      {
        id: 'TKT-9042',
        subject: 'Cashback reflection on airline booking',
        category: 'Cashback & Rewards',
        txnCode: '0D8X4K2C',
        description: 'Confirming when promo cashback points apply for U4-607.',
        status: 'RESOLVED',
        createdAt: hoursAgoIso(160),
        resolutionNote: 'NPR 150.00 cashback and 48 reward points were credited automatically.',
      },
    ],
    pfmEntries: [
      {
        id: 'pfm_1',
        title: 'Freelance UI Consultation (Cash)',
        amount: 8500,
        type: 'INCOME',
        category: 'Income & Loads',
        timestamp: hoursAgoIso(48),
      },
      {
        id: 'pfm_2',
        title: 'Local Microbus & Taxi',
        amount: 420,
        type: 'EXPENSE',
        category: 'Transport & Travel',
        timestamp: hoursAgoIso(18),
      },
    ],
  };
}

function loadStore(): BootstrapPayload {
  ensureDir(DATA_DIR);
  if (!fs.existsSync(STORE_PATH)) {
    const seed = createInitialSeed();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    return JSON.parse(raw) as BootstrapPayload;
  } catch {
    const seed = createInitialSeed();
    fs.writeFileSync(STORE_PATH, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

function saveStore(store: BootstrapPayload): void {
  ensureDir(DATA_DIR);
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
}

const KNOWN_RECIPIENTS: Record<string, { name: string; kycStatus: 'VERIFIED' | 'PENDING' }> = {
  '9849001122': { name: 'Aarav Shrestha', kycStatus: 'VERIFIED' },
  '9818765432': { name: 'Prakash Tamang', kycStatus: 'VERIFIED' },
  '9851122334': { name: 'Nisha Karki', kycStatus: 'VERIFIED' },
  '9803344556': { name: 'Sita Gurung', kycStatus: 'VERIFIED' },
  '9860445566': { name: 'Bikash Thapa', kycStatus: 'VERIFIED' },
  '9841000001': { name: 'Himalayan Traders Pvt. Ltd.', kycStatus: 'VERIFIED' },
  '9801122334': { name: 'Rojina Maharjan', kycStatus: 'VERIFIED' },
};

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function recordTransaction(
  store: BootstrapPayload,
  params: {
    title: string;
    subtitle: string;
    counterparty: string;
    counterpartyId: string;
    amount: number;
    charge?: number;
    cashback?: number;
    type: 'CREDIT' | 'DEBIT';
    channel: TransactionChannel;
    status?: TransactionStatus;
    pfmCategory: PfmCategory;
    remarks: string;
    purpose?: string;
    referenceId?: string;
    isOfflineSms?: boolean;
  }
): StatementTransaction {
  const charge = round2(params.charge ?? 0);
  const cashback = round2(params.cashback ?? 0);
  const amount = round2(params.amount);

  if (params.type === 'DEBIT') {
    const totalDeduct = round2(amount + charge);
    if (store.balances.available < totalDeduct) {
      throw new Error('Insufficient wallet balance.');
    }
    store.balances.available = round2(store.balances.available - totalDeduct + cashback);
    store.balances.rewardPoints += Math.max(2, Math.floor(amount / 150));
    if (params.channel === 'QR') {
      store.balances.fonepoints += Math.max(1, Math.floor(amount / 100));
      store.limits.qrDailyUsed = round2(store.limits.qrDailyUsed + amount);
    }
    if (params.channel === 'P2P') {
      store.limits.p2pDailyUsed = round2(store.limits.p2pDailyUsed + amount);
    }
  } else {
    store.balances.available = round2(store.balances.available + amount - charge);
  }

  const txn: StatementTransaction = {
    code: makeTxnCode(params.channel === 'OFFLINE' ? 'OFL' : '0D9'),
    title: params.title,
    subtitle: params.subtitle,
    counterparty: params.counterparty,
    counterpartyId: params.counterpartyId,
    amount,
    charge,
    cashback,
    type: params.type,
    channel: params.channel,
    status: params.status ?? 'COMPLETE',
    pfmCategory: params.pfmCategory,
    remarks: params.remarks,
    purpose: params.purpose,
    referenceId: params.referenceId,
    timestamp: new Date().toISOString(),
    balanceAfter: store.balances.available,
    isOfflineSms: params.isOfflineSms,
  };

  store.statements.unshift(txn);
  store.notifications.unshift({
    id: `not_${Date.now()}`,
    title: `${params.type === 'CREDIT' ? 'Credited' : 'Paid'} NPR ${amount.toLocaleString('en-NP', { minimumFractionDigits: 2 })}`,
    body: `${params.title} · Ref ${txn.code}${cashback > 0 ? ` · Cashback NPR ${cashback}` : ''}`,
    category: 'TRANSACTION',
    read: false,
    createdAt: txn.timestamp,
  });
  return txn;
}

function verifyMpinOrBiometric(store: BootstrapPayload, mpin?: string, biometric?: boolean): boolean {
  if (biometric && store.user.biometricEnabled) return true;
  return mpin === store.user.mpin;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// Bootstrap wallet state
app.get('/api/bootstrap', (_req, res) => {
  const store = loadStore();
  res.json(store);
});

// Toggle balance visibility
app.post('/api/wallet/toggle-visibility', (_req, res) => {
  const store = loadStore();
  store.balances.balanceVisible = !store.balances.balanceVisible;
  saveStore(store);
  res.json({ balances: store.balances });
});

// Refresh wallet
app.post('/api/wallet/refresh', (_req, res) => {
  const store = loadStore();
  res.json({ balances: store.balances, limits: store.limits });
});

// Update preferences (theme, SMS mode, offline pay, monthly budget)
app.post('/api/preferences', (req, res) => {
  const store = loadStore();
  const { theme, smsModeEnabled, offlinePayActivated, monthlyBudget } = req.body ?? {};
  if (theme === 'light' || theme === 'dark') store.preferences.theme = theme;
  if (typeof smsModeEnabled === 'boolean') store.preferences.smsModeEnabled = smsModeEnabled;
  if (typeof offlinePayActivated === 'boolean') store.preferences.offlinePayActivated = offlinePayActivated;
  if (typeof monthlyBudget === 'number' && monthlyBudget >= 1000) {
    store.preferences.monthlyBudget = round2(monthlyBudget);
  }
  saveStore(store);
  res.json({ preferences: store.preferences });
});

// Mark all notifications read
app.post('/api/notifications/read-all', (_req, res) => {
  const store = loadStore();
  store.notifications = store.notifications.map((n) => ({ ...n, read: true }));
  saveStore(store);
  res.json({ notifications: store.notifications });
});

// Verify MPIN
app.post('/api/auth/verify-mpin', (req, res) => {
  const store = loadStore();
  const { mpin, biometric } = req.body ?? {};
  if (!verifyMpinOrBiometric(store, mpin, biometric)) {
    return res.status(401).json({ error: 'Invalid MPIN. Try 1234 or biometric unlock.' });
  }
  return res.json({ ok: true });
});

// Validate P2P Recipient
app.post('/api/transfer/validate', (req, res) => {
  const store = loadStore();
  const rawId = String(req.body?.recipientId ?? '').trim();
  if (!rawId || rawId.length < 7) {
    return res.status(400).json({ error: 'Enter a valid 10-digit eSewa ID or mobile number.' });
  }
  if (rawId === store.user.esewaId) {
    return res.status(400).json({ error: 'Cannot transfer to your own eSewa ID.' });
  }
  const known = KNOWN_RECIPIENTS[rawId];
  if (known) {
    return res.json({
      recipientId: rawId,
      name: known.name,
      kycStatus: known.kycStatus,
      verified: true,
    });
  }
  if (/^9[78]\d{8}$/.test(rawId)) {
    const suffix = rawId.slice(-4);
    return res.json({
      recipientId: rawId,
      name: `eSewa User ••${suffix}`,
      kycStatus: 'VERIFIED',
      verified: true,
    });
  }
  return res.status(404).json({ error: 'Recipient eSewa ID not found. Use a 10-digit mobile number starting with 98 or 97.' });
});

// Execute P2P or Secured Escrow or SMS Transfer
app.post('/api/transfer/send', (req, res) => {
  const store = loadStore();
  const {
    recipientId,
    recipientName,
    amount,
    purpose,
    remarks,
    secured,
    smsMode,
    savePayment,
    mpin,
    biometric,
    simulatedOutcome,
  } = req.body ?? {};

  if (!verifyMpinOrBiometric(store, mpin, biometric)) {
    return res.status(401).json({ error: 'Incorrect MPIN. Use 1234 for demo verification.' });
  }

  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount < 10) {
    return res.status(400).json({ error: 'Minimum transfer amount is NPR 10.' });
  }
  if (numAmount > store.limits.p2pPerTxn) {
    return res.status(400).json({ error: `Exceeds per-transaction limit of NPR ${store.limits.p2pPerTxn.toLocaleString()}.` });
  }

  try {
    if (secured) {
      if (store.balances.available < numAmount) {
        return res.status(400).json({ error: 'Insufficient balance for secured transfer.' });
      }
      store.balances.available = round2(store.balances.available - numAmount);
      store.balances.lien = round2(store.balances.lien + numAmount);

      const escrowId = `sec_${Date.now()}`;
      store.securedTransfers.unshift({
        id: escrowId,
        recipientName: String(recipientName || recipientId),
        recipientId: String(recipientId),
        amount: numAmount,
        purpose: String(purpose || 'Marketplace Purchase'),
        remarks: String(remarks || 'Held in Secured Escrow'),
        status: 'HELD_IN_ESCROW',
        createdAt: new Date().toISOString(),
        expiresAt: daysAheadIso(7),
      });

      const txn: StatementTransaction = {
        code: makeTxnCode('SEC'),
        title: `Secured Escrow to ${recipientName || recipientId}`,
        subtitle: `Held in Lien · ${recipientId}`,
        counterparty: String(recipientName || recipientId),
        counterpartyId: String(recipientId),
        amount: numAmount,
        charge: 0,
        cashback: 0,
        type: 'DEBIT',
        channel: 'P2P',
        status: 'PENDING',
        pfmCategory: 'Transfers',
        remarks: String(remarks || 'Escrow protection active'),
        purpose: String(purpose || 'Marketplace Purchase'),
        referenceId: escrowId,
        timestamp: new Date().toISOString(),
        balanceAfter: store.balances.available,
      };
      store.statements.unshift(txn);
      saveStore(store);
      return res.json({ transaction: txn, store });
    }

    const status: TransactionStatus =
      simulatedOutcome === 'PENDING' || simulatedOutcome === 'AMBIGUOUS' ? simulatedOutcome : 'COMPLETE';

    const txn = recordTransaction(store, {
      title: `Transfer to ${recipientName || recipientId}`,
      subtitle: smsMode ? `Offline SMS BALTXN · ${recipientId}` : `eSewa P2P · ${recipientId}`,
      counterparty: String(recipientName || recipientId),
      counterpartyId: String(recipientId),
      amount: numAmount,
      type: 'DEBIT',
      channel: 'P2P',
      status,
      pfmCategory: 'Transfers',
      remarks: String(remarks || 'Fund Transfer'),
      purpose: String(purpose || 'Personal Transfer'),
      isOfflineSms: Boolean(smsMode),
    });

    if (savePayment) {
      const exists = store.savedPayments.some(
        (s) => s.serviceType === 'P2P' && s.identifier === String(recipientId)
      );
      if (!exists) {
        const entry: SavedPayment = {
          id: `sav_${Date.now()}`,
          label: String(recipientName || recipientId),
          serviceType: 'P2P',
          identifier: String(recipientId),
          meta: 'eSewa Verified',
          defaultAmount: numAmount,
        };
        store.savedPayments.unshift(entry);
      }
    }

    saveStore(store);
    return res.json({ transaction: txn, store });
  } catch (err) {
    return res.status(400).json({ error: (err as Error).message });
  }
});

// Release or refund a secured escrow transfer
app.post('/api/transfer/secured/:id/action', (req, res) => {
  const store = loadStore();
  const { id } = req.params;
  const { action, mpin, biometric } = req.body ?? {};
  if (!verifyMpinOrBiometric(store, mpin, biometric)) {
    return res.status(401).json({ error: 'Invalid MPIN.' });
  }
  const sec = store.securedTransfers.find((s) => s.id === id);
  if (!sec || sec.status !== 'HELD_IN_ESCROW') {
    return res.status(404).json({ error: 'Active escrow transfer not found.' });
  }

  store.balances.lien = round2(Math.max(0, store.balances.lien - sec.amount));
  const originalTxn = store.statements.find((t) => t.referenceId === sec.id);

  if (action === 'RELEASE') {
    sec.status = 'RELEASED';
    if (originalTxn) originalTxn.status = 'COMPLETE';
    store.notifications.unshift({
      id: `not_${Date.now()}`,
      title: `Escrow Released: NPR ${sec.amount.toLocaleString()}`,
      body: `Funds released to ${sec.recipientName} (${sec.recipientId}).`,
      category: 'SECURITY',
      read: false,
      createdAt: new Date().toISOString(),
    });
  } else {
    sec.status = 'REFUNDED';
    if (originalTxn) originalTxn.status = 'FAILED';
    recordTransaction(store, {
      title: `Escrow Refund: ${sec.recipientName}`,
      subtitle: `Cancelled Secured Transfer · ${sec.recipientId}`,
      counterparty: sec.recipientName,
      counterpartyId: sec.recipientId,
      amount: sec.amount,
      type: 'CREDIT',
      channel: 'P2P',
      pfmCategory: 'Transfers',
      remarks: 'Escrow disputed & refunded to available balance',
    });
  }

  saveStore(store);
  return res.json({ store });
});

// Bank Transfer
app.post('/api/transfer/bank', (req, res) => {
  const store = loadStore();
  const { bankName, accountNumber, accountName, amount, remarks, mpin, biometric } = req.body ?? {};
  if (!verifyMpinOrBiometric(store, mpin, biometric)) {
    return res.status(401).json({ error: 'Invalid MPIN.' });
  }
  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount < 100) {
    return res.status(400).json({ error: 'Minimum bank transfer is NPR 100.' });
  }
  const charge = numAmount <= 5000 ? 10 : 15;
  try {
    const txn = recordTransaction(store, {
      title: `Bank Transfer · ${bankName}`,
      subtitle: `A/C ${accountNumber} · ${accountName}`,
      counterparty: `${accountName} (${bankName})`,
      counterpartyId: String(accountNumber),
      amount: numAmount,
      charge,
      type: 'DEBIT',
      channel: 'BANK',
      pfmCategory: 'Transfers',
      remarks: String(remarks || 'Interbank IPS Transfer'),
    });
    saveStore(store);
    return res.json({ transaction: txn, store });
  } catch (err) {
    return res.status(400).json({ error: (err as Error).message });
  }
});

// Money Requests (create / pay / decline)
app.post('/api/transfer/request', (req, res) => {
  const store = loadStore();
  const { action, requestId, partyId, partyName, amount, remarks, mpin, biometric } = req.body ?? {};

  if (action === 'CREATE') {
    const numAmount = Number(amount);
    if (!partyId || !Number.isFinite(numAmount) || numAmount < 10) {
      return res.status(400).json({ error: 'Enter valid recipient and amount >= NPR 10.' });
    }
    const resolvedName = partyName || KNOWN_RECIPIENTS[partyId]?.name || `eSewa User ••${String(partyId).slice(-4)}`;
    store.moneyRequests.unshift({
      id: `req_${Date.now()}`,
      direction: 'OUTGOING',
      partyName: resolvedName,
      partyId: String(partyId),
      amount: round2(numAmount),
      remarks: String(remarks || 'Payment request'),
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    });
    saveStore(store);
    return res.json({ store });
  }

  const reqItem = store.moneyRequests.find((r) => r.id === requestId);
  if (!reqItem || reqItem.status !== 'PENDING') {
    return res.status(404).json({ error: 'Pending money request not found.' });
  }

  if (action === 'DECLINE') {
    reqItem.status = 'DECLINED';
    saveStore(store);
    return res.json({ store });
  }

  if (action === 'PAY') {
    if (!verifyMpinOrBiometric(store, mpin, biometric)) {
      return res.status(401).json({ error: 'Invalid MPIN.' });
    }
    try {
      reqItem.status = 'PAID';
      const txn = recordTransaction(store, {
        title: `Paid Request · ${reqItem.partyName}`,
        subtitle: `Money Request · ${reqItem.partyId}`,
        counterparty: reqItem.partyName,
        counterpartyId: reqItem.partyId,
        amount: reqItem.amount,
        type: 'DEBIT',
        channel: 'P2P',
        pfmCategory: 'Transfers',
        remarks: reqItem.remarks,
      });
      saveStore(store);
      return res.json({ transaction: txn, store });
    } catch (err) {
      return res.status(400).json({ error: (err as Error).message });
    }
  }

  return res.status(400).json({ error: 'Unsupported request action.' });
});

// QR Validate
app.post('/api/qr/validate', (req, res) => {
  const rawPayload = String(req.body?.payload ?? '').trim();
  if (!rawPayload) {
    return res.status(400).json({ error: 'Empty QR payload.' });
  }

  try {
    if (rawPayload.startsWith('{')) {
      const parsed = JSON.parse(rawPayload) as Record<string, unknown>;
      const network = String(parsed.network || parsed.type || 'ESEWA').toUpperCase();
      const isCrossBorder = network === 'NPCI_UPI';
      const amountInr = parsed.amountInr ? Number(parsed.amountInr) : null;
      const fxRate = isCrossBorder ? 1.6 : 1;
      const fixedAmount = parsed.amount
        ? Number(parsed.amount)
        : amountInr
          ? round2(amountInr * fxRate)
          : null;

      return res.json({
        merchantName: String(parsed.merchantName || parsed.name || 'eSewa Merchant'),
        merchantCode: String(parsed.merchantCode || parsed.id || 'ESW-MERCH-01'),
        network: isCrossBorder ? 'NPCI_UPI' : network.includes('FONEPAY') ? 'FONEPAY' : 'ESEWA',
        location: String(parsed.location || 'Kathmandu, Nepal'),
        category: (parsed.category as PfmCategory) || 'Shopping',
        fixedAmount,
        isCrossBorder,
        currency: isCrossBorder ? 'INR' : 'NPR',
        fxRate,
        amountInr,
        rawPayload,
      });
    }
  } catch {
    // Fallback to string parsing below
  }

  // Handle EMV / URI / raw merchant codes
  const upper = rawPayload.toUpperCase();
  const isFonepay = upper.includes('FONEPAY') || upper.startsWith('000201');
  return res.json({
    merchantName: isFonepay ? 'Fonepay Verified Merchant' : 'eSewa QR Terminal',
    merchantCode: rawPayload.slice(0, 14),
    network: isFonepay ? 'FONEPAY' : 'ESEWA',
    location: 'Kathmandu Valley',
    category: 'Shopping' as PfmCategory,
    fixedAmount: null,
    isCrossBorder: false,
    currency: 'NPR',
    fxRate: 1,
    amountInr: null,
    rawPayload,
  });
});

// QR Promo Validation
app.post('/api/qr/promo', (req, res) => {
  const code = String(req.body?.code ?? '').trim().toUpperCase();
  const amount = Number(req.body?.amount ?? 0);
  if (!code) return res.status(400).json({ error: 'Enter a promo code.' });

  if (code === 'ESEWA50') {
    if (amount < 200) {
      return res.status(400).json({ error: 'ESEWA50 requires minimum spend of NPR 200.' });
    }
    return res.json({ code, discount: 50, cashback: 0, description: 'Instant NPR 50.00 discount applied' });
  }
  if (code === 'CASHBACK10') {
    const cb = Math.min(150, round2(amount * 0.1));
    return res.json({ code, discount: 0, cashback: cb, description: `10% cashback (NPR ${cb}) on completion` });
  }
  if (code === 'FONEPAY5') {
    const cb = Math.min(100, round2(amount * 0.05));
    return res.json({ code, discount: 0, cashback: cb, description: `5% Fonepay cashback (NPR ${cb})` });
  }
  return res.status(404).json({ error: 'Invalid promo code. Try ESEWA50, CASHBACK10, or FONEPAY5.' });
});

// QR Pay
app.post('/api/qr/pay', (req, res) => {
  const store = loadStore();
  const {
    merchantName,
    merchantCode,
    network,
    amount,
    discount,
    cashback,
    remarks,
    pfmCategory,
    saveFavorite,
    rawPayload,
    mpin,
    biometric,
  } = req.body ?? {};

  if (!verifyMpinOrBiometric(store, mpin, biometric)) {
    return res.status(401).json({ error: 'Invalid MPIN.' });
  }

  const gross = Number(amount);
  const disc = Number(discount ?? 0);
  const cb = Number(cashback ?? 0);
  if (!Number.isFinite(gross) || gross < 10) {
    return res.status(400).json({ error: 'Minimum QR payment is NPR 10.' });
  }
  const netPayable = round2(Math.max(1, gross - disc));

  try {
    const txn = recordTransaction(store, {
      title: String(merchantName),
      subtitle: `${network || 'ESEWA'} QR · ${merchantCode}`,
      counterparty: String(merchantName),
      counterpartyId: String(merchantCode),
      amount: netPayable,
      cashback: cb,
      type: 'DEBIT',
      channel: 'QR',
      pfmCategory: (pfmCategory as PfmCategory) || 'Shopping',
      remarks: String(remarks || `QR Payment to ${merchantName}`),
    });

    if (saveFavorite) {
      const exists = store.favoriteQrs.some((f) => f.merchantCode === String(merchantCode));
      if (!exists) {
        const fav: FavoriteQr = {
          id: `fqr_${Date.now()}`,
          merchantName: String(merchantName),
          merchantCode: String(merchantCode),
          network: network === 'FONEPAY' || network === 'NPCI_UPI' ? network : 'ESEWA',
          category: String(pfmCategory || 'Shopping'),
          payload: String(rawPayload || JSON.stringify({ network, merchantName, merchantCode })),
          lastPaidAmount: netPayable,
        };
        store.favoriteQrs.unshift(fav);
      }
    }

    saveStore(store);
    return res.json({ transaction: txn, store });
  } catch (err) {
    return res.status(400).json({ error: (err as Error).message });
  }
});

// Delete favorite QR
app.delete('/api/qr/favorites/:id', (req, res) => {
  const store = loadStore();
  store.favoriteQrs = store.favoriteQrs.filter((q) => q.id !== req.params.id);
  saveStore(store);
  res.json({ favoriteQrs: store.favoriteQrs });
});

// Offline Pay (NFC tap or CP-QR TOTP simulation)
app.post('/api/offline-pay/simulate-tap', (req, res) => {
  const store = loadStore();
  const { mode, merchantName, amount } = req.body ?? {};
  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount < 10 || numAmount > store.limits.offlinePerTxn) {
    return res.status(400).json({
      error: `Offline pay supports NPR 10 to NPR ${store.limits.offlinePerTxn.toLocaleString()}.`,
    });
  }
  try {
    const txn = recordTransaction(store, {
      title: String(merchantName || 'Sajha Mart Offline POS'),
      subtitle: mode === 'NFC' ? 'Offline NFC HCE Tap' : 'Offline CP-QR TOTP',
      counterparty: String(merchantName || 'Sajha Mart Offline POS'),
      counterpartyId: mode === 'NFC' ? 'NFC-HCE-991' : 'CPQR-TOTP-774',
      amount: numAmount,
      type: 'DEBIT',
      channel: 'OFFLINE',
      pfmCategory: 'Shopping',
      remarks: `Offline ${mode === 'NFC' ? 'NFC tap' : 'TOTP QR'} payment synced`,
    });
    saveStore(store);
    return res.json({ transaction: txn, store });
  } catch (err) {
    return res.status(400).json({ error: (err as Error).message });
  }
});

// Load Money (Linked Bank, eBanking, Counter Deposit, Card Load)
app.post('/api/load-money/execute', (req, res) => {
  const store = loadStore();
  const {
    method,
    bankName,
    accountMasked,
    amount,
    cardType,
    cardLast4,
    remarks,
    mpin,
    biometric,
  } = req.body ?? {};

  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount < 100 || numAmount > 200000) {
    return res.status(400).json({ error: 'Load amount must be between NPR 100 and NPR 200,000.' });
  }

  if (method === 'LINKED_BANK' || method === 'CARD_LOAD') {
    if (!verifyMpinOrBiometric(store, mpin, biometric)) {
      return res.status(401).json({ error: 'Invalid MPIN.' });
    }
  }

  let charge = 0;
  let subtitle = '';
  let title = '';
  let counterparty = String(bankName || 'Partner Bank');
  let counterpartyId = String(accountMasked || 'BANK-LOAD');

  if (method === 'LINKED_BANK') {
    title = `Fund Load via ${bankName}`;
    subtitle = `Linked Bank Direct Debit · ${accountMasked}`;
  } else if (method === 'EBANKING') {
    title = `eBanking Load · ${bankName}`;
    subtitle = `Mobile & Internet Banking Gateway`;
  } else if (method === 'COUNTER_DEPOSIT') {
    const voucher = `VCH-${Math.floor(100000 + Math.random() * 900000)}`;
    title = `Counter Deposit · ${bankName}`;
    subtitle = `Cash Point Voucher ${voucher}`;
    counterpartyId = voucher;
  } else if (method === 'CARD_LOAD') {
    const rate = cardType === 'INTERNATIONAL' ? 0.025 : 0.012;
    charge = round2(numAmount * rate);
    title = `Card Load (${cardType === 'INTERNATIONAL' ? 'Intl Cybersource' : 'Domestic Card'})`;
    subtitle = `Card •••• ${cardLast4 || '4242'} · Fee NPR ${charge.toFixed(2)}`;
    counterparty = cardType === 'INTERNATIONAL' ? 'Cybersource Intl Gateway' : 'SCT/Visa Card Gateway';
    counterpartyId = `CARD-${cardLast4 || '4242'}`;
  } else {
    return res.status(400).json({ error: 'Unsupported load method.' });
  }

  try {
    const txn = recordTransaction(store, {
      title,
      subtitle,
      counterparty,
      counterpartyId,
      amount: numAmount,
      charge,
      type: 'CREDIT',
      channel: 'LOAD',
      pfmCategory: 'Income & Loads',
      remarks: String(remarks || 'Wallet load'),
    });
    saveStore(store);
    return res.json({ transaction: txn, store });
  } catch (err) {
    return res.status(400).json({ error: (err as Error).message });
  }
});

// Link / Unlink Bank
app.post('/api/banks/link', (req, res) => {
  const store = loadStore();
  const { bankName, shortCode, accountNumber, otp } = req.body ?? {};
  if (otp !== '123456') {
    return res.status(401).json({ error: 'Invalid bank OTP. Use 123456 for verification.' });
  }
  const cleanAcc = String(accountNumber || '').replace(/\s+/g, '');
  if (cleanAcc.length < 8) {
    return res.status(400).json({ error: 'Enter a valid bank account number (min 8 digits).' });
  }
  const newBank: LinkedBank = {
    id: `bnk_${Date.now()}`,
    bankName: String(bankName),
    shortCode: String(shortCode || 'BANK'),
    accountNumberMasked: `${cleanAcc.slice(0, 4)} •••• •••• ${cleanAcc.slice(-4)}`,
    accountHolder: store.user.name,
    verified: true,
    isDefault: store.linkedBanks.length === 0,
  };
  store.linkedBanks.push(newBank);
  saveStore(store);
  return res.json({ linkedBanks: store.linkedBanks });
});

app.delete('/api/banks/:id', (req, res) => {
  const store = loadStore();
  store.linkedBanks = store.linkedBanks.filter((b) => b.id !== req.params.id);
  saveStore(store);
  res.json({ linkedBanks: store.linkedBanks });
});

// Update PFM category on statement
app.patch('/api/statements/:code/category', (req, res) => {
  const store = loadStore();
  const txn = store.statements.find((s) => s.code === req.params.code);
  if (!txn) return res.status(404).json({ error: 'Transaction not found.' });
  txn.pfmCategory = req.body.category as PfmCategory;
  saveStore(store);
  return res.json({ transaction: txn });
});

// Utility Bill Inquiry (NEA, Khanepani, ISP)
app.post('/api/services/bill-inquiry', (req, res) => {
  const { serviceType, counterName, identifier, customerId } = req.body ?? {};
  if (!identifier || String(identifier).trim().length < 3) {
    return res.status(400).json({ error: 'Enter a valid SC / Customer ID.' });
  }
  const seed = String(identifier)
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);

  if (serviceType === 'NEA') {
    const units = 95 + (seed % 180);
    const billAmount = round2(units * 10.5 + 150);
    return res.json({
      consumerName: 'Sagar Adhikari (Meter Registered)',
      counterName: counterName || 'RATNAPARK',
      scNumber: identifier,
      customerId: customerId || '104921',
      dueMonth: 'Falgun 2082',
      unitsConsumed: units,
      rebateOrFine: -Math.round(billAmount * 0.02),
      totalDue: round2(billAmount * 0.98),
    });
  }

  if (serviceType === 'KHANEPANI') {
    const due = 320 + (seed % 640);
    return res.json({
      consumerName: 'Adhikari Household',
      counterName: counterName || 'Kathmandu Upatyaka Khanepani',
      customerCode: identifier,
      dueMonth: 'Falgun 2082',
      rebateOrFine: 0,
      totalDue: due,
    });
  }

  return res.json({
    consumerName: `${identifier} (Active Subscriber)`,
    planName: '200 Mbps Fiber + IPTV Bundle',
    dueMonth: '30 Days Renewal',
    totalDue: 1450,
  });
});

// Execute Super-App Service Payment
app.post('/api/services/pay', (req, res) => {
  const store = loadStore();
  const {
    serviceType,
    title,
    subtitle,
    counterparty,
    counterpartyId,
    amount,
    remarks,
    pfmCategory,
    savePayment,
    mpin,
    biometric,
  } = req.body ?? {};

  if (!verifyMpinOrBiometric(store, mpin, biometric)) {
    return res.status(401).json({ error: 'Invalid MPIN.' });
  }

  const numAmount = Number(amount);
  if (!Number.isFinite(numAmount) || numAmount < 10) {
    return res.status(400).json({ error: 'Minimum payment is NPR 10.' });
  }

  const channel: TransactionChannel =
    serviceType === 'AIRLINES' || serviceType === 'BUS' ? 'TRAVEL' : 'UTILITY';
  const cashback = serviceType === 'TOPUP' ? round2(numAmount * 0.02) : serviceType === 'AIRLINES' ? 150 : 0;

  try {
    const txn = recordTransaction(store, {
      title: String(title),
      subtitle: String(subtitle),
      counterparty: String(counterparty),
      counterpartyId: String(counterpartyId),
      amount: numAmount,
      cashback,
      type: 'DEBIT',
      channel,
      pfmCategory: (pfmCategory as PfmCategory) || (channel === 'TRAVEL' ? 'Transport & Travel' : 'Utilities & Bills'),
      remarks: String(remarks || title),
    });

    if (savePayment && (serviceType === 'TOPUP' || serviceType === 'NEA' || serviceType === 'KHANEPANI' || serviceType === 'ISP')) {
      const exists = store.savedPayments.some(
        (s) => s.serviceType === serviceType && s.identifier === String(counterpartyId)
      );
      if (!exists) {
        store.savedPayments.unshift({
          id: `sav_${Date.now()}`,
          label: String(title),
          serviceType,
          identifier: String(counterpartyId),
          meta: String(subtitle),
          defaultAmount: numAmount,
        });
      }
    }

    saveStore(store);
    return res.json({ transaction: txn, store });
  } catch (err) {
    return res.status(400).json({ error: (err as Error).message });
  }
});

// PFM Manual Cash Entry
app.post('/api/pfm/entries', (req, res) => {
  const store = loadStore();
  const { title, amount, type, category } = req.body ?? {};
  const numAmount = Number(amount);
  if (!title || !Number.isFinite(numAmount) || numAmount <= 0) {
    return res.status(400).json({ error: 'Provide a valid title and positive amount.' });
  }
  store.pfmEntries.unshift({
    id: `pfm_${Date.now()}`,
    title: String(title),
    amount: round2(numAmount),
    type: type === 'INCOME' ? 'INCOME' : 'EXPENSE',
    category: (category as PfmCategory) || 'Other',
    timestamp: new Date().toISOString(),
  });
  saveStore(store);
  return res.json({ pfmEntries: store.pfmEntries });
});

// Savings (SAYP / Goal Vault)
app.post('/api/savings/action', (req, res) => {
  const store = loadStore();
  const { action, goalId, name, targetAmount, depositAmount, mpin, biometric } = req.body ?? {};
  if (!verifyMpinOrBiometric(store, mpin, biometric)) {
    return res.status(401).json({ error: 'Invalid MPIN.' });
  }
  const numDeposit = Number(depositAmount);
  if (!Number.isFinite(numDeposit) || numDeposit < 100) {
    return res.status(400).json({ error: 'Minimum savings deposit is NPR 100.' });
  }

  try {
    let goalName = String(name || 'SAYP Savings Vault');
    if (action === 'CREATE') {
      const target = Math.max(numDeposit, Number(targetAmount) || 25000);
      store.savingsGoals.unshift({
        id: `sav_goal_${Date.now()}`,
        name: goalName,
        planType: 'SAYP_RECURRING',
        interestRate: 7.5,
        currentAmount: numDeposit,
        targetAmount: target,
        monthlyInstallment: Math.round(target / 10),
        nextDebitDate: daysAheadIso(30).slice(0, 10),
      });
    } else {
      const goal = store.savingsGoals.find((g) => g.id === goalId);
      if (!goal) return res.status(404).json({ error: 'Savings goal not found.' });
      goal.currentAmount = round2(goal.currentAmount + numDeposit);
      goalName = goal.name;
    }

    store.balances.savingsTotal = round2(store.balances.savingsTotal + numDeposit);
    const txn = recordTransaction(store, {
      title: `Savings Deposit · ${goalName}`,
      subtitle: 'eSewa SAYP · 7.5% p.a.',
      counterparty: 'eSewa Savings Vault',
      counterpartyId: 'SAYP-VAULT',
      amount: numDeposit,
      type: 'DEBIT',
      channel: 'SAVINGS',
      pfmCategory: 'Savings & Loans',
      remarks: `Deposit to ${goalName}`,
    });
    saveStore(store);
    return res.json({ transaction: txn, store });
  } catch (err) {
    return res.status(400).json({ error: (err as Error).message });
  }
});

// FinHub Loans (Apply or Repay EMI)
app.post('/api/finhub/action', (req, res) => {
  const store = loadStore();
  const { action, loanId, amount, tenureMonths, mpin, biometric } = req.body ?? {};
  if (!verifyMpinOrBiometric(store, mpin, biometric)) {
    return res.status(401).json({ error: 'Invalid MPIN.' });
  }

  if (action === 'APPLY') {
    const principal = Number(amount);
    const tenure = Number(tenureMonths) || 6;
    if (!Number.isFinite(principal) || principal < 1000 || principal > 50000) {
      return res.status(400).json({ error: 'Eligible loan range is NPR 1,000 to NPR 50,000.' });
    }
    const monthlyRate = 0.135 / 12;
    const emi = round2(
      (principal * monthlyRate * Math.pow(1 + monthlyRate, tenure)) /
        (Math.pow(1 + monthlyRate, tenure) - 1)
    );
    store.loans.unshift({
      id: `loan_${Date.now()}`,
      productName: 'eSewa Instant Credit',
      partnerBank: 'Nabil FinHub',
      principal,
      outstanding: principal,
      interestRate: 13.5,
      tenureMonths: tenure,
      monthlyEmi: emi,
      nextDueDate: daysAheadIso(30).slice(0, 10),
      status: 'ACTIVE',
    });
    const txn = recordTransaction(store, {
      title: 'FinHub Loan Disbursed',
      subtitle: `Nabil FinHub · ${tenure}M @ 13.5% p.a.`,
      counterparty: 'Nabil FinHub Credit',
      counterpartyId: 'FINHUB-NABIL',
      amount: principal,
      type: 'CREDIT',
      channel: 'FINHUB',
      pfmCategory: 'Savings & Loans',
      remarks: `Instant micro-loan disbursement (${tenure} months)`,
    });
    saveStore(store);
    return res.json({ transaction: txn, store });
  }

  if (action === 'REPAY') {
    const loan = store.loans.find((l) => l.id === loanId && l.status === 'ACTIVE');
    if (!loan) return res.status(404).json({ error: 'Active loan not found.' });
    const payAmt = round2(Math.min(loan.outstanding, Number(amount) || loan.monthlyEmi));
    try {
      const txn = recordTransaction(store, {
        title: `Loan EMI · ${loan.productName}`,
        subtitle: loan.partnerBank,
        counterparty: loan.partnerBank,
        counterpartyId: loan.id,
        amount: payAmt,
        type: 'DEBIT',
        channel: 'FINHUB',
        pfmCategory: 'Savings & Loans',
        remarks: 'FinHub EMI repayment',
      });
      loan.outstanding = round2(Math.max(0, loan.outstanding - payAmt));
      if (loan.outstanding <= 0) loan.status = 'CLOSED';
      saveStore(store);
      return res.json({ transaction: txn, store });
    } catch (err) {
      return res.status(400).json({ error: (err as Error).message });
    }
  }

  return res.status(400).json({ error: 'Unsupported FinHub action.' });
});

// PayCircle (Split bill, settle, gift)
app.post('/api/paycircle/action', (req, res) => {
  const store = loadStore();
  const { action, title, totalAmount, friendIds, recipientId, recipientName, amount, message, billId, mpin, biometric } =
    req.body ?? {};

  if (action === 'CREATE_SPLIT') {
    const total = Number(totalAmount);
    const selected = store.friends.filter((f) => Array.isArray(friendIds) && friendIds.includes(f.id));
    if (!title || !Number.isFinite(total) || total < 50 || selected.length === 0) {
      return res.status(400).json({ error: 'Provide bill title, amount >= 50, and at least 1 friend.' });
    }
    const perPerson = round2(total / (selected.length + 1));
    store.splitBills.unshift({
      id: `spl_${Date.now()}`,
      title: String(title),
      totalAmount: total,
      paidBy: store.user.name,
      perPerson,
      participants: [
        { name: store.user.name, esewaId: store.user.esewaId, settled: true },
        ...selected.map((f) => ({ name: f.name, esewaId: f.esewaId, settled: false })),
      ],
      createdAt: new Date().toISOString(),
    });
    for (const f of selected) {
      store.moneyRequests.unshift({
        id: `req_${Date.now()}_${f.id}`,
        direction: 'OUTGOING',
        partyName: f.name,
        partyId: f.esewaId,
        amount: perPerson,
        remarks: `PayCircle split: ${title}`,
        status: 'PENDING',
        createdAt: new Date().toISOString(),
      });
    }
    saveStore(store);
    return res.json({ store });
  }

  if (action === 'SETTLE_SPLIT') {
    if (!verifyMpinOrBiometric(store, mpin, biometric)) {
      return res.status(401).json({ error: 'Invalid MPIN.' });
    }
    const bill = store.splitBills.find((b) => b.id === billId);
    if (!bill) return res.status(404).json({ error: 'Split bill not found.' });
    const me = bill.participants.find((p) => p.esewaId === store.user.esewaId);
    if (!me || me.settled) return res.status(400).json({ error: 'Already settled.' });
    try {
      me.settled = true;
      const txn = recordTransaction(store, {
        title: `Split Settled · ${bill.title}`,
        subtitle: `PayCircle · Paid to ${bill.paidBy}`,
        counterparty: bill.paidBy,
        counterpartyId: 'PAYCIRCLE',
        amount: bill.perPerson,
        type: 'DEBIT',
        channel: 'PAYCIRCLE',
        pfmCategory: 'Food & Dining',
        remarks: `Settled split: ${bill.title}`,
      });
      saveStore(store);
      return res.json({ transaction: txn, store });
    } catch (err) {
      return res.status(400).json({ error: (err as Error).message });
    }
  }

  if (action === 'SEND_GIFT') {
    if (!verifyMpinOrBiometric(store, mpin, biometric)) {
      return res.status(401).json({ error: 'Invalid MPIN.' });
    }
    const giftAmt = Number(amount);
    if (!recipientId || !Number.isFinite(giftAmt) || giftAmt < 50) {
      return res.status(400).json({ error: 'Minimum Digital Dakshina / Gift is NPR 50.' });
    }
    try {
      const txn = recordTransaction(store, {
        title: `Digital Dakshina to ${recipientName || recipientId}`,
        subtitle: `eSewa Gift Envelope · ${recipientId}`,
        counterparty: String(recipientName || recipientId),
        counterpartyId: String(recipientId),
        amount: giftAmt,
        type: 'DEBIT',
        channel: 'PAYCIRCLE',
        pfmCategory: 'Transfers',
        remarks: String(message || 'Shubha Ashirwad & Warm Wishes!'),
      });
      saveStore(store);
      return res.json({ transaction: txn, store });
    } catch (err) {
      return res.status(400).json({ error: (err as Error).message });
    }
  }

  return res.status(400).json({ error: 'Unsupported PayCircle action.' });
});

// Support Tickets
app.post('/api/support/tickets', (req, res) => {
  const store = loadStore();
  const { subject, category, txnCode, description } = req.body ?? {};
  if (!subject || !description) {
    return res.status(400).json({ error: 'Subject and description are required.' });
  }
  const ticket = {
    id: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
    subject: String(subject),
    category: String(category || 'General Support'),
    txnCode: txnCode ? String(txnCode) : undefined,
    description: String(description),
    status: 'IN_REVIEW' as const,
    createdAt: new Date().toISOString(),
  };
  store.supportTickets.unshift(ticket);
  saveStore(store);
  return res.json({ ticket, supportTickets: store.supportTickets });
});

// Demo reset
app.post('/api/demo/reset', (_req, res) => {
  const seed = createInitialSeed();
  saveStore(seed);
  res.json(seed);
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`eSewa server listening on http://localhost:${PORT}`);
  });
}

startServer();
