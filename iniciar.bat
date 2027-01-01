@echo off
title LA OFI
cd /d "%~dp0"
set PORT=8790
set HOST=127.0.0.1

where node >nul 2>&1
if errorlevel 1 (
  echo Falta Node.js. Instala la version LTS desde https://nodejs.org y vuelve a abrir este archivo.
  pause
  exit /b 1
)
node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||(a===22&&b>=12)?0:1)"
if errorlevel 1 (
  echo Tu version de Node es vieja. Hace falta la 22.12 o una mas nueva: https://nodejs.org
  node -v
  pause
  exit /b 1
)
curl -s -f http://127.0.0.1:%PORT%/api/health >nul 2>&1
if not errorlevel 1 (
  echo LA OFI ya esta corriendo en otra ventana. Cierrala y vuelve a abrir este archivo.
  pause
  exit /b 1
)

echo Preparando la oficina. La primera vez tarda unos minutos...
call npm install --no-audit --no-fund
if errorlevel 1 (
  echo.
  echo No se pudieron instalar las dependencias. Copia el mensaje de arriba.
  pause
  exit /b 1
)

start "" /b powershell -NoProfile -Command "for($i=0;$i -lt 90;$i++){try{$null=Invoke-WebRequest -UseBasicParsing http://127.0.0.1:8790/api/health;Start-Process 'http://localhost:8790';break}catch{Start-Sleep 1}}"
echo.
echo El juego se abre solo en el navegador. Para apagarlo, cierra esta ventana.
echo.
call npm start
echo.
echo El juego se detuvo.
pause
