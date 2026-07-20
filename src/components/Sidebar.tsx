/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { 
  LayoutDashboard, 
  Briefcase, 
  Users, 
  TrendingUp, 
  TrendingDown, 
  PieChart, 
  FileBarChart, 
  Settings, 
  LogOut,
  UserCheck
} from 'lucide-react';
import { User, SystemSettings } from '../types';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  currentUser: User | null;
  onLogout: () => void;
  settings: SystemSettings;
}

export default function Sidebar({ activeTab, setActiveTab, currentUser, onLogout, settings }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'داشبورد مدیریتی', icon: LayoutDashboard },
    { id: 'projects', label: 'مدیریت پروژه‌ها', icon: Briefcase },
    { id: 'customers', label: 'مدیریت مشتریان', icon: Users },
    { id: 'revenues', label: 'ثبت درآمدها', icon: TrendingUp },
    { id: 'expenses', label: 'ثبت هزینه‌ها', icon: TrendingDown },
    { id: 'sharing', label: 'مدیریت سهم طرفین', icon: PieChart },
    { id: 'reports', label: 'گزارش‌های مالی', icon: FileBarChart },
    { id: 'settings', label: 'تنظیمات سیستم', icon: Settings },
  ];

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'admin': return 'مدیر کل';
      case 'fin_manager': return 'مدیر مالی';
      case 'proj_manager': return 'مدیر پروژه';
      case 'accountant': return 'حسابدار';
      case 'observer': return 'مشاهده‌گر (فقط خواندنی)';
      default: return role;
    }
  };

  // Get first 2 letters for Logo
  const getLogoAbbr = (name: string) => {
    if (!name) return 'مالی';
    const clean = name.replace(/هلدینگ|شرکت|گروه/g, '').trim();
    return clean.slice(0, 2);
  };

  return (
    <aside id="sidebar-container" className="w-64 bg-slate-900 text-slate-300 flex flex-col min-h-screen border-l border-slate-800 shrink-0 print:hidden">
      {/* Brand Header */}
      <div id="brand-header" className="p-4 border-b border-slate-800 flex items-center gap-3">
        <div className="w-9 h-9 rounded bg-blue-600 flex items-center justify-center font-bold text-white text-[11px] shrink-0">
          {getLogoAbbr(settings?.companyName)}
        </div>
        <div className="min-w-0">
          <h1 className="font-bold text-[11px] tracking-tight text-white leading-tight truncate" title={settings?.companyName || 'سامانه مالی'}>
            {settings?.companyName || 'سامانه مالی'}
          </h1>
          <p className="text-[10px] text-slate-400 mt-0.5">سال مالی: {settings?.fiscalYear || '۱۴۰۵'}</p>
        </div>
      </div>

      {/* User Info Card */}
      {currentUser && (
        <div id="user-info-card" className="p-3 mx-4 my-4 bg-slate-800/50 rounded-lg border border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-slate-700 flex items-center justify-center text-[10px] font-bold text-white shrink-0">
            {currentUser.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-xs font-bold text-white truncate">{currentUser.name}</span>
            <span className="text-[10px] text-slate-400 opacity-80">
              {getRoleLabel(currentUser.role)}
            </span>
          </div>
        </div>
      )}

      {/* Navigation Menu */}
      <nav id="navigation-menu" className="flex-1 px-3 space-y-1">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-item-${item.id}`}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-md text-xs font-medium transition-colors duration-150 ${
                isActive 
                  ? 'bg-slate-800 text-white font-bold' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Icon size={14} className={isActive ? 'text-blue-400' : 'text-slate-500'} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Logout Action */}
      <div id="logout-container" className="p-4 border-t border-slate-800">
        <button
          id="btn-logout"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-medium text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 transition-colors duration-150"
        >
          <LogOut size={14} />
          <span>خروج از سامانه</span>
        </button>
      </div>
    </aside>
  );
}
