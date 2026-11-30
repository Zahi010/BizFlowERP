"""
Database Connection & Diagnostics Utility for BizFlow ERP
Usage:
    python test_db_connection.py
    python test_db_connection.py "postgresql://postgres.xxx:pass@aws-0-us-east-1.pooler.supabase.com:6543/postgres"
"""
import sys
import os
import urllib.parse
from pathlib import Path

# Add backend to sys.path
backend_dir = Path(__file__).resolve().parent
sys.path.insert(0, str(backend_dir))

def run_diagnostics(custom_url=None):
    from app.config import DATABASE_URL
    target_url = custom_url.strip() if custom_url else DATABASE_URL

    # Normalize dialect
    if target_url.startswith("postgres://"):
        target_url = target_url.replace("postgres://", "postgresql+psycopg2://", 1)
    elif target_url.startswith("postgresql://") and not target_url.startswith("postgresql+psycopg2://"):
        target_url = target_url.replace("postgresql://", "postgresql+psycopg2://", 1)

    try:
        parsed = urllib.parse.urlsplit(target_url)
        masked_netloc = f"{parsed.username}:****@{parsed.hostname}:{parsed.port}" if parsed.username else parsed.netloc
        masked_url = urllib.parse.urlunsplit((parsed.scheme, masked_netloc, parsed.path, parsed.query, parsed.fragment))
    except Exception:
        masked_url = "database"

    print("=" * 70)
    print("BizFlow ERP - Database Connection & Diagnostics")
    print("=" * 70)
    print(f"Target URL: {masked_url}")

    if "supabase" in target_url:
        print("[INFO] Supabase database detected.")
        if ":6543" in target_url:
            print("[INFO] Using Supabase Transaction Pooler (Port 6543) - Recommended for Vercel/serverless.")
        elif ":5432" in target_url:
            print("[INFO] Using Supabase Session Pooler or Direct connection (Port 5432).")

    from sqlalchemy import create_engine, text
    from sqlalchemy.pool import NullPool

    is_pooler = ":6543" in target_url
    engine_kwargs = {"echo": False}
    if is_pooler:
        engine_kwargs["poolclass"] = NullPool

    print("\nAttempting connection...")
    try:
        engine = create_engine(target_url, **engine_kwargs)
        with engine.connect() as conn:
            result = conn.execute(text("SELECT version();")).scalar()
            print("[SUCCESS] Connected successfully!")
            print(f"Database Engine: {result}")

            # Check existing tables
            tables_result = conn.execute(text(
                "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;"
            )).fetchall()
            table_names = [r[0] for r in tables_result]

            print(f"\nExisting Public Tables ({len(table_names)}):")
            if table_names:
                for t in table_names:
                    print(f"  - {t}")
            else:
                print("  [NOTICE] No tables found yet. Run 'python seed.py' or execute 'supabase_schema.sql' in the Supabase SQL editor.")

            # Check row counts if users table exists
            if "users" in table_names:
                user_count = conn.execute(text("SELECT count(*) FROM users;")).scalar()
                print(f"\nSeeded Users Count: {user_count}")
                if user_count > 0:
                    admin = conn.execute(text("SELECT email, full_name FROM users WHERE id = 1;")).fetchone()
                    if admin:
                        print(f"Super Admin: {admin[1]} ({admin[0]})")

    except Exception as e:
        print("\n[ERROR] Connection failed!")
        print(f"Details: {e}")
        print("\nTroubleshooting tips for Supabase:")
        print("1. If using password with special characters, ensure characters are URL-encoded (e.g. '@' -> '%40').")
        print("2. Make sure sslmode=require is in the query params: '?sslmode=require'.")
        print("3. In Supabase Dashboard -> Project Settings -> Database -> Connection string:")
        print("   Select 'URI' and mode 'Transaction' (port 6543) for Vercel/serverless environments.")
        return False

    print("\n" + "=" * 70)
    print("Diagnostics completed.")
    print("=" * 70)
    return True

if __name__ == "__main__":
    url_arg = sys.argv[1] if len(sys.argv) > 1 else None
    run_diagnostics(url_arg)
