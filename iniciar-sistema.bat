@echo off
set "PATH=%PATH%;C:\Program Files\nodejs"
cd /d "%~dp0"
title Health Nexus - Servidor
color 0A
echo ===================================================
echo    HEALTH NEXUS - SISTEMA DE GESTAO HOSPITALAR
echo ===================================================
echo.
if not exist "node_modules\vite\bin\vite.js" (
    echo [PREPARACAO] Instalando pacotes do sistema pela primeira vez...
    echo Aguarde alguns instantes...
    call npm install --no-audit
    echo.
)
echo [INFO] Encerrando processos anteriores...
taskkill /f /im node.exe >nul 2>&1
timeout /t 1 /nobreak >nul
echo.
echo [INICIANDO] Abrindo Health Nexus...
echo [INFO] Ao fechar a janela do sistema, esta janela sera encerrada automaticamente.
echo ===================================================
echo.

node scripts/launcher.mjs





