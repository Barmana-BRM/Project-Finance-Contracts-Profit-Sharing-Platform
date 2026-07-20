/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FileText, Search, Printer, Download, Calendar, DollarSign, ArrowUpRight, ArrowDownRight, Briefcase } from 'lucide-react';
import { Project, Revenue, Expense, SystemSettings } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface ReportsViewProps {
  projects: Project[];
  revenues: Revenue[];
  expenses: Expense[];
  currentUser?: any;
  onFetchReport: (filters: { projectId?: string; startDate?: string; endDate?: string }) => Promise<{
    revenues: Revenue[];
    expenses: Expense[];
    totalRevenue: number;
    totalExpense: number;
  }>;
  currency: string;
  settings?: SystemSettings;
}

export default function ReportsView({ projects, revenues, expenses, currentUser, onFetchReport, currency, settings }: ReportsViewProps) {
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [loading, setLoading] = useState(false);
  const [reportResult, setReportResult] = useState<{
    revenues: Revenue[];
    expenses: Expense[];
    totalRevenue: number;
    totalExpense: number;
  } | null>(null);

  const activeRevenues = reportResult ? reportResult.revenues : revenues;
  const activeExpenses = reportResult ? reportResult.expenses : expenses;

  const projectsToShow = projects.filter(p => {
    if (selectedProjectId && p.id !== selectedProjectId) {
      return false;
    }
    const hasData = activeRevenues.some(r => r.projectId === p.id) || activeExpenses.some(e => e.projectId === p.id);
    return hasData;
  });

  const finalProjectsToShow = projectsToShow.length > 0 
    ? projectsToShow 
    : (selectedProjectId ? projects.filter(p => p.id === selectedProjectId) : projects);

  const chartData = finalProjectsToShow.map(p => {
    const projRevenues = activeRevenues.filter(r => r.projectId === p.id);
    const projExpenses = activeExpenses.filter(e => e.projectId === p.id);
    
    const totalRev = projRevenues.reduce((acc, r) => acc + r.amount, 0);
    const totalExp = projExpenses.reduce((acc, e) => acc + e.amount, 0);

    return {
      name: p.name,
      code: p.code,
      'درآمدها': totalRev,
      'هزینه‌ها': totalExp,
    };
  });

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-900 text-white p-3 rounded-lg border border-slate-800 shadow-xl text-right font-sans text-[11px] space-y-1.5 font-semibold">
          <p className="font-bold border-b border-slate-800 pb-1 mb-1 text-slate-200">{label}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex justify-between items-center gap-6">
              <span style={{ color: entry.color }} className="font-bold">● {entry.name}:</span>
              <span className="font-mono font-extrabold text-slate-100">
                {Number(entry.value).toLocaleString('fa-IR')} {currency}
              </span>
            </div>
          ))}
          {payload.length === 2 && (
            <div className="flex justify-between items-center gap-6 border-t border-slate-800/60 pt-1 mt-1">
              <span className="text-blue-400 font-bold">تراز خالص (سود):</span>
              <span className={`font-mono font-extrabold ${payload[0].value - payload[1].value >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {(payload[0].value - payload[1].value).toLocaleString('fa-IR')} {currency}
              </span>
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const result = await onFetchReport({
        projectId: selectedProjectId || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined
      });
      setReportResult(result);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.focus();
    window.print();
  };

  const handleExportExcel = () => {
    if (!reportResult) {
      alert('لطفاً ابتدا دکمه "تولید گزارش مالی" را بزنید تا اطلاعات گزارش استخراج شود.');
      return;
    }

    let csvContent = "\ufeff"; // BOM for UTF-8 Farsi support in Excel!
    
    csvContent += `گزارش مالی ${settings?.companyName || "هلدینگ"}\n`;
    csvContent += `پروژه مرتبط,${selectedProjectId ? (projects.find(p => p.id === selectedProjectId)?.name || selectedProjectId) : "همه پروژه‌ها"}\n`;
    csvContent += `بازه زمانی,از ${startDate || "ابتدا"} تا ${endDate || "امروز"}\n\n`;

    csvContent += "خلاصه وضعیت مالی\n";
    csvContent += `جمع درآمدها,${reportResult.totalRevenue} تومان\n`;
    csvContent += `جمع هزینه‌ها,${reportResult.totalExpense} تومان\n`;
    csvContent += `سود خالص,${reportResult.totalRevenue - reportResult.totalExpense} تومان\n\n`;

    csvContent += "ریز صورت درآمدها\n";
    csvContent += "تاریخ,شرح بابت,مبلغ (تومان)\n";
    reportResult.revenues.forEach(rev => {
      const escapedDesc = (rev.description || '').replace(/"/g, '""');
      csvContent += `${rev.date},"${escapedDesc}",${rev.amount}\n`;
    });
    csvContent += "\n";

    csvContent += "ریز صورت هزینه‌ها\n";
    csvContent += "تاریخ,شرح هزینه,مبلغ (تومان)\n";
    reportResult.expenses.forEach(exp => {
      const escapedDesc = (exp.description || '').replace(/"/g, '""');
      csvContent += `${exp.date},"${escapedDesc}",${exp.amount}\n`;
    });

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `گزارش_مالی_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatPrice = (value: number) => {
    return `${value.toLocaleString('fa-IR')} ${currency}`;
  };

  return (
    <div id="reports-view-root" className="space-y-4 text-xs">
      {/* Hidden layout specifically for print mode */}
      <div className="hidden print:block text-right font-sans p-4 border border-slate-300 rounded-xl mb-6">
        <div className="flex justify-between items-center border-b-2 border-slate-900 pb-3 mb-4">
          <div>
            <h1 className="text-base font-black text-slate-900">گزارش مجمع مالی و تراز متمم‌های {settings?.companyName || "سازمان"}</h1>
            <p className="text-[10px] text-slate-500 mt-0.5">سیستم پایش یکپارچه درآمدها، هزینه‌ها و تراز نهایی سود سهام داران</p>
          </div>
          <div className="text-left text-[9px] font-bold text-slate-500 space-y-0.5">
            <div>تاریخ چاپ گزارش: {new Date().toLocaleDateString('fa-IR')}</div>
            <div>تنظیم‌کننده: {currentUser?.name || 'مدیریت ارشد مالی'}</div>
            <div>بازه زمانی: {startDate || 'ابتدا'} الی {endDate || 'امروز'}</div>
          </div>
        </div>
        
        {reportResult && (
          <div className="grid grid-cols-3 gap-2 border-b border-slate-200 pb-3 mb-4 text-center">
            <div className="p-2 bg-slate-50 rounded border">
              <span className="block text-[9px] text-slate-400 font-bold">کل درآمدهای دوره</span>
              <span className="text-xs font-black text-emerald-600">{formatPrice(reportResult.totalRevenue)}</span>
            </div>
            <div className="p-2 bg-slate-50 rounded border">
              <span className="block text-[9px] text-slate-400 font-bold">کل هزینه‌های دوره</span>
              <span className="text-xs font-black text-rose-600">{formatPrice(reportResult.totalExpense)}</span>
            </div>
            <div className="p-2 bg-slate-900 text-white rounded">
              <span className="block text-[9px] text-slate-300 font-bold">تراز خالص (سود)</span>
              <span className="text-xs font-black text-emerald-400">{formatPrice(reportResult.totalRevenue - reportResult.totalExpense)}</span>
            </div>
          </div>
        )}
      </div>

      {/* View Header */}
      <div id="reports-header" className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm print:hidden">
        <div>
          <h2 className="text-lg font-bold text-slate-800">گزارش‌های مالی پیشرفته و خروجی ترازها</h2>
          <p className="text-xs text-slate-500 mt-0.5 font-medium font-sans">تولید سریع فایل‌های چاپی، ترازهای مالی دوره‌ای و خروجی اکسل متمم‌ها</p>
        </div>
      </div>

      {/* Query filters form */}
      <div id="reports-filter-panel" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm print:hidden">
        <form onSubmit={handleGenerateReport} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end font-semibold">
          <div>
            <label className="block text-slate-500 mb-1 font-medium">فیلتر پروژه مرتبط</label>
            <select
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="w-full px-3 py-1.5 border border-slate-200 rounded-md bg-white outline-none focus:border-blue-500"
            >
              <option value="">-- کل پروژه‌ها --</option>
              {projects.map(p => (
                <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-slate-500 mb-1 font-medium">از تاریخ (شروع)</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-slate-500 mb-1 font-medium">تا تاریخ (پایان)</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-1.5 border border-slate-200 rounded-md outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-1.5 px-4 rounded-md transition-colors cursor-pointer text-xs"
          >
            {loading ? 'در حال محاسبات...' : 'تولید گزارش مالی'}
          </button>
        </form>
      </div>

      {/* Projects Profitability Table Card */}
      <div id="projects-profitability-summary" className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 print:hidden">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-4 bg-emerald-600 rounded-full" />
            <h3 className="font-bold text-slate-800 text-xs">خلاصه وضعیت و تراز سودآوری تک‌تک پروژه‌ها</h3>
          </div>
          <span className="text-[10px] text-slate-400 font-bold">بررسی سود حاصل از مابه‌التفاوت درآمد و هزینه پروژه‌ها</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead>
              <tr className="border-b border-slate-100 text-slate-400 font-bold bg-slate-50/50">
                <th className="py-2 px-3">پروژه (کد)</th>
                <th className="py-2 px-3 text-left">مجموع درآمدها</th>
                <th className="py-2 px-3 text-left">مجموع هزینه‌ها</th>
                <th className="py-2 px-3 text-left">سود خالص پروژه</th>
                <th className="py-2 px-3 text-center">وضعیت سودآوری</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {projects.map(p => {
                const projRevenues = revenues.filter(r => r.projectId === p.id);
                const projExpenses = expenses.filter(e => e.projectId === p.id);
                
                const totalRev = projRevenues.reduce((acc, r) => acc + r.amount, 0);
                const totalExp = projExpenses.reduce((acc, e) => acc + e.amount, 0);
                const profit = totalRev - totalExp;

                return (
                  <tr key={p.id} className="hover:bg-slate-50/40">
                    <td className="py-2.5 px-3 font-bold text-slate-800">
                      {p.name} <span className="text-slate-400 font-mono text-[10px]">({p.code})</span>
                    </td>
                    <td className="py-2.5 px-3 text-left font-semibold text-emerald-600 font-mono">{formatPrice(totalRev)}</td>
                    <td className="py-2.5 px-3 text-left font-semibold text-rose-500 font-mono">{formatPrice(totalExp)}</td>
                    <td className={`py-2.5 px-3 text-left font-black font-mono ${profit >= 0 ? 'text-teal-600' : 'text-rose-600'}`}>
                      {formatPrice(profit)}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        profit > 0 ? 'bg-teal-50 text-teal-700' : profit < 0 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {profit > 0 ? 'سودده' : profit < 0 ? 'زیان‌ده' : 'بدون تراز'}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {projects.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-400 font-semibold">پروژه‌ای تعریف نشده است.</td>
                </tr>
              )}
            </tbody>
            
            {/* Total Overall Profit Footer */}
            {projects.length > 0 && (() => {
              const totalAllRev = revenues.reduce((acc, r) => acc + r.amount, 0);
              const totalAllExp = expenses.reduce((acc, e) => acc + e.amount, 0);
              const totalAllProfit = totalAllRev - totalAllExp;

              return (
                <tfoot>
                  <tr className="bg-slate-900 text-white font-black border-t-2 border-slate-950">
                    <td className="py-3 px-3 rounded-r-lg">مجموع کل سود و تراز سودآوری سازمان</td>
                    <td className="py-3 px-3 text-left font-mono text-emerald-400">{formatPrice(totalAllRev)}</td>
                    <td className="py-3 px-3 text-left font-mono text-rose-400">{formatPrice(totalAllExp)}</td>
                    <td className={`py-3 px-3 text-left font-mono ${totalAllProfit >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                      {formatPrice(totalAllProfit)}
                    </td>
                    <td className="py-3 px-3 text-center rounded-l-lg">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        totalAllProfit >= 0 ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
                      }`}>
                        {totalAllProfit >= 0 ? 'سود کل مثبت' : 'زیان کل'}
                      </span>
                    </td>
                  </tr>
                </tfoot>
              );
            })()}
          </table>
        </div>
      </div>

      {/* Comparative Projects Chart */}
      <div id="projects-comparison-chart-card" className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 print:hidden">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-4 bg-blue-600 rounded-full" />
            <h3 className="font-bold text-slate-800 text-xs">نمودار مقایسه‌ای درآمدها و هزینه‌های پروژه‌ها</h3>
          </div>
          <span className="text-[10px] text-slate-400 font-bold">مقایسه تراز دریافت‌ها و هزینه‌ها به تفکیک پروژه</span>
        </div>
        <div className="h-72 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 10, right: 5, left: 10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis 
                dataKey="name" 
                tick={{ fill: '#64748b', fontSize: 10, fontWeight: 600 }} 
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
              />
              <YAxis 
                tick={{ fill: '#64748b', fontSize: 10 }}
                axisLine={{ stroke: '#e2e8f0' }}
                tickLine={false}
                tickFormatter={(value) => {
                  if (value >= 1000000000) return `${(value / 1000000000).toLocaleString('fa-IR')} م.ت`;
                  if (value >= 1000000) return `${(value / 1000000).toLocaleString('fa-IR')} م`;
                  return value.toLocaleString('fa-IR');
                }}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(241, 245, 249, 0.4)' }} />
              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '11px', fontWeight: 'bold', paddingBottom: '10px' }} />
              <Bar name="جمع درآمدها" dataKey="درآمدها" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={40} />
              <Bar name="جمع هزینه‌ها" dataKey="هزینه‌ها" fill="#f43f5e" radius={[4, 4, 0, 0]} maxBarSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Report results display */}
      {reportResult && (
        <div id="report-results-container" className="space-y-4">
          {/* Quick results statistics cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print:hidden">
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center">
              <div>
                <p className="text-[11px] font-bold text-slate-400">جمع درآمدهای فیلتر شده</p>
                <h4 className="text-base font-black text-emerald-600 mt-1">{formatPrice(reportResult.totalRevenue)}</h4>
              </div>
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <ArrowUpRight size={16} />
              </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center">
              <div>
                <p className="text-[11px] font-bold text-slate-400">جمع هزینه‌های فیلتر شده</p>
                <h4 className="text-base font-black text-rose-500 mt-1">{formatPrice(reportResult.totalExpense)}</h4>
              </div>
              <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
                <ArrowDownRight size={16} />
              </div>
            </div>

            <div className="bg-slate-900 text-white p-4 rounded-xl flex justify-between items-center">
              <div>
                <p className="text-[11px] font-bold text-slate-300">سود خالص ناویراسته دوره</p>
                <h4 className={`text-base font-black mt-1 ${reportResult.totalRevenue - reportResult.totalExpense >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {formatPrice(reportResult.totalRevenue - reportResult.totalExpense)}
                </h4>
              </div>
              <div className="w-8 h-8 rounded-full bg-slate-800 text-slate-200 flex items-center justify-center">
                <DollarSign size={16} />
              </div>
            </div>
          </div>

          {/* Report export tools bar */}
          <div className="flex justify-end gap-2.5 bg-white p-3 rounded-xl border border-slate-200 shadow-sm print:hidden">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1 px-3 py-1 border border-slate-200 hover:bg-slate-50 rounded-md text-xs font-bold text-slate-700 transition-colors cursor-pointer"
            >
              <Printer size={13} />
              <span>چاپ مستقیم گزارش</span>
            </button>
            <button
              onClick={handleExportExcel}
              className="flex items-center gap-1 px-3 py-1 border border-slate-200 hover:bg-slate-50 rounded-md text-xs font-bold text-slate-700 transition-colors cursor-pointer"
            >
              <Download size={13} />
              <span>خروجی فایل اکسل</span>
            </button>
          </div>

          {/* Detailed item sheets */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print:grid-cols-1 print:gap-6">
            {/* Revenues sheet */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm print:border-none print:shadow-none print:p-0">
              <h3 className="font-bold text-slate-800 text-xs border-b border-slate-100 pb-2 mb-2">ریز صورت درآمدها</h3>
              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-bold">
                      <th className="pb-1.5">تاریخ</th>
                      <th className="pb-1.5">شرح بابت</th>
                      <th className="pb-1.5 text-left">مبلغ کل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-700">
                    {reportResult.revenues.map(rev => (
                      <tr key={rev.id}>
                        <td className="py-2 text-[11px] font-mono text-slate-400">{rev.date}</td>
                        <td className="py-2 font-bold text-slate-800">{rev.description}</td>
                        <td className="py-2 text-left font-black text-emerald-600">{formatPrice(rev.amount)}</td>
                      </tr>
                    ))}
                    {reportResult.revenues.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-4 text-center text-slate-400 font-semibold">موردی یافت نشد.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Expenses sheet */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm print:border-none print:shadow-none print:p-0">
              <h3 className="font-bold text-slate-800 text-xs border-b border-slate-100 pb-2 mb-2">ریز صورت هزینه‌ها</h3>
              <div className="overflow-x-auto print:overflow-visible">
                <table className="w-full text-right text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 font-bold">
                      <th className="pb-1.5">تاریخ</th>
                      <th className="pb-1.5">شرح هزینه</th>
                      <th className="pb-1.5 text-left">مبلغ کل</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50 text-slate-700">
                    {reportResult.expenses.map(exp => (
                      <tr key={exp.id}>
                        <td className="py-2 text-[11px] font-mono text-slate-400">{exp.date}</td>
                        <td className="py-2 font-bold text-slate-800">{exp.description}</td>
                        <td className="py-2 text-left font-black text-rose-600">{formatPrice(exp.amount)}</td>
                      </tr>
                    ))}
                    {reportResult.expenses.length === 0 && (
                      <tr>
                        <td colSpan={3} className="py-4 text-center text-slate-400 font-semibold">موردی یافت نشد.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="hidden print:flex justify-between items-center mt-12 pt-8 border-t border-slate-300 text-sm font-bold text-slate-800">
            <div className="text-center w-1/3">
              <p>تنظیم کننده: {currentUser?.name}</p>
              <p className="mt-8 text-slate-400 text-xs">(امضا)</p>
            </div>
            <div className="text-center w-1/3">
              <p>مدیر کل: آرشام</p>
              <p className="mt-8 text-slate-400 text-xs">(امضا)</p>
            </div>
            <div className="text-center w-1/3">
              <p>مدیر کل: محمد</p>
              <p className="mt-8 text-slate-400 text-xs">(امضا)</p>
            </div>
          </div>
        </div>
      )}

      {!reportResult && (
        <div className="bg-white p-8 rounded-xl border border-slate-200 text-center text-slate-400 shadow-sm">
          <FileText size={36} className="mx-auto text-slate-300 mb-2.5" />
          <p className="text-xs font-bold leading-relaxed max-w-md mx-auto">برای مشاهده صورت‌جلسه تراز مالی، از بخش بالای فیلترها پروژه یا بازه زمانی را تعیین و بر روی دکمه "تولید گزارش مالی" کلیک کنید.</p>
        </div>
      )}
    </div>
  );
}
