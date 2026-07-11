@echo off
setlocal enabledelayedexpansion
title Cadence launcher
cd /d "%~dp0"

echo ============================================================
echo   Cadence - one-click launcher
echo ============================================================

REM --- Free stale ports so the build won't hit a locked Prisma DLL and ports are clear ---
echo [1/7] Freeing ports 4000 and 3000 (if in use)...
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /C:":4000 " ^| findstr LISTENING') do taskkill /F /PID %%p >nul 2>&1
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /C:":3000 " ^| findstr LISTENING') do taskkill /F /PID %%p >nul 2>&1

REM --- Ensure Docker Desktop is running ---
echo [2/7] Checking Docker...
docker info >nul 2>&1
if not errorlevel 1 goto dockerready
echo       Docker not responding - launching Docker Desktop...
start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
set /a tries=0
:waitdocker
docker info >nul 2>&1
if not errorlevel 1 goto dockerready
set /a tries+=1
if !tries! geq 120 ( echo       ERROR: Docker did not become ready in ~4 minutes. Aborting. & pause & exit /b 1 )
timeout /t 2 /nobreak >nul
goto waitdocker
:dockerready
echo       Docker is ready.

REM --- Start Postgres + Redis ---
echo [3/7] Starting Postgres + Redis (docker compose)...
docker compose up -d
if errorlevel 1 ( echo       ERROR: docker compose failed. & pause & exit /b 1 )

echo       Waiting for Postgres to be healthy...
set /a pgtries=0
:waitpg
set "PGH="
for /f %%s in ('docker inspect --format "{{.State.Health.Status}}" postpost-postgres 2^>nul') do set "PGH=%%s"
if not "!PGH!"=="healthy" (
  set /a pgtries+=1
  if !pgtries! geq 60 ( echo       ERROR: Postgres not healthy in time. & pause & exit /b 1 )
  timeout /t 2 /nobreak >nul
  goto waitpg
)
echo       Postgres is healthy.

REM --- Backend: deps, prisma, build, migrate ---
echo [4/7] Preparing backend...
pushd backend
if not exist "node_modules" ( echo       Installing backend deps (bun)... & call bun install )
call npx prisma generate
call npm run build
if errorlevel 1 ( echo       ERROR: backend build failed. & popd & pause & exit /b 1 )
echo       Applying database migrations...
call npx prisma migrate deploy
popd

REM --- Frontend: deps, build ---
echo [5/7] Building frontend...
pushd frontend
if not exist "node_modules" ( echo       Installing frontend deps (bun)... & call bun install )
call npm run build
if errorlevel 1 ( echo       ERROR: frontend build failed. & popd & pause & exit /b 1 )
popd

REM --- Launch servers in their own windows ---
echo [6/7] Starting servers...
start "Cadence backend :4000" cmd /k "cd /d %~dp0backend && set TLS_ENABLED=false&& set HOST=::&& node dist/main.js"
start "Cadence frontend :3000" cmd /k "cd /d %~dp0frontend && npx next start -p 3000"

REM --- Wait for the app to answer, then open the browser ---
echo [7/7] Waiting for the app to come up...
set /a uptries=0
:waitup
curl -s -o nul http://localhost:3000/en
if errorlevel 1 (
  set /a uptries+=1
  if !uptries! geq 60 ( echo       Frontend slow to start - open http://localhost:3000 manually. & goto done )
  timeout /t 2 /nobreak >nul
  goto waitup
)
:done
echo.
echo ============================================================
echo   Cadence is up:  http://localhost:3000
echo   Backend API:    http://localhost:4000  (proxied same-origin)
echo   (Two server windows opened - close them to stop.)
echo ============================================================
start "" http://localhost:3000
echo Done. You can close this window.
timeout /t 4 /nobreak >nul
endlocal
