@echo off
setlocal
cd /d "%~dp0"
set "NODE=node"
set "PORTABLE=%LOCALAPPDATA%\Temp\opencode\war\node\node-v22.14.0-win-x64\node.exe"
if exist "%PORTABLE%" set "NODE=%PORTABLE%"
echo Iniciando WARSET PR...
echo Deja esta ventana abierta mientras usas la app. Para cerrar, Ctrl+C.
echo.
"%NODE%" scripts\serve.mjs 5173
echo.
pause
