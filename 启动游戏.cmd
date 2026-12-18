@echo off
setlocal
chcp 65001 >nul
title Neon Pact - Local Game Server
pushd "%~dp0"
where node.exe >nul 2>&1
if errorlevel 1 (
  echo Node.js 24 or later is required. Please install it from https://nodejs.org/
  pause
  exit /b 1
)
node.exe -e "process.exit(Number(process.versions.node.split('.')[0])>=24?0:1)"
if errorlevel 1 (
  echo Please upgrade Node.js to 24 or later.
  pause
  exit /b 1
)
node.exe --disable-warning=ExperimentalWarning server.js --open
if errorlevel 1 pause
popd
endlocal

