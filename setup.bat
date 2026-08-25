@echo off
REM =========================================================================
REM  SENPEGINO - Auto setup & run (Windows)
REM  Starts the local server and auto-opens your browser.
REM  Admin panel is at the "Admin" button (top-right) or /#admin.
REM =========================================================================
cd /d "%~dp0"
set PORT=8000
set URL=http://localhost:%PORT%

echo.
echo   SENPEGINO - auto setup
echo   ---------------------------
echo   Zero-dependency static web app - works on any host & GitHub Pages.
echo.

set SERVER=
where python >nul 2>nul
if %errorlevel%==0 set SERVER=python -m http.server %PORT% --bind 0.0.0.0
if not defined SERVER (
  where python3 >nul 2>nul
  if %errorlevel%==0 set SERVER=python3 -m http.server %PORT% --bind 0.0.0.0
)
if not defined SERVER (
  where npx >nul 2>nul
  if %errorlevel%==0 set SERVER=npx -y serve -l %PORT% .
)
if not defined SERVER (
  echo   ERROR: Install Python 3 or Node.js, then re-run setup.bat
  pause
  exit /b 1
)

REM Open browser in background
start "" /b cmd /c "ping 127.0.0.1 -n 2 >nul & start "" %URL%"

echo   Opening browser: %URL%
echo   Site:   %URL%
echo   Admin:  %URL%/#admin    (login: admin / admin123)
echo   Forgot: run reset-admin.cmd  (see RESET_ADMIN.txt)
echo   Press Ctrl+C to stop.
echo.
%SERVER%
pause
