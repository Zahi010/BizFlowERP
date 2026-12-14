import html
import logging
import smtplib
import time
from datetime import datetime
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Optional

from sqlalchemy.orm import Session

from app.config import (
    APP_BASE_URL,
    EMAIL_ENABLED,
    SMTP_FROM_EMAIL,
    SMTP_FROM_NAME,
    SMTP_HOST,
    SMTP_PASSWORD,
    SMTP_PORT,
    SMTP_USER,
)
from app.models import CompanySetting, EmailLog, EmailPreference

logger = logging.getLogger(__name__)

DEFAULT_EMAIL_PREFERENCES = [
    ("portal_invite", "Client Portal Invitation", "Client"),
    ("portal_revoked", "Client Portal Access Revoked", "Client"),
    ("password_reset", "Password Reset / Change", "Client / Employee"),
    ("staff_created", "Staff Account Created", "Employee"),
    ("new_application", "New Service Application", "Administrator"),
    ("lead_assigned", "Lead Assignment", "Consultant"),
    ("case_assigned", "Case / Application Assignment", "Consultant"),
    ("application_status", "Application Status Changed", "Client"),
    ("document_status", "Document Verified or Rejected", "Client"),
    ("quotation_generated", "Quotation Generated", "Client"),
    ("invoice_generated", "Invoice Generated", "Client"),
    ("utr_submitted", "UTR Payment Submitted", "Accountant"),
    ("payment_confirmed", "Payment Confirmed", "Client"),
    ("utr_rejected", "UTR Payment Rejected", "Client"),
]


def ensure_email_preferences(db: Session) -> list[EmailPreference]:
    existing = {p.event_type: p for p in db.query(EmailPreference).all()}
    added = False
    for event_type, label, recipient_role in DEFAULT_EMAIL_PREFERENCES:
        if event_type not in existing:
            pref = EmailPreference(
                event_type=event_type,
                label=label,
                recipient_role=recipient_role,
                is_enabled=True,
            )
            db.add(pref)
            added = True
    if added:
        db.commit()
    return db.query(EmailPreference).order_by(EmailPreference.id).all()


def is_email_event_enabled(db: Session, event_type: str) -> bool:
    if event_type == "test_email":
        return True
    ensure_email_preferences(db)
    pref = db.query(EmailPreference).filter(EmailPreference.event_type == event_type).first()
    return bool(pref.is_enabled) if pref else True


def render_branded_html(
    db: Session,
    headline: str,
    body_html: str,
    cta_text: Optional[str] = None,
    cta_url: Optional[str] = None,
) -> str:
    company = db.query(CompanySetting).first()
    company_name = html.escape(company.company_name if company else "BizFlow Corporate Services Pvt Ltd")
    support_email = html.escape(company.email if company else "support@bizflowservices.in")
    support_phone = html.escape(company.phone if company else "")
    address = html.escape(company.address if company else "")

    cta_block = ""
    if cta_text and cta_url:
        safe_url = html.escape(cta_url, quote=True)
        safe_cta = html.escape(cta_text)
        cta_block = f"""
        <div style="margin: 24px 0 8px 0;">
          <a href="{safe_url}" style="display:inline-block;background:#4f46e5;color:#ffffff;text-decoration:none;font-weight:600;font-size:14px;padding:12px 24px;border-radius:8px;">
            {safe_cta}
          </a>
        </div>
        """

    return f"""<!DOCTYPE html>
<html lang="en">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f1f5f9;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#0f172a;padding:20px 28px;">
              <div style="font-size:18px;font-weight:700;color:#ffffff;letter-spacing:0.3px;">{company_name}</div>
              <div style="font-size:12px;color:#94a3b8;margin-top:2px;">Automated Notification</div>
            </td>
          </tr>
          <tr>
            <td style="padding:28px;">
              <h2 style="margin:0 0 14px 0;font-size:18px;font-weight:700;color:#0f172a;">{html.escape(headline)}</h2>
              <div style="font-size:14px;line-height:1.6;color:#334155;">
                {body_html}
              </div>
              {cta_block}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;padding:16px 28px;border-top:1px solid #e2e8f0;font-size:11px;color:#64748b;line-height:1.5;">
              <div><strong>{company_name}</strong></div>
              <div>{address}</div>
              <div>Support: {support_email}{f" | {support_phone}" if support_phone else ""}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>"""


def _send_via_smtp(to_email: str, subject: str, html_body: str) -> None:
    if not SMTP_USER or not SMTP_PASSWORD:
        raise RuntimeError("SMTP_USER or SMTP_PASSWORD is not configured.")

    from_addr = SMTP_FROM_EMAIL or SMTP_USER
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"{SMTP_FROM_NAME} <{from_addr}>"
    msg["To"] = to_email
    msg.attach(MIMEText(html_body, "html", "utf-8"))

    if SMTP_PORT == 465:
        with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=10) as server:
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.sendmail(from_addr, [to_email], msg.as_string())
    else:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=10) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(SMTP_USER, SMTP_PASSWORD)
            server.sendmail(from_addr, [to_email], msg.as_string())


def send_event_email(
    db: Session,
    event_type: str,
    recipient_email: Optional[str],
    subject: str,
    headline: str,
    body_html: str,
    cta_text: Optional[str] = None,
    cta_url: Optional[str] = None,
    idempotency_key: Optional[str] = None,
) -> Optional[EmailLog]:
    """
    Sends a branded email if EMAIL_ENABLED and the event preference is enabled.
    Prevents duplicates via idempotency_key and never raises to callers.
    """
    if not recipient_email or "@" not in recipient_email:
        return None
    if not EMAIL_ENABLED:
        return None

    try:
        if not is_email_event_enabled(db, event_type):
            return None

        if idempotency_key:
            existing = db.query(EmailLog).filter(EmailLog.idempotency_key == idempotency_key).first()
            if existing and existing.status == "sent":
                return existing

        html_body = render_branded_html(db, headline, body_html, cta_text=cta_text, cta_url=cta_url or APP_BASE_URL)
        log = EmailLog(
            recipient_email=recipient_email.strip(),
            subject=subject[:255],
            event_type=event_type,
            idempotency_key=idempotency_key,
            status="pending",
            attempts=0,
        )
        db.add(log)
        db.commit()
        db.refresh(log)

        last_err = None
        for attempt in range(1, 3):
            log.attempts = attempt
            try:
                _send_via_smtp(log.recipient_email, subject, html_body)
                log.status = "sent"
                log.sent_at = datetime.utcnow()
                log.error_message = None
                db.commit()
                return log
            except Exception as exc:
                last_err = str(exc)
                if attempt < 2:
                    time.sleep(0.5)

        log.status = "failed"
        log.error_message = (last_err or "Unknown SMTP error")[:500]
        db.commit()
        return log
    except Exception as exc:
        logger.warning("Email notification skipped (%s): %s", event_type, exc)
        try:
            db.rollback()
        except Exception:
            pass
        return None
