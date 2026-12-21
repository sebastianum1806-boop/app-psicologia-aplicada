@echo off
title Psicologia Aplicada - Servidor Local
cd /d "%~dp0"

echo Iniciando servidor local de Psicologia Aplicada...
echo Deja esta ventana abierta mientras trabajas y cierrala al terminar.
echo.

where python >nul 2>nul
if %errorlevel%==0 (
    start /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:8000/src/"
    python servidor.py
    goto :fin
)

where py >nul 2>nul
if %errorlevel%==0 (
    start /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:8000/src/"
    py servidor.py
    goto :fin
)

echo [ERROR] No se encontro Python 3 instalado en este equipo.
echo Puedes instalar Python gratis desde https://www.python.org/downloads/
echo O abrir e instalar la version web desde GitHub Pages sin instalar Python.
pause

:fin