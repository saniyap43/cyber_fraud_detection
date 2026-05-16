@echo off
cd /d "%~dp0"
echo Starting Cyber Fraud Detection Dashboard...
echo.
echo Open this URL in your browser:
echo http://localhost:8080/login.html
echo.
echo Keep this window open while using the project.
echo Press Ctrl+C to stop the server.
echo.
start "" "http://localhost:8080/login.html"
py -m http.server 8080
if errorlevel 1 (
  python -m http.server 8080
)
