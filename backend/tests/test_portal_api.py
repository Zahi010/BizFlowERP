import urllib.request
import urllib.parse
import json

BASE_URL = "http://127.0.0.1:8000"

def make_req(path, method="GET", data=None, headers=None):
    url = f"{BASE_URL}{path}"
    h = headers or {}
    encoded_data = None
    if data is not None:
        if isinstance(data, dict):
            encoded_data = json.dumps(data).encode("utf-8")
            h["Content-Type"] = "application/json"
        elif isinstance(data, (bytes, bytearray)):
            encoded_data = data
    req = urllib.request.Request(url, data=encoded_data, headers=h, method=method)
    try:
        with urllib.request.urlopen(req) as resp:
            body = resp.read()
            status = resp.status
            try:
                parsed = json.loads(body.decode("utf-8"))
            except Exception:
                parsed = body
            return status, parsed
    except urllib.error.HTTPError as e:
        err_body = e.read()
        try:
            parsed = json.loads(err_body.decode("utf-8"))
        except Exception:
            parsed = err_body
        return e.code, parsed

def test_portal():
    print("=" * 60)
    print("BIZFLOW ERP - CLIENT PORTAL VERIFICATION SUITE")
    print("=" * 60)

    # 1. Test unauthenticated access returns 401
    status, _ = make_req("/api/portal/overview")
    assert status == 401, f"Expected 401 for unauthenticated overview, got {status}"
    print("[PASS] 1. Unauthenticated portal request blocked with 401")

    # 2. Login as Client User
    login_payload = {
        "email": "client@nexatech.co.in",
        "password": "client123"
    }
    status, resp = make_req("/api/auth/login", method="POST", data=login_payload)
    assert status == 200, f"Login failed: {resp}"
    client_token = resp["access_token"]
    user_info = resp["user"]
    assert user_info["role"]["name"] == "Client", f"Expected Client role, got {user_info['role']}"
    assert user_info["customer_id"] is not None, "User has no customer_id"
    print(f"[PASS] 2. Client login successful (User ID: {user_info['id']}, Role: {user_info['role']['name']})")

    client_headers = {"Authorization": f"Bearer {client_token}"}

    # 3. Test Portal Overview
    status, overview = make_req("/api/portal/overview", headers=client_headers)
    assert status == 200, f"Overview failed: {overview}"
    assert overview["customer"]["company_name"] == "NexaTech Solutions Pvt Ltd"
    print(f"[PASS] 3. Portal Overview: Loaded company '{overview['customer']['company_name']}', Active Apps: {overview['stats']['active_applications']}")

    # 4. Test Applications & Milestone Tracking
    status, apps = make_req("/api/portal/applications", headers=client_headers)
    assert status == 200, f"Applications failed: {apps}"
    assert isinstance(apps, list)
    if apps:
        app0 = apps[0]
        assert "milestones" in app0 or "progress_percentage" in app0
        print(f"[PASS] 4. Applications Milestones: {len(apps)} applications tracked for client")

    # 5. Test Document Vault
    status, docs = make_req("/api/portal/documents", headers=client_headers)
    assert status == 200, f"Documents failed: {docs}"
    assert isinstance(docs, list)
    print(f"[PASS] 5. Document Vault: {len(docs)} documents loaded with verification statuses")

    # 6. Test Invoices & Balance Due
    status, invoices = make_req("/api/portal/invoices", headers=client_headers)
    assert status == 200, f"Invoices failed: {invoices}"
    assert isinstance(invoices, list)
    print(f"[PASS] 6. Invoices & Billing: {len(invoices)} invoices loaded")

    # 7. Test Quotations
    status, quotations = make_req("/api/portal/quotations", headers=client_headers)
    assert status == 200, f"Quotations failed: {quotations}"
    assert isinstance(quotations, list)
    print(f"[PASS] 7. Quotations & Proposals: {len(quotations)} quotations loaded")

    # 8. Test Payments
    status, payments = make_req("/api/portal/payments", headers=client_headers)
    assert status == 200, f"Payments failed: {payments}"
    assert isinstance(payments, list)
    print(f"[PASS] 8. Payments & Receipts: {len(payments)} transaction receipts loaded")

    # 9. Test Service Request Creation
    form_data = urllib.parse.urlencode({
        "service_name": "ROC Annual Filing & Compliance",
        "category_id": 1,
        "priority": "High",
        "description": "Annual return filing for current financial year"
    }).encode("utf-8")
    req = urllib.request.Request(
        f"{BASE_URL}/api/portal/service-requests",
        data=form_data,
        headers={"Authorization": f"Bearer {client_token}", "Content-Type": "application/x-www-form-urlencoded"},
        method="POST"
    )
    with urllib.request.urlopen(req) as resp:
        req_result = json.loads(resp.read().decode("utf-8"))
        assert "application_number" in req_result
        print(f"[PASS] 9. Self-Service Application Request Created: {req_result['application_number']}")

    # 10. Test Staff Admin Portal Preview
    admin_login = {
        "email": "admin@bizflow.in",
        "password": "admin123"
    }
    status, resp = make_req("/api/auth/login", method="POST", data=admin_login)
    assert status == 200
    admin_headers = {"Authorization": f"Bearer {resp['access_token']}"}
    status, admin_preview = make_req("/api/portal/overview", headers=admin_headers)
    assert status == 200, f"Admin portal preview failed: {admin_preview}"
    print(f"[PASS] 10. Internal Admin Portal Preview supported (Company: {admin_preview['customer']['company_name']})")

    # 11. STRICT VERIFICATION: Client CANNOT access internal ERP staff endpoints
    print("\n>>> 11. VERIFYING CLIENT IS STRICTLY BLOCKED FROM INTERNAL STAFF ENDPOINTS...")
    forbidden_staff_endpoints = [
        "/api/dashboard/stats",
        "/api/crm/leads",
        "/api/crm/customers",
        "/api/finance/invoices",
        "/api/finance/profit-and-loss",
        "/api/employees",
        "/api/reports/analytics",
        "/api/settings/company"
    ]
    for ep in forbidden_staff_endpoints:
        status, body = make_req(ep, headers=client_headers)
        assert status == 403, f"Security Violation! Client accessed {ep} with status {status}"
        print(f" [PASS] Client blocked from internal route: {ep} (403 Forbidden)")

    # 12. VERIFY CLIENT DOWNLOADS (OWN ALLOWED 200 OK, FOREIGN BLOCKED 403)
    print("\n>>> 12. VERIFYING CLIENT PDF & DOCUMENT DOWNLOAD ISOLATION...")
    if docs:
        st, _ = make_req(f"/api/documents/{docs[0]['id']}/download", headers=client_headers)
        assert st == 200, f"Client could not download own document {docs[0]['id']}: {st}"
        print(f" [PASS] Client downloaded own document #{docs[0]['id']} (200 OK)")
    if invoices:
        st, _ = make_req(f"/api/finance/invoices/{invoices[0]['id']}/pdf", headers=client_headers)
        assert st == 200, f"Client could not download own invoice PDF {invoices[0]['id']}: {st}"
        print(f" [PASS] Client downloaded own invoice PDF #{invoices[0]['id']} (200 OK)")
    if quotations:
        st, _ = make_req(f"/api/finance/quotations/{quotations[0]['id']}/pdf", headers=client_headers)
        assert st == 200, f"Client could not download own quotation PDF {quotations[0]['id']}: {st}"
        print(f" [PASS] Client downloaded own quotation PDF #{quotations[0]['id']} (200 OK)")

    # Check cross-customer isolation using admin list to find another customer's IDs
    _, all_docs = make_req("/api/documents", headers=admin_headers)
    foreign_docs = [d for d in all_docs if d.get("customer_id") != user_info["customer_id"]]
    if foreign_docs:
        st, _ = make_req(f"/api/documents/{foreign_docs[0]['id']}/download", headers=client_headers)
        assert st == 403, f"IDOR! Client accessed foreign document {foreign_docs[0]['id']}: {st}"
        print(f" [PASS] Client blocked from foreign document #{foreign_docs[0]['id']} (403 Forbidden)")

    _, all_invs = make_req("/api/finance/invoices", headers=admin_headers)
    foreign_invs = [i for i in all_invs if i.get("customer_id") != user_info["customer_id"]]
    if foreign_invs:
        st, _ = make_req(f"/api/finance/invoices/{foreign_invs[0]['id']}/pdf", headers=client_headers)
        assert st == 403, f"IDOR! Client accessed foreign invoice {foreign_invs[0]['id']}: {st}"
        print(f" [PASS] Client blocked from foreign invoice PDF #{foreign_invs[0]['id']} (403 Forbidden)")

    _, all_quots = make_req("/api/finance/quotations", headers=admin_headers)
    foreign_quots = [q for q in all_quots if q.get("customer_id") != user_info["customer_id"]]
    if foreign_quots:
        st, _ = make_req(f"/api/finance/quotations/{foreign_quots[0]['id']}/pdf", headers=client_headers)
        assert st == 403, f"IDOR! Client accessed foreign quotation {foreign_quots[0]['id']}: {st}"
        print(f" [PASS] Client blocked from foreign quotation PDF #{foreign_quots[0]['id']} (403 Forbidden)")

    # 13. VERIFY UTR SUBMISSION (OWN INVOICE SUCCEEDS 200, FOREIGN BLOCKED 404)
    print("\n>>> 13. VERIFYING PAYMENT UTR SUBMISSION...")
    if invoices:
        utr_data = urllib.parse.urlencode({
            "invoice_id": invoices[0]["id"],
            "amount": max(1.0, float(invoices[0]["balance_due"] or 1000.0)),
            "payment_method": "UPI / NetBanking",
            "transaction_reference": "UTR998877665544",
            "notes": "Automated portal UTR verification test"
        }).encode("utf-8")
        req_utr = urllib.request.Request(
            f"{BASE_URL}/api/portal/payments/submit-utr",
            data=utr_data,
            headers={"Authorization": f"Bearer {client_token}", "Content-Type": "application/x-www-form-urlencoded"},
            method="POST"
        )
        with urllib.request.urlopen(req_utr) as resp:
            utr_res = json.loads(resp.read().decode("utf-8"))
            assert utr_res["transaction_reference"] == "UTR998877665544"
            print(f" [PASS] Client submitted UTR on own invoice #{invoices[0]['id']} (200 OK)")

    if foreign_invs:
        foreign_utr = urllib.parse.urlencode({
            "invoice_id": foreign_invs[0]["id"],
            "amount": 500.0,
            "payment_method": "UPI / NetBanking",
            "transaction_reference": "UTR000000000001"
        }).encode("utf-8")
        req_futr = urllib.request.Request(
            f"{BASE_URL}/api/portal/payments/submit-utr",
            data=foreign_utr,
            headers={"Authorization": f"Bearer {client_token}", "Content-Type": "application/x-www-form-urlencoded"},
            method="POST"
        )
        try:
            urllib.request.urlopen(req_futr)
            raise AssertionError("Foreign invoice UTR should have been blocked!")
        except urllib.error.HTTPError as e:
            assert e.code == 404, f"Expected 404 for foreign invoice UTR, got {e.code}"
            print(f" [PASS] Client blocked from submitting UTR on foreign invoice #{foreign_invs[0]['id']} (404 Not Found)")

    print("=" * 60)
    print("ALL 13 CLIENT PORTAL, UTR, DOWNLOAD & ISOLATION TESTS PASSED!")
    print("=" * 60)
    return True

if __name__ == "__main__":
    test_portal()
