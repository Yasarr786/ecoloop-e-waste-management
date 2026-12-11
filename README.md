# EcoLoop — Smart E-Waste Management
**Recycle Smarter. Live Greener.**

A college prototype web app that connects people who have e-waste with collectors who pick it up and recycle it.

## Run it (Windows, VS Code)
1. Install **Node.js LTS (18 or newer)** from https://nodejs.org. Check: `node -v`
2. Open this folder in VS Code (File > Open Folder > `ecoloop`).
3. Open the terminal (Ctrl + `) and run:
```powershell
npm install
npm run dev
```
4. Open the address it prints (normally http://localhost:5173).

Other commands: `npm run build` (production build into `dist/`), `npm run preview` (serve that build).
If PowerShell blocks npm: `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`.

## Who uses it
| Role | Sign up | What they see |
|---|---|---|
| **User** (has e-waste) | Sign up > "I have e-waste" | Dashboard, Register waste, My requests (timeline + what to do next) |
| **Collector** (collects & recycles) | Sign up > "I collect & recycle" (adds service area) | Available jobs, My collections |
| **Admin** | Hidden: the **⋮** menu in the top bar > Staff / admin login (demo: `admin` / `admin123`) | Overview, Requests, People, Centres |
Visitors only see Home, Centres and Learn.

## How a request flows
1. User registers an item with city/area and address. Status: **Pending**.
2. It appears automatically in **Available jobs** for collectors whose service area matches (if none match, all collectors see it).
3. First collector to **Accept** gets it. Status: **Approved**. The user sees the collector's name and phone.
4. Collector schedules a date: **Collection Scheduled**.
5. Collector enters actual weight and the centre delivered to: **Collected**.
6. Collector marks **Recycling Completed**.
Every step updates the user's timeline and a "What to do next" message.

Admin can reassign collectors, change statuses, delete requests, suspend accounts, add/remove centres and copy a CSV.

## Try a full demo (two browser tabs)
Tab 1: sign up as a collector (area "Chennai"). Tab 2: sign up as a user and register an item with city "Chennai". The job appears in tab 1 automatically. Accept it and complete the steps; watch tab 2's timeline change.

## Project structure
```
ecoloop/
├─ index.html          page shell (header, footer, toast)
├─ src/
│  ├─ main.js          entry point
│  ├─ app.js           all logic: data, accounts, roles, pages, events
│  └─ index.css        Tailwind + custom styles
├─ public/favicon.svg
├─ tailwind.config.js, postcss.config.js, package.json
```
## How it works (for explanation)
- **Storage:** browser `localStorage` (requests, accounts, centres). No server or paid service.
- **Passwords:** hashed with PBKDF2 (Web Crypto) with a random salt per account.
- **Routing:** hash routes (`#track`) plus a role check, so each role can only open its own pages.
- **Nearby centres:** browser geolocation + haversine distance (straight line). Nothing is sent anywhere.
- **Security output:** all user text is HTML-escaped before display.

## Limits (be honest in the viva)
- Data lives in one browser; there is no shared server database.
- Login checks run in the browser, so this is not secure for real use.
- Sample centres are invented and are not verified facilities.
- Status changes are simulated; no real pickup happens.

## Future work
Node/Express or Next.js backend with PostgreSQL, real authentication, email/SMS alerts, map view, photo uploads, reward points, recycler certification workflow.
