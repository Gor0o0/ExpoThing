@echo off
chcp 65001 >nul
setlocal
cd /d "%~dp0"
title ExpoThing 0.0.174 - Android QR
echo ExpoThing 0.0.174 - local Android test
echo Keep the notebook and phone on the same Wi-Fi.
if exist ".tools\node-v24.24.0-win-x64\node.exe" goto useportable
where node.exe >nul 2>nul
if errorlevel 1 goto installnode
where npm.cmd >nul 2>nul
if errorlevel 1 goto installnode
node -e "const [m,n]=process.versions.node.split('.').map(Number);process.exit((m===22&&n>=13)||(m===24&&n>=3)||m>=26?0:1)"
if errorlevel 1 goto installnode
goto deps
:installnode
echo Downloading portable Node.js 24 LTS from nodejs.org (no system installation)...
powershell -NoProfile -Command "$ErrorActionPreference = 'Stop'; $root = Join-Path (Get-Location).Path '.tools'; $name = 'node-v24.24.0-win-x64'; $archive = Join-Path $root ($name + '.zip'); $expected = '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'; [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; New-Item -ItemType Directory -Force -Path $root | Out-Null; if ((Test-Path $archive) -and ((Get-FileHash -Algorithm SHA256 $archive).Hash.ToLowerInvariant() -ne $expected)) { Remove-Item -LiteralPath $archive }; if (!(Test-Path $archive)) { Invoke-WebRequest -UseBasicParsing -Uri ('https://nodejs.org/dist/v24.24.0/' + $name + '.zip') -OutFile $archive }; if ((Get-FileHash -Algorithm SHA256 $archive).Hash.ToLowerInvariant() -ne $expected) { throw 'Node.js ZIP checksum mismatch. No executable was started.' }; Expand-Archive -LiteralPath $archive -DestinationPath $root -Force; if (!(Test-Path (Join-Path $root ($name + '\node.exe')))) { throw 'Node.js was not extracted.' }; Write-Host 'Node.js is ready locally.'"
if errorlevel 1 goto failed
:useportable
set "PATH=%~dp0.tools\node-v24.24.0-win-x64;%PATH%"
:deps
set "APPDIR=%~dp0"
if exist "%~dp0ExpoThing\package.json" set "APPDIR=%~dp0ExpoThing"
cd /d "%APPDIR%"
if not exist "package.json" goto failed
set EXPO_NO_TELEMETRY=1
set "NODE_OPTIONS=--max-old-space-size=1500"
if not exist "node_modules\.bin\expo.cmd" goto firstdeps
if not exist ".dependencies-ready" goto checkdeps
:checkdeps
node -e "try{process.exit(require('./node_modules/expo-audio/package.json').version==='58.0.12'?0:1)}catch{process.exit(1)}"
if not errorlevel 1 goto run
 echo Updating the existing installation. Keeping previously downloaded packages...
call npm install --no-audit --no-fund --prefer-offline
if errorlevel 1 goto failed
node -e "try{process.exit(require('./node_modules/expo-audio/package.json').version==='58.0.12'?0:1)}catch{process.exit(1)}"
if errorlevel 1 goto failed
type nul > ".dependencies-ready"
goto run
:firstdeps
echo First start: downloading dependencies. This may take a few minutes.
call npm ci --no-audit --no-fund --prefer-offline
if errorlevel 1 goto failed
type nul > ".dependencies-ready"
:run
echo.
echo Open Expo Go (SDK 58) and scan the QR code below.
echo Keep this window open while playing; Ctrl+C stops the local server.
echo If Windows asks, allow connection on Private networks only.
call node_modules\.bin\expo.cmd start --go --offline --max-workers 1 --no-dev
echo.
echo Server stopped.
pause
exit /b
:failed
echo.
echo Setup failed. Verify the connection and the package setup, then retry.
pause
exit /b 1
