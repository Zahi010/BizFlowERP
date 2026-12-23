import os
import shutil
from pathlib import Path
from datetime import datetime, date, timedelta
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query, status
from fastapi.responses import FileResponse, Response
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_, desc
from app.database import get_db
from app.models import Document, Customer, ServiceApplication, User, Notification, CompanySetting
from app.config import DOCUMENTS_DIR, APP_BASE_URL
from app.auth import get_current_user, get_current_user_flexible, require_staff_user
from app.services.email_service import send_event_email
from app.services.pdf_service import generate_document_pdf
from app.services.storage_service import (
    upload_bytes_to_supabase,
    download_bytes_from_supabase,
    delete_from_supabase,
)

router = APIRouter(prefix="/api/documents", tags=["Document Management"])

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".doc", ".docx", ".xls", ".xlsx"}
MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024  # 15 MB

@router.get("")
def get_documents(
    search: Optional[str] = None,
    category: Optional[str] = None,
    verification_status: Optional[str] = None,
    customer_id: Optional[int] = None,
    application_id: Optional[int] = None,
    expiring_soon_only: Optional[bool] = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_staff_user)
):
    query = db.query(Document).options(
        joinedload(Document.customer),
        joinedload(Document.application)
    )
    if current_user.role and current_user.role.name == "Consultant":
        emp_id = current_user.employee.id if current_user.employee else -1
        assigned_app_ids = db.query(ServiceApplication.id).filter(ServiceApplication.assigned_to_id == emp_id)
        assigned_cust_ids = db.query(ServiceApplication.customer_id).filter(ServiceApplication.assigned_to_id == emp_id)
        query = query.filter(
            or_(
                Document.uploaded_by_id == current_user.id,
                Document.application_id.in_(assigned_app_ids),
                Document.customer_id.in_(assigned_cust_ids),
            )
        )

    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Document.title.ilike(search_filter),
                Document.document_code.ilike(search_filter),
                Document.file_name.ilike(search_filter)
            )
        )
    if category and category != "All":
        query = query.filter(Document.category == category)
    if verification_status and verification_status != "All":
        query = query.filter(Document.verification_status == verification_status)
    if customer_id:
        query = query.filter(Document.customer_id == customer_id)
    if application_id:
        query = query.filter(Document.application_id == application_id)
    
    today = date.today()
    if expiring_soon_only:
        thirty_days_later = today + timedelta(days=30)
        query = query.filter(Document.expiry_date != None, Document.expiry_date <= thirty_days_later)

    documents = query.order_by(desc(Document.created_at)).all()
    results = []
    for d in documents:
        is_expiring = False
        if d.expiry_date:
            days_left = (d.expiry_date - today).days
            if days_left <= 30:
                is_expiring = True

        results.append({
            "id": d.id,
            "document_code": d.document_code,
            "title": d.title,
            "category": d.category,
            "file_name": d.file_name,
            "file_size": d.file_size,
            "mime_type": d.mime_type,
            "customer_id": d.customer_id,
            "customer_name": d.customer.company_name if d.customer else "-",
            "application_id": d.application_id,
            "application_number": d.application.application_number if d.application else "-",
            "verification_status": d.verification_status,
            "expiry_date": d.expiry_date.isoformat() if d.expiry_date else None,
            "is_expiring_soon": is_expiring,
            "notes": d.notes,
            "created_at": d.created_at.isoformat()
        })
    return results

@router.post("/upload")
async def upload_document(
    title: str = Form(...),
    category: str = Form(...),
    customer_id: Optional[int] = Form(None),
    application_id: Optional[int] = Form(None),
    verification_status: str = Form("Uploaded"),
    expiry_date: Optional[str] = Form(None),
    notes: Optional[str] = Form(None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Validate file extension
    ext = Path(file.filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file format '{ext}'. Allowed formats: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    # Read and check size
    contents = await file.read()
    if len(contents) > MAX_FILE_SIZE_BYTES:
        raise HTTPException(status_code=400, detail="File size exceeds limit of 15MB")

    count = db.query(Document).count() + 1
    doc_code = f"DOC-{count:04d}"
    clean_filename = f"{doc_code}_{Path(file.filename).name}"
    cloud_uri = upload_bytes_to_supabase(
        f"documents/{clean_filename}",
        contents,
        file.content_type or "application/octet-stream",
    )
    if cloud_uri:
        stored_path = cloud_uri
    else:
        DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
        save_path = DOCUMENTS_DIR / clean_filename
        with open(save_path, "wb") as f:
            f.write(contents)
        stored_path = str(save_path)

    parsed_expiry = None
    if expiry_date:
        try:
            parsed_expiry = datetime.strptime(expiry_date, "%Y-%m-%d").date()
        except Exception:
            pass

    doc = Document(
        document_code=doc_code,
        title=title,
        category=category,
        file_path=stored_path,
        file_name=file.filename,
        file_size=len(contents),
        mime_type=file.content_type,
        customer_id=customer_id,
        application_id=application_id,
        uploaded_by_id=current_user.id,
        verification_status=verification_status,
        expiry_date=parsed_expiry,
        notes=notes
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    return {
        "message": "Document uploaded successfully",
        "document": {
            "id": doc.id,
            "document_code": doc.document_code,
            "title": doc.title,
            "file_name": doc.file_name
        }
    }

@router.get("/{doc_id}/download")
def download_document(
    doc_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_flexible)
):
    doc = db.query(Document).options(
        joinedload(Document.customer),
        joinedload(Document.application)
    ).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    user_role = current_user.role.name if current_user.role else "Consultant"
    
    if user_role == "Client":
        if not current_user.customer_id or doc.customer_id != current_user.customer_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You do not have permission to access this document."
            )
    # Super Admin, Administrator, Manager, and Accountant have full organizational document access
    elif user_role not in ["Super Admin", "Administrator", "Manager", "Accountant"]:
        # Case workers (Employee) can access:
        # 1. Documents they personally uploaded
        # 2. Documents linked to an application assigned to them
        # 3. Documents with no assigned caseworker (unassigned general pool)
        is_uploader = (doc.uploaded_by_id == current_user.id)
        is_assigned_app = False
        is_unassigned = True

        if doc.application:
            if current_user.employee and doc.application.assigned_to_id == current_user.employee.id:
                is_assigned_app = True
            elif doc.application.assigned_to_id is not None:
                is_unassigned = False

        if not (is_uploader or is_assigned_app or is_unassigned):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied. You do not have permission to access this document."
            )
    
    safe_filename = doc.file_name.replace('/', '_')
    if not safe_filename.lower().endswith(('.pdf', '.png', '.jpg', '.jpeg', '.docx', '.xlsx')):
        safe_filename = f"{safe_filename}.pdf"

    if doc.file_path and doc.file_path.startswith("supabase://"):
        file_bytes, content_type = download_bytes_from_supabase(doc.file_path)
        return Response(
            content=file_bytes,
            media_type=doc.mime_type or content_type or "application/octet-stream",
            headers={"Content-Disposition": f'attachment; filename="{safe_filename}"'},
        )

    DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
    if not doc.file_path or not os.path.exists(doc.file_path):
        company_setting = db.query(CompanySetting).first()
        doc.file_path = generate_document_pdf(doc, company_setting)
        db.commit()

    return FileResponse(
        path=doc.file_path,
        filename=safe_filename,
        media_type=doc.mime_type or "application/pdf"
    )

@router.put("/{doc_id}/verification")
def update_verification_status(
    doc_id: int,
    status: str = Form(...),
    notes: Optional[str] = Form(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    doc.verification_status = status
    if notes:
        doc.notes = notes
    doc.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(doc)
    if doc.verification_status in ("Verified", "Rejected") and doc.customer and doc.customer.email:
        send_event_email(
            db=db,
            event_type="document_status",
            recipient_email=doc.customer.email,
            subject=f"Document {doc.verification_status}: {doc.title}",
            headline=f"Document {doc.verification_status}",
            body_html=(
                f"<p>Hello {doc.customer.contact_person},</p>"
                f"<p>Your document <strong>{doc.title}</strong> ({doc.category}) has been marked as "
                f"<strong>{doc.verification_status}</strong>.</p>"
                f"{f'<p><strong>Notes:</strong> {doc.notes}</p>' if doc.notes else ''}"
            ),
            cta_text="View Documents in Portal",
            cta_url=f"{APP_BASE_URL}/",
            idempotency_key=f"doc_status:{doc.id}:{doc.verification_status}",
        )
    return {"message": "Document verification status updated", "status": doc.verification_status}

@router.delete("/{doc_id}")
def delete_document(doc_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == doc_id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    
    # Try deleting physical file
    if doc.file_path and os.path.exists(doc.file_path):
        try:
            os.remove(doc.file_path)
        except Exception:
            pass

    db.delete(doc)
    db.commit()
    return {"message": "Document deleted successfully"}
