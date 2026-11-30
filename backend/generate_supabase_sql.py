import os
import sys
from pathlib import Path
import json

backend_dir = Path(__file__).resolve().parent
sys.path.insert(0, str(backend_dir))

from app.database import Base, engine, SessionLocal
from app.models import (
    Role, User, Employee, Customer, Lead, FollowUp, ServiceCategory,
    ServiceApplication, ApplicationStatusHistory, Document, Quotation,
    QuotationItem, Invoice, InvoiceItem, Payment, Expense, Task,
    Notification, CompanySetting
)
from sqlalchemy.schema import CreateTable, CreateIndex

def generate_sql():
    output_path = backend_dir.parent / "supabase_schema.sql"
    print(f"Generating Supabase SQL schema at {output_path}...")

    db = SessionLocal()
    lines = []
    lines.append("-- ============================================================================")
    lines.append("-- BizFlow Corporate Services ERP - Supabase PostgreSQL Schema & Seed Data")
    lines.append("-- Generated for production deployment on Supabase")
    lines.append("-- ============================================================================\n")
    lines.append("BEGIN;\n")

    # Order of tables for foreign key dependency
    tables = [
        Role.__table__,
        User.__table__,
        Employee.__table__,
        Customer.__table__,
        Lead.__table__,
        ServiceCategory.__table__,
        ServiceApplication.__table__,
        FollowUp.__table__,
        ApplicationStatusHistory.__table__,
        Document.__table__,
        Quotation.__table__,
        QuotationItem.__table__,
        Invoice.__table__,
        InvoiceItem.__table__,
        Payment.__table__,
        Expense.__table__,
        Task.__table__,
        Notification.__table__,
        CompanySetting.__table__,
    ]

    lines.append("-- ----------------------------------------------------------------------------")
    lines.append("-- 1. CREATE TABLES")
    lines.append("-- ----------------------------------------------------------------------------\n")

    for table in tables:
        ddl = str(CreateTable(table).compile(engine)).strip()
        # Ensure IF NOT EXISTS for tables
        if ddl.startswith("CREATE TABLE "):
            ddl = ddl.replace("CREATE TABLE ", "CREATE TABLE IF NOT EXISTS ", 1)
        lines.append(f"{ddl};\n")
        # Add indexes
        for index in table.indexes:
            idx_ddl = str(CreateIndex(index).compile(engine)).strip()
            # Ensure IF NOT EXISTS for indexes
            if idx_ddl.startswith("CREATE UNIQUE INDEX "):
                idx_ddl = idx_ddl.replace("CREATE UNIQUE INDEX ", "CREATE UNIQUE INDEX IF NOT EXISTS ", 1)
            elif idx_ddl.startswith("CREATE INDEX "):
                idx_ddl = idx_ddl.replace("CREATE INDEX ", "CREATE INDEX IF NOT EXISTS ", 1)
            lines.append(f"{idx_ddl};\n")

    lines.append("\n-- ----------------------------------------------------------------------------")
    lines.append("-- 2. SEED INITIAL DATA")
    lines.append("-- ----------------------------------------------------------------------------\n")

    model_list = [
        (Role, "roles"),
        (CompanySetting, "company_settings"),
        (User, "users"),
        (Employee, "employees"),
        (ServiceCategory, "service_categories"),
        (Customer, "customers"),
        (Lead, "leads"),
        (ServiceApplication, "service_applications"),
        (FollowUp, "follow_ups"),
        (ApplicationStatusHistory, "application_status_history"),
        (Document, "documents"),
        (Quotation, "quotations"),
        (QuotationItem, "quotation_items"),
        (Invoice, "invoices"),
        (InvoiceItem, "invoice_items"),
        (Payment, "payments"),
        (Expense, "expenses"),
        (Task, "tasks"),
        (Notification, "notifications"),
    ]

    for model, table_name in model_list:
        records = db.query(model).order_by(model.id).all()
        if not records:
            continue

        lines.append(f"-- Data for {table_name} ({len(records)} records)")
        columns = [c.name for c in model.__table__.columns]

        for r in records:
            col_names = []
            val_strs = []
            for col in columns:
                val = getattr(r, col, None)
                col_names.append(f'"{col}"')
                if val is None:
                    val_strs.append("NULL")
                elif isinstance(val, bool):
                    val_strs.append("TRUE" if val else "FALSE")
                elif isinstance(val, (int, float)):
                    val_strs.append(str(val))
                elif isinstance(val, (dict, list)):
                    json_str = json.dumps(val).replace("'", "''")
                    val_strs.append(f"'{json_str}'::json")
                else:
                    clean_str = str(val).replace("'", "''")
                    val_strs.append(f"'{clean_str}'")

            sql = f"INSERT INTO \"{table_name}\" ({', '.join(col_names)}) VALUES ({', '.join(val_strs)}) ON CONFLICT (id) DO NOTHING;"
            lines.append(sql)

        # Sequence reset so subsequent inserts in Supabase won't collide with existing IDs
        lines.append(f"SELECT setval(pg_get_serial_sequence('\"{table_name}\"', 'id'), COALESCE((SELECT MAX(id) FROM \"{table_name}\"), 1));\n")

    lines.append("COMMIT;\n")

    db.close()

    with open(output_path, "w", encoding="utf-8") as f:
        f.write("\n".join(lines))

    print(f"Schema and seed successfully exported to {output_path} ({len(lines)} lines)")

if __name__ == "__main__":
    generate_sql()
