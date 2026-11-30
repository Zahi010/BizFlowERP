-- ============================================================================
-- BizFlow Corporate Services ERP - Supabase PostgreSQL Schema & Seed Data
-- Generated for production deployment on Supabase
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. CREATE TABLES
-- ----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS roles (
	id SERIAL NOT NULL, 
	name VARCHAR(50) NOT NULL, 
	description VARCHAR(255), 
	permissions JSON, 
	PRIMARY KEY (id), 
	UNIQUE (name)
);

CREATE INDEX IF NOT EXISTS ix_roles_id ON roles (id);

CREATE TABLE IF NOT EXISTS users (
	id SERIAL NOT NULL, 
	email VARCHAR(120) NOT NULL, 
	hashed_password VARCHAR(255) NOT NULL, 
	full_name VARCHAR(100) NOT NULL, 
	role_id INTEGER NOT NULL, 
	phone VARCHAR(20), 
	avatar_url VARCHAR(255), 
	is_active BOOLEAN, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(role_id) REFERENCES roles (id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email);

CREATE INDEX IF NOT EXISTS ix_users_id ON users (id);

CREATE TABLE IF NOT EXISTS employees (
	id SERIAL NOT NULL, 
	employee_code VARCHAR(20) NOT NULL, 
	user_id INTEGER, 
	first_name VARCHAR(50) NOT NULL, 
	last_name VARCHAR(50) NOT NULL, 
	email VARCHAR(120) NOT NULL, 
	phone VARCHAR(20), 
	department VARCHAR(50) NOT NULL, 
	designation VARCHAR(50) NOT NULL, 
	joining_date DATE, 
	status VARCHAR(20), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_employees_employee_code ON employees (employee_code);

CREATE UNIQUE INDEX IF NOT EXISTS ix_employees_email ON employees (email);

CREATE INDEX IF NOT EXISTS ix_employees_id ON employees (id);

CREATE TABLE IF NOT EXISTS customers (
	id SERIAL NOT NULL, 
	customer_code VARCHAR(20) NOT NULL, 
	company_name VARCHAR(150) NOT NULL, 
	contact_person VARCHAR(100) NOT NULL, 
	email VARCHAR(120) NOT NULL, 
	phone VARCHAR(20) NOT NULL, 
	alt_phone VARCHAR(20), 
	address TEXT, 
	city VARCHAR(60), 
	state VARCHAR(60), 
	pincode VARCHAR(10), 
	customer_type VARCHAR(30), 
	pan_number VARCHAR(20), 
	gstin VARCHAR(20), 
	status VARCHAR(20), 
	notes TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_customers_customer_code ON customers (customer_code);

CREATE INDEX IF NOT EXISTS ix_customers_id ON customers (id);

CREATE INDEX IF NOT EXISTS ix_customers_email ON customers (email);

CREATE TABLE IF NOT EXISTS leads (
	id SERIAL NOT NULL, 
	lead_code VARCHAR(20) NOT NULL, 
	contact_name VARCHAR(100) NOT NULL, 
	company_name VARCHAR(150), 
	email VARCHAR(120) NOT NULL, 
	phone VARCHAR(20) NOT NULL, 
	service_interest VARCHAR(100) NOT NULL, 
	source VARCHAR(50), 
	estimated_value FLOAT, 
	status VARCHAR(30), 
	assigned_to_id INTEGER, 
	follow_up_date TIMESTAMP WITHOUT TIME ZONE, 
	notes TEXT, 
	converted_customer_id INTEGER, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(assigned_to_id) REFERENCES employees (id), 
	FOREIGN KEY(converted_customer_id) REFERENCES customers (id)
);

CREATE INDEX IF NOT EXISTS ix_leads_email ON leads (email);

CREATE UNIQUE INDEX IF NOT EXISTS ix_leads_lead_code ON leads (lead_code);

CREATE INDEX IF NOT EXISTS ix_leads_id ON leads (id);

CREATE TABLE IF NOT EXISTS service_categories (
	id SERIAL NOT NULL, 
	name VARCHAR(100) NOT NULL, 
	code VARCHAR(50) NOT NULL, 
	description TEXT, 
	base_fee FLOAT, 
	default_turnaround_days INTEGER, 
	is_active BOOLEAN, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	UNIQUE (name), 
	UNIQUE (code)
);

CREATE INDEX IF NOT EXISTS ix_service_categories_id ON service_categories (id);

CREATE TABLE IF NOT EXISTS service_applications (
	id SERIAL NOT NULL, 
	application_number VARCHAR(30) NOT NULL, 
	customer_id INTEGER NOT NULL, 
	service_category_id INTEGER NOT NULL, 
	service_name VARCHAR(150) NOT NULL, 
	description TEXT, 
	assigned_to_id INTEGER, 
	submission_date DATE, 
	expected_completion_date DATE, 
	actual_completion_date DATE, 
	priority VARCHAR(20), 
	status VARCHAR(40), 
	government_fees FLOAT, 
	professional_fees FLOAT, 
	notes TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(customer_id) REFERENCES customers (id), 
	FOREIGN KEY(service_category_id) REFERENCES service_categories (id), 
	FOREIGN KEY(assigned_to_id) REFERENCES employees (id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_service_applications_application_number ON service_applications (application_number);

CREATE INDEX IF NOT EXISTS ix_service_applications_id ON service_applications (id);

CREATE TABLE IF NOT EXISTS follow_ups (
	id SERIAL NOT NULL, 
	lead_id INTEGER, 
	customer_id INTEGER, 
	service_application_id INTEGER, 
	scheduled_date TIMESTAMP WITHOUT TIME ZONE NOT NULL, 
	type VARCHAR(30), 
	priority VARCHAR(20), 
	notes TEXT, 
	assigned_to_id INTEGER, 
	is_completed BOOLEAN, 
	completed_at TIMESTAMP WITHOUT TIME ZONE, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(lead_id) REFERENCES leads (id), 
	FOREIGN KEY(customer_id) REFERENCES customers (id), 
	FOREIGN KEY(service_application_id) REFERENCES service_applications (id), 
	FOREIGN KEY(assigned_to_id) REFERENCES employees (id)
);

CREATE INDEX IF NOT EXISTS ix_follow_ups_id ON follow_ups (id);

CREATE TABLE IF NOT EXISTS application_status_history (
	id SERIAL NOT NULL, 
	application_id INTEGER NOT NULL, 
	from_status VARCHAR(40), 
	to_status VARCHAR(40) NOT NULL, 
	changed_by_name VARCHAR(100), 
	comments TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(application_id) REFERENCES service_applications (id)
);

CREATE INDEX IF NOT EXISTS ix_application_status_history_id ON application_status_history (id);

CREATE TABLE IF NOT EXISTS documents (
	id SERIAL NOT NULL, 
	document_code VARCHAR(30) NOT NULL, 
	title VARCHAR(150) NOT NULL, 
	category VARCHAR(50) NOT NULL, 
	file_path VARCHAR(255) NOT NULL, 
	file_name VARCHAR(255) NOT NULL, 
	file_size INTEGER, 
	mime_type VARCHAR(100), 
	customer_id INTEGER, 
	application_id INTEGER, 
	uploaded_by_id INTEGER, 
	verification_status VARCHAR(30), 
	expiry_date DATE, 
	notes TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(customer_id) REFERENCES customers (id), 
	FOREIGN KEY(application_id) REFERENCES service_applications (id), 
	FOREIGN KEY(uploaded_by_id) REFERENCES users (id)
);

CREATE INDEX IF NOT EXISTS ix_documents_id ON documents (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_documents_document_code ON documents (document_code);

CREATE TABLE IF NOT EXISTS quotations (
	id SERIAL NOT NULL, 
	quotation_number VARCHAR(30) NOT NULL, 
	customer_id INTEGER NOT NULL, 
	lead_id INTEGER, 
	quotation_date DATE, 
	valid_until DATE NOT NULL, 
	subtotal FLOAT, 
	discount_amount FLOAT, 
	gst_rate FLOAT, 
	gst_amount FLOAT, 
	grand_total FLOAT, 
	status VARCHAR(30), 
	notes TEXT, 
	terms_and_conditions TEXT, 
	pdf_path VARCHAR(255), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(customer_id) REFERENCES customers (id), 
	FOREIGN KEY(lead_id) REFERENCES leads (id)
);

CREATE INDEX IF NOT EXISTS ix_quotations_id ON quotations (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_quotations_quotation_number ON quotations (quotation_number);

CREATE TABLE IF NOT EXISTS quotation_items (
	id SERIAL NOT NULL, 
	quotation_id INTEGER NOT NULL, 
	description VARCHAR(200) NOT NULL, 
	service_category_id INTEGER, 
	quantity INTEGER, 
	unit_price FLOAT, 
	discount FLOAT, 
	amount FLOAT, 
	PRIMARY KEY (id), 
	FOREIGN KEY(quotation_id) REFERENCES quotations (id), 
	FOREIGN KEY(service_category_id) REFERENCES service_categories (id)
);

CREATE INDEX IF NOT EXISTS ix_quotation_items_id ON quotation_items (id);

CREATE TABLE IF NOT EXISTS invoices (
	id SERIAL NOT NULL, 
	invoice_number VARCHAR(30) NOT NULL, 
	customer_id INTEGER NOT NULL, 
	application_id INTEGER, 
	quotation_id INTEGER, 
	invoice_date DATE, 
	due_date DATE NOT NULL, 
	subtotal FLOAT, 
	discount_amount FLOAT, 
	gst_rate FLOAT, 
	cgst_amount FLOAT, 
	sgst_amount FLOAT, 
	igst_amount FLOAT, 
	gst_amount FLOAT, 
	grand_total FLOAT, 
	paid_amount FLOAT, 
	balance_due FLOAT, 
	status VARCHAR(30), 
	notes TEXT, 
	payment_terms TEXT, 
	pdf_path VARCHAR(255), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(customer_id) REFERENCES customers (id), 
	FOREIGN KEY(application_id) REFERENCES service_applications (id), 
	FOREIGN KEY(quotation_id) REFERENCES quotations (id)
);

CREATE INDEX IF NOT EXISTS ix_invoices_id ON invoices (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_invoices_invoice_number ON invoices (invoice_number);

CREATE TABLE IF NOT EXISTS invoice_items (
	id SERIAL NOT NULL, 
	invoice_id INTEGER NOT NULL, 
	description VARCHAR(200) NOT NULL, 
	quantity INTEGER, 
	unit_price FLOAT, 
	discount FLOAT, 
	amount FLOAT, 
	PRIMARY KEY (id), 
	FOREIGN KEY(invoice_id) REFERENCES invoices (id)
);

CREATE INDEX IF NOT EXISTS ix_invoice_items_id ON invoice_items (id);

CREATE TABLE IF NOT EXISTS payments (
	id SERIAL NOT NULL, 
	payment_number VARCHAR(30) NOT NULL, 
	invoice_id INTEGER NOT NULL, 
	customer_id INTEGER NOT NULL, 
	amount FLOAT NOT NULL, 
	payment_date DATE, 
	payment_method VARCHAR(50), 
	transaction_reference VARCHAR(100), 
	notes TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(invoice_id) REFERENCES invoices (id), 
	FOREIGN KEY(customer_id) REFERENCES customers (id)
);

CREATE INDEX IF NOT EXISTS ix_payments_id ON payments (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_payments_payment_number ON payments (payment_number);

CREATE TABLE IF NOT EXISTS expenses (
	id SERIAL NOT NULL, 
	expense_number VARCHAR(30) NOT NULL, 
	category VARCHAR(50) NOT NULL, 
	amount FLOAT NOT NULL, 
	expense_date DATE, 
	description TEXT NOT NULL, 
	payment_method VARCHAR(50), 
	vendor_name VARCHAR(100), 
	receipt_path VARCHAR(255), 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS ix_expenses_id ON expenses (id);

CREATE UNIQUE INDEX IF NOT EXISTS ix_expenses_expense_number ON expenses (expense_number);

CREATE TABLE IF NOT EXISTS tasks (
	id SERIAL NOT NULL, 
	title VARCHAR(150) NOT NULL, 
	description TEXT, 
	priority VARCHAR(20), 
	status VARCHAR(30), 
	due_date TIMESTAMP WITHOUT TIME ZONE, 
	assigned_to_id INTEGER, 
	related_application_id INTEGER, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(assigned_to_id) REFERENCES employees (id), 
	FOREIGN KEY(related_application_id) REFERENCES service_applications (id)
);

CREATE INDEX IF NOT EXISTS ix_tasks_id ON tasks (id);

CREATE TABLE IF NOT EXISTS notifications (
	id SERIAL NOT NULL, 
	user_id INTEGER NOT NULL, 
	title VARCHAR(150) NOT NULL, 
	message TEXT NOT NULL, 
	type VARCHAR(40), 
	link_url VARCHAR(150), 
	is_read BOOLEAN, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE INDEX IF NOT EXISTS ix_notifications_id ON notifications (id);

CREATE TABLE IF NOT EXISTS company_settings (
	id SERIAL NOT NULL, 
	company_name VARCHAR(150), 
	legal_name VARCHAR(150), 
	gstin VARCHAR(20), 
	pan VARCHAR(20), 
	cin VARCHAR(30), 
	email VARCHAR(100), 
	phone VARCHAR(30), 
	address TEXT, 
	website VARCHAR(100), 
	default_gst_rate FLOAT, 
	currency_code VARCHAR(10), 
	currency_symbol VARCHAR(10), 
	bank_name VARCHAR(100), 
	bank_account_no VARCHAR(50), 
	bank_ifsc VARCHAR(20), 
	invoice_terms TEXT, 
	created_at TIMESTAMP WITHOUT TIME ZONE, 
	updated_at TIMESTAMP WITHOUT TIME ZONE, 
	PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS ix_company_settings_id ON company_settings (id);


-- ----------------------------------------------------------------------------
-- 2. SEED INITIAL DATA
-- ----------------------------------------------------------------------------

-- Data for roles (5 records)
INSERT INTO "roles" ("id", "name", "description", "permissions") VALUES (1, 'Super Admin', 'Full enterprise privileges across all modules', '["*"]'::json) ON CONFLICT (id) DO NOTHING;
INSERT INTO "roles" ("id", "name", "description", "permissions") VALUES (2, 'Administrator', 'Operations and team management privileges', '["crm:*", "services:*", "documents:*", "finance:*", "reports:*", "employees:*"]'::json) ON CONFLICT (id) DO NOTHING;
INSERT INTO "roles" ("id", "name", "description", "permissions") VALUES (3, 'Manager', 'Service team leader and client supervisor', '["crm:*", "services:*", "documents:*", "finance:read", "reports:*"]'::json) ON CONFLICT (id) DO NOTHING;
INSERT INTO "roles" ("id", "name", "description", "permissions") VALUES (4, 'Employee', 'Case worker and document processing specialist', '["crm:read", "crm:write", "services:read", "services:write", "documents:*"]'::json) ON CONFLICT (id) DO NOTHING;
INSERT INTO "roles" ("id", "name", "description", "permissions") VALUES (5, 'Accountant', 'Billing, invoice creation and payment reconciliation', '["finance:*", "reports:*", "crm:read", "services:read"]'::json) ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"roles"', 'id'), COALESCE((SELECT MAX(id) FROM "roles"), 1));

-- Data for company_settings (1 records)
INSERT INTO "company_settings" ("id", "company_name", "legal_name", "gstin", "pan", "cin", "email", "phone", "address", "website", "default_gst_rate", "currency_code", "currency_symbol", "bank_name", "bank_account_no", "bank_ifsc", "invoice_terms", "created_at", "updated_at") VALUES (1, 'BizFlow Corporate Services Pvt Ltd', 'BizFlow Corporate Services Private Limited', '27AAACB2234M1Z2', 'AAACB2234M', 'U74999MH2021PTC355889', 'contact@bizflowservices.in', '+91 22 4987 6500', 'Level 8, Tower B, Peninsula Business Park, Lower Parel, Mumbai, Maharashtra 400013', 'https://www.bizflowservices.in', 18.0, 'INR', '₹', 'HDFC Bank Ltd', '50200049281723', 'HDFC0000060', '1. Invoices are payable within 15 days of issue date.
2. Please specify Invoice Number in NEFT/RTGS transaction remarks.
3. Government statutory fees paid on behalf of clients are non-refundable.', '2026-11-28 08:09:58.626805', '2026-11-28 08:09:58.626810') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"company_settings"', 'id'), COALESCE((SELECT MAX(id) FROM "company_settings"), 1));

-- Data for users (6 records)
INSERT INTO "users" ("id", "email", "hashed_password", "full_name", "role_id", "phone", "avatar_url", "is_active", "created_at", "updated_at") VALUES (1, 'admin@bizflow.in', '$2b$12$8tK.ZxWyKT6cjt0LBjgq0emn/ZYteqgN8AvgCQ9XaV21gCBFiJvxu', 'Rajesh Sharma', 1, '+91 98201 12345', NULL, TRUE, '2026-11-28 08:09:59.009710', '2026-11-28 08:09:59.009718') ON CONFLICT (id) DO NOTHING;
INSERT INTO "users" ("id", "email", "hashed_password", "full_name", "role_id", "phone", "avatar_url", "is_active", "created_at", "updated_at") VALUES (2, 'priya.nair@bizflow.in', '$2b$12$8tK.ZxWyKT6cjt0LBjgq0emn/ZYteqgN8AvgCQ9XaV21gCBFiJvxu', 'Priya Nair', 2, '+91 98202 23456', NULL, TRUE, '2026-11-28 08:09:59.022474', '2026-11-28 08:09:59.022479') ON CONFLICT (id) DO NOTHING;
INSERT INTO "users" ("id", "email", "hashed_password", "full_name", "role_id", "phone", "avatar_url", "is_active", "created_at", "updated_at") VALUES (3, 'vikram.m@bizflow.in', '$2b$12$8tK.ZxWyKT6cjt0LBjgq0emn/ZYteqgN8AvgCQ9XaV21gCBFiJvxu', 'Vikram Malhotra', 3, '+91 98203 34567', NULL, TRUE, '2026-11-28 08:09:59.025262', '2026-11-28 08:09:59.025267') ON CONFLICT (id) DO NOTHING;
INSERT INTO "users" ("id", "email", "hashed_password", "full_name", "role_id", "phone", "avatar_url", "is_active", "created_at", "updated_at") VALUES (4, 'ananya.s@bizflow.in', '$2b$12$8tK.ZxWyKT6cjt0LBjgq0emn/ZYteqgN8AvgCQ9XaV21gCBFiJvxu', 'Ananya Sengupta', 4, '+91 98204 45678', NULL, TRUE, '2026-11-28 08:09:59.027186', '2026-11-28 08:09:59.027189') ON CONFLICT (id) DO NOTHING;
INSERT INTO "users" ("id", "email", "hashed_password", "full_name", "role_id", "phone", "avatar_url", "is_active", "created_at", "updated_at") VALUES (5, 'rahul.v@bizflow.in', '$2b$12$8tK.ZxWyKT6cjt0LBjgq0emn/ZYteqgN8AvgCQ9XaV21gCBFiJvxu', 'Rahul Verma', 5, '+91 98205 56789', NULL, TRUE, '2026-11-28 08:09:59.029062', '2026-11-28 08:09:59.029065') ON CONFLICT (id) DO NOTHING;
INSERT INTO "users" ("id", "email", "hashed_password", "full_name", "role_id", "phone", "avatar_url", "is_active", "created_at", "updated_at") VALUES (6, 'sneha.k@bizflow.in', '$2b$12$8tK.ZxWyKT6cjt0LBjgq0emn/ZYteqgN8AvgCQ9XaV21gCBFiJvxu', 'Sneha Kulkarni', 4, '+91 98206 67890', NULL, TRUE, '2026-11-28 08:09:59.030929', '2026-11-28 08:09:59.030932') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"users"', 'id'), COALESCE((SELECT MAX(id) FROM "users"), 1));

-- Data for employees (6 records)
INSERT INTO "employees" ("id", "employee_code", "user_id", "first_name", "last_name", "email", "phone", "department", "designation", "joining_date", "status", "created_at", "updated_at") VALUES (1, 'EMP-001', 1, 'Rajesh', 'Sharma', 'admin@bizflow.in', '+91 98201 12345', 'Executive Management', 'Managing Director', '2023-01-15', 'Active', '2026-11-28 08:09:59.019163', '2026-11-28 08:09:59.019169') ON CONFLICT (id) DO NOTHING;
INSERT INTO "employees" ("id", "employee_code", "user_id", "first_name", "last_name", "email", "phone", "department", "designation", "joining_date", "status", "created_at", "updated_at") VALUES (2, 'EMP-002', 2, 'Priya', 'Nair', 'priya.nair@bizflow.in', '+91 98202 23456', 'Operations', 'Head of Operations', '2023-01-15', 'Active', '2026-11-28 08:09:59.023781', '2026-11-28 08:09:59.023786') ON CONFLICT (id) DO NOTHING;
INSERT INTO "employees" ("id", "employee_code", "user_id", "first_name", "last_name", "email", "phone", "department", "designation", "joining_date", "status", "created_at", "updated_at") VALUES (3, 'EMP-003', 3, 'Vikram', 'Malhotra', 'vikram.m@bizflow.in', '+91 98203 34567', 'Legal & Corporate Structuring', 'Senior Corporate Consultant', '2023-01-15', 'Active', '2026-11-28 08:09:59.026265', '2026-11-28 08:09:59.026269') ON CONFLICT (id) DO NOTHING;
INSERT INTO "employees" ("id", "employee_code", "user_id", "first_name", "last_name", "email", "phone", "department", "designation", "joining_date", "status", "created_at", "updated_at") VALUES (4, 'EMP-004', 4, 'Ananya', 'Sengupta', 'ananya.s@bizflow.in', '+91 98204 45678', 'Corporate Compliance', 'Compliance Specialist', '2023-01-15', 'Active', '2026-11-28 08:09:59.028146', '2026-11-28 08:09:59.028150') ON CONFLICT (id) DO NOTHING;
INSERT INTO "employees" ("id", "employee_code", "user_id", "first_name", "last_name", "email", "phone", "department", "designation", "joining_date", "status", "created_at", "updated_at") VALUES (5, 'EMP-005', 5, 'Rahul', 'Verma', 'rahul.v@bizflow.in', '+91 98205 56789', 'Finance & Taxation', 'Senior Accounts Manager', '2023-01-15', 'Active', '2026-11-28 08:09:59.030054', '2026-11-28 08:09:59.030057') ON CONFLICT (id) DO NOTHING;
INSERT INTO "employees" ("id", "employee_code", "user_id", "first_name", "last_name", "email", "phone", "department", "designation", "joining_date", "status", "created_at", "updated_at") VALUES (6, 'EMP-006', 6, 'Sneha', 'Kulkarni', 'sneha.k@bizflow.in', '+91 98206 67890', 'Licensing & Liaisoning', 'PRO & Government Liaison Officer', '2023-01-15', 'Active', '2026-11-28 08:09:59.031996', '2026-11-28 08:09:59.032000') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"employees"', 'id'), COALESCE((SELECT MAX(id) FROM "employees"), 1));

-- Data for service_categories (7 records)
INSERT INTO "service_categories" ("id", "name", "code", "description", "base_fee", "default_turnaround_days", "is_active", "created_at", "updated_at") VALUES (1, 'Company Formation', 'COMP_FORM', 'Incorporation of Pvt Ltd, OPC, Section 8, and LLPs with MCA & ROC', 15000.0, 10, TRUE, '2026-11-28 08:09:59.033686', '2026-11-28 08:09:59.033689') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_categories" ("id", "name", "code", "description", "base_fee", "default_turnaround_days", "is_active", "created_at", "updated_at") VALUES (2, 'Business Registration', 'BIZ_REG', 'GST, MSME/Udyam, Shop & Establishment, Startup India recognition', 7500.0, 5, TRUE, '2026-11-28 08:09:59.036310', '2026-11-28 08:09:59.036314') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_categories" ("id", "name", "code", "description", "base_fee", "default_turnaround_days", "is_active", "created_at", "updated_at") VALUES (3, 'Visa Processing', 'VISA_PROC', 'Employment, Business visas, FRRO registration, and expatriate PRO work', 25000.0, 14, TRUE, '2026-11-28 08:09:59.037659', '2026-11-28 08:09:59.037662') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_categories" ("id", "name", "code", "description", "base_fee", "default_turnaround_days", "is_active", "created_at", "updated_at") VALUES (4, 'Licence Renewal', 'LIC_RENEW', 'FSSAI, Trade License, Factory License, and Pollution Control approvals', 12000.0, 7, TRUE, '2026-11-28 08:09:59.038725', '2026-11-28 08:09:59.038729') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_categories" ("id", "name", "code", "description", "base_fee", "default_turnaround_days", "is_active", "created_at", "updated_at") VALUES (5, 'Document Clearing', 'DOC_CLEAR', 'Embassy legalization, MEA Apostille, Notarization, Chamber attestation', 8500.0, 5, TRUE, '2026-11-28 08:09:59.039562', '2026-11-28 08:09:59.039566') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_categories" ("id", "name", "code", "description", "base_fee", "default_turnaround_days", "is_active", "created_at", "updated_at") VALUES (6, 'Government Documentation', 'GOV_DOC', 'ROC Annual filings, DIN KYC, Director appointments, Share transfers', 10000.0, 7, TRUE, '2026-11-28 08:09:59.040504', '2026-11-28 08:09:59.040507') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_categories" ("id", "name", "code", "description", "base_fee", "default_turnaround_days", "is_active", "created_at", "updated_at") VALUES (7, 'Business Consultancy', 'BIZ_CONSULT', 'FDI compliance, RBI FEMA advisory, joint ventures, cross-border M&A', 45000.0, 21, TRUE, '2026-11-28 08:09:59.041521', '2026-11-28 08:09:59.041525') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"service_categories"', 'id'), COALESCE((SELECT MAX(id) FROM "service_categories"), 1));

-- Data for customers (20 records)
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (1, 'CUST-0001', 'NexaTech Solutions Pvt Ltd', 'Aravind Swaminathan', 'aravind@nexatech.co.in', '+91 98450 11223', NULL, 'Plot 12, Industrial Sector Phase 2', 'Bangalore', 'Karnataka', '560100', 'Corporate', 'AABCN1234P', '29AABCN1234P1Z5', 'Active', 'Enterprise client managed under corporate retainer.', '2026-11-18 08:09:59.042715', '2026-11-28 08:09:59.044277') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (2, 'CUST-0002', 'Apex Logistics & Cold Chain Ltd', 'Harshvardhan Kapoor', 'h.kapoor@apexlogistics.in', '+91 98200 44556', NULL, 'Plot 24, Industrial Sector Phase 3', 'Mumbai', 'Maharashtra', '400072', 'Corporate', 'AACCA2345Q', '27AACCA2345Q1ZA', 'Active', 'Enterprise client managed under corporate retainer.', '2026-11-08 08:09:59.047050', '2026-11-28 08:09:59.047746') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (3, 'CUST-0003', 'Zenith Healthcare Innovations LLP', 'Dr. Sunita Rao', 'sunita.rao@zenithhealth.org', '+91 98490 77889', NULL, 'Plot 36, Industrial Sector Phase 4', 'Hyderabad', 'Telangana', '500081', 'SME', 'AAFFZ3456R', '36AAFFZ3456R1ZF', 'Active', 'Enterprise client managed under corporate retainer.', '2026-10-29 08:09:59.048645', '2026-11-28 08:09:59.049164') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (4, 'CUST-0004', 'BlueSky Renewables India Pvt Ltd', 'Devendra Mehra', 'devendra@blueskyrenew.com', '+91 98110 33445', NULL, 'Plot 48, Industrial Sector Phase 1', 'New Delhi', 'Delhi', '110001', 'Corporate', 'AABCB4567S', '07AABCB4567S1Z8', 'Active', 'Enterprise client managed under corporate retainer.', '2026-10-19 08:09:59.049710', '2026-11-28 08:09:59.050068') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (5, 'CUST-0005', 'Vayu Robotics Engineering Ltd', 'Karan Singhal', 'karan.s@vayurobotics.com', '+91 98230 66778', NULL, 'Plot 60, Industrial Sector Phase 2', 'Pune', 'Maharashtra', '411057', 'Corporate', 'AABCV5678T', '27AABCV5678T1Z3', 'Active', 'Enterprise client managed under corporate retainer.', '2026-10-09 08:09:59.050686', '2026-11-28 08:09:59.051201') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (6, 'CUST-0006', 'Horizon Agro Foods Pvt Ltd', 'Bhavesh Patel', 'bhavesh@horizonfoods.in', '+91 98250 88990', NULL, 'Plot 72, Industrial Sector Phase 3', 'Ahmedabad', 'Gujarat', '380015', 'Corporate', 'AABCH6789U', '24AABCH6789U1Z7', 'Active', 'Enterprise client managed under corporate retainer.', '2026-09-29 08:09:59.051905', '2026-11-28 08:09:59.052409') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (7, 'CUST-0007', 'Crimson Media & Broadcasting Pvt Ltd', 'Vijayalakshmi Raman', 'vijaya@crimsonmedia.in', '+91 98400 12398', NULL, 'Plot 84, Industrial Sector Phase 4', 'Chennai', 'Tamil Nadu', '600028', 'Corporate', 'AABCC7890V', '33AABCC7890V1Z1', 'Active', 'Enterprise client managed under corporate retainer.', '2026-09-19 08:09:59.053049', '2026-11-28 08:09:59.053481') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (8, 'CUST-0008', 'Quantum FinServe Advisory LLP', 'Nikhil Agarwal', 'nikhil@quantumfin.co', '+91 98201 99887', NULL, 'Plot 96, Industrial Sector Phase 1', 'Mumbai', 'Maharashtra', '400051', 'SME', 'AAFFQ8901W', '27AAFFQ8901W1Z9', 'Active', 'Enterprise client managed under corporate retainer.', '2026-09-09 08:09:59.054023', '2026-11-28 08:09:59.054617') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (9, 'CUST-0009', 'Solaris BioPharma Pvt Ltd', 'Dr. Ramesh Grover', 'ramesh@solarisbiopharma.in', '+91 98100 44332', NULL, 'Plot 108, Industrial Sector Phase 2', 'Gurugram', 'Haryana', '122002', 'Corporate', 'AABCS9012X', '06AABCS9012X1Z4', 'Active', 'Enterprise client managed under corporate retainer.', '2026-08-30 08:09:59.055193', '2026-11-28 08:09:59.055581') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (10, 'CUST-0010', 'Titan Industrial Machinery Corp', 'Senthil Kumar', 'senthil@titanmachinery.in', '+91 98420 55667', NULL, 'Plot 120, Industrial Sector Phase 3', 'Coimbatore', 'Tamil Nadu', '641018', 'Corporate', 'AABCT0123Y', '33AABCT0123Y1Z6', 'Active', 'Enterprise client managed under corporate retainer.', '2026-08-20 08:09:59.056122', '2026-11-28 08:09:59.056518') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (11, 'CUST-0011', 'UrbanKnit Fashion Exports Pvt Ltd', 'Mehul Zaveri', 'mehul@urbanknitexports.com', '+91 98240 77112', NULL, 'Plot 132, Industrial Sector Phase 4', 'Surat', 'Gujarat', '395007', 'Corporate', 'AABCU1234Z', '24AABCU1234Z1Z2', 'Active', 'Enterprise client managed under corporate retainer.', '2026-08-10 08:09:59.057172', '2026-11-28 08:09:59.057649') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (12, 'CUST-0012', 'OmniCloud Infrastructure Solutions', 'Sourav Mukherjee', 'sourav@omnicloud.tech', '+91 98300 22334', NULL, 'Plot 144, Industrial Sector Phase 1', 'Kolkata', 'West Bengal', '700091', 'SME', 'AABCO2345A', '19AABCO2345A1ZE', 'Active', 'Enterprise client managed under corporate retainer.', '2026-07-31 08:09:59.058380', '2026-11-28 08:09:59.058809') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (13, 'CUST-0013', 'PrimeCare Diagnostics Labs LLP', 'Dr. Rohit Mathur', 'rohit@primecarediagnostics.in', '+91 98290 88776', NULL, 'Plot 156, Industrial Sector Phase 2', 'Jaipur', 'Rajasthan', '302015', 'SME', 'AAFFP3456B', '08AAFFP3456B1ZC', 'Active', 'Enterprise client managed under corporate retainer.', '2026-07-21 08:09:59.059462', '2026-11-28 08:09:59.060016') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (14, 'CUST-0014', 'GreenField Organics India Pvt Ltd', 'Gurpreet Singh Dhillon', 'gurpreet@greenfieldorganics.in', '+91 98140 66554', NULL, 'Plot 168, Industrial Sector Phase 3', 'Chandigarh', 'Punjab', '160017', 'Corporate', 'AABCG4567C', '03AABCG4567C1Z0', 'Active', 'Enterprise client managed under corporate retainer.', '2026-07-11 08:09:59.060685', '2026-11-28 08:09:59.061206') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (15, 'CUST-0015', 'SwiftLogix Freight Forwarders Ltd', 'Thomas Kurian', 'thomas@swiftlogixfreight.in', '+91 98470 33221', NULL, 'Plot 180, Industrial Sector Phase 4', 'Kochi', 'Kerala', '682016', 'Corporate', 'AABCS5678D', '32AABCS5678D1ZB', 'Active', 'Enterprise client managed under corporate retainer.', '2026-07-01 08:09:59.061750', '2026-11-28 08:09:59.062198') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (16, 'CUST-0016', 'Aegis CyberDefense Technologies', 'Prashant Joshi', 'prashant@aegiscyber.co.in', '+91 98180 55443', NULL, 'Plot 192, Industrial Sector Phase 1', 'Noida', 'Uttar Pradesh', '201301', 'SME', 'AABCA6789E', '09AABCA6789E1Z9', 'Active', 'Enterprise client managed under corporate retainer.', '2026-06-21 08:09:59.062912', '2026-11-28 08:09:59.063333') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (17, 'CUST-0017', 'Bharat Biotech Packaging Pvt Ltd', 'Anand Rathi', 'anand.rathi@bharatbiopack.in', '+91 98260 44112', NULL, 'Plot 204, Industrial Sector Phase 2', 'Indore', 'Madhya Pradesh', '452010', 'Corporate', 'AABCB7890F', '23AABCB7890F1Z5', 'Active', 'Enterprise client managed under corporate retainer.', '2026-06-11 08:09:59.063952', '2026-11-28 08:09:59.064353') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (18, 'CUST-0018', 'Lumina Hospitality & Resorts Ltd', 'Carlos Fernandes', 'carlos@luminahospitality.com', '+91 98221 33778', NULL, 'Plot 216, Industrial Sector Phase 3', 'Panaji', 'Goa', '403001', 'Corporate', 'AABCL8901G', '30AABCL8901G1Z7', 'Active', 'Enterprise client managed under corporate retainer.', '2026-06-01 08:09:59.065037', '2026-11-28 08:09:59.065507') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (19, 'CUST-0019', 'Singhania Aerospace Technologies', 'Vikramaditya Singhania', 'vikram@singhaniaaero.in', '+91 98200 99999', NULL, NULL, NULL, NULL, NULL, 'Corporate', NULL, NULL, 'Active', 'Converted from Lead LEAD-0023. Service interest: Company Formation. Notes: Looking for incorporation and aerospace licensing.', '2026-11-28 08:22:07.670182', '2026-11-28 08:22:07.670187') ON CONFLICT (id) DO NOTHING;
INSERT INTO "customers" ("id", "customer_code", "company_name", "contact_person", "email", "phone", "alt_phone", "address", "city", "state", "pincode", "customer_type", "pan_number", "gstin", "status", "notes", "created_at", "updated_at") VALUES (20, 'CUST-0020', 'Singhania Aerospace Technologies', 'Vikramaditya Singhania', 'vikram@singhaniaaero.in', '+91 98200 99999', NULL, NULL, NULL, NULL, NULL, 'Corporate', NULL, NULL, 'Active', 'Converted from Lead LEAD-0024. Service interest: Company Formation. Notes: Looking for incorporation and aerospace licensing.', '2026-11-28 08:23:41.935348', '2026-11-28 08:23:41.935351') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"customers"', 'id'), COALESCE((SELECT MAX(id) FROM "customers"), 1));

-- Data for leads (24 records)
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (1, 'LEAD-0001', 'Arjun Nair', 'Kavach Defense Systems', 'arjun@kavachdefense.in', '+91 98200 11001', 'Business Consultancy', 'Website', 120000.0, 'Proposal Sent', 2, '2026-11-30 08:09:59.066151', 'Expressed interest in Business Consultancy. Target budget range ₹120,000.', NULL, '2026-11-28 08:09:59.067861', '2026-11-28 08:09:59.067864') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (2, 'LEAD-0002', 'Tanya Merchant', 'Artisan Brews Pvt Ltd', 'tanya@artisanbrews.in', '+91 98200 11002', 'Licence Renewal', 'Referral', 35000.0, 'Contacted', 3, '2026-12-01 08:09:59.070934', 'Expressed interest in Licence Renewal. Target budget range ₹35,000.', NULL, '2026-11-28 08:09:59.071313', '2026-11-28 08:09:59.071317') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (3, 'LEAD-0003', 'Rohan Bhattacharya', 'DataMinds Analytics', 'rohan@dataminds.ai', '+91 98200 11003', 'Company Formation', 'LinkedIn', 25000.0, 'Interested', 4, '2026-12-02 08:09:59.072226', 'Expressed interest in Company Formation. Target budget range ₹25,000.', NULL, '2026-11-28 08:09:59.072574', '2026-11-28 08:09:59.072576') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (4, 'LEAD-0004', 'Deepak Chawla', 'Chawla Global Logistics', 'deepak@chawlaglobal.com', '+91 98200 11004', 'Visa Processing', 'Website', 75000.0, 'Proposal Sent', 5, '2026-12-03 08:09:59.073249', 'Expressed interest in Visa Processing. Target budget range ₹75,000.', NULL, '2026-11-28 08:09:59.073611', '2026-11-28 08:09:59.073615') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (5, 'LEAD-0005', 'Manish Tandon', 'Apex Cloud Labs', 'manish@apexcloud.in', '+91 98200 11005', 'Business Registration', 'Direct Inquiry', 18000.0, 'New', 6, '2026-12-04 08:09:59.074284', 'Expressed interest in Business Registration. Target budget range ₹18,000.', NULL, '2026-11-28 08:09:59.074587', '2026-11-28 08:09:59.074590') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (6, 'LEAD-0006', 'Smita Kulkarni', 'BioPure Formulations', 'smita@biopure.org', '+91 98200 11006', 'Licence Renewal', 'Partner', 45000.0, 'Interested', 1, '2026-12-05 08:09:59.075587', 'Expressed interest in Licence Renewal. Target budget range ₹45,000.', NULL, '2026-11-28 08:09:59.075946', '2026-11-28 08:09:59.075949') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (7, 'LEAD-0007', 'Gautam Adani Jr', 'Solaris Infrastructure', 'gautam@solarisinfra.com', '+91 98200 11007', 'Government Documentation', 'Website', 60000.0, 'Contacted', 2, '2026-11-29 08:09:59.076604', 'Expressed interest in Government Documentation. Target budget range ₹60,000.', NULL, '2026-11-28 08:09:59.076943', '2026-11-28 08:09:59.076946') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (8, 'LEAD-0008', 'Pooja Hegde', 'Aura Wellness Clinics', 'pooja@aurawellness.in', '+91 98200 11008', 'Company Formation', 'Referral', 28000.0, 'Converted', 3, '2026-11-30 08:09:59.077589', 'Expressed interest in Company Formation. Target budget range ₹28,000.', NULL, '2026-11-28 08:09:59.077861', '2026-11-28 08:09:59.077864') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (9, 'LEAD-0009', 'Siddharth Roy', 'Roy Marine Shipping', 'siddharth@roymarine.com', '+91 98200 11009', 'Document Clearing', 'Direct Inquiry', 32000.0, 'Proposal Sent', 4, '2026-12-01 08:09:59.078517', 'Expressed interest in Document Clearing. Target budget range ₹32,000.', NULL, '2026-11-28 08:09:59.078805', '2026-11-28 08:09:59.078807') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (10, 'LEAD-0010', 'Neha Saxena', 'FinBridge Lending Tech', 'neha@finbridge.io', '+91 98200 11010', 'Business Consultancy', 'LinkedIn', 150000.0, 'Interested', 5, '2026-12-02 08:09:59.079426', 'Expressed interest in Business Consultancy. Target budget range ₹150,000.', NULL, '2026-11-28 08:09:59.079715', '2026-11-28 08:09:59.079718') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (11, 'LEAD-0011', 'Vivek Oberoi', 'CineSpark Studios', 'vivek@cinespark.in', '+91 98200 11011', 'Business Registration', 'Website', 22000.0, 'New', 6, '2026-12-03 08:09:59.080355', 'Expressed interest in Business Registration. Target budget range ₹22,000.', NULL, '2026-11-28 08:09:59.080714', '2026-11-28 08:09:59.080717') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (12, 'LEAD-0012', 'Kavita Krishnan', 'GreenEarth Solar', 'kavita@greenearthsolar.in', '+91 98200 11012', 'Government Documentation', 'Partner', 50000.0, 'Contacted', 1, '2026-12-04 08:09:59.081353', 'Expressed interest in Government Documentation. Target budget range ₹50,000.', NULL, '2026-11-28 08:09:59.081641', '2026-11-28 08:09:59.081644') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (13, 'LEAD-0013', 'Aditya Birla', 'Starlight Textiles', 'aditya@starlighttextiles.com', '+91 98200 11013', 'Company Formation', 'Website', 30000.0, 'Converted', 2, '2026-12-05 08:09:59.082296', 'Expressed interest in Company Formation. Target budget range ₹30,000.', NULL, '2026-11-28 08:09:59.082651', '2026-11-28 08:09:59.082655') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (14, 'LEAD-0014', 'Suresh Raina', 'SportzHub Fitness', 'suresh@sportzhub.in', '+91 98200 11014', 'Licence Renewal', 'Referral', 15000.0, 'Lost', 3, '2026-11-29 08:09:59.083443', 'Expressed interest in Licence Renewal. Target budget range ₹15,000.', NULL, '2026-11-28 08:09:59.083962', '2026-11-28 08:09:59.083967') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (15, 'LEAD-0015', 'Tarun Tahiliani', 'Heritage Weaves LLP', 'tarun@heritageweaves.in', '+91 98200 11015', 'Document Clearing', 'LinkedIn', 40000.0, 'Interested', 4, '2026-11-30 08:09:59.084627', 'Expressed interest in Document Clearing. Target budget range ₹40,000.', NULL, '2026-11-28 08:09:59.085029', '2026-11-28 08:09:59.085033') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (16, 'LEAD-0016', 'Anurag Kashyap', 'BlackBoard Media', 'anurag@blackboardmedia.in', '+91 98200 11016', 'Visa Processing', 'Direct Inquiry', 85000.0, 'Proposal Sent', 5, '2026-12-01 08:09:59.085750', 'Expressed interest in Visa Processing. Target budget range ₹85,000.', NULL, '2026-11-28 08:09:59.086112', '2026-11-28 08:09:59.086115') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (17, 'LEAD-0017', 'Alok Mittal', 'VentureSpark Seed Fund', 'alok@venturespark.in', '+91 98200 11017', 'Business Consultancy', 'Referral', 250000.0, 'Contacted', 6, '2026-12-02 08:09:59.086833', 'Expressed interest in Business Consultancy. Target budget range ₹250,000.', NULL, '2026-11-28 08:09:59.087297', '2026-11-28 08:09:59.087301') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (18, 'LEAD-0018', 'Bhavna Gupta', 'PureRoots Cosmetics', 'bhavna@pureroots.co.in', '+91 98200 11018', 'Licence Renewal', 'Website', 38000.0, 'New', 1, '2026-12-03 08:09:59.088029', 'Expressed interest in Licence Renewal. Target budget range ₹38,000.', NULL, '2026-11-28 08:09:59.088327', '2026-11-28 08:09:59.088330') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (19, 'LEAD-0019', 'Gaurav Kapoor', 'DineCraft Cloud Kitchens', 'gaurav@dinecraft.in', '+91 98200 11019', 'Company Formation', 'Partner', 26000.0, 'Interested', 2, '2026-12-04 08:09:59.088980', 'Expressed interest in Company Formation. Target budget range ₹26,000.', NULL, '2026-11-28 08:09:59.089264', '2026-11-28 08:09:59.089267') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (20, 'LEAD-0020', 'Meera Sanyal', 'Horizon Microfinance', 'meera@horizonmicro.org', '+91 98200 11020', 'Government Documentation', 'LinkedIn', 90000.0, 'Proposal Sent', 3, '2026-12-05 08:09:59.089944', 'Expressed interest in Government Documentation. Target budget range ₹90,000.', NULL, '2026-11-28 08:09:59.090368', '2026-11-28 08:09:59.090372') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (21, 'LEAD-0021', 'Kishore Biyani', 'NextRetail Omnichannel', 'kishore@nextretail.in', '+91 98200 11021', 'Business Consultancy', 'Website', 180000.0, 'Contacted', 4, '2026-11-29 08:09:59.091024', 'Expressed interest in Business Consultancy. Target budget range ₹180,000.', NULL, '2026-11-28 08:09:59.091343', '2026-11-28 08:09:59.091346') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (22, 'LEAD-0022', 'Ritu Kumar', 'VogueCraft Apparel', 'ritu@voguecraft.in', '+91 98200 11022', 'Document Clearing', 'Direct Inquiry', 34000.0, 'New', 5, '2026-11-30 08:09:59.092046', 'Expressed interest in Document Clearing. Target budget range ₹34,000.', NULL, '2026-11-28 08:09:59.092332', '2026-11-28 08:09:59.092335') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (23, 'LEAD-0023', 'Vikramaditya Singhania', 'Singhania Aerospace Technologies', 'vikram@singhaniaaero.in', '+91 98200 99999', 'Company Formation', 'Website', 85000.0, 'Converted', NULL, NULL, 'Looking for incorporation and aerospace licensing.', 19, '2026-11-28 08:22:07.653507', '2026-11-28 08:22:07.671441') ON CONFLICT (id) DO NOTHING;
INSERT INTO "leads" ("id", "lead_code", "contact_name", "company_name", "email", "phone", "service_interest", "source", "estimated_value", "status", "assigned_to_id", "follow_up_date", "notes", "converted_customer_id", "created_at", "updated_at") VALUES (24, 'LEAD-0024', 'Vikramaditya Singhania', 'Singhania Aerospace Technologies', 'vikram@singhaniaaero.in', '+91 98200 99999', 'Company Formation', 'Website', 85000.0, 'Converted', NULL, NULL, 'Looking for incorporation and aerospace licensing.', 20, '2026-11-28 08:23:41.917478', '2026-11-28 08:23:41.936461') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"leads"', 'id'), COALESCE((SELECT MAX(id) FROM "leads"), 1));

-- Data for service_applications (20 records)
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (1, 'APP-2026-0001', 1, 1, 'Private Limited Incorporation', 'Fast-track incorporation of subsidiary entity with MCA SPICe+ form.', 3, '2026-11-18', '2026-12-03', NULL, 'High', 'Under Review', 7000.0, 18000.0, 'Assigned to Vikram Malhotra. Priority set to High.', '2026-11-28 08:09:59.094264', '2026-11-30 09:26:53.888868') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (2, 'APP-2026-0002', 2, 5, 'MEA Apostille & Embassy Legalization', 'Commercial invoice & bill of lading legalization for export consignment.', 4, '2026-11-23', '2026-11-30', NULL, 'Urgent', 'Processing', 4500.0, 12000.0, 'Assigned to Ananya Sengupta. Priority set to Urgent.', '2026-11-28 08:09:59.097429', '2026-11-28 08:09:59.097432') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (3, 'APP-2026-0003', 3, 4, 'Central FSSAI Food Business License', 'Registration and inspection compliance for nutraceutical manufacturing unit.', 5, '2026-10-29', '2026-11-23', '2026-11-23', 'Medium', 'Completed', 8000.0, 22000.0, 'Assigned to Rahul Verma. Priority set to Medium.', '2026-11-28 08:09:59.104918', '2026-11-28 08:09:59.104923') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (4, 'APP-2026-0004', 4, 2, 'GST Registration & Multi-State Branch Additions', 'Filing GST REG-01 for 3 regional distribution hubs.', 6, '2026-11-03', '2026-11-26', '2026-11-26', 'Medium', 'Completed', 1500.0, 10500.0, 'Assigned to Sneha Kulkarni. Priority set to Medium.', '2026-11-28 08:09:59.108325', '2026-11-28 08:09:59.108331') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (5, 'APP-2026-0005', 5, 3, 'Senior Robotics Expatriate Employment Visa', 'Tier-1 technical director employment visa with FRRO clearance.', 1, '2026-11-16', '2026-12-01', NULL, 'Urgent', 'Waiting for Approval', 12000.0, 35000.0, 'Assigned to Rajesh Sharma. Priority set to Urgent.', '2026-11-28 08:09:59.111479', '2026-11-28 08:09:59.111482') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (6, 'APP-2026-0006', 6, 4, 'State Pollution Control Board NOC Renewal', 'Consent to Operate (CTO) renewal under Water & Air Acts.', 2, '2026-11-20', '2026-12-04', NULL, 'High', 'Processing', 6500.0, 16000.0, 'Assigned to Priya Nair. Priority set to High.', '2026-11-28 08:09:59.114080', '2026-11-28 08:09:59.114085') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (7, 'APP-2026-0007', 7, 6, 'Annual ROC Compliance & MGT-7/AOC-4 Filing', 'Statutory filing of financial statements and annual returns for FY25.', 3, '2026-10-19', '2026-11-13', '2026-11-13', 'Low', 'Completed', 3000.0, 14000.0, 'Assigned to Vikram Malhotra. Priority set to Low.', '2026-11-28 08:09:59.116675', '2026-11-28 08:09:59.116680') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (8, 'APP-2026-0008', 8, 7, 'FDI Compliance & Form FC-GPR Filing', 'Reporting foreign equity remittance through RBI FIRMS portal.', 4, '2026-11-13', '2026-12-05', NULL, 'High', 'Under Review', 10000.0, 48000.0, 'Assigned to Ananya Sengupta. Priority set to High.', '2026-11-28 08:09:59.118962', '2026-11-28 08:09:59.118965') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (9, 'APP-2026-0009', 9, 1, 'Wholly Owned Subsidiary Setup', 'Structuring Indian subsidiary for German pharmaceutical parent company.', 5, '2026-11-08', '2026-12-08', NULL, 'Urgent', 'Processing', 15000.0, 55000.0, 'Assigned to Rahul Verma. Priority set to Urgent.', '2026-11-28 08:09:59.121376', '2026-11-28 08:09:59.121379') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (10, 'APP-2026-0010', 10, 2, 'IEC Code & AD Code Bank Registration', 'Import Export Code and authorized dealer registration with customs ICEGATE.', 6, '2026-11-10', '2026-11-25', '2026-11-25', 'Medium', 'Completed', 2000.0, 9500.0, 'Assigned to Sneha Kulkarni. Priority set to Medium.', '2026-11-28 08:09:59.123728', '2026-11-28 08:09:59.123731') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (11, 'APP-2026-0011', 11, 5, 'Chamber of Commerce Certificate of Origin Attestation', 'Immediate clearance for shipment to Gulf Cooperation Council (GCC).', 1, '2026-11-25', '2026-12-06', NULL, 'Medium', 'Documents Pending', 3500.0, 8000.0, 'Assigned to Rajesh Sharma. Priority set to Medium.', '2026-11-28 08:09:59.126025', '2026-11-28 08:09:59.126029') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (12, 'APP-2026-0012', 12, 1, 'LLP Agreement Amendment & Partner Additions', 'Drafting supplementary agreement and filing Form 3 & Form 4.', 2, '2026-10-24', '2026-11-18', '2026-11-18', 'Low', 'Completed', 2500.0, 12000.0, 'Assigned to Priya Nair. Priority set to Low.', '2026-11-28 08:09:59.128358', '2026-11-28 08:09:59.128361') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (13, 'APP-2026-0013', 13, 4, 'Clinical Establishment Licensing', 'Diagnostic center operational licensing and radiation safety compliance.', 3, '2026-11-21', '2026-12-10', NULL, 'High', 'Under Review', 9000.0, 28000.0, 'Assigned to Vikram Malhotra. Priority set to High.', '2026-11-28 08:09:59.130821', '2026-11-28 08:09:59.130825') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (14, 'APP-2026-0014', 14, 2, 'Startup India DPIIT Recognition & 80-IAC Tax Exemption', 'Drafting innovation presentation and filing DPIIT application.', 4, '2026-11-14', '2026-12-02', NULL, 'High', 'Processing', 1000.0, 24000.0, 'Assigned to Ananya Sengupta. Priority set to High.', '2026-11-28 08:09:59.133169', '2026-11-28 08:09:59.133172') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (15, 'APP-2026-0015', 15, 3, 'Multinational Expat Business Visa Extension', '6-month multiple-entry business visa extension with Ministry of Home Affairs.', 5, '2026-11-19', '2026-11-30', NULL, 'Urgent', 'Waiting for Approval', 14000.0, 32000.0, 'Assigned to Rahul Verma. Priority set to Urgent.', '2026-11-28 08:09:59.135839', '2026-11-28 08:09:59.135842') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (16, 'APP-2026-0016', 16, 7, 'Cross-Border Transfer Pricing Documentation', 'Preparation of Local file and benchmarking study under Section 92D.', 6, '2026-11-12', '2026-12-12', NULL, 'High', 'Processing', 5000.0, 65000.0, 'Assigned to Sneha Kulkarni. Priority set to High.', '2026-11-28 08:09:59.138202', '2026-11-28 08:09:59.138205') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (17, 'APP-2026-0017', 17, 6, 'Director DIN KYC & Active Company Tagging (INC-22A)', 'DIR-3 KYC web verification for 4 resident and non-resident directors.', 1, '2026-11-06', '2026-11-22', '2026-11-22', 'Low', 'Completed', 2000.0, 7500.0, 'Assigned to Rajesh Sharma. Priority set to Low.', '2026-11-28 08:09:59.140836', '2026-11-28 08:09:59.140840') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (18, 'APP-2026-0018', 18, 4, 'Liquor & Excise Bar License Renewal', 'Hospitality liquor license operational clearance with state excise dept.', 2, '2026-11-27', '2026-12-13', NULL, 'Medium', 'New', 15000.0, 30000.0, 'Assigned to Priya Nair. Priority set to Medium.', '2026-11-28 08:09:59.143147', '2026-11-28 08:09:59.143150') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (19, 'APP-2026-0019', 19, 1, 'Aerospace Entity Incorporation with DPIIT Recognition', 'Full incorporation, drafting charter documents & DPIIT startup filing.', NULL, '2026-11-28', NULL, NULL, 'Urgent', 'Under Review', 10000.0, 45000.0, 'High priority account.', '2026-11-28 08:22:07.688804', '2026-11-28 08:22:07.710123') ON CONFLICT (id) DO NOTHING;
INSERT INTO "service_applications" ("id", "application_number", "customer_id", "service_category_id", "service_name", "description", "assigned_to_id", "submission_date", "expected_completion_date", "actual_completion_date", "priority", "status", "government_fees", "professional_fees", "notes", "created_at", "updated_at") VALUES (20, 'APP-2026-0020', 20, 1, 'Aerospace Entity Incorporation with DPIIT Recognition', 'Full incorporation, drafting charter documents & DPIIT startup filing.', NULL, '2026-11-28', NULL, NULL, 'Urgent', 'Under Review', 10000.0, 45000.0, 'High priority account.', '2026-11-28 08:23:41.952943', '2026-11-28 08:23:41.971381') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"service_applications"', 'id'), COALESCE((SELECT MAX(id) FROM "service_applications"), 1));

-- Data for follow_ups (10 records)
INSERT INTO "follow_ups" ("id", "lead_id", "customer_id", "service_application_id", "scheduled_date", "type", "priority", "notes", "assigned_to_id", "is_completed", "completed_at", "created_at", "updated_at") VALUES (1, NULL, 1, NULL, '2026-11-29 10:09:59.768915', 'Call', 'High', 'Call Mr. Aravind Swaminathan to finalize trademark proposal sign-off.', 2, FALSE, NULL, '2026-11-28 08:09:59.778564', '2026-11-28 08:09:59.778569') ON CONFLICT (id) DO NOTHING;
INSERT INTO "follow_ups" ("id", "lead_id", "customer_id", "service_application_id", "scheduled_date", "type", "priority", "notes", "assigned_to_id", "is_completed", "completed_at", "created_at", "updated_at") VALUES (2, 1, NULL, NULL, '2026-11-30 10:09:59.769050', 'Meeting', 'Urgent', 'Scheduled consultation with Arjun Nair for Defense licensing FDI route.', 3, FALSE, NULL, '2026-11-28 08:09:59.778571', '2026-11-28 08:09:59.778573') ON CONFLICT (id) DO NOTHING;
INSERT INTO "follow_ups" ("id", "lead_id", "customer_id", "service_application_id", "scheduled_date", "type", "priority", "notes", "assigned_to_id", "is_completed", "completed_at", "created_at", "updated_at") VALUES (3, NULL, 3, NULL, '2026-12-01 10:09:59.769112', 'Email', 'Medium', 'Send FSSAI renewal confirmation and inspection audit checklist.', 4, FALSE, NULL, '2026-11-28 08:09:59.778574', '2026-11-28 08:09:59.778576') ON CONFLICT (id) DO NOTHING;
INSERT INTO "follow_ups" ("id", "lead_id", "customer_id", "service_application_id", "scheduled_date", "type", "priority", "notes", "assigned_to_id", "is_completed", "completed_at", "created_at", "updated_at") VALUES (4, 4, NULL, NULL, '2026-11-29 10:09:59.769168', 'Call', 'High', 'Follow up with Deepak Chawla regarding expat visa passport submission.', 5, FALSE, NULL, '2026-11-28 08:09:59.778577', '2026-11-28 08:09:59.778579') ON CONFLICT (id) DO NOTHING;
INSERT INTO "follow_ups" ("id", "lead_id", "customer_id", "service_application_id", "scheduled_date", "type", "priority", "notes", "assigned_to_id", "is_completed", "completed_at", "created_at", "updated_at") VALUES (5, NULL, 5, NULL, '2026-11-30 10:09:59.769231', 'Document Collection', 'Urgent', 'Collect attested utility bills from Vayu Robotics Pune office.', 6, FALSE, NULL, '2026-11-28 08:09:59.778581', '2026-11-28 08:09:59.778582') ON CONFLICT (id) DO NOTHING;
INSERT INTO "follow_ups" ("id", "lead_id", "customer_id", "service_application_id", "scheduled_date", "type", "priority", "notes", "assigned_to_id", "is_completed", "completed_at", "created_at", "updated_at") VALUES (6, 10, NULL, NULL, '2026-12-02 10:09:59.769280', 'Meeting', 'High', 'Present cross-border fintech advisory proposal to Neha Saxena.', 3, FALSE, NULL, '2026-11-28 08:09:59.778584', '2026-11-28 08:09:59.778585') ON CONFLICT (id) DO NOTHING;
INSERT INTO "follow_ups" ("id", "lead_id", "customer_id", "service_application_id", "scheduled_date", "type", "priority", "notes", "assigned_to_id", "is_completed", "completed_at", "created_at", "updated_at") VALUES (7, NULL, 8, NULL, '2026-11-29 10:09:59.769326', 'Call', 'Urgent', 'Discuss outstanding invoice INV-2026-0008 settlement timeline.', 2, FALSE, NULL, '2026-11-28 08:09:59.778586', '2026-11-28 08:09:59.778588') ON CONFLICT (id) DO NOTHING;
INSERT INTO "follow_ups" ("id", "lead_id", "customer_id", "service_application_id", "scheduled_date", "type", "priority", "notes", "assigned_to_id", "is_completed", "completed_at", "created_at", "updated_at") VALUES (8, 13, NULL, NULL, '2026-12-03 10:09:59.769374', 'Email', 'Medium', 'Follow up on Starlight Textiles incorporated company documents delivery.', 4, FALSE, NULL, '2026-11-28 08:09:59.778589', '2026-11-28 08:09:59.778591') ON CONFLICT (id) DO NOTHING;
INSERT INTO "follow_ups" ("id", "lead_id", "customer_id", "service_application_id", "scheduled_date", "type", "priority", "notes", "assigned_to_id", "is_completed", "completed_at", "created_at", "updated_at") VALUES (9, NULL, 14, NULL, '2026-12-04 10:09:59.769469', 'Meeting', 'Medium', 'Review DPIIT 80-IAC tax exemption presentation with GreenField founders.', 5, FALSE, NULL, '2026-11-28 08:09:59.778592', '2026-11-28 08:09:59.778593') ON CONFLICT (id) DO NOTHING;
INSERT INTO "follow_ups" ("id", "lead_id", "customer_id", "service_application_id", "scheduled_date", "type", "priority", "notes", "assigned_to_id", "is_completed", "completed_at", "created_at", "updated_at") VALUES (10, 17, NULL, NULL, '2026-12-01 10:09:59.769515', 'Call', 'High', 'Discuss venture capital fund structuring with Alok Mittal.', 6, FALSE, NULL, '2026-11-28 08:09:59.778595', '2026-11-28 08:09:59.778596') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"follow_ups"', 'id'), COALESCE((SELECT MAX(id) FROM "follow_ups"), 1));

-- Data for application_status_history (44 records)
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (1, 1, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-18 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (2, 1, 'New', 'Processing', 'Vikram Malhotra', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-20 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (3, 2, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-23 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (4, 2, 'New', 'Processing', 'Ananya Sengupta', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-25 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (5, 3, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-10-29 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (6, 3, 'New', 'Processing', 'Rahul Verma', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-10-31 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (7, 3, 'Processing', 'Completed', 'Vikram Malhotra', 'Certificate of approval received from statutory authority and delivered to client.', '2026-11-23 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (8, 4, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-03 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (9, 4, 'New', 'Processing', 'Sneha Kulkarni', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-05 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (10, 4, 'Processing', 'Completed', 'Vikram Malhotra', 'Certificate of approval received from statutory authority and delivered to client.', '2026-11-26 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (11, 5, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-16 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (12, 5, 'New', 'Processing', 'Rajesh Sharma', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-18 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (13, 6, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-20 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (14, 6, 'New', 'Processing', 'Priya Nair', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-22 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (15, 7, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-10-19 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (16, 7, 'New', 'Processing', 'Vikram Malhotra', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-10-21 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (17, 7, 'Processing', 'Completed', 'Vikram Malhotra', 'Certificate of approval received from statutory authority and delivered to client.', '2026-11-13 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (18, 8, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-13 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (19, 8, 'New', 'Processing', 'Ananya Sengupta', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-15 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (20, 9, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-08 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (21, 9, 'New', 'Processing', 'Rahul Verma', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-10 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (22, 10, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-10 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (23, 10, 'New', 'Processing', 'Sneha Kulkarni', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-12 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (24, 10, 'Processing', 'Completed', 'Vikram Malhotra', 'Certificate of approval received from statutory authority and delivered to client.', '2026-11-25 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (25, 11, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-25 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (26, 12, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-10-24 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (27, 12, 'New', 'Processing', 'Priya Nair', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-10-26 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (28, 12, 'Processing', 'Completed', 'Vikram Malhotra', 'Certificate of approval received from statutory authority and delivered to client.', '2026-11-18 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (29, 13, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-21 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (30, 13, 'New', 'Processing', 'Vikram Malhotra', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-23 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (31, 14, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-14 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (32, 14, 'New', 'Processing', 'Ananya Sengupta', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-16 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (33, 15, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-19 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (34, 15, 'New', 'Processing', 'Rahul Verma', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-21 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (35, 16, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-12 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (36, 16, 'New', 'Processing', 'Sneha Kulkarni', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-14 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (37, 17, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-06 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (38, 17, 'New', 'Processing', 'Rajesh Sharma', 'Statutory forms drafted; submitting to relevant jurisdictional portal.', '2026-11-08 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (39, 17, 'Processing', 'Completed', 'Vikram Malhotra', 'Certificate of approval received from statutory authority and delivered to client.', '2026-11-22 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (40, 18, NULL, 'New', 'Priya Nair', 'Application intake registered and initial dossier reviewed.', '2026-11-27 00:00:00') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (41, 19, NULL, 'New', 'Rajesh Sharma', 'Application created and initiated.', '2026-11-28 08:22:07.692150') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (42, 19, 'New', 'Under Review', 'Rajesh Sharma', 'Dossier approved by legal head; submitted to MCA registrar.', '2026-11-28 08:22:07.711925') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (43, 20, NULL, 'New', 'Rajesh Sharma', 'Application created and initiated.', '2026-11-28 08:23:41.957328') ON CONFLICT (id) DO NOTHING;
INSERT INTO "application_status_history" ("id", "application_id", "from_status", "to_status", "changed_by_name", "comments", "created_at") VALUES (44, 20, 'New', 'Under Review', 'Rajesh Sharma', 'Dossier approved by legal head; submitted to MCA registrar.', '2026-11-28 08:23:41.974667') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"application_status_history"', 'id'), COALESCE((SELECT MAX(id) FROM "application_status_history"), 1));

-- Data for documents (16 records)
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (1, 'DOC-0001', 'Certificate of Incorporation - NexaTech', 'Incorporation Cert', 'E:\ERP\backend\uploads\documents\DOC-0001_Certificate_of_Incorporation_-_NexaTech.pdf', 'DOC-0001_Certificate_of_Incorporation_-_NexaTech.pdf', 13312, 'application/pdf', 1, 1, 1, 'Verified', '2030-05-20', 'Document verified and archived for compliance under Incorporation Cert.', '2026-11-28 08:09:59.158321', '2026-11-28 08:09:59.158327') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (2, 'DOC-0002', 'Board Resolution for DIN Creation', 'Board Resolution', 'E:\ERP\backend\uploads\documents\DOC-0002_Board_Resolution_for_DIN_Creation.pdf', 'DOC-0002_Board_Resolution_for_DIN_Creation.pdf', 14336, 'application/pdf', 1, 1, 1, 'Verified', NULL, 'Document verified and archived for compliance under Board Resolution.', '2026-11-28 08:09:59.158331', '2026-11-28 08:09:59.158333') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (3, 'DOC-0003', 'Export Bill of Lading & Commercial Invoice', 'Application Form', 'E:\ERP\backend\uploads\documents\DOC-0003_Export_Bill_of_Lading_&_Commercial_Invoice.pdf', 'DOC-0003_Export_Bill_of_Lading_&_Commercial_Invoice.pdf', 15360, 'application/pdf', 2, 2, 1, 'Under Review', '2026-12-15', 'Document verified and archived for compliance under Application Form.', '2026-11-28 08:09:59.158336', '2026-11-28 08:09:59.158338') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (4, 'DOC-0004', 'FSSAI License Certificate - Central', 'Government Approval', 'E:\ERP\backend\uploads\documents\DOC-0004_FSSAI_License_Certificate_-_Central.pdf', 'DOC-0004_FSSAI_License_Certificate_-_Central.pdf', 16384, 'application/pdf', 3, 3, 1, 'Verified', '2027-04-10', 'Document verified and archived for compliance under Government Approval.', '2026-11-28 08:09:59.158341', '2026-11-28 08:09:59.158343') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (5, 'DOC-0005', 'Director Passport & Employment Dossier', 'Identity Proof', 'E:\ERP\backend\uploads\documents\DOC-0005_Director_Passport_&_Employment_Dossier.pdf', 'DOC-0005_Director_Passport_&_Employment_Dossier.pdf', 17408, 'application/pdf', 5, 5, 1, 'Under Verification', '2026-12-05', 'Document verified and archived for compliance under Identity Proof.', '2026-11-28 08:09:59.158346', '2026-11-28 08:09:59.158348') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (6, 'DOC-0006', 'State Pollution Control Board Consent Order', 'Government Approval', 'E:\ERP\backend\uploads\documents\DOC-0006_State_Pollution_Control_Board_Consent_Order.pdf', 'DOC-0006_State_Pollution_Control_Board_Consent_Order.pdf', 18432, 'application/pdf', 6, 6, 1, 'Verified', '2027-08-30', 'Document verified and archived for compliance under Government Approval.', '2026-11-28 08:09:59.158351', '2026-11-28 08:09:59.158354') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (7, 'DOC-0007', 'Form AOC-4 Financial Statements FY24-25', 'Government Approval', 'E:\ERP\backend\uploads\documents\DOC-0007_Form_AOC-4_Financial_Statements_FY24-25.pdf', 'DOC-0007_Form_AOC-4_Financial_Statements_FY24-25.pdf', 19456, 'application/pdf', 7, 7, 1, 'Verified', NULL, 'Document verified and archived for compliance under Government Approval.', '2026-11-28 08:09:59.158357', '2026-11-28 08:09:59.158359') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (8, 'DOC-0008', 'RBI Foreign Inward Remittance Certificate (FIRC)', 'PAN/GST Document', 'E:\ERP\backend\uploads\documents\DOC-0008_RBI_Foreign_Inward_Remittance_Certificate_(FIRC).pdf', 'DOC-0008_RBI_Foreign_Inward_Remittance_Certificate_(FIRC).pdf', 20480, 'application/pdf', 8, 8, 1, 'Verified', NULL, 'Document verified and archived for compliance under PAN/GST Document.', '2026-11-28 08:09:59.158361', '2026-11-28 08:09:59.158364') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (9, 'DOC-0009', 'Memorandum of Association (MOA) - Solaris', 'MOA/AOA', 'E:\ERP\backend\uploads\documents\DOC-0009_Memorandum_of_Association_(MOA)_-_Solaris.pdf', 'DOC-0009_Memorandum_of_Association_(MOA)_-_Solaris.pdf', 21504, 'application/pdf', 9, 9, 1, 'Verified', NULL, 'Document verified and archived for compliance under MOA/AOA.', '2026-11-28 08:09:59.158367', '2026-11-28 08:09:59.158370') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (10, 'DOC-0010', 'ICEGATE AD Code Bank Authorisation Letter', 'Application Form', 'E:\ERP\backend\uploads\documents\DOC-0010_ICEGATE_AD_Code_Bank_Authorisation_Letter.pdf', 'DOC-0010_ICEGATE_AD_Code_Bank_Authorisation_Letter.pdf', 22528, 'application/pdf', 10, 10, 1, 'Verified', '2028-01-01', 'Document verified and archived for compliance under Application Form.', '2026-11-28 08:09:59.158373', '2026-11-28 08:09:59.158375') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (11, 'DOC-0011', 'Gulf Chamber Attestation Application Copy', 'Application Form', 'E:\ERP\backend\uploads\documents\DOC-0011_Gulf_Chamber_Attestation_Application_Copy.pdf', 'DOC-0011_Gulf_Chamber_Attestation_Application_Copy.pdf', 23552, 'application/pdf', 11, 11, 1, 'Uploaded', NULL, 'Document verified and archived for compliance under Application Form.', '2026-11-28 08:09:59.158378', '2026-11-28 08:09:59.158381') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (12, 'DOC-0012', 'Supplemental LLP Partnership Agreement', 'MOA/AOA', 'E:\ERP\backend\uploads\documents\DOC-0012_Supplemental_LLP_Partnership_Agreement.pdf', 'DOC-0012_Supplemental_LLP_Partnership_Agreement.pdf', 24576, 'application/pdf', 12, 12, 1, 'Verified', NULL, 'Document verified and archived for compliance under MOA/AOA.', '2026-11-28 08:09:59.158384', '2026-11-28 08:09:59.158387') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (13, 'DOC-0013', 'Atomic Energy Regulatory Board (AERB) NOC', 'Government Approval', 'E:\ERP\backend\uploads\documents\DOC-0013_Atomic_Energy_Regulatory_Board_(AERB)_NOC.pdf', 'DOC-0013_Atomic_Energy_Regulatory_Board_(AERB)_NOC.pdf', 25600, 'application/pdf', 13, 13, 1, 'Expired', '2026-11-15', 'Document verified and archived for compliance under Government Approval.', '2026-11-28 08:09:59.158389', '2026-11-28 08:09:59.158392') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (14, 'DOC-0014', 'DPIIT Startup India Innovation Pitchdeck', 'Other', 'E:\ERP\backend\uploads\documents\DOC-0014_DPIIT_Startup_India_Innovation_Pitchdeck.pdf', 'DOC-0014_DPIIT_Startup_India_Innovation_Pitchdeck.pdf', 26624, 'application/pdf', 14, 14, 1, 'Under Verification', NULL, 'Document verified and archived for compliance under Other.', '2026-11-28 08:09:59.158395', '2026-11-28 08:09:59.158398') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (15, 'DOC-0015', 'Passport Copy Expat Director - Carlos', 'Identity Proof', 'E:\ERP\backend\uploads\documents\DOC-0015_Passport_Copy_Expat_Director_-_Carlos.pdf', 'DOC-0015_Passport_Copy_Expat_Director_-_Carlos.pdf', 27648, 'application/pdf', 18, 18, 1, 'Verified', '2029-03-25', 'Document verified and archived for compliance under Identity Proof.', '2026-11-28 08:09:59.158402', '2026-11-28 08:09:59.158405') ON CONFLICT (id) DO NOTHING;
INSERT INTO "documents" ("id", "document_code", "title", "category", "file_path", "file_name", "file_size", "mime_type", "customer_id", "application_id", "uploaded_by_id", "verification_status", "expiry_date", "notes", "created_at", "updated_at") VALUES (16, 'DOC-0016', 'Electricity Bill Utility Address Proof', 'Address Proof', 'E:\ERP\backend\uploads\documents\DOC-0016_Electricity_Bill_Utility_Address_Proof.pdf', 'DOC-0016_Electricity_Bill_Utility_Address_Proof.pdf', 28672, 'application/pdf', 4, 4, 1, 'Verified', '2027-01-01', 'Document verified and archived for compliance under Address Proof.', '2026-11-28 08:09:59.158408', '2026-11-28 08:09:59.158410') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"documents"', 'id'), COALESCE((SELECT MAX(id) FROM "documents"), 1));

-- Data for quotations (11 records)
INSERT INTO "quotations" ("id", "quotation_number", "customer_id", "lead_id", "quotation_date", "valid_until", "subtotal", "discount_amount", "gst_rate", "gst_amount", "grand_total", "status", "notes", "terms_and_conditions", "pdf_path", "created_at", "updated_at") VALUES (1, 'QT-2026-0001', 1, NULL, '2026-11-24', '2026-12-26', 52000.0, 0.0, 18.0, 9360.0, 61360.0, 'Accepted', 'Formal corporate proposal for statutory services.', 'Advance retainer of 50% payable upon acceptance.', 'E:\ERP\backend\uploads\pdfs\Quotation_QT-2026-0001.pdf', '2026-11-28 08:09:59.631020', '2026-11-28 08:09:59.661479') ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotations" ("id", "quotation_number", "customer_id", "lead_id", "quotation_date", "valid_until", "subtotal", "discount_amount", "gst_rate", "gst_amount", "grand_total", "status", "notes", "terms_and_conditions", "pdf_path", "created_at", "updated_at") VALUES (2, 'QT-2026-0002', 3, NULL, '2026-11-20', '2026-12-24', 49000.0, 0.0, 18.0, 8820.0, 57820.0, 'Sent', 'Formal corporate proposal for statutory services.', 'Advance retainer of 50% payable upon acceptance.', 'E:\ERP\backend\uploads\pdfs\Quotation_QT-2026-0002.pdf', '2026-11-28 08:09:59.662373', '2026-11-28 08:09:59.683996') ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotations" ("id", "quotation_number", "customer_id", "lead_id", "quotation_date", "valid_until", "subtotal", "discount_amount", "gst_rate", "gst_amount", "grand_total", "status", "notes", "terms_and_conditions", "pdf_path", "created_at", "updated_at") VALUES (3, 'QT-2026-0003', 5, NULL, '2026-11-16', '2026-12-22', 115000.0, 0.0, 18.0, 20700.0, 135700.0, 'Draft', 'Formal corporate proposal for statutory services.', 'Advance retainer of 50% payable upon acceptance.', 'E:\ERP\backend\uploads\pdfs\Quotation_QT-2026-0003.pdf', '2026-11-28 08:09:59.684952', '2026-11-28 08:09:59.706035') ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotations" ("id", "quotation_number", "customer_id", "lead_id", "quotation_date", "valid_until", "subtotal", "discount_amount", "gst_rate", "gst_amount", "grand_total", "status", "notes", "terms_and_conditions", "pdf_path", "created_at", "updated_at") VALUES (4, 'QT-2026-0004', 7, NULL, '2026-11-12', '2026-12-20', 30000.0, 0.0, 18.0, 5400.0, 35400.0, 'Accepted', 'Formal corporate proposal for statutory services.', 'Advance retainer of 50% payable upon acceptance.', 'E:\ERP\backend\uploads\pdfs\Quotation_QT-2026-0004.pdf', '2026-11-28 08:09:59.706905', '2026-11-28 08:09:59.727240') ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotations" ("id", "quotation_number", "customer_id", "lead_id", "quotation_date", "valid_until", "subtotal", "discount_amount", "gst_rate", "gst_amount", "grand_total", "status", "notes", "terms_and_conditions", "pdf_path", "created_at", "updated_at") VALUES (5, 'QT-2026-0005', 9, NULL, '2026-11-08', '2026-12-18', 70000.0, 0.0, 18.0, 12600.0, 82600.0, 'Sent', 'Formal corporate proposal for statutory services.', 'Advance retainer of 50% payable upon acceptance.', 'E:\ERP\backend\uploads\pdfs\Quotation_QT-2026-0005.pdf', '2026-11-28 08:09:59.727956', '2026-11-28 08:09:59.747959') ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotations" ("id", "quotation_number", "customer_id", "lead_id", "quotation_date", "valid_until", "subtotal", "discount_amount", "gst_rate", "gst_amount", "grand_total", "status", "notes", "terms_and_conditions", "pdf_path", "created_at", "updated_at") VALUES (6, 'QT-2026-0006', 11, NULL, '2026-11-04', '2026-12-16', 40000.0, 0.0, 18.0, 7200.0, 47200.0, 'Draft', 'Formal corporate proposal for statutory services.', 'Advance retainer of 50% payable upon acceptance.', 'E:\ERP\backend\uploads\pdfs\Quotation_QT-2026-0006.pdf', '2026-11-28 08:09:59.748732', '2026-11-28 08:09:59.791640') ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotations" ("id", "quotation_number", "customer_id", "lead_id", "quotation_date", "valid_until", "subtotal", "discount_amount", "gst_rate", "gst_amount", "grand_total", "status", "notes", "terms_and_conditions", "pdf_path", "created_at", "updated_at") VALUES (7, 'QT-2026-0007', 1, NULL, '2026-11-30', '2026-12-30', 65000.0, 1000.0, 18.0, 11520.0, 75520.0, 'Sent', 'Comprehensive audit verification proposal', '100% advance on signoff', 'E:\ERP\backend\uploads\pdfs\Quotation_QT-2026-0007.pdf', '2026-11-30 09:25:04.218019', '2026-11-30 09:25:04.258215') ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotations" ("id", "quotation_number", "customer_id", "lead_id", "quotation_date", "valid_until", "subtotal", "discount_amount", "gst_rate", "gst_amount", "grand_total", "status", "notes", "terms_and_conditions", "pdf_path", "created_at", "updated_at") VALUES (8, 'QT-2026-0008', 1, NULL, '2026-11-30', '2026-12-30', 65000.0, 1000.0, 18.0, 11520.0, 75520.0, 'Sent', 'Comprehensive audit verification proposal', '100% advance on signoff', 'E:\ERP\backend\uploads\pdfs\Quotation_QT-2026-0008.pdf', '2026-11-30 09:25:44.834081', '2026-11-30 09:25:44.854296') ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotations" ("id", "quotation_number", "customer_id", "lead_id", "quotation_date", "valid_until", "subtotal", "discount_amount", "gst_rate", "gst_amount", "grand_total", "status", "notes", "terms_and_conditions", "pdf_path", "created_at", "updated_at") VALUES (9, 'QT-2026-0009', 1, NULL, '2026-11-30', '2026-12-30', 65000.0, 1000.0, 18.0, 11520.0, 75520.0, 'Sent', 'Comprehensive audit verification proposal', '100% advance on signoff', 'E:\ERP\backend\uploads\pdfs\Quotation_QT-2026-0009.pdf', '2026-11-30 09:26:05.431119', '2026-11-30 09:26:05.472246') ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotations" ("id", "quotation_number", "customer_id", "lead_id", "quotation_date", "valid_until", "subtotal", "discount_amount", "gst_rate", "gst_amount", "grand_total", "status", "notes", "terms_and_conditions", "pdf_path", "created_at", "updated_at") VALUES (10, 'QT-2026-0010', 1, NULL, '2026-11-30', '2026-12-30', 65000.0, 1000.0, 18.0, 11520.0, 75520.0, 'Accepted', 'Comprehensive audit verification proposal', '100% advance on signoff', 'E:\ERP\backend\uploads\pdfs\Quotation_QT-2026-0010.pdf', '2026-11-30 09:26:53.738555', '2026-11-30 09:26:53.796577') ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotations" ("id", "quotation_number", "customer_id", "lead_id", "quotation_date", "valid_until", "subtotal", "discount_amount", "gst_rate", "gst_amount", "grand_total", "status", "notes", "terms_and_conditions", "pdf_path", "created_at", "updated_at") VALUES (11, 'QT-2026-0011', 2, NULL, '2026-11-30', '2026-12-30', 60000.0, 2000.0, 18.0, 10440.0, 68440.0, 'Accepted', 'Enterprise Logistics Regulatory Dossier Clearance', '50% advance upon contract signing', 'E:\ERP\backend\uploads\pdfs\Quotation_QT-2026-0011.pdf', '2026-11-30 09:34:09.744056', '2026-11-30 09:34:09.775101') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"quotations"', 'id'), COALESCE((SELECT MAX(id) FROM "quotations"), 1));

-- Data for quotation_items (17 records)
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (1, 1, 'Annual Compliance & Statutory Audit Support', NULL, 1, 45000.0, 2000.0, 43000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (2, 1, 'Trademark Brand Class 42 Filing', NULL, 1, 9500.0, 500.0, 9000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (3, 2, 'ISO 9001:2015 Quality Certification Audit', NULL, 1, 35000.0, 0.0, 35000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (4, 2, 'Documentation Drafting & Advisory', NULL, 1, 15000.0, 1000.0, 14000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (5, 3, 'Second Phase Expatriate Visa Processing (5 Employees)', NULL, 5, 25000.0, 10000.0, 115000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (6, 4, 'Secretarial Audit Under Section 204 of Companies Act', NULL, 1, 30000.0, 0.0, 30000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (7, 5, 'Transfer Pricing Master File Documentation', NULL, 1, 75000.0, 5000.0, 70000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (8, 6, 'Corporate Governance Audit & Independent Director Filings', NULL, 1, 40000.0, 0.0, 40000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (9, 7, 'Cross-Border Tax Advisory & Transfer Pricing Study', NULL, 1, 45000.0, 0.0, 45000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (10, 7, 'FEMA Form FC-GPR Regulatory Filing', NULL, 1, 20000.0, 0.0, 20000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (11, 8, 'Cross-Border Tax Advisory & Transfer Pricing Study', NULL, 1, 45000.0, 0.0, 45000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (12, 8, 'FEMA Form FC-GPR Regulatory Filing', NULL, 1, 20000.0, 0.0, 20000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (13, 9, 'Cross-Border Tax Advisory & Transfer Pricing Study', NULL, 1, 45000.0, 0.0, 45000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (14, 9, 'FEMA Form FC-GPR Regulatory Filing', NULL, 1, 20000.0, 0.0, 20000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (15, 10, 'Cross-Border Tax Advisory & Transfer Pricing Study', NULL, 1, 45000.0, 0.0, 45000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (16, 10, 'FEMA Form FC-GPR Regulatory Filing', NULL, 1, 20000.0, 0.0, 20000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "quotation_items" ("id", "quotation_id", "description", "service_category_id", "quantity", "unit_price", "discount", "amount") VALUES (17, 11, 'Customs Port Clearance & Bonded Warehouse License', NULL, 1, 60000.0, 0.0, 60000.0) ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"quotation_items"', 'id'), COALESCE((SELECT MAX(id) FROM "quotation_items"), 1));

-- Data for invoices (19 records)
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (1, 'INV-2026-0001', 1, 1, NULL, '2026-10-29', '2026-11-13', 25000.0, 0.0, 18.0, 0.0, 0.0, 4500.0, 4500.0, 29500.0, 29500.0, 0.0, 'Paid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0001.pdf', '2026-11-28 08:09:59.165264', '2026-11-28 08:09:59.205710') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (2, 'INV-2026-0002', 2, 2, NULL, '2026-11-08', '2026-11-23', 15500.0, 0.0, 18.0, 1395.0, 1395.0, 0.0, 2790.0, 18290.0, 9145.0, 9145.0, 'Partially Paid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0002.pdf', '2026-11-28 08:09:59.207726', '2026-11-28 08:09:59.241494') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (3, 'INV-2026-0003', 3, 3, NULL, '2026-10-31', '2026-11-15', 30000.0, 0.0, 18.0, 0.0, 0.0, 5400.0, 5400.0, 35400.0, 35400.0, 0.0, 'Paid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0003.pdf', '2026-11-28 08:09:59.242544', '2026-11-28 08:09:59.271142') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (4, 'INV-2026-0004', 4, 4, NULL, '2026-11-06', '2026-11-21', 10000.0, 0.0, 18.0, 0.0, 0.0, 1800.0, 1800.0, 11800.0, 11800.0, 0.0, 'Paid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0004.pdf', '2026-11-28 08:09:59.272049', '2026-11-28 08:09:59.299049') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (5, 'INV-2026-0005', 5, 5, NULL, '2026-11-18', '2026-12-03', 45000.0, 0.0, 18.0, 4050.0, 4050.0, 0.0, 8100.0, 53100.0, 0.0, 53100.0, 'Unpaid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0005.pdf', '2026-11-28 08:09:59.300133', '2026-11-28 08:09:59.332934') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (6, 'INV-2026-0006', 6, 6, NULL, '2026-11-13', '2026-11-28', 22500.0, 0.0, 18.0, 0.0, 0.0, 4050.0, 4050.0, 26550.0, 26550.0, 0.0, 'Paid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0006.pdf', '2026-11-28 08:09:59.333685', '2026-11-28 08:09:59.365564') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (7, 'INV-2026-0007', 7, 7, NULL, '2026-10-24', '2026-11-08', 16000.0, 0.0, 18.0, 0.0, 0.0, 2880.0, 2880.0, 18880.0, 18880.0, 0.0, 'Paid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0007.pdf', '2026-11-28 08:09:59.366433', '2026-11-28 08:09:59.394495') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (8, 'INV-2026-0008', 8, 8, NULL, '2026-10-14', '2026-10-29', 55000.0, 0.0, 18.0, 4950.0, 4950.0, 0.0, 9900.0, 64900.0, 0.0, 64900.0, 'Overdue', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0008.pdf', '2026-11-28 08:09:59.395279', '2026-11-28 08:09:59.424100') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (9, 'INV-2026-0009', 9, 9, NULL, '2026-11-14', '2026-11-29', 65000.0, 0.0, 18.0, 0.0, 0.0, 11700.0, 11700.0, 76700.0, 38350.0, 38350.0, 'Partially Paid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0009.pdf', '2026-11-28 08:09:59.424860', '2026-11-28 08:09:59.453682') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (10, 'INV-2026-0010', 10, 10, NULL, '2026-11-10', '2026-11-25', 9500.0, 0.0, 18.0, 0.0, 0.0, 1710.0, 1710.0, 11210.0, 11210.0, 0.0, 'Paid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0010.pdf', '2026-11-28 08:09:59.454483', '2026-11-28 08:09:59.483314') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (11, 'INV-2026-0011', 11, 11, NULL, '2026-11-23', '2026-12-08', 8000.0, 0.0, 18.0, 0.0, 0.0, 1440.0, 1440.0, 9440.0, 0.0, 9440.0, 'Unpaid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0011.pdf', '2026-11-28 08:09:59.484186', '2026-11-28 08:09:59.522263') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (12, 'INV-2026-0012', 12, 12, NULL, '2026-10-27', '2026-11-11', 11000.0, 0.0, 18.0, 0.0, 0.0, 1980.0, 1980.0, 12980.0, 12980.0, 0.0, 'Paid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0012.pdf', '2026-11-28 08:09:59.523662', '2026-11-28 08:09:59.560282') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (13, 'INV-2026-0013', 13, 13, NULL, '2026-11-20', '2026-12-05', 35000.0, 0.0, 18.0, 0.0, 0.0, 6300.0, 6300.0, 41300.0, 0.0, 41300.0, 'Unpaid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0013.pdf', '2026-11-28 08:09:59.561556', '2026-11-28 08:09:59.593991') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (14, 'INV-2026-0014', 14, 14, NULL, '2026-11-16', '2026-12-01', 22000.0, 0.0, 18.0, 0.0, 0.0, 3960.0, 3960.0, 25960.0, 25960.0, 0.0, 'Paid', 'Thank you for choosing BizFlow Corporate Services.', 'Payment due strictly within 15 calendar days of invoice date.', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0014.pdf', '2026-11-28 08:09:59.595647', '2026-11-28 08:09:59.634241') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (15, 'INV-2026-0015', 19, 19, NULL, '2026-11-28', '2026-12-15', 55000.0, 2000.0, 18.0, 4770.0, 4770.0, 0.0, 9540.0, 62540.0, 0.0, 62540.0, 'Unpaid', NULL, NULL, 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0015.pdf', '2026-11-28 08:22:07.730445', '2026-11-28 08:22:07.789501') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (16, 'INV-2026-0016', 1, NULL, NULL, '2026-11-28', '2026-12-15', 45000.0, 2000.0, 18.0, 0.0, 0.0, 7740.0, 7740.0, 50740.0, 0.0, 50740.0, 'Unpaid', NULL, NULL, 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0016.pdf', '2026-11-28 08:22:18.618541', '2026-11-28 08:22:18.656389') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (17, 'INV-2026-0017', 20, 20, NULL, '2026-11-28', '2026-12-15', 55000.0, 2000.0, 18.0, 4770.0, 4770.0, 0.0, 9540.0, 62540.0, 62540.0, 0.0, 'Paid', NULL, NULL, 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0017.pdf', '2026-11-28 08:23:41.993352', '2026-11-28 08:23:42.067043') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (18, 'INV-2026-0018', 1, NULL, 10, '2026-11-30', '2026-12-15', 65000.0, 1000.0, 18.0, 0.0, 0.0, 0.0, 11520.0, 75520.0, 0.0, 75520.0, 'Unpaid', 'Comprehensive audit verification proposal', '100% advance on signoff', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0018.pdf', '2026-11-30 09:26:53.795125', '2026-11-30 09:26:53.826393') ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoices" ("id", "invoice_number", "customer_id", "application_id", "quotation_id", "invoice_date", "due_date", "subtotal", "discount_amount", "gst_rate", "cgst_amount", "sgst_amount", "igst_amount", "gst_amount", "grand_total", "paid_amount", "balance_due", "status", "notes", "payment_terms", "pdf_path", "created_at", "updated_at") VALUES (19, 'INV-2026-0019', 2, NULL, 11, '2026-11-30', '2026-12-15', 60000.0, 2000.0, 18.0, 0.0, 0.0, 0.0, 10440.0, 68440.0, 0.0, 68440.0, 'Unpaid', 'Enterprise Logistics Regulatory Dossier Clearance', '50% advance upon contract signing', 'E:\ERP\backend\uploads\pdfs\Invoice_INV-2026-0019.pdf', '2026-11-30 09:34:09.774472', '2026-11-30 09:34:09.798449') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"invoices"', 'id'), COALESCE((SELECT MAX(id) FROM "invoices"), 1));

-- Data for invoice_items (31 records)
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (1, 1, 'SPICe+ Company Incorporation Professional Charges', 1, 18000.0, 0.0, 18000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (2, 1, 'MCA ROC Statutory Filing Fees Reimbursement', 1, 7000.0, 0.0, 7000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (3, 2, 'MEA Apostille Attestation & Documentation Charges', 1, 12000.0, 1000.0, 11000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (4, 2, 'Embassy Stamping Fee Reimbursement', 1, 4500.0, 0.0, 4500.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (5, 3, 'Central FSSAI Licensing Regulatory Advisory', 1, 22000.0, 0.0, 22000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (6, 3, 'Mandatory Testing & Inspection Statutory Fee', 1, 8000.0, 0.0, 8000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (7, 4, 'Multi-State GST Registrations (3 States)', 3, 3500.0, 500.0, 10000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (8, 5, 'Employment Visa Filing & Legal Retainer', 1, 35000.0, 2000.0, 33000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (9, 5, 'FRRO Biometrics & Registration Fee', 1, 12000.0, 0.0, 12000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (10, 6, 'Pollution Control Board Consent to Operate (CTO)', 1, 16000.0, 0.0, 16000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (11, 6, 'Environmental Audit & Site Survey Fee', 1, 6500.0, 0.0, 6500.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (12, 7, 'ROC Annual Filing Financial Package FY25', 1, 14000.0, 1000.0, 13000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (13, 7, 'MCA21 System Challan Fee', 1, 3000.0, 0.0, 3000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (14, 8, 'FDI FC-GPR Reporting Advisory & Form Filing', 1, 48000.0, 3000.0, 45000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (15, 8, 'RBI Late Submission Fee Contingency', 1, 10000.0, 0.0, 10000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (16, 9, 'German Subsidiary Formation & FEMA Structuring', 1, 55000.0, 5000.0, 50000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (17, 9, 'Incorporation Stamp Duty & Name Reservation', 1, 15000.0, 0.0, 15000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (18, 10, 'ICEGATE Registration & Bank AD Code Linking', 1, 9500.0, 0.0, 9500.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (19, 11, 'GCC Chamber Legalization Processing Fee', 1, 8000.0, 0.0, 8000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (20, 12, 'Supplementary LLP Agreement Drafting & Notarization', 1, 12000.0, 1000.0, 11000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (21, 13, 'Radiation Safety & Medical Diagnostic Permitting', 1, 28000.0, 2000.0, 26000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (22, 13, 'State Medical Council Statutory Challan', 1, 9000.0, 0.0, 9000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (23, 14, 'Startup India DPIIT Recognition Filing Retainer', 1, 24000.0, 2000.0, 22000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (24, 15, 'Aerospace Entity Advisory & SPICe+ Incorporation', 1, 45000.0, 0.0, 45000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (25, 15, 'Government MCA Challan Reimbursement', 1, 10000.0, 0.0, 10000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (26, 16, 'Aerospace Entity Advisory', 1, 45000.0, 0.0, 45000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (27, 17, 'Aerospace Entity Advisory & SPICe+ Incorporation', 1, 45000.0, 0.0, 45000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (28, 17, 'Government MCA Challan Reimbursement', 1, 10000.0, 0.0, 10000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (29, 18, 'Cross-Border Tax Advisory & Transfer Pricing Study', 1, 45000.0, 0.0, 45000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (30, 18, 'FEMA Form FC-GPR Regulatory Filing', 1, 20000.0, 0.0, 20000.0) ON CONFLICT (id) DO NOTHING;
INSERT INTO "invoice_items" ("id", "invoice_id", "description", "quantity", "unit_price", "discount", "amount") VALUES (31, 19, 'Customs Port Clearance & Bonded Warehouse License', 1, 60000.0, 0.0, 60000.0) ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"invoice_items"', 'id'), COALESCE((SELECT MAX(id) FROM "invoice_items"), 1));

-- Data for payments (11 records)
INSERT INTO "payments" ("id", "payment_number", "invoice_id", "customer_id", "amount", "payment_date", "payment_method", "transaction_reference", "notes", "created_at", "updated_at") VALUES (1, 'PAY-2026-0001', 1, 1, 29500.0, '2026-11-01', 'RTGS', 'UTR-HDFC0001982736', 'Automated electronic bank settlement confirmed.', '2026-11-28 08:09:59.210512', '2026-11-28 08:09:59.210516') ON CONFLICT (id) DO NOTHING;
INSERT INTO "payments" ("id", "payment_number", "invoice_id", "customer_id", "amount", "payment_date", "payment_method", "transaction_reference", "notes", "created_at", "updated_at") VALUES (2, 'PAY-2026-0002', 2, 2, 9145.0, '2026-11-11', 'Bank Transfer / NEFT', 'UTR-HDFC0002982736', 'Automated electronic bank settlement confirmed.', '2026-11-28 08:09:59.244669', '2026-11-28 08:09:59.244674') ON CONFLICT (id) DO NOTHING;
INSERT INTO "payments" ("id", "payment_number", "invoice_id", "customer_id", "amount", "payment_date", "payment_method", "transaction_reference", "notes", "created_at", "updated_at") VALUES (3, 'PAY-2026-0003', 3, 3, 35400.0, '2026-11-03', 'RTGS', 'UTR-HDFC0003982736', 'Automated electronic bank settlement confirmed.', '2026-11-28 08:09:59.274007', '2026-11-28 08:09:59.274010') ON CONFLICT (id) DO NOTHING;
INSERT INTO "payments" ("id", "payment_number", "invoice_id", "customer_id", "amount", "payment_date", "payment_method", "transaction_reference", "notes", "created_at", "updated_at") VALUES (4, 'PAY-2026-0004', 4, 4, 11800.0, '2026-11-09', 'Bank Transfer / NEFT', 'UTR-HDFC0004982736', 'Automated electronic bank settlement confirmed.', '2026-11-28 08:09:59.302712', '2026-11-28 08:09:59.302717') ON CONFLICT (id) DO NOTHING;
INSERT INTO "payments" ("id", "payment_number", "invoice_id", "customer_id", "amount", "payment_date", "payment_method", "transaction_reference", "notes", "created_at", "updated_at") VALUES (5, 'PAY-2026-0006', 6, 6, 26550.0, '2026-11-16', 'Bank Transfer / NEFT', 'UTR-HDFC0006982736', 'Automated electronic bank settlement confirmed.', '2026-11-28 08:09:59.368300', '2026-11-28 08:09:59.368305') ON CONFLICT (id) DO NOTHING;
INSERT INTO "payments" ("id", "payment_number", "invoice_id", "customer_id", "amount", "payment_date", "payment_method", "transaction_reference", "notes", "created_at", "updated_at") VALUES (6, 'PAY-2026-0007', 7, 7, 18880.0, '2026-10-27', 'RTGS', 'UTR-HDFC0007982736', 'Automated electronic bank settlement confirmed.', '2026-11-28 08:09:59.397265', '2026-11-28 08:09:59.397268') ON CONFLICT (id) DO NOTHING;
INSERT INTO "payments" ("id", "payment_number", "invoice_id", "customer_id", "amount", "payment_date", "payment_method", "transaction_reference", "notes", "created_at", "updated_at") VALUES (7, 'PAY-2026-0009', 9, 9, 38350.0, '2026-11-17', 'RTGS', 'UTR-HDFC0009982736', 'Automated electronic bank settlement confirmed.', '2026-11-28 08:09:59.455821', '2026-11-28 08:09:59.455824') ON CONFLICT (id) DO NOTHING;
INSERT INTO "payments" ("id", "payment_number", "invoice_id", "customer_id", "amount", "payment_date", "payment_method", "transaction_reference", "notes", "created_at", "updated_at") VALUES (8, 'PAY-2026-0010', 10, 10, 11210.0, '2026-11-13', 'Bank Transfer / NEFT', 'UTR-HDFC0010982736', 'Automated electronic bank settlement confirmed.', '2026-11-28 08:09:59.485977', '2026-11-28 08:09:59.485983') ON CONFLICT (id) DO NOTHING;
INSERT INTO "payments" ("id", "payment_number", "invoice_id", "customer_id", "amount", "payment_date", "payment_method", "transaction_reference", "notes", "created_at", "updated_at") VALUES (9, 'PAY-2026-0012', 12, 12, 12980.0, '2026-10-30', 'Bank Transfer / NEFT', 'UTR-HDFC0012982736', 'Automated electronic bank settlement confirmed.', '2026-11-28 08:09:59.563439', '2026-11-28 08:09:59.563442') ON CONFLICT (id) DO NOTHING;
INSERT INTO "payments" ("id", "payment_number", "invoice_id", "customer_id", "amount", "payment_date", "payment_method", "transaction_reference", "notes", "created_at", "updated_at") VALUES (10, 'PAY-2026-0014', 14, 14, 25960.0, '2026-11-19', 'Bank Transfer / NEFT', 'UTR-HDFC0014982736', 'Automated electronic bank settlement confirmed.', '2026-11-28 08:09:59.639426', '2026-11-28 08:09:59.639430') ON CONFLICT (id) DO NOTHING;
INSERT INTO "payments" ("id", "payment_number", "invoice_id", "customer_id", "amount", "payment_date", "payment_method", "transaction_reference", "notes", "created_at", "updated_at") VALUES (11, 'PAY-2026-0011', 17, 20, 62540.0, '2026-11-28', 'Bank Transfer / NEFT', 'UTR-HDFC8899771122', 'Full settlement received via NEFT.', '2026-11-28 08:23:42.068634', '2026-11-28 08:23:42.068639') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"payments"', 'id'), COALESCE((SELECT MAX(id) FROM "payments"), 1));

-- Data for expenses (14 records)
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (1, 'EXP-2026-0001', 'Government Fees / Challan', 14500.0, '2026-11-26', 'MCA ROC SPICe+ and Name Reservation Challan payments', 'Bank Transfer', 'Ministry of Corporate Affairs', NULL, '2026-11-28 08:09:59.773037', '2026-11-28 08:09:59.773041') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (2, 'EXP-2026-0002', 'Office Rent', 85000.0, '2026-11-13', 'Monthly corporate office lease - Lower Parel Tower B', 'Bank Transfer', 'Peninsula Real Estate Holdings', NULL, '2026-11-28 08:09:59.773043', '2026-11-28 08:09:59.773045') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (3, 'EXP-2026-0003', 'Salaries', 245000.0, '2026-11-03', 'Operations & Legal Associate team payroll for current cycle', 'Bank Transfer', 'Internal Staff Payroll', NULL, '2026-11-28 08:09:59.773046', '2026-11-28 08:09:59.773048') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (4, 'EXP-2026-0004', 'Software Subscriptions', 12500.0, '2026-11-20', 'MCA21 V3 Digital Signature token software & cloud storage', 'Company Card', 'eMudhra & AWS Cloud', NULL, '2026-11-28 08:09:59.773049', '2026-11-28 08:09:59.773051') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (5, 'EXP-2026-0005', 'Legal & Professional', 35000.0, '2026-11-16', 'Retainer for Senior Counsel high court appearance & trademark clearance', 'Bank Transfer', 'V. K. Mehta & Associates', NULL, '2026-11-28 08:09:59.773052', '2026-11-28 08:09:59.773054') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (6, 'EXP-2026-0006', 'Government Fees / Challan', 8000.0, '2026-11-23', 'FSSAI Central authority application fee deposit', 'UPI', 'Food Safety and Standards Authority of India', NULL, '2026-11-28 08:09:59.773055', '2026-11-28 08:09:59.773057') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (7, 'EXP-2026-0007', 'Marketing', 28000.0, '2026-11-10', 'Corporate LinkedIn ads & business directory listings', 'Company Card', 'LinkedIn Marketing Solutions', NULL, '2026-11-28 08:09:59.773058', '2026-11-28 08:09:59.773060') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (8, 'EXP-2026-0008', 'Utilities', 9400.0, '2026-11-18', 'Electricity, water, and dedicated fiber broadband', 'Bank Transfer', 'Tata Power & Airtel Enterprise', NULL, '2026-11-28 08:09:59.773061', '2026-11-28 08:09:59.773062') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (9, 'EXP-2026-0009', 'Travel & Conveyance', 11200.0, '2026-11-24', 'PRO executive travel to Mantralaya and ROC offices', 'Petty Cash', 'PRO Operations Expense', NULL, '2026-11-28 08:09:59.773064', '2026-11-28 08:09:59.773065') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (10, 'EXP-2026-0010', 'Office Supplies', 6800.0, '2026-11-21', 'Stationery, legal bond paper, and laser printing toner', 'UPI', 'Express Office Mart', NULL, '2026-11-28 08:09:59.773067', '2026-11-28 08:09:59.773068') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (11, 'EXP-2026-0011', 'Government Fees / Challan', 9500.0, '2026-11-08', 'Trademark Registry Application Class 35 & 42 fees', 'Bank Transfer', 'Controller General of Patents & Trademarks', NULL, '2026-11-28 08:09:59.773070', '2026-11-28 08:09:59.773071') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (12, 'EXP-2026-0012', 'Miscellaneous', 4500.0, '2026-11-14', 'Courier and expedited document dispatch to overseas embassies', 'UPI', 'DHL Express India', NULL, '2026-11-28 08:09:59.773073', '2026-11-28 08:09:59.773074') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (13, 'EXP-2026-0013', 'Software Subscriptions', 7800.0, '2026-11-06', 'Tally Prime ERP multi-user cloud subscription', 'Bank Transfer', 'Tally Solutions Pvt Ltd', NULL, '2026-11-28 08:09:59.773076', '2026-11-28 08:09:59.773077') ON CONFLICT (id) DO NOTHING;
INSERT INTO "expenses" ("id", "expense_number", "category", "amount", "expense_date", "description", "payment_method", "vendor_name", "receipt_path", "created_at", "updated_at") VALUES (14, 'EXP-2026-0014', 'Legal & Professional', 18000.0, '2026-11-17', 'Chartered Accountant statutory certification fees for foreign remittance', 'Bank Transfer', 'Desai & Singhania CAs', NULL, '2026-11-28 08:09:59.773078', '2026-11-28 08:09:59.773080') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"expenses"', 'id'), COALESCE((SELECT MAX(id) FROM "expenses"), 1));

-- Data for tasks (6 records)
INSERT INTO "tasks" ("id", "title", "description", "priority", "status", "due_date", "assigned_to_id", "related_application_id", "created_at", "updated_at") VALUES (1, 'Prepare SPICe+ Part B Incorporation Form', 'Complete director details, MOA/AOA tagging for NexaTech.', 'High', 'In Progress', '2026-11-30 08:09:59.769587', 2, 1, '2026-11-28 08:09:59.788251', '2026-11-28 08:09:59.788255') ON CONFLICT (id) DO NOTHING;
INSERT INTO "tasks" ("id", "title", "description", "priority", "status", "due_date", "assigned_to_id", "related_application_id", "created_at", "updated_at") VALUES (2, 'Verify MEA Apostille Stamp Authenticity', 'Check barcode verification on MEA e-Sanad portal.', 'Urgent', 'Completed', '2026-11-29 08:09:59.769731', 3, 2, '2026-11-28 08:09:59.788258', '2026-11-28 08:36:23.424176') ON CONFLICT (id) DO NOTHING;
INSERT INTO "tasks" ("id", "title", "description", "priority", "status", "due_date", "assigned_to_id", "related_application_id", "created_at", "updated_at") VALUES (3, 'Draft Form FC-GPR for Foreign Equity Inflow', 'Coordinate with AD Category-1 bank for Foreign Inward Remittance Certificate.', 'High', 'In Progress', '2026-12-02 08:09:59.769853', 4, 8, '2026-11-28 08:09:59.788261', '2026-11-28 08:09:59.788262') ON CONFLICT (id) DO NOTHING;
INSERT INTO "tasks" ("id", "title", "description", "priority", "status", "due_date", "assigned_to_id", "related_application_id", "created_at", "updated_at") VALUES (4, 'Perform DIN KYC for 4 Expat Directors', 'Collect apostilled passport copies and verify OTP.', 'Medium', 'Pending', '2026-12-03 08:09:59.769912', 5, 17, '2026-11-28 08:09:59.788264', '2026-11-28 08:09:59.788265') ON CONFLICT (id) DO NOTHING;
INSERT INTO "tasks" ("id", "title", "description", "priority", "status", "due_date", "assigned_to_id", "related_application_id", "created_at", "updated_at") VALUES (5, 'Dispatch Original FSSAI Certificate to Hyderabad', 'Package via insured DTDC courier and update tracking.', 'Low', 'Completed', '2026-11-26 08:09:59.770010', 6, 3, '2026-11-28 08:09:59.788267', '2026-11-28 08:09:59.788268') ON CONFLICT (id) DO NOTHING;
INSERT INTO "tasks" ("id", "title", "description", "priority", "status", "due_date", "assigned_to_id", "related_application_id", "created_at", "updated_at") VALUES (6, 'Review Central Pollution Board Compliance Norms', 'Verify effluent treatment report before filing CTO renewal.', 'High', 'In Progress', '2026-12-01 08:09:59.770076', 2, 6, '2026-11-28 08:09:59.788270', '2026-11-28 08:09:59.788271') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"tasks"', 'id'), COALESCE((SELECT MAX(id) FROM "tasks"), 1));

-- Data for notifications (10 records)
INSERT INTO "notifications" ("id", "user_id", "title", "message", "type", "link_url", "is_read", "created_at") VALUES (1, 1, 'New Lead Assignment', 'Lead ''Arjun Nair (Kavach Defense Systems)'' assigned for Corporate Advisory.', 'Lead', '/crm/leads', FALSE, '2026-11-28 07:09:59.770161') ON CONFLICT (id) DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "title", "message", "type", "link_url", "is_read", "created_at") VALUES (2, 1, 'Document Expiry Warning', 'AERB Diagnostic Radiation Clearance for PrimeCare Diagnostics has expired.', 'Document', '/documents', FALSE, '2026-11-28 07:09:59.770264') ON CONFLICT (id) DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "title", "message", "type", "link_url", "is_read", "created_at") VALUES (3, 2, 'Service Application Ready for Approval', 'Application APP-2026-0005 (Vayu Robotics Expat Visa) is waiting for final sign-off.', 'Application', '/services/applications', FALSE, '2026-11-28 04:09:59.770318') ON CONFLICT (id) DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "title", "message", "type", "link_url", "is_read", "created_at") VALUES (4, 5, 'Payment Received', 'Received payment ₹24,000 via RTGS for Invoice INV-2026-0014.', 'Payment', '/finance/payments', FALSE, '2026-11-27 19:09:59.770382') ON CONFLICT (id) DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "title", "message", "type", "link_url", "is_read", "created_at") VALUES (5, 3, 'Upcoming Filing Deadline', 'Annual ROC Filing for Crimson Media is due in 5 days.', 'Deadline', '/services/applications', FALSE, '2026-11-28 01:09:59.770424') ON CONFLICT (id) DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "title", "message", "type", "link_url", "is_read", "created_at") VALUES (6, 1, 'Document Expiry Alert', 'Director Passport for Vayu Robotics expires in 7 days.', 'Document', '/documents', FALSE, '2026-11-28 07:09:59.770470') ON CONFLICT (id) DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "title", "message", "type", "link_url", "is_read", "created_at") VALUES (7, 1, 'Service Application Assigned', 'You have been assigned application APP-2026-0021 for Test New Application.', 'Application', '/services/applications/22', FALSE, '2026-11-30 10:36:25.075098') ON CONFLICT (id) DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "title", "message", "type", "link_url", "is_read", "created_at") VALUES (8, 1, 'Service Application Assigned', 'You have been assigned application APP-2026-0022 for Test Second Application.', 'Application', '/services/applications/23', FALSE, '2026-11-30 10:38:14.231234') ON CONFLICT (id) DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "title", "message", "type", "link_url", "is_read", "created_at") VALUES (9, 1, 'Service Application Assigned', 'You have been assigned application APP-2026-0021 for Private Limited Company SPICe+ Setup.', 'Application', '/services/applications/24', FALSE, '2026-11-30 10:46:55.768652') ON CONFLICT (id) DO NOTHING;
INSERT INTO "notifications" ("id", "user_id", "title", "message", "type", "link_url", "is_read", "created_at") VALUES (10, 1, 'Application Status Updated: Under Review', 'Application APP-2026-0021 updated to Under Review. Client PAN and Aadhaar documents verified by compliance associate', 'Application', '/services/applications/24', FALSE, '2026-11-30 10:46:55.805731') ON CONFLICT (id) DO NOTHING;
SELECT setval(pg_get_serial_sequence('"notifications"', 'id'), COALESCE((SELECT MAX(id) FROM "notifications"), 1));

COMMIT;
