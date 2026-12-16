@echo off
REM One-click start for Windows (needs Python 3.10+ installed: https://www.python.org/downloads/ - tick "Add to PATH")
cd /d "%~dp0"
if not exist venv ( python -m venv venv )
call venv\Scripts\activate
pip install -r requirements.txt
start "" http://localhost:8000
python server.py
pause
