/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Plus, Search, Calendar, Briefcase, User, Layers, FileText, CheckCircle, 
  X, AlertCircle, Trash2, Edit3, DollarSign, ArrowUpRight, ArrowDownRight, 
  PieChart, Percent, Upload, PlusCircle, Download
} from 'lucide-react';
import { Project, Customer, User as UserType, Revenue, Expense, Payment, ProfitShare, ProjectDocument, Contract, SystemSettings } from '../types';

interface ProjectsViewProps {
  projects: Project[];
  customers: Customer[];
  managers: UserType[];
  revenues: Revenue[];
  expenses: Expense[];
  payments: Payment[];
  profitShares: ProfitShare[];
  currentUser: UserType | null;
  onAddProject: (project: Omit<Project, 'id'>) => Promise<void>;
  onEditProject: (id: string, project: Omit<Project, 'id'>) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
  onSaveProfitShare: (share: Omit<ProfitShare, 'id'>) => Promise<void>;
  currency: string;
  settings?: SystemSettings;
}

export default function ProjectsView({
  projects,
  customers,
  managers,
  revenues,
  expenses,
  payments,
  profitShares,
  currentUser,
  onAddProject,
  onEditProject,
  onDeleteProject,
  onSaveProfitShare,
  currency,
  settings
}: ProjectsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [activeTab, setActiveTab] = useState<'info' | 'contract' | 'revenues' | 'expenses' | 'documents' | 'payments' | 'profit_loss' | 'partners' | 'report'>('info');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  // Form input states
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [contractNumber, setContractNumber] = useState('');
  const [projectManagerId, setProjectManagerId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [budget, setBudget] = useState('');
  const [description, setDescription] = useState('');
  const [progress, setProgress] = useState(0);
  const [defaultTaxPercent, setDefaultTaxPercent] = useState(settings?.defaultTaxPercent ?? 9);

  // Sync default tax percent when settings or editing status changes
  useEffect(() => {
    if (settings && !editingProject) {
      setDefaultTaxPercent(settings.defaultTaxPercent);
    }
  }, [settings, editingProject]);

  // Profit Share settings inside the tab
  const [partner1Name, setPartner1Name] = useState('');
  const [partner1Percent, setPartner1Percent] = useState('0');
  const [partner1Note, setPartner1Note] = useState('');
  const [partner2Name, setPartner2Name] = useState('');
  const [partner2Percent, setPartner2Percent] = useState('0');
  const [partner2Note, setPartner2Note] = useState('');
  const [partner3Name, setPartner3Name] = useState('');
  const [partner3Percent, setPartner3Percent] = useState('0');
  const [partner3Note, setPartner3Note] = useState('');
  const [companyPercent, setCompanyPercent] = useState('0');
  const [companyNote, setCompanyNote] = useState('');
  const [shareError, setShareError] = useState('');

  const isObserver = currentUser?.role === 'observer';

  const [projectDocs, setProjectDocs] = useState<ProjectDocument[]>([]);
  const [currentContract, setCurrentContract] = useState<Contract | null>(null);
  
  // Document form state
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocType, setNewDocType] = useState<'pdf' | 'word' | 'excel' | 'image' | 'other'>('pdf');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  
  // Contract Annex form state
  const [isAddingAnnex, setIsAddingAnnex] = useState(false);
  const [newAnnexTitle, setNewAnnexTitle] = useState('');
  const [selectedAnnexFile, setSelectedAnnexFile] = useState<File | null>(null);

  // Delete project confirmation modal state
  const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  // Auto-populate customer and manager if they are empty and data becomes available
  useEffect(() => {
    if (isFormOpen && !editingProject) {
      if (!customerId && customers.length > 0) {
        setCustomerId(customers[0].id);
      }
      if (!projectManagerId && managers.length > 0) {
        setProjectManagerId(managers[0].id);
      }
    }
  }, [isFormOpen, customers, managers, customerId, projectManagerId, editingProject]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      setNewDocTitle(nameWithoutExt);
      
      const ext = file.name.split('.').pop()?.toLowerCase();
      if (ext === 'pdf') {
        setNewDocType('pdf');
      } else if (['doc', 'docx'].includes(ext || '')) {
        setNewDocType('word');
      } else if (['xls', 'xlsx', 'csv'].includes(ext || '')) {
        setNewDocType('excel');
      } else if (['png', 'jpg', 'jpeg', 'svg', 'gif'].includes(ext || '')) {
        setNewDocType('image');
      } else {
        setNewDocType('other');
      }
    }
  };

  const handleAnnexFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedAnnexFile(file);
      const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      setNewAnnexTitle(nameWithoutExt);
    }
  };

  const exportToCSV = (data: any[], headers: string[], fileName: string) => {
    const csvContent = "\uFEFF" + [
      headers.join(","),
      ...data.map(row => row.map((val: any) => {
        const str = (val === undefined || val === null) ? "" : String(val);
        return `"${str.replace(/"/g, '""')}"`;
      }).join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `${fileName}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleConfirmDelete = async () => {
    if (!projectToDelete || deleteConfirmText !== 'حذف' || isDeleting) return;
    setIsDeleting(true);
    try {
      await onDeleteProject(projectToDelete.id);
      
      // If the deleted project was the currently selected one, close it
      if (selectedProject && selectedProject.id === projectToDelete.id) {
        setSelectedProject(null);
      }
      
      setProjectToDelete(null);
      setDeleteConfirmText('');
    } catch (e) {
      console.error(e);
      alert('خطا در حذف پروژه');
    } finally {
      setIsDeleting(false);
    }
  };

  const fetchDocs = async (projId: string) => {
    try {
      const res = await fetch(`/api/projects/${projId}/documents`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('finance_token')}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setProjectDocs(data);
      }
    } catch (e) {
      console.error('Failed to fetch documents', e);
    }
  };

  const fetchContract = async (projId: string) => {
    try {
      const res = await fetch(`/api/projects/${projId}/contracts`, {
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('finance_token')}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setCurrentContract(data);
      }
    } catch (e) {
      console.error('Failed to fetch contract', e);
    }
  };

  useEffect(() => {
    if (selectedProject) {
      fetchDocs(selectedProject.id);
      fetchContract(selectedProject.id);
    }
  }, [selectedProject]);

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !newDocTitle.trim()) return;

    let fileBase64 = null;
    let fileName = null;
    
    if (selectedFile) {
      fileName = selectedFile.name;
      const reader = new FileReader();
      const promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(selectedFile);
      });
      try {
        fileBase64 = await promise;
      } catch (err) {
        console.error('File read error:', err);
      }
    }

    try {
      const res = await fetch(`/api/projects/${selectedProject.id}/documents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('finance_token')}`
        },
        body: JSON.stringify({
          title: selectedFile ? `${newDocTitle.trim()} (پیوست: ${selectedFile.name})` : newDocTitle.trim(),
          fileType: newDocType,
          fileBase64,
          fileName
        })
      });
      if (res.ok) {
        const newDoc = await res.json();
        setProjectDocs(prev => [newDoc, ...prev]);
        setNewDocTitle('');
        setSelectedFile(null);
        setIsUploadingDoc(false);
      } else {
        alert('خطا در ثبت سند جدید');
      }
    } catch (e) {
      console.error(e);
      alert('خطای اتصال به سرور');
    }
  };

  const handleAddAnnex = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !newAnnexTitle.trim()) return;
    try {
      const titleWithFile = selectedAnnexFile 
        ? `${newAnnexTitle.trim()} (پیوست: ${selectedAnnexFile.name})`
        : newAnnexTitle.trim();

      const res = await fetch(`/api/projects/${selectedProject.id}/contracts/annexes`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('finance_token')}`
        },
        body: JSON.stringify({
          title: titleWithFile
        })
      });
      if (res.ok) {
        const updatedContract = await res.json();
        setCurrentContract(updatedContract);
        setNewAnnexTitle('');
        setSelectedAnnexFile(null);
        setIsAddingAnnex(false);
      } else {
        alert('خطا در ثبت الحاقیه قرارداد');
      }
    } catch (e) {
      console.error(e);
      alert('خطای اتصال به سرور');
    }
  };

  const resetForm = () => {
    setName('');
    setCode('');
    setCustomerId('');
    setContractNumber('');
    setProjectManagerId('');
    setStartDate('');
    setEndDate('');
    setBudget('');
    setDescription('');
    setProgress(0);
    setDefaultTaxPercent(settings?.defaultTaxPercent ?? 9);
    setEditingProject(null);
  };

  const handleOpenAdd = () => {
    resetForm();
    if (customers.length > 0) setCustomerId(customers[0].id);
    if (managers.length > 0) setProjectManagerId(managers[0].id);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (p: Project, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingProject(p);
    setName(p.name);
    setCode(p.code);
    setCustomerId(p.customerId);
    setContractNumber(p.contractNumber);
    setProjectManagerId(p.projectManagerId);
    setStartDate(p.startDate);
    setEndDate(p.endDate);
    setBudget(p.budget.toString());
    setDescription(p.description);
    setProgress(p.progress);
    setDefaultTaxPercent(p.defaultTaxPercent);
    setIsFormOpen(true);
  };

  const handleSubmitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isObserver) return;

    let finalCustomerId = customerId;
    if (!finalCustomerId && customers.length > 0) {
      finalCustomerId = customers[0].id;
    }

    let finalProjectManagerId = projectManagerId;
    if (!finalProjectManagerId && managers.length > 0) {
      finalProjectManagerId = managers[0].id;
    }

    const payload = {
      name,
      code,
      customerId: finalCustomerId,
      contractNumber,
      projectManagerId: finalProjectManagerId,
      startDate,
      endDate,
      status: editingProject ? editingProject.status : 'active',
      budget: Number(budget),
      description,
      progress: Number(progress),
      defaultTaxPercent: Number(defaultTaxPercent)
    };

    if (editingProject) {
      await onEditProject(editingProject.id, payload);
    } else {
      await onAddProject(payload);
    }
    setIsFormOpen(false);
    resetForm();
  };

  const handleProjectClick = (p: Project) => {
    setSelectedProject(p);
    setActiveTab('info');
    // Load existing share config
    const share = profitShares.find(s => s.projectId === p.id);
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
      setPartner1Name('شریک اول');
      setPartner1Percent('40');
      setPartner1Note('');
      setPartner2Name('شریک دوم');
      setPartner2Percent('35');
      setPartner2Note('');
      setPartner3Name('-');
      setPartner3Percent('0');
      setPartner3Note('');
      setCompanyPercent('25');
      setCompanyNote('');
    }
    setShareError('');
  };

  const handleSaveShare = async () => {
    if (!selectedProject) return;
    const p1 = Number(partner1Percent || 0);
    const p2 = Number(partner2Percent || 0);
    const p3 = Number(partner3Percent || 0);
    const comp = Number(companyPercent || 0);

    if (p1 + p2 + p3 + comp !== 100) {
      setShareError('مجموع درصدها باید دقیقاً برابر با ۱۰۰ باشد.');
      return;
    }

    setShareError('');
    await onSaveProfitShare({
      projectId: selectedProject.id,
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
    alert('تغییرات تقسیم سود با موفقیت ذخیره شد.');
  };

  const filteredProjects = projects.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatPrice = (value: number) => {
    return `${value.toLocaleString('fa-IR')} ${currency}`;
  };

  // Dynamic calculations for selected project
  const projectRevenues = selectedProject ? revenues.filter(r => r.projectId === selectedProject.id) : [];
  const projectExpenses = selectedProject ? expenses.filter(e => e.projectId === selectedProject.id) : [];
  const projectPayments = selectedProject ? payments.filter(p => p.projectId === selectedProject.id) : [];

  const totalRevenue = projectRevenues.reduce((acc, r) => acc + r.amount, 0);
  const totalExpense = projectExpenses.reduce((acc, e) => acc + e.amount, 0);
  const grossProfit = totalRevenue - totalExpense;
  const taxAmount = selectedProject ? (totalRevenue * selectedProject.defaultTaxPercent) / 100 : 0;
  const netProfit = grossProfit - taxAmount;

  return (
    <div id="projects-view-root" className="space-y-4">
      {/* View Header */}
      <div id="projects-header" className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-slate-800">مدیریت پروژه‌های سازمان</h2>
          <p className="text-xs text-slate-500 mt-0.5">مدیریت قراردادها، جریان‌های نقدی، سود و زیان و تقسیم سهام طرفین</p>
        </div>
        {!isObserver && (
          <button
            id="btn-add-project"
            onClick={handleOpenAdd}
            className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-2 rounded-lg text-xs transition-colors shadow-sm shadow-blue-500/10"
          >
            <Plus size={14} />
            <span>تعریف پروژه جدید</span>
          </button>
        )}
      </div>

      {/* Projects filter bar */}
      <div id="projects-filter-bar" className="flex gap-3 items-center bg-white p-3 rounded-xl border border-slate-200">
        <div className="relative flex-1">
          <Search className="absolute right-3 top-2.5 text-slate-400" size={14} />
          <input
            id="search-project-input"
            type="text"
            placeholder="جستجو بر اساس نام پروژه یا کد شناسایی اختصاصی..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pr-8 pl-4 py-1.5 bg-slate-50 rounded-md text-xs border border-slate-200 outline-none focus:border-blue-500 focus:bg-white transition-all text-slate-800"
          />
        </div>
      </div>

      {/* Main Grid: Projects List */}
      <div id="projects-cards-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredProjects.map((project) => {
          const client = customers.find(c => c.id === project.customerId);
          const mgr = managers.find(m => m.id === project.projectManagerId);
          return (
            <div 
              key={project.id}
              id={`project-card-${project.id}`}
              onClick={() => handleProjectClick(project)}
              className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:shadow-md transition-shadow cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex justify-between items-start border-b border-slate-50 pb-2.5">
                  <div>
                    <span className="text-[9px] text-slate-400 font-mono font-bold uppercase">{project.code}</span>
                    <h3 className="font-bold text-slate-800 mt-0.5 text-xs leading-snug">{project.name}</h3>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[9px] font-bold ${
                    project.status === 'active' ? 'bg-blue-50 text-blue-700 border border-blue-100' : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}>
                    {project.status === 'active' ? 'فعال' : 'خاتمه‌یافته'}
                  </span>
                </div>

                <div className="space-y-1.5 mt-3 text-[11px] text-slate-600">
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">کارفرما:</span>
                    <span className="font-bold text-slate-800">{client ? client.name : '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">مدیر پروژه:</span>
                    <span className="font-bold text-slate-800">{mgr ? mgr.name : '-'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-medium">مبلغ قرارداد:</span>
                    <span className="font-black text-slate-900">{formatPrice(project.budget)}</span>
                  </div>
                </div>

                {/* Progress bar */}
                <div className="mt-4">
                  <div className="flex justify-between text-[9px] font-bold text-slate-500 mb-1">
                    <span>پیشرفت فیزیکی</span>
                    <span>{project.progress.toLocaleString('fa-IR')}%</span>
                  </div>
                  <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                    <div 
                      className="bg-blue-600 h-full rounded-full transition-all"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-2.5 border-t border-slate-100 flex justify-between items-center text-[11px]">
                <span className="text-slate-400 font-semibold">مشاهده داشبورد پروژه</span>
                {!isObserver && (
                  <div className="flex gap-1.5">
                    <button
                      id={`btn-edit-project-${project.id}`}
                      onClick={(e) => handleOpenEdit(project, e)}
                      className="p-1 hover:bg-slate-100 rounded text-amber-600 transition-colors"
                    >
                      <Edit3 size={12} />
                    </button>
                    <button
                      id={`btn-delete-project-${project.id}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setProjectToDelete(project);
                        setDeleteConfirmText('');
                      }}
                      className="p-1 hover:bg-rose-50 rounded text-rose-600 transition-colors"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Advanced Full-Screen Detail Dialog with Tabs */}
      {selectedProject && (
        <div id="project-detail-overlay" className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 z-40 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full p-6 shadow-2xl my-8 flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="flex justify-between items-start border-b border-slate-100 pb-4">
              <div>
                <span className="text-[10px] text-slate-400 font-mono font-bold">{selectedProject.code}</span>
                <h3 className="font-bold text-slate-900 text-lg mt-0.5">{selectedProject.name}</h3>
              </div>
              <button 
                onClick={() => setSelectedProject(null)} 
                className="p-1.5 hover:bg-slate-100 rounded-full text-slate-500"
              >
                <X size={18} />
              </button>
            </div>

            {/* TAB Navigation Headers */}
            <div className="flex border-b border-slate-100 overflow-x-auto gap-1 py-2 text-xs scrollbar-none shrink-0">
              {[
                { id: 'info', label: 'اطلاعات کلی' },
                { id: 'contract', label: 'قرارداد' },
                { id: 'revenues', label: 'درآمدها' },
                { id: 'expenses', label: 'هزینه‌ها' },
                { id: 'documents', label: 'اسناد پروژه' },
                { id: 'payments', label: 'پرداخت‌ها' },
                { id: 'profit_loss', label: 'محاسبه سود و زیان' },
                { id: 'partners', label: 'سهم شرکا' },
                { id: 'report', label: 'گزارش نهایی مالی' }
              ].map((tab) => (
                <button
                  key={tab.id}
                  id={`tab-button-${tab.id}`}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-3 py-2 font-bold whitespace-nowrap rounded-lg transition-colors shrink-0 ${
                    activeTab === tab.id 
                      ? 'bg-slate-900 text-white' 
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Scrollable Tab Content Container */}
            <div className="flex-1 overflow-y-auto py-5 space-y-5 text-sm text-slate-700 min-h-[350px]">
              {/* TAB 1: اطلاعات کلی */}
              {activeTab === 'info' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2">
                      <p className="text-xs font-semibold text-slate-400">شناسنامه پروژه</p>
                      <p><span className="font-bold text-slate-800">کد پروژه:</span> <span className="font-mono">{selectedProject.code}</span></p>
                      <p><span className="font-bold text-slate-800">شماره قرارداد:</span> <span className="font-mono">{selectedProject.contractNumber}</span></p>
                      <p><span className="font-bold text-slate-800">تاریخ ابلاغ:</span> <span className="font-mono">{selectedProject.startDate}</span></p>
                      <p><span className="font-bold text-slate-800">تاریخ خاتمه:</span> <span className="font-mono">{selectedProject.endDate}</span></p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 space-y-2">
                      <p className="text-xs font-semibold text-slate-400">تیم اجرای فیزیکی</p>
                      <p><span className="font-bold text-slate-800">کارفرما:</span> {customers.find(c => c.id === selectedProject.customerId)?.name || '-'}</p>
                      <p><span className="font-bold text-slate-800">مدیر پروژه:</span> {managers.find(m => m.id === selectedProject.projectManagerId)?.name || '-'}</p>
                      <p><span className="font-bold text-slate-800">بودجه تخصیص داده شده:</span> {formatPrice(selectedProject.budget)}</p>
                    </div>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <p className="text-xs font-semibold text-slate-400 mb-2">توضیحات و شرح فنی</p>
                    <p className="text-xs leading-relaxed text-slate-600">{selectedProject.description || 'توضیحات فنی ثبت نشده است.'}</p>
                  </div>

                  {!isObserver && (
                    <div className="pt-4 border-t border-slate-150 flex justify-end">
                      <button
                        onClick={() => {
                          setProjectToDelete(selectedProject);
                          setDeleteConfirmText('');
                        }}
                        className="flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-4 py-2 rounded-xl border border-rose-200 transition-colors cursor-pointer text-xs"
                      >
                        <Trash2 size={13} />
                        <span>حذف کامل این پروژه و داده‌های آن</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: قرارداد */}
              {activeTab === 'contract' && (
                <div className="space-y-4">
                  <div className="bg-slate-900 text-white p-5 rounded-xl flex justify-between items-center">
                    <div>
                      <p className="text-xs text-slate-400">شماره و اصالت قرارداد</p>
                      <p className="text-lg font-bold mt-1 font-mono">{currentContract ? currentContract.contractNumber : selectedProject.contractNumber}</p>
                    </div>
                    <div className="text-left">
                      <p className="text-xs text-slate-400">کل ارزش مالی قرارداد</p>
                      <p className="text-xl font-extrabold text-emerald-400 mt-1">{formatPrice(currentContract ? currentContract.amount : selectedProject.budget)}</p>
                    </div>
                  </div>

                  <div className="bg-white p-4 rounded-xl border border-slate-100 space-y-3">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                      <h4 className="text-xs font-bold text-slate-400">الحاقیه و متمم‌های رسمی</h4>
                      {!isAddingAnnex && (
                        <button
                          onClick={() => setIsAddingAnnex(true)}
                          className="flex items-center gap-1 bg-blue-50 text-blue-700 hover:bg-blue-100 text-[10px] font-bold px-2 py-1 rounded border border-blue-100 transition-colors cursor-pointer"
                        >
                          <PlusCircle size={12} />
                          <span>افزودن الحاقیه رسمی</span>
                        </button>
                      )}
                    </div>

                    {isAddingAnnex && (
                      <form onSubmit={handleAddAnnex} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                        <div className="flex justify-between items-center text-[11px] font-bold text-slate-700 border-b border-slate-150 pb-2">
                          <span>ثبت متمم یا الحاقیه فنی/مالی جدید</span>
                          <button type="button" onClick={() => { setIsAddingAnnex(false); setSelectedAnnexFile(null); }} className="text-slate-400 hover:text-slate-600">
                            <X size={14} />
                          </button>
                        </div>
                        <div className="space-y-2 text-xs">
                          <div>
                            <label className="block text-slate-500 mb-1 font-bold">عنوان الحاقیه رسمی <span className="text-rose-500">*</span></label>
                            <input
                              type="text"
                              required
                              value={newAnnexTitle}
                              onChange={(e) => setNewAnnexTitle(e.target.value)}
                              className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg outline-none focus:border-blue-500 text-xs"
                              placeholder="مثال: الحاقیه تمدید زمانی فاز اول"
                            />
                          </div>

                          {/* Choose file for contract/annex */}
                          <div className="border border-dashed border-slate-300 rounded-xl p-3 bg-white text-center hover:border-blue-500 transition-colors">
                            <input
                              type="file"
                              id="annex-file-input"
                              onChange={handleAnnexFileChange}
                              className="hidden"
                            />
                            <label htmlFor="annex-file-input" className="cursor-pointer flex flex-col items-center justify-center gap-1 text-blue-600 hover:text-blue-700">
                              <Upload className="text-slate-400 mx-auto" size={18} />
                              <span className="font-bold text-[11px]">انتخاب فایل سند رسمی (Choose File)</span>
                            </label>
                            {selectedAnnexFile && (
                              <div className="mt-1.5 text-[10px] font-bold text-emerald-600 bg-emerald-50 py-0.5 px-2 rounded border border-emerald-100 inline-block">
                                فایل پیوست: {selectedAnnexFile.name} ({(selectedAnnexFile.size / 1024 / 1024).toFixed(2)} MB)
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-1 text-xs">
                          <button
                            type="button"
                            onClick={() => { setIsAddingAnnex(false); setSelectedAnnexFile(null); }}
                            className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg font-bold animate-pulse"
                          >
                            انصراف
                          </button>
                          <button
                            type="submit"
                            className="bg-blue-600 hover:bg-blue-700 text-white font-bold px-4 py-1.5 rounded-lg"
                          >
                            ثبت الحاقیه رسمی
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="space-y-2">
                      {currentContract && currentContract.annexes && currentContract.annexes.map((annex, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-lg text-xs font-bold flex justify-between items-center hover:bg-slate-100 transition-colors">
                          <span className="text-slate-700">{annex}</span>
                          <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded text-[10px]">ضمیمه شده و رسمی</span>
                        </div>
                      ))}
                      {(!currentContract || !currentContract.annexes || currentContract.annexes.length === 0) && (
                        <div className="p-4 text-center text-slate-400 text-xs bg-slate-50/50 border border-dashed border-slate-100 rounded-lg">
                          هیچ الحاقیه یا متمم رسمی برای این قرارداد ثبت نشده است.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 3: درآمدها */}
              {activeTab === 'revenues' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-slate-400">درآمدهای ثبت شده پروژه</h4>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          exportToCSV(
                            projectRevenues.map(r => [r.date, r.description, r.referenceNumber, r.amount]),
                            ["تاریخ", "شرح تراکنش", "کد پیگیری", `مبلغ (${currency})`],
                            `درآمدهای_پروژه_${selectedProject.name}`
                          );
                        }}
                        className="flex items-center gap-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-bold px-2 py-1 rounded border border-emerald-200 transition-colors cursor-pointer"
                      >
                        <Download size={11} />
                        <span>دانلود فایل اکسل (Excel)</span>
                      </button>
                      <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">مجموع وصولی: {formatPrice(totalRevenue)}</span>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400">
                          <th className="pb-2">تاریخ</th>
                          <th className="pb-2">شرح تراکنش</th>
                          <th className="pb-2">کد پیگیری</th>
                          <th className="pb-2 text-left">مبلغ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {projectRevenues.map(r => (
                          <tr key={r.id}>
                            <td className="py-2.5 font-mono">{r.date}</td>
                            <td className="py-2.5 font-bold">{r.description}</td>
                            <td className="py-2.5 font-mono">{r.referenceNumber}</td>
                            <td className="py-2.5 text-left font-bold text-emerald-600">{formatPrice(r.amount)}</td>
                          </tr>
                        ))}
                        {projectRevenues.length === 0 && (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-slate-400">هیچ درآمد وصول‌شده‌ای برای این پروژه ثبت نشده است.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 4: هزینه‌ها */}
              {activeTab === 'expenses' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-slate-400">هزینه‌های ثبت شده پروژه</h4>
                    <div className="flex gap-2">
                      <button
                        onClick={() => {
                          exportToCSV(
                            projectExpenses.map(e => [e.date, e.description, e.category, e.amount]),
                            ["تاریخ", "شرح هزینه", "دسته‌بندی", `مبلغ (${currency})`],
                            `هزینه‌های_پروژه_${selectedProject.name}`
                          );
                        }}
                        className="flex items-center gap-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-bold px-2 py-1 rounded border border-emerald-200 transition-colors cursor-pointer"
                      >
                        <Download size={11} />
                        <span>دانلود فایل اکسل (Excel)</span>
                      </button>
                      <span className="text-xs font-bold text-rose-600 bg-rose-50 px-2 py-1 rounded">مجموع هزینه‌ها: {formatPrice(totalExpense)}</span>
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400">
                          <th className="pb-2">تاریخ</th>
                          <th className="pb-2">شرح هزینه</th>
                          <th className="pb-2">دسته‌بندی</th>
                          <th className="pb-2 text-left">مبلغ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {projectExpenses.map(e => (
                          <tr key={e.id}>
                            <td className="py-2.5 font-mono">{e.date}</td>
                            <td className="py-2.5 font-bold">{e.description}</td>
                            <td className="py-2.5">
                              <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded text-[10px] font-semibold">{e.category}</span>
                            </td>
                            <td className="py-2.5 text-left font-bold text-rose-600">{formatPrice(e.amount)}</td>
                          </tr>
                        ))}
                        {projectExpenses.length === 0 && (
                          <tr>
                            <td colSpan={4} className="py-8 text-center text-slate-400">هیچ هزینه‌ای برای این پروژه ثبت نشده است.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 5: اسناد */}
              {activeTab === 'documents' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-slate-400">پرونده دیجیتال پروژه</h4>
                    {!isUploadingDoc && (
                      <button
                        onClick={() => setIsUploadingDoc(true)}
                        className="flex items-center gap-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                      >
                        <Upload size={13} />
                        <span>بارگذاری سند جدید</span>
                      </button>
                    )}
                  </div>

                  {isUploadingDoc && (
                    <form onSubmit={handleAddDocument} className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                      <div className="flex justify-between items-center border-b border-slate-200 pb-2 mb-2">
                        <span className="text-xs font-bold text-slate-700">ثبت سند دیجیتال جدید</span>
                        <button type="button" onClick={() => { setIsUploadingDoc(false); setSelectedFile(null); }} className="text-slate-400 hover:text-slate-600">
                          <X size={14} />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div>
                          <label className="block text-slate-500 mb-1 font-bold">عنوان سند <span className="text-rose-500">*</span></label>
                          <input
                            type="text"
                            required
                            value={newDocTitle}
                            onChange={(e) => setNewDocTitle(e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg outline-none focus:border-blue-500"
                            placeholder="مثلا نقشه معماری فاز ۱"
                          />
                        </div>
                        <div>
                          <label className="block text-slate-500 mb-1 font-bold">نوع سند</label>
                          <select
                            value={newDocType}
                            onChange={(e: any) => setNewDocType(e.target.value)}
                            className="w-full px-3 py-1.5 border border-slate-200 bg-white rounded-lg outline-none font-bold"
                          >
                            <option value="pdf">PDF</option>
                            <option value="word">Word (docx)</option>
                            <option value="excel">Excel (xlsx)</option>
                            <option value="image">عکس / نقشه</option>
                            <option value="other">سایر پسوندها</option>
                          </select>
                        </div>
                      </div>

                      {/* File picker for Project Documents */}
                      <div className="border border-dashed border-slate-300 rounded-xl p-4 bg-white text-center hover:border-blue-500 transition-colors">
                        <input
                          type="file"
                          id="doc-file-input"
                          onChange={handleFileChange}
                          className="hidden"
                        />
                        <label htmlFor="doc-file-input" className="cursor-pointer flex flex-col items-center justify-center gap-1 text-blue-600 hover:text-blue-700">
                          <Upload className="text-slate-400 mx-auto" size={24} />
                          <span className="font-bold text-xs">انتخاب فایل سند از سیستم (Choose File)</span>
                          <span className="text-[10px] text-slate-400 font-normal">حداکثر حجم بارگذاری: ۵۰ مگابایت</span>
                        </label>
                        {selectedFile && (
                          <div className="mt-2 text-xs font-bold text-emerald-600 bg-emerald-50 py-1 px-3.5 rounded-lg inline-block border border-emerald-100">
                            فایل انتخاب شده: {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2 justify-end pt-1">
                        <button
                          type="button"
                          onClick={() => { setIsUploadingDoc(false); setSelectedFile(null); }}
                          className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 rounded-lg text-xs font-bold animate-pulse"
                        >
                          انصراف
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs"
                        >
                          ثبت و بارگذاری
                        </button>
                      </div>
                    </form>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {projectDocs.map((doc) => (
                      <div key={doc.id} className="p-3.5 bg-slate-50 border border-slate-100 rounded-xl flex justify-between items-center hover:bg-slate-100/50 transition-colors">
                        <div>
                          <p className="font-bold text-slate-800">{doc.title}</p>
                          <div className="flex flex-wrap gap-2 text-[10px] text-slate-400 mt-1 font-medium">
                            <span className="uppercase font-bold">{doc.fileType}</span>
                            <span>•</span>
                            <span>{doc.fileSize}</span>
                            <span>•</span>
                            <span>توسط {doc.uploadedBy}</span>
                            <span>•</span>
                            <span className="font-mono">{doc.uploadedAt}</span>
                          </div>
                        </div>
                        <button 
                          type="button"
                          onClick={() => {
                            if (doc.fileUrl && doc.fileUrl !== '#') {
                              window.open(doc.fileUrl, '_blank');
                            } else {
                              alert(`فایل ضمیمه واقعی برای سند "${doc.title}" یافت نشد. این یک رکورد قدیمی است.`);
                            }
                          }} 
                          className="text-blue-600 bg-blue-50 hover:bg-blue-100 px-2.5 py-1 rounded font-bold cursor-pointer transition-colors"
                        >
                          دانلود
                        </button>
                      </div>
                    ))}
                    {projectDocs.length === 0 && (
                      <div className="col-span-2 py-8 text-center text-slate-400 bg-slate-50/50 border border-dashed border-slate-200 rounded-xl">
                        هیچ سند دیجیتالی برای این پروژه بارگذاری نشده است.
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 6: پرداخت‌ها */}
              {activeTab === 'payments' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-slate-400">تراکنش‌های بانکی پروژه</h4>
                    <button
                      onClick={() => {
                        exportToCSV(
                          projectPayments.map(p => [
                            p.date, 
                            p.type === 'incoming' ? 'ورودی (درآمد)' : 'خروجی (هزینه)', 
                            p.method, 
                            p.amount
                          ]),
                          ["تاریخ", "جهت جریان مالی", "روش پرداخت", `مبلغ (${currency})`],
                          `تراکنش‌های_بانکی_پروژه_${selectedProject.name}`
                        );
                      }}
                      className="flex items-center gap-1 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-bold px-2 py-1 rounded border border-emerald-200 transition-colors cursor-pointer"
                    >
                      <Download size={11} />
                      <span>دانلود فایل اکسل (Excel)</span>
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead>
                        <tr className="border-b border-slate-100 text-slate-400">
                          <th className="pb-2">تاریخ</th>
                          <th className="pb-2">جهت جریان مالی</th>
                          <th className="pb-2">روش پرداخت</th>
                          <th className="pb-2">وضعیت</th>
                          <th className="pb-2 text-left">مبلغ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {projectPayments.map(p => (
                          <tr key={p.id}>
                            <td className="py-2.5 font-mono">{p.date}</td>
                            <td className="py-2.5">
                              <span className={`inline-flex items-center gap-1 font-bold ${p.type === 'incoming' ? 'text-emerald-600' : 'text-rose-500'}`}>
                                {p.type === 'incoming' ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
                                {p.type === 'incoming' ? 'ورودی (درآمد)' : 'خروجی (هزینه)'}
                              </span>
                            </td>
                            <td className="py-2.5 font-bold">{p.method}</td>
                            <td className="py-2.5">
                              <span className="bg-emerald-50 text-emerald-700 px-1.5 py-0.5 rounded text-[10px] font-semibold">انجام شده</span>
                            </td>
                            <td className={`py-2.5 text-left font-bold ${p.type === 'incoming' ? 'text-emerald-600' : 'text-rose-600'}`}>
                              {formatPrice(p.amount)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* TAB 7: سود و زیان */}
              {activeTab === 'profit_loss' && (
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-slate-400 border-b border-slate-100 pb-2">صورت سود و زیان واقعی (Real Time)</h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="bg-emerald-50/50 p-4 rounded-xl border border-emerald-100/60">
                      <p className="text-xs text-slate-500">مجموع درآمد حاصل‌شده (الف)</p>
                      <p className="text-lg font-bold text-emerald-600 mt-1">{formatPrice(totalRevenue)}</p>
                    </div>
                    <div className="bg-rose-50/50 p-4 rounded-xl border border-rose-100/60">
                      <p className="text-xs text-slate-500">مجموع هزینه‌های مستقیم (ب)</p>
                      <p className="text-lg font-bold text-rose-600 mt-1">{formatPrice(totalExpense)}</p>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <p className="text-xs text-slate-500">مالیات بر ارزش افزوده ({selectedProject.defaultTaxPercent}٪)</p>
                      <p className="text-lg font-bold text-slate-700 mt-1">{formatPrice(taxAmount)}</p>
                    </div>
                  </div>

                  <div className="bg-slate-900 text-white p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <p className="text-xs text-slate-400">سود ناخالص پروژه (الف - ب)</p>
                      <p className="text-lg font-bold mt-1 text-slate-200">{formatPrice(grossProfit)}</p>
                    </div>
                    <div className="h-px md:h-10 w-full md:w-px bg-slate-800" />
                    <div>
                      <p className="text-xs text-slate-400 font-semibold text-emerald-400">سود خالص کل (سود ناخالص - مالیات)</p>
                      <p className={`text-xl font-extrabold mt-1 ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {formatPrice(netProfit)}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 8: سهم شرکا */}
              {activeTab === 'partners' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                    <h4 className="text-xs font-bold text-slate-400">تقسیم سهام و سهم‌الشرکه سود خالص</h4>
                    <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">مبنا: سود خالص {formatPrice(netProfit)}</span>
                  </div>

                  {shareError && (
                    <div className="p-3 bg-rose-50 border border-rose-100 text-rose-600 rounded-lg text-xs flex items-center gap-2 font-bold">
                      <AlertCircle size={14} />
                      <span>{shareError}</span>
                    </div>
                  )}

                  {/* Profit Share configuration input form */}
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-xs font-semibold">
                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-2">
                        <label className="block text-slate-500">نام شریک اول</label>
                        <input 
                          type="text" 
                          value={partner1Name} 
                          onChange={(e) => setPartner1Name(e.target.value)} 
                          className="w-full p-2 border border-slate-200 rounded-lg bg-white" 
                          disabled={isObserver}
                        />
                        <label className="block text-slate-500">سهم (٪)</label>
                        <input 
                          type="number" 
                          value={partner1Percent} 
                          onChange={(e) => setPartner1Percent(e.target.value)} 
                          className="w-full p-2 border border-slate-200 rounded-lg bg-white font-mono" 
                          disabled={isObserver}
                        />
                        <p className="text-[10px] text-slate-400">مبلغ سهم: <b className="text-slate-900">{formatPrice(Math.max(0, netProfit) * Number(partner1Percent || 0) / 100)}</b></p>
                      </div>

                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-2">
                        <label className="block text-slate-500">نام شریک دوم</label>
                        <input 
                          type="text" 
                          value={partner2Name} 
                          onChange={(e) => setPartner2Name(e.target.value)} 
                          className="w-full p-2 border border-slate-200 rounded-lg bg-white" 
                          disabled={isObserver}
                        />
                        <label className="block text-slate-500">سهم (٪)</label>
                        <input 
                          type="number" 
                          value={partner2Percent} 
                          onChange={(e) => setPartner2Percent(e.target.value)} 
                          className="w-full p-2 border border-slate-200 rounded-lg bg-white font-mono" 
                          disabled={isObserver}
                        />
                        <p className="text-[10px] text-slate-400">مبلغ سهم: <b className="text-slate-900">{formatPrice(Math.max(0, netProfit) * Number(partner2Percent || 0) / 100)}</b></p>
                      </div>

                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-2">
                        <label className="block text-slate-500">نام شریک سوم</label>
                        <input 
                          type="text" 
                          value={partner3Name} 
                          onChange={(e) => setPartner3Name(e.target.value)} 
                          className="w-full p-2 border border-slate-200 rounded-lg bg-white" 
                          disabled={isObserver}
                        />
                        <label className="block text-slate-500">سهم (٪)</label>
                        <input 
                          type="number" 
                          value={partner3Percent} 
                          onChange={(e) => setPartner3Percent(e.target.value)} 
                          className="w-full p-2 border border-slate-200 rounded-lg bg-white font-mono" 
                          disabled={isObserver}
                        />
                        <p className="text-[10px] text-slate-400">مبلغ سهم: <b className="text-slate-900">{formatPrice(Math.max(0, netProfit) * Number(partner3Percent || 0) / 100)}</b></p>
                      </div>

                      <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-100 space-y-2">
                        <label className="block text-slate-500">سهم ثابت شرکت (٪)</label>
                        <input 
                          type="text" 
                          value="هلدینگ" 
                          disabled 
                          className="w-full p-2 border border-slate-200 rounded-lg bg-slate-100 text-slate-500" 
                        />
                        <label className="block text-slate-500">سهم (٪)</label>
                        <input 
                          type="number" 
                          value={companyPercent} 
                          onChange={(e) => setCompanyPercent(e.target.value)} 
                          className="w-full p-2 border border-slate-200 rounded-lg bg-white font-mono" 
                          disabled={isObserver}
                        />
                        <p className="text-[10px] text-slate-400">مبلغ سهم: <b className="text-slate-900">{formatPrice(Math.max(0, netProfit) * Number(companyPercent || 0) / 100)}</b></p>
                      </div>
                    </div>

                    <div className="bg-emerald-50 p-4 rounded-xl text-xs font-semibold text-emerald-800 flex justify-between items-center">
                      <span>جمع مجموع درصدهای تقسیم شده:</span>
                      <span className="font-mono text-sm">{ (Number(partner1Percent || 0) + Number(partner2Percent || 0) + Number(partner3Percent || 0) + Number(companyPercent || 0)) }٪</span>
                    </div>

                    {!isObserver && (
                      <button
                        id="btn-save-profit-share"
                        onClick={handleSaveShare}
                        className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold px-4 py-2 rounded-lg text-xs"
                      >
                        ثبت نهایی جدول تقسیم سود
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 9: گزارش مالی */}
              {activeTab === 'report' && (
                <div className="space-y-4">
                  <style>{`
                    @media print {
                      body {
                        background: white !important;
                        color: black !important;
                        direction: rtl !important;
                      }
                      /* Hide everything except the printable container */
                      #projects-view-root, 
                      #project-detail-overlay,
                      #projects-header, 
                      #projects-filter-bar, 
                      #projects-cards-grid,
                      #project-form-modal, 
                      #error-boundary-screen, 
                      #sidebar-root, 
                      nav, 
                      header, 
                      button,
                      .no-print {
                        display: none !important;
                      }
                      #printable-project-report {
                        display: block !important;
                        position: absolute !important;
                        top: 0 !important;
                        left: 0 !important;
                        width: 100% !important;
                        padding: 20px !important;
                        border: none !important;
                        box-shadow: none !important;
                        background: white !important;
                      }
                    }
                  `}</style>
                  
                  <div className="flex justify-end gap-2 no-print">
                    <button
                      onClick={() => {
                        const clientName = customers.find(c => c.id === selectedProject.customerId)?.name || '-';
                        const mgrName = managers.find(m => m.id === selectedProject.projectManagerId)?.name || '-';
                        
                        const summaryData = [
                          ["شاخص مالی", "توضیحات / مقدار", "واحد"],
                          ["نام پروژه", selectedProject.name, "-"],
                          ["کد پروژه", selectedProject.code, "-"],
                          ["نام کارفرما", clientName, "-"],
                          ["مدیر پروژه", mgrName, "-"],
                          ["کل ارزش پیمان / بودجه مصوب", selectedProject.budget, "تومان"],
                          ["کل درآمدهای وصولی حاصل شده", totalRevenue, "تومان"],
                          ["کل هزینه‌ها و مخارج مستقیم پروژه", totalExpense, "تومان"],
                          ["سود یا زیان ناخالص", grossProfit, "تومان"],
                          ["درصد مالیات بر ارزش افزوده", selectedProject.defaultTaxPercent, "درصد"],
                          ["مبلغ مالیات کسر شده", taxAmount, "تومان"],
                          ["سود یا زیان خالص نهایی", netProfit, "تومان"],
                          ["نرخ تحقق مالی (درصد وصولی به کل بودجه)", ((totalRevenue / selectedProject.budget) * 100).toFixed(1), "درصد"]
                        ];

                        exportToCSV(
                          summaryData,
                          [],
                          `گزارش_تراز_مالی_پروژه_${selectedProject.name}`
                        );
                      }}
                      className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      <Download size={14} />
                      <span>دانلود گزارش تراز مالی (Excel)</span>
                    </button>
                    <button 
                      onClick={() => window.print()}
                      className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      <PlusCircle size={14} className="rotate-45" />
                      <span>چاپ و خروجی فایل چاپی</span>
                    </button>
                  </div>

                  <div id="printable-project-report" className="p-8 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-6">
                    {/* Official Letterhead Header */}
                    <div className="border-b-2 border-slate-900 pb-4 flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-slate-900 text-white rounded-xl flex items-center justify-center font-black text-lg">
                          A
                        </div>
                        <div>
                          <h3 className="font-extrabold text-slate-900 text-base">هلدینگ مهندسی و مالی اندیشه اندیشان</h3>
                          <p className="text-[10px] text-slate-400 mt-0.5 font-medium">سامانه یکپارچه مدیریت عملکرد مالی پروژه‌ها</p>
                        </div>
                      </div>
                      <div className="text-left text-[11px] text-slate-500 space-y-1 font-medium font-mono">
                        <p>تاریخ گزارش: {new Date().toLocaleDateString('fa-IR')}</p>
                        <p>شماره سند: RPT-{selectedProject.code.replace('PRJ-', '')}</p>
                        <p>طبقه‌بندی: <span className="text-rose-600 font-bold">محرمانه مالی</span></p>
                      </div>
                    </div>

                    <div className="text-center py-2">
                      <h2 className="font-black text-slate-900 text-lg border-b border-slate-100 pb-2 inline-block px-8">گزارش تراز عملکرد جامع مالی پروژه</h2>
                    </div>

                    {/* Metadata Grid */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-150 text-xs">
                      <div>
                        <span className="text-slate-400 block mb-1">نام پروژه</span>
                        <span className="font-bold text-slate-900">{selectedProject.name}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block mb-1">کد اختصاصی پروژه</span>
                        <span className="font-bold text-slate-900 font-mono">{selectedProject.code}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block mb-1">کارفرمای طرف قرارداد</span>
                        <span className="font-bold text-slate-900">{customers.find(c => c.id === selectedProject.customerId)?.name || '-'}</span>
                      </div>
                      <div>
                        <span className="text-slate-400 block mb-1">شماره پیمان</span>
                        <span className="font-bold text-slate-900 font-mono">{selectedProject.contractNumber}</span>
                      </div>
                    </div>

                    {/* Financial Summary Breakdown */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-black text-slate-900 border-r-4 border-slate-900 pr-2">خلاصه تراز سود و زیان عملیاتی</h4>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="p-3 bg-emerald-50/40 border border-emerald-100 rounded-lg text-center">
                          <span className="text-[10px] text-emerald-700 font-bold block">مجموع درآمدهای محقق شده (وصولی)</span>
                          <span className="text-sm font-extrabold text-emerald-700 mt-1 block">{formatPrice(totalRevenue)}</span>
                        </div>
                        <div className="p-3 bg-rose-50/40 border border-rose-100 rounded-lg text-center">
                          <span className="text-[10px] text-rose-700 font-bold block">مجموع مخارج و هزینه‌های جاری</span>
                          <span className="text-sm font-extrabold text-rose-700 mt-1 block">{formatPrice(totalExpense)}</span>
                        </div>
                        <div className={`p-3 border rounded-lg text-center ${grossProfit >= 0 ? 'bg-teal-50/40 border-teal-100' : 'bg-red-50/40 border-red-100'}`}>
                          <span className={`text-[10px] font-bold block ${grossProfit >= 0 ? 'text-teal-700' : 'text-red-700'}`}>سود یا زیان ناخالص عملیاتی (تراز جاری)</span>
                          <span className={`text-sm font-extrabold mt-1 block ${grossProfit >= 0 ? 'text-teal-700' : 'text-red-700'}`}>{formatPrice(grossProfit)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Detailed Data Tables for the printed view */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs pt-2">
                      <div className="space-y-2">
                        <h5 className="font-bold text-slate-800 border-r-2 border-emerald-500 pr-1.5 mb-1.5">ریز دریافتی‌ها و درآمدها</h5>
                        <table className="w-full text-right border-collapse">
                          <thead>
                            <tr className="bg-slate-100 border-b border-slate-200">
                              <th className="py-1.5 px-2 text-slate-500">تاریخ</th>
                              <th className="py-1.5 px-2 text-slate-500">شرح بابت</th>
                              <th className="py-1.5 px-2 text-slate-500 text-left">مبلغ ({currency})</th>
                            </tr>
                          </thead>
                          <tbody>
                            {projectRevenues.slice(0, 5).map((rev) => (
                              <tr key={rev.id} className="border-b border-slate-100 hover:bg-slate-50/30">
                                <td className="py-1 px-2 font-mono text-slate-600">{rev.date}</td>
                                <td className="py-1 px-2 text-slate-700">{rev.description || 'پیش‌دریافت یا صورت‌وضعیت'}</td>
                                <td className="py-1 px-2 text-left font-bold text-emerald-600 font-mono">{rev.amount.toLocaleString()}</td>
                              </tr>
                            ))}
                            {projectRevenues.length === 0 && (
                              <tr>
                                <td colSpan={3} className="py-4 text-center text-slate-400">هیچ درآمد یا دریافتی ثبت نشده است.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>

                      <div className="space-y-2">
                        <h5 className="font-bold text-slate-800 border-r-2 border-rose-500 pr-1.5 mb-1.5">ریز مخارج و هزینه‌کردها</h5>
                        <table className="w-full text-right border-collapse">
                          <thead>
                            <tr className="bg-slate-100 border-b border-slate-200">
                              <th className="py-1.5 px-2 text-slate-500">تاریخ</th>
                              <th className="py-1.5 px-2 text-slate-500">شرح بابت</th>
                              <th className="py-1.5 px-2 text-slate-500 text-left">مبلغ ({currency})</th>
                            </tr>
                          </thead>
                          <tbody>
                            {projectExpenses.slice(0, 5).map((exp) => (
                              <tr key={exp.id} className="border-b border-slate-100 hover:bg-slate-50/30">
                                <td className="py-1 px-2 font-mono text-slate-600">{exp.date}</td>
                                <td className="py-1 px-2 text-slate-700">{exp.description || 'هزینه عملیاتی'}</td>
                                <td className="py-1 px-2 text-left font-bold text-rose-500 font-mono">{exp.amount.toLocaleString()}</td>
                              </tr>
                            ))}
                            {projectExpenses.length === 0 && (
                              <tr>
                                <td colSpan={3} className="py-4 text-center text-slate-400">هیچ هزینه یا مخارجی ثبت نشده است.</td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Official Signatures footer */}
                    <div className="pt-12 grid grid-cols-3 gap-4 text-center text-xs">
                      <div className="space-y-12">
                        <p className="font-bold text-slate-800">امضای مدیر محترم پروژه</p>
                        <div className="h-10"></div>
                        <p className="text-slate-400 text-[10px]">مهر و امضای الکترونیک</p>
                      </div>
                      <div className="space-y-12">
                        <p className="font-bold text-slate-800">تاییدیه حسابرسی و امور مالی</p>
                        <div className="h-10"></div>
                        <p className="text-slate-400 text-[10px]">مهر و امضای الکترونیک</p>
                      </div>
                      <div className="space-y-12">
                        <p className="font-bold text-slate-800">مدیریت هلدینگ / هیئت مدیره</p>
                        <div className="h-10"></div>
                        <p className="text-slate-400 text-[10px]">مهر و امضای الکترونیک</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Project Form overlay modal */}
      {isFormOpen && (
        <div id="project-form-modal" className="fixed inset-0 bg-slate-950/40 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-4">
              <h3 className="font-bold text-slate-900 text-lg">
                {editingProject ? 'ویرایش اطلاعات پروژه' : 'تعریف پروژه جدید'}
              </h3>
              <button onClick={() => setIsFormOpen(false)} className="p-1.5 hover:bg-slate-100 rounded-full text-slate-500">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitProject} className="space-y-4 text-xs font-semibold">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1">عنوان پروژه <span className="text-rose-500">*</span></label>
                  <input
                    id="input-project-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-emerald-500"
                    placeholder="توسعه اپلیکیشن خدمات مشترکین"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">کد پروژه (اختصاصی) <span className="text-rose-500">*</span></label>
                  <input
                    id="input-project-code"
                    type="text"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-emerald-500 font-mono"
                    placeholder="PRJ-1405-12"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1">انتخاب مشتری / کارفرما <span className="text-rose-500">*</span></label>
                  <select
                    id="input-project-customer"
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none bg-white"
                  >
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.name} ({c.company})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">شماره قرارداد رسمی</label>
                  <input
                    id="input-project-contract"
                    type="text"
                    value={contractNumber}
                    onChange={(e) => setContractNumber(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-emerald-500 font-mono"
                    placeholder="CT-40512"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1">انتخاب مدیر پروژه <span className="text-rose-500">*</span></label>
                  <select
                    id="input-project-manager"
                    value={projectManagerId}
                    onChange={(e) => setProjectManagerId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg outline-none bg-white"
                  >
                    {managers.map(m => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">مبلغ کل بودجه قرارداد (تومان) <span className="text-rose-500">*</span></label>
                  <input
                    id="input-project-budget"
                    type="number"
                    required
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-emerald-500 font-mono"
                    placeholder="بودجه به تومان"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1">تاریخ شروع پروژه <span className="text-rose-500">*</span></label>
                  <input
                    id="input-project-start"
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">تاریخ پایان حدودی <span className="text-rose-500">*</span></label>
                  <input
                    id="input-project-end"
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 mb-1">درصد پیشرفت فیزیکی (٪)</label>
                  <input
                    id="input-project-progress"
                    type="number"
                    min="0"
                    max="100"
                    value={progress}
                    onChange={(e) => setProgress(Number(e.target.value))}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">درصد پیش‌فرض مالیات (٪)</label>
                  <input
                    id="input-project-tax"
                    type="number"
                    min="0"
                    max="100"
                    value={defaultTaxPercent}
                    onChange={(e) => setDefaultTaxPercent(Number(e.target.value))}
                    className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 mb-1">شرح و توضیحات پروژه</label>
                <textarea
                  id="input-project-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3.5 py-2 border border-slate-200 rounded-lg outline-none focus:border-emerald-500 resize-none"
                  placeholder="شرح اهداف پروژه..."
                />
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50 font-semibold"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold rounded-lg shadow-md"
                >
                  ذخیره پروژه
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Custom Project Deletion Confirmation Modal */}
      {projectToDelete && (
        <div id="delete-confirmation-modal" className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 text-right" dir="rtl">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3 text-rose-600">
              <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center">
                <AlertCircle size={20} />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-900 text-sm">حذف قطعی و کامل پروژه</h3>
                <p className="text-[10px] text-slate-400 mt-0.5">هشدار امنیتی: این اقدام غیرقابل بازگشت است</p>
              </div>
            </div>

            <div className="bg-rose-50/50 border border-rose-100 rounded-xl p-3.5 space-y-2 text-xs">
              <p className="font-bold text-slate-800">
                آیا از حذف کامل پروژه <span className="text-rose-600 font-extrabold">«{projectToDelete.name}»</span> اطمینان دارید؟
              </p>
              <p className="text-slate-500 leading-relaxed text-[11px]">
                با حذف این پروژه، تمامی داده‌های متصل به آن شامل قرارداد رسمی، متمم‌ها، اسناد آپلود شده، درآمدها، هزینه‌ها و تراکنش‌های بانکی مرتبط به طور دائم از پایگاه داده حذف خواهند شد.
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-slate-600">
                جهت تایید نهایی، لطفاً کلمه <span className="text-rose-600 font-extrabold">«حذف»</span> را در کادر زیر بنویسید:
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="حذف"
                className="w-full px-3.5 py-2 border border-slate-200 rounded-xl outline-none focus:border-rose-500 font-bold text-center text-xs bg-slate-50 focus:bg-white transition-all placeholder:text-slate-300"
              />
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                type="button"
                disabled={deleteConfirmText !== 'حذف' || isDeleting}
                onClick={handleConfirmDelete}
                className={`flex-1 py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  deleteConfirmText === 'حذف' && !isDeleting
                    ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-md shadow-rose-500/10'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isDeleting ? (
                  <span className="w-4 h-4 border-2 border-slate-400 border-t-transparent rounded-full animate-spin"></span>
                ) : (
                  <>
                    <Trash2 size={13} />
                    <span>حذف قطعی پروژه</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setProjectToDelete(null);
                  setDeleteConfirmText('');
                }}
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                انصراف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
