/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Settings, Save, AlertCircle, Building2, Bell, ShieldCheck, 
  CreditCard, Plus, Trash2, Copy, Check, Info, ToggleLeft, ToggleRight
} from 'lucide-react';
import { SystemSettings, User, BankCard } from '../types';

interface SettingsViewProps {
  settings: SystemSettings;
  currentUser: User | null;
  onSaveSettings: (settings: SystemSettings) => Promise<void>;
  bankCards?: BankCard[];
  onAddBankCard?: (card: Omit<BankCard, 'id'>) => Promise<any>;
  onDeleteBankCard?: (id: string) => Promise<void>;
}

export default function SettingsView({ 
  settings, 
  currentUser, 
  onSaveSettings,
  bankCards = [],
  onAddBankCard,
  onDeleteBankCard
}: SettingsViewProps) {
  // Sub-tab selection
  const [activeSubTab, setActiveSubTab] = useState<'general' | 'cards'>('general');

  // General settings state
  const [companyName, setCompanyName] = useState('');
  const [currency, setCurrency] = useState('تومان');
  const [defaultTaxPercent, setDefaultTaxPercent] = useState(9);
  const [fiscalYear, setFiscalYear] = useState('1405');
  const [notifyOnNewPayment, setNotifyOnNewPayment] = useState(true);
  const [notifyOnStatusChange, setNotifyOnStatusChange] = useState(true);
  const [defaultCompanyShare, setDefaultCompanyShare] = useState(25);

  // Bank Card form state
  const [cardHolder, setCardHolder] = useState('');
  const [bankName, setBankName] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [shabaNumber, setShabaNumber] = useState('');
  const [isActive, setIsActive] = useState(true);

  // UI state
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [cardAdding, setCardAdding] = useState(false);
  const [cardSuccess, setCardSuccess] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const canEditSettings = currentUser?.role === 'admin' || currentUser?.role === 'fin_manager';
  const canManageCards = currentUser?.role === 'admin' || currentUser?.role === 'fin_manager' || currentUser?.role === 'accountant';

  useEffect(() => {
    if (settings) {
      setCompanyName(settings.companyName);
      setCurrency(settings.currency);
      setDefaultTaxPercent(settings.defaultTaxPercent);
      setFiscalYear(settings.fiscalYear);
      setNotifyOnNewPayment(settings.notifyOnNewPayment);
      setNotifyOnStatusChange(settings.notifyOnStatusChange);
      setDefaultCompanyShare(settings.defaultCompanyShare || 25);
    }
  }, [settings]);

  // Helper: Convert to English digits
  const toEnglishDigits = (str: string) => {
    return str.replace(/[۰-۹]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1728))
              .replace(/[٠-٩]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 1632));
  };

  // Helper: Card number input formatter
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = toEnglishDigits(e.target.value).replace(/\D/g, '');
    if (value.length > 16) {
      value = value.slice(0, 16);
    }
    setCardNumber(value);
  };

  // Helper: Shaba number formatter
  const handleShabaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = toEnglishDigits(e.target.value).toUpperCase();
    // Shaba starts with IR (optional) and contains up to 24 digits
    value = value.replace(/[^A-Z0-9]/g, '');
    if (value.length > 26) {
      value = value.slice(0, 26);
    }
    setShabaNumber(value);
  };

  // Format card number with space grouping for display (e.g. 6037 9919 1234 5678)
  const formatCardForDisplay = (num: string) => {
    const clean = num.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = clean.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length > 0) {
      return parts.join(' - ');
    } else {
      return num;
    }
  };

  // Format Shaba for display (e.g. IR12-0170-0000-0012-3456-7890-12)
  const formatShabaForDisplay = (shaba: string) => {
    if (!shaba) return '';
    let clean = shaba.replace(/[^A-Z0-9]/gi, '').toUpperCase();
    if (!clean.startsWith('IR')) {
      clean = 'IR' + clean;
    }
    // group 2 + 4 + 4 + 4 + 4 + 4 + 2
    const parts = [];
    parts.push(clean.substring(0, 2)); // IR
    for (let i = 2, len = clean.length; i < len; i += 4) {
      parts.push(clean.substring(i, i + 4));
    }
    return parts.join(' - ');
  };

  // Get gradient background for the bank card based on name
  const getCardGradient = (bank: string) => {
    const name = bank.trim();
    if (name.includes('ملی')) {
      return 'from-blue-600 via-blue-700 to-cyan-700 text-white';
    }
    if (name.includes('ملت')) {
      return 'from-rose-700 via-red-800 to-slate-900 text-white';
    }
    if (name.includes('سامان')) {
      return 'from-cyan-600 via-blue-600 to-indigo-800 text-white';
    }
    if (name.includes('پاسارگاد')) {
      return 'from-amber-600 via-amber-700 to-stone-900 text-white';
    }
    if (name.includes('تجارت')) {
      return 'from-emerald-600 via-teal-700 to-cyan-900 text-white';
    }
    if (name.includes('صادرات')) {
      return 'from-indigo-700 via-violet-800 to-slate-900 text-white';
    }
    if (name.includes('پارسیان')) {
      return 'from-amber-700 via-amber-800 to-yellow-600 text-white';
    }
    // Default elegant slate metallic
    return 'from-slate-700 via-slate-800 to-zinc-900 text-white';
  };

  const handleGeneralSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditSettings) return;
    setSaving(true);
    try {
      await onSaveSettings({
        companyName,
        currency,
        defaultTaxPercent: Number(defaultTaxPercent),
        fiscalYear,
        notifyOnNewPayment,
        notifyOnStatusChange,
        defaultCompanyShare: Number(defaultCompanyShare)
      });
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleCardSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageCards) return;
    if (!cardHolder || !bankName || cardNumber.length !== 16) {
      alert('لطفاً اطلاعات ضروری را با فرمت معتبر (شماره کارت ۱۶ رقمی) وارد کنید.');
      return;
    }

    setCardAdding(true);
    try {
      // Ensure Shaba starts with IR if specified
      let formattedShaba = shabaNumber.trim();
      if (formattedShaba && !formattedShaba.toUpperCase().startsWith('IR')) {
        formattedShaba = 'IR' + formattedShaba;
      }

      if (onAddBankCard) {
        await onAddBankCard({
          cardHolder: cardHolder.trim(),
          bankName: bankName.trim(),
          cardNumber,
          shabaNumber: formattedShaba,
          isActive
        });
      }

      setCardHolder('');
      setBankName('');
      setCardNumber('');
      setShabaNumber('');
      setIsActive(true);
      setCardSuccess(true);
      setTimeout(() => setCardSuccess(false), 3000);
    } catch (err) {
      console.error(err);
    } finally {
      setCardAdding(false);
    }
  };

  const handleDeleteCard = (id: string) => {
    if (!canManageCards) return;
    setDeletingId(id);
  };

  const confirmDeleteCard = async (id: string) => {
    if (onDeleteBankCard) {
      try {
        await onDeleteBankCard(id);
      } catch (e) {
        console.error(e);
      }
    }
    setDeletingId(null);
  };

  const cancelDeleteCard = () => {
    setDeletingId(null);
  };

  const handleCopyText = (text: string, id: string, type: 'number' | 'shaba') => {
    navigator.clipboard.writeText(text);
    setCopiedId(`${id}-${type}`);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const popularBanks = ['بانک ملی', 'بانک ملت', 'بانک سامان', 'بانک تجارت', 'بانک صادرات', 'بانک پاسارگاد', 'بانک پارسیان'];

  return (
    <div id="settings-view-root" className="max-w-4xl mx-auto space-y-4 text-xs font-sans">
      {/* View Header */}
      <div id="settings-header" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-sm font-bold text-slate-800">تنظیمات و پیکربندی سیستم</h2>
          <p className="text-[11px] text-slate-500 mt-0.5">مدیریت پارامترهای عمومی، درصد مالیات، سال فعال مالی و حساب‌ها و کارت‌های بانکی سازمان</p>
        </div>

        {/* Tab Selection buttons */}
        <div className="flex gap-1.5 bg-slate-100 p-1 rounded-lg border border-slate-200 w-full sm:w-auto">
          <button
            onClick={() => setActiveSubTab('general')}
            className={`flex-1 sm:flex-initial px-3.5 py-1.5 font-bold rounded-md transition-all text-[11px] cursor-pointer flex items-center justify-center gap-1.5 ${
              activeSubTab === 'general' ? 'bg-white text-blue-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <Settings size={14} />
            <span>تنظیمات عمومی</span>
          </button>
          <button
            onClick={() => setActiveSubTab('cards')}
            className={`flex-1 sm:flex-initial px-3.5 py-1.5 font-bold rounded-md transition-all text-[11px] cursor-pointer flex items-center justify-center gap-1.5 ${
              activeSubTab === 'cards' ? 'bg-white text-blue-600 shadow-sm border border-slate-200' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            <CreditCard size={14} />
            <span>کارت‌های بانکی</span>
            {bankCards.length > 0 && (
              <span className="bg-blue-600 text-white text-[9px] px-1.5 py-0.2 rounded-full font-mono font-bold">
                {bankCards.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeSubTab === 'general' ? (
        <form onSubmit={handleGeneralSubmit} className="space-y-4">
          {/* Company Settings */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3.5">
            <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 mb-1">
              <Building2 size={15} className="text-slate-400" />
              <h3 className="font-bold text-slate-800 text-xs">پیکربندی سازمان و ارز</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 font-semibold">
              <div>
                <label className="block text-slate-500 mb-1">نام هلدینگ / شرکت رسمی <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  disabled={!canEditSettings}
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500 bg-white"
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">واحد پول پیش‌فرض سیستم <span className="text-rose-500">*</span></label>
                <select
                  disabled={!canEditSettings}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md bg-white outline-none focus:border-blue-500"
                >
                  <option value="تومان">تومان ایران (تومان)</option>
                  <option value="ریال">ریال ایران (ریال)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 font-semibold">
              <div>
                <label className="block text-slate-500 mb-1">درصد مالیات پیش‌فرض (ارزش افزوده) <span className="text-rose-500">*</span></label>
                <input
                  type="number"
                  required
                  disabled={!canEditSettings}
                  value={defaultTaxPercent}
                  onChange={(e) => setDefaultTaxPercent(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">سال مالی فعال <span className="text-rose-500">*</span></label>
                <input
                  type="text"
                  required
                  disabled={!canEditSettings}
                  value={fiscalYear}
                  onChange={(e) => setFiscalYear(e.target.value)}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-500 mb-1">سهم پیش‌فرض شرکت (٪) <span className="text-rose-500">*</span></label>
                <input
                  type="number"
                  required
                  min="0"
                  max="100"
                  disabled={!canEditSettings}
                  value={defaultCompanyShare}
                  onChange={(e) => setDefaultCompanyShare(Number(e.target.value))}
                  className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Notifications and Alerts */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3.5">
            <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 mb-1">
              <Bell size={15} className="text-slate-400" />
              <h3 className="font-bold text-slate-800 text-xs">اعلان‌ها و هشدارهای مالی</h3>
            </div>

            <div className="space-y-2.5 font-bold text-slate-600">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canEditSettings}
                  checked={notifyOnNewPayment}
                  onChange={(e) => setNotifyOnNewPayment(e.target.checked)}
                  className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
                <span>ارسال اعلان سیستمی به حسابداران پس از دریافت هر پیش‌پرداخت جدید</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!canEditSettings}
                  checked={notifyOnStatusChange}
                  onChange={(e) => setNotifyOnStatusChange(e.target.checked)}
                  className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
                />
                <span>اطلاع‌رسانی به مدیر پروژه پس از ثبت و تسویه نهایی هزینه‌های مستقیم پروژه</span>
              </label>
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex justify-between items-center bg-slate-50 p-3 rounded-lg border border-slate-100">
            <p className="text-slate-400 text-[11px] flex items-center gap-1 font-medium">
              <ShieldCheck size={13} />
              <span>تنظیمات عمومی توسط مدیر مالی یا مدیر کل قابل تغییر است.</span>
            </p>

            {canEditSettings && (
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-1.5 rounded-md transition-colors cursor-pointer text-xs"
              >
                <Save size={13} />
                <span>{saving ? 'در حال ذخیره‌سازی...' : 'ذخیره تنظیمات'}</span>
              </button>
            )}
          </div>

          {success && (
            <div className="p-2.5 bg-blue-50 border border-blue-100 text-blue-700 rounded-lg font-bold text-center animate-pulse">
              تنظیمات کلی سامانه با موفقیت ذخیره و در تمام بخش‌ها اعمال گردید.
            </div>
          )}
        </form>
      ) : (
        /* Bank Card Management Sub-Tab */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          
          {/* Add Bank Card Form (4 columns in lg, full in normal) */}
          <div className="lg:col-span-5 bg-white p-4 rounded-xl border border-slate-200 shadow-sm h-fit space-y-4">
            <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2 mb-1">
              <Plus size={15} className="text-blue-600" />
              <h3 className="font-bold text-slate-800 text-xs">ثبت کارت بانکی جدید</h3>
            </div>

            {canManageCards ? (
              <form onSubmit={handleCardSubmit} className="space-y-3 font-semibold">
                <div>
                  <label className="block text-slate-500 mb-1">نام صاحب حساب / کارت <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: شرکت اندیشه اندیشان"
                    value={cardHolder}
                    onChange={(e) => setCardHolder(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500 bg-white"
                  />
                </div>

                <div>
                  <label className="block text-slate-500 mb-1">نام بانک <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    placeholder="مثال: بانک ملی، بانک ملت"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500 bg-white"
                  />
                  {/* Quick Select Buttons */}
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {popularBanks.map((bank) => (
                      <button
                        type="button"
                        key={bank}
                        onClick={() => setBankName(bank)}
                        className="text-[9px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-0.5 rounded transition-all cursor-pointer"
                      >
                        {bank}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-slate-500 mb-1">شماره کارت (۱۶ رقمی) <span className="text-rose-500">*</span></label>
                  <input
                    type="text"
                    required
                    pattern="\d*"
                    maxLength={16}
                    placeholder="xxxx xxxx xxxx xxxx"
                    value={cardNumber}
                    onChange={handleCardNumberChange}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500 font-mono tracking-widest text-left"
                    dir="ltr"
                  />
                  {cardNumber.length > 0 && cardNumber.length < 16 && (
                    <p className="text-[10px] text-amber-600 mt-0.5 font-bold flex items-center gap-1">
                      <AlertCircle size={10} />
                      <span>شماره کارت باید ۱۶ رقم باشد (در حال حاضر {cardNumber.length} رقم)</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-slate-500 mb-1">شماره شبا (اختیاری)</label>
                  <div className="relative flex items-center" dir="ltr">
                    <span className="absolute left-3 font-mono font-bold text-slate-400">IR</span>
                    <input
                      type="text"
                      placeholder="24 رقم بعد از IR"
                      value={shabaNumber.replace(/^IR/i, '')}
                      onChange={handleShabaChange}
                      className="w-full pl-8 pr-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500 font-mono tracking-wider"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between py-1 bg-slate-50 px-2.5 rounded-md border border-slate-100">
                  <span className="text-slate-600 text-[10px]">وضعیت کارت (جهت استفاده در فاکتورها)</span>
                  <button
                    type="button"
                    onClick={() => setIsActive(!isActive)}
                    className="text-slate-600 hover:text-blue-600 cursor-pointer"
                  >
                    {isActive ? (
                      <span className="flex items-center gap-1 font-bold text-emerald-600">
                        <ToggleRight size={20} />
                        فعال
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 font-bold text-slate-400">
                        <ToggleLeft size={20} />
                        غیرفعال
                      </span>
                    )}
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={cardAdding || cardNumber.length !== 16}
                  className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold py-1.5 rounded-md transition-colors cursor-pointer text-xs"
                >
                  <Plus size={14} />
                  <span>{cardAdding ? 'در حال ثبت...' : 'افزودن کارت بانکی'}</span>
                </button>

                {cardSuccess && (
                  <div className="p-2 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded text-center font-bold">
                    کارت بانکی جدید با موفقیت به سیستم اضافه شد.
                  </div>
                )}
              </form>
            ) : (
              <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-lg text-center font-bold">
                شما دسترسی کافی برای مدیریت کارت‌های بانکی را ندارید.
              </div>
            )}
          </div>

          {/* Cards List Panel (7 columns in lg, full in normal) */}
          <div className="lg:col-span-7 bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex justify-between items-center border-b border-slate-100 pb-2 mb-1">
              <div className="flex items-center gap-1.5">
                <CreditCard size={15} className="text-slate-400" />
                <h3 className="font-bold text-slate-800 text-xs">کارت‌های بانکی تعریف شده</h3>
              </div>
              <span className="text-[10px] text-slate-400 font-bold">تعداد کل: {bankCards.length} کارت</span>
            </div>

            {bankCards.length === 0 ? (
              <div className="py-12 text-center text-slate-400 space-y-2 border-2 border-dashed border-slate-100 rounded-xl">
                <CreditCard size={32} className="mx-auto text-slate-300 stroke-[1.5]" />
                <p className="font-bold">هیچ کارت بانکی در سیستم ثبت نشده است.</p>
                <p className="text-[10px] text-slate-400">کارت‌های بانکی را جهت استفاده سریع در ثبت تسویه‌ها و حسابرسی استفاده کنید.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {bankCards.map((card) => (
                  <div 
                    key={card.id}
                    className={`relative rounded-xl p-4 bg-gradient-to-br shadow-md hover:shadow-lg transition-all duration-300 ${getCardGradient(card.bankName)}`}
                  >
                    {/* Delete Confirmation Overlay */}
                    {deletingId === card.id && (
                      <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-10 rounded-xl flex flex-col items-center justify-center p-4 text-center">
                        <AlertCircle className="text-rose-500 mb-2" size={24} />
                        <p className="text-white font-bold text-xs mb-3">آیا از حذف این کارت اطمینان دارید؟</p>
                        <div className="flex gap-2">
                          <button
                            onClick={() => confirmDeleteCard(card.id)}
                            className="bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer"
                          >
                            بله، حذف کن
                          </button>
                          <button
                            onClick={cancelDeleteCard}
                            className="bg-slate-600 hover:bg-slate-500 text-white px-3 py-1.5 rounded-md text-[10px] font-bold transition-colors cursor-pointer"
                          >
                            انصراف
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Card design markup */}
                    <div className="space-y-4">
                      {/* Bank and Chip logo line */}
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <div className="font-bold text-[13px] tracking-wide font-sans flex items-center gap-1.5">
                            <span className="w-1.5 h-3.5 bg-white/35 rounded-sm"></span>
                            {card.bankName}
                          </div>
                          <div className="flex items-center gap-1 bg-black/10 px-1.5 py-0.5 rounded-full">
                            <span className={`w-1.5 h-1.5 rounded-full ${card.isActive ? 'bg-emerald-400 animate-pulse' : 'bg-stone-400'}`}></span>
                            <span className="text-[8px] font-bold opacity-90">{card.isActive ? 'فعال' : 'غیرفعال'}</span>
                          </div>
                        </div>
                        {/* Golden Electronic Chip design representation */}
                        <div className="w-7 h-5.5 bg-gradient-to-r from-yellow-300 to-amber-400 rounded-md border border-amber-500/20 relative overflow-hidden opacity-90">
                          <div className="absolute inset-x-0 top-1/2 h-[1px] bg-amber-600/35"></div>
                          <div className="absolute inset-y-0 left-1/2 w-[1px] bg-amber-600/35"></div>
                          <div className="absolute top-1 left-2 w-3 h-3.5 rounded-sm border border-amber-600/25"></div>
                        </div>
                      </div>

                      {/* Card Number block with copy option */}
                      <div className="py-1">
                        <p className="text-[9px] opacity-75 mb-0.5">شماره کارت</p>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold tracking-widest leading-none block pt-0.5 select-all" dir="ltr">
                            {formatCardForDisplay(card.cardNumber)}
                          </span>
                          <button
                            onClick={() => handleCopyText(card.cardNumber, card.id, 'number')}
                            className="p-1 rounded bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
                            title="کپی شماره کارت"
                          >
                            {copiedId === `${card.id}-number` ? (
                              <Check size={10} className="text-emerald-300" />
                            ) : (
                              <Copy size={10} className="opacity-80" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Cardholder Name and Shaba */}
                      <div className="pt-1.5 border-t border-white/10 flex justify-between items-end">
                        <div>
                          <p className="text-[8px] opacity-75 leading-none mb-0.5">صاحب کارت</p>
                          <p className="font-extrabold text-[10px] tracking-wide">{card.cardHolder}</p>
                        </div>
                        
                        <div className="flex items-end gap-3">
                          {card.shabaNumber && (
                            <div className="text-left font-semibold">
                              <p className="text-[8px] opacity-75 leading-none mb-0.5 text-right">شماره شبا</p>
                              <div className="flex items-center gap-1 justify-end">
                                <span className="font-mono text-[9px] opacity-95 select-all" dir="ltr">
                                  {card.shabaNumber.substring(0, 8)}...
                                </span>
                                <button
                                  onClick={() => handleCopyText(card.shabaNumber!, card.id, 'shaba')}
                                  className="p-0.5 rounded bg-white/10 hover:bg-white/20 text-white transition-all cursor-pointer"
                                  title="کپی شماره شبا"
                                >
                                  {copiedId === `${card.id}-shaba` ? (
                                    <Check size={8} className="text-emerald-300" />
                                  ) : (
                                    <Copy size={8} className="opacity-80" />
                                  )}
                                </button>
                              </div>
                            </div>
                          )}
                          
                          {/* Delete button */}
                          {canManageCards && deletingId !== card.id && (
                            <button
                              onClick={() => handleDeleteCard(card.id)}
                              className="p-1.5 rounded-full bg-black/10 hover:bg-rose-500/80 text-white/90 hover:text-white transition-colors cursor-pointer z-0"
                              title="حذف کارت"
                            >
                              <Trash2 size={13} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Quick Helper Tips */}
            <div className="p-3 bg-blue-50/50 rounded-xl border border-blue-100 flex gap-2 text-blue-800 text-[10px] font-bold">
              <Info size={14} className="text-blue-600 shrink-0 mt-0.5" />
              <div className="space-y-1 leading-relaxed">
                <p className="text-[11px] font-extrabold">راهنمای کپی سریع اطلاعات</p>
                <p className="text-blue-700/90">با کلیک روی آیکون کپی در کنار شماره کارت و شماره شبا، اطلاعات فوراً در کلیپ‌بورد کپی می‌شوند و جهت واریز یا تبادل در پیام‌رسان‌ها آماده خواهند بود.</p>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
