# Git Setup and Push Script for Event Seating Platform
# PowerShell script - Right click -> Run with PowerShell

Write-Host "=== Git Setup Script ===" -ForegroundColor Green
Write-Host ""

# Step 1: Git Configuration
Write-Host "Step 1: Setting Git user name and email..." -ForegroundColor Yellow
git config --global user.name "Nasirulislam"
git config --global user.email "nasirulislambutt@gmail.com"
Write-Host "✓ Git config set successfully" -ForegroundColor Green
Write-Host ""

# Step 2: Check if git is initialized
Write-Host "Step 2: Checking Git repository status..." -ForegroundColor Yellow
if (Test-Path ".git") {
    Write-Host "✓ Git repository already initialized" -ForegroundColor Green
} else {
    Write-Host "Initializing Git repository..." -ForegroundColor Yellow
    git init
    Write-Host "✓ Git repository initialized" -ForegroundColor Green
}
Write-Host ""

# Step 3: Check remote
Write-Host "Step 3: Checking remote repository..." -ForegroundColor Yellow
$remote = git remote get-url origin 2>$null
if ($remote) {
    Write-Host "Current remote: $remote" -ForegroundColor Cyan
    Write-Host "Updating remote URL..." -ForegroundColor Yellow
    git remote set-url origin git@github.com:Nasirulislam/event-seating-platform.git
} else {
    Write-Host "Adding remote repository..." -ForegroundColor Yellow
    git remote add origin git@github.com:Nasirulislam/event-seating-platform.git
}
Write-Host "✓ Remote configured" -ForegroundColor Green
Write-Host ""

# Step 4: Check status
Write-Host "Step 4: Checking file status..." -ForegroundColor Yellow
git status
Write-Host ""

# Step 5: Add files
Write-Host "Step 5: Adding all files..." -ForegroundColor Yellow
git add .
Write-Host "✓ Files added" -ForegroundColor Green
Write-Host ""

# Step 6: Commit
Write-Host "Step 6: Creating commit..." -ForegroundColor Yellow
$commitMessage = "Initial commit: Event Seating Platform

- Backend API with Express.js, caching, rate limiting
- Frontend React app with interactive seating map
- Full test coverage for both backend and frontend
- Performance optimizations and accessibility features"
git commit -m $commitMessage
Write-Host "✓ Commit created" -ForegroundColor Green
Write-Host ""

# Step 7: Set branch to main
Write-Host "Step 7: Setting branch to main..." -ForegroundColor Yellow
git branch -M main
Write-Host "✓ Branch set to main" -ForegroundColor Green
Write-Host ""

# Step 8: Push (this will require authentication)
Write-Host "Step 8: Pushing to GitHub..." -ForegroundColor Yellow
Write-Host "⚠ NOTE: You will need to authenticate:" -ForegroundColor Red
Write-Host "   - If using SSH: Make sure SSH key is added to GitHub" -ForegroundColor Yellow
Write-Host "   - If using HTTPS: Use Personal Access Token (not password)" -ForegroundColor Yellow
Write-Host ""
$push = Read-Host "Ready to push? (y/n)"
if ($push -eq "y" -or $push -eq "Y") {
    git push -u origin main
    Write-Host ""
    Write-Host "=== Done! ===" -ForegroundColor Green
} else {
    Write-Host "Push cancelled. Run 'git push -u origin main' when ready." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "To verify configuration:" -ForegroundColor Cyan
Write-Host "  git config --global user.name" -ForegroundColor White
Write-Host "  git config --global user.email" -ForegroundColor White
Write-Host "  git remote -v" -ForegroundColor White
