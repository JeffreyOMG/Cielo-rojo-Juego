@echo off
title REFUGIO YA - Lanzador
cd /d "%~dp0"
set "PORT=8765"
rem Sin argumento abre el menu (index.html). Con "cap2" salta directo al capitulo 2 (JUGAR_CAP2_YA.bat lo llama asi).
set "PAG=index.html"
if /i "%~1"=="cap2" set "PAG=capitulo2_directo.html"

if not exist "%~dp0%PAG%" (
  echo Este archivo tiene que estar dentro de la carpeta cielo-rojo-3d, junto a %PAG%.
  pause
  exit /b 1
)

rem ---- 1) Buscar Chrome (o Edge si no hay Chrome) ----
set "NAV="
for %%P in (
  "%ProgramFiles%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"
  "%LocalAppData%\Google\Chrome\Application\chrome.exe"
  "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
  "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
) do (
  if not defined NAV if exist %%P set "NAV=%%~P"
)
if not defined NAV (
  echo No encontre Chrome ni Edge. Instala Google Chrome e intenta de nuevo.
  pause
  exit /b 1
)

rem ---- 2) Buscar un Python que funcione de verdad (el "python" falso de la Microsoft Store no cuenta) ----
set "PY="
py -3 --version >nul 2>nul && set "PY=py -3"
if not defined PY ( python --version >nul 2>nul && set "PY=python" )
if not defined PY (
  echo No encontre Python funcionando. Instalalo desde python.org y marca "Add Python to PATH".
  echo Si ya lo tienes, desactiva los "alias de ejecucion de aplicaciones" de python en:
  echo Configuracion ^> Aplicaciones ^> Configuracion avanzada de aplicaciones ^> Alias de ejecucion de aplicaciones
  pause
  exit /b 1
)

rem ---- 2b) Armar los archivos del juego desde las partes de cada capitulo (build.py -> dist/) ----
if exist "%~dp0build.py" %PY% "%~dp0build.py" >nul 2>nul

rem ---- 3) Pedirle a Windows que use la GPU de alto rendimiento (NVIDIA) para ese navegador ----
reg add "HKCU\Software\Microsoft\DirectX\UserGpuPreferences" /v "%NAV%" /t REG_SZ /d "GpuPreference=2;" /f >nul 2>nul

rem ---- 4) Servidor local (ventana minimizada; si falla, ahi queda el error) ----
start "RefugioYA_Servidor" /min /d "%~dp0" cmd /k %PY% servidor_nocache.py %PORT%

rem ---- 5) Esperar a que el servidor responda (hasta 20 s) ----
set /a N=0
:esperar
curl -s -f -o nul http://127.0.0.1:%PORT%/%PAG% && goto listo
set /a N+=1
if %N% geq 20 goto fallo
timeout /t 1 /nobreak >nul
goto esperar

:fallo
echo.
echo El servidor no arranco. Mira la ventana minimizada "RefugioYA_Servidor" en la barra de tareas: ahi sale el error.
echo Comando usado: %PY% servidor_nocache.py %PORT%
pause
exit /b 1

:listo
rem ---- 6) Abrir el juego como aplicacion, con perfil propio para que los parametros se apliquen ----
start "" /wait "%NAV%" --app=http://127.0.0.1:%PORT%/%PAG% --user-data-dir="%LocalAppData%\RefugioYA_Perfil" --start-maximized --force_high_performance_gpu --ignore-gpu-blocklist --enable-gpu-rasterization --enable-zero-copy --no-first-run --no-default-browser-check

rem ---- 7) Al cerrar el juego, apagar el servidor ----
taskkill /f /fi "WINDOWTITLE eq RefugioYA_Servidor*" >nul 2>nul
exit /b 0
