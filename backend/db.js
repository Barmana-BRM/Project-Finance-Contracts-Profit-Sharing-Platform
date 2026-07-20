import dotenv from 'dotenv';
import { Sequelize, DataTypes, Op } from 'sequelize';
import bcrypt from 'bcryptjs';
import { execSync } from 'child_process';

// Load environment variables from .env
dotenv.config();

const dialect = process.env.DB_DIALECT || 'mysql';
const host = process.env.DB_HOST || 'localhost';
const port = parseInt(process.env.DB_PORT || '3306', 10);
const database = process.env.DB_NAME || 'finance_db';
const username = process.env.DB_USER || 'root';
const password = process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : (process.env.DB_PASS || '');

let useSqliteFallback = false;

if (dialect === 'mysql') {
  try {
    const checkScript = `const net = require("net"); const s = net.connect(${port}, "${host}", () => { s.end(); process.exit(0); }); s.on("error", () => process.exit(1)); setTimeout(() => process.exit(1), 1200);`;
    execSync(`node -e ${JSON.stringify(checkScript)}`, { timeout: 2000, stdio: 'ignore' });
    console.log('[DB] MySQL port is open and reachable.');
  } catch (err) {
    console.warn('[DB] MySQL port check failed or timed out. Falling back to local SQLite database.');
    useSqliteFallback = true;
  }
}

let sequelize;

if (useSqliteFallback) {
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: './backend/finance_fallback.sqlite',
    logging: false,
    define: {
      timestamps: false
    }
  });
} else {
  console.log(`[DB] Attempting to connect to ${dialect}://${username}@${host}:${port}/${database}...`);
  sequelize = new Sequelize(database, username, password, {
    host,
    port,
    dialect: dialect,
    logging: false,
    define: {
      timestamps: false
    }
  });
}

// Define Models
export const User = sequelize.define('User', {
  id: { type: DataTypes.STRING, primaryKey: true },
  username: { type: DataTypes.STRING, allowNull: false, unique: true },
  password: { type: DataTypes.STRING, allowNull: false },
  name: { type: DataTypes.STRING },
  email: { type: DataTypes.STRING },
  role: { type: DataTypes.STRING }
}, {
  tableName: 'users',
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        user.password = await bcrypt.hash(user.password, 10);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password') && user.password) {
        user.password = await bcrypt.hash(user.password, 10);
      }
    },
    beforeBulkCreate: async (users) => {
      for (const user of users) {
        if (user.password) {
          user.password = await bcrypt.hash(user.password, 10);
        }
      }
    }
  }
});

export const Customer = sequelize.define('Customer', {
  id: { type: DataTypes.STRING, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  company: { type: DataTypes.STRING },
  phone: { type: DataTypes.STRING },
  email: { type: DataTypes.STRING },
  address: { type: DataTypes.TEXT },
  balance: { type: DataTypes.FLOAT, defaultValue: 0 }
}, {
  tableName: 'customers'
});

export const Project = sequelize.define('Project', {
  id: { type: DataTypes.STRING, primaryKey: true },
  name: { type: DataTypes.STRING, allowNull: false },
  code: { type: DataTypes.STRING, unique: true },
  customerId: { type: DataTypes.STRING, field: 'customer_id' },
  contractNumber: { type: DataTypes.STRING, field: 'contract_number' },
  projectManagerId: { type: DataTypes.STRING, field: 'project_manager_id' },
  startDate: { type: DataTypes.STRING, field: 'start_date' },
  endDate: { type: DataTypes.STRING, field: 'end_date' },
  status: { type: DataTypes.STRING, defaultValue: 'active' },
  budget: { type: DataTypes.FLOAT },
  description: { type: DataTypes.TEXT },
  progress: { type: DataTypes.FLOAT, defaultValue: 0 },
  defaultTaxPercent: { type: DataTypes.FLOAT, defaultValue: 9, field: 'default_tax_percent' }
}, {
  tableName: 'projects'
});

export const Contract = sequelize.define('Contract', {
  id: { type: DataTypes.STRING, primaryKey: true },
  projectId: { type: DataTypes.STRING, field: 'project_id' },
  contractNumber: { type: DataTypes.STRING, field: 'contract_number' },
  date: { type: DataTypes.STRING },
  amount: { type: DataTypes.FLOAT },
  status: { type: DataTypes.STRING },
  annexes: { type: DataTypes.JSON }
}, {
  tableName: 'contracts'
});

export const Revenue = sequelize.define('Revenue', {
  id: { type: DataTypes.STRING, primaryKey: true },
  projectId: { type: DataTypes.STRING, field: 'project_id' },
  customerId: { type: DataTypes.STRING, field: 'customer_id' },
  amount: { type: DataTypes.FLOAT },
  date: { type: DataTypes.STRING },
  paymentType: { type: DataTypes.STRING, field: 'payment_type' },
  referenceNumber: { type: DataTypes.STRING, field: 'reference_number' },
  description: { type: DataTypes.TEXT },
  chequeIssueDate: { type: DataTypes.STRING, allowNull: true, field: 'cheque_issue_date' },
  chequeDueDate: { type: DataTypes.STRING, allowNull: true, field: 'cheque_due_date' },
  chequeNumber: { type: DataTypes.STRING, allowNull: true, field: 'cheque_number' }
}, {
  tableName: 'revenues'
});

export const Expense = sequelize.define('Expense', {
  id: { type: DataTypes.STRING, primaryKey: true },
  projectId: { type: DataTypes.STRING, field: 'project_id' },
  amount: { type: DataTypes.FLOAT },
  date: { type: DataTypes.STRING },
  category: { type: DataTypes.STRING },
  description: { type: DataTypes.TEXT }
}, {
  tableName: 'expenses'
});

export const Payment = sequelize.define('Payment', {
  id: { type: DataTypes.STRING, primaryKey: true },
  type: { type: DataTypes.STRING },
  projectId: { type: DataTypes.STRING, field: 'project_id' },
  amount: { type: DataTypes.FLOAT },
  date: { type: DataTypes.STRING },
  method: { type: DataTypes.STRING },
  status: { type: DataTypes.STRING },
  referenceNumber: { type: DataTypes.STRING, field: 'reference_number' },
  description: { type: DataTypes.TEXT },
  revenueId: { type: DataTypes.STRING, allowNull: true, field: 'revenue_id' },
  expenseId: { type: DataTypes.STRING, allowNull: true, field: 'expense_id' }
}, {
  tableName: 'payments'
});

export const ProfitShare = sequelize.define('ProfitShare', {
  id: { type: DataTypes.STRING, primaryKey: true },
  projectId: { type: DataTypes.STRING, field: 'project_id' },
  partner1Name: { type: DataTypes.STRING, field: 'partner1_name' },
  partner1Percent: { type: DataTypes.FLOAT, field: 'partner1_percent' },
  partner1Note: { type: DataTypes.STRING, field: 'partner1_note' },
  partner2Name: { type: DataTypes.STRING, field: 'partner2_name' },
  partner2Percent: { type: DataTypes.FLOAT, field: 'partner2_percent' },
  partner2Note: { type: DataTypes.STRING, field: 'partner2_note' },
  partner3Name: { type: DataTypes.STRING, field: 'partner3_name' },
  partner3Percent: { type: DataTypes.FLOAT, field: 'partner3_percent' },
  partner3Note: { type: DataTypes.STRING, field: 'partner3_note' },
  companyPercent: { type: DataTypes.FLOAT, field: 'company_percent' },
  companyNote: { type: DataTypes.STRING, field: 'company_note' }
}, {
  tableName: 'profit_shares'
});

export const Document = sequelize.define('Document', {
  id: { type: DataTypes.STRING, primaryKey: true },
  projectId: { type: DataTypes.STRING, field: 'project_id' },
  title: { type: DataTypes.STRING },
  fileType: { type: DataTypes.STRING, field: 'file_type' },
  fileSize: { type: DataTypes.STRING, field: 'file_size' },
  fileUrl: { type: DataTypes.STRING, field: 'file_url' },
  uploadedBy: { type: DataTypes.STRING, field: 'uploaded_by' },
  uploadedAt: { type: DataTypes.STRING, field: 'uploaded_at' }
}, {
  tableName: 'documents'
});

export const Setting = sequelize.define('Setting', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  companyName: { type: DataTypes.STRING, field: 'company_name' },
  logoUrl: { type: DataTypes.STRING, field: 'logo_url' },
  currency: { type: DataTypes.STRING },
  defaultTaxPercent: { type: DataTypes.FLOAT, field: 'default_tax_percent' },
  fiscalYear: { type: DataTypes.STRING, field: 'fiscal_year' },
  notifyOnNewPayment: { type: DataTypes.BOOLEAN, field: 'notify_on_new_payment' },
  notifyOnStatusChange: { type: DataTypes.BOOLEAN, field: 'notify_on_status_change' },
  defaultCompanyShare: { type: DataTypes.FLOAT, field: 'default_company_share' }
}, {
  tableName: 'system_settings'
});

export const BankCard = sequelize.define('BankCard', {
  id: { type: DataTypes.STRING, primaryKey: true },
  cardHolder: { type: DataTypes.STRING, field: 'card_holder' },
  bankName: { type: DataTypes.STRING, field: 'bank_name' },
  cardNumber: { type: DataTypes.STRING, field: 'card_number' },
  shabaNumber: { type: DataTypes.STRING, field: 'shaba_number' },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' }
}, {
  tableName: 'bank_cards'
});

export const ActivityLog = sequelize.define('ActivityLog', {
  id: { type: DataTypes.STRING, primaryKey: true },
  userId: { type: DataTypes.STRING, field: 'user_id' },
  username: { type: DataTypes.STRING },
  action: { type: DataTypes.STRING },
  details: { type: DataTypes.TEXT },
  timestamp: { type: DataTypes.STRING }
}, {
  tableName: 'activity_logs'
});

// Setup Associations (optional but can be kept clean)
Project.hasMany(Revenue, { foreignKey: 'projectId', onDelete: 'CASCADE' });
Project.hasMany(Expense, { foreignKey: 'projectId', onDelete: 'CASCADE' });
Project.hasMany(Payment, { foreignKey: 'projectId', onDelete: 'CASCADE' });
Project.hasOne(Contract, { foreignKey: 'projectId', onDelete: 'CASCADE' });
Project.hasOne(ProfitShare, { foreignKey: 'projectId', onDelete: 'CASCADE' });
Project.hasMany(Document, { foreignKey: 'projectId', onDelete: 'CASCADE' });

// Function to log activity
export async function logActivity(userId, username, action, details) {
  try {
    const logId = `log${Date.now()}`;
    await ActivityLog.create({
      id: logId,
      userId,
      username,
      action,
      details,
      timestamp: new Date().toISOString()
    });
    
    // Optional: Keep only last 100 logs
    const count = await ActivityLog.count();
    if (count > 100) {
      const logs = await ActivityLog.findAll({
        order: [['timestamp', 'ASC']],
        limit: count - 100
      });
      const idsToDelete = logs.map(l => l.id);
      if (idsToDelete.length > 0) {
        await ActivityLog.destroy({ where: { id: { [Op.in]: idsToDelete } } });
      }
    }
  } catch (err) {
    console.error('[DB] Failed to log activity:', err);
  }
}

// Global database connection status
export const dbStatus = {
  connected: false,
  error: null
};

// Function to initialize the database
export async function initDatabase() {
  try {
    await sequelize.authenticate();
    if (useSqliteFallback) {
      console.log('[OK] SQLite connected successfully via Sequelize!');
    } else {
      console.log('[OK] MySQL connected successfully via Sequelize!');
    }
    
    const isProduction = process.env.NODE_ENV === 'production';
    let schemasSynced = false;
    if (useSqliteFallback || !isProduction || process.env.DB_SYNC === 'true') {
      await sequelize.sync({ alter: true });
      console.log('[OK] Database schemas synchronized successfully.');
      schemasSynced = true;
    } else {
      console.log('[INFO] Skipping database schemas synchronization in Production environment.');
    }

    dbStatus.connected = true;
    dbStatus.error = null;

    // Seed default users, settings, and cards safely
    if (useSqliteFallback || !isProduction || schemasSynced || process.env.DB_SEED === 'true') {
      try {
        const userCount = await User.count();
        if (userCount === 0) {
          await User.bulkCreate([
            { id: 'u1', username: 'admin', password: '123', name: 'علیرضا حسینی', email: 'admin@bog.co.ir', role: 'admin' },
            { id: 'u2', username: 'fin_manager', password: '123', name: 'سارا احمدی', email: 's.ahmadi@bog.co.ir', role: 'fin_manager' },
            { id: 'u3', username: 'proj_manager', password: '123', name: 'بابک کریمی', email: 'b.karimi@bog.co.ir', role: 'proj_manager' },
            { id: 'u4', username: 'accountant', password: '123', name: 'مریم رضایی', email: 'm.rezaei@bog.co.ir', role: 'accountant' },
            { id: 'u5', username: 'observer', password: '123', name: 'نیما عباسی', email: 'n.abbasi@bog.co.ir', role: 'observer' }
          ]);
          console.log('[DB] Seeded default users into MySQL.');
        }

        // Seed default settings if none exist
        const settingsCount = await Setting.count();
        if (settingsCount === 0) {
          await Setting.create({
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
          console.log('[DB] Seeded default settings into MySQL.');
        }

        // Seed default bank cards if none exist
        const cardsCount = await BankCard.count();
        if (cardsCount === 0) {
          await BankCard.bulkCreate([
            { id: 'bc1', cardHolder: 'علیرضا حسینی', bankName: 'بانک ملی', cardNumber: '۶۰۳۷۹۹۱۱۹۹۲۲۳۳۴۴', shabaNumber: 'IR120170000000123456789012', isActive: true },
            { id: 'bc2', cardHolder: 'سارا احمدی', bankName: 'بانک ملت', cardNumber: '۶۱۰۴۳۳۷۷۸۸۹۹۰۰۱۱', shabaNumber: 'IR560120000000987654321012', isActive: true }
          ]);
          console.log('[DB] Seeded default bank cards into MySQL.');
        }
      } catch (seedError) {
        console.warn('[WARNING] Seeding skipped or failed (tables might not exist yet):', seedError.message);
      }
    }

  } catch (error) {
    dbStatus.connected = false;
    dbStatus.error = error.message || error.toString();
    console.error('[CRITICAL ERROR] Failed to connect or synchronize with database:', error.message);
    console.log('[INFO] Server will remain online to display database configuration instructions to the user.');
  }
}

export { sequelize, Op };
