import os
import json
import urllib.request
import urllib.error
import psycopg2
from dotenv import load_dotenv

BASE_URL = "http://127.0.0.1:8000"

def run_tests():
    print("=" * 75)
    print("BIZFLOW ERP — SPRINT 2 FINANCIAL CORRECTIONS & RBAC TEST SUITE")
    print("=" * 75)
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

    def http_req(url, method="GET", data=None, token=None):
        headers = {}
        if token:
            headers["Authorization"] = f"Bearer {token}"
        body_bytes = None
        if data is not None:
            headers["Content-Type"] = "application/json"
            body_bytes = json.dumps(data).encode("utf-8")
        req = urllib.request.Request(url, data=body_bytes, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req) as resp:
                raw = resp.read()
                try:
                    return resp.status, json.loads(raw.decode("utf-8"))
                except Exception:
                    return resp.status, raw
        except urllib.error.HTTPError as e:
            raw = e.read()
            try:
                return e.code, json.loads(raw.decode("utf-8"))
            except Exception:
                return e.code, raw

    # =========================================================================
    # PART 1: LOGIN ACROSS ALL 5 ROLES
    # =========================================================================
    print("\n>>> 1. AUTHENTICATING ALL 5 ROLES...")
    def login(email):
        s, b = http_req(f"{BASE_URL}/api/auth/login", method="POST", data={"email": email, "password": "admin123"})
        if s == 200:
            return b["access_token"]
        return None

    tokens = {
        "Super Admin": login("admin@bizflow.in"),
        "Administrator": login("priya.nair@bizflow.in"),
        "Manager": login("vikram.m@bizflow.in"),
        "Accountant": login("rahul.v@bizflow.in"),
        "Employee": login("ananya.s@bizflow.in")
    }

    for role, t in tokens.items():
        assert_test(f"Login successful for role: {role}", t is not None)

    # =========================================================================
    # PART 2: INDIAN FINANCIAL YEAR BOUNDARY & CALCULATION TESTS
    # =========================================================================
    print("\n>>> 2. TESTING INDIAN FINANCIAL YEAR CALCULATIONS...")
    
    # 2.1 FY2025-26 exact boundaries in Profit & Loss
    s, pl_25_26 = http_req(f"{BASE_URL}/api/finance/profit-and-loss?period=FY2025-26", token=tokens["Super Admin"])
    assert_test("P&L endpoint accessible for FY2025-26 (200 OK)", s == 200, f"Got {s}")
    assert_test("FY2025-26 start_date is exactly 2025-04-01", pl_25_26.get("start_date") == "2025-04-01", f"Got {pl_25_26.get('start_date')}")
    assert_test("FY2025-26 end_date is exactly 2026-03-31", pl_25_26.get("end_date") == "2026-03-31", f"Got {pl_25_26.get('end_date')}")
    assert_test("FY2025-26 gross revenue accurately reflects period (0.00 in test DB)", pl_25_26["summary"]["gross_revenue"] == 0.0, f"Got {pl_25_26['summary']['gross_revenue']}")

    # 2.2 FY2026-27 exact boundaries in Profit & Loss
    s, pl_26_27 = http_req(f"{BASE_URL}/api/finance/profit-and-loss?period=FY2026-27", token=tokens["Super Admin"])
    assert_test("P&L endpoint accessible for FY2026-27 (200 OK)", s == 200, f"Got {s}")
    assert_test("FY2026-27 start_date is exactly 2026-04-01", pl_26_27.get("start_date") == "2026-04-01", f"Got {pl_26_27.get('start_date')}")
    assert_test("FY2026-27 end_date is exactly 2027-03-31", pl_26_27.get("end_date") == "2027-03-31", f"Got {pl_26_27.get('end_date')}")
    assert_test("FY2026-27 revenue captures October/November 2026 payments (₹282,315.00)", pl_26_27["summary"]["gross_revenue"] == 282315.0, f"Got {pl_26_27['summary']['gross_revenue']}")
    assert_test("FY2026-27 expenses captures October/November 2026 outlays (₹495,200.00)", pl_26_27["summary"]["total_expenses"] == 495200.0, f"Got {pl_26_27['summary']['total_expenses']}")

    # 2.3 Arbitrary FY pattern test (e.g. FY2024-25)
    s, pl_24_25 = http_req(f"{BASE_URL}/api/finance/profit-and-loss?period=FY2024-25", token=tokens["Super Admin"])
    assert_test("Generic FY pattern FY2024-25 maps to 2024-04-01 -> 2025-03-31", pl_24_25.get("start_date") == "2024-04-01" and pl_24_25.get("end_date") == "2025-03-31")

    # 2.4 Dashboard Stats FY2025-26 vs FY2026-27
    s, dash_25_26 = http_req(f"{BASE_URL}/api/dashboard/stats?period=FY2025-26", token=tokens["Super Admin"])
    assert_test("Dashboard stats accessible for FY2025-26 (200 OK)", s == 200, f"Got {s}")
    assert_test("Dashboard FY2025-26 revenue is 0.00 (strictly bounded)", dash_25_26["kpis"]["total_revenue"] == 0.0, f"Got {dash_25_26['kpis']['total_revenue']}")

    s, dash_26_27 = http_req(f"{BASE_URL}/api/dashboard/stats?period=FY2026-27", token=tokens["Super Admin"])
    assert_test("Dashboard stats accessible for FY2026-27 (200 OK)", s == 200, f"Got {s}")
    assert_test("Dashboard FY2026-27 revenue is ₹282,315.00", dash_26_27["kpis"]["total_revenue"] == 282315.0, f"Got {dash_26_27['kpis']['total_revenue']}")
    assert_test("Dashboard FY2026-27 expenses is ₹495,200.00", dash_26_27["kpis"]["total_expenses"] == 495200.0, f"Got {dash_26_27['kpis']['total_expenses']}")

    # =========================================================================
    # PART 3: ROLE-BASED ACCESS CONTROL (RBAC) ON FINANCIAL ROUTES
    # =========================================================================
    print("\n>>> 3. TESTING RBAC ON FINANCIAL MUTATIONS & REPORTS...")

    # 3.1 GET /api/finance/profit-and-loss
    # Allowed: Super Admin, Administrator, Manager, Accountant
    # Forbidden: Employee
    for role in ["Super Admin", "Administrator", "Manager", "Accountant"]:
        s, _ = http_req(f"{BASE_URL}/api/finance/profit-and-loss", token=tokens[role])
        assert_test(f"P&L view permitted for {role} (200 OK)", s == 200, f"Got {s}")

    s, _ = http_req(f"{BASE_URL}/api/finance/profit-and-loss", token=tokens["Employee"])
    assert_test("P&L view FORBIDDEN for Employee (403 Forbidden)", s == 403, f"Got {s}")

    # 3.2 POST /api/finance/invoices (Create Invoice)
    # Allowed: Super Admin, Administrator, Accountant
    # Forbidden: Manager, Employee
    dummy_invoice_payload = {
        "customer_id": 1,
        "items": [{"description": "Audit Test Item", "quantity": 1, "unit_price": 5000.0, "discount": 0.0}],
        "gst_rate": 18.0
    }
    s, _ = http_req(f"{BASE_URL}/api/finance/invoices", method="POST", data=dummy_invoice_payload, token=tokens["Employee"])
    assert_test("Create invoice FORBIDDEN for Employee (403 Forbidden)", s == 403, f"Got {s}")

    s, _ = http_req(f"{BASE_URL}/api/finance/invoices", method="POST", data=dummy_invoice_payload, token=tokens["Manager"])
    assert_test("Create invoice FORBIDDEN for Manager (403 Forbidden)", s == 403, f"Got {s}")

    # 3.3 POST /api/finance/payments (Record Payment)
    # Allowed: Super Admin, Administrator, Accountant
    # Forbidden: Manager, Employee
    dummy_payment_payload = {
        "invoice_id": 1,
        "amount": 1000.0,
        "payment_method": "Bank Transfer"
    }
    s, _ = http_req(f"{BASE_URL}/api/finance/payments", method="POST", data=dummy_payment_payload, token=tokens["Employee"])
    assert_test("Record payment FORBIDDEN for Employee (403 Forbidden)", s == 403, f"Got {s}")

    s, _ = http_req(f"{BASE_URL}/api/finance/payments", method="POST", data=dummy_payment_payload, token=tokens["Manager"])
    assert_test("Record payment FORBIDDEN for Manager (403 Forbidden)", s == 403, f"Got {s}")

    # 3.4 POST /api/finance/expenses (Create Expense)
    # Allowed: Super Admin, Administrator, Manager, Accountant
    # Forbidden: Employee
    dummy_expense_payload = {
        "category": "Office Supplies",
        "amount": 250.0,
        "description": "Test RBAC Expense"
    }
    s, _ = http_req(f"{BASE_URL}/api/finance/expenses", method="POST", data=dummy_expense_payload, token=tokens["Employee"])
    assert_test("Create expense FORBIDDEN for Employee (403 Forbidden)", s == 403, f"Got {s}")

    # 3.5 DELETE /api/finance/expenses/999999
    # Allowed: Super Admin, Administrator, Accountant
    # Forbidden: Manager, Employee
    s, _ = http_req(f"{BASE_URL}/api/finance/expenses/999999", method="DELETE", token=tokens["Employee"])
    assert_test("Delete expense FORBIDDEN for Employee (403 Forbidden)", s == 403, f"Got {s}")

    s, _ = http_req(f"{BASE_URL}/api/finance/expenses/999999", method="DELETE", token=tokens["Manager"])
    assert_test("Delete expense FORBIDDEN for Manager (403 Forbidden)", s == 403, f"Got {s}")

    # 3.6 POST /api/finance/quotations/1/convert-to-invoice
    # Allowed: Super Admin, Administrator, Accountant
    # Forbidden: Manager, Employee
    s, _ = http_req(f"{BASE_URL}/api/finance/quotations/1/convert-to-invoice", method="POST", token=tokens["Employee"])
    assert_test("Convert quotation FORBIDDEN for Employee (403 Forbidden)", s == 403, f"Got {s}")

    s, _ = http_req(f"{BASE_URL}/api/finance/quotations/1/convert-to-invoice", method="POST", token=tokens["Manager"])
    assert_test("Convert quotation FORBIDDEN for Manager (403 Forbidden)", s == 403, f"Got {s}")

    # =========================================================================
    # PART 4: DATA INTEGRITY & DATABASE RECORD VERIFICATION
    # =========================================================================
    print("\n>>> 4. VERIFYING DATABASE RECORD INTEGRITY...")
    load_dotenv(r"E:\ERP\.env")
    conn = psycopg2.connect(os.getenv("DATABASE_URL"))
    cur = conn.cursor()

    cur.execute("SELECT count(*), coalesce(sum(grand_total), 0.0), coalesce(sum(paid_amount), 0.0), coalesce(sum(balance_due), 0.0) FROM invoices;")
    inv_count, inv_total, inv_paid, inv_bal = cur.fetchone()
    assert_test("Invoices record count preserved (19 records)", inv_count == 19, f"Got {inv_count}")
    assert_test("Invoices total billed preserved (₹755,790.00)", round(inv_total, 2) == 755790.0, f"Got {inv_total}")
    assert_test("Invoices balance due preserved (₹473,475.00)", round(inv_bal, 2) == 473475.0, f"Got {inv_bal}")

    cur.execute("SELECT count(*), coalesce(sum(amount), 0.0) FROM payments;")
    pay_count, pay_total = cur.fetchone()
    assert_test("Payments count preserved (11 records)", pay_count == 11, f"Got {pay_count}")
    assert_test("Payments total collections preserved (₹282,315.00)", round(pay_total, 2) == 282315.0, f"Got {pay_total}")

    cur.execute("SELECT count(*), coalesce(sum(amount), 0.0) FROM expenses;")
    exp_count, exp_total = cur.fetchone()
    assert_test("Expenses count preserved (14 records)", exp_count == 14, f"Got {exp_count}")
    assert_test("Expenses total outlays preserved (₹495,200.00)", round(exp_total, 2) == 495200.0, f"Got {exp_total}")

    cur.close()
    conn.close()

    print("\n" + "=" * 75)
    print(f"SPRINT 2 TEST SUITE COMPLETE: {passed}/{total} TESTS PASSED ({(passed/total)*100:.1f}%)")
    print("=" * 75)
    return passed == total

if __name__ == "__main__":
    success = run_tests()
    exit(0 if success else 1)
