@echo off
rem Football Cartoon Studio launcher: runs studio\tools\studio.py with the studio's Python environment.
setlocal
if "%FCS_HOME%"=="" set "FCS_HOME=%USERPROFILE%\.football-studio"
set "PY=%FCS_HOME%\venv\Scripts\python.exe"
if not exist "%PY%" (
  echo The studio's Python environment is missing. Run setup.ps1 first:
  echo   powershell -ExecutionPolicy Bypass -File "%~dp0setup.ps1"
  exit /b 1
)
set "PYTHONUTF8=1"
"%PY%" "%~dp0studio\tools\studio.py" %*
