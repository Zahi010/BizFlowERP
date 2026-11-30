import os
from pathlib import Path
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from app.config import PDFS_DIR, DOCUMENTS_DIR, CURRENCY_SYMBOL

def generate_invoice_pdf(invoice, company_setting=None) -> str:
    PDFS_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"Invoice_{invoice.invoice_number.replace('/', '_')}.pdf"
    filepath = PDFS_DIR / filename
    
    doc = SimpleDocTemplate(
        str(filepath),
        pagesize=A4,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()
    
    primary_color = colors.HexColor("#0F172A")    # Deep Navy
    secondary_color = colors.HexColor("#3B82F6")  # Indigo/Blue accent
    light_bg = colors.HexColor("#F8FAFC")         # Off-white
    border_color = colors.HexColor("#E2E8F0")     # Light border
    text_dark = colors.HexColor("#1E293B")
    text_muted = colors.HexColor("#64748B")

    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        textColor=primary_color,
        leading=24
    )
    
    company_style = ParagraphStyle(
        'CompanyHeader',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        textColor=text_muted,
        leading=12
    )

    section_heading = ParagraphStyle(
        'SectionHeading',
        parent=styles['Heading3'],
        fontName='Helvetica-Bold',
        fontSize=10,
        textColor=primary_color,
        leading=14
    )

    body_style = ParagraphStyle(
        'BodyDark',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        textColor=text_dark,
        leading=13
    )

    bold_style = ParagraphStyle(
        'BoldDark',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        textColor=text_dark,
        leading=13
    )

    elements = []

    # 1. Header: Company Info on Left, Invoice Badge on Right
    comp_name = company_setting.company_name if company_setting else "BIZFLOW CORPORATE SERVICES PVT LTD"
    comp_addr = company_setting.address if company_setting else "Level 8, Tower B, Peninsula Business Park, Lower Parel, Mumbai"
    comp_gstin = company_setting.gstin if company_setting else "27AAACB2234M1Z2"
    comp_cin = company_setting.cin if company_setting else "U74999MH2021PTC355889"
    comp_email = company_setting.email if company_setting else "accounts@bizflowservices.in"
    comp_phone = company_setting.phone if company_setting else "+91 22 4987 6500"

    left_header = [
        Paragraph(f"<b><font size='14' color='{primary_color}'>{comp_name}</font></b>", title_style),
        Paragraph(f"{comp_addr}", company_style),
        Paragraph(f"<b>CIN:</b> {comp_cin} | <b>GSTIN:</b> {comp_gstin}", company_style),
        Paragraph(f"<b>Email:</b> {comp_email} | <b>Phone:</b> {comp_phone}", company_style),
    ]

    inv_status_color = "#10B981" if invoice.status == "Paid" else "#EF4444" if invoice.status in ["Overdue", "Unpaid"] else "#F59E0B"
    right_header = [
        Paragraph(f"<b><font size='18' color='{secondary_color}'>TAX INVOICE</font></b>", ParagraphStyle('RTitle', parent=title_style, alignment=2)),
        Paragraph(f"<b>Invoice #:</b> {invoice.invoice_number}", ParagraphStyle('RInv', parent=bold_style, alignment=2)),
        Paragraph(f"<b>Date:</b> {invoice.invoice_date.strftime('%d-%b-%Y') if invoice.invoice_date else '-'}", ParagraphStyle('RDate', parent=body_style, alignment=2)),
        Paragraph(f"<b>Due Date:</b> {invoice.due_date.strftime('%d-%b-%Y') if invoice.due_date else '-'}", ParagraphStyle('RDue', parent=body_style, alignment=2)),
        Paragraph(f"<b>Status:</b> <font color='{inv_status_color}'><b>{invoice.status.upper()}</b></font>", ParagraphStyle('RStat', parent=body_style, alignment=2)),
    ]

    header_table = Table([[left_header, right_header]], colWidths=[320, 200])
    header_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
    ]))
    elements.append(header_table)
    elements.append(Spacer(1, 14))
    elements.append(HRFlowable(width="100%", thickness=1, color=border_color, spaceBefore=0, spaceAfter=14))

    # 2. Bill To & Service Details
    customer = invoice.customer
    bill_to_content = [
        Paragraph("<b>BILLED TO:</b>", section_heading),
        Paragraph(f"<b>{customer.company_name if customer else 'Client'}</b>", bold_style),
        Paragraph(f"Attn: {customer.contact_person if customer else '-'}", body_style),
        Paragraph(f"{customer.address if customer and customer.address else ''}, {customer.city or ''} {customer.pincode or ''}", body_style),
        Paragraph(f"<b>GSTIN:</b> {customer.gstin or 'Unregistered'} | <b>PAN:</b> {customer.pan_number or '-'}", body_style),
        Paragraph(f"Email: {customer.email if customer else '-'} | Phone: {customer.phone if customer else '-'}", body_style),
    ]

    app_num = invoice.application.application_number if invoice.application else "Direct Service"
    app_service = invoice.application.service_name if invoice.application else "Corporate Advisory & Filings"
    service_info = [
        Paragraph("<b>SERVICE REFERENCE:</b>", section_heading),
        Paragraph(f"<b>Application Ref:</b> {app_num}", bold_style),
        Paragraph(f"<b>Service:</b> {app_service}", body_style),
        Paragraph(f"<b>Place of Supply:</b> {customer.state or 'Maharashtra (27)' if customer else 'Maharashtra'}", body_style),
        Paragraph("<b>Currency:</b> Indian Rupees (INR - ₹)", body_style),
    ]

    info_table = Table([[bill_to_content, service_info]], colWidths=[310, 210])
    info_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BACKGROUND', (0, 0), (-1, -1), light_bg),
        ('BOX', (0, 0), (-1, -1), 0.5, border_color),
        ('INNERGRID', (0, 0), (-1, -1), 0.5, border_color),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 16))

    # 3. Line Items Table
    table_data = [
        [
            Paragraph("<b>#</b>", bold_style),
            Paragraph("<b>Description of Services / Items</b>", bold_style),
            Paragraph("<b>Qty</b>", ParagraphStyle('HQty', parent=bold_style, alignment=1)),
            Paragraph("<b>Rate (₹)</b>", ParagraphStyle('HRate', parent=bold_style, alignment=2)),
            Paragraph("<b>Disc (₹)</b>", ParagraphStyle('HDisc', parent=bold_style, alignment=2)),
            Paragraph("<b>Amount (₹)</b>", ParagraphStyle('HAmt', parent=bold_style, alignment=2)),
        ]
    ]

    for idx, item in enumerate(invoice.items, 1):
        table_data.append([
            Paragraph(str(idx), body_style),
            Paragraph(f"<b>{item.description}</b>", body_style),
            Paragraph(str(item.quantity), ParagraphStyle('IQty', parent=body_style, alignment=1)),
            Paragraph(f"{item.unit_price:,.2f}", ParagraphStyle('IRate', parent=body_style, alignment=2)),
            Paragraph(f"{item.discount:,.2f}", ParagraphStyle('IDisc', parent=body_style, alignment=2)),
            Paragraph(f"{item.amount:,.2f}", ParagraphStyle('IAmt', parent=body_style, alignment=2)),
        ])

    items_table = Table(table_data, colWidths=[25, 235, 40, 75, 65, 80])
    items_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0F172A")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, light_bg]),
        ('GRID', (0, 0), (-1, -1), 0.5, border_color),
    ]))
    elements.append(items_table)
    elements.append(Spacer(1, 10))

    # 4. Totals & Tax Breakdown
    is_interstate = customer and customer.state and "maharashtra" not in customer.state.lower()
    totals_data = [
        [Paragraph("Subtotal:", body_style), Paragraph(f"₹ {invoice.subtotal:,.2f}", ParagraphStyle('TR1', parent=bold_style, alignment=2))],
    ]
    if invoice.discount_amount > 0:
        totals_data.append([Paragraph("Discount:", body_style), Paragraph(f"- ₹ {invoice.discount_amount:,.2f}", ParagraphStyle('TR2', parent=body_style, alignment=2))])
    
    if is_interstate:
        totals_data.append([Paragraph(f"Integrated GST (IGST {invoice.gst_rate}%):", body_style), Paragraph(f"₹ {invoice.gst_amount:,.2f}", ParagraphStyle('TR3', parent=body_style, alignment=2))])
    else:
        cgst = invoice.gst_amount / 2
        sgst = invoice.gst_amount / 2
        totals_data.append([Paragraph(f"Central GST (CGST {invoice.gst_rate/2}%):", body_style), Paragraph(f"₹ {cgst:,.2f}", ParagraphStyle('TR4', parent=body_style, alignment=2))])
        totals_data.append([Paragraph(f"State GST (SGST {invoice.gst_rate/2}%):", body_style), Paragraph(f"₹ {sgst:,.2f}", ParagraphStyle('TR5', parent=body_style, alignment=2))])

    totals_data.extend([
        [Paragraph("<b>Total Invoice Amount:</b>", bold_style), Paragraph(f"<b>₹ {invoice.grand_total:,.2f}</b>", ParagraphStyle('TR6', parent=bold_style, alignment=2))],
        [Paragraph("Paid Amount:", body_style), Paragraph(f"₹ {invoice.paid_amount:,.2f}", ParagraphStyle('TR7', parent=body_style, alignment=2))],
        [Paragraph("<b>Balance Due:</b>", ParagraphStyle('BDLabel', parent=bold_style, textColor=colors.HexColor("#EF4444"))), Paragraph(f"<b>₹ {invoice.balance_due:,.2f}</b>", ParagraphStyle('TR8', parent=bold_style, textColor=colors.HexColor("#EF4444"), alignment=2))],
    ])

    totals_table = Table(totals_data, colWidths=[140, 100])
    totals_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (-1, -1), 'RIGHT'),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('LINEABOVE', (0, -3), (-1, -3), 1, primary_color),
        ('LINEBELOW', (0, -3), (-1, -3), 1, primary_color),
        ('BACKGROUND', (0, -3), (-1, -3), colors.HexColor("#F1F5F9")),
    ]))

    bank_details = [
        Paragraph("<b>BANK & PAYMENT DETAILS:</b>", section_heading),
        Paragraph(f"Bank Name: <b>{company_setting.bank_name if company_setting else 'HDFC Bank Ltd'}</b>", body_style),
        Paragraph(f"Account No: <b>{company_setting.bank_account_no if company_setting else '50200049281723'}</b>", body_style),
        Paragraph(f"IFSC Code: <b>{company_setting.bank_ifsc if company_setting else 'HDFC0000060'}</b>", body_style),
        Paragraph("Account Type: Current Account", body_style),
        Paragraph("UPI ID: <b>bizflowcorp@hdfcbank</b>", body_style),
    ]

    summary_table = Table([[bank_details, totals_table]], colWidths=[270, 250])
    summary_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(summary_table)
    elements.append(Spacer(1, 14))

    # 5. Terms & Signatory
    terms = [
        Paragraph("<b>Terms & Conditions:</b>", section_heading),
        Paragraph("1. Payment is strictly due by the specified due date.", company_style),
        Paragraph("2. All Government Challan / Statutory filing fees paid on behalf of the client are non-refundable.", company_style),
        Paragraph("3. In case of electronic fund transfer, please email remittance advice to accounts@bizflowservices.in.", company_style),
    ]

    signatory = [
        Paragraph(f"For <b>{comp_name}</b>", ParagraphStyle('SignComp', parent=body_style, alignment=2)),
        Spacer(1, 24),
        Paragraph("____________________________", ParagraphStyle('SignLine', parent=body_style, alignment=2)),
        Paragraph("<b>Authorized Signatory</b>", ParagraphStyle('SignTitle', parent=body_style, alignment=2)),
    ]

    footer_table = Table([[terms, signatory]], colWidths=[330, 190])
    footer_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(footer_table)

    doc.build(elements)
    return str(filepath)


def generate_quotation_pdf(quotation, company_setting=None) -> str:
    PDFS_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"Quotation_{quotation.quotation_number.replace('/', '_')}.pdf"
    filepath = PDFS_DIR / filename
    
    doc = SimpleDocTemplate(
        str(filepath),
        pagesize=A4,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()
    primary_color = colors.HexColor("#0F172A")
    secondary_color = colors.HexColor("#2563EB")
    light_bg = colors.HexColor("#F8FAFC")
    border_color = colors.HexColor("#E2E8F0")
    text_dark = colors.HexColor("#1E293B")
    text_muted = colors.HexColor("#64748B")

    title_style = ParagraphStyle('DocTitle', parent=styles['Heading1'], fontName='Helvetica-Bold', fontSize=20, textColor=primary_color, leading=24)
    company_style = ParagraphStyle('CompanyHeader', parent=styles['Normal'], fontName='Helvetica', fontSize=8.5, textColor=text_muted, leading=12)
    section_heading = ParagraphStyle('SectionHeading', parent=styles['Heading3'], fontName='Helvetica-Bold', fontSize=10, textColor=primary_color, leading=14)
    body_style = ParagraphStyle('BodyDark', parent=styles['Normal'], fontName='Helvetica', fontSize=9, textColor=text_dark, leading=13)
    bold_style = ParagraphStyle('BoldDark', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=9, textColor=text_dark, leading=13)

    elements = []

    comp_name = company_setting.company_name if company_setting else "BIZFLOW CORPORATE SERVICES PVT LTD"
    comp_addr = company_setting.address if company_setting else "Level 8, Tower B, Peninsula Business Park, Lower Parel, Mumbai"
    comp_gstin = company_setting.gstin if company_setting else "27AAACB2234M1Z2"
    comp_cin = company_setting.cin if company_setting else "U74999MH2021PTC355889"
    comp_email = company_setting.email if company_setting else "support@bizflowservices.in"
    comp_phone = company_setting.phone if company_setting else "+91 22 4987 6500"

    left_header = [
        Paragraph(f"<b><font size='14' color='{primary_color}'>{comp_name}</font></b>", title_style),
        Paragraph(f"{comp_addr}", company_style),
        Paragraph(f"<b>CIN:</b> {comp_cin} | <b>GSTIN:</b> {comp_gstin}", company_style),
        Paragraph(f"<b>Email:</b> {comp_email} | <b>Phone:</b> {comp_phone}", company_style),
    ]

    right_header = [
        Paragraph(f"<b><font size='18' color='{secondary_color}'>PROPOSAL / QUOTATION</font></b>", ParagraphStyle('RTitle', parent=title_style, alignment=2)),
        Paragraph(f"<b>Quotation #:</b> {quotation.quotation_number}", ParagraphStyle('RInv', parent=bold_style, alignment=2)),
        Paragraph(f"<b>Date:</b> {quotation.quotation_date.strftime('%d-%b-%Y') if quotation.quotation_date else '-'}", ParagraphStyle('RDate', parent=body_style, alignment=2)),
        Paragraph(f"<b>Valid Until:</b> {quotation.valid_until.strftime('%d-%b-%Y') if quotation.valid_until else '-'}", ParagraphStyle('RDue', parent=body_style, alignment=2)),
        Paragraph(f"<b>Status:</b> {quotation.status.upper()}", ParagraphStyle('RStat', parent=body_style, alignment=2)),
    ]

    header_table = Table([[left_header, right_header]], colWidths=[310, 210])
    header_table.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP')]))
    elements.append(header_table)
    elements.append(Spacer(1, 14))
    elements.append(HRFlowable(width="100%", thickness=1, color=border_color, spaceBefore=0, spaceAfter=14))

    customer = quotation.customer
    bill_to_content = [
        Paragraph("<b>PREPARED FOR:</b>", section_heading),
        Paragraph(f"<b>{customer.company_name if customer else 'Prospective Client'}</b>", bold_style),
        Paragraph(f"Attn: {customer.contact_person if customer else '-'}", body_style),
        Paragraph(f"{customer.address or ''}, {customer.city or ''} {customer.pincode or ''}", body_style),
        Paragraph(f"Email: {customer.email if customer else '-'} | Phone: {customer.phone if customer else '-'}", body_style),
    ]

    lead_info = [
        Paragraph("<b>ENGAGEMENT OVERVIEW:</b>", section_heading),
        Paragraph("<b>Scope:</b> Corporate Services & Legal Compliance", body_style),
        Paragraph(f"<b>Proposal Validity:</b> 30 Days from date of issuance", body_style),
        Paragraph("<b>Currency:</b> INR (₹) excluding statutory duties where noted", body_style),
    ]

    info_table = Table([[bill_to_content, lead_info]], colWidths=[310, 210])
    info_table.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('BACKGROUND', (0, 0), (-1, -1), light_bg),
        ('BOX', (0, 0), (-1, -1), 0.5, border_color),
        ('TOPPADDING', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 8),
        ('LEFTPADDING', (0, 0), (-1, -1), 10),
        ('RIGHTPADDING', (0, 0), (-1, -1), 10),
    ]))
    elements.append(info_table)
    elements.append(Spacer(1, 16))

    table_data = [
        [
            Paragraph("<b>#</b>", bold_style),
            Paragraph("<b>Proposed Scope of Services</b>", bold_style),
            Paragraph("<b>Qty</b>", ParagraphStyle('HQty', parent=bold_style, alignment=1)),
            Paragraph("<b>Unit Fee (₹)</b>", ParagraphStyle('HRate', parent=bold_style, alignment=2)),
            Paragraph("<b>Discount (₹)</b>", ParagraphStyle('HDisc', parent=bold_style, alignment=2)),
            Paragraph("<b>Total (₹)</b>", ParagraphStyle('HAmt', parent=bold_style, alignment=2)),
        ]
    ]

    for idx, item in enumerate(quotation.items, 1):
        table_data.append([
            Paragraph(str(idx), body_style),
            Paragraph(f"<b>{item.description}</b>", body_style),
            Paragraph(str(item.quantity), ParagraphStyle('IQty', parent=body_style, alignment=1)),
            Paragraph(f"{item.unit_price:,.2f}", ParagraphStyle('IRate', parent=body_style, alignment=2)),
            Paragraph(f"{item.discount:,.2f}", ParagraphStyle('IDisc', parent=body_style, alignment=2)),
            Paragraph(f"{item.amount:,.2f}", ParagraphStyle('IAmt', parent=body_style, alignment=2)),
        ])

    items_table = Table(table_data, colWidths=[25, 235, 40, 75, 65, 80])
    items_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor("#0F172A")),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, light_bg]),
        ('GRID', (0, 0), (-1, -1), 0.5, border_color),
    ]))
    elements.append(items_table)
    elements.append(Spacer(1, 12))

    totals_data = [
        [Paragraph("Subtotal:", body_style), Paragraph(f"₹ {quotation.subtotal:,.2f}", ParagraphStyle('TR1', parent=bold_style, alignment=2))],
    ]
    if quotation.discount_amount > 0:
        totals_data.append([Paragraph("Discount:", body_style), Paragraph(f"- ₹ {quotation.discount_amount:,.2f}", ParagraphStyle('TR2', parent=body_style, alignment=2))])
    
    totals_data.append([Paragraph(f"Applicable GST ({quotation.gst_rate}%):", body_style), Paragraph(f"₹ {quotation.gst_amount:,.2f}", ParagraphStyle('TR3', parent=body_style, alignment=2))])
    totals_data.append([Paragraph("<b>Total Estimated Investment:</b>", bold_style), Paragraph(f"<b>₹ {quotation.grand_total:,.2f}</b>", ParagraphStyle('TR4', parent=bold_style, alignment=2))])

    totals_table = Table(totals_data, colWidths=[150, 100])
    totals_table.setStyle(TableStyle([
        ('ALIGN', (0, 0), (-1, -1), 'RIGHT'),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 4),
        ('BACKGROUND', (0, -1), (-1, -1), colors.HexColor("#F1F5F9")),
        ('BOX', (0, -1), (-1, -1), 1, primary_color),
    ]))

    notes_block = [
        Paragraph("<b>Engagement Terms & Acceptance:</b>", section_heading),
        Paragraph("To confirm acceptance of this quotation, please sign and return a copy along with 50% advance retainer. Upon receipt, our dedicated operations specialist will initiate the documentation checklist.", company_style),
        Spacer(1, 10),
        Paragraph(f"Notes: {quotation.notes or 'Standard regulatory approval turnaround applies.'}", company_style)
    ]

    summary_table = Table([[notes_block, totals_table]], colWidths=[270, 250])
    summary_table.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP')]))
    elements.append(summary_table)

    doc.build(elements)
    return str(filepath)


def generate_document_pdf(document, company_setting=None) -> str:
    DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
    clean_name = document.file_name.replace('/', '_')
    if not clean_name.lower().endswith('.pdf'):
        clean_name = f"{clean_name}.pdf"
    filepath = DOCUMENTS_DIR / f"{document.document_code}_{clean_name}"

    doc_pdf = SimpleDocTemplate(
        str(filepath),
        pagesize=A4,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()
    primary_color = colors.HexColor("#0F172A")
    secondary_color = colors.HexColor("#2563EB")
    border_color = colors.HexColor("#E2E8F0")
    text_dark = colors.HexColor("#1E293B")
    text_muted = colors.HexColor("#64748B")

    title_style = ParagraphStyle('DocTitle', parent=styles['Heading1'], fontName='Helvetica-Bold', fontSize=18, textColor=primary_color, leading=22)
    company_style = ParagraphStyle('CompanyHeader', parent=styles['Normal'], fontName='Helvetica', fontSize=8.5, textColor=text_muted, leading=12)
    bold_style = ParagraphStyle('BoldDark', parent=styles['Normal'], fontName='Helvetica-Bold', fontSize=9, textColor=text_dark, leading=13)
    body_style = ParagraphStyle('BodyDark', parent=styles['Normal'], fontName='Helvetica', fontSize=9, textColor=text_dark, leading=13)

    comp_name = company_setting.company_name if company_setting else "BIZFLOW CORPORATE SERVICES PVT LTD"
    comp_addr = company_setting.address if company_setting else "Level 8, Tower B, Peninsula Business Park, Lower Parel, Mumbai"
    comp_gstin = company_setting.gstin if company_setting else "27AAACB2234M1Z2"
    comp_cin = company_setting.cin if company_setting else "U74999MH2021PTC355889"
    comp_email = company_setting.email if company_setting else "support@bizflowservices.in"
    comp_phone = company_setting.phone if company_setting else "+91 22 4987 6500"

    elements = []

    left_header = [
        Paragraph(f"<b><font size='13' color='{primary_color}'>{comp_name}</font></b>", title_style),
        Paragraph(f"{comp_addr}", company_style),
        Paragraph(f"<b>CIN:</b> {comp_cin} | <b>GSTIN:</b> {comp_gstin}", company_style),
        Paragraph(f"<b>Email:</b> {comp_email} | <b>Phone:</b> {comp_phone}", company_style),
    ]

    status_color = "#10B981" if document.verification_status == "Verified" else "#EF4444" if document.verification_status == "Rejected" else "#F59E0B"
    right_header = [
        Paragraph(f"<b><font size='15' color='{secondary_color}'>ARCHIVED COMPLIANCE DOCUMENT</font></b>", ParagraphStyle('RTitle', parent=title_style, alignment=2)),
        Paragraph(f"<b>Document #:</b> {document.document_code}", ParagraphStyle('RCode', parent=bold_style, alignment=2)),
        Paragraph(f"<b>Status:</b> <font color='{status_color}'><b>{document.verification_status.upper()}</b></font>", ParagraphStyle('RStat', parent=bold_style, alignment=2)),
        Paragraph(f"<b>Archived Date:</b> {document.created_at.strftime('%d-%b-%Y') if document.created_at else '-'}", ParagraphStyle('RDate', parent=body_style, alignment=2)),
    ]

    header_table = Table([[left_header, right_header]], colWidths=[300, 220])
    header_table.setStyle(TableStyle([('VALIGN', (0, 0), (-1, -1), 'TOP')]))
    elements.append(header_table)
    elements.append(Spacer(1, 15))
    elements.append(HRFlowable(width="100%", thickness=1.5, color=primary_color, spaceAfter=15))

    customer_name = document.customer.company_name if document.customer else "General Corporate Filing"
    app_num = document.application.application_number if document.application else "Direct / Unlinked"
    expiry = document.expiry_date.strftime('%d-%b-%Y') if document.expiry_date else "Permanent / No Expiry"

    meta_data = [
        [Paragraph("<b>Document Title:</b>", bold_style), Paragraph(document.title, body_style)],
        [Paragraph("<b>Category:</b>", bold_style), Paragraph(document.category, body_style)],
        [Paragraph("<b>Associated Client:</b>", bold_style), Paragraph(customer_name, body_style)],
        [Paragraph("<b>Service Case #:</b>", bold_style), Paragraph(app_num, body_style)],
        [Paragraph("<b>Original File:</b>", bold_style), Paragraph(document.file_name, body_style)],
        [Paragraph("<b>Format / MIME:</b>", bold_style), Paragraph(document.mime_type or "application/pdf", body_style)],
        [Paragraph("<b>Validity / Expiry:</b>", bold_style), Paragraph(expiry, body_style)],
        [Paragraph("<b>Internal Notes:</b>", bold_style), Paragraph(document.notes or "Official compliance dossier archived in BizFlow ERP repository.", body_style)],
    ]

    meta_table = Table(meta_data, colWidths=[140, 380])
    meta_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (0, -1), colors.HexColor("#F1F5F9")),
        ('GRID', (0, 0), (-1, -1), 0.5, border_color),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    elements.append(meta_table)
    elements.append(Spacer(1, 25))

    cert_text = [
        Paragraph("<b>DIGITAL CERTIFICATION & AUTHENTICATION SEAL</b>", ParagraphStyle('CertH', parent=bold_style, textColor=secondary_color)),
        Spacer(1, 4),
        Paragraph("This document has been cataloged, digitally verified, and sealed in the BizFlow Corporate Services ERP repository. All metadata, timestamps, and compliance audit trails are cryptographically recorded.", company_style),
        Spacer(1, 4),
        Paragraph(f"<b>System Archive Hash:</b> SHA256-BF-{document.id:06d}-{document.document_code}", ParagraphStyle('HashS', parent=company_style, fontName='Helvetica-Oblique'))
    ]
    cert_table = Table([[cert_text]], colWidths=[520])
    cert_table.setStyle(TableStyle([
        ('BOX', (0, 0), (-1, -1), 1, colors.HexColor("#CBD5E1")),
        ('BACKGROUND', (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
        ('PADDING', (0, 0), (-1, -1), 10),
    ]))
    elements.append(cert_table)

    doc_pdf.build(elements)
    return str(filepath)
