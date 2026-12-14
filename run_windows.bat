@echo off
start "CASCADE Backend" cmd /k "cd /d %~dp0backend && if not exist .venv py -m venv .venv && call .venv\Scripts\activate && pip install -r requirements.txt && uvicorn app.main:app --reload --port 8000"
timeout /t 2 >nul
start "CASCADE Frontend" cmd /k "cd /d %~dp0frontend && npm install && npm run dev"
echo CASCADE launch commands opened in two terminals.
echo Backend: http://127.0.0.1:8000/docs
 echo Frontend: http://localhost:5173
