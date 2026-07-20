/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Percent, PieChart, Info, CheckCircle, AlertTriangle, Save, Briefcase, Award } from 'lucide-react';
import { Project, ProfitShare, Revenue, Expense, User, SystemSettings } from '../types';

interface ProfitSharingViewProps {
  projects: Project[];
  revenues: Revenue[];
  expenses: Expense[];
  profitShares: ProfitShare[];
  currentUser: User | null;
  onSaveProfitShare: (share: Omit<ProfitShare, 'id'>) => Promise<void>;
  currency: string;
  settings?: SystemSettings;
}

export default function ProfitSharingView({
  projects,
  revenues,
  expenses,
  profitShares,
  currentUser,
  onSaveProfitShare,
  currency,
  settings
}: ProfitSharingViewProps) {
  const [selectedProjectId, setSelectedProjectId] = useState('');
  
  // Partner configurations
  const [partner1Name, setPartner1Name] = useState('شریک اول');
  const [partner1Percent, setPartner1Percent] = useState('40');
  const [partner1Note, setPartner1Note] = useState('');

  const [partner2Name, setPartner2Name] = useState('شریک دوم');
  const [partner2Percent, setPartner2Percent] = useState('35');
  const [partner2Note, setPartner2Note] = useState('');

  const [partner3Name, setPartner3Name] = useState('-');
  const [partner3Percent, setPartner3Percent] = useState('0');
  const [partner3Note, setPartner3Note] = useState('');

  const [companyPercent, setCompanyPercent] = useState(settings?.defaultCompanyShare?.toString() || '25');
  const [companyNote, setCompanyNote] = useState('سهم ثابت هلدینگ');

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const isObserver = currentUser?.role === 'observer';

  // Load existing share config on project selection
  useEffect(() => {
    if (!selectedProjectId) return;
    const share = profitShares.find(s => s.projectId === selectedProjectId);
    if (share) {
      setPartner1Name(share.partner1Name);
      setPartner1Percent(share.partner1Percent.toString());
      setPartner1Note(share.partner1Note || '');
      setPartner2Name(share.partner2Name);
      setPartner2Percent(share.partner2Percent.toString());
      setPartner2Note(share.partner2Note || '');
      setPartner3Name(share.partner3Name);
      setPartner3Percent(share.partner3Percent.toString());
      setPartner3Note(share.partner3Note || '');
      setCompanyPercent(share.companyPercent.toString());
      setCompanyNote(share.companyNote || '');
    } else {
      const compShare = settings?.defaultCompanyShare || 25;
      const defaultP1 = 100 - compShare - 35; // keep p2 at 35, adjust p1
      setPartner1Name('شریک اول');
      setPartner1Percent(Math.max(0, defaultP1).toString());
      setPartner1Note('');
      setPartner2Name('شریک دوم');
      setPartner2Percent('35');
      setPartner2Note('');
      setPartner3Name('-');
      setPartner3Percent('0');
      setPartner3Note('');
      setCompanyPercent(compShare.toString());
      setCompanyNote('سهم ثابت هلدینگ');
    }
    setErrorMsg('');
    setSuccessMsg('');
  }, [selectedProjectId, profitShares]);

  // Calculations
  const selectedProject = projects.find(p => p.id === selectedProjectId);
  const projectRevenues = revenues.filter(r => r.projectId === selectedProjectId);
  const projectExpenses = expenses.filter(e => e.projectId === selectedProjectId);

  const totalRev = projectRevenues.reduce((acc, r) => acc + r.amount, 0);
  const totalExp = projectExpenses.reduce((acc, e) => acc + e.amount, 0);
  const grossProfit = totalRev - totalExp;
  const taxPercent = selectedProject ? selectedProject.defaultTaxPercent : (settings?.defaultTaxPercent ?? 9);
  const taxAmount = (totalRev * taxPercent) / 100;
  const netProfit = Math.max(0, grossProfit - taxAmount);

  const p1 = Number(partner1Percent || 0);
  const p2 = Number(partner2Percent || 0);
  const p3 = Number(partner3Percent || 0);
  const comp = Number(companyPercent || 0);
  const sumPercent = p1 + p2 + p3 + comp;

  const p1ShareAmount = (netProfit * p1) / 100;
  const p2ShareAmount = (netProfit * p2) / 100;
  const p3ShareAmount = (netProfit * p3) / 100;
  const compShareAmount = (netProfit * comp) / 100;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isObserver) return;
    if (!selectedProjectId) {
      setErrorMsg('لطفاً ابتدا پروژه را انتخاب کنید.');
      return;
    }

    if (sumPercent !== 100) {
      setErrorMsg('خطا: مجموع درصدهای شرکا و شرکت باید دقیقاً برابر با ۱۰۰ باشد.');
      setSuccessMsg('');
      return;
    }

    setErrorMsg('');
    await onSaveProfitShare({
      projectId: selectedProjectId,
      partner1Name,
      partner1Percent: p1,
      partner1Note,
      partner2Name,
      partner2Percent: p2,
      partner2Note,
      partner3Name,
      partner3Percent: p3,
      partner3Note,
      companyPercent: comp,
      companyNote
    });
    setSuccessMsg('تنظیمات درصد و سهم طرفین با موفقیت تایید و ذخیره شد.');
  };

  const formatPrice = (value: number) => {
    return `${value.toLocaleString('fa-IR')} ${currency}`;
  };

  return (
    <div id="profit-sharing-root" className="grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
      {/* Configuration Column */}
      <div className="lg:col-span-2 space-y-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h2 className="text-sm font-bold text-slate-800">تنظیمات توزیع و تقسیم سود</h2>
            <p className="text-[11px] text-slate-400 mt-0.5 font-medium">تقسیم سهام شرکای پروژه به صورت درصدی با مجموع صد درصد</p>
          </div>

          {/* Project dropdown */}
          <div className="font-semibold">
            <label className="block text-slate-500 mb-1">انتخاب پروژه جهت تقسیم منافع <span className="text-rose-500">*</span></label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full px-3 py-1.5 border border-slate-200 rounded-md bg-white outline-none focus:border-blue-500"
            >
              <option value="">-- انتخاب پروژه --</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
              ))}
            </select>
          </div>

          {selectedProjectId && (
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 flex justify-between font-semibold text-[11px]">
              <div>
                <p className="text-slate-400 font-medium">سود ناخالص پروژه</p>
                <p className="text-slate-800 font-bold mt-0.5">{formatPrice(grossProfit)}</p>
              </div>
              <div className="text-left">
                <p className="text-blue-600 font-bold">مبنای سود خالص (پس از مالیات)</p>
                <p className="text-blue-700 font-black mt-0.5">{formatPrice(netProfit)}</p>
              </div>
            </div>
          )}

          {selectedProjectId && (
            <form onSubmit={handleSave} className="space-y-4">
              {errorMsg && (
                <div className="p-2.5 bg-rose-50 border border-rose-100 text-rose-600 rounded-lg text-[11px] font-bold flex items-center gap-1.5">
                  <AlertTriangle size={13} />
                  <span>{errorMsg}</span>
                </div>
              )}

              {successMsg && (
                <div className="p-2.5 bg-blue-50 border border-blue-100 text-blue-700 rounded-lg text-[11px] font-bold flex items-center gap-1.5">
                  <CheckCircle size={13} />
                  <span>{successMsg}</span>
                </div>
              )}

              {/* Dynamic Partner forms */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-semibold text-[11px]">
                {/* Partner 1 */}
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-2">
                  <h4 className="font-bold text-slate-800 flex items-center gap-1.5 pb-1.5 border-b border-slate-200">
                    <Award size={13} className="text-slate-400" />
                    <span>مشخصات شریک اول</span>
                  </h4>
                  <div>
                    <label className="block text-slate-400 mb-1">نام کامل</label>
                    <input 
                      type="text" 
                      value={partner1Name} 
                      onChange={(e) => setPartner1Name(e.target.value)}
                      className="w-full p-1.5 border border-slate-200 rounded-md bg-white outline-none focus:border-blue-500"
                      disabled={isObserver}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">درصد سهم (٪)</label>
                    <input 
                      type="number" 
                      value={partner1Percent} 
                      onChange={(e) => setPartner1Percent(e.target.value)}
                      className="w-full p-1.5 border border-slate-200 rounded-md bg-white font-mono outline-none focus:border-blue-500"
                      disabled={isObserver}
                    />
                  </div>
                  <div className="pt-1">
                    <p className="text-[9px] text-slate-400 font-medium">سود تخصیص یافته:</p>
                    <p className="text-xs font-black text-slate-800 mt-0.5">{formatPrice(p1ShareAmount)}</p>
                  </div>
                </div>

                {/* Partner 2 */}
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-2">
                  <h4 className="font-bold text-slate-800 flex items-center gap-1.5 pb-1.5 border-b border-slate-200">
                    <Award size={13} className="text-slate-400" />
                    <span>مشخصات شریک دوم</span>
                  </h4>
                  <div>
                    <label className="block text-slate-400 mb-1">نام کامل</label>
                    <input 
                      type="text" 
                      value={partner2Name} 
                      onChange={(e) => setPartner2Name(e.target.value)}
                      className="w-full p-1.5 border border-slate-200 rounded-md bg-white outline-none focus:border-blue-500"
                      disabled={isObserver}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">درصد سهم (٪)</label>
                    <input 
                      type="number" 
                      value={partner2Percent} 
                      onChange={(e) => setPartner2Percent(e.target.value)}
                      className="w-full p-1.5 border border-slate-200 rounded-md bg-white font-mono outline-none focus:border-blue-500"
                      disabled={isObserver}
                    />
                  </div>
                  <div className="pt-1">
                    <p className="text-[9px] text-slate-400 font-medium">سود تخصیص یافته:</p>
                    <p className="text-xs font-black text-slate-800 mt-0.5">{formatPrice(p2ShareAmount)}</p>
                  </div>
                </div>

                {/* Partner 3 */}
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100 space-y-2">
                  <h4 className="font-bold text-slate-800 flex items-center gap-1.5 pb-1.5 border-b border-slate-200">
                    <Award size={13} className="text-slate-400" />
                    <span>مشخصات شریک سوم (اختیاری)</span>
                  </h4>
                  <div>
                    <label className="block text-slate-400 mb-1">نام کامل</label>
                    <input 
                      type="text" 
                      value={partner3Name} 
                      onChange={(e) => setPartner3Name(e.target.value)}
                      className="w-full p-1.5 border border-slate-200 rounded-md bg-white outline-none focus:border-blue-500"
                      disabled={isObserver}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">درصد سهم (٪)</label>
                    <input 
                      type="number" 
                      value={partner3Percent} 
                      onChange={(e) => setPartner3Percent(e.target.value)}
                      className="w-full p-1.5 border border-slate-200 rounded-md bg-white font-mono outline-none focus:border-blue-500"
                      disabled={isObserver}
                    />
                  </div>
                  <div className="pt-1">
                    <p className="text-[9px] text-slate-400 font-medium">سود تخصیص یافته:</p>
                    <p className="text-xs font-black text-slate-800 mt-0.5">{formatPrice(p3ShareAmount)}</p>
                  </div>
                </div>

                {/* Company fixed Share */}
                <div className="p-3 bg-slate-900 text-white rounded-lg border border-slate-800 space-y-2">
                  <h4 className="font-bold text-blue-400 flex items-center gap-1.5 pb-1.5 border-b border-slate-800">
                    <Percent size={13} className="text-blue-400" />
                    <span>سهم اختصاصی شرکت</span>
                  </h4>
                  <div>
                    <label className="block text-slate-400 mb-1">شرح بابت</label>
                    <input 
                      type="text" 
                      value={companyNote} 
                      onChange={(e) => setCompanyNote(e.target.value)}
                      className="w-full p-1.5 border border-slate-700 rounded-md bg-slate-800 text-slate-300 outline-none focus:border-blue-500"
                      disabled={isObserver}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">درصد سهم شرکت (٪)</label>
                    <input 
                      type="number" 
                      value={companyPercent} 
                      onChange={(e) => setCompanyPercent(e.target.value)}
                      className="w-full p-1.5 border border-slate-700 rounded-md bg-slate-800 text-blue-400 font-mono font-bold outline-none focus:border-blue-500"
                      disabled={isObserver}
                    />
                  </div>
                  <div className="pt-1">
                    <p className="text-[9px] text-slate-400 font-medium">سود هلدینگ:</p>
                    <p className="text-xs font-black text-blue-400 mt-0.5">{formatPrice(compShareAmount)}</p>
                  </div>
                </div>
              </div>

              {/* Total checking meter */}
              <div className={`p-3 rounded-lg text-[11px] font-bold flex justify-between items-center ${
                sumPercent === 100 ? 'bg-blue-50 text-blue-800 border border-blue-100' : 'bg-rose-50 text-rose-800 border border-rose-100'
              }`}>
                <div className="flex items-center gap-1.5">
                  {sumPercent === 100 ? <CheckCircle size={14} /> : <AlertTriangle size={14} />}
                  <span>جمع کل درصدهای وارد شده:</span>
                </div>
                <span className="font-mono text-xs">{sumPercent}٪</span>
              </div>

              {!isObserver && (
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-lg transition-colors cursor-pointer text-xs"
                >
                  <Save size={14} />
                  <span>ثبت و ذخیره تنظیمات توزیع منافع</span>
                </button>
              )}
            </form>
          )}

          {!selectedProjectId && (
            <p className="text-[11px] text-slate-400 text-center py-8 font-bold">برای تنظیم و مشاهده جدول تقسیم سود، ابتدا یک پروژه را از بالا انتخاب کنید.</p>
          )}
        </div>
      </div>

      {/* Dynamic Standard Guidance Side Column */}
      <div className="lg:col-span-1">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex items-center gap-1.5 border-b border-slate-100 pb-2">
            <Info className="text-amber-500" size={16} />
            <h3 className="font-bold text-slate-800 text-xs">
              {selectedProject ? `تراز مالی زنده: ${selectedProject.name}` : 'راهنما و مثال استاندارد محاسباتی'}
            </h3>
          </div>
          <div className="text-[11px] text-slate-500 leading-relaxed space-y-3">
            <p>
              {selectedProject 
                ? 'محاسبه سهم هر یک از شرکا بر اساس تراز زنده درآمدها و هزینه‌های ثبت شده در سیستم برای این پروژه:' 
                : 'این سیستم سهم هر یک از شرکا را بر اساس تراز زنده درآمدها و هزینه‌های وصولی محاسبه می‌نماید.'}
            </p>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100 space-y-1.5 font-semibold">
              <p>
                <span className="text-slate-400">{selectedProject ? 'مجموع وصولی (درآمد):' : 'مبلغ قرارداد:'}</span>{' '}
                <b className="font-mono text-slate-700">{selectedProject ? formatPrice(totalRev) : '۵۰۰,۰۰۰,۰۰۰ تومان'}</b>
              </p>
              <p>
                <span className="text-slate-400">کل هزینه‌ها:</span>{' '}
                <b className="font-mono text-slate-700">{selectedProject ? formatPrice(totalExp) : '۱۷۰,۰۰۰,۰۰۰ تومان'}</b>
              </p>
              <p className="border-b border-slate-200 pb-1.5">
                <span className="text-slate-400">{selectedProject ? 'سود خالص (پس از مالیات):' : 'سود خالص پروژه:'}</span>{' '}
                <b className="font-mono text-emerald-600">{selectedProject ? formatPrice(netProfit) : '۳۳۰,۰۰۰,۰۰۰ تومان'}</b>
              </p>
              <p>
                <span className="text-slate-400">{selectedProject ? `${partner1Name || 'شریک اول'} (${p1}٪):` : 'درصد شریک اول (۴۰٪):'}</span>{' '}
                <b className="font-mono text-slate-700">{selectedProject ? formatPrice(p1ShareAmount) : '۱۳۲,۰۰۰,۰۰۰ تومان'}</b>
              </p>
              <p>
                <span className="text-slate-400">{selectedProject ? `${partner2Name || 'شریک دوم'} (${p2}٪):` : 'درصد شریک دوم (۳۵٪):'}</span>{' '}
                <b className="font-mono text-slate-700">{selectedProject ? formatPrice(p2ShareAmount) : '۱۱۵,۵۰۰,۰۰۰ تومان'}</b>
              </p>
              {selectedProject && p3 > 0 && (
                <p>
                  <span className="text-slate-400">{`${partner3Name || 'شریک سوم'} (${p3}٪):`}</span>{' '}
                  <b className="font-mono text-slate-700">{formatPrice(p3ShareAmount)}</b>
                </p>
              )}
              <p>
                <span className="text-slate-400">{selectedProject ? `${companyNote || 'سهم شرکت'} (${comp}٪):` : `درصد هلدینگ (${settings?.defaultCompanyShare || 25}٪):`}</span>{' '}
                <b className="font-mono text-slate-700">{selectedProject ? formatPrice(compShareAmount) : '۸۲,۵۰۰,۰۰۰ تومان'}</b>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
