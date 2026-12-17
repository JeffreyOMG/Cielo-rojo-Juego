@echo off
title REFUGIO YA - Limpiar cache y jugar
cd /d "%~dp0"
echo ============================================
echo  Limpiando la memoria cache del juego...
echo ============================================

rem 1) Cerrar el juego y el servidor si siguen abiertos
taskkill /f /fi "WINDOWTITLE eq RefugioYA_Servidor*" >nul 2>nul
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { $_.CommandLine -like '*RefugioYA_Perfil*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }" >nul 2>nul
timeout /t 2 /nobreak >nul

rem 2) Borrar cache, shaders de la GPU y service workers (NO toca las partidas guardadas)
set "P=%LocalAppData%\RefugioYA_Perfil"
for %%D in ("Default\Cache" "Default\Code Cache" "Default\GPUCache" "Default\DawnCache" "Default\Service Worker" "GPUCache" "ShaderCache" "GrShaderCache" "GraphiteDawnCache" "DawnCache" "Crashpad") do (
  if exist "%P%\%%~D" rd /s /q "%P%\%%~D"
)
echo Cache borrada.
echo.

rem 3) Abrir el juego (con servidor sin cache)
call "%~dp0JUGAR_REFUGIO_YA.bat"
exit /b 0
