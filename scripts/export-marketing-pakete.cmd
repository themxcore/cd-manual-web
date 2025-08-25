@echo off
setlocal
REM Double-click helper to export Excel to CSVs for the site

set SCRIPT_DIR=%~dp0
set REPO_ROOT=%SCRIPT_DIR%..

REM Path to the Excel file (adjust if needed)
set EXCEL_PATH=C:\Users\markus.meixner\Desktop\Marketing_Pakete_Preise_.xlsx

powershell -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_DIR%export-marketing-pakete.ps1" -ExcelPath "%EXCEL_PATH%" -OutDir "%REPO_ROOT%assets\data" || (
  echo Export failed. & pause & exit /b 1
)

echo Export complete.
pause

