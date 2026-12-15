export type ThemeMode = 'light' | 'dark';

export type TransactionStatus = 'COMPLETE' | 'PENDING' | 'AMBIGUOUS' | 'FAILED';
export type TransactionType = 'CREDIT' | 'DEBIT';
export type TransactionChannel =
  | 'P2P'
  | 'QR'
  | 'LOAD'
  | 'UTILITY'
  | 'BANK'
  | 'TRAVEL'
  | 'FINHUB'
  | 'SAVINGS'
  | 'OFFLINE'
  | 'PAYCIRCLE';

export type PfmCategory =
  | 'Food & Dining'
  | 'Utilities & Bills'
  | 'Transfers'
  | 'Transport & Travel'
  | 'Shopping'
  | 'Savings & Loans'
  | 'Income & Loads'
  | 'Other';

export interface WalletUser {
  esewaId: string;
  name: string;
  email: string;
  kycStatus: 'VERIFIED' | 'PENDING';
  tier: string;
  mpin: string;
  biometricEnabled: boolean;
  avatarInitials: string;
}

export interface WalletBalances {
  available: number;
  lien: number;
  secondary: number;
  rewardPoints: number;
  fonepoints: number;
  savingsTotal: number;
  balanceVisible: boolean;
}

export interface WalletLimits {
  p2pPerTxn: number;
  p2pDailyMax: number;
  p2pDailyUsed: number;
  qrDailyMax: number;
  qrDailyUsed: number;
  offlinePerTxn: number;
}

export interface LinkedBank {
  id: string;
  bankName: string;
  shortCode: string;
  accountNumberMasked: string;
  accountHolder: string;
  verified: boolean;
  isDefault: boolean;
}

export interface StatementTransaction {
  code: string;
  title: string;
  subtitle: string;
  counterparty: string;
  counterpartyId: string;
  amount: number;
  charge: number;
  cashback: number;
  type: TransactionType;
  channel: TransactionChannel;
  status: TransactionStatus;
  pfmCategory: PfmCategory;
  remarks: string;
  purpose?: string;
  referenceId?: string;
  timestamp: string;
  balanceAfter: number;
  isOfflineSms?: boolean;
}

export interface SavedPayment {
  id: string;
  label: string;
  serviceType: 'TOPUP' | 'NEA' | 'KHANEPANI' | 'P2P' | 'ISP';
  identifier: string;
  meta?: string;
  defaultAmount: number;
}

export interface FavoriteQr {
  id: string;
  merchantName: string;
  merchantCode: string;
  network: 'FONEPAY' | 'ESEWA' | 'NPCI_UPI';
  category: string;
  payload: string;
  lastPaidAmount?: number;
}

export interface SecuredTransfer {
  id: string;
  recipientName: string;
  recipientId: string;
  amount: number;
  purpose: string;
  remarks: string;
  status: 'HELD_IN_ESCROW' | 'RELEASED' | 'REFUNDED';
  createdAt: string;
  expiresAt: string;
}

export interface MoneyRequest {
  id: string;
  direction: 'INCOMING' | 'OUTGOING';
  partyName: string;
  partyId: string;
  amount: number;
  remarks: string;
  status: 'PENDING' | 'PAID' | 'DECLINED';
  createdAt: string;
}

export interface WalletNotification {
  id: string;
  title: string;
  body: string;
  category: 'TRANSACTION' | 'PROMO' | 'SECURITY' | 'REMINDER';
  read: boolean;
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  planType: 'SAYP_RECURRING' | 'GOAL_VAULT';
  interestRate: number;
  currentAmount: number;
  targetAmount: number;
  monthlyInstallment: number;
  nextDebitDate: string;
}

export interface ActiveLoan {
  id: string;
  productName: string;
  partnerBank: string;
  principal: number;
  outstanding: number;
  interestRate: number;
  tenureMonths: number;
  monthlyEmi: number;
  nextDueDate: string;
  status: 'ACTIVE' | 'CLOSED';
}

export interface PayCircleFriend {
  id: string;
  name: string;
  esewaId: string;
  initials: string;
}

export interface SplitBill {
  id: string;
  title: string;
  totalAmount: number;
  paidBy: string;
  perPerson: number;
  participants: { name: string; esewaId: string; settled: boolean }[];
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  subject: string;
  category: string;
  txnCode?: string;
  description: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
  createdAt: string;
  resolutionNote?: string;
}

export interface PfmCashEntry {
  id: string;
  title: string;
  amount: number;
  type: 'INCOME' | 'EXPENSE';
  category: PfmCategory;
  timestamp: string;
}

export interface AppPreferences {
  theme: ThemeMode;
  smsModeEnabled: boolean;
  offlinePayActivated: boolean;
  monthlyBudget: number;
}

export interface BootstrapPayload {
  user: WalletUser;
  balances: WalletBalances;
  limits: WalletLimits;
  preferences: AppPreferences;
  linkedBanks: LinkedBank[];
  statements: StatementTransaction[];
  savedPayments: SavedPayment[];
  favoriteQrs: FavoriteQr[];
  securedTransfers: SecuredTransfer[];
  moneyRequests: MoneyRequest[];
  notifications: WalletNotification[];
  savingsGoals: SavingsGoal[];
  loans: ActiveLoan[];
  friends: PayCircleFriend[];
  splitBills: SplitBill[];
  supportTickets: SupportTicket[];
  pfmEntries: PfmCashEntry[];
}

export type ActiveTab = 'home' | 'statements' | 'scan' | 'services' | 'more';

export type ServicesSubView =
  | 'hub'
  | 'topup'
  | 'nea'
  | 'khanepani'
  | 'isp'
  | 'travel'
  | 'pfm'
  | 'savings'
  | 'finhub'
  | 'paycircle'
  | 'support';
