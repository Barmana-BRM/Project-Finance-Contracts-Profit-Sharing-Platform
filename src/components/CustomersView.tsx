/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Plus, Search, Mail, Phone, MapPin, Building, Eye, Trash2, Edit3, X, DollarSign } from 'lucide-react';
import { Customer, User, Project } from '../types';

interface CustomersViewProps {
  customers: Customer[];
  projects: Project[];
  currentUser: User | null;
  onAddCustomer: (customer: Omit<Customer, 'id' | 'balance'>) => Promise<void>;
  onEditCustomer: (id: string, customer: Omit<Customer, 'id' | 'balance'>) => Promise<void>;
  onDeleteCustomer: (id: string) => Promise<void>;
  currency: string;
}

export default function CustomersView({
  customers,
  projects,
  currentUser,
  onAddCustomer,
  onEditCustomer,
  onDeleteCustomer,
  currency
}: CustomersViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');

  const isObserver = currentUser?.role === 'observer';

  const resetForm = () => {
    setName('');
    setCompany('');
    setPhone('');
    setEmail('');
    setAddress('');
    setEditingCustomer(null);
  };

  const handleOpenAddModal = () => {
    resetForm();
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (c: Customer) => {
    setEditingCustomer(c);
    setName(c.name);
    setCompany(c.company);
    setPhone(c.phone);
    setEmail(c.email);
    setAddress(c.address);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isObserver) return;
    
    const payload = { name, company, phone, email, address };
    if (editingCustomer) {
      await onEditCustomer(editingCustomer.id, payload);
    } else {
      await onAddCustomer(payload);
    }
    setIsModalOpen(false);
    resetForm();
  };

  const filteredCustomers = customers.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.company.toLowerCase().includes(searchTerm.toLowerCase()) ||
    c.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatPrice = (value: number) => {
    return `${value.toLocaleString('fa-IR')} ${currency}`;
  };

  return (
    <div id="customers-view-root" className="space-y-4">
      {/* View Header */}
      <div id="customers-header" className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-800">مدیریت مشتریان و کارفرمایان</h2>
          <p className="text-xs text-slate-500 mt-0.5">مدیریت مشخصات تماس، آدرس‌ها، پروژه‌ها و تراز مالی هر شرکت</p>
        </div>
        {!isObserver && (
          <button
            id="btn-add-customer"
            onClick={handleOpenAddModal}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-2 rounded-lg text-xs transition-colors shadow-sm shadow-blue-500/10"
          >
            <Plus size={14} />
            <span>ثبت مشتری جدید</span>
          </button>
        )}
      </div>

      {/* Customer Quick Search bar */}
      <div id="customer-search-bar" className="flex gap-3 items-center bg-white p-3 rounded-xl border border-slate-200">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-2.5 text-slate-400" size={14} />
          <input
            id="search-customer-input"
            type="text"
            placeholder="جستجو بر اساس نام مشتری، شرکت کارفرما یا ایمیل..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pr-8 pl-4 py-1.5 bg-slate-50 rounded-md text-xs border border-slate-200 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-800"
          />
        </div>
      </div>

      {/* Customer Grid */}
      <div id="customer-cards-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredCustomers.map((customer) => {
          const customerProjects = projects.filter(p => p.customerId === customer.id);
          return (
            <div 
              key={customer.id} 
              id={`customer-card-${customer.id}`}
              className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start border-b border-slate-50 pb-2.5">
                  <div>
                    <h3 className="font-bold text-slate-800 text-xs">{customer.name}</h3>
                    <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1 font-semibold">
                      <Building size={11} />
                      <span>{customer.company}</span>
                    </p>
                  </div>
                  <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded">
                    {customerProjects.length.toLocaleString('fa-IR')} پروژه مرتبط
                  </span>
                </div>

                <div className="space-y-1.5 mt-3 text-[11px] text-slate-600">
                  <div className="flex items-center gap-2">
                    <Phone size={12} className="text-slate-400" />
                    <span className="font-mono">{customer.phone}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail size={12} className="text-slate-400" />
                    <span className="font-mono">{customer.email}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin size={12} className="text-slate-400 mt-0.5 shrink-0" />
                    <span className="truncate">{customer.address}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-2.5 border-t border-slate-100 flex justify-between items-center">
                <div>
                  <p className="text-[9px] text-slate-400 font-bold">مانده حساب (بدهی جاری)</p>
                  <p className="text-xs font-black text-slate-800 mt-0.5">
                    {formatPrice(customer.balance)}
                  </p>
                </div>

                <div className="flex gap-1">
                  <button
                    id={`btn-view-customer-${customer.id}`}
                    onClick={() => setSelectedCustomer(customer)}
                    className="p-1 hover:bg-slate-100 rounded text-slate-600 transition-colors"
                    title="مشاهده جزئیات پروژه‌ها"
                  >
                    <Eye size={14} />
                  </button>
                  {!isObserver && (
                    <>
                      <button
                        id={`btn-edit-customer-${customer.id}`}
                        onClick={() => handleOpenEditModal(customer)}
                        className="p-1 hover:bg-slate-100 rounded text-amber-600 transition-colors"
                        title="ویرایش مشتری"
                      >
                        <Edit3 size={14} />
                      </button>
                      <button
                        id={`btn-delete-customer-${customer.id}`}
                        onClick={() => onDeleteCustomer(customer.id)}
                        className="p-1 hover:bg-rose-50 rounded text-rose-600 transition-colors"
                        title="حذف مشتری"
                      >
                        <Trash2 size={14} />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Customer detailed view Modal */}
      {selectedCustomer && (
        <div id="customer-details-modal" className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-xl space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">{selectedCustomer.name}</h3>
                <p className="text-xs text-slate-500 mt-1">جزئیات قراردادها و پروژه‌های شرکت {selectedCustomer.company}</p>
              </div>
              <button onClick={() => setSelectedCustomer(null)} className="p-1.5 hover:bg-slate-100 rounded-full text-slate-500">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4">
              <h4 className="text-xs font-bold text-slate-400">پروژه‌های ثبت شده</h4>
              <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                {projects.filter(p => p.customerId === selectedCustomer.id).map(p => (
                  <div key={p.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center text-xs">
                    <div>
                      <p className="font-bold text-slate-800">{p.name}</p>
                      <p className="text-[10px] text-slate-400 mt-1 font-mono">کد پروژه: {p.code}</p>
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-slate-900">{formatPrice(p.budget)}</p>
                      <span className={`inline-block px-1.5 py-0.5 rounded text-[9px] mt-1 font-bold ${
                        p.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {p.status === 'active' ? 'فعال' : 'خاتمه‌یافته'}
                      </span>
                    </div>
                  </div>
                ))}
                {projects.filter(p => p.customerId === selectedCustomer.id).length === 0 && (
                  <p className="text-xs text-slate-400 text-center py-4">هیچ پروژه‌ای برای این کارفرما ثبت نشده است.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit customer modal form */}
      {isModalOpen && (
        <div id="customer-form-modal" className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full p-6 shadow-xl space-y-6">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4">
              <h3 className="font-bold text-slate-900 text-lg">
                {editingCustomer ? 'اصلاح اطلاعات مشتری' : 'ثبت مشتری جدید'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="p-1.5 hover:bg-slate-100 rounded-full text-slate-500">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-500 font-medium mb-1">نام و نام خانوادگی مشتری <span className="text-rose-500">*</span></label>
                  <input
                    id="input-customer-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-emerald-500"
                    placeholder="مثال: مهندس احمدی"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-medium mb-1">نام شرکت / کارفرما <span className="text-rose-500">*</span></label>
                  <input
                    id="input-customer-company"
                    type="text"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-emerald-500"
                    placeholder="مثال: مپنا"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-slate-500 font-medium mb-1">شماره تماس <span className="text-rose-500">*</span></label>
                  <input
                    id="input-customer-phone"
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-emerald-500 font-mono"
                    placeholder="مثال: 02188889999"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-medium mb-1">آدرس ایمیل</label>
                  <input
                    id="input-customer-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-emerald-500 font-mono"
                    placeholder="info@company.com"
                  />
                </div>
              </div>

              <div className="text-xs">
                <label className="block text-slate-500 font-medium mb-1">آدرس کامل دفتر مرکزی</label>
                <textarea
                  id="input-customer-address"
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-emerald-500 resize-none"
                  placeholder="تهران، خیابان ولیعصر..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-xs text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold rounded-lg text-xs shadow-md shadow-emerald-500/10"
                >
                  {editingCustomer ? 'ذخیره اصلاحات' : 'ثبت مشتری'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
