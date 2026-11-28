@echo off
setlocal EnableExtensions
cd /d "%~dp0"
title LTT BD V4 — Deploy 5 Supabase Edge Functions (Free Tier)
echo ============================================================================
echo   LTT BD V4 — DEPLOY 5 SUPABASE EDGE FUNCTIONS (GITHUB PAGES BACKEND)
echo ============================================================================
echo.

where npx >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Node.js / npx is not installed. Install Node.js 22 LTS from https://nodejs.org/
    pause
    exit /b 1
)

set /p PROJECT_REF="Enter your Supabase Project Ref (e.g. accyzkzpltpchheggjli): "
if "%PROJECT_REF%"=="" (
    echo [ERROR] Project Ref cannot be empty.
    pause
    exit /b 1
)

echo.
echo [INFO] Logging into Supabase CLI (a browser window will open)...
call npx --yes supabase login
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Supabase login failed.
    pause
    exit /b 1
)

echo [INFO] Linking project %PROJECT_REF%...
call npx --yes supabase link --project-ref %PROJECT_REF%

echo [INFO] Deploying all 5 V4 Normalized-PostgreSQL Edge Functions...
call npx --yes supabase functions deploy admin-auth --no-verify-jwt --project-ref %PROJECT_REF%
call npx --yes supabase functions deploy admin-trips --no-verify-jwt --project-ref %PROJECT_REF%
call npx --yes supabase functions deploy admin-roster --no-verify-jwt --project-ref %PROJECT_REF%
call npx --yes supabase functions deploy tourist-verify --no-verify-jwt --project-ref %PROJECT_REF%
call npx --yes supabase functions deploy tourist-trip --no-verify-jwt --project-ref %PROJECT_REF%

echo.
echo [OK] All 5 Supabase Edge Functions deployed!
echo Next: Set LTTBD_ROSTER_PEPPER and LTTBD_SESSION_SECRET in Supabase Dashboard -> Edge Functions -> Secrets.
pause
