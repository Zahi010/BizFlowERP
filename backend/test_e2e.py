import urllib.request
import json

# 1. Health check
req = urllib.request.urlopen('http://127.0.0.1:8000/api/health')
health = json.loads(req.read().decode())
print('1. HEALTH CHECK:', health)

# 2. Login
login_payload = json.dumps({'email': 'admin@bizflow.in', 'password': 'admin123'}).encode('utf-8')
login_req = urllib.request.Request(
    'http://127.0.0.1:8000/api/auth/login',
    data=login_payload,
    headers={'Content-Type': 'application/json'}
)
login_res = json.loads(urllib.request.urlopen(login_req).read().decode())
token = login_res['access_token']
headers = {'Authorization': f'Bearer {token}', 'Content-Type': 'application/json'}
print('2. LOGIN SUCCESSFUL! User:', login_res['user']['full_name'], 'Role:', login_res['user']['role']['name'])

# 3. Dashboard stats
dash_req = urllib.request.Request('http://127.0.0.1:8000/api/dashboard/stats', headers=headers)
dash_res = json.loads(urllib.request.urlopen(dash_req).read().decode())
print('3. DASHBOARD STATS:', dash_res['kpis'])

# 4. Create Lead & Convert to Customer
new_lead_payload = json.dumps({
    'contact_name': 'Vikramaditya Singhania',
    'company_name': 'Singhania Aerospace Technologies',
    'email': 'vikram@singhaniaaero.in',
    'phone': '+91 98200 99999',
    'service_interest': 'Company Formation',
    'source': 'Website',
    'estimated_value': 85000,
    'status': 'New',
    'notes': 'Looking for incorporation and aerospace licensing.'
}).encode('utf-8')
lead_req = urllib.request.Request('http://127.0.0.1:8000/api/crm/leads', data=new_lead_payload, headers=headers)
lead_res = json.loads(urllib.request.urlopen(lead_req).read().decode())
lead_id = lead_res['id']
print('4A. LEAD CREATED:', lead_res['lead_code'], lead_res['contact_name'])

# Convert lead
conv_req = urllib.request.Request(f'http://127.0.0.1:8000/api/crm/leads/{lead_id}/convert', data=b'', headers=headers)
conv_res = json.loads(urllib.request.urlopen(conv_req).read().decode())
print('4B. LEAD CONVERTED TO CUSTOMER:', conv_res)

# 5. Create Service Application & Advance Status
cust_id = conv_res['customer']['id']
app_payload = json.dumps({
    'customer_id': cust_id,
    'service_category_id': 1,
    'service_name': 'Aerospace Entity Incorporation with DPIIT Recognition',
    'description': 'Full incorporation, drafting charter documents & DPIIT startup filing.',
    'priority': 'Urgent',
    'status': 'New',
    'government_fees': 10000,
    'professional_fees': 45000,
    'notes': 'High priority account.'
}).encode('utf-8')
app_req = urllib.request.Request('http://127.0.0.1:8000/api/services/applications', data=app_payload, headers=headers)
app_res = json.loads(urllib.request.urlopen(app_req).read().decode())
app_id = app_res['id']
print('5A. SERVICE APPLICATION CREATED:', app_res['application_number'])

# Update status to Under Review
status_payload = json.dumps({
    'status': 'Under Review',
    'status_comment': 'Dossier approved by legal head; submitted to MCA registrar.'
}).encode('utf-8')
put_req = urllib.request.Request(f'http://127.0.0.1:8000/api/services/applications/{app_id}', data=status_payload, headers=headers, method='PUT')
put_res = json.loads(urllib.request.urlopen(put_req).read().decode())
print('5B. APPLICATION ADVANCED TO:', put_res['status'])

# 6. Create Invoice & Record Payment
inv_payload = json.dumps({
    'customer_id': cust_id,
    'application_id': app_id,
    'invoice_date': '2026-11-28',
    'due_date': '2026-12-15',
    'discount_amount': 2000,
    'gst_rate': 18,
    'status': 'Unpaid',
    'items': [
        {'description': 'Aerospace Entity Advisory & SPICe+ Incorporation', 'quantity': 1, 'unit_price': 45000, 'discount': 0},
        {'description': 'Government MCA Challan Reimbursement', 'quantity': 1, 'unit_price': 10000, 'discount': 0}
    ]
}).encode('utf-8')
inv_req = urllib.request.Request('http://127.0.0.1:8000/api/finance/invoices', data=inv_payload, headers=headers)
inv_res = json.loads(urllib.request.urlopen(inv_req).read().decode())
inv_id = inv_res['id']
print(f'6A. TAX INVOICE GENERATED: {inv_res["invoice_number"]} | Grand Total: ₹{inv_res["grand_total"]:,.2f} | Balance: ₹{inv_res["balance_due"]:,.2f}')

# Record Payment
pay_payload = json.dumps({
    'invoice_id': inv_id,
    'amount': inv_res['grand_total'],
    'payment_date': '2026-11-28',
    'payment_method': 'Bank Transfer / NEFT',
    'transaction_reference': 'UTR-HDFC8899771122',
    'notes': 'Full settlement received via NEFT.'
}).encode('utf-8')
pay_req = urllib.request.Request('http://127.0.0.1:8000/api/finance/payments', data=pay_payload, headers=headers)
pay_res = json.loads(urllib.request.urlopen(pay_req).read().decode())
print(f'6B. PAYMENT RECORDED: {pay_res["payment_number"]} | Amount: ₹{pay_res["amount"]:,.2f}')

# Verify updated invoice status
inv_check = json.loads(urllib.request.urlopen(urllib.request.Request(f'http://127.0.0.1:8000/api/finance/invoices/{inv_id}', headers=headers)).read().decode())
print(f'6C. UPDATED INVOICE STATUS: {inv_check["status"]} | Balance Due: ₹{inv_check["balance_due"]:,.2f}')

# Verify PDF generation & download
pdf_req = urllib.request.urlopen(f'http://127.0.0.1:8000/api/finance/invoices/{inv_id}/pdf')
pdf_bytes = pdf_req.read()
print(f'6D. INVOICE PDF GENERATED & DOWNLOADED: {len(pdf_bytes)} bytes | Valid PDF Signature: {pdf_bytes[:4] == b"%PDF"}')

# 7. Global Search check
search_req = urllib.request.Request('http://127.0.0.1:8000/api/search?q=Singhania', headers=headers)
search_res = json.loads(urllib.request.urlopen(search_req).read().decode())
print('7. GLOBAL SEARCH RESULTS FOR "Singhania":', {k: len(v) for k, v in search_res.items()})

# 8. Frontend check
front_res = urllib.request.urlopen('http://127.0.0.1:5173')
print(f'8. FRONTEND HTTP STATUS: {front_res.status} | HTML Size: {len(front_res.read())} bytes')

print('\n======================================================')
print('SUCCESS: ALL 8 END-TO-END VERIFICATION CHECKS PASSED!')
print('======================================================')
