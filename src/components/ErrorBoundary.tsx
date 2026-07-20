/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { ErrorInfo, ReactNode } from 'react';
import { AlertOctagon, RefreshCw, LogOut, ArrowLeft, ShieldAlert } from 'lucide-react';
import { logClientError } from '../utils/logger';

interface Props {
  children: ReactNode;
  fallbackComponent?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export default class ErrorBoundary extends (React.Component as any) {
  public state: State;
  public props: Props;

  constructor(props: Props) {
    super(props);
    this.props = props;
    this.state = {
      hasError: false,
      error: null,
    };
  }

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error to console and backend
    logClientError(error, `ReactErrorBoundary - ${errorInfo.componentStack?.slice(0, 100) || 'Unspecified'}`);
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleClearStorage = () => {
    try {
      localStorage.removeItem('finance_token');
      localStorage.removeItem('finance_client_errors');
      window.location.href = '/';
    } catch (e) {
      window.location.reload();
    }
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallbackComponent) {
        return this.props.fallbackComponent;
      }

      return (
        <div id="error-boundary-screen" className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-slate-800 font-sans" dir="rtl">
          <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-xl p-8 space-y-6 text-center">
            
            {/* Visual Header Accent */}
            <div className="mx-auto w-16 h-16 bg-rose-50 rounded-2xl border border-rose-100 flex items-center justify-center text-rose-500 animate-pulse">
              <AlertOctagon size={36} />
            </div>

            {/* Error Message Header */}
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-slate-900 tracking-tight">بروز خطای غیرمنتظره</h1>
              <p className="text-xs text-slate-500 leading-relaxed">
                سامانه هوشمند مالی هلدینگ عمران با مشکلی مواجه شده است. نگران نباشید، جزئیات خطا برای تیم پشتیبانی ثبت گردید.
              </p>
            </div>

            {/* Collapsible Error Info Panel */}
            <div className="bg-slate-50 border border-slate-150 rounded-xl p-4 text-right">
              <div className="flex items-center gap-2 mb-2 text-rose-600 font-bold text-xs">
                <ShieldAlert size={14} />
                <span>شناسه خطا / شرح پیام سیستم:</span>
              </div>
              <p className="font-mono text-[11px] text-slate-600 bg-white p-2 border border-slate-100 rounded-lg break-words max-h-32 overflow-y-auto">
                {this.state.error?.message || 'خطای ناشناخته کلاینت رندر'}
              </p>
            </div>

            {/* Control Actions */}
            <div className="flex flex-col gap-2.5">
              <button
                id="btn-err-reload"
                onClick={this.handleReload}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-sm cursor-pointer"
              >
                <RefreshCw size={14} />
                تلاش مجدد و بارگذاری صفحه
              </button>

              <div className="flex gap-2">
                <button
                  id="btn-err-clear"
                  onClick={this.handleClearStorage}
                  className="flex-1 bg-white hover:bg-rose-50 text-rose-600 border border-rose-100 font-medium text-[11px] py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <LogOut size={12} />
                  پاکسازی نشست و خروج
                </button>

                <button
                  id="btn-err-back"
                  onClick={() => { this.setState({ hasError: false, error: null }); window.location.href = '/'; }}
                  className="flex-1 bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 font-medium text-[11px] py-2 px-3 rounded-lg flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <ArrowLeft size={12} />
                  بازگشت به خانه
                </button>
              </div>
            </div>
          </div>
          
          <div className="mt-8 text-center text-[10px] text-slate-400">
            سامانه مدیریت مالی عمران هلدینگ • تمام فعالیت‌ها پایش می‌شوند
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
