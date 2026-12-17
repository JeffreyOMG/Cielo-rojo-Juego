@echo off
title REFUGIO YA - Empaquetar un capitulo
cd /d "%~dp0"
set "PY="
py -3 --version >nul 2>nul && set "PY=py -3"
if not defined PY ( python --version >nul 2>nul && set "PY=python" )
if not defined PY (
  echo No encontre Python. Instalalo desde python.org y marca "Add Python to PATH".
  pause
  exit /b 1
)
%PY% build.py >nul 2>nul
echo Capitulos disponibles:
echo.
%PY% empaquetar_capitulo.py
echo.
set /p CAP=Que empaquetar (1, 2, general, o todo = los 3 zips): 
if "%CAP%"=="" exit /b 0
%PY% empaquetar_capitulo.py %CAP%
echo.
echo Listo: el zip esta en la carpeta "paquetes". Ese es el que le pasas a la IA.
start "" "%~dp0paquetes"
pause
