@echo off
title REFUGIO YA - Compilar
cd /d "%~dp0"
set "PY="
py -3 --version >nul 2>nul && set "PY=py -3"
if not defined PY ( python --version >nul 2>nul && set "PY=python" )
if not defined PY (
  echo No encontre Python. Instalalo desde python.org y marca "Add Python to PATH".
  pause
  exit /b 1
)
%PY% build.py
echo.
pause
