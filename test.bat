@echo off
setlocal enabledelayedexpansion
title Cadence tests
cd /d "%~dp0"

echo ============================================================
echo   Cadence - test runner  (backend unit + e2e, frontend)
echo ============================================================

REM --- Tests need Postgres + Redis; make sure Docker is up ---
echo [1/5] Checking Docker...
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

echo [2/5] Starting Postgres + Redis...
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

REM --- Ensure schema is applied for e2e tests ---
pushd backend
if not exist "node_modules" ( call bun install )
call npx prisma generate >nul 2>&1
call npx prisma migrate deploy

echo [3/5] Backend unit tests...
call npm test
set BE_UNIT=!errorlevel!

echo [4/5] Backend e2e tests...
call npm run test:e2e
set BE_E2E=!errorlevel!
popd

echo [5/5] Frontend tests...
pushd frontend
if not exist "node_modules" ( call bun install )
call npm test
set FE=!errorlevel!
popd

echo.
echo ============================================================
echo   RESULTS
if "!BE_UNIT!"=="0" (echo     Backend unit : PASS) else (echo     Backend unit : FAIL)
if "!BE_E2E!"=="0"  (echo     Backend e2e  : PASS) else (echo     Backend e2e  : FAIL)
if "!FE!"=="0"      (echo     Frontend     : PASS) else (echo     Frontend     : FAIL)
echo ============================================================

set /a TOTAL=!BE_UNIT!+!BE_E2E!+!FE!
if !TOTAL! neq 0 ( echo   Some suites FAILED. & pause & exit /b 1 )
echo   All suites passed.
pause
endlocal
