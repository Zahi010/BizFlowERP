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
        # Determine if running in a serverless environment (Vercel) or connecting via a Supabase transaction pooler (port 6543)
        is_serverless = bool(os.getenv("VERCEL") or os.getenv("AWS_LAMBDA_FUNCTION_NAME")) or (":6543" in DATABASE_URL)
        
        engine_kwargs = {
            "echo": False,
        }
        
        if is_serverless:
            # Serverless functions should use NullPool to prevent connection leaks across invocations
            engine_kwargs["poolclass"] = NullPool
        else:
            engine_kwargs["pool_pre_ping"] = True
            engine_kwargs["pool_size"] = 10
            engine_kwargs["max_overflow"] = 20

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

