@echo off
setlocal
chcp 65001 >nul
title HemoLabel 5.0 - Piloto local
cd /d "%~dp0"
if exist "posto\runtime\node.exe" (
  "posto\runtime\node.exe" "posto\server.js"
) else (
  echo Codigo-fonte. Use o ZIP completo da versao 5.0 ou instale Node.js 24.24.
  node "posto\server.js"
)
if errorlevel 1 pause
