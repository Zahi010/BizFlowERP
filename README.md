# BIZFLOW – Corporate Services Management ERP

> Modern, enterprise-grade ERP + CRM platform tailored for corporate services management, regulatory filings, company formation, and client accounting in India.

---

## 1. Project Overview

**BIZFLOW** is a functional ERP + CRM prototype designed for corporate service providers, law practices, and corporate consultancy firms operating in India. It manages the complete client journey:
- Prospective inquiries (**CRM Leads** with Kanban and Table views)
- Client onboarding & KYC (**Customers** 360° Profile)
- Automated task and consultation scheduling (**Follow-ups**)
- Regulatory filings and statutory cases (**Service Management** with status timeline)
- Document vault with expiry tracking (**Document Management** backed by **Supabase Storage**)
- GST billing & PDF generation (**Finance**: Quotations, Tax Invoices, Payments, Expenses, **Indian FY Profit & Loss**)
- Staff provisioning, freeze/delete & Role-Based Access Control (**Employee Management & RBAC**)
- Dedicated **Client Self-Service Portal** (admin Create/Revoke/Restore portal access, case milestones, KYC upload, PDF downloads, UTR submission, notifications, password change)
- Real-time business intelligence (**Interactive Reports & Analytics**)
- Cross-system search (**Global Search `Ctrl+K`**) & In-app notifications

---

## 2. Technology Stack

- **Frontend**:
  - React 18 / 19
  - TypeScript
  - Vite
  - Tailwind CSS v4
  - Lucide React (Enterprise iconography)
  - Recharts (Analytics and data visualizations)
  - Axios (HTTP client with JWT interceptor)

- **Backend**:
  - Python 3.13
  - FastAPI
  - SQLAlchemy 2.x
  - Pydantic v2
  - PostgreSQL 18 (with SQLite fallback)
  - ReportLab (Automated publication-grade PDF invoice & quotation generator)
  - Python-Jose & Passlib / Bcrypt (JWT authentication)

---

## 3. Demo Credentials

The platform includes demo accounts across all 5 enterprise roles under **Explore Demo Environment** on the login screen.

| Role | Name | Email | Password | Primary Permissions |
|---|---|---|---|---|
| **Administrator** | Rajesh Sharma | `admin@bizflow.in` | `admin123` | Full enterprise control, staff freeze/delete & settings |
| **Manager** | Vikram Malhotra | `vikram.m@bizflow.in` | `admin123` | Case review, client management & Profit & Loss view |
| **Accountant** | Rahul Verma | `rahul.v@bizflow.in` | `admin123` | Invoicing, collections, expenses & Profit & Loss |
| **Consultant** | Ananya Sengupta | `ananya.s@bizflow.in` | `admin123` | Strictly scoped to own assigned leads, cases, docs & finance |
| **Client** | Aravind Swaminathan | `aravind@nexatech.co.in` | `client123` | Isolated Client Self-Service Portal (milestones, vault, UTR, password change) |

---

## 4. Setup & Running Instructions

### Prerequisites
- Python 3.11+
- Node.js 18+
- PostgreSQL 18 (Local database `bizflow_db` on port 5432)

### Starting with One Click (Windows)
Double click `start_servers.bat` in the root folder.

### Manual Backend Launch
```bash
cd backend
# Activate virtual environment
venv\Scripts\activate

# Install dependencies (if not already installed)
pip install -r requirements.txt

# Seed realistic Indian corporate services sample data
python seed.py

# Run FastAPI backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```
- API Base: `http://127.0.0.1:8000`
- Interactive Swagger API Docs: `http://127.0.0.1:8000/docs`

### Manual Frontend Launch
```bash
cd frontend
npm install
npm run dev -- --host 127.0.0.1 --port 5173
```
- Web Application: `http://127.0.0.1:5173`

---

## 5. System Architecture & Features

```
               ┌────────────────────────────────────────────────────────┐
               │         React 18 + TypeScript (Tailwind CSS v4)        │
               │  - Dashboard  - CRM Leads & Customers  - Services      │
               │  - Documents  - Finance (Invoices/GST)  - Reports      │
               └───────────────────────────┬────────────────────────────┘
                                           │ HTTP + JWT (Axios)
                                           ▼
               ┌────────────────────────────────────────────────────────┐
               │                  FastAPI Backend Server                │
               │  - Auth (JWT/Bcrypt)       - Dashboard Analytics API   │
               │  - CRM Router              - Service Management Router │
               │  - Document Vault Router   - Finance & PDF Generator   │
               │  - Employee & RBAC Router  - Global Search Router      │
               └───────────────────────────┬────────────────────────────┘
                                           │ SQLAlchemy 2.x
                                           ▼
               ┌────────────────────────────────────────────────────────┐
               │             PostgreSQL 18 ("bizflow_db")               │
               │  17 Normalized Tables, Foreign Keys, Audit History     │
               └────────────────────────────────────────────────────────┘
```

### Key Modules Implemented

1. **Enterprise Dashboard**:
   - Dynamic KPIs: Total clients, active leads, applications in processing, completed deliveries, net realized revenue, and outstanding receivables.
   - Financial performance chart (monthly revenue collections vs expenses).
   - Application status distribution donut chart.
   - Recent bank settlements and client onboarding tables.
   - Pending operational tasks with 1-click status toggles.

2. **CRM Module**:
   - **Leads**: Filter by stage (New, Contacted, Interested, Proposal Sent, Converted, Lost). Switch between Table view and Kanban board view. 1-click lead conversion directly into a Customer account.
   - **Customers**: Searchable client directory, filterable by customer type (Corporate, SME, Individual). 360° Customer Profile drawer displaying associated service cases, KYC documents, invoices, and ledger.
   - **Follow-ups**: Actionable consultation scheduling, reminders, priority markers, and completion tracking.

3. **Service Management Module**:
   - Configurable service categories (Company Formation, Business Registration, Visa Processing, Licence Renewal, Document Clearing, Government Documentation, Business Consultancy).
   - Application management with status transitions (New, Documents Pending, Under Review, Processing, Waiting for Approval, Completed, Rejected, Cancelled).
   - Detailed milestone audit trail logging who changed the status, date/time, and remarks.

4. **Document Management**:
   - Multipart file upload with type (.pdf, .jpg, .png, .docx, .xlsx) and size validation (up to 15MB).
   - Verification status lifecycle (Uploaded, Under Verification, Verified, Rejected, Expired).
   - Expiry dates and proactive alert banners for expiring/expired licenses.
   - Direct secure document download (`/api/documents/{id}/download`).

5. **Finance & GST Billing**:
   - **Quotations**: Line items, quantity, unit rate, discounts, and GST calculation. Automated ReportLab PDF generator (`/api/finance/quotations/{id}/pdf`).
   - **Tax Invoices**: Unique invoice numbering (`INV-2026-xxxx`), place of supply determination (CGST/SGST vs IGST), balance due tracking, and professional downloadable PDF tax invoices (`/api/finance/invoices/{id}/pdf`).
   - **Payments**: Settlement recording (NEFT, RTGS, UPI, Cheque), updating invoice balance and automatically marking invoices as Partially Paid or Paid.
   - **Expenses**: Tracking statutory fees, office leases, IT subscriptions, with category breakdown.

6. **Employee & Role-Based Access Control**:
   - Employee records, departments, designations, active case allocations.
   - Enterprise role hierarchy (Super Admin, Administrator, Manager, Employee, Accountant).
   - Operational task manager.

7. **Reports & Analytics**:
   - Lead conversion funnel, service category distribution, associate workload allocation, and receivables aging buckets (0-30, 31-60, 60+ days).
   - 1-click CSV export for offline analysis.

8. **Global Search**:
   - System-wide search modal accessible anywhere via `Ctrl + K`.
