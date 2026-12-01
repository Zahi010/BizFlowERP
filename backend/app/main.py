import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.config import UPLOAD_DIR
from app.database import Base, engine
from app.routers import (
    auth, dashboard, crm, services, documents, finance,
    employees, reports, notifications, settings, search, portal
)

# Ensure all database tables exist
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="BizFlow – Corporate Services Management ERP",
    version="1.0.0",
    description="Enterprise-grade ERP & CRM platform for Corporate Services Management inspired by TRANSMAS"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount upload storage
if os.path.exists(UPLOAD_DIR):
    app.mount("/uploads", StaticFiles(directory=str(UPLOAD_DIR)), name="uploads")

# Include Routers
app.include_router(auth.router)
app.include_router(dashboard.router)
app.include_router(crm.router)
app.include_router(services.router)
app.include_router(documents.router)
app.include_router(finance.router)
app.include_router(employees.router)
app.include_router(reports.router)
app.include_router(notifications.router)
app.include_router(settings.router)
app.include_router(search.router)
app.include_router(portal.router)

@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "app": "BizFlow Corporate Services ERP",
        "version": "1.0.0",
        "mode": "Enterprise Prototype"
    }
