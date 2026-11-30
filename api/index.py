import sys
import os
from pathlib import Path

# Add project root and backend directory to sys.path so 'app' package is discoverable
ROOT_DIR = Path(__file__).resolve().parent.parent
BACKEND_DIR = ROOT_DIR / "backend"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(1, str(ROOT_DIR))

# Import the FastAPI ASGI app from backend/app/main.py
from app.main import app

# Vercel Serverless Python looks for 'app' or 'handler'
handler = app
