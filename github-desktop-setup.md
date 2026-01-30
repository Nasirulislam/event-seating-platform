# GitHub Desktop se Push karne ka Guide

## Problem: Authentication Failed

Agar aapko "Authentication failed" error aa raha hai, toh yeh steps follow karein:

---

## Solution 1: GitHub Desktop mein Login karein

### Step 1: GitHub Desktop mein Account Check karein
1. GitHub Desktop kholo
2. **File** → **Options** (ya **Preferences** Mac par)
3. **Accounts** tab par jao
4. Check karein ki **Nasirulislam** account logged in hai ya nahi

### Step 2: Agar logged in nahi hai:
1. **Sign in** button click karein
2. **Sign in with GitHub** choose karein
3. Browser khulega - apna GitHub account se login karein
4. **Authorize GitHub Desktop** click karein

### Step 3: Logout aur Login (Token refresh ke liye)
1. **File** → **Options** → **Accounts**
2. **Sign out** click karein
3. Phir se **Sign in** karein

---

## Solution 2: Repository Setup karein

### Option A: Existing Repository Add karein

1. GitHub Desktop kholo
2. **File** → **Add Local Repository**
3. **Choose** button click karein
4. Folder select karein: `D:\Full-stack`
5. **Add Repository** click karein

### Option B: Clone Repository (Agar GitHub par already hai)

1. GitHub Desktop mein **File** → **Clone Repository**
2. **URL** tab par jao
3. Repository URL paste karein: `git@github.com:Nasirulislam/event-seating-platform.git`
   ya HTTPS: `https://github.com/Nasirulislam/event-seating-platform.git`
4. Local path: `D:\Full-stack` select karein
5. **Clone** click karein

---

## Solution 3: Repository Create karein GitHub par (Agar nahi hai)

### GitHub Website par:
1. https://github.com par jao
2. **+** icon (top right) → **New repository**
3. Repository name: `event-seating-platform`
4. **Public** ya **Private** choose karein
5. **Create repository** click karein (README mat add karein abhi)

### GitHub Desktop mein:
1. **File** → **New Repository**
2. Name: `event-seating-platform`
3. Local path: `D:\Full-stack`
4. **Create Repository** click karein
5. Phir **Publish repository** button click karein
6. Account: **Nasirulislam** select karein
7. **Publish** click karein

---

## Solution 4: SSH Key Setup (Agar SSH use kar rahe ho)

### GitHub Desktop mein SSH check karein:
1. **File** → **Options** → **Git**
2. Check karein ki **Use Git from the command line** enabled hai
3. Ya **Use bundled Git** select karein

### SSH Key Generate karein (Command Line se):
```bash
# Git Bash ya PowerShell kholo
ssh-keygen -t ed25519 -C "nasirulislambutt@gmail.com"
# Enter press karein 3 baar (default settings)
```

### SSH Key Copy karein:
```bash
cat ~/.ssh/id_ed25519.pub
```

### GitHub par SSH Key Add karein:
1. https://github.com/settings/keys par jao
2. **New SSH key** click karein
3. Title: "GitHub Desktop - My Computer"
4. Key paste karein
5. **Add SSH key** click karein

---

## Solution 5: Personal Access Token Use karein (HTTPS ke liye)

### Token Generate karein:
1. https://github.com/settings/tokens par jao
2. **Generate new token** → **Generate new token (classic)**
3. Note: "GitHub Desktop - Event Platform"
4. Expiration: 90 days (ya jitna chahiye)
5. Scopes: **repo** (sab check karein)
6. **Generate token** click karein
7. **Token copy karein** (dubara nahi dikhega!)

### GitHub Desktop mein Token Use karein:
1. Jab push karte waqt password maange
2. **Username**: `Nasirulislam`
3. **Password**: Token paste karein (account password nahi!)

---

## Step-by-Step: Code Push karein

### Step 1: Changes Check karein
1. GitHub Desktop kholo
2. Left side par **Changes** tab par jao
3. Sab files dikhenge jo add kiye gaye hain

### Step 2: Commit Message likhein
1. Bottom left mein commit message box mein likhein:
   ```
   Initial commit: Event Seating Platform
   ```
2. Ya detailed message:
   ```
   Initial commit: Event Seating Platform
   - Backend API with Express.js, caching, rate limiting
   - Frontend React app with interactive seating map
   - Full test coverage
   ```

### Step 3: Commit karein
1. **Commit to main** button click karein
2. Ya **Ctrl+Enter** press karein

### Step 4: Push karein
1. Top par **Publish branch** button dikhega (pehli baar)
   - Ya **Push origin** button (agar already published hai)
2. Click karein
3. Agar authentication maange, toh:
   - **SSH**: Automatically use hoga agar setup hai
   - **HTTPS**: Username aur Personal Access Token dalein

---

## Troubleshooting

### Error: "Authentication failed"
- **File** → **Options** → **Accounts** → Logout karein aur phir login
- SSH key properly setup nahi hai - Solution 4 follow karein
- Personal Access Token use karein (Solution 5)

### Error: "Repository not found"
- Repository GitHub par create nahi hui - Solution 3 follow karein
- Repository name check karein: `event-seating-platform`
- Account permissions check karein

### Error: "Permission denied"
- SSH key GitHub par add nahi hui
- Account se repository access nahi hai
- Repository private hai aur access permission nahi hai

### Changes nahi dikh rahe:
- **File** → **Refresh** karein
- Ya repository manually add karein (Solution 2)

---

## Quick Checklist

- [ ] GitHub Desktop mein **Nasirulislam** account logged in hai
- [ ] Repository `D:\Full-stack` folder se linked hai
- [ ] SSH key setup hai (agar SSH use kar rahe ho)
- [ ] Ya Personal Access Token ready hai (agar HTTPS use kar rahe ho)
- [ ] Sab files commit kiye gaye hain
- [ ] Push button click kiya hai

---

## Final Steps

1. **GitHub Desktop kholo**
2. **File** → **Options** → **Accounts** → Check karein account logged in hai
3. Agar nahi hai, **Sign in** karein
4. **File** → **Add Local Repository** → `D:\Full-stack` select karein
5. Changes commit karein
6. **Publish branch** ya **Push origin** click karein

**Agar phir bhi error aaye, toh exact error message share karein!**
