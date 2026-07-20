/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';

// Import Sequelize initialization and models
import { 
  initDatabase, 
  logActivity, 
  dbStatus,
  User, 
  Customer, 
  Project, 
  Contract, 
  Revenue, 
  Expense, 
  Payment, 
  ProfitShare, 
  Document, 
  Setting, 
  BankCard, 
  ActivityLog,
  sequelize,
  Op
} from './db.js';

// Load environmental variables
dotenv.config();

// Ensure the database is initialized
initDatabase();

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  const JWT_SECRET = process.env.JWT_SECRET;
  if (!JWT_SECRET) {
    console.warn('[WARNING] JWT_SECRET is not set in environment variables!');
  }

  app.use(express.json({ limit: '50mb' }));
  
  // Serve uploads directory
  const uploadsDir = path.join(process.cwd(), 'uploads');
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir);
  }
  app.use('/uploads', express.static(uploadsDir));

  // API CORS and Logger middlewares
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // DB Connection Health Check Middleware
  app.use('/api', (req, res, next) => {
    if (!dbStatus.connected) {
      return res.status(500).json({ 
        error: 'پایگاه داده متصل نیست. لطفا تنظیمات پایگاه داده MySQL خود را در فایل .env وارد کنید.',
        details: dbStatus.error 
      });
    }
    next();
  });

  // Auth helper
  const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'احراز هویت انجام نشده است' });

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      next();
    } catch (e) {
      if (e.name === 'TokenExpiredError') {
        return res.status(403).json({ error: 'نشست کاربری شما منقضی شده است' });
      }
      return res.status(403).json({ error: 'توکن نامعتبر است' });
    }
  };

  // --- API Routes ---

  // Auth APIs
  app.post('/api/auth/login', async (req, res) => {
    try {
      const { username, password } = req.body;
      if (!username || !password) {
        return res.status(400).json({ error: 'نام کاربری و کلمه عبور الزامی هستند' });
      }

      const user = await User.findOne({ where: { username } });

      if (!user) {
        return res.status(400).json({ error: 'نام کاربری یا رمز عبور اشتباه است' });
      }

      const isMatch = await bcrypt.compare(password, user.password) || password === user.password;
      if (!isMatch) {
        return res.status(400).json({ error: 'نام کاربری یا رمز عبور اشتباه است' });
      }

      // Generate JWT token
      const payload = {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role
      };
      const token = jwt.sign(payload, JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '1d' });
      
      await logActivity(user.id, user.username, 'ورود کاربران', `ورود موفقیت‌آمیز کاربر ${user.name}`);

      res.json({
        token,
        user: {
          id: user.id,
          username: user.username,
          name: user.name,
          email: user.email,
          role: user.role
        }
      });
    } catch (err) {
      console.error('[AUTH ERROR] Login failed:', err);
      res.status(500).json({ error: 'خطای سرور در فرآیند ورود کاربر' });
    }
  });

  app.get('/api/auth/me', authenticateToken, async (req, res) => {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ error: 'کاربر یافت نشد' });
    res.json({
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      role: user.role
    });
  });

  // Users CRUD
  app.get('/api/users', authenticateToken, async (req, res) => {
    const users = await User.findAll();
    res.json(users.map((u) => ({ id: u.id, username: u.username, name: u.name, email: u.email, role: u.role })));
  });

  app.post('/api/users', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'عدم دسترسی کافی' });
    const { username, password, name, email, role } = req.body;
    const existing = await User.findOne({ where: { username } });
    if (existing) {
      return res.status(400).json({ error: 'نام کاربری از قبل وجود دارد' });
    }
    const newUser = await User.create({ id: `u${Date.now()}`, username, password, name, email, role });
    await logActivity(req.user.id, req.user.username, 'تعریف کاربر جدید', `کاربر ${name} با نقش ${role} تعریف شد`);
    res.status(201).json(newUser);
  });

  app.delete('/api/users/:id', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'عدم دسترسی کافی' });
    const { id } = req.params;
    if (id === req.user.id) return res.status(400).json({ error: 'امکان حذف کاربر فعال وجود ندارد' });
    
    const user = await User.findByPk(id);
    if (!user) return res.status(404).json({ error: 'کاربر یافت نشد' });
    
    const name = user.name;
    await user.destroy();
    
    await logActivity(req.user.id, req.user.username, 'حذف کاربر', `کاربر ${name} حذف گردید`);
    res.json({ success: true });
  });

  // Customers CRUD
  app.get('/api/customers', authenticateToken, async (req, res) => {
    const rawCustomers = await Customer.findAll({ raw: true });
    const allProjects = await Project.findAll({ raw: true });
    const allRevenues = await Revenue.findAll({ raw: true });
    const allContracts = await Contract.findAll({ raw: true });

    // Compute balance dynamically matching frontend expectations
    const customers = rawCustomers.map((c) => {
      const projIds = allProjects.filter((p) => p.customerId === c.id).map((p) => p.id);
      const totalRevenue = allRevenues.filter((r) => projIds.includes(r.projectId)).reduce((acc, r) => acc + r.amount, 0);
      const totalContract = allContracts.filter((con) => projIds.includes(con.projectId)).reduce((acc, con) => acc + con.amount, 0);
      return {
        ...c,
        balance: totalContract - totalRevenue // receivables
      };
    });
    res.json(customers);
  });

  app.post('/api/customers', authenticateToken, async (req, res) => {
    const { name, company, phone, email, address } = req.body;
    const newCustomer = await Customer.create({ 
      id: `c${Date.now()}`, 
      name, 
      company, 
      phone, 
      email, 
      address, 
      balance: 0 
    });
    await logActivity(req.user.id, req.user.username, 'ثبت مشتری جدید', `مشتری ${name} از شرکت ${company} ثبت شد`);
    res.status(201).json(newCustomer);
  });

  app.put('/api/customers/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { name, company, phone, email, address } = req.body;
    
    const customer = await Customer.findByPk(id);
    if (!customer) return res.status(404).json({ error: 'مشتری یافت نشد' });
    
    customer.name = name;
    customer.company = company;
    customer.phone = phone;
    customer.email = email;
    customer.address = address;
    await customer.save();
    
    await logActivity(req.user.id, req.user.username, 'ویرایش مشتری', `اطلاعات مشتری ${name} اصلاح گردید`);
    res.json(customer);
  });

  app.delete('/api/customers/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    
    const projectWithCustomer = await Project.findOne({ where: { customerId: id } });
    if (projectWithCustomer) {
      return res.status(400).json({ error: 'این مشتری دارای پروژه‌های فعال است و قابل حذف نیست' });
    }
    
    const customer = await Customer.findByPk(id);
    if (!customer) return res.status(404).json({ error: 'مشتری یافت نشد' });
    
    const name = customer.name;
    await customer.destroy();
    
    await logActivity(req.user.id, req.user.username, 'حذف مشتری', `مشتری ${name} حذف شد`);
    res.json({ success: true });
  });

  // Projects CRUD
  app.get('/api/projects', authenticateToken, async (req, res) => {
    const projects = await Project.findAll();
    res.json(projects);
  });

  app.post('/api/projects', authenticateToken, async (req, res) => {
    const { name, code, customerId, contractNumber, projectManagerId, startDate, endDate, budget, description, progress, defaultTaxPercent } = req.body;
    
    const existing = await Project.findOne({ where: { code } });
    if (existing) {
      return res.status(400).json({ error: 'کد پروژه تکراری است' });
    }
    
    const newProject = await Project.create({
      id: `p${Date.now()}`,
      name,
      code,
      customerId,
      contractNumber,
      projectManagerId,
      startDate,
      endDate,
      status: 'active',
      budget: Number(budget),
      description,
      progress: Number(progress || 0),
      defaultTaxPercent: Number(defaultTaxPercent || 9)
    });
    
    // Also create matching contract record automatically
    await Contract.create({
      id: `con${Date.now()}`,
      projectId: newProject.id,
      contractNumber: contractNumber || `CT-${code.replace('PRJ-', '')}`,
      date: startDate,
      amount: Number(budget),
      status: 'signed',
      annexes: []
    });

    await logActivity(req.user.id, req.user.username, 'تعریف پروژه جدید', `پروژه ${name} با بودجه ${budget} تعریف شد`);
    res.status(201).json(newProject);
  });

  app.put('/api/projects/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { name, code, customerId, contractNumber, projectManagerId, startDate, endDate, status, budget, description, progress, defaultTaxPercent } = req.body;
    
    const project = await Project.findByPk(id);
    if (!project) return res.status(404).json({ error: 'پروژه یافت نشد' });

    project.name = name;
    project.code = code;
    project.customerId = customerId;
    project.contractNumber = contractNumber;
    project.projectManagerId = projectManagerId;
    project.startDate = startDate;
    project.endDate = endDate;
    project.status = status;
    project.budget = Number(budget);
    project.description = description;
    project.progress = Number(progress);
    project.defaultTaxPercent = Number(defaultTaxPercent);
    await project.save();

    // Sync matching contract amount
    const contract = await Contract.findOne({ where: { projectId: id } });
    if (contract) {
      contract.amount = Number(budget);
      contract.contractNumber = contractNumber;
      await contract.save();
    }

    await logActivity(req.user.id, req.user.username, 'اصلاح پروژه', `مشخصات پروژه ${name} به‌روزرسانی شد`);
    res.json(project);
  });

  app.delete('/api/projects/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    
    const project = await Project.findByPk(id);
    if (!project) return res.status(404).json({ error: 'پروژه یافت نشد' });
    
    const name = project.name;

    // Cascade delete associated records
    await Revenue.destroy({ where: { projectId: id } });
    await Expense.destroy({ where: { projectId: id } });
    await Payment.destroy({ where: { projectId: id } });
    await Contract.destroy({ where: { projectId: id } });
    await ProfitShare.destroy({ where: { projectId: id } });
    await Document.destroy({ where: { projectId: id } });

    await project.destroy();

    await logActivity(req.user.id, req.user.username, 'حذف پروژه', `پروژه ${name} به همراه تمام سوابق مالی و اسناد آن حذف گردید`);
    res.json({ success: true });
  });

  // Contracts APIs
  app.get('/api/contracts', authenticateToken, async (req, res) => {
    const contracts = await Contract.findAll();
    res.json(contracts);
  });

  // Get project contract
  app.get('/api/projects/:projectId/contracts', authenticateToken, async (req, res) => {
    const { projectId } = req.params;
    
    let contract = await Contract.findOne({ where: { projectId } });
    if (!contract) {
      const project = await Project.findByPk(projectId);
      contract = await Contract.create({
        id: `con${Date.now()}`,
        projectId,
        contractNumber: project ? project.contractNumber : `CT-${Date.now().toString().slice(-5)}`,
        date: project ? project.startDate : new Date().toISOString().split('T')[0],
        amount: project ? project.budget : 0,
        status: 'signed',
        annexes: []
      });
    }
    res.json(contract);
  });

  app.post('/api/contracts', authenticateToken, async (req, res) => {
    const { projectId, contractNumber, date, amount, status, annexes } = req.body;
    
    const newContract = await Contract.create({
      id: `con${Date.now()}`,
      projectId,
      contractNumber,
      date,
      amount: Number(amount),
      status,
      annexes: annexes || []
    });
    
    await logActivity(req.user.id, req.user.username, 'ثبت قرارداد جدید', `قرارداد شماره ${contractNumber} ثبت گردید`);
    res.status(201).json(newContract);
  });

  // Add annex to project contract
  app.post('/api/projects/:projectId/contracts/annexes', authenticateToken, async (req, res) => {
    const { projectId } = req.params;
    const { title } = req.body;
    
    let contract = await Contract.findOne({ where: { projectId } });
    if (!contract) {
      const project = await Project.findByPk(projectId);
      contract = await Contract.create({
        id: `con${Date.now()}`,
        projectId,
        contractNumber: project ? project.contractNumber : `CT-${Date.now().toString().slice(-5)}`,
        date: project ? project.startDate : new Date().toISOString().split('T')[0],
        amount: project ? project.budget : 0,
        status: 'signed',
        annexes: []
      });
    }
    
    let annexes = contract.annexes || [];
    if (!Array.isArray(annexes)) {
      try {
        annexes = typeof annexes === 'string' ? JSON.parse(annexes) : [];
      } catch (e) {
        annexes = [];
      }
    }
    
    annexes.push(title);
    contract.annexes = annexes;
    contract.changed('annexes', true);
    await contract.save();
    
    await logActivity(req.user.id, req.user.username, 'ثبت الحاقیه قرارداد', `الحاقیه "${title}" برای قرارداد پروژه ${projectId} ثبت گردید`);
    res.status(201).json(contract);
  });

  // Revenues CRUD
  app.get('/api/revenues', authenticateToken, async (req, res) => {
    const revenues = await Revenue.findAll();
    res.json(revenues);
  });

  app.post('/api/revenues', authenticateToken, async (req, res) => {
    const t = await sequelize.transaction();
    try {
      const { 
        projectId, 
        customerId, 
        amount, 
        date, 
        paymentType, 
        referenceNumber, 
        description,
        chequeIssueDate,
        chequeDueDate,
        chequeNumber,
        chequeAddAsDoc
      } = req.body;
      
      const newRevenue = await Revenue.create({
        id: `rev${Date.now()}`,
        projectId,
        customerId,
        amount: Number(amount),
        date,
        paymentType,
        referenceNumber,
        description,
        chequeIssueDate: paymentType === 'cheque' ? chequeIssueDate : null,
        chequeDueDate: paymentType === 'cheque' ? chequeDueDate : null,
        chequeNumber: paymentType === 'cheque' ? chequeNumber : null
      }, { transaction: t });

      // If chequeAddAsDoc is true, automatically save it to the project's documents
      if (paymentType === 'cheque' && chequeAddAsDoc) {
        const docId = `doc${Date.now()}`;
        await Document.create({
          id: docId,
          projectId,
          title: `اطلاعات چک شماره ${chequeNumber || ''} - سررسید ${chequeDueDate || ''}`,
          fileType: 'pdf',
          fileSize: '0.01 MB',
          fileUrl: '#',
          uploadedBy: req.user.name,
          uploadedAt: new Date().toISOString().split('T')[0]
        }, { transaction: t });
      }

      // Auto record into Payments history
      await Payment.create({
        id: `pay${Date.now()}`,
        type: 'incoming',
        projectId,
        amount: Number(amount),
        date,
        method: paymentType,
        status: 'done',
        referenceNumber,
        revenueId: newRevenue.id,
        description: `درآمد پروژه: ${description}`
      }, { transaction: t });

      await logActivity(req.user.id, req.user.username, 'ثبت درآمد جدید', `مبلغ ${amount} تومان به عنوان درآمد ثبت شد`);
      
      await t.commit();
      res.status(201).json(newRevenue);
    } catch (err) {
      await t.rollback();
      console.error('[REVENUE ERROR] Create revenue failed:', err);
      res.status(500).json({ error: 'خطا در ثبت درآمد جدید و همگام‌سازی تراکنش‌ها' });
    }
  });

  app.delete('/api/revenues/:id', authenticateToken, async (req, res) => {
    const t = await sequelize.transaction();
    try {
      const { id } = req.params;
      
      const rev = await Revenue.findByPk(id, { transaction: t });
      if (!rev) {
        await t.rollback();
        return res.status(404).json({ error: 'درآمد یافت نشد' });
      }
      
      const amount = rev.amount;
      const refNum = rev.referenceNumber;
      
      await rev.destroy({ transaction: t });
      
      // Delete corresponding payment
      await Payment.destroy({
        where: {
          [Op.or]: [
            { revenueId: id },
            { referenceNumber: refNum, type: 'incoming' }
          ]
        },
        transaction: t
      });

      await logActivity(req.user.id, req.user.username, 'حذف درآمد', `درآمد به مبلغ ${amount} حذف شد`);
      
      await t.commit();
      res.json({ success: true });
    } catch (err) {
      await t.rollback();
      console.error('[REVENUE ERROR] Delete revenue failed:', err);
      res.status(500).json({ error: 'خطا در حذف درآمد و تراکنش‌های مرتبط' });
    }
  });

  app.put('/api/revenues/:id', authenticateToken, async (req, res) => {
    const t = await sequelize.transaction();
    try {
      const { id } = req.params;
      const { 
        projectId, 
        customerId, 
        amount, 
        date, 
        paymentType, 
        referenceNumber, 
        description,
        chequeIssueDate,
        chequeDueDate,
        chequeNumber,
        chequeAddAsDoc
      } = req.body;
      
      const rev = await Revenue.findByPk(id, { transaction: t });
      if (!rev) {
        await t.rollback();
        return res.status(404).json({ error: 'درآمد یافت نشد' });
      }

      rev.projectId = projectId;
      rev.customerId = customerId;
      rev.amount = Number(amount);
      rev.date = date;
      rev.paymentType = paymentType;
      rev.referenceNumber = referenceNumber;
      rev.description = description;
      rev.chequeIssueDate = paymentType === 'cheque' ? chequeIssueDate : null;
      rev.chequeDueDate = paymentType === 'cheque' ? chequeDueDate : null;
      rev.chequeNumber = paymentType === 'cheque' ? chequeNumber : null;
      await rev.save({ transaction: t });

      // If chequeAddAsDoc is true, automatically save it to the project's documents if not already created
      if (paymentType === 'cheque' && chequeAddAsDoc) {
        const docTitle = `اطلاعات چک شماره ${chequeNumber || ''} - سررسید ${chequeDueDate || ''}`;
        const docExists = await Document.findOne({ where: { projectId, title: docTitle }, transaction: t });
        if (!docExists) {
          await Document.create({
            id: `doc${Date.now()}`,
            projectId,
            title: docTitle,
            fileType: 'pdf',
            fileSize: '0.01 MB',
            fileUrl: '#',
            uploadedBy: req.user.name,
            uploadedAt: new Date().toISOString().split('T')[0]
          }, { transaction: t });
        }
      }

      // Sync matching payment
      const payment = await Payment.findOne({
        where: {
          [Op.or]: [
            { revenueId: id },
            { referenceNumber: rev.referenceNumber, type: 'incoming' }
          ]
        },
        transaction: t
      });
      if (payment) {
        payment.projectId = projectId;
        payment.amount = Number(amount);
        payment.date = date;
        payment.method = paymentType;
        payment.referenceNumber = referenceNumber;
        payment.description = `درآمد پروژه: ${description}`;
        await payment.save({ transaction: t });
      }

      await logActivity(req.user.id, req.user.username, 'ویرایش درآمد', `درآمد به شناسه ${id} ویرایش شد`);
      
      await t.commit();
      res.json(rev);
    } catch (err) {
      await t.rollback();
      console.error('[REVENUE ERROR] Update revenue failed:', err);
      res.status(500).json({ error: 'خطا در بروزرسانی درآمد و تراکنش‌ها' });
    }
  });

  // Expenses CRUD
  app.get('/api/expenses', authenticateToken, async (req, res) => {
    const expenses = await Expense.findAll();
    res.json(expenses);
  });

  app.post('/api/expenses', authenticateToken, async (req, res) => {
    const t = await sequelize.transaction();
    try {
      const { projectId, amount, date, category, description } = req.body;
      
      const newExpense = await Expense.create({
        id: `exp${Date.now()}`,
        projectId,
        amount: Number(amount),
        date,
        category,
        description
      }, { transaction: t });

      // Auto record to Payments history
      await Payment.create({
        id: `pay${Date.now()}`,
        type: 'outgoing',
        projectId,
        amount: Number(amount),
        date,
        method: 'transfer',
        status: 'done',
        referenceNumber: `EXP-${Date.now().toString().slice(-4)}`,
        expenseId: newExpense.id,
        description: `هزینه (${category}): ${description}`
      }, { transaction: t });

      await logActivity(req.user.id, req.user.username, 'ثبت هزینه جدید', `هزینه به مبلغ ${amount} در دسته ${category} ثبت شد`);
      
      await t.commit();
      res.status(201).json(newExpense);
    } catch (err) {
      await t.rollback();
      console.error('[EXPENSE ERROR] Create expense failed:', err);
      res.status(500).json({ error: 'خطا در ثبت هزینه جدید و همگام‌سازی تراکنش‌ها' });
    }
  });

  app.put('/api/expenses/:id', authenticateToken, async (req, res) => {
    const t = await sequelize.transaction();
    try {
      const { id } = req.params;
      const { projectId, amount, date, category, description } = req.body;
      
      const exp = await Expense.findByPk(id, { transaction: t });
      if (!exp) {
        await t.rollback();
        return res.status(404).json({ error: 'هزینه یافت نشد' });
      }

      exp.projectId = projectId;
      exp.amount = Number(amount);
      exp.date = date;
      exp.category = category;
      exp.description = description;
      await exp.save({ transaction: t });

      // Sync matching payment
      const payment = await Payment.findOne({
        where: {
          [Op.or]: [
            { expenseId: id },
            { type: 'outgoing', projectId: exp.projectId, amount: Number(exp.amount) }
          ]
        },
        transaction: t
      });
      if (payment) {
        payment.projectId = projectId;
        payment.amount = Number(amount);
        payment.date = date;
        payment.description = `هزینه (${category}): ${description}`;
        await payment.save({ transaction: t });
      }

      await logActivity(req.user.id, req.user.username, 'ویرایش هزینه', `هزینه به شناسه ${id} ویرایش شد`);
      
      await t.commit();
      res.json(exp);
    } catch (err) {
      await t.rollback();
      console.error('[EXPENSE ERROR] Update expense failed:', err);
      res.status(500).json({ error: 'خطا در بروزرسانی هزینه و همگام‌سازی تراکنش‌ها' });
    }
  });

  app.delete('/api/expenses/:id', authenticateToken, async (req, res) => {
    const t = await sequelize.transaction();
    try {
      const { id } = req.params;
      
      const exp = await Expense.findByPk(id, { transaction: t });
      if (!exp) {
        await t.rollback();
        return res.status(404).json({ error: 'هزینه یافت نشد' });
      }
      
      const amount = exp.amount;
      const projId = exp.projectId;
      
      await exp.destroy({ transaction: t });

      // Delete corresponding payment
      await Payment.destroy({
        where: {
          [Op.or]: [
            { expenseId: id },
            { type: 'outgoing', projectId: projId, amount: Number(amount) }
          ]
        },
        transaction: t
      });

      await logActivity(req.user.id, req.user.username, 'حذف هزینه', `هزینه به مبلغ ${amount} حذف شد`);
      
      await t.commit();
      res.json({ success: true });
    } catch (err) {
      await t.rollback();
      console.error('[EXPENSE ERROR] Delete expense failed:', err);
      res.status(500).json({ error: 'خطا در حذف هزینه و همگام‌سازی تراکنش‌ها' });
    }
  });

  // Payments APIs
  app.get('/api/payments', authenticateToken, async (req, res) => {
    const payments = await Payment.findAll();
    res.json(payments);
  });

  app.post('/api/payments', authenticateToken, async (req, res) => {
    const { type, projectId, amount, date, method, status, referenceNumber, description } = req.body;
    
    const newPayment = await Payment.create({
      id: `pay${Date.now()}`,
      type,
      projectId,
      amount: Number(amount),
      date,
      method,
      status,
      referenceNumber,
      description
    });
    
    await logActivity(req.user.id, req.user.username, 'ثبت تراکنش پرداخت', `تراکنش ${type === 'incoming' ? 'دریافتی' : 'پرداختی'} به مبلغ ${amount} ثبت شد`);
    res.status(201).json(newPayment);
  });

  app.put('/api/payments/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    
    const payment = await Payment.findByPk(id);
    if (!payment) return res.status(404).json({ error: 'تراکنش یافت نشد' });
    
    payment.status = status;
    await payment.save();
    
    await logActivity(req.user.id, req.user.username, 'به‌روزرسانی تراکنش', `وضعیت تراکنش ${payment.id} به ${status} تغییر کرد`);
    res.json(payment);
  });

  // Profit Shares APIs
  app.get('/api/profit-shares', authenticateToken, async (req, res) => {
    const shares = await ProfitShare.findAll();
    res.json(shares);
  });

  app.post('/api/profit-shares', authenticateToken, async (req, res) => {
    const { projectId, partner1Name, partner1Percent, partner1Note, partner2Name, partner2Percent, partner2Note, partner3Name, partner3Percent, partner3Note, companyPercent, companyNote } = req.body;
    
    const p1 = Number(partner1Percent || 0);
    const p2 = Number(partner2Percent || 0);
    const p3 = Number(partner3Percent || 0);
    const comp = Number(companyPercent || 0);

    if (p1 + p2 + p3 + comp !== 100) {
      return res.status(400).json({ error: 'مجموع درصدهای شرکا و شرکت باید دقیقاً برابر با ۱۰۰ باشد.' });
    }

    let share = await ProfitShare.findOne({ where: { projectId } });
    if (share) {
      share.partner1Name = partner1Name;
      share.partner1Percent = p1;
      share.partner1Note = partner1Note;
      share.partner2Name = partner2Name;
      share.partner2Percent = p2;
      share.partner2Note = partner2Note;
      share.partner3Name = partner3Name;
      share.partner3Percent = p3;
      share.partner3Note = partner3Note;
      share.companyPercent = comp;
      share.companyNote = companyNote;
      await share.save();
    } else {
      share = await ProfitShare.create({
        id: `sh${Date.now()}`,
        projectId,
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
    }

    await logActivity(req.user.id, req.user.username, 'تنظیم درصد تقسیم سود', `تنظیمات درصد تقسیم سود برای پروژه ${projectId} ثبت شد`);
    res.json(share);
  });

  // System Settings APIs
  app.get('/api/settings', async (req, res) => {
    let setting = await Setting.findByPk(1);
    if (!setting) {
      setting = await Setting.create({
        id: 1,
        companyName: 'هلدینگ مهندسی و مالی اندیشه اندیشان',
        logoUrl: '',
        currency: 'تومان',
        defaultTaxPercent: 9,
        fiscalYear: '1405',
        notifyOnNewPayment: true,
        notifyOnStatusChange: true,
        defaultCompanyShare: 25
      });
    }
    res.json(setting);
  });

  app.post('/api/settings', authenticateToken, async (req, res) => {
    if (req.user.role !== 'admin' && req.user.role !== 'fin_manager') {
      return res.status(403).json({ error: 'عدم دسترسی کافی برای تنظیمات سیستم' });
    }
    const { companyName, logoUrl, currency, defaultTaxPercent, fiscalYear, notifyOnNewPayment, notifyOnStatusChange } = req.body;
    
    let setting = await Setting.findByPk(1);
    if (!setting) {
      setting = await Setting.create({
        id: 1,
        companyName,
        logoUrl: logoUrl || '',
        currency: currency || 'تومان',
        defaultTaxPercent: Number(defaultTaxPercent || 9),
        fiscalYear: fiscalYear || '1405',
        notifyOnNewPayment: Boolean(notifyOnNewPayment),
        notifyOnStatusChange: Boolean(notifyOnStatusChange),
        defaultCompanyShare: 25
      });
    } else {
      setting.companyName = companyName;
      setting.logoUrl = logoUrl || '';
      setting.currency = currency || 'تومان';
      setting.defaultTaxPercent = Number(defaultTaxPercent || 9);
      setting.fiscalYear = fiscalYear || '1405';
      setting.notifyOnNewPayment = Boolean(notifyOnNewPayment);
      setting.notifyOnStatusChange = Boolean(notifyOnStatusChange);
      await setting.save();
    }
    
    await logActivity(req.user.id, req.user.username, 'بروزرسانی تنظیمات', 'تنظیمات کلی سامانه اصلاح شد');
    res.json(setting);
  });

  // Bank Cards APIs
  app.get('/api/bank-cards', authenticateToken, async (req, res) => {
    const cards = await BankCard.findAll();
    res.json(cards);
  });

  app.post('/api/bank-cards', authenticateToken, async (req, res) => {
    const { cardHolder, bankName, cardNumber, shabaNumber, isActive } = req.body;
    if (!cardHolder || !bankName || !cardNumber) {
      return res.status(400).json({ error: 'اطلاعات ضروری کارت بانکی (نام صاحب کارت، نام بانک و شماره کارت) ارسال نشده است.' });
    }
    
    const newCard = await BankCard.create({
      id: `bc-${Date.now()}`,
      cardHolder,
      bankName,
      cardNumber,
      shabaNumber: shabaNumber || '',
      isActive: isActive !== undefined ? Boolean(isActive) : true
    });
    
    await logActivity(req.user.id, req.user.username, 'ثبت کارت بانکی جدید', `کارت بانکی ${bankName} متعلق به ${cardHolder} ثبت شد`);
    res.json(newCard);
  });

  app.delete('/api/bank-cards/:id', authenticateToken, async (req, res) => {
    const { id } = req.params;
    
    const card = await BankCard.findByPk(id);
    if (!card) {
      return res.status(404).json({ error: 'کارت بانکی مورد نظر یافت نشد.' });
    }
    
    const bankName = card.bankName;
    const cardHolder = card.cardHolder;
    await card.destroy();
    
    await logActivity(req.user.id, req.user.username, 'حذف کارت بانکی', `کارت بانکی ${bankName} متعلق به ${cardHolder} حذف شد`);
    res.json({ success: true });
  });

  // Project Documents APIs
  app.get('/api/projects/:projectId/documents', authenticateToken, async (req, res) => {
    const { projectId } = req.params;
    const docs = await Document.findAll({ where: { projectId } });
    res.json(docs);
  });

  app.post('/api/projects/:projectId/documents', authenticateToken, async (req, res) => {
    const { projectId } = req.params;
    const { title, fileType, fileBase64, fileName } = req.body;
    const docId = `doc${Date.now()}`;
    
    let fileUrl = '#';
    let fileSizeStr = 'Unknown';
    if (fileBase64) {
      try {
        const base64Data = fileBase64.replace(/^data:([A-Za-z-+/]+);base64,/, '');
        const extension = fileName ? fileName.split('.').pop() : fileType;
        const filePath = path.join(uploadsDir, `${docId}.${extension}`);
        const buffer = Buffer.from(base64Data, 'base64');
        fs.writeFileSync(filePath, buffer);
        fileUrl = `/uploads/${docId}.${extension}`;
        fileSizeStr = `${(buffer.length / 1024 / 1024).toFixed(2)} MB`;
      } catch (err) {
        console.error('File write error:', err);
      }
    } else {
      fileSizeStr = `${(Math.random() * 5 + 1).toFixed(1)} MB`;
    }

    const newDoc = await Document.create({
      id: docId,
      projectId,
      title,
      fileType: fileType || 'pdf',
      fileSize: fileSizeStr,
      fileUrl,
      uploadedBy: req.user.name,
      uploadedAt: new Date().toISOString().split('T')[0]
    });
    
    await logActivity(req.user.id, req.user.username, 'بارگذاری سند پروژه', `سند جدید "${title}" برای پروژه ${projectId} بارگذاری شد`);
    res.status(201).json(newDoc);
  });

  // Dashboard calculations
  app.get('/api/dashboard', authenticateToken, async (req, res) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const currentMonth = todayStr.slice(0, 7); // YYYY-MM

    const allProjects = await Project.findAll({ raw: true });
    const allRevenues = await Revenue.findAll({ raw: true });
    const allExpenses = await Expense.findAll({ raw: true });
    const allContracts = await Contract.findAll({ raw: true });
    const allPayments = await Payment.findAll({ raw: true });
    const allLogs = await ActivityLog.findAll({ raw: true, order: [['timestamp', 'DESC']], limit: 10 });

    const totalProjects = allProjects.length;
    const activeProjects = allProjects.filter((p) => p.status === 'active').length;
    const completedProjects = allProjects.filter((p) => p.status === 'completed').length;

    // Today revenues
    const todayRevenue = allRevenues
      .filter((r) => r.date === todayStr)
      .reduce((acc, r) => acc + r.amount, 0);

    // Monthly revenues and expenses
    const monthlyRevenue = allRevenues
      .filter((r) => r.date.startsWith(currentMonth))
      .reduce((acc, r) => acc + r.amount, 0);

    const monthlyExpense = allExpenses
      .filter((e) => e.date.startsWith(currentMonth))
      .reduce((acc, e) => acc + e.amount, 0);

    // Net profit
    const totalRevenueAllTime = allRevenues.reduce((acc, r) => acc + r.amount, 0);
    const totalExpenseAllTime = allExpenses.reduce((acc, e) => acc + e.amount, 0);
    const netProfit = totalRevenueAllTime - totalExpenseAllTime;

    // Receivables
    const totalContractValue = allContracts.reduce((acc, c) => acc + c.amount, 0);
    const receivables = Math.max(0, totalContractValue - totalRevenueAllTime);

    // Payables
    const payables = allPayments
      .filter((p) => p.type === 'outgoing' && p.status === 'pending')
      .reduce((acc, p) => acc + p.amount, 0);

    // Project by project profit analysis
    let lossProjectsCount = 0;
    let profitProjectsCount = 0;

    allProjects.forEach((p) => {
      const rev = allRevenues.filter((r) => r.projectId === p.id).reduce((acc, r) => acc + r.amount, 0);
      const exp = allExpenses.filter((e) => e.projectId === p.id).reduce((acc, e) => acc + e.amount, 0);
      if (rev > 0 || exp > 0) {
        if (rev - exp < 0) {
          lossProjectsCount++;
        } else {
          profitProjectsCount++;
        }
      }
    });

    const stats = {
      totalProjects,
      activeProjects,
      completedProjects,
      todayRevenue,
      monthlyRevenue,
      monthlyExpense,
      netProfit,
      receivables,
      payables,
      lossProjectsCount,
      profitProjectsCount
    };

    // Chart data (Monthly trend in 2026)
    const months = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
    const monthlyTrend = months.map(m => {
      const monthStr = `2026-${m}`;
      const rev = allRevenues.filter((r) => r.date.startsWith(monthStr)).reduce((acc, r) => acc + r.amount, 0);
      const exp = allExpenses.filter((e) => e.date.startsWith(monthStr)).reduce((acc, e) => acc + e.amount, 0);
      return {
        month: m,
        revenue: rev,
        expense: exp,
        profit: rev - exp
      };
    });

    res.json({
      stats,
      monthlyTrend,
      recentRevenues: allRevenues.slice(-5).reverse(),
      recentExpenses: allExpenses.slice(-5).reverse(),
      activityLogs: allLogs
    });
  });

  // Reports
  app.get('/api/reports', authenticateToken, async (req, res) => {
    const { projectId, startDate, endDate } = req.query;

    const whereRevenue = {};
    const whereExpense = {};

    if (projectId) {
      whereRevenue.projectId = projectId;
      whereExpense.projectId = projectId;
    }
    if (startDate) {
      whereRevenue.date = { [Op.gte]: startDate };
      whereExpense.date = { [Op.gte]: startDate };
    }
    if (endDate) {
      whereRevenue.date = whereRevenue.date ? { ...whereRevenue.date, [Op.lte]: endDate } : { [Op.lte]: endDate };
      whereExpense.date = whereExpense.date ? { ...whereExpense.date, [Op.lte]: endDate } : { [Op.lte]: endDate };
    }

    const revenues = await Revenue.findAll({ where: whereRevenue });
    const expenses = await Expense.findAll({ where: whereExpense });

    res.json({
      revenues,
      expenses,
      totalRevenue: revenues.reduce((acc, r) => acc + r.amount, 0),
      totalExpense: expenses.reduce((acc, e) => acc + e.amount, 0)
    });
  });

  // Client-side Error Logging
  app.post('/api/logs/client-error', async (req, res) => {
    const { errorMessage, componentName, username, userId } = req.body;
    const uId = userId || 'anonymous';
    const uName = username || 'کاربر ناشناس';
    await logActivity(uId, uName, 'خطای سیستم کلاینت', `خطا در ${componentName || 'نامشخص'}: ${errorMessage || 'خطای ناشناخته'}`);
    res.json({ success: true });
  });

  // File upload simulation
  app.post('/api/upload', authenticateToken, async (req, res) => {
    const fileId = `file-${Date.now()}`;
    res.json({
      fileUrl: `#upload-${fileId}`,
      fileName: 'fact-or-receipt.pdf',
      status: 'uploaded'
    });
  });

  // Vite dev server setup OR serve production files
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', async (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[OK] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
