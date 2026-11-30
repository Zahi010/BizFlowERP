-- BIZFLOW ERP — SPRINT 1 MIGRATION: 001_enable_supabase_rls.sql
-- Enables Row Level Security (RLS) on all 19 public database tables.
-- Grants full operational access to service_role and postgres roles.
-- Implements default-deny for anonymous (anon) role.
-- Implements tenant/ownership-scoped policies for authenticated users.

BEGIN;

-- ==========================================================
-- 1. ROLES TABLE
-- ==========================================================
ALTER TABLE public.roles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_roles" ON public.roles;
DROP POLICY IF EXISTS "postgres_all_roles" ON public.roles;
DROP POLICY IF EXISTS "authenticated_select_roles" ON public.roles;

CREATE POLICY "service_role_all_roles" ON public.roles FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_roles" ON public.roles FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_roles" ON public.roles FOR SELECT TO authenticated USING (true);

-- ==========================================================
-- 2. USERS TABLE
-- ==========================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_users" ON public.users;
DROP POLICY IF EXISTS "postgres_all_users" ON public.users;
DROP POLICY IF EXISTS "authenticated_select_users" ON public.users;

CREATE POLICY "service_role_all_users" ON public.users FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_users" ON public.users FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_users" ON public.users FOR SELECT TO authenticated USING (email = auth.email() OR id::text = auth.uid()::text);

-- ==========================================================
-- 3. EMPLOYEES TABLE
-- ==========================================================
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_employees" ON public.employees;
DROP POLICY IF EXISTS "postgres_all_employees" ON public.employees;
DROP POLICY IF EXISTS "authenticated_select_employees" ON public.employees;

CREATE POLICY "service_role_all_employees" ON public.employees FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_employees" ON public.employees FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_employees" ON public.employees FOR SELECT TO authenticated USING (true);

-- ==========================================================
-- 4. COMPANY_SETTINGS TABLE
-- ==========================================================
ALTER TABLE public.company_settings ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_company_settings" ON public.company_settings;
DROP POLICY IF EXISTS "postgres_all_company_settings" ON public.company_settings;
DROP POLICY IF EXISTS "authenticated_select_company_settings" ON public.company_settings;

CREATE POLICY "service_role_all_company_settings" ON public.company_settings FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_company_settings" ON public.company_settings FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_company_settings" ON public.company_settings FOR SELECT TO authenticated USING (true);

-- ==========================================================
-- 5. SERVICE_CATEGORIES TABLE
-- ==========================================================
ALTER TABLE public.service_categories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_service_categories" ON public.service_categories;
DROP POLICY IF EXISTS "postgres_all_service_categories" ON public.service_categories;
DROP POLICY IF EXISTS "authenticated_select_service_categories" ON public.service_categories;

CREATE POLICY "service_role_all_service_categories" ON public.service_categories FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_service_categories" ON public.service_categories FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_service_categories" ON public.service_categories FOR SELECT TO authenticated USING (is_active = true);

-- ==========================================================
-- 6. CUSTOMERS TABLE
-- ==========================================================
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_customers" ON public.customers;
DROP POLICY IF EXISTS "postgres_all_customers" ON public.customers;
DROP POLICY IF EXISTS "authenticated_select_customers" ON public.customers;

CREATE POLICY "service_role_all_customers" ON public.customers FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_customers" ON public.customers FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_customers" ON public.customers FOR SELECT TO authenticated 
USING (email = auth.email() OR EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text));

-- ==========================================================
-- 7. LEADS TABLE
-- ==========================================================
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_leads" ON public.leads;
DROP POLICY IF EXISTS "postgres_all_leads" ON public.leads;
DROP POLICY IF EXISTS "authenticated_select_leads" ON public.leads;

CREATE POLICY "service_role_all_leads" ON public.leads FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_leads" ON public.leads FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_leads" ON public.leads FOR SELECT TO authenticated 
USING (EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text));

-- ==========================================================
-- 8. FOLLOW_UPS TABLE
-- ==========================================================
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_follow_ups" ON public.follow_ups;
DROP POLICY IF EXISTS "postgres_all_follow_ups" ON public.follow_ups;
DROP POLICY IF EXISTS "authenticated_select_follow_ups" ON public.follow_ups;

CREATE POLICY "service_role_all_follow_ups" ON public.follow_ups FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_follow_ups" ON public.follow_ups FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_follow_ups" ON public.follow_ups FOR SELECT TO authenticated 
USING (EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text));

-- ==========================================================
-- 9. SERVICE_APPLICATIONS TABLE
-- ==========================================================
ALTER TABLE public.service_applications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_service_applications" ON public.service_applications;
DROP POLICY IF EXISTS "postgres_all_service_applications" ON public.service_applications;
DROP POLICY IF EXISTS "authenticated_select_service_applications" ON public.service_applications;

CREATE POLICY "service_role_all_service_applications" ON public.service_applications FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_service_applications" ON public.service_applications FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_service_applications" ON public.service_applications FOR SELECT TO authenticated 
USING (
    EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text) 
    OR customer_id IN (SELECT id FROM public.customers WHERE email = auth.email())
);

-- ==========================================================
-- 10. APPLICATION_STATUS_HISTORY TABLE
-- ==========================================================
ALTER TABLE public.application_status_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_app_history" ON public.application_status_history;
DROP POLICY IF EXISTS "postgres_all_app_history" ON public.application_status_history;
DROP POLICY IF EXISTS "authenticated_select_app_history" ON public.application_status_history;

CREATE POLICY "service_role_all_app_history" ON public.application_status_history FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_app_history" ON public.application_status_history FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_app_history" ON public.application_status_history FOR SELECT TO authenticated 
USING (
    EXISTS (
        SELECT 1 FROM public.service_applications sa 
        WHERE sa.id = application_status_history.application_id 
        AND (
            EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text) 
            OR sa.customer_id IN (SELECT id FROM public.customers WHERE email = auth.email())
        )
    )
);

-- ==========================================================
-- 11. DOCUMENTS TABLE
-- ==========================================================
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_documents" ON public.documents;
DROP POLICY IF EXISTS "postgres_all_documents" ON public.documents;
DROP POLICY IF EXISTS "authenticated_select_documents" ON public.documents;

CREATE POLICY "service_role_all_documents" ON public.documents FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_documents" ON public.documents FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_documents" ON public.documents FOR SELECT TO authenticated 
USING (
    uploaded_by_id::text = auth.uid()::text
    OR EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text)
    OR customer_id IN (SELECT id FROM public.customers WHERE email = auth.email())
);

-- ==========================================================
-- 12. QUOTATIONS TABLE
-- ==========================================================
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_quotations" ON public.quotations;
DROP POLICY IF EXISTS "postgres_all_quotations" ON public.quotations;
DROP POLICY IF EXISTS "authenticated_select_quotations" ON public.quotations;

CREATE POLICY "service_role_all_quotations" ON public.quotations FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_quotations" ON public.quotations FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_quotations" ON public.quotations FOR SELECT TO authenticated 
USING (
    EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text)
    OR customer_id IN (SELECT id FROM public.customers WHERE email = auth.email())
);

-- ==========================================================
-- 13. QUOTATION_ITEMS TABLE
-- ==========================================================
ALTER TABLE public.quotation_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_quotation_items" ON public.quotation_items;
DROP POLICY IF EXISTS "postgres_all_quotation_items" ON public.quotation_items;
DROP POLICY IF EXISTS "authenticated_select_quotation_items" ON public.quotation_items;

CREATE POLICY "service_role_all_quotation_items" ON public.quotation_items FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_quotation_items" ON public.quotation_items FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_quotation_items" ON public.quotation_items FOR SELECT TO authenticated 
USING (
    EXISTS (
        SELECT 1 FROM public.quotations q 
        WHERE q.id = quotation_items.quotation_id 
        AND (
            EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text)
            OR q.customer_id IN (SELECT id FROM public.customers WHERE email = auth.email())
        )
    )
);

-- ==========================================================
-- 14. INVOICES TABLE
-- ==========================================================
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_invoices" ON public.invoices;
DROP POLICY IF EXISTS "postgres_all_invoices" ON public.invoices;
DROP POLICY IF EXISTS "authenticated_select_invoices" ON public.invoices;

CREATE POLICY "service_role_all_invoices" ON public.invoices FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_invoices" ON public.invoices FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_invoices" ON public.invoices FOR SELECT TO authenticated 
USING (
    EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text)
    OR customer_id IN (SELECT id FROM public.customers WHERE email = auth.email())
);

-- ==========================================================
-- 15. INVOICE_ITEMS TABLE
-- ==========================================================
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_invoice_items" ON public.invoice_items;
DROP POLICY IF EXISTS "postgres_all_invoice_items" ON public.invoice_items;
DROP POLICY IF EXISTS "authenticated_select_invoice_items" ON public.invoice_items;

CREATE POLICY "service_role_all_invoice_items" ON public.invoice_items FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_invoice_items" ON public.invoice_items FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_invoice_items" ON public.invoice_items FOR SELECT TO authenticated 
USING (
    EXISTS (
        SELECT 1 FROM public.invoices inv 
        WHERE inv.id = invoice_items.invoice_id 
        AND (
            EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text)
            OR inv.customer_id IN (SELECT id FROM public.customers WHERE email = auth.email())
        )
    )
);

-- ==========================================================
-- 16. PAYMENTS TABLE
-- ==========================================================
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_payments" ON public.payments;
DROP POLICY IF EXISTS "postgres_all_payments" ON public.payments;
DROP POLICY IF EXISTS "authenticated_select_payments" ON public.payments;

CREATE POLICY "service_role_all_payments" ON public.payments FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_payments" ON public.payments FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_payments" ON public.payments FOR SELECT TO authenticated 
USING (
    EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text)
    OR customer_id IN (SELECT id FROM public.customers WHERE email = auth.email())
);

-- ==========================================================
-- 17. EXPENSES TABLE
-- ==========================================================
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_expenses" ON public.expenses;
DROP POLICY IF EXISTS "postgres_all_expenses" ON public.expenses;
DROP POLICY IF EXISTS "authenticated_select_expenses" ON public.expenses;

CREATE POLICY "service_role_all_expenses" ON public.expenses FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_expenses" ON public.expenses FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_expenses" ON public.expenses FOR SELECT TO authenticated 
USING (EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text));

-- ==========================================================
-- 18. TASKS TABLE
-- ==========================================================
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_tasks" ON public.tasks;
DROP POLICY IF EXISTS "postgres_all_tasks" ON public.tasks;
DROP POLICY IF EXISTS "authenticated_select_tasks" ON public.tasks;

CREATE POLICY "service_role_all_tasks" ON public.tasks FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_tasks" ON public.tasks FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_tasks" ON public.tasks FOR SELECT TO authenticated 
USING (
    EXISTS (SELECT 1 FROM public.employees WHERE user_id::text = auth.uid()::text)
);

-- ==========================================================
-- 19. NOTIFICATIONS TABLE
-- ==========================================================
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "service_role_all_notifications" ON public.notifications;
DROP POLICY IF EXISTS "postgres_all_notifications" ON public.notifications;
DROP POLICY IF EXISTS "authenticated_select_notifications" ON public.notifications;

CREATE POLICY "service_role_all_notifications" ON public.notifications FOR ALL TO service_role USING (true) WITH CHECK (true);
CREATE POLICY "postgres_all_notifications" ON public.notifications FOR ALL TO postgres USING (true) WITH CHECK (true);
CREATE POLICY "authenticated_select_notifications" ON public.notifications FOR ALL TO authenticated 
USING (user_id::text = auth.uid()::text);

COMMIT;
