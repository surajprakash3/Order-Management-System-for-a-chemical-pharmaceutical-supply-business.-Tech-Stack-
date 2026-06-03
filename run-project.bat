@echo off
title PharmaFlow OS - Local Dev Server
echo ============================================================
echo         PharmaFlow OS Setup and Runner
echo ============================================================
echo.

echo [1/3] Pushing Prisma database schema to MongoDB Atlas...
call npx prisma db push
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Failed to push schema to the database.
    echo.
    echo Please verify:
    echo 1. Your computer has internet access.
    echo 2. The DATABASE_URL password in the .env file is correct.
    echo 3. Your current IP address is whitelisted in your MongoDB Atlas console (under Network Access).
    echo.
    pause
    exit /b %errorlevel%
)

echo.
echo [2/3] Seeding the database with default users and products...
call npx prisma db seed
if %errorlevel% neq 0 (
    echo.
    echo [ERROR] Failed to seed the database.
    echo.
    pause
    exit /b %errorlevel%
)

echo.
echo [3/3] Starting Next.js local development server...
echo.
echo >>> Once ready, open http://localhost:3000 (or the port shown below) in your browser.
echo >>> Press Ctrl+C in this terminal window to stop the server.
echo.
call npm run dev
pause
