import urllib.request
import urllib.error
import json
import sys
import urllib.parse

BASE_URL = "http://127.0.0.1:8000"

def get_auth_token(email="admin@bizflow.in", password="admin123"):
    url = f"{BASE_URL}/api/auth/login"
    data = json.dumps({"email": email, "password": password}).encode("utf-8")
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"}, method="POST")
    try:
        with urllib.request.urlopen(req) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            return body.get("access_token")
    except Exception as e:
        print(f"Failed to log in: {e}")
        return None

def api_call(path, method="GET", data=None, token=None):
    headers = {"Content-Type": "application/json"}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    url = f"{BASE_URL}{path}"
    req = urllib.request.Request(url, headers=headers, method=method)
    if data is not None:
        req.data = json.dumps(data).encode("utf-8")
    try:
        with urllib.request.urlopen(req) as resp:
            body = resp.read().decode("utf-8")
            return resp.status, json.loads(body) if body else {}
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8")
        try:
            res = json.loads(body)
        except Exception:
            res = body
        return e.code, res
    except Exception as e:
        return 500, str(e)

def run_verification():
    print("==================================================")
    print("BIZFLOW PHASE B & C COMPREHENSIVE VERIFICATION")
    print("==================================================")

    # 1. Test Security: Verify unauthenticated request rejection (401)
    status, res = api_call("/api/dashboard/stats", "GET")
    print(f"1. Unauthenticated GET /api/dashboard/stats -> Status: {status} (Expected: 401)")
    assert status == 401, f"Security violation! Expected 401, got {status}"

    # 2. Login as Super Admin
    token = get_auth_token()
    assert token is not None, "Failed to authenticate Super Admin"
    print("2. Super Admin authenticated successfully. JWT obtained.")

    # 3. Test Dashboard Date Filtering (Phase B)
    for period in ["This Month", "Last Quarter", "FY2025-26"]:
        encoded = urllib.parse.quote(period)
        st, data = api_call(f"/api/dashboard/stats?period={encoded}", "GET", token=token)
        rev = data.get("kpis", {}).get("total_revenue", 0)
        exp = data.get("kpis", {}).get("total_expenses", 0)
        chart_len = len(data.get("revenue_chart", []))
        print(f"3. Dashboard filter '{period}' -> Status: {st}, Revenue: ₹{rev:,.2f}, Expenses: ₹{exp:,.2f}, Chart points: {chart_len}")
        assert st == 200, f"Dashboard failed for period {period}"

    # 4. Test Reports & Analytics Date Filtering (Phase B)
    for period in ["This Month", "Last Quarter", "FY2025-26"]:
        encoded = urllib.parse.quote(period)
        st, r_data = api_call(f"/api/reports/analytics?period={encoded}", "GET", token=token)
        growth_points = len(r_data.get("customer_growth", []))
        conv_rate = r_data.get("conversion_rate", 0)
        print(f"4. Reports analytics filter '{period}' -> Status: {st}, Conversion Rate: {conv_rate}%, Growth buckets: {growth_points}")
        assert st == 200 and growth_points > 0, f"Reports failed for period {period}"

    # 5. Test Quotation Lifecycle & Conversion (Phase C)
    q_payload = {
        "customer_id": 2,
        "quotation_date": "2026-11-30",
        "valid_until": "2026-12-30",
        "gst_rate": 18,
        "discount_amount": 2000,
        "status": "Sent",
        "notes": "Enterprise Logistics Regulatory Dossier Clearance",
        "terms_and_conditions": "50% advance upon contract signing",
        "items": [
            {
                "description": "Customs Port Clearance & Bonded Warehouse License",
                "quantity": 1,
                "unit_price": 60000.0,
                "discount": 0.0
            }
        ]
    }
    st, q_res = api_call("/api/finance/quotations", "POST", q_payload, token=token)
    print(f"5. Create Quotation -> Status: {st}, Quotation #: {q_res.get('quotation_number')}, Total: ₹{q_res.get('grand_total')}")
    assert st == 200 and "id" in q_res, "Failed to create quotation"
    q_id = q_res["id"]

    # Download Quotation PDF
    pdf_req = urllib.request.Request(f"{BASE_URL}/api/finance/quotations/{q_id}/pdf")
    with urllib.request.urlopen(pdf_req) as pdf_resp:
        pdf_bytes = len(pdf_resp.read())
        print(f"   Download Quotation PDF -> Status: {pdf_resp.status}, Size: {pdf_bytes} bytes")
        assert pdf_resp.status == 200 and pdf_bytes > 1000, "Invalid quotation PDF"

    # Convert to Invoice
    st, conv_res = api_call(f"/api/finance/quotations/{q_id}/convert-to-invoice", "POST", token=token)
    print(f"   Convert Quotation to Invoice -> Status: {st}, Invoice #: {conv_res.get('invoice_number')}, Balance Due: ₹{conv_res.get('balance_due')}")
    assert st == 200 and "id" in conv_res, "Failed to convert quotation to invoice"
    inv_id = conv_res["id"]

    # Download Converted Invoice PDF
    inv_pdf_req = urllib.request.Request(f"{BASE_URL}/api/finance/invoices/{inv_id}/pdf")
    with urllib.request.urlopen(inv_pdf_req) as inv_pdf_resp:
        inv_pdf_bytes = len(inv_pdf_resp.read())
        print(f"   Download Invoice PDF -> Status: {inv_pdf_resp.status}, Size: {inv_pdf_bytes} bytes")
        assert inv_pdf_resp.status == 200 and inv_pdf_bytes > 1000, "Invalid invoice PDF"

    # Clean up converted invoice and quotation
    st, _ = api_call(f"/api/finance/invoices/{inv_id}", "DELETE", token=token)
    print(f"   Delete Invoice {inv_id} -> Status: {st}")
    st, _ = api_call(f"/api/finance/quotations/{q_id}", "DELETE", token=token)
    print(f"   Delete Quotation {q_id} -> Status: {st}")

    # 6. Test Customer Safeguard Constraint (Phase C)
    st, del_cust_res = api_call("/api/crm/customers/1", "DELETE", token=token)
    print(f"6. Customer Deletion Safeguard (Customer 1 with active cases) -> Status: {st} (Expected: 400)")
    assert st == 400, f"Expected 400 safeguard error, got {st}: {del_cust_res}"
    print(f"   Safeguard message: {del_cust_res.get('detail')}")

    # 7. Test RBAC Permissions on Employees & Staff (Phase B)
    st, demo_users = api_call("/api/auth/demo-users", "GET")
    emp_user = next((u for u in demo_users if u["role"] == "Employee"), None)
    if emp_user:
        st, emp_token_data = api_call(f"/api/auth/switch-demo/{emp_user['id']}", "POST")
        emp_token = emp_token_data.get("access_token")
        # Employee attempts to create new staff member -> Should be rejected 403 Forbidden
        st, rbac_res = api_call("/api/employees", "POST", {
            "first_name": "Unauthorized",
            "last_name": "Staff",
            "email": "hack.staff@bizflow.in",
            "phone": "+91 99999 00000",
            "department": "Operations",
            "designation": "Associate"
        }, token=emp_token)
        print(f"7. Employee RBAC Check: POST /api/employees -> Status: {st} (Expected: 403 Forbidden)")
        assert st == 403, f"RBAC failed! Expected 403 Forbidden, got {st}"

    # 8. Test Profit & Loss Statement (P&L) API
    for period in ["This Month", "Last Quarter", "FY2025-26"]:
        encoded = urllib.parse.quote(period)
        st, pl_data = api_call(f"/api/finance/profit-and-loss?period={encoded}", "GET", token=token)
        print(f"8. P&L Statement filter '{period}' -> Status: {st}")
        assert st == 200, f"P&L failed for period {period}"
        summary = pl_data.get("summary", {})
        gross_rev = summary.get("gross_revenue", 0)
        direct_costs = summary.get("cost_of_services", 0)
        opex = summary.get("operating_expenses", 0)
        net_prof = summary.get("net_profit", 0)
        rev_breakdown = pl_data.get("revenue_breakdown", [])
        opex_breakdown = pl_data.get("operating_expenses_breakdown", [])
        print(f"   Revenue: ₹{gross_rev:,.2f}, Direct Costs: ₹{direct_costs:,.2f}, OPEX: ₹{opex:,.2f}, Net Profit: ₹{net_prof:,.2f}")
        print(f"   Revenue Categories: {len(rev_breakdown)}, OPEX Categories: {len(opex_breakdown)}, Trend: {len(pl_data.get('monthly_trend', []))} months")
        assert "gross_revenue" in summary and "net_profit" in summary, "Invalid P&L summary structure"

    print("\n==================================================")
    print("ALL VERIFICATION CHECKS (INCLUDING P&L) PASSED!")
    print("==================================================")

if __name__ == "__main__":
    run_verification()
