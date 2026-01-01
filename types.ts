
export enum Tab {
  Dashboard = 'Dashboard',
  Analytics = 'Analytics',
  Reports = 'Reports',
  Settings = 'Settings',
  Profile = 'Profile',
  Plans = 'Plans',
  Goals = 'Goals',
  Cards = 'Cards',
}

export enum TransactionType {
  Expense = 'Expense',
  Income = 'Income',
  Investment = 'Investment',
}

export interface Transaction {
  id: string;
  amount: number;
  currency: string;
  category: string;
  merchant: string;
  date: string; // ISO String
  type: TransactionType;
  description?: string;
  isRecurring?: boolean;
  needsReview?: boolean; // Flag for low-confidence AI detection
}

export interface Investment {
  id: string;
  name: string;
  symbol: string;
  initialValue: number; // Cost basis
  currentValue: number; // Current market value
  dateInvested: string;
  type: 'Stock' | 'Crypto' | 'ETF' | 'Real Estate' | 'Other';
}

export interface SpendingCategory {
  name: string;
  amount: number;
  color: string;
}

export interface UserPlan {
  name: string;
  price: string;
  duration: string;
  features: string[];
  isPopular?: boolean;
  active: boolean;
}

export interface Budget {
  category: string;
  limit: number;
}

export type SubscriptionStatus = 'Active' | 'Paused' | 'Cancelled';

export interface Subscription {
  id: string;
  name: string;
  cost: number;
  currency: string;
  renewalDate: string; // ISO string
  status: SubscriptionStatus;
  frequency: 'Monthly' | 'Yearly';
  category: string;
  isAiDetected?: boolean;
}

export interface IncomeSource {
  id: string;
  name: string;
  amount: number;
  type: 'Salary' | 'Freelance' | 'Rental' | 'Investment' | 'Passive';
  frequency: 'Monthly' | 'Yearly' | 'One-time';
  startDate?: string;
  attachment?: string; // Base64 string for the file
  attachmentName?: string;
}

export interface PaymentCard {
  id: string;
  number: string;
  holder: string;
  expiry: string;
  cvv: string;
  provider: 'Visa' | 'Mastercard' | 'Amex' | 'Other';
}

export type DetectionStatus = 'Active' | 'Paused' | 'Disabled' | 'Failed';

export interface AppSettings {
  currencySymbol: string;
  currencyCode: string;
  currencyPosition: 'first' | 'last';
  dailyExpenseLimit: number;
  enableBiometric: boolean;
  notifications: {
    budgetAlerts: boolean;
    billReminders: boolean;
    unusualActivity: boolean;
  };
  permissions: {
    readSms: boolean;
    readEmail: boolean;
  };
  // Decoupled user preference state
  activeScans: {
    readSms: boolean;
    readEmail: boolean;
  };
  detectionStatus: DetectionStatus;
  lastScanTime: number | null;
}

export type NotificationSeverity = 'info' | 'warning' | 'critical';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  severity: NotificationSeverity;
  timestamp: number;
  isRead: boolean;
  type: 'balance' | 'spending' | 'budget' | 'security';
}

export type UsageType = 'Personal' | 'Family' | 'Business' | 'Testing';

export interface UserProfile {
  name: string;
  email: string;
  accountStatus: 'Guest' | 'Signed In';
  bio: string;
  primaryUsage: UsageType;
  enableCloudBackup: boolean;
  lastBackup: string | null;
  syncDevices: boolean;
  storeLocalOnly: boolean;
  allowAnalytics: boolean;
}
