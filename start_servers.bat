@echo off
echo =====================================================================
echo  BIZFLOW - CORPORATE SERVICES MANAGEMENT ERP
echo =====================================================================
echo Starting PostgreSQL-backed FastAPI Backend on http://127.0.0.1:8000
start "BizFlow Backend API" cmd /k "cd backend && venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000"

timeout /t 3 /nobreak >nul

echo Starting Vite React TypeScript Frontend on http://127.0.0.1:5173
start "BizFlow Frontend App" cmd /k "cd frontend && npm run dev -- --host 127.0.0.1 --port 5173"

echo.
echo Both servers started!
echo Frontend: http://127.0.0.1:5173
echo Backend API Docs: http://127.0.0.1:8000/docs
echo Demo Credentials: admin@bizflow.in / admin123
echo =====================================================================
