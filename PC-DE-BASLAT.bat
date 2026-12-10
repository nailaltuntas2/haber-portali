@echo off
chcp 65001 >nul
title Haber Portali
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0windows\baslat.ps1"
echo.
pause
