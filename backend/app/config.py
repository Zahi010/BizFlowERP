import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent

# Load environment variables from .env if present
try:
    from dotenv import load_dotenv
    load_dotenv(BASE_DIR.parent / ".env")
    load_dotenv(BASE_DIR / ".env")
except Exception:
    pass

# Database configuration: reads DATABASE_URL from environment (.env / Vercel)
raw_db_url = os.getenv("DATABASE_URL", "sqlite:///./bizflow.db").strip().strip("'\"")

# Supabase and generic PostgreSQL connection string normalization:
# Supabase provides URLs like:
#   postgresql://postgres.[project-ref]:[password]@aws-0-[region].pooler.supabase.com:6543/postgres?sslmode=require
#   postgres://postgres:[password]@db.[project-ref].supabase.co:5432/postgres
# SQLAlchemy 2.0+ requires dialect+driver format (postgresql+psycopg2://)
if raw_db_url.startswith("postgres://"):
    DATABASE_URL = raw_db_url.replace("postgres://", "postgresql+psycopg2://", 1)
elif raw_db_url.startswith("postgresql://") and not raw_db_url.startswith("postgresql+psycopg2://"):
    DATABASE_URL = raw_db_url.replace("postgresql://", "postgresql+psycopg2://", 1)
else:
    DATABASE_URL = raw_db_url

# JWT Secret
SECRET_KEY = os.getenv("SECRET_KEY", "bizflow-enterprise-corporate-services-erp-secret-key-2026")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24  # 24 hours

# Storage paths: handle Vercel serverless read-only filesystem by using /tmp
IS_VERCEL = bool(os.getenv("VERCEL") or os.getenv("AWS_LAMBDA_FUNCTION_NAME"))
if IS_VERCEL:
    UPLOAD_DIR = Path("/tmp/uploads")
else:
    UPLOAD_DIR = BASE_DIR / "uploads"

try:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    DOCUMENTS_DIR = UPLOAD_DIR / "documents"
    DOCUMENTS_DIR.mkdir(parents=True, exist_ok=True)
    PDFS_DIR = UPLOAD_DIR / "pdfs"
    PDFS_DIR.mkdir(parents=True, exist_ok=True)
    RECEIPTS_DIR = UPLOAD_DIR / "receipts"
    RECEIPTS_DIR.mkdir(parents=True, exist_ok=True)
except Exception:
    DOCUMENTS_DIR = UPLOAD_DIR / "documents"
    PDFS_DIR = UPLOAD_DIR / "pdfs"
    RECEIPTS_DIR = UPLOAD_DIR / "receipts"

# Default GST settings
DEFAULT_GST_RATE = 18.0
CURRENCY_CODE = "INR"
CURRENCY_SYMBOL = "₹"

# Environment & Security Configuration (Fail-Secure by default)
ENVIRONMENT = os.getenv("ENVIRONMENT", "production").strip().lower()
# Demo user switching is strictly forbidden in production and on Vercel deployments.
# It can only be active if ENVIRONMENT is explicitly "development" AND ENABLE_DEMO_SWITCHING is "true".
ENABLE_DEMO_SWITCHING = (
    ENVIRONMENT == "development" 
    and not IS_VERCEL 
    and os.getenv("ENABLE_DEMO_SWITCHING", "false").strip().lower() in ("true", "1", "yes")
)

# Email / Gmail SMTP Configuration
EMAIL_ENABLED = os.getenv("EMAIL_ENABLED", "true").strip().lower() in ("true", "1", "yes")
SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
SMTP_PORT = int(os.getenv("SMTP_PORT", "587").strip() or "587")
SMTP_USER = os.getenv("SMTP_USER", "").strip()
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "").strip()
SMTP_FROM_NAME = os.getenv("SMTP_FROM_NAME", "BizFlow ERP").strip()
SMTP_FROM_EMAIL = os.getenv("SMTP_FROM_EMAIL", "").strip() or SMTP_USER
APP_BASE_URL = os.getenv("APP_BASE_URL", "https://bizflowerp.vercel.app").strip().rstrip("/")

