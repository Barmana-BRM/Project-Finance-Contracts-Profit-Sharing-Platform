/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  TrendingUp, 
  TrendingDown, 
  Briefcase, 
  Activity, 
  DollarSign, 
  CheckCircle, 
  AlertTriangle, 
  Clock, 
  ArrowUpRight, 
  ArrowDownRight,
  ShieldAlert
} from 'lucide-react';
import { DashboardStats, Revenue, Expense, ActivityLog, SystemSettings } from '../types';

interface DashboardViewProps {
  stats: DashboardStats;
  monthlyTrend: Array<{ month: string; revenue: number; expense: number; profit: number }>;
  recentRevenues: Revenue[];
  recentExpenses: Expense[];
  activityLogs: ActivityLog[];
  currency: string;
  settings?: SystemSettings;
}

export default function DashboardView({ 
  stats, 
  monthlyTrend, 
  recentRevenues, 
  recentExpenses, 
  activityLogs,
  currency,
  settings 
}: DashboardViewProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const formatPrice = (value: number) => {
    if (value >= 1000000000) {
      return `${(value / 1000000000).toLocaleString('fa-IR', { maximumFractionDigits: 1 })} میلیارد`;
    }
    if (value >= 1000000) {
      return `${(value / 1000000).toLocaleString('fa-IR', { maximumFractionDigits: 0 })} میلیون`;
    }
    return `${value.toLocaleString('fa-IR')} ${currency}`;
  };

  const getMonthName = (m: string) => {
    const months: { [key: string]: string } = {
      '01': 'فروردین', '02': 'اردیبهشت', '03': 'خرداد',
      '04': 'تیر', '05': 'مرداد', '06': 'شهریور',
      '07': 'مهر', '08': 'آبان', '09': 'آذر',
      '10': 'دی', '11': 'بهمن', '12': 'اسفند'
    };
    return months[m] || m;
  };

  // SVG Chart Dimensions & Computations
  const chartHeight = 240;
  const chartWidth = 720;
  const paddingX = 60;
  const paddingY = 30;

  const maxVal = Math.max(
    ...monthlyTrend.map(d => Math.max(d.revenue, d.expense)),
    100000 // default min height scale if 0
  );

  const getX = (index: number) => {
    return paddingX + (index * (chartWidth - paddingX * 2)) / (monthlyTrend.length - 1);
  };

  const getY = (val: number) => {
    const ratio = val / maxVal;
    return chartHeight - paddingY - ratio * (chartHeight - paddingY * 2);
  };

  // Create SVG points
  const revenuePoints = monthlyTrend.map((d, i) => `${getX(i)},${getY(d.revenue)}`).join(' ');
  const expensePoints = monthlyTrend.map((d, i) => `${getX(i)},${getY(d.expense)}`).join(' ');

  return (
    <div id="dashboard-view-root" className="space-y-4">
      {/* Header Info */}
      <div id="dashboard-welcome-banner" className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-800">خلاصه وضعیت مالی {settings?.companyName || 'سازمان'}</h2>
          <p className="text-xs text-slate-500 mt-0.5">نگاه کلی به شاخص‌های درآمدی، هزینه‌ها و پروژه‌های {settings?.companyName || 'هلدینگ'}</p>
        </div>
        <div className="flex items-center gap-1.5 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-100 text-blue-700 text-xs font-bold font-sans">
          <Clock size={13} />
          <span>سال مالی {settings?.fiscalYear || '۱۴۰۵'}</span>
        </div>
      </div>

      {/* Primary Statistics Grid */}
      <div id="stats-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Project Card */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">کل پروژه‌های سازمان</p>
              <h3 className="text-xl font-black text-slate-900 mt-1">{stats.totalProjects.toLocaleString('fa-IR')}</h3>
            </div>
            <div className="w-8 h-8 rounded bg-slate-100 text-slate-700 flex items-center justify-center">
              <Briefcase size={16} />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold">
            <span className="text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">{stats.activeProjects.toLocaleString('fa-IR')} فعال</span>
            <span className="text-slate-300">|</span>
            <span className="text-slate-500">{stats.completedProjects.toLocaleString('fa-IR')} خاتمه‌یافته</span>
          </div>
        </div>

        {/* Today Revenue */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">درآمد ثبت‌شده امروز</p>
              <h3 className="text-xl font-black text-emerald-600 mt-1">{formatPrice(stats.todayRevenue)}</h3>
            </div>
            <div className="w-8 h-8 rounded bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <TrendingUp size={16} />
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-400 font-medium">
            مجموع تراکنش‌های نهایی شده امروز
          </div>
        </div>

        {/* Monthly Revenue / Expense */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">جریان مالی ماه جاری</p>
              <h3 className="text-lg font-black text-slate-900 mt-1">
                <span className="text-emerald-600">{formatPrice(stats.monthlyRevenue)}</span>
              </h3>
              <p className="text-[10px] text-rose-500 font-bold mt-0.5">هزینه: {formatPrice(stats.monthlyExpense)}</p>
            </div>
            <div className="w-8 h-8 rounded bg-blue-50 text-blue-600 flex items-center justify-center">
              <Activity size={16} />
            </div>
          </div>
          <div className="mt-2 text-[11px] flex justify-between items-center border-t border-slate-50 pt-1.5 font-bold">
            <span className="text-slate-500">سود ماه جاری:</span>
            <span className={`${stats.monthlyRevenue - stats.monthlyExpense >= 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
              {formatPrice(stats.monthlyRevenue - stats.monthlyExpense)}
            </span>
          </div>
        </div>

        {/* Net Profit */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div>
              <p className="text-xs font-semibold text-slate-500">سود خالص کل (سازمانی)</p>
              <h3 className={`text-xl font-black mt-1 ${stats.netProfit >= 0 ? 'text-blue-600' : 'text-rose-500'}`}>
                {formatPrice(stats.netProfit)}
              </h3>
            </div>
            <div className="w-8 h-8 rounded bg-blue-50 text-blue-600 flex items-center justify-center">
              <DollarSign size={16} />
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-400 font-medium">
            درآمدهای تسویه شده منهای کل هزینه‌ها
          </div>
        </div>
      </div>

      {/* Secondary Statistics (Debts and Profit/Loss Projects) */}
      <div id="secondary-stats-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 text-white p-4 rounded-xl shadow-sm border border-slate-800">
          <p className="text-xs font-semibold text-slate-400">مطالبات ناخالص (در انتظار وصول)</p>
          <h4 className="text-lg font-black mt-1 text-emerald-400">{formatPrice(stats.receivables)}</h4>
          <span className="text-[10px] text-slate-500 mt-1 block">مابه التفاوت مبالغ قراردادها و دریافتی‌ها</span>
        </div>
        <div className="bg-slate-900 text-white p-4 rounded-xl shadow-sm border border-slate-800">
          <p className="text-xs font-semibold text-slate-400">بدهی‌ها (تراکنش‌های معوق)</p>
          <h4 className="text-lg font-black mt-1 text-rose-400">{formatPrice(stats.payables)}</h4>
          <span className="text-[10px] text-slate-500 mt-1 block">تراکنش‌های پرداخت معلق در انتظار تایید مالی</span>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">پروژه‌های سودده</p>
            <h4 className="text-xl font-black mt-0.5 text-emerald-600">{stats.profitProjectsCount.toLocaleString('fa-IR')}</h4>
          </div>
          <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle size={16} />
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">پروژه‌های زیان‌ده</p>
            <h4 className="text-xl font-black mt-0.5 text-rose-600">{stats.lossProjectsCount.toLocaleString('fa-IR')}</h4>
          </div>
          <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle size={16} />
          </div>
        </div>
      </div>

      {/* Main Charts & Revenue/Expense curves */}
      <div id="charts-and-recent-logs" className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div id="chart-card" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="font-bold text-sm text-slate-800">نمودار مقایسه‌ای درآمد و هزینه</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">تغییرات ماهانه جریان نقدینگی در سال ۱۴۰۵</p>
            </div>
            <div className="flex gap-3 text-[11px] font-bold">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500 block"></span>درآمد</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500 block"></span>هزینه</span>
            </div>
          </div>

          {/* Interactive SVG Chart wrapper */}
          <div className="relative w-full overflow-x-auto">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full min-w-[500px] h-auto">
              {/* Background Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((r, i) => {
                const y = getY(maxVal * r);
                return (
                  <g key={i}>
                    <line x1={paddingX} y1={y} x2={chartWidth - paddingX} y2={y} stroke="#f1f5f9" strokeWidth="1" />
                    <text x={paddingX - 10} y={y + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
                      {formatPrice(maxVal * r).replace(' تومان', '')}
                    </text>
                  </g>
                );
              })}

              {/* X Axis labels */}
              {monthlyTrend.map((d, i) => (
                <text key={i} x={getX(i)} y={chartHeight - 8} textAnchor="middle" className="fill-slate-500 text-[10px] font-semibold">
                  {getMonthName(d.month)}
                </text>
              ))}

              {/* Line curves */}
              <polyline fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={revenuePoints} />
              <polyline fill="none" stroke="#f43f5e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" points={expensePoints} />

              {/* Data hover circles */}
              {monthlyTrend.map((d, i) => {
                const rx = getX(i);
                const ry = getY(d.revenue);
                const ex = getX(i);
                const ey = getY(d.expense);
                return (
                  <g key={i} onMouseEnter={() => setHoveredIndex(i)} onMouseLeave={() => setHoveredIndex(null)} className="cursor-pointer">
                    <circle cx={rx} cy={ry} r={hoveredIndex === i ? 5 : 3.5} className="fill-emerald-500 stroke-white stroke-1.5" />
                    <circle cx={ex} cy={ey} r={hoveredIndex === i ? 5 : 3.5} className="fill-rose-500 stroke-white stroke-1.5" />
                    {hoveredIndex === i && (
                      <line x1={rx} y1={paddingY} x2={rx} y2={chartHeight - paddingY} stroke="#cbd5e1" strokeDasharray="3,3" />
                    )}
                  </g>
                );
              })}
            </svg>

            {/* Hover Tooltip Overlay */}
            {hoveredIndex !== null && (
              <div 
                className="absolute bg-slate-950 text-white p-2.5 rounded-lg shadow-xl text-[10px] space-y-1 border border-slate-800"
                style={{ 
                  right: `${100 - (getX(hoveredIndex) / chartWidth) * 100}%`,
                  top: '10px',
                  transform: 'translateX(50%)'
                }}
              >
                <p className="font-bold border-b border-slate-800 pb-1 mb-1">{getMonthName(monthlyTrend[hoveredIndex].month)} ۱۴۰۵</p>
                <p className="text-emerald-400">درآمد: {formatPrice(monthlyTrend[hoveredIndex].revenue)}</p>
                <p className="text-rose-400">هزینه: {formatPrice(monthlyTrend[hoveredIndex].expense)}</p>
                <p className="text-sky-400 font-semibold">تراز: {formatPrice(monthlyTrend[hoveredIndex].profit)}</p>
              </div>
            )}
          </div>
        </div>

        {/* Operational logs */}
        <div id="activity-log-card" className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col h-full">
          <div className="mb-3">
            <h3 className="font-bold text-sm text-slate-800">آخرین وقایع سیستم</h3>
            <p className="text-[11px] text-slate-400 mt-0.5">گزارش زنده فعالیت‌های مالی کاربران</p>
          </div>
          <div className="flex-1 overflow-y-auto space-y-2.5 max-h-[200px] pr-1">
            {activityLogs.map((log) => (
              <div key={log.id} className="flex gap-2.5 items-start border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                <div className="w-6 h-6 rounded bg-slate-100 flex items-center justify-center text-slate-500 shrink-0 mt-0.5">
                  <Activity size={12} />
                </div>
                <div className="min-w-0 flex-1 text-[11px]">
                  <div className="flex justify-between items-start">
                    <span className="font-bold text-slate-800 leading-tight">{log.action}</span>
                    <span className="text-[9px] text-slate-400 font-mono">
                      {new Date(log.timestamp).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 mt-0.5 truncate">{log.details}</p>
                  <p className="text-[9px] text-slate-400 font-bold mt-0.5">توسط {log.username}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recents list tables */}
      <div id="recent-transactions-lists" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent Revenues */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-800">آخرین درآمدهای وصول‌شده</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">تراکنش‌های ورودی اخیر به تفکیک کارفرما</p>
            </div>
            <span className="text-[10px] text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 font-bold">تصفیه شده</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400">
                  <th className="pb-1.5 font-bold">شرح درآمد</th>
                  <th className="pb-1.5 font-bold">تاریخ پرداخت</th>
                  <th className="pb-1.5 font-bold text-left">مبلغ تراکنش</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-slate-700">
                {recentRevenues.map((rev) => (
                  <tr key={rev.id} className="hover:bg-slate-50/50">
                    <td className="py-2 font-bold text-slate-800">{rev.description || 'پیش‌پرداخت قرارداد'}</td>
                    <td className="py-2 font-mono text-[11px] text-slate-500">{rev.date}</td>
                    <td className="py-2 text-left font-bold text-emerald-600">{formatPrice(rev.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Expenses */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex justify-between items-center mb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-800">آخرین هزینه‌های جاری</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">مخارج مستقیم پروژه‌ها به تفکیک دسته‌بندی</p>
            </div>
            <span className="text-[10px] text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-100 font-bold">ثبت نهایی</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-slate-100 text-slate-400">
                  <th className="pb-1.5 font-bold">شرح هزینه</th>
                  <th className="pb-1.5 font-bold">دسته‌بندی</th>
                  <th className="pb-1.5 font-bold text-left">مبلغ پرداختی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 text-slate-700">
                {recentExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/50">
                    <td className="py-2 font-bold text-slate-800">{exp.description}</td>
                    <td className="py-2">
                      <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold text-[9px]">
                        {exp.category}
                      </span>
                    </td>
                    <td className="py-2 text-left font-bold text-rose-600">{formatPrice(exp.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
