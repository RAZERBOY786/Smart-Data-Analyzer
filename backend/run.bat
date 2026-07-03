@echo off
echo ============================
echo  Smart Data Analyzer Backend
echo ============================
echo.

cd /d "%~dp0"

echo Installing Python dependencies...
pip install -r requirements.txt

echo.
echo Starting backend server on http://localhost:5000
echo Press Ctrl+C to stop
echo.
python app.py
