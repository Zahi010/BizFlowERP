import os
from datetime import datetime, date, timedelta
from app.database import SessionLocal, Base, engine
from app.models import (
    Role, User, Employee, Customer, Lead, FollowUp, ServiceCategory,
    ServiceApplication, ApplicationStatusHistory, Document, Quotation,
    QuotationItem, Invoice, InvoiceItem, Payment, Expense, Task,
    Notification, CompanySetting
)
from app.auth import get_password_hash
from app.services.pdf_service import generate_invoice_pdf, generate_quotation_pdf
from app.config import DOCUMENTS_DIR, DATABASE_URL
import urllib.parse

def seed_database():
    # Mask password for display
    try:
        parsed = urllib.parse.urlsplit(DATABASE_URL)
        masked_netloc = f"{parsed.username}:****@{parsed.hostname}:{parsed.port}" if parsed.username else parsed.netloc
        masked_url = urllib.parse.urlunsplit((parsed.scheme, masked_netloc, parsed.path, parsed.query, parsed.fragment))
    except Exception:
        masked_url = "database"

    print(f"Connecting to database: {masked_url}")
    db = SessionLocal()
    print("Ensuring clean schema...")
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    print("Seeding Company Settings...")
    comp_setting = CompanySetting(
        company_name="BizFlow Corporate Services Pvt Ltd",
        legal_name="BizFlow Corporate Services Private Limited",
        gstin="27AAACB2234M1Z2",
        pan="AAACB2234M",
        cin="U74999MH2021PTC355889",
        email="contact@bizflowservices.in",
        phone="+91 22 4987 6500",
        address="Level 8, Tower B, Peninsula Business Park, Lower Parel, Mumbai, Maharashtra 400013",
        website="https://www.bizflowservices.in",
        default_gst_rate=18.0,
        currency_code="INR",
        currency_symbol="₹",
        bank_name="HDFC Bank Ltd",
        bank_account_no="50200049281723",
        bank_ifsc="HDFC0000060",
        invoice_terms="1. Invoices are payable within 15 days of issue date.\n2. Please specify Invoice Number in NEFT/RTGS transaction remarks.\n3. Government statutory fees paid on behalf of clients are non-refundable."
    )
    db.add(comp_setting)

    print("Seeding Roles...")
    roles_data = [
        {"name": "Super Admin", "description": "Full enterprise privileges across all modules", "permissions": ["*"]},
        {"name": "Administrator", "description": "Operations and team management privileges", "permissions": ["crm:*", "services:*", "documents:*", "finance:*", "reports:*", "employees:*"]},
        {"name": "Manager", "description": "Service team leader and client supervisor", "permissions": ["crm:*", "services:*", "documents:*", "finance:read", "reports:*"]},
        {"name": "Employee", "description": "Case worker and document processing specialist", "permissions": ["crm:read", "crm:write", "services:read", "services:write", "documents:*"]},
        {"name": "Accountant", "description": "Billing, invoice creation and payment reconciliation", "permissions": ["finance:*", "reports:*", "crm:read", "services:read"]}
    ]
    role_map = {}
    for r in roles_data:
        role = Role(name=r["name"], description=r["description"], permissions=r["permissions"])
        db.add(role)
        db.flush()
        role_map[r["name"]] = role

    print("Seeding Users and Employees...")
    emp_users_data = [
        {
            "code": "EMP-001", "first": "Rajesh", "last": "Sharma", "email": "admin@bizflow.in",
            "phone": "+91 98201 12345", "role": "Super Admin", "dept": "Executive Management", "desig": "Managing Director"
        },
        {
            "code": "EMP-002", "first": "Priya", "last": "Nair", "email": "priya.nair@bizflow.in",
            "phone": "+91 98202 23456", "role": "Administrator", "dept": "Operations", "desig": "Head of Operations"
        },
        {
            "code": "EMP-003", "first": "Vikram", "last": "Malhotra", "email": "vikram.m@bizflow.in",
            "phone": "+91 98203 34567", "role": "Manager", "dept": "Legal & Corporate Structuring", "desig": "Senior Corporate Consultant"
        },
        {
            "code": "EMP-004", "first": "Ananya", "last": "Sengupta", "email": "ananya.s@bizflow.in",
            "phone": "+91 98204 45678", "role": "Employee", "dept": "Corporate Compliance", "desig": "Compliance Specialist"
        },
        {
            "code": "EMP-005", "first": "Rahul", "last": "Verma", "email": "rahul.v@bizflow.in",
            "phone": "+91 98205 56789", "role": "Accountant", "dept": "Finance & Taxation", "desig": "Senior Accounts Manager"
        },
        {
            "code": "EMP-006", "first": "Sneha", "last": "Kulkarni", "email": "sneha.k@bizflow.in",
            "phone": "+91 98206 67890", "role": "Employee", "dept": "Licensing & Liaisoning", "desig": "PRO & Government Liaison Officer"
        }
    ]
    employees = []
    hashed_pwd = get_password_hash("admin123")
    for item in emp_users_data:
        user = User(
            email=item["email"],
            hashed_password=hashed_pwd,
            full_name=f"{item['first']} {item['last']}",
            role_id=role_map[item["role"]].id,
            phone=item["phone"],
            is_active=True
        )
        db.add(user)
        db.flush()

        emp = Employee(
            employee_code=item["code"],
            user_id=user.id,
            first_name=item["first"],
            last_name=item["last"],
            email=item["email"],
            phone=item["phone"],
            department=item["dept"],
            designation=item["desig"],
            joining_date=date(2023, 1, 15),
            status="Active"
        )
        db.add(emp)
        db.flush()
        employees.append(emp)

    print("Seeding Service Categories...")
    service_cats = [
        {"name": "Company Formation", "code": "COMP_FORM", "description": "Incorporation of Pvt Ltd, OPC, Section 8, and LLPs with MCA & ROC", "fee": 15000.0, "days": 10},
        {"name": "Business Registration", "code": "BIZ_REG", "description": "GST, MSME/Udyam, Shop & Establishment, Startup India recognition", "fee": 7500.0, "days": 5},
        {"name": "Visa Processing", "code": "VISA_PROC", "description": "Employment, Business visas, FRRO registration, and expatriate PRO work", "fee": 25000.0, "days": 14},
        {"name": "Licence Renewal", "code": "LIC_RENEW", "description": "FSSAI, Trade License, Factory License, and Pollution Control approvals", "fee": 12000.0, "days": 7},
        {"name": "Document Clearing", "code": "DOC_CLEAR", "description": "Embassy legalization, MEA Apostille, Notarization, Chamber attestation", "fee": 8500.0, "days": 5},
        {"name": "Government Documentation", "code": "GOV_DOC", "description": "ROC Annual filings, DIN KYC, Director appointments, Share transfers", "fee": 10000.0, "days": 7},
        {"name": "Business Consultancy", "code": "BIZ_CONSULT", "description": "FDI compliance, RBI FEMA advisory, joint ventures, cross-border M&A", "fee": 45000.0, "days": 21}
    ]
    cat_objs = []
    for c in service_cats:
        sc = ServiceCategory(
            name=c["name"],
            code=c["code"],
            description=c["description"],
            base_fee=c["fee"],
            default_turnaround_days=c["days"],
            is_active=True
        )
        db.add(sc)
        db.flush()
        cat_objs.append(sc)

    print("Seeding 18 Customers...")
    customers_data = [
        {"company": "NexaTech Solutions Pvt Ltd", "contact": "Aravind Swaminathan", "email": "aravind@nexatech.co.in", "phone": "+91 98450 11223", "city": "Bangalore", "state": "Karnataka", "pin": "560100", "type": "Corporate", "pan": "AABCN1234P", "gst": "29AABCN1234P1Z5"},
        {"company": "Apex Logistics & Cold Chain Ltd", "contact": "Harshvardhan Kapoor", "email": "h.kapoor@apexlogistics.in", "phone": "+91 98200 44556", "city": "Mumbai", "state": "Maharashtra", "pin": "400072", "type": "Corporate", "pan": "AACCA2345Q", "gst": "27AACCA2345Q1ZA"},
        {"company": "Zenith Healthcare Innovations LLP", "contact": "Dr. Sunita Rao", "email": "sunita.rao@zenithhealth.org", "phone": "+91 98490 77889", "city": "Hyderabad", "state": "Telangana", "pin": "500081", "type": "SME", "pan": "AAFFZ3456R", "gst": "36AAFFZ3456R1ZF"},
        {"company": "BlueSky Renewables India Pvt Ltd", "contact": "Devendra Mehra", "email": "devendra@blueskyrenew.com", "phone": "+91 98110 33445", "city": "New Delhi", "state": "Delhi", "pin": "110001", "type": "Corporate", "pan": "AABCB4567S", "gst": "07AABCB4567S1Z8"},
        {"company": "Vayu Robotics Engineering Ltd", "contact": "Karan Singhal", "email": "karan.s@vayurobotics.com", "phone": "+91 98230 66778", "city": "Pune", "state": "Maharashtra", "pin": "411057", "type": "Corporate", "pan": "AABCV5678T", "gst": "27AABCV5678T1Z3"},
        {"company": "Horizon Agro Foods Pvt Ltd", "contact": "Bhavesh Patel", "email": "bhavesh@horizonfoods.in", "phone": "+91 98250 88990", "city": "Ahmedabad", "state": "Gujarat", "pin": "380015", "type": "Corporate", "pan": "AABCH6789U", "gst": "24AABCH6789U1Z7"},
        {"company": "Crimson Media & Broadcasting Pvt Ltd", "contact": "Vijayalakshmi Raman", "email": "vijaya@crimsonmedia.in", "phone": "+91 98400 12398", "city": "Chennai", "state": "Tamil Nadu", "pin": "600028", "type": "Corporate", "pan": "AABCC7890V", "gst": "33AABCC7890V1Z1"},
        {"company": "Quantum FinServe Advisory LLP", "contact": "Nikhil Agarwal", "email": "nikhil@quantumfin.co", "phone": "+91 98201 99887", "city": "Mumbai", "state": "Maharashtra", "pin": "400051", "type": "SME", "pan": "AAFFQ8901W", "gst": "27AAFFQ8901W1Z9"},
        {"company": "Solaris BioPharma Pvt Ltd", "contact": "Dr. Ramesh Grover", "email": "ramesh@solarisbiopharma.in", "phone": "+91 98100 44332", "city": "Gurugram", "state": "Haryana", "pin": "122002", "type": "Corporate", "pan": "AABCS9012X", "gst": "06AABCS9012X1Z4"},
        {"company": "Titan Industrial Machinery Corp", "contact": "Senthil Kumar", "email": "senthil@titanmachinery.in", "phone": "+91 98420 55667", "city": "Coimbatore", "state": "Tamil Nadu", "pin": "641018", "type": "Corporate", "pan": "AABCT0123Y", "gst": "33AABCT0123Y1Z6"},
        {"company": "UrbanKnit Fashion Exports Pvt Ltd", "contact": "Mehul Zaveri", "email": "mehul@urbanknitexports.com", "phone": "+91 98240 77112", "city": "Surat", "state": "Gujarat", "pin": "395007", "type": "Corporate", "pan": "AABCU1234Z", "gst": "24AABCU1234Z1Z2"},
        {"company": "OmniCloud Infrastructure Solutions", "contact": "Sourav Mukherjee", "email": "sourav@omnicloud.tech", "phone": "+91 98300 22334", "city": "Kolkata", "state": "West Bengal", "pin": "700091", "type": "SME", "pan": "AABCO2345A", "gst": "19AABCO2345A1ZE"},
        {"company": "PrimeCare Diagnostics Labs LLP", "contact": "Dr. Rohit Mathur", "email": "rohit@primecarediagnostics.in", "phone": "+91 98290 88776", "city": "Jaipur", "state": "Rajasthan", "pin": "302015", "type": "SME", "pan": "AAFFP3456B", "gst": "08AAFFP3456B1ZC"},
        {"company": "GreenField Organics India Pvt Ltd", "contact": "Gurpreet Singh Dhillon", "email": "gurpreet@greenfieldorganics.in", "phone": "+91 98140 66554", "city": "Chandigarh", "state": "Punjab", "pin": "160017", "type": "Corporate", "pan": "AABCG4567C", "gst": "03AABCG4567C1Z0"},
        {"company": "SwiftLogix Freight Forwarders Ltd", "contact": "Thomas Kurian", "email": "thomas@swiftlogixfreight.in", "phone": "+91 98470 33221", "city": "Kochi", "state": "Kerala", "pin": "682016", "type": "Corporate", "pan": "AABCS5678D", "gst": "32AABCS5678D1ZB"},
        {"company": "Aegis CyberDefense Technologies", "contact": "Prashant Joshi", "email": "prashant@aegiscyber.co.in", "phone": "+91 98180 55443", "city": "Noida", "state": "Uttar Pradesh", "pin": "201301", "type": "SME", "pan": "AABCA6789E", "gst": "09AABCA6789E1Z9"},
        {"company": "Bharat Biotech Packaging Pvt Ltd", "contact": "Anand Rathi", "email": "anand.rathi@bharatbiopack.in", "phone": "+91 98260 44112", "city": "Indore", "state": "Madhya Pradesh", "pin": "452010", "type": "Corporate", "pan": "AABCB7890F", "gst": "23AABCB7890F1Z5"},
        {"company": "Lumina Hospitality & Resorts Ltd", "contact": "Carlos Fernandes", "email": "carlos@luminahospitality.com", "phone": "+91 98221 33778", "city": "Panaji", "state": "Goa", "pin": "403001", "type": "Corporate", "pan": "AABCL8901G", "gst": "30AABCL8901G1Z7"}
    ]
    customers = []
    for idx, c in enumerate(customers_data, 1):
        cust = Customer(
            customer_code=f"CUST-{idx:04d}",
            company_name=c["company"],
            contact_person=c["contact"],
            email=c["email"],
            phone=c["phone"],
            address=f"Plot {idx*12}, Industrial Sector Phase {idx%4 + 1}",
            city=c["city"],
            state=c["state"],
            pincode=c["pin"],
            customer_type=c["type"],
            pan_number=c["pan"],
            gstin=c["gst"],
            status="Active",
            notes="Enterprise client managed under corporate retainer.",
            created_at=datetime.utcnow() - timedelta(days=idx*10)
        )
        db.add(cust)
        db.flush()
        customers.append(cust)

    print("Seeding 22 Leads...")
    leads_raw = [
        ("Arjun Nair", "Kavach Defense Systems", "arjun@kavachdefense.in", "+91 98200 11001", "Business Consultancy", "Website", 120000.0, "Proposal Sent"),
        ("Tanya Merchant", "Artisan Brews Pvt Ltd", "tanya@artisanbrews.in", "+91 98200 11002", "Licence Renewal", "Referral", 35000.0, "Contacted"),
        ("Rohan Bhattacharya", "DataMinds Analytics", "rohan@dataminds.ai", "+91 98200 11003", "Company Formation", "LinkedIn", 25000.0, "Interested"),
        ("Deepak Chawla", "Chawla Global Logistics", "deepak@chawlaglobal.com", "+91 98200 11004", "Visa Processing", "Website", 75000.0, "Proposal Sent"),
        ("Manish Tandon", "Apex Cloud Labs", "manish@apexcloud.in", "+91 98200 11005", "Business Registration", "Direct Inquiry", 18000.0, "New"),
        ("Smita Kulkarni", "BioPure Formulations", "smita@biopure.org", "+91 98200 11006", "Licence Renewal", "Partner", 45000.0, "Interested"),
        ("Gautam Adani Jr", "Solaris Infrastructure", "gautam@solarisinfra.com", "+91 98200 11007", "Government Documentation", "Website", 60000.0, "Contacted"),
        ("Pooja Hegde", "Aura Wellness Clinics", "pooja@aurawellness.in", "+91 98200 11008", "Company Formation", "Referral", 28000.0, "Converted"),
        ("Siddharth Roy", "Roy Marine Shipping", "siddharth@roymarine.com", "+91 98200 11009", "Document Clearing", "Direct Inquiry", 32000.0, "Proposal Sent"),
        ("Neha Saxena", "FinBridge Lending Tech", "neha@finbridge.io", "+91 98200 11010", "Business Consultancy", "LinkedIn", 150000.0, "Interested"),
        ("Vivek Oberoi", "CineSpark Studios", "vivek@cinespark.in", "+91 98200 11011", "Business Registration", "Website", 22000.0, "New"),
        ("Kavita Krishnan", "GreenEarth Solar", "kavita@greenearthsolar.in", "+91 98200 11012", "Government Documentation", "Partner", 50000.0, "Contacted"),
        ("Aditya Birla", "Starlight Textiles", "aditya@starlighttextiles.com", "+91 98200 11013", "Company Formation", "Website", 30000.0, "Converted"),
        ("Suresh Raina", "SportzHub Fitness", "suresh@sportzhub.in", "+91 98200 11014", "Licence Renewal", "Referral", 15000.0, "Lost"),
        ("Tarun Tahiliani", "Heritage Weaves LLP", "tarun@heritageweaves.in", "+91 98200 11015", "Document Clearing", "LinkedIn", 40000.0, "Interested"),
        ("Anurag Kashyap", "BlackBoard Media", "anurag@blackboardmedia.in", "+91 98200 11016", "Visa Processing", "Direct Inquiry", 85000.0, "Proposal Sent"),
        ("Alok Mittal", "VentureSpark Seed Fund", "alok@venturespark.in", "+91 98200 11017", "Business Consultancy", "Referral", 250000.0, "Contacted"),
        ("Bhavna Gupta", "PureRoots Cosmetics", "bhavna@pureroots.co.in", "+91 98200 11018", "Licence Renewal", "Website", 38000.0, "New"),
        ("Gaurav Kapoor", "DineCraft Cloud Kitchens", "gaurav@dinecraft.in", "+91 98200 11019", "Company Formation", "Partner", 26000.0, "Interested"),
        ("Meera Sanyal", "Horizon Microfinance", "meera@horizonmicro.org", "+91 98200 11020", "Government Documentation", "LinkedIn", 90000.0, "Proposal Sent"),
        ("Kishore Biyani", "NextRetail Omnichannel", "kishore@nextretail.in", "+91 98200 11021", "Business Consultancy", "Website", 180000.0, "Contacted"),
        ("Ritu Kumar", "VogueCraft Apparel", "ritu@voguecraft.in", "+91 98200 11022", "Document Clearing", "Direct Inquiry", 34000.0, "New")
    ]
    leads = []
    for idx, (cname, comp, email, ph, srv, src, val, stat) in enumerate(leads_raw, 1):
        lead = Lead(
            lead_code=f"LEAD-{idx:04d}",
            contact_name=cname,
            company_name=comp,
            email=email,
            phone=ph,
            service_interest=srv,
            source=src,
            estimated_value=val,
            status=stat,
            assigned_to_id=employees[idx % len(employees)].id,
            follow_up_date=datetime.utcnow() + timedelta(days=(idx % 7) + 1),
            notes=f"Expressed interest in {srv}. Target budget range ₹{val:,.0f}."
        )
        db.add(lead)
        db.flush()
        leads.append(lead)

    print("Seeding 18 Service Applications with Milestones & Status History...")
    apps_plan = [
        (0, 0, "Private Limited Incorporation", "Fast-track incorporation of subsidiary entity with MCA SPICe+ form.", "Under Review", "High", 7000.0, 18000.0, -10, 5),
        (1, 4, "MEA Apostille & Embassy Legalization", "Commercial invoice & bill of lading legalization for export consignment.", "Processing", "Urgent", 4500.0, 12000.0, -5, 2),
        (2, 3, "Central FSSAI Food Business License", "Registration and inspection compliance for nutraceutical manufacturing unit.", "Completed", "Medium", 8000.0, 22000.0, -30, -5),
        (3, 1, "GST Registration & Multi-State Branch Additions", "Filing GST REG-01 for 3 regional distribution hubs.", "Completed", "Medium", 1500.0, 10500.0, -25, -2),
        (4, 2, "Senior Robotics Expatriate Employment Visa", "Tier-1 technical director employment visa with FRRO clearance.", "Waiting for Approval", "Urgent", 12000.0, 35000.0, -12, 3),
        (5, 3, "State Pollution Control Board NOC Renewal", "Consent to Operate (CTO) renewal under Water & Air Acts.", "Processing", "High", 6500.0, 16000.0, -8, 6),
        (6, 5, "Annual ROC Compliance & MGT-7/AOC-4 Filing", "Statutory filing of financial statements and annual returns for FY25.", "Completed", "Low", 3000.0, 14000.0, -40, -15),
        (7, 6, "FDI Compliance & Form FC-GPR Filing", "Reporting foreign equity remittance through RBI FIRMS portal.", "Under Review", "High", 10000.0, 48000.0, -15, 7),
        (8, 0, "Wholly Owned Subsidiary Setup", "Structuring Indian subsidiary for German pharmaceutical parent company.", "Processing", "Urgent", 15000.0, 55000.0, -20, 10),
        (9, 1, "IEC Code & AD Code Bank Registration", "Import Export Code and authorized dealer registration with customs ICEGATE.", "Completed", "Medium", 2000.0, 9500.0, -18, -3),
        (10, 4, "Chamber of Commerce Certificate of Origin Attestation", "Immediate clearance for shipment to Gulf Cooperation Council (GCC).", "Documents Pending", "Medium", 3500.0, 8000.0, -3, 8),
        (11, 0, "LLP Agreement Amendment & Partner Additions", "Drafting supplementary agreement and filing Form 3 & Form 4.", "Completed", "Low", 2500.0, 12000.0, -35, -10),
        (12, 3, "Clinical Establishment Licensing", "Diagnostic center operational licensing and radiation safety compliance.", "Under Review", "High", 9000.0, 28000.0, -7, 12),
        (13, 1, "Startup India DPIIT Recognition & 80-IAC Tax Exemption", "Drafting innovation presentation and filing DPIIT application.", "Processing", "High", 1000.0, 24000.0, -14, 4),
        (14, 2, "Multinational Expat Business Visa Extension", "6-month multiple-entry business visa extension with Ministry of Home Affairs.", "Waiting for Approval", "Urgent", 14000.0, 32000.0, -9, 2),
        (15, 6, "Cross-Border Transfer Pricing Documentation", "Preparation of Local file and benchmarking study under Section 92D.", "Processing", "High", 5000.0, 65000.0, -16, 14),
        (16, 5, "Director DIN KYC & Active Company Tagging (INC-22A)", "DIR-3 KYC web verification for 4 resident and non-resident directors.", "Completed", "Low", 2000.0, 7500.0, -22, -6),
        (17, 3, "Liquor & Excise Bar License Renewal", "Hospitality liquor license operational clearance with state excise dept.", "New", "Medium", 15000.0, 30000.0, -1, 15)
    ]
    applications = []
    for idx, (c_idx, cat_idx, srv_name, desc_text, st, prio, gov_f, prof_f, sub_delta, comp_delta) in enumerate(apps_plan, 1):
        app_num = f"APP-2026-{idx:04d}"
        s_date = date.today() + timedelta(days=sub_delta)
        e_date = date.today() + timedelta(days=comp_delta)
        act_date = e_date if st == "Completed" else None

        app_obj = ServiceApplication(
            application_number=app_num,
            customer_id=customers[c_idx].id,
            service_category_id=cat_objs[cat_idx].id,
            service_name=srv_name,
            description=desc_text,
            assigned_to_id=employees[(idx + 1) % len(employees)].id,
            submission_date=s_date,
            expected_completion_date=e_date,
            actual_completion_date=act_date,
            priority=prio,
            status=st,
            government_fees=gov_f,
            professional_fees=prof_f,
            notes=f"Assigned to {employees[(idx + 1) % len(employees)].full_name}. Priority set to {prio}."
        )
        db.add(app_obj)
        db.flush()

        # Add timeline history
        h1 = ApplicationStatusHistory(
            application_id=app_obj.id,
            from_status=None,
            to_status="New",
            changed_by_name="Priya Nair",
            comments="Application intake registered and initial dossier reviewed.",
            created_at=datetime.combine(s_date, datetime.min.time())
        )
        db.add(h1)

        if st in ["Under Review", "Processing", "Waiting for Approval", "Completed"]:
            h2 = ApplicationStatusHistory(
                application_id=app_obj.id,
                from_status="New",
                to_status="Processing",
                changed_by_name=employees[(idx + 1) % len(employees)].full_name,
                comments="Statutory forms drafted; submitting to relevant jurisdictional portal.",
                created_at=datetime.combine(s_date + timedelta(days=2), datetime.min.time())
            )
            db.add(h2)

        if st == "Completed":
            h3 = ApplicationStatusHistory(
                application_id=app_obj.id,
                from_status="Processing",
                to_status="Completed",
                changed_by_name="Vikram Malhotra",
                comments="Certificate of approval received from statutory authority and delivered to client.",
                created_at=datetime.combine(act_date, datetime.min.time())
            )
            db.add(h3)

        applications.append(app_obj)

    print("Seeding Documents and creating placeholder files...")
    sample_docs_data = [
        ("Certificate of Incorporation - NexaTech", "Incorporation Cert", 0, 0, "Verified", date(2030, 5, 20)),
        ("Board Resolution for DIN Creation", "Board Resolution", 0, 0, "Verified", None),
        ("Export Bill of Lading & Commercial Invoice", "Application Form", 1, 1, "Under Review", date(2026, 12, 15)),
        ("FSSAI License Certificate - Central", "Government Approval", 2, 2, "Verified", date(2027, 4, 10)),
        ("Director Passport & Employment Dossier", "Identity Proof", 4, 4, "Under Verification", date(2026, 12, 5)), # Expiring soon!
        ("State Pollution Control Board Consent Order", "Government Approval", 5, 5, "Verified", date(2027, 8, 30)),
        ("Form AOC-4 Financial Statements FY24-25", "Government Approval", 6, 6, "Verified", None),
        ("RBI Foreign Inward Remittance Certificate (FIRC)", "PAN/GST Document", 7, 7, "Verified", None),
        ("Memorandum of Association (MOA) - Solaris", "MOA/AOA", 8, 8, "Verified", None),
        ("ICEGATE AD Code Bank Authorisation Letter", "Application Form", 9, 9, "Verified", date(2028, 1, 1)),
        ("Gulf Chamber Attestation Application Copy", "Application Form", 10, 10, "Uploaded", None),
        ("Supplemental LLP Partnership Agreement", "MOA/AOA", 11, 11, "Verified", None),
        ("Atomic Energy Regulatory Board (AERB) NOC", "Government Approval", 12, 12, "Expired", date(2026, 11, 15)), # Already expired!
        ("DPIIT Startup India Innovation Pitchdeck", "Other", 13, 13, "Under Verification", None),
        ("Passport Copy Expat Director - Carlos", "Identity Proof", 17, 17, "Verified", date(2029, 3, 25)),
        ("Electricity Bill Utility Address Proof", "Address Proof", 3, 3, "Verified", date(2027, 1, 1))
    ]
    for idx, (title, cat, c_idx, a_idx, verif, exp_d) in enumerate(sample_docs_data, 1):
        doc_code = f"DOC-{idx:04d}"
        clean_file = f"{doc_code}_{title.replace(' ', '_')}.pdf"
        file_path = DOCUMENTS_DIR / clean_file
        
        # Write minimal PDF placeholder so actual download works
        with open(file_path, "wb") as f:
            f.write(b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R>>endobj\nxref\n0 4\n0000000000 65535 f\n0000000010 00000 n\n0000000053 00000 n\n0000000102 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n178\n%%EOF")

        doc = Document(
            document_code=doc_code,
            title=title,
            category=cat,
            file_path=str(file_path),
            file_name=clean_file,
            file_size=1024 * (idx + 12),
            mime_type="application/pdf",
            customer_id=customers[c_idx].id,
            application_id=applications[a_idx].id if a_idx < len(applications) else None,
            uploaded_by_id=employees[0].user_id,
            verification_status=verif,
            expiry_date=exp_d,
            notes=f"Document verified and archived for compliance under {cat}."
        )
        db.add(doc)

    print("Seeding 14 Invoices with Line Items, PDFs, and Payments...")
    inv_data = [
        (0, 0, [("SPICe+ Company Incorporation Professional Charges", 1, 18000.0, 0), ("MCA ROC Statutory Filing Fees Reimbursement", 1, 7000.0, 0)], "Paid", -30),
        (1, 1, [("MEA Apostille Attestation & Documentation Charges", 1, 12000.0, 1000.0), ("Embassy Stamping Fee Reimbursement", 1, 4500.0, 0)], "Partially Paid", -20),
        (2, 2, [("Central FSSAI Licensing Regulatory Advisory", 1, 22000.0, 0), ("Mandatory Testing & Inspection Statutory Fee", 1, 8000.0, 0)], "Paid", -28),
        (3, 3, [("Multi-State GST Registrations (3 States)", 3, 3500.0, 500.0)], "Paid", -22),
        (4, 4, [("Employment Visa Filing & Legal Retainer", 1, 35000.0, 2000.0), ("FRRO Biometrics & Registration Fee", 1, 12000.0, 0)], "Unpaid", -10),
        (5, 5, [("Pollution Control Board Consent to Operate (CTO)", 1, 16000.0, 0), ("Environmental Audit & Site Survey Fee", 1, 6500.0, 0)], "Paid", -15),
        (6, 6, [("ROC Annual Filing Financial Package FY25", 1, 14000.0, 1000.0), ("MCA21 System Challan Fee", 1, 3000.0, 0)], "Paid", -35),
        (7, 7, [("FDI FC-GPR Reporting Advisory & Form Filing", 1, 48000.0, 3000.0), ("RBI Late Submission Fee Contingency", 1, 10000.0, 0)], "Overdue", -45),
        (8, 8, [("German Subsidiary Formation & FEMA Structuring", 1, 55000.0, 5000.0), ("Incorporation Stamp Duty & Name Reservation", 1, 15000.0, 0)], "Partially Paid", -14),
        (9, 9, [("ICEGATE Registration & Bank AD Code Linking", 1, 9500.0, 0)], "Paid", -18),
        (10, 10, [("GCC Chamber Legalization Processing Fee", 1, 8000.0, 0)], "Unpaid", -5),
        (11, 11, [("Supplementary LLP Agreement Drafting & Notarization", 1, 12000.0, 1000.0)], "Paid", -32),
        (12, 12, [("Radiation Safety & Medical Diagnostic Permitting", 1, 28000.0, 2000.0), ("State Medical Council Statutory Challan", 1, 9000.0, 0)], "Unpaid", -8),
        (13, 13, [("Startup India DPIIT Recognition Filing Retainer", 1, 24000.0, 2000.0)], "Paid", -12)
    ]

    for idx, (c_idx, a_idx, items, inv_status, day_offset) in enumerate(inv_data, 1):
        inv_num = f"INV-2026-{idx:04d}"
        inv_dt = date.today() + timedelta(days=day_offset)
        due_dt = inv_dt + timedelta(days=15)

        subtotal = 0.0
        line_objs = []
        for desc, qty, rate, disc in items:
            amt = (qty * rate) - disc
            subtotal += amt
            line_objs.append(InvoiceItem(description=desc, quantity=qty, unit_price=rate, discount=disc, amount=amt))

        gst = subtotal * 0.18
        grand = subtotal + gst

        is_interstate = customers[c_idx].state and "maharashtra" not in customers[c_idx].state.lower()
        igst = gst if is_interstate else 0.0
        cgst = 0.0 if is_interstate else gst / 2
        sgst = 0.0 if is_interstate else gst / 2

        paid_val = 0.0
        if inv_status == "Paid":
            paid_val = grand
        elif inv_status == "Partially Paid":
            paid_val = round(grand * 0.5, 2)
        elif inv_status in ["Unpaid", "Overdue"]:
            paid_val = 0.0

        bal = round(max(0.0, grand - paid_val), 2)

        inv = Invoice(
            invoice_number=inv_num,
            customer_id=customers[c_idx].id,
            application_id=applications[a_idx].id if a_idx < len(applications) else None,
            invoice_date=inv_dt,
            due_date=due_dt,
            subtotal=round(subtotal, 2),
            discount_amount=0.0,
            gst_rate=18.0,
            cgst_amount=round(cgst, 2),
            sgst_amount=round(sgst, 2),
            igst_amount=round(igst, 2),
            gst_amount=round(gst, 2),
            grand_total=round(grand, 2),
            paid_amount=paid_val,
            balance_due=bal,
            status=inv_status,
            notes="Thank you for choosing BizFlow Corporate Services.",
            payment_terms="Payment due strictly within 15 calendar days of invoice date.",
            items=line_objs
        )
        db.add(inv)
        db.flush()

        # Generate Invoice PDF
        try:
            pdf_path = generate_invoice_pdf(inv, comp_setting)
            inv.pdf_path = pdf_path
        except Exception as e:
            print(f"Error making PDF for invoice {inv_num}: {e}")

        # If paid or partially paid, create payment record
        if paid_val > 0:
            pay = Payment(
                payment_number=f"PAY-2026-{idx:04d}",
                invoice_id=inv.id,
                customer_id=customers[c_idx].id,
                amount=paid_val,
                payment_date=inv_dt + timedelta(days=3),
                payment_method="Bank Transfer / NEFT" if idx % 2 == 0 else "RTGS",
                transaction_reference=f"UTR-HDFC{idx:04d}982736",
                notes="Automated electronic bank settlement confirmed."
            )
            db.add(pay)

    print("Seeding 6 Quotations with PDFs...")
    quotations_data = [
        (0, [("Annual Compliance & Statutory Audit Support", 1, 45000.0, 2000.0), ("Trademark Brand Class 42 Filing", 1, 9500.0, 500.0)], "Accepted"),
        (2, [("ISO 9001:2015 Quality Certification Audit", 1, 35000.0, 0), ("Documentation Drafting & Advisory", 1, 15000.0, 1000.0)], "Sent"),
        (4, [("Second Phase Expatriate Visa Processing (5 Employees)", 5, 25000.0, 10000.0)], "Draft"),
        (6, [("Secretarial Audit Under Section 204 of Companies Act", 1, 30000.0, 0)], "Accepted"),
        (8, [("Transfer Pricing Master File Documentation", 1, 75000.0, 5000.0)], "Sent"),
        (10, [("Corporate Governance Audit & Independent Director Filings", 1, 40000.0, 0)], "Draft")
    ]
    for idx, (c_idx, items, q_stat) in enumerate(quotations_data, 1):
        q_num = f"QT-2026-{idx:04d}"
        sub = 0.0
        q_items = []
        for desc, qty, rate, disc in items:
            amt = (qty * rate) - disc
            sub += amt
            q_items.append(QuotationItem(description=desc, quantity=qty, unit_price=rate, discount=disc, amount=amt))

        gst = sub * 0.18
        grand = sub + gst

        quot = Quotation(
            quotation_number=q_num,
            customer_id=customers[c_idx].id,
            quotation_date=date.today() - timedelta(days=idx*4),
            valid_until=date.today() + timedelta(days=30 - idx*2),
            subtotal=round(sub, 2),
            discount_amount=0.0,
            gst_rate=18.0,
            gst_amount=round(gst, 2),
            grand_total=round(grand, 2),
            status=q_stat,
            notes="Formal corporate proposal for statutory services.",
            terms_and_conditions="Advance retainer of 50% payable upon acceptance.",
            items=q_items
        )
        db.add(quot)
        db.flush()

        try:
            q_pdf = generate_quotation_pdf(quot, comp_setting)
            quot.pdf_path = q_pdf
        except Exception as e:
            print(f"Error making quotation PDF {q_num}: {e}")

    print("Seeding 14 Expenses...")
    expenses_data = [
        ("Government Fees / Challan", 14500.0, -2, "MCA ROC SPICe+ and Name Reservation Challan payments", "Bank Transfer", "Ministry of Corporate Affairs"),
        ("Office Rent", 85000.0, -15, "Monthly corporate office lease - Lower Parel Tower B", "Bank Transfer", "Peninsula Real Estate Holdings"),
        ("Salaries", 245000.0, -25, "Operations & Legal Associate team payroll for current cycle", "Bank Transfer", "Internal Staff Payroll"),
        ("Software Subscriptions", 12500.0, -8, "MCA21 V3 Digital Signature token software & cloud storage", "Company Card", "eMudhra & AWS Cloud"),
        ("Legal & Professional", 35000.0, -12, "Retainer for Senior Counsel high court appearance & trademark clearance", "Bank Transfer", "V. K. Mehta & Associates"),
        ("Government Fees / Challan", 8000.0, -5, "FSSAI Central authority application fee deposit", "UPI", "Food Safety and Standards Authority of India"),
        ("Marketing", 28000.0, -18, "Corporate LinkedIn ads & business directory listings", "Company Card", "LinkedIn Marketing Solutions"),
        ("Utilities", 9400.0, -10, "Electricity, water, and dedicated fiber broadband", "Bank Transfer", "Tata Power & Airtel Enterprise"),
        ("Travel & Conveyance", 11200.0, -4, "PRO executive travel to Mantralaya and ROC offices", "Petty Cash", "PRO Operations Expense"),
        ("Office Supplies", 6800.0, -7, "Stationery, legal bond paper, and laser printing toner", "UPI", "Express Office Mart"),
        ("Government Fees / Challan", 9500.0, -20, "Trademark Registry Application Class 35 & 42 fees", "Bank Transfer", "Controller General of Patents & Trademarks"),
        ("Miscellaneous", 4500.0, -14, "Courier and expedited document dispatch to overseas embassies", "UPI", "DHL Express India"),
        ("Software Subscriptions", 7800.0, -22, "Tally Prime ERP multi-user cloud subscription", "Bank Transfer", "Tally Solutions Pvt Ltd"),
        ("Legal & Professional", 18000.0, -11, "Chartered Accountant statutory certification fees for foreign remittance", "Bank Transfer", "Desai & Singhania CAs")
    ]
    for idx, (cat, amt, d_off, desc, method, vend) in enumerate(expenses_data, 1):
        exp = Expense(
            expense_number=f"EXP-2026-{idx:04d}",
            category=cat,
            amount=amt,
            expense_date=date.today() + timedelta(days=d_off),
            description=desc,
            payment_method=method,
            vendor_name=vend
        )
        db.add(exp)

    print("Seeding 10 Follow-ups & Reminders...")
    followups_data = [
        (0, None, 1, "Call", "High", "Call Mr. Aravind Swaminathan to finalize trademark proposal sign-off.", 1),
        (None, 0, 2, "Meeting", "Urgent", "Scheduled consultation with Arjun Nair for Defense licensing FDI route.", 2),
        (2, None, 3, "Email", "Medium", "Send FSSAI renewal confirmation and inspection audit checklist.", 3),
        (None, 3, 4, "Call", "High", "Follow up with Deepak Chawla regarding expat visa passport submission.", 1),
        (4, None, 5, "Document Collection", "Urgent", "Collect attested utility bills from Vayu Robotics Pune office.", 2),
        (None, 9, 2, "Meeting", "High", "Present cross-border fintech advisory proposal to Neha Saxena.", 4),
        (7, None, 1, "Call", "Urgent", "Discuss outstanding invoice INV-2026-0008 settlement timeline.", 1),
        (None, 12, 3, "Email", "Medium", "Follow up on Starlight Textiles incorporated company documents delivery.", 5),
        (13, None, 4, "Meeting", "Medium", "Review DPIIT 80-IAC tax exemption presentation with GreenField founders.", 6),
        (None, 16, 5, "Call", "High", "Discuss venture capital fund structuring with Alok Mittal.", 3)
    ]
    for c_idx, l_idx, emp_idx, f_type, prio, notes, d_off in followups_data:
        f = FollowUp(
            customer_id=customers[c_idx].id if c_idx is not None else None,
            lead_id=leads[l_idx].id if l_idx is not None else None,
            assigned_to_id=employees[emp_idx % len(employees)].id,
            scheduled_date=datetime.utcnow() + timedelta(days=d_off, hours=2),
            type=f_type,
            priority=prio,
            notes=notes,
            is_completed=False
        )
        db.add(f)

    print("Seeding Tasks...")
    tasks_data = [
        ("Prepare SPICe+ Part B Incorporation Form", "Complete director details, MOA/AOA tagging for NexaTech.", "High", "In Progress", 2, 0, 1),
        ("Verify MEA Apostille Stamp Authenticity", "Check barcode verification on MEA e-Sanad portal.", "Urgent", "Pending", 1, 1, 2),
        ("Draft Form FC-GPR for Foreign Equity Inflow", "Coordinate with AD Category-1 bank for Foreign Inward Remittance Certificate.", "High", "In Progress", 4, 7, 3),
        ("Perform DIN KYC for 4 Expat Directors", "Collect apostilled passport copies and verify OTP.", "Medium", "Pending", 5, 16, 4),
        ("Dispatch Original FSSAI Certificate to Hyderabad", "Package via insured DTDC courier and update tracking.", "Low", "Completed", -2, 2, 5),
        ("Review Central Pollution Board Compliance Norms", "Verify effluent treatment report before filing CTO renewal.", "High", "In Progress", 3, 5, 1)
    ]
    for title, desc, prio, st, d_off, app_idx, emp_idx in tasks_data:
        t = Task(
            title=title,
            description=desc,
            priority=prio,
            status=st,
            due_date=datetime.utcnow() + timedelta(days=d_off),
            assigned_to_id=employees[emp_idx % len(employees)].id,
            related_application_id=applications[app_idx].id if app_idx < len(applications) else None
        )
        db.add(t)

    print("Seeding In-app Notifications...")
    notifications_data = [
        (0, "New Lead Assignment", "Lead 'Arjun Nair (Kavach Defense Systems)' assigned for Corporate Advisory.", "Lead", "/crm/leads"),
        (0, "Document Expiry Warning", "AERB Diagnostic Radiation Clearance for PrimeCare Diagnostics has expired.", "Document", "/documents"),
        (1, "Service Application Ready for Approval", "Application APP-2026-0005 (Vayu Robotics Expat Visa) is waiting for final sign-off.", "Application", "/services/applications"),
        (4, "Payment Received", "Received payment ₹24,000 via RTGS for Invoice INV-2026-0014.", "Payment", "/finance/payments"),
        (2, "Upcoming Filing Deadline", "Annual ROC Filing for Crimson Media is due in 5 days.", "Deadline", "/services/applications"),
        (0, "Document Expiry Alert", "Director Passport for Vayu Robotics expires in 7 days.", "Document", "/documents")
    ]
    for u_idx, title, msg, n_type, link in notifications_data:
        n = Notification(
            user_id=employees[u_idx].user_id,
            title=title,
            message=msg,
            type=n_type,
            link_url=link,
            is_read=False,
            created_at=datetime.utcnow() - timedelta(hours=u_idx*3 + 1)
        )
        db.add(n)

    db.commit()
    print("Database seeding completed successfully!")
    db.close()

if __name__ == "__main__":
    seed_database()
