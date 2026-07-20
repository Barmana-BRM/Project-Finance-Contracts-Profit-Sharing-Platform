/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Calendar, DollarSign, Tag, User, Briefcase, FileText, CheckCircle, Upload, HelpCircle, Edit2 } from 'lucide-react';
import { Revenue, Expense, Project, Customer, User as UserType } from '../types';
import { exportToCSV } from '../utils/csvExport';

interface FinancesViewProps {
  activeTab?: string;
  revenues: Revenue[];
  expenses: Expense[];
  projects: Project[];
  customers: Customer[];
  currentUser: UserType | null;
  onAddRevenue: (revenue: Omit<Revenue, 'id'>) => Promise<void>;
  onEditRevenue: (id: string, revenue: Omit<Revenue, 'id'>) => Promise<void>;
  onAddExpense: (expense: Omit<Expense, 'id'>) => Promise<void>;
  onEditExpense: (id: string, expense: Omit<Expense, 'id'>) => Promise<void>;
  onDeleteRevenue: (id: string) => Promise<void>;
  onDeleteExpense: (id: string) => Promise<void>;
  currency: string;
}

export default function FinancesView({
  activeTab,
  revenues,
  expenses,
  projects,
  customers,
  currentUser,
  onAddRevenue,
  onEditRevenue,
  onAddExpense,
  onEditExpense,
  onDeleteRevenue,
  onDeleteExpense,
  currency
}: FinancesViewProps) {
  const [financeTab, setFinanceTab] = useState<'revenues' | 'expenses'>(
    activeTab === 'expenses' ? 'expenses' : 'revenues'
  );

  const todayStr = new Date().toISOString().split('T')[0];

  // Edit states
  const [editingRevenue, setEditingRevenue] = useState<Revenue | null>(null);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  // Delete confirmation modal states
  const [revenueToDelete, setRevenueToDelete] = useState<Revenue | null>(null);
  const [expenseToDelete, setExpenseToDelete] = useState<Expense | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Revenue fields state
  const [revProjectId, setRevProjectId] = useState('');
  const [revCustomerId, setRevCustomerId] = useState('');
  const [revAmount, setRevAmount] = useState('');
  const [revDate, setRevDate] = useState(todayStr);
  const [revPaymentType, setRevPaymentType] = useState<'cash' | 'card' | 'transfer' | 'cheque'>('transfer');
  const [revReferenceNumber, setRevReferenceNumber] = useState('');
  const [revDescription, setRevDescription] = useState('');
  
  // Cheque state fields
  const [chequeIssueDate, setChequeIssueDate] = useState(todayStr);
  const [chequeDueDate, setChequeDueDate] = useState(todayStr);
  const [chequeNumber, setChequeNumber] = useState('');
  const [chequeAddAsDoc, setChequeAddAsDoc] = useState(true);

  // Expense fields state
  const [expProjectId, setExpProjectId] = useState('');
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(todayStr);
  const [expCategory, setExpCategory] = useState<'salary' | 'insurance' | 'tax' | 'equipment' | 'software' | 'domain' | 'server' | 'advertising' | 'transportation' | 'other'>('salary');
  const [expDescription, setExpDescription] = useState('');

  // Sync state if activeTab changes from sidebar
  useEffect(() => {
    if (activeTab === 'expenses' || activeTab === 'revenues') {
      setFinanceTab(activeTab);
    }
  }, [activeTab]);

  // Auto-initialize first project and client selections when projects list is loaded
  useEffect(() => {
    if (projects.length > 0) {
      if (financeTab === 'revenues') {
        if (!revProjectId) {
          const firstProj = projects[0];
          setRevProjectId(firstProj.id);
          setRevCustomerId(firstProj.customerId);
        }
      } else {
        if (!expProjectId) {
          setExpProjectId(projects[0].id);
        }
      }
    }
  }, [projects, financeTab, revProjectId, expProjectId]);

  const isObserver = currentUser?.role === 'observer';

  // Categories helper mapping
  const categoryLabels = {
    salary: 'حقوق و دستمزد',
    insurance: 'بیمه پرسنل',
    tax: 'مالیات قانونی',
    equipment: 'تجهیزات فنی',
    software: 'اشتراک نرم‌افزار',
    domain: 'تمدید دامنه',
    server: 'سرور و زیرساخت',
    advertising: 'تبلیغات و رسانه',
    transportation: 'حمل و نقل و ایاب ذهاب',
    other: 'سایر مخارج جاری'
  };

  const handleExportRevenues = () => {
    const columns = [
      { header: 'پروژه', key: 'projectId', format: (row: Revenue) => getProjectName(row.projectId) },
      { header: 'کارفرما', key: 'customerId', format: (row: Revenue) => getClientName(row.customerId) },
      { header: 'تاریخ', key: 'date' },
      { header: 'نوع پرداخت', key: 'paymentType', format: (row: Revenue) => {
          switch (row.paymentType) {
            case 'cash': return 'نقدی';
            case 'card': return 'کارت به کارت';
            case 'transfer': return 'حواله پایا/ساتنا';
            case 'cheque': return 'چک بانکی';
            default: return row.paymentType;
          }
        }
      },
      { header: 'شماره پیگیری', key: 'referenceNumber' },
      { header: 'مبلغ (تومان)', key: 'amount', format: (row: Revenue) => String(row.amount) },
      { header: 'توضیحات بابت', key: 'description' }
    ];
    exportToCSV(revenues, columns, `دفتر_کل_درآمدها_${Date.now()}`);
  };

  const handleExportExpenses = () => {
    const columns = [
      { header: 'پروژه', key: 'projectId', format: (row: Expense) => getProjectName(row.projectId) },
      { header: 'دسته‌بندی', key: 'category', format: (row: Expense) => categoryLabels[row.category] || row.category },
      { header: 'تاریخ', key: 'date' },
      { header: 'مبلغ هزینه (تومان)', key: 'amount', format: (row: Expense) => String(row.amount) },
      { header: 'توضیحات فاکتور', key: 'description' }
    ];
    exportToCSV(expenses, columns, `دفتر_کل_هزینه‌ها_${Date.now()}`);
  };

  const getClientName = (id: string) => {
    return customers.find(c => c.id === id)?.company || 'کارفرما ناپیدا';
  };

  const getProjectName = (id: string) => {
    return projects.find(p => p.id === id)?.name || 'پروژه عمومی';
  };

  const handleConfirmDeleteRevenue = async () => {
    if (!revenueToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteRevenue(revenueToDelete.id);
      setRevenueToDelete(null);
    } catch (e) {
      console.error(e);
      alert('خطا در حذف درآمد');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleConfirmDeleteExpense = async () => {
    if (!expenseToDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteExpense(expenseToDelete.id);
      setExpenseToDelete(null);
    } catch (e) {
      console.error(e);
      alert('خطا در حذف هزینه');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddRev = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isObserver) return;
    if (!revProjectId || !revCustomerId) {
      alert('لطفاً پروژه و مشتری مرتبط را تعیین کنید.');
      return;
    }

    const payload = {
      projectId: revProjectId,
      customerId: revCustomerId,
      amount: Number(revAmount),
      date: revDate || new Date().toISOString().split('T')[0],
      paymentType: revPaymentType,
      referenceNumber: revReferenceNumber || `REF-${Date.now().toString().slice(-6)}`,
      description: revDescription,
      ...(revPaymentType === 'cheque' ? {
        chequeIssueDate,
        chequeDueDate,
        chequeNumber,
        chequeAddAsDoc
      } : {})
    };

    if (editingRevenue) {
      await onEditRevenue(editingRevenue.id, payload as any);
      setEditingRevenue(null);
      alert('درآمد پروژه با موفقیت ویرایش شد.');
    } else {
      await onAddRevenue(payload as any);
      alert('درآمد پروژه با موفقیت ثبت و به حساب واریز شد.');
    }

    // Reset fields
    setRevAmount('');
    setRevReferenceNumber('');
    setRevDescription('');
    setRevDate(todayStr);
    setChequeIssueDate(todayStr);
    setChequeDueDate(todayStr);
    setChequeNumber('');
    setChequeAddAsDoc(true);
  };

  const handleAddExp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isObserver) return;
    if (!expProjectId) {
      alert('لطفاً پروژه مرتبط را تعیین کنید.');
      return;
    }

    const payload = {
      projectId: expProjectId,
      amount: Number(expAmount),
      date: expDate || new Date().toISOString().split('T')[0],
      category: expCategory,
      description: expDescription
    };

    if (editingExpense) {
      await onEditExpense(editingExpense.id, payload);
      setEditingExpense(null);
      alert('هزینه پروژه با موفقیت ویرایش شد.');
    } else {
      await onAddExpense(payload);
      alert('هزینه پروژه با موفقیت ثبت شد.');
    }

    setExpAmount('');
    setExpDescription('');
    setExpDate(todayStr);
  };

  const startEditRevenue = (rev: Revenue) => {
    setFinanceTab('revenues');
    setEditingRevenue(rev);
    setRevProjectId(rev.projectId);
    setRevCustomerId(rev.customerId);
    setRevAmount(rev.amount.toString());
    setRevDate(rev.date);
    setRevPaymentType(rev.paymentType);
    setRevReferenceNumber(rev.referenceNumber);
    setRevDescription(rev.description);
    if (rev.paymentType === 'cheque') {
      setChequeIssueDate(rev.chequeIssueDate || todayStr);
      setChequeDueDate(rev.chequeDueDate || todayStr);
      setChequeNumber(rev.chequeNumber || '');
      setChequeAddAsDoc(false); // don't re-add by default during edit unless user explicitly wants to
    } else {
      setChequeIssueDate(todayStr);
      setChequeDueDate(todayStr);
      setChequeNumber('');
      setChequeAddAsDoc(true);
    }
  };

  const cancelEditRevenue = () => {
    setEditingRevenue(null);
    setRevAmount('');
    setRevReferenceNumber('');
    setRevDescription('');
    setRevDate(todayStr);
    setChequeIssueDate(todayStr);
    setChequeDueDate(todayStr);
    setChequeNumber('');
    setChequeAddAsDoc(true);
  };

  const startEditExpense = (exp: Expense) => {
    setFinanceTab('expenses');
    setEditingExpense(exp);
    setExpProjectId(exp.projectId);
    setExpAmount(exp.amount.toString());
    setExpDate(exp.date);
    setExpCategory(exp.category);
    setExpDescription(exp.description);
  };

  const cancelEditExpense = () => {
    setEditingExpense(null);
    setExpAmount('');
    setExpDescription('');
    setExpDate(todayStr);
  };

  const formatPrice = (value: number) => {
    return `${value.toLocaleString('fa-IR')} ${currency}`;
  };

  return (
    <div id="finances-view-root" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* Forms column */}
      <div className="lg:col-span-1 space-y-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          {/* Form tab selector */}
          <div className="flex border-b border-slate-100 pb-2.5 mb-3 gap-2">
            <button
              onClick={() => {
                setFinanceTab('revenues');
                setEditingRevenue(null);
                if (projects.length > 0) {
                  setRevProjectId(projects[0].id);
                  setRevCustomerId(projects[0].customerId);
                }
              }}
              className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all ${
                financeTab === 'revenues' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              ثبت درآمد جدید
            </button>
            <button
              onClick={() => {
                setFinanceTab('expenses');
                setEditingExpense(null);
                if (projects.length > 0) {
                  setExpProjectId(projects[0].id);
                }
              }}
              className={`flex-1 py-1.5 rounded-md text-xs font-bold transition-all ${
                financeTab === 'expenses' ? 'bg-rose-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-50'
              }`}
            >
              ثبت هزینه جدید
            </button>
          </div>

          {/* Form input elements based on Tab */}
          {financeTab === 'revenues' ? (
            <form onSubmit={handleAddRev} className="space-y-3.5 text-xs font-semibold">
              {editingRevenue && (
                <div className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg font-bold flex items-center justify-between text-[11px] mb-2">
                  <span>در حال ویرایش درآمد...</span>
                  <button type="button" onClick={cancelEditRevenue} className="text-slate-400 hover:text-slate-600 font-extrabold text-xs">✖ انصراف</button>
                </div>
              )}
              <div>
                <label className="block text-slate-500 mb-1">پروژه مرتبط <span className="text-rose-500">*</span></label>
                <select
                  value={revProjectId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setRevProjectId(pid);
                    const proj = projects.find(p => p.id === pid);
                    if (proj) setRevCustomerId(proj.customerId);
                  }}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md bg-white outline-none focus:border-blue-500"
                  disabled={isObserver}
                >
                  <option value="">انتخاب پروژه</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">کارفرمای طرف حساب</label>
                <input
                  type="text"
                  readOnly
                  value={revCustomerId ? getClientName(revCustomerId) : 'کارفرما به صورت خودکار تعیین می‌شود'}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md bg-slate-50 text-slate-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">مبلغ دریافتی (تومان) <span className="text-rose-500">*</span></label>
                <input
                  type="number"
                  required
                  value={revAmount}
                  onChange={(e) => setRevAmount(e.target.value)}
                  placeholder="مبلغ دریافتی را وارد کنید"
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none font-mono focus:border-blue-500"
                  disabled={isObserver}
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">تاریخ دریافت وصولی <span className="text-rose-500">*</span></label>
                <input
                  type="date"
                  required
                  value={revDate}
                  onChange={(e) => setRevDate(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500"
                  disabled={isObserver}
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">نوع روش پرداخت <span className="text-rose-500">*</span></label>
                <select
                  value={revPaymentType}
                  onChange={(e) => setRevPaymentType(e.target.value as any)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md bg-white outline-none focus:border-blue-500"
                  disabled={isObserver}
                >
                  <option value="transfer">حواله بانکی</option>
                  <option value="card">کارت به کارت</option>
                  <option value="cash">نقدی</option>
                  <option value="cheque">چک صیادی</option>
                </select>
              </div>

              {revPaymentType === 'cheque' && (
                <div className="md:col-span-2 bg-blue-50/50 p-4 rounded-xl border border-blue-100 space-y-3 mt-1">
                  <h4 className="text-xs font-bold text-blue-800 flex items-center gap-1.5">
                    <span className="w-1.5 h-3 bg-blue-600 rounded-full" />
                    مشخصات چک صیادی
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1 font-semibold">شماره چک <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        required
                        value={chequeNumber}
                        onChange={(e) => setChequeNumber(e.target.value)}
                        placeholder="شماره صیادی چک"
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md outline-none font-mono focus:border-blue-500 bg-white"
                        disabled={isObserver}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1 font-semibold">تاریخ صدور <span className="text-rose-500">*</span></label>
                      <input
                        type="date"
                        required
                        value={chequeIssueDate}
                        onChange={(e) => setChequeIssueDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md outline-none focus:border-blue-500 bg-white"
                        disabled={isObserver}
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-600 mb-1 font-semibold">تاریخ سررسید <span className="text-rose-500">*</span></label>
                      <input
                        type="date"
                        required
                        value={chequeDueDate}
                        onChange={(e) => setChequeDueDate(e.target.value)}
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-200 rounded-md outline-none focus:border-blue-500 bg-white"
                        disabled={isObserver}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <input
                      id="chequeAddAsDoc"
                      type="checkbox"
                      checked={chequeAddAsDoc}
                      onChange={(e) => setChequeAddAsDoc(e.target.checked)}
                      className="w-4 h-4 text-blue-600 border-slate-300 rounded focus:ring-blue-500 cursor-pointer"
                      disabled={isObserver}
                    />
                    <label htmlFor="chequeAddAsDoc" className="text-xs font-semibold text-slate-700 cursor-pointer select-none">
                      افزودن خودکار اطلاعات چک به فایل‌ها و اسناد این پروژه
                    </label>
                  </div>
                </div>
              )}

              <div>
                <label className="block text-slate-500 mb-1">شماره پیگیری تراکنش / سند</label>
                <input
                  type="text"
                  value={revReferenceNumber}
                  onChange={(e) => setRevReferenceNumber(e.target.value)}
                  placeholder="مثال: REF-928312"
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none font-mono focus:border-blue-500"
                  disabled={isObserver}
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">شرح و توضیحات درآمد</label>
                <textarea
                  rows={2}
                  value={revDescription}
                  onChange={(e) => setRevDescription(e.target.value)}
                  placeholder="مثال: تسویه صورت‌وضعیت اول پروژه پرداخت"
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none resize-none focus:border-blue-500"
                  disabled={isObserver}
                />
              </div>

              <button
                type="submit"
                disabled={isObserver}
                className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold py-2 rounded-lg transition-colors shadow-sm shadow-blue-500/10 cursor-pointer"
              >
                {isObserver ? 'حالت فقط خواندنی فعال است' : (editingRevenue ? 'بروزرسانی تغییرات درآمد' : 'ثبت قطعی درآمد')}
              </button>
            </form>
          ) : (
            <form onSubmit={handleAddExp} className="space-y-3.5 text-xs font-semibold">
              {editingExpense && (
                <div className="bg-rose-50 text-rose-700 px-3 py-1.5 rounded-lg font-bold flex items-center justify-between text-[11px] mb-2">
                  <span>در حال ویرایش هزینه...</span>
                  <button type="button" onClick={cancelEditExpense} className="text-slate-400 hover:text-slate-600 font-extrabold text-xs">✖ انصراف</button>
                </div>
              )}
              <div>
                <label className="block text-slate-500 mb-1">پروژه مرتبط <span className="text-rose-500">*</span></label>
                <select
                  value={expProjectId}
                  onChange={(e) => setExpProjectId(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md bg-white outline-none focus:border-blue-500"
                  disabled={isObserver}
                >
                  <option value="">انتخاب پروژه</option>
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">دسته‌بندی هزینه <span className="text-rose-500">*</span></label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value as any)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md bg-white outline-none focus:border-blue-500"
                  disabled={isObserver}
                >
                  {Object.entries(categoryLabels).map(([key, value]) => (
                    <option key={key} value={key}>{value}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">مبلغ هزینه (تومان) <span className="text-rose-500">*</span></label>
                <input
                  type="number"
                  required
                  value={expAmount}
                  onChange={(e) => setExpAmount(e.target.value)}
                  placeholder="مبلغ کل هزینه"
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none font-mono focus:border-blue-500"
                  disabled={isObserver}
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">تاریخ فاکتور / هزینه <span className="text-rose-500">*</span></label>
                <input
                  type="date"
                  required
                  value={expDate}
                  onChange={(e) => setExpDate(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500"
                  disabled={isObserver}
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">شرح و بابت هزینه</label>
                <textarea
                  rows={2}
                  value={expDescription}
                  onChange={(e) => setExpDescription(e.target.value)}
                  placeholder="بابت پرداخت اجاره سرور لبه یا حقوق پرسنل..."
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none resize-none focus:border-blue-500"
                  disabled={isObserver}
                />
              </div>

              <button
                type="submit"
                disabled={isObserver}
                className="w-full bg-rose-600 hover:bg-rose-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold py-2 rounded-lg transition-colors shadow-sm shadow-rose-500/10 cursor-pointer"
              >
                {isObserver ? 'حالت فقط خواندنی فعال است' : (editingExpense ? 'بروزرسانی تغییرات هزینه' : 'ثبت فاکتور هزینه')}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Lists display columns */}
      <div className="lg:col-span-2 space-y-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          {financeTab === 'revenues' ? (
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">دفتر کل درآمدهای جاری</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">تراکنش‌های واریز شده وصول شده پروژه‌های هلدینگ</p>
                </div>
                <button
                  id="btn-export-revenues-csv"
                  onClick={handleExportRevenues}
                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <FileText size={12} />
                  خروجی اکسل (CSV)
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400">
                      <th className="pb-2 font-bold">پروژه</th>
                      <th className="pb-2 font-bold">کارفرما</th>
                      <th className="pb-2 font-bold">تاریخ</th>
                      <th className="pb-2 font-bold text-left">مبلغ کل</th>
                      {!isObserver && <th className="pb-2 text-center">عملیات</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-700">
                    {revenues.map((rev) => (
                      <tr key={rev.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 font-bold text-slate-800">
                          <div>{getProjectName(rev.projectId)}</div>
                          {rev.paymentType === 'cheque' && rev.chequeNumber && (
                            <div className="text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded mt-1 inline-block font-sans">
                              چک صیادی: {rev.chequeNumber} (سررسید: {rev.chequeDueDate})
                            </div>
                          )}
                        </td>
                        <td className="py-2.5 text-slate-500">{getClientName(rev.customerId)}</td>
                        <td className="py-2.5 font-mono text-slate-400 text-[11px]">{rev.date}</td>
                        <td className="py-2.5 text-left font-black text-emerald-600">{formatPrice(rev.amount)}</td>
                        {!isObserver && (
                          <td className="py-2.5 text-center">
                            <div className="flex justify-center items-center gap-1">
                              <button
                                id={`btn-edit-revenue-${rev.id}`}
                                onClick={() => startEditRevenue(rev)}
                                className="p-1 hover:bg-blue-50 text-blue-500 rounded transition-colors"
                                title="ویرایش درآمد"
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                id={`btn-delete-revenue-${rev.id}`}
                                onClick={() => setRevenueToDelete(rev)}
                                className="p-1 hover:bg-rose-50 text-rose-500 rounded transition-colors"
                                title="حذف درآمد"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-bold text-slate-800 text-sm">دفتر کل هزینه‌های جاری</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">فاکتورها و مدارک هزینه‌های پرداختی ثبت شده</p>
                </div>
                <button
                  id="btn-export-expenses-csv"
                  onClick={handleExportExpenses}
                  className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-bold px-2.5 py-1.5 rounded-lg flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <FileText size={12} />
                  خروجی اکسل (CSV)
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400">
                      <th className="pb-2 font-bold">پروژه</th>
                      <th className="pb-2 font-bold">دسته‌بندی</th>
                      <th className="pb-2 font-bold">تاریخ</th>
                      <th className="pb-2 font-bold text-left">مبلغ هزینه</th>
                      {!isObserver && <th className="pb-2 text-center">عملیات</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-700">
                    {expenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50/50">
                        <td className="py-2.5 font-bold text-slate-800">{getProjectName(exp.projectId)}</td>
                        <td className="py-2.5">
                          <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[9px] font-bold">
                            {categoryLabels[exp.category] || exp.category}
                          </span>
                        </td>
                        <td className="py-2.5 font-mono text-slate-400 text-[11px]">{exp.date}</td>
                        <td className="py-2.5 text-left font-black text-rose-600">{formatPrice(exp.amount)}</td>
                        {!isObserver && (
                          <td className="py-2.5 text-center">
                            <div className="flex justify-center items-center gap-1">
                              <button
                                id={`btn-edit-expense-${exp.id}`}
                                onClick={() => startEditExpense(exp)}
                                className="p-1 hover:bg-blue-50 text-blue-500 rounded transition-colors"
                                title="ویرایش هزینه"
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                id={`btn-delete-expense-${exp.id}`}
                                onClick={() => setExpenseToDelete(exp)}
                                className="p-1 hover:bg-rose-50 text-rose-500 rounded transition-colors"
                                title="حذف هزینه"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Delete Revenue Confirm Modal */}
      {revenueToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-in fade-in">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-100 text-right" dir="rtl">
            <div className="flex items-center gap-3 text-rose-600 mb-4">
              <div className="p-2 bg-rose-50 rounded-lg">
                <Trash2 size={20} />
              </div>
              <h3 className="font-bold text-lg text-slate-800">حذف ردیف درآمد</h3>
            </div>
            <p className="text-slate-600 text-sm leading-relaxed mb-6">
              آیا از حذف درآمد به مبلغ{' '}
              <strong className="text-rose-600 font-black">{formatPrice(revenueToDelete.amount)}</strong> مربوط به پروژه{' '}
              <strong className="text-slate-800 font-bold">{getProjectName(revenueToDelete.projectId)}</strong> با شرح «{revenueToDelete.description}» مطمئن هستید؟ این عمل غیرقابل بازگشت است.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setRevenueToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                disabled={isDeleting}
              >
                انصراف
              </button>
              <button
                onClick={handleConfirmDeleteRevenue}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <span className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <Trash2 size={14} />
                )}
                <span>حذف قطعی درآمد</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Expense Confirm Modal */}
      {expenseToDelete && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 transition-all animate-in fade-in">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-100 text-right" dir="rtl">
            <div className="flex items-center gap-3 text-rose-600 mb-4">
              <div className="p-2 bg-rose-50 rounded-lg">
                <Trash2 size={20} />
              </div>
              <h3 className="font-bold text-lg text-slate-800">حذف ردیف هزینه</h3>
            </div>
            <p className="text-slate-600 text-sm leading-relaxed mb-6">
              آیا از حذف هزینه به مبلغ{' '}
              <strong className="text-rose-600 font-black">{formatPrice(expenseToDelete.amount)}</strong> مربوط به پروژه{' '}
              <strong className="text-slate-800 font-bold">{getProjectName(expenseToDelete.projectId)}</strong> با شرح «{expenseToDelete.description}» مطمئن هستید؟ این عمل غیرقابل بازگشت است.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setExpenseToDelete(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors cursor-pointer"
                disabled={isDeleting}
              >
                انصراف
              </button>
              <button
                onClick={handleConfirmDeleteExpense}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <span className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <Trash2 size={14} />
                )}
                <span>حذف قطعی هزینه</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
