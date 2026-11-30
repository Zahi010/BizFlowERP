import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from sqlalchemy.pool import NullPool
from app.config import DATABASE_URL
import logging

logger = logging.getLogger("bizflow.database")
logging.basicConfig(level=logging.INFO)

Base = declarative_base()

def get_engine():
    try:
        # Optimize connection settings for Supabase Transaction Pooler (port 6543)
        # Using a small QueuePool with pool_pre_ping prevents TLS re-negotiation latency on every request
        # while staying well within Supabase's transaction pooler concurrency limits.
        engine_kwargs = {
            "echo": False,
            "pool_pre_ping": True,
            "pool_size": 5,
            "max_overflow": 10,
            "pool_recycle": 300,
        }

        # Try primary DATABASE_URL (PostgreSQL / Supabase)
        engine = create_engine(DATABASE_URL, **engine_kwargs)
        # Test connection
        with engine.connect() as conn:
            logger.info("Connected successfully to primary database.")
        return engine
    except Exception as e:
        logger.warning(f"Failed to connect to primary database ({DATABASE_URL}): {e}. Falling back to SQLite.")
        sqlite_engine = create_engine(
            "sqlite:///./bizflow_fallback.db",
            connect_args={"check_same_thread": False},
            echo=False
        )
        return sqlite_engine

engine = get_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

