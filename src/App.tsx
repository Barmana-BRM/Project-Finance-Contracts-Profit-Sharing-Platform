/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Briefcase, 
  Users, 
  TrendingUp, 
  TrendingDown, 
  Settings, 
  LayoutDashboard, 
  Activity, 
  Lock, 
  AlertCircle,
  Eye,
  Info
} from 'lucide-react';

import { User, Customer, Project, Revenue, Expense, Payment, ProfitShare, SystemSettings, DashboardStats, BankCard } from './types';
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import ProjectsView from './components/ProjectsView';
import CustomersView from './components/CustomersView';
import FinancesView from './components/FinancesView';
import ProfitSharingView from './components/ProfitSharingView';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';
import { logClientError } from './utils/logger';

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem('finance_token'));
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState('dashboard');

  // Simple SWR cache for secondary data
  const secondaryDataCacheRef = useRef<{
    timestamp: number;
    data: {
      projects: Project[];
      customers: Customer[];
      revenues: Revenue[];
      expenses: Expense[];
      payments: Payment[];
      profitShares: ProfitShare[];
      settings: SystemSettings;
      bankCards: BankCard[];
    } | null;
  }>({ timestamp: 0, data: null });

  // Backend state
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [monthlyTrend, setMonthlyTrend] = useState<any[]>([]);
  const [recentRevenues, setRecentRevenues] = useState<Revenue[]>([]);
  const [recentExpenses, setRecentExpenses] = useState<Expense[]>([]);
  const [activityLogs, setActivityLogs] = useState<any[]>([]);
  
  const [projects, setProjects] = useState<Project[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [revenues, setRevenues] = useState<Revenue[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [profitShares, setProfitShares] = useState<ProfitShare[]>([]);
  const [bankCards, setBankCards] = useState<BankCard[]>([]);
  const [settings, setSettings] = useState<SystemSettings>({
    companyName: 'هلدینگ مهندسی و مالی اندیشه اندیشان',
    currency: 'تومان',
    defaultTaxPercent: 9,
    fiscalYear: '1405',
    notifyOnNewPayment: true,
    notifyOnStatusChange: true
  });

  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  // Fetch initial profile and stats if token is available
  useEffect(() => {
    if (token) {
      fetchProfile();
      fetchDashboardData();
      fetchSecondaryData();
    }
  }, [token]);

  const getHeaders = () => {
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  };

  const fetchProfile = async () => {
    try {
      const res = await fetch('/api/auth/me', { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setCurrentUser(data);
      } else {
        handleLogout();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchDashboardData = async () => {
    try {
      const res = await fetch('/api/dashboard', { headers: getHeaders() });
      if (res.ok) {
        const data = await res.json();
        setStats(data.stats);
        setMonthlyTrend(data.monthlyTrend);
        setRecentRevenues(data.recentRevenues);
        setRecentExpenses(data.recentExpenses);
        setActivityLogs(data.activityLogs);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const fetchSecondaryData = async (force: boolean = false) => {
    // If not forced and we have cached data, apply it immediately
    if (!force && secondaryDataCacheRef.current.data) {
      const cached = secondaryDataCacheRef.current.data;
      setProjects(cached.projects);
      setCustomers(cached.customers);
      setRevenues(cached.revenues);
      setExpenses(cached.expenses);
      setPayments(cached.payments);
      setProfitShares(cached.profitShares);
      setSettings(cached.settings);
      setBankCards(cached.bankCards || []);

      // If cache is younger than 15 seconds, don't even need to revalidate
      if (Date.now() - secondaryDataCacheRef.current.timestamp < 15000) {
        return;
      }
    }

    try {
      const [resProj, resCust, resRev, resExp, resPay, resShares, resSet, resCards] = await Promise.all([
        fetch('/api/projects', { headers: getHeaders() }),
        fetch('/api/customers', { headers: getHeaders() }),
        fetch('/api/revenues', { headers: getHeaders() }),
        fetch('/api/expenses', { headers: getHeaders() }),
        fetch('/api/payments', { headers: getHeaders() }),
        fetch('/api/profit-shares', { headers: getHeaders() }),
        fetch('/api/settings'),
        fetch('/api/bank-cards', { headers: getHeaders() })
      ]);

      const dataProj = resProj.ok ? await resProj.json() : [];
      const dataCust = resCust.ok ? await resCust.json() : [];
      const dataRev = resRev.ok ? await resRev.json() : [];
      const dataExp = resExp.ok ? await resExp.json() : [];
      const dataPay = resPay.ok ? await resPay.json() : [];
      const dataShares = resShares.ok ? await resShares.json() : [];
      const dataSet = resSet.ok ? await resSet.json() : settings;
      const dataCards = resCards.ok ? await resCards.json() : [];

      if (resProj.ok) setProjects(dataProj);
      if (resCust.ok) setCustomers(dataCust);
      if (resRev.ok) setRevenues(dataRev);
      if (resExp.ok) setExpenses(dataExp);
      if (resPay.ok) setPayments(dataPay);
      if (resShares.ok) setProfitShares(dataShares);
      if (resSet.ok) setSettings(dataSet);
      if (resCards.ok) setBankCards(dataCards);

      // Update the SWR cache
      secondaryDataCacheRef.current = {
        timestamp: Date.now(),
        data: {
          projects: dataProj,
          customers: dataCust,
          revenues: dataRev,
          expenses: dataExp,
          payments: dataPay,
          profitShares: dataShares,
          settings: dataSet,
          bankCards: dataCards
        }
      };
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok) {
        localStorage.setItem('finance_token', data.token);
        setToken(data.token);
        setCurrentUser(data.user);
      } else {
        setLoginError(data.error || 'خطایی رخ داده است');
      }
    } catch (e) {
      setLoginError('اتصال به سرور برقرار نشد.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('finance_token');
    setToken(null);
    setCurrentUser(null);
    setActiveTab('dashboard');
  };

  // --- REST Mutation Handlers ---

  const handleAddCustomer = async (cust: Omit<Customer, 'id' | 'balance'>) => {
    try {
      const res = await fetch('/api/customers', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(cust)
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleEditCustomer = async (id: string, cust: Omit<Customer, 'id' | 'balance'>) => {
    try {
      const res = await fetch(`/api/customers/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(cust)
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteCustomer = async (id: string) => {
    try {
      const res = await fetch(`/api/customers/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddProject = async (proj: Omit<Project, 'id'>) => {
    if (!proj.name || proj.name.trim() === '') {
      alert('نام پروژه الزامی است.');
      return;
    }
    if (!proj.code || proj.code.trim() === '') {
      alert('کد پروژه الزامی است.');
      return;
    }
    if (!proj.customerId) {
      alert('انتخاب کارفرما الزامی است.');
      return;
    }
    if (proj.budget === undefined || proj.budget === null || isNaN(proj.budget)) {
      alert('مبلغ بودجه معتبر نیست.');
      return;
    }
    if (proj.budget < 0) {
      alert('مبلغ بودجه نمی‌تواند منفی باشد.');
      return;
    }
    if (proj.progress < 0 || proj.progress > 100) {
      alert('میزان پیشرفت پروژه باید بین ۰ تا ۱۰۰ باشد.');
      return;
    }
    if (proj.defaultTaxPercent < 0) {
      alert('درصد مالیات نمی‌تواند منفی باشد.');
      return;
    }

    try {
      const res = await fetch('/api/projects', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(proj)
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
      } else {
        const err = await res.json();
        alert(err.error || 'خطا در ثبت پروژه جدید');
        logClientError(new Error(err.error || 'خطا در ثبت پروژه جدید'), 'AddProjectForm');
      }
    } catch (e) {
      console.error(e);
      alert('خطای اتصال به سرور');
      logClientError(e, 'AddProjectForm');
    }
  };

  const handleEditProject = async (id: string, proj: Omit<Project, 'id'>) => {
    if (!proj.name || proj.name.trim() === '') {
      alert('نام پروژه الزامی است.');
      return;
    }
    if (!proj.code || proj.code.trim() === '') {
      alert('کد پروژه الزامی است.');
      return;
    }
    if (!proj.customerId) {
      alert('انتخاب کارفرما الزامی است.');
      return;
    }
    if (proj.budget === undefined || proj.budget === null || isNaN(proj.budget)) {
      alert('مبلغ بودجه معتبر نیست.');
      return;
    }
    if (proj.budget < 0) {
      alert('مبلغ بودجه نمی‌تواند منفی باشد.');
      return;
    }
    if (proj.progress < 0 || proj.progress > 100) {
      alert('میزان پیشرفت پروژه باید بین ۰ تا ۱۰۰ باشد.');
      return;
    }
    if (proj.defaultTaxPercent < 0) {
      alert('درصد مالیات نمی‌تواند منفی باشد.');
      return;
    }

    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(proj)
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
      } else {
        const err = await res.json();
        alert(err.error || 'خطا در ویرایش پروژه');
        logClientError(new Error(err.error || 'خطا در ویرایش پروژه'), 'EditProjectForm');
      }
    } catch (e) {
      console.error(e);
      alert('خطای اتصال به سرور');
      logClientError(e, 'EditProjectForm');
    }
  };

  const handleDeleteProject = async (id: string) => {
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddRevenue = async (rev: Omit<Revenue, 'id'>) => {
    if (!rev.projectId) {
      alert('انتخاب پروژه الزامی است.');
      return;
    }
    if (!rev.customerId) {
      alert('انتخاب کارفرما الزامی است.');
      return;
    }
    if (rev.amount === undefined || rev.amount === null || isNaN(rev.amount)) {
      alert('مبلغ درآمد معتبر نیست.');
      return;
    }
    if (rev.amount <= 0) {
      alert('مبلغ درآمد باید بزرگتر از صفر باشد.');
      return;
    }
    if (!rev.date) {
      alert('انتخاب تاریخ الزامی است.');
      return;
    }

    try {
      const res = await fetch('/api/revenues', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(rev)
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
      } else {
        const data = await res.json();
        alert(data.error || 'خطا در ثبت درآمد');
        logClientError(new Error(data.error || 'خطا در ثبت درآمد'), 'AddRevenueForm');
      }
    } catch (e) {
      console.error(e);
      logClientError(e, 'AddRevenueForm');
    }
  };

  const handleEditRevenue = async (id: string, rev: Omit<Revenue, 'id'>) => {
    if (!rev.projectId) {
      alert('انتخاب پروژه الزامی است.');
      return;
    }
    if (!rev.customerId) {
      alert('انتخاب کارفرما الزامی است.');
      return;
    }
    if (rev.amount === undefined || rev.amount === null || isNaN(rev.amount)) {
      alert('مبلغ درآمد معتبر نیست.');
      return;
    }
    if (rev.amount <= 0) {
      alert('مبلغ درآمد باید بزرگتر از صفر باشد.');
      return;
    }
    if (!rev.date) {
      alert('انتخاب تاریخ الزامی است.');
      return;
    }

    try {
      const res = await fetch(`/api/revenues/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(rev)
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
      } else {
        const data = await res.json();
        alert(data.error || 'خطا در ویرایش درآمد');
        logClientError(new Error(data.error || 'خطا در ویرایش درآمد'), 'EditRevenueForm');
      }
    } catch (e) {
      console.error(e);
      logClientError(e, 'EditRevenueForm');
    }
  };

  const handleAddExpense = async (exp: Omit<Expense, 'id'>) => {
    if (!exp.projectId) {
      alert('انتخاب پروژه الزامی است.');
      return;
    }
    if (exp.amount === undefined || exp.amount === null || isNaN(exp.amount)) {
      alert('مبلغ هزینه معتبر نیست.');
      return;
    }
    if (exp.amount <= 0) {
      alert('مبلغ هزینه باید بزرگتر از صفر باشد.');
      return;
    }
    if (!exp.date) {
      alert('انتخاب تاریخ الزامی است.');
      return;
    }
    if (!exp.category) {
      alert('انتخاب دسته‌بندی هزینه الزامی است.');
      return;
    }

    try {
      const res = await fetch('/api/expenses', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(exp)
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
      } else {
        const data = await res.json();
        alert(data.error || 'خطا در ثبت هزینه');
        logClientError(new Error(data.error || 'خطا در ثبت هزینه'), 'AddExpenseForm');
      }
    } catch (e) {
      console.error(e);
      logClientError(e, 'AddExpenseForm');
    }
  };

  const handleEditExpense = async (id: string, exp: Omit<Expense, 'id'>) => {
    if (!exp.projectId) {
      alert('انتخاب پروژه الزامی است.');
      return;
    }
    if (exp.amount === undefined || exp.amount === null || isNaN(exp.amount)) {
      alert('مبلغ هزینه معتبر نیست.');
      return;
    }
    if (exp.amount <= 0) {
      alert('مبلغ هزینه باید بزرگتر از صفر باشد.');
      return;
    }
    if (!exp.date) {
      alert('انتخاب تاریخ الزامی است.');
      return;
    }
    if (!exp.category) {
      alert('انتخاب دسته‌بندی هزینه الزامی است.');
      return;
    }

    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(exp)
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
      } else {
        const data = await res.json();
        alert(data.error || 'خطا در ویرایش هزینه');
        logClientError(new Error(data.error || 'خطا در ویرایش هزینه'), 'EditExpenseForm');
      }
    } catch (e) {
      console.error(e);
      logClientError(e, 'EditExpenseForm');
    }
  };

  const handleDeleteRevenue = async (id: string) => {
    try {
      const res = await fetch(`/api/revenues/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
        alert('درآمد با موفقیت حذف شد.');
      } else {
        const err = await res.json();
        alert(err.error || 'خطا در حذف درآمد');
      }
    } catch (e) {
      console.error(e);
      alert('خطای اتصال به سرور در حذف درآمد');
    }
  };

  const handleDeleteExpense = async (id: string) => {
    try {
      const res = await fetch(`/api/expenses/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
        alert('هزینه با موفقیت حذف شد.');
      } else {
        const err = await res.json();
        alert(err.error || 'خطا در حذف هزینه');
      }
    } catch (e) {
      console.error(e);
      alert('خطای اتصال به سرور در حذف هزینه');
    }
  };

  const handleSaveProfitShare = async (share: Omit<ProfitShare, 'id'>) => {
    try {
      const res = await fetch('/api/profit-shares', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(share)
      });
      if (res.ok) {
        fetchSecondaryData();
        fetchDashboardData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleSaveSettings = async (set: SystemSettings) => {
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(set)
      });
      if (res.ok) {
        fetchSecondaryData();
        fetchDashboardData();
        alert('تنظیمات با موفقیت ذخیره شد.');
      } else {
        const err = await res.json();
        throw new Error(err.error || 'خطا در ذخیره‌سازی تنظیمات');
      }
    } catch (e: any) {
      console.error(e);
      alert(e.message || 'خطا در ذخیره‌سازی تنظیمات');
      throw e;
    }
  };

  const handleAddBankCard = async (card: Omit<BankCard, 'id'>) => {
    try {
      const res = await fetch('/api/bank-cards', {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(card)
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
        return await res.json();
      } else {
        const err = await res.json();
        throw new Error(err.error || 'خطا در ثبت کارت بانکی جدید');
      }
    } catch (e: any) {
      console.error(e);
      alert(e.message || 'خطا در ثبت کارت بانکی جدید');
      throw e;
    }
  };

  const handleDeleteBankCard = async (id: string) => {
    try {
      const res = await fetch(`/api/bank-cards/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (res.ok) {
        fetchSecondaryData(true);
        fetchDashboardData();
      } else {
        const err = await res.json();
        throw new Error(err.error || 'خطا در حذف کارت بانکی');
      }
    } catch (e: any) {
      console.error(e);
      alert(e.message || 'خطا در حذف کارت بانکی');
      throw e;
    }
  };

  const handleFetchReport = async (filters: { projectId?: string; startDate?: string; endDate?: string }) => {
    const queryParams = new URLSearchParams();
    if (filters.projectId) queryParams.append('projectId', filters.projectId);
    if (filters.startDate) queryParams.append('startDate', filters.startDate);
    if (filters.endDate) queryParams.append('endDate', filters.endDate);

    const res = await fetch(`/api/reports?${queryParams.toString()}`, { headers: getHeaders() });
    if (res.ok) {
      return await res.json();
    }
    throw new Error('گزارش تولید نشد');
  };

  // Render Login interface if not logged in
  if (!token) {
    return (
      <div id="login-container" className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
        {/* Decorative background grids */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 -z-10" />

        <div className="w-full max-w-sm bg-slate-900 border border-slate-800 p-6 rounded-xl shadow-2xl space-y-5">
          <div className="text-center space-y-1.5">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-white text-[13px] mx-auto shadow-lg shadow-blue-500/20">
              {settings?.companyName ? settings.companyName.replace(/هلدینگ|شرکت|گروه/g, '').trim().slice(0, 2) : 'ما'}
            </div>
            <h1 className="text-lg font-extrabold text-white">{settings?.companyName || 'سامانه مالی پروژه ها (اندیشه)'}</h1>
            <p className="text-[11px] text-slate-400 font-medium">سامانه پیشرفته حسابداری، مدیریت درآمد، هزینه‌ها و تقسیم سود</p>
          </div>

          {loginError && (
            <div className="bg-rose-500/10 border border-rose-500/20 text-rose-400 p-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5">
              <AlertCircle size={13} />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-3 text-xs font-semibold">
            <div className="space-y-1">
              <label className="block text-slate-400 font-medium">نام کاربری سامانه</label>
              <input
                id="input-username"
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="نام کاربری (مثال: admin)"
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-md outline-none focus:border-blue-500 text-white transition-colors text-[11px]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-slate-400 font-medium">گذرواژه ورود</label>
              <input
                id="input-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="کلمه عبور (مثال: 123)"
                className="w-full px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-md outline-none focus:border-blue-500 text-white transition-colors text-[11px]"
              />
            </div>

            <button
              id="btn-login-submit"
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-md transition-colors cursor-pointer text-xs shadow-lg shadow-blue-500/10"
            >
              {loading ? 'در حال بررسی...' : 'ورود به پنل مالی'}
            </button>
          </form>

          {/* Quick instructions / accounts help panel */}
          <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-800/60 text-[11px] text-slate-400 leading-relaxed space-y-1.5 font-medium">
            <p className="font-bold text-slate-300 flex items-center gap-1 border-b border-slate-800 pb-1 mb-1">
              <Info size={12} className="text-blue-400" />
              <span>راهنمای دسترسی تست سامانه:</span>
            </p>
            <p>• <b>مدیر کل:</b> <code className="text-slate-200">admin</code> / <code className="text-slate-200">123</code></p>
            <p>• <b>مدیر مالی:</b> <code className="text-slate-200">fin_manager</code> / <code className="text-slate-200">123</code></p>
            <p>• <b>مشاهد‌ه‌گر (فقط خواندنی):</b> <code className="text-slate-200">observer</code> / <code className="text-slate-200">123</code></p>
          </div>
        </div>
      </div>
    );
  }

  // Active view router based on Tab ID
  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return stats ? (
          <DashboardView
            stats={stats}
            monthlyTrend={monthlyTrend}
            recentRevenues={recentRevenues}
            recentExpenses={recentExpenses}
            activityLogs={activityLogs}
            currency={settings.currency}
            settings={settings}
          />
        ) : (
          <div className="py-20 text-center text-slate-400">در حال دریافت آمار...</div>
        );
      case 'projects':
        const mgrs = currentUser ? [currentUser] : [];
        return (
          <ProjectsView
            projects={projects}
            customers={customers}
            managers={mgrs}
            revenues={revenues}
            expenses={expenses}
            payments={payments}
            profitShares={profitShares}
            currentUser={currentUser}
            onAddProject={handleAddProject}
            onEditProject={handleEditProject}
            onDeleteProject={handleDeleteProject}
            onSaveProfitShare={handleSaveProfitShare}
            currency={settings.currency}
            settings={settings}
          />
        );
      case 'customers':
        return (
          <CustomersView
            customers={customers}
            projects={projects}
            currentUser={currentUser}
            onAddCustomer={handleAddCustomer}
            onEditCustomer={handleEditCustomer}
            onDeleteCustomer={handleDeleteCustomer}
            currency={settings.currency}
          />
        );
      case 'revenues':
      case 'expenses':
        return (
          <FinancesView
            activeTab={activeTab}
            revenues={revenues}
            expenses={expenses}
            projects={projects}
            customers={customers}
            currentUser={currentUser}
            onAddRevenue={handleAddRevenue}
            onEditRevenue={handleEditRevenue}
            onAddExpense={handleAddExpense}
            onEditExpense={handleEditExpense}
            onDeleteRevenue={handleDeleteRevenue}
            onDeleteExpense={handleDeleteExpense}
            currency={settings.currency}
          />
        );
      case 'sharing':
        return (
          <ProfitSharingView
            projects={projects}
            revenues={revenues}
            expenses={expenses}
            profitShares={profitShares}
            currentUser={currentUser}
            onSaveProfitShare={handleSaveProfitShare}
            currency={settings.currency}
            settings={settings}
          />
        );
      case 'reports':
        return (
          <ReportsView
            projects={projects}
            revenues={revenues}
            expenses={expenses}
            currentUser={currentUser}
            onFetchReport={handleFetchReport}
            currency={settings.currency}
            settings={settings}
          />
        );
      case 'settings':
        return (
          <SettingsView
            settings={settings}
            currentUser={currentUser}
            onSaveSettings={handleSaveSettings}
            bankCards={bankCards}
            onAddBankCard={handleAddBankCard}
            onDeleteBankCard={handleDeleteBankCard}
          />
        );
      default:
        return <div className="py-10 text-center">صفحه مورد نظر پیدا نشد.</div>;
    }
  };

  return (
    <div id="application-layout" className="flex min-h-screen bg-slate-50">
      {/* Sidebar Layout */}
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        currentUser={currentUser} 
        onLogout={handleLogout} 
        settings={settings}
      />

      {/* Main Panel Content Area */}
      <main id="main-content-panel" className="flex-1 p-4 overflow-y-auto max-h-screen print:p-0 print:overflow-visible print:max-h-none print:w-full print:block">
        {renderActiveView()}
      </main>
    </div>
  );
}
