import os
import json
import urllib.request
import urllib.error
import psycopg2
from dotenv import load_dotenv

BASE_URL = "http://127.0.0.1:8000"

def run_tests():
    print("=" * 70)
    print("BIZFLOW ERP — SPRINT 1 SECURITY TEST SUITE")
    print("=" * 70)
    passed = 0
    total = 0

    def assert_test(name, condition, details=""):
        nonlocal passed, total
        total += 1
        if condition:
            passed += 1
            print(f" [PASS] {name}")
        else:
            print(f" [FAIL] {name} - {details}")

    # =========================================================================
    # PART 1: DATABASE ROW-LEVEL SECURITY (RLS) AUDIT
    # =========================================================================
    print("\n>>> 1. AUDITING SUPABASE DATABASE RLS STATUS (ALL 19 TABLES)...")
    load_dotenv(r"E:\ERP\.env")
    conn = psycopg2.connect(os.getenv("DATABASE_URL"))
    cur = conn.cursor()

    cur.execute("""
        SELECT 
            c.relname,
            c.relrowsecurity,
            COUNT(p.policyname) as policy_count
        FROM pg_class c
        JOIN pg_namespace n ON n.oid = c.relnamespace
        LEFT JOIN pg_policies p ON p.schemaname = 'public' AND p.tablename = c.relname
        WHERE n.nspname = 'public' AND c.relkind = 'r'
        GROUP BY c.relname, c.relrowsecurity
        ORDER BY c.relname;
    """)
    db_tables = cur.fetchall()
    
    assert_test("Total public tables count equals 19", len(db_tables) == 19, f"Got {len(db_tables)}")
    
    all_rls_enabled = all(t[1] is True for t in db_tables)
    assert_test("All 19 public tables have Row-Level Security ENABLED", all_rls_enabled)

    all_have_policies = all(t[2] >= 3 for t in db_tables)
    assert_test("All 19 tables have active RLS policies (min 3 per table)", all_have_policies)

    cur.close()
    conn.close()

    # =========================================================================
    # PART 2: AUTHENTICATION HELPER & TOKENS
    # =========================================================================
    print("\n>>> 2. OBTAINING TEST USER TOKENS VIA LOGIN...")
    def get_token(email, password="admin123"):
        data = json.dumps({"email": email, "password": password}).encode("utf-8")
        req = urllib.request.Request(f"{BASE_URL}/api/auth/login", data=data, headers={"Content-Type": "application/json"}, method="POST")
        try:
            with urllib.request.urlopen(req) as resp:
                res = json.loads(resp.read().decode("utf-8"))
                return res["access_token"]
        except Exception as e:
            print(f"Login failed for {email}: {e}")
            return None

    admin_token = get_token("admin@bizflow.in", "admin123")
    accountant_token = get_token("rahul.v@bizflow.in", "admin123")
    employee_token = get_token("ananya.s@bizflow.in", "admin123")

    assert_test("Super Admin login successful", admin_token is not None)
    assert_test("Accountant login successful", accountant_token is not None)
    assert_test("Employee login successful", employee_token is not None)

    # Test login failure with wrong password
    data_bad = json.dumps({"email": "admin@bizflow.in", "password": "wrongpassword"}).encode("utf-8")
    req_bad = urllib.request.Request(f"{BASE_URL}/api/auth/login", data=data_bad, headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req_bad) as resp:
            bad_login_status = resp.status
    except urllib.error.HTTPError as e:
        bad_login_status = e.code
    assert_test("Login with bad password rejected with 401", bad_login_status == 401, f"Got {bad_login_status}")

    # =========================================================================
    # PART 3: SECURED DOWNLOAD ROUTES (DOCUMENTS, INVOICES, QUOTATIONS)
    # =========================================================================
    print("\n>>> 3. TESTING DOWNLOAD ROUTES SECURITY...")

    def test_http(url, headers=None, expected_status=200):
        req = urllib.request.Request(url, headers=headers or {})
        try:
            with urllib.request.urlopen(req) as resp:
                body = resp.read()
                return resp.status, body
        except urllib.error.HTTPError as e:
            return e.code, e.read()

    # 3.1 Unauthenticated requests MUST be rejected with 401
    status, _ = test_http(f"{BASE_URL}/api/documents/1/download")
    assert_test("Unauthenticated document download rejected with 401", status == 401, f"Got {status}")

    status, _ = test_http(f"{BASE_URL}/api/finance/invoices/1/pdf")
    assert_test("Unauthenticated invoice PDF download rejected with 401", status == 401, f"Got {status}")

    status, _ = test_http(f"{BASE_URL}/api/finance/quotations/1/pdf")
    assert_test("Unauthenticated quotation PDF download rejected with 401", status == 401, f"Got {status}")

    # 3.2 Forged/Invalid JWT token MUST be rejected with 401
    forged_headers = {"Authorization": "Bearer forged.invalid.token"}
    status, _ = test_http(f"{BASE_URL}/api/documents/1/download", headers=forged_headers)
    assert_test("Forged token document download rejected with 401", status == 401, f"Got {status}")

    status, _ = test_http(f"{BASE_URL}/api/finance/invoices/1/pdf", headers=forged_headers)
    assert_test("Forged token invoice download rejected with 401", status == 401, f"Got {status}")

    status, _ = test_http(f"{BASE_URL}/api/finance/quotations/1/pdf", headers=forged_headers)
    assert_test("Forged token quotation download rejected with 401", status == 401, f"Got {status}")

    # 3.3 Non-existent IDs MUST return 404 (with valid auth)
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    status, _ = test_http(f"{BASE_URL}/api/documents/999999/download", headers=admin_headers)
    assert_test("Non-existent document ID returns 404 with auth", status == 404, f"Got {status}")

    status, _ = test_http(f"{BASE_URL}/api/finance/invoices/999999/pdf", headers=admin_headers)
    assert_test("Non-existent invoice ID returns 404 with auth", status == 404, f"Got {status}")

    status, _ = test_http(f"{BASE_URL}/api/finance/quotations/999999/pdf", headers=admin_headers)
    assert_test("Non-existent quotation ID returns 404 with auth", status == 404, f"Got {status}")

    # 3.4 Authorized Super Admin download MUST succeed with 200
    status, body = test_http(f"{BASE_URL}/api/documents/1/download", headers=admin_headers)
    assert_test("Super Admin can download document (200 OK)", status == 200 and len(body) > 100, f"Got {status}, size {len(body)}")

    status, body = test_http(f"{BASE_URL}/api/finance/invoices/1/pdf", headers=admin_headers)
    assert_test("Super Admin can download invoice PDF (200 OK)", status == 200 and body.startswith(b"%PDF"), f"Got {status}")

    status, body = test_http(f"{BASE_URL}/api/finance/quotations/1/pdf", headers=admin_headers)
    assert_test("Super Admin can download quotation PDF (200 OK)", status == 200 and body.startswith(b"%PDF"), f"Got {status}")

    # 3.5 Authorized Query Parameter ?token= MUST succeed
    status, body = test_http(f"{BASE_URL}/api/documents/1/download?token={admin_token}")
    assert_test("Document download via ?token= query param succeeds (200 OK)", status == 200 and len(body) > 100, f"Got {status}")

    status, body = test_http(f"{BASE_URL}/api/finance/invoices/1/pdf?token={admin_token}")
    assert_test("Invoice PDF download via ?token= query param succeeds (200 OK)", status == 200 and body.startswith(b"%PDF"), f"Got {status}")

    status, body = test_http(f"{BASE_URL}/api/finance/quotations/1/pdf?token={admin_token}")
    assert_test("Quotation PDF download via ?token= query param succeeds (200 OK)", status == 200 and body.startswith(b"%PDF"), f"Got {status}")

    # 3.6 Role-based permissions: Accountant
    accountant_headers = {"Authorization": f"Bearer {accountant_token}"}
    status, body = test_http(f"{BASE_URL}/api/finance/invoices/1/pdf", headers=accountant_headers)
    assert_test("Accountant can download invoice PDF (200 OK)", status == 200 and body.startswith(b"%PDF"), f"Got {status}")

    status, body = test_http(f"{BASE_URL}/api/finance/quotations/1/pdf", headers=accountant_headers)
    assert_test("Accountant can download quotation PDF (200 OK)", status == 200 and body.startswith(b"%PDF"), f"Got {status}")

    # 3.7 Role-based permissions: Employee restrictions
    # An Employee should be forbidden from downloading an invoice/quotation not assigned to their case/lead
    employee_headers = {"Authorization": f"Bearer {employee_token}"}
    status, _ = test_http(f"{BASE_URL}/api/finance/invoices/1/pdf", headers=employee_headers)
    # Check if invoice 1 is unassigned to this employee
    assert_test("Unassigned employee restricted from unauthorized invoice PDF (403 Forbidden)", status == 403, f"Got {status}")

    status, _ = test_http(f"{BASE_URL}/api/finance/quotations/1/pdf", headers=employee_headers)
    assert_test("Unassigned employee restricted from unauthorized quotation PDF (403 Forbidden)", status == 403, f"Got {status}")

    # =========================================================================
    # PART 4: PRODUCTION DEMO SWITCHING PROTECTION
    # =========================================================================
    print("\n>>> 4. TESTING DEMO USER SWITCHING HARDENING (PRODUCTION MODE)...")
    
    # 4.1 In default/production mode, switch-demo MUST return 403 Forbidden
    req_switch = urllib.request.Request(f"{BASE_URL}/api/auth/switch-demo/1", data=b"{}", headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req_switch) as resp:
            switch_status = resp.status
    except urllib.error.HTTPError as e:
        switch_status = e.code
    assert_test("switch-demo endpoint disabled in production (403 Forbidden)", switch_status == 403, f"Got {switch_status}")

    # 4.2 In default/production mode, demo-users MUST return empty list []
    req_demos = urllib.request.Request(f"{BASE_URL}/api/auth/demo-users")
    with urllib.request.urlopen(req_demos) as resp:
        demo_users_data = json.loads(resp.read().decode("utf-8"))
    assert_test("demo-users list hidden in production (returns empty list [])", demo_users_data == [], f"Got {demo_users_data}")

    # =========================================================================
    # PART 5: VERIFYING LEGITIMATE OPERATIONS REMAIN FULLY OPERATIONAL
    # =========================================================================
    print("\n>>> 5. VERIFYING LEGITIMATE OPERATIONS REMAIN OPERATIONAL...")
    endpoints = [
        ("/api/dashboard/stats", "Dashboard stats"),
        ("/api/crm/leads", "CRM Leads list"),
        ("/api/crm/customers", "CRM Customers list"),
        ("/api/services/applications", "Service Applications list"),
        ("/api/finance/invoices", "Invoices list"),
        ("/api/finance/quotations", "Quotations list"),
        ("/api/finance/payments", "Payments list"),
        ("/api/finance/expenses", "Expenses list"),
        ("/api/documents", "Documents list"),
        ("/api/employees", "Employees list"),
        ("/api/notifications", "Notifications list"),
        ("/api/settings/company", "Company settings")
    ]
    for ep, label in endpoints:
        status, _ = test_http(f"{BASE_URL}{ep}", headers=admin_headers)
        assert_test(f"Legitimate endpoint operational: {label} (200 OK)", status == 200, f"Got {status}")

    print("\n" + "=" * 70)
    print(f"TEST SUITE COMPLETE: {passed}/{total} TESTS PASSED ({(passed/total)*100:.1f}%)")
    print("=" * 70)
    return passed == total

if __name__ == "__main__":
    success = run_tests()
    exit(0 if success else 1)
