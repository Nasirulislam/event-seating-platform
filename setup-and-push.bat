@echo off
REM Git Setup and Push Script for Event Seating Platform
REM Double-click this file to run

echo === Git Setup Script ===
echo.

REM Step 1: Git Configuration
echo Step 1: Setting Git user name and email...
git config --global user.name "Nasirulislam"
git config --global user.email "nasirulislambutt@gmail.com"
echo Git config set successfully
echo.

REM Step 2: Check if git is initialized
echo Step 2: Checking Git repository status...
if exist ".git" (
    echo Git repository already initialized
) else (
    echo Initializing Git repository...
    git init
    echo Git repository initialized
)
echo.

REM Step 3: Check remote
echo Step 3: Checking remote repository...
git remote get-url origin >nul 2>&1
if %errorlevel% equ 0 (
    echo Updating remote URL...
    git remote set-url origin git@github.com:Nasirulislam/event-seating-platform.git
) else (
    echo Adding remote repository...
    git remote add origin git@github.com:Nasirulislam/event-seating-platform.git
)
echo Remote configured
echo.

REM Step 4: Check status
echo Step 4: Checking file status...
git status
echo.

REM Step 5: Add files
echo Step 5: Adding all files...
git add .
echo Files added
echo.

REM Step 6: Commit
echo Step 6: Creating commit...
git commit -m "Initial commit: Event Seating Platform" -m "- Backend API with Express.js, caching, rate limiting" -m "- Frontend React app with interactive seating map" -m "- Full test coverage for both backend and frontend"
echo Commit created
echo.

REM Step 7: Set branch to main
echo Step 7: Setting branch to main...
git branch -M main
echo Branch set to main
echo.

REM Step 8: Push
echo Step 8: Pushing to GitHub...
echo NOTE: You will need to authenticate:
echo    - If using SSH: Make sure SSH key is added to GitHub
echo    - If using HTTPS: Use Personal Access Token (not password)
echo.
pause
git push -u origin main

echo.
echo === Done! ===
echo.
echo To verify configuration:
echo   git config --global user.name
echo   git config --global user.email
echo   git remote -v
pause
