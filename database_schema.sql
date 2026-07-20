-- -------------------------------------------------------------
-- سکیما و کدهای SQL برای ساخت جداول پایگاه داده پروژه مالی اندیشه
-- مناسب برای پایگاه داده‌های رابطه‌ای مانند PostgreSQL یا MySQL
-- -------------------------------------------------------------

-- ۱. جدول کاربران (users)
CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(50) PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150),
    role VARCHAR(50) NOT NULL DEFAULT 'observer' -- 'admin', 'fin_manager', 'proj_manager', 'accountant', 'observer'
);

-- ۲. جدول مشتریان (customers)
CREATE TABLE IF NOT EXISTS customers (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    company VARCHAR(200),
    phone VARCHAR(50),
    email VARCHAR(150),
    address TEXT,
    balance BIGINT DEFAULT 0
);

-- ۳. جدول پروژه‌ها (projects)
CREATE TABLE IF NOT EXISTS projects (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(100) UNIQUE NOT NULL,
    customer_id VARCHAR(50) REFERENCES customers(id) ON DELETE SET NULL,
    contract_number VARCHAR(100),
    project_manager_id VARCHAR(50) REFERENCES users(id) ON DELETE SET NULL,
    start_date DATE,
    end_date DATE,
    status VARCHAR(50) DEFAULT 'active', -- 'active', 'completed', 'suspended'
    budget BIGINT DEFAULT 0,
    description TEXT,
    progress INT DEFAULT 0,
    default_tax_percent INT DEFAULT 9
);

-- ۴. جدول قراردادها (contracts)
CREATE TABLE IF NOT EXISTS contracts (
    id VARCHAR(50) PRIMARY KEY,
    project_id VARCHAR(50) REFERENCES projects(id) ON DELETE CASCADE,
    contract_number VARCHAR(100) NOT NULL,
    date DATE,
    amount BIGINT DEFAULT 0,
    status VARCHAR(50) DEFAULT 'signed', -- 'signed', 'draft', 'terminated'
    annexes TEXT[] -- لیست الحاقیه‌ها (برای سازگاری با سیستم‌های غیرآرایه‌ای، به صورت متنی یا جداگانه پیاده‌سازی شود)
);

-- ۵. جدول درآمدها (revenues)
CREATE TABLE IF NOT EXISTS revenues (
    id VARCHAR(50) PRIMARY KEY,
    project_id VARCHAR(50) REFERENCES projects(id) ON DELETE CASCADE,
    customer_id VARCHAR(50) REFERENCES customers(id) ON DELETE SET NULL,
    amount BIGINT DEFAULT 0,
    date DATE NOT NULL,
    payment_type VARCHAR(100), -- 'transfer', 'check', 'cash', etc.
    reference_number VARCHAR(100),
    description TEXT,
    cheque_issue_date VARCHAR(50),
    cheque_due_date VARCHAR(50),
    cheque_number VARCHAR(100)
);

-- ۶. جدول هزینه‌ها (expenses)
CREATE TABLE IF NOT EXISTS expenses (
    id VARCHAR(50) PRIMARY KEY,
    project_id VARCHAR(50) REFERENCES projects(id) ON DELETE CASCADE,
    amount BIGINT DEFAULT 0,
    date DATE NOT NULL,
    category VARCHAR(100), -- 'salary', 'equipment', 'server', 'tax', etc.
    description TEXT
);

-- ۷. جدول تراکنش‌های پرداخت (payments)
CREATE TABLE IF NOT EXISTS payments (
    id VARCHAR(50) PRIMARY KEY,
    type VARCHAR(50) NOT NULL, -- 'incoming', 'outgoing'
    project_id VARCHAR(50) REFERENCES projects(id) ON DELETE SET NULL,
    amount BIGINT DEFAULT 0,
    date DATE NOT NULL,
    method VARCHAR(100),
    status VARCHAR(50) DEFAULT 'done', -- 'done', 'pending', 'failed'
    reference_number VARCHAR(100),
    description TEXT
);

-- ۸. جدول تنظیمات توزیع سود شرکا (profit_shares)
CREATE TABLE IF NOT EXISTS profit_shares (
    id VARCHAR(50) PRIMARY KEY,
    project_id VARCHAR(50) UNIQUE REFERENCES projects(id) ON DELETE CASCADE,
    partner1_name VARCHAR(150),
    partner1_percent INT DEFAULT 0,
    partner1_note TEXT,
    partner2_name VARCHAR(150),
    partner2_percent INT DEFAULT 0,
    partner2_note TEXT,
    partner3_name VARCHAR(150),
    partner3_percent INT DEFAULT 0,
    partner3_note TEXT,
    company_percent INT DEFAULT 0,
    company_note TEXT
);

-- ۹. جدول اسناد پروژه (documents)
CREATE TABLE IF NOT EXISTS documents (
    id VARCHAR(50) PRIMARY KEY,
    project_id VARCHAR(50) REFERENCES projects(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    file_type VARCHAR(50),
    file_size VARCHAR(50),
    file_url TEXT,
    uploaded_by VARCHAR(150),
    uploaded_at DATE
);

-- ۱۰. جدول تنظیمات سیستم (system_settings)
CREATE TABLE IF NOT EXISTS system_settings (
    id INT PRIMARY KEY AUTO_INCREMENT,
    company_name VARCHAR(255),
    logo_url VARCHAR(255),
    currency VARCHAR(50),
    default_tax_percent FLOAT,
    fiscal_year VARCHAR(50),
    notify_on_new_payment BOOLEAN,
    notify_on_status_change BOOLEAN,
    default_company_share FLOAT
);

-- ۱۱. جدول کارت‌های بانکی (bank_cards)
CREATE TABLE IF NOT EXISTS bank_cards (
    id VARCHAR(50) PRIMARY KEY,
    card_holder VARCHAR(150),
    bank_name VARCHAR(100),
    card_number VARCHAR(100),
    shaba_number VARCHAR(100),
    is_active BOOLEAN DEFAULT true
);

-- ۱۲. جدول لاگ فعالیت‌های سیستم (activity_logs)
CREATE TABLE IF NOT EXISTS activity_logs (
    id VARCHAR(50) PRIMARY KEY,
    user_id VARCHAR(50),
    username VARCHAR(100),
    action VARCHAR(200) NOT NULL,
    details TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- -------------------------------------------------------------
-- درج اطلاعات اولیه تست (Seed Data)
-- -------------------------------------------------------------

-- اضافه کردن کاربران اولیه
INSERT INTO users (id, username, password, name, email, role) VALUES
('u1', 'admin', '123', 'علیرضا حسینی', 'admin@bog.co.ir', 'admin')
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, username, password, name, email, role) VALUES
('u2', 'fin_manager', '123', 'سارا احمدی', 's.ahmadi@bog.co.ir', 'fin_manager')
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, username, password, name, email, role) VALUES
('u3', 'proj_manager', '123', 'بابک کریمی', 'b.karimi@bog.co.ir', 'proj_manager')
ON CONFLICT (id) DO NOTHING;
