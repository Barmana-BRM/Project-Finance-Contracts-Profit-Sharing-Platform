/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type UserRole = 'admin' | 'fin_manager' | 'proj_manager' | 'accountant' | 'observer';

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  profileImage?: string;
}

export interface Customer {
  id: string;
  name: string;
  company: string;
  phone: string;
  email: string;
  address: string;
  balance: number; // calculated field: revenues - contracts/payments balance
}

export interface Project {
  id: string;
  name: string;
  code: string;
  customerId: string;
  contractNumber: string;
  projectManagerId: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'suspended';
  budget: number;
  description: string;
  progress: number; // 0 to 100
  defaultTaxPercent: number;
}

export interface Contract {
  id: string;
  projectId: string;
  contractNumber: string;
  date: string;
  amount: number;
  status: 'signed' | 'pending' | 'expired';
  fileUrl?: string;
  annexes: string[]; // List of annex names or details
}

export interface Revenue {
  id: string;
  projectId: string;
  customerId: string;
  amount: number;
  date: string;
  paymentType: 'cash' | 'card' | 'transfer' | 'cheque';
  referenceNumber: string;
  description: string;
  receiptFileUrl?: string;
  chequeIssueDate?: string;
  chequeDueDate?: string;
  chequeNumber?: string;
}

export interface Expense {
  id: string;
  projectId: string;
  amount: number;
  date: string;
  category: 'salary' | 'insurance' | 'tax' | 'equipment' | 'software' | 'domain' | 'server' | 'advertising' | 'transportation' | 'other';
  description: string;
  invoiceFileUrl?: string;
}

export interface Payment {
  id: string;
  type: 'incoming' | 'outgoing';
  projectId: string;
  amount: number;
  date: string;
  method: 'cash' | 'card' | 'transfer' | 'cheque';
  status: 'done' | 'pending' | 'returned';
  referenceNumber: string;
  description: string;
}

export interface ProfitShare {
  id: string;
  projectId: string;
  partner1Name: string;
  partner1Percent: number;
  partner1Note?: string;
  partner2Name: string;
  partner2Percent: number;
  partner2Note?: string;
  partner3Name: string;
  partner3Percent: number;
  partner3Note?: string;
  companyPercent: number;
  companyNote?: string;
}

export interface ProjectDocument {
  id: string;
  projectId: string;
  title: string;
  fileType: 'pdf' | 'word' | 'excel' | 'image' | 'other';
  fileSize: string;
  fileUrl: string;
  uploadedBy: string;
  uploadedAt: string;
}

export interface SystemSettings {
  companyName: string;
  logoUrl?: string;
  currency: string;
  defaultTaxPercent: number;
  fiscalYear: string;
  notifyOnNewPayment: boolean;
  notifyOnStatusChange: boolean;
  defaultCompanyShare: number;
}

export interface ActivityLog {
  id: string;
  userId: string;
  username: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface DashboardStats {
  totalProjects: number;
  activeProjects: number;
  completedProjects: number;
  todayRevenue: number;
  monthlyRevenue: number;
  monthlyExpense: number;
  netProfit: number;
  receivables: number; // total contract amount - total revenues
  payables: number; // total pending expenses
  lossProjectsCount: number;
  profitProjectsCount: number;
}

export interface BankCard {
  id: string;
  cardHolder: string;
  bankName: string;
  cardNumber: string;
  shabaNumber?: string;
  isActive: boolean;
}
