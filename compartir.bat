@echo off
title LA OFI - link para amigos
cd /d "%~dp0"
set "CF=%~dp0cloudflared\cloudflared.exe"
if not exist "%CF%" set "CF=cloudflared"
if "%CF%"=="cloudflared" where cloudflared >nul 2>&1
if errorlevel 1 (
  echo Falta el programa gratuito de Cloudflare. Bajalo de:
  echo   https://github.com/cloudflare/cloudflared/releases/latest
  echo Es el archivo cloudflared-windows-amd64.exe. Guardalo como cloudflared.exe en la carpeta "cloudflared" del juego.
  pause
  exit /b 1
)
curl -s -f http://127.0.0.1:8790/api/health >nul 2>&1
if errorlevel 1 (
  echo Primero abri iniciar.bat y espera a que cargue el juego. Despues volve a abrir este archivo.
  pause
  exit /b 1
)
echo Vas a crear un link publico a esta PC: quien lo tenga puede entrar al juego.
echo Deja de andar cuando cierres esta ventana.
echo.
pause
echo.
echo Busca abajo la direccion que termina en trycloudflare.com, abrila y arma la sala ahi.
echo Cloudflare puede tardar hasta 15 minutos en activarla. Si no abre, espera sin cerrar esta ventana: cada link nuevo arranca de cero.
echo.
"%CF%" tunnel --no-autoupdate --url http://127.0.0.1:8790
pause
