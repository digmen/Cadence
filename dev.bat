@echo off
setlocal enabledelayedexpansion
title Cadence DEV (hot reload)
cd /d "%~dp0"

echo ============================================================
echo   Cadence - DEV mode (hot reload, powered by Bun)
echo   Backend: nest --watch   Frontend: next dev (Fast Refresh)
echo ============================================================

REM --- Free stale ports ---
echo [1/6] Freeing ports 4000 and 3000 (if in use)...
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /C:":4000 " ^| findstr LISTENING') do taskkill /F /PID %%p >nul 2>&1
for /f "tokens=5" %%p in ('netstat -ano ^| findstr /C:":3000 " ^| findstr LISTENING') do taskkill /F /PID %%p >nul 2>&1

REM --- Ensure Docker Desktop is running ---
echo [2/6] Checking Docker...
docker info >nul 2>&1
if not errorlevel 1 goto dockerready
echo       Launching Docker Desktop...
start "" "C:\Program Files\Docker\Docker\Docker Desktop.exe"
set /a tries=0
:waitdocker
docker info >nul 2>&1
if not errorlevel 1 goto dockerready
set /a tries+=1
if !tries! geq 120 ( echo       ERROR: Docker not ready. Aborting. & pause & exit /b 1 )
timeout /t 2 /nobreak >nul
goto waitdocker
:dockerready
echo       Docker is ready.

echo [3/6] Starting Postgres + Redis...
docker compose up -d
set /a pgtries=0
:waitpg
set "PGH="
for /f %%s in ('docker inspect --format "{{.State.Health.Status}}" postpost-postgres 2^>nul') do set "PGH=%%s"
if not "!PGH!"=="healthy" (
  set /a pgtries+=1
  if !pgtries! geq 60 ( echo       ERROR: Postgres not healthy. & pause & exit /b 1 )
  timeout /t 2 /nobreak >nul
  goto waitpg
)
echo       Postgres is healthy.

REM --- Backend deps + prisma (Bun for fast installs) ---
echo [4/6] Preparing backend (bun install + prisma)...
pushd backend
if not exist "node_modules" ( echo       bun install... & call bun install )
call npx prisma generate
call npx prisma migrate deploy
popd

echo [5/6] Preparing frontend (bun install)...
pushd frontend
if not exist "node_modules" ( echo       bun install... & call bun install )
popd

REM --- Launch hot-reload dev servers in their own windows ---
echo [6/6] Starting dev servers (they auto-reload on file changes)...
start "Cadence backend DEV :4000" cmd /k "cd /d %~dp0backend && set "TLS_ENABLED=false"&& set "HOST=::"&& bun run start:dev"
start "Cadence frontend DEV :3000" cmd /k "cd /d %~dp0frontend && bun run dev"

echo.
echo ============================================================
echo   DEV up:  http://localhost:3000   (edits hot-reload)
echo   - Backend restarts automatically on .ts save (nest --watch)
echo   - Frontend uses Fast Refresh (instant UI updates)
echo   - DB SCHEMA changes: run  cd backend ^&^& npx prisma migrate dev --name your_change
echo   (Close the two DEV windows to stop.)
echo ============================================================
timeout /t 5 /nobreak >nul
start "" http://localhost:3000
endlocal
