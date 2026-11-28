# 🏸 ShuttleScore — Badminton Tournament Manager

A full-stack badminton tournament management system with:
- Auto fixture generation (random groups, all-play-all leagues & knockout)
- Rest-aware match ordering that avoids back-to-back matches when possible
- Live group points table with played, wins, losses, points for/against, and net points
- Knockout bracket (Super 16 / Quarter Final / Semi Final / Final)
- Support for 4–32 teams, including odd-sized all-play-all leagues
- Unique 6-character tournament codes
- MVC architecture (Node.js + Express + PostgreSQL + React)

---

## Project Structure

```
badminton-app/
├── client/          # React (Vite) frontend
└── server/          # Node.js Express API
```

---

## 🚀 Setup Instructions

### 1. Prerequisites
- Node.js ≥ 18
- PostgreSQL ≥ 14 running locally

### 2. Database Setup

```sql
-- In psql or pgAdmin, run:
CREATE DATABASE badminton_db;
```

Then run the migration:
```bash
psql -U postgres -d badminton_db -f server/migrations/init.sql
```

For an existing database, apply the additive migration to enable the direct Final stage:
```bash
psql -U postgres -d badminton_db -f server/migrations/add_final_knockout_stage.sql
psql -U postgres -d badminton_db -f server/migrations/add_match_points.sql
```

### 3. Configure Environment

```bash
# Copy the example env file
copy server\.env.example server\.env
```

Edit `server/.env`:
```
DB_HOST=localhost
DB_PORT=5432
DB_NAME=badminton_db
DB_USER=postgres
DB_PASSWORD=YOUR_POSTGRES_PASSWORD
PORT=5000
```

### 4. Install & Run Backend

```bash
cd server
npm install
npm run dev
```

Server starts on **http://localhost:5000**

### 5. Install & Run Frontend

```bash
cd client
npm install
npm run dev
```

Frontend starts on **http://localhost:5173**

---

## Deploy on Vercel

Import the repository root as a Vercel project. The root `vercel.json` configures the `client` and `server` services and routes `/api/*` requests to the API. The client uses `/api` by default, so no `VITE_API_URL` setting is needed for this deployment.

Configure the server service with a reachable PostgreSQL database. For Supabase, use the **Transaction pooler** connection URL as `DATABASE_URL`. The server also accepts `POSTGRES_URL`; either URL takes precedence over the individual settings. Configure either a URL or the `DB_*` fields, not both, to avoid a stale URL overriding the host settings. For a database without a connection URL, configure:

- `DB_HOST`
- `DB_PORT`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`

Set `DB_SSL=true` when using individual connection fields with Supabase. The server validates Supabase's TLS certificate using `server/certs/supabase-prod-ca-2021.crt` rather than disabling certificate checks. It uses SSL and a one-connection pool when a URL is configured, which is suitable for serverless deployments. Create the tables in a new hosted database by running `server/migrations/init.sql` only if the database is empty; this script drops existing tables. Do not add local `.env` files or database credentials to the repository.

### Supabase VS Code extension

The workspace recommends the Supabase VS Code extension for local database tooling. The extension requires the Supabase CLI and Docker Desktop with a local Supabase stack running; installing the extension alone does not create or connect a hosted database.

## 🎯 How It Works

### Create a Tournament
1. Go to `http://localhost:5173`
2. Click **"Create New Tournament"**
3. Configure:
   - Tournament name & number of teams
   - Format: **Group + Knockout**, **All-play-all + Knockout**, or **Knockout Only**
   - Group assignments are randomized after team names are entered
   - Odd team counts automatically use an all-play-all league
   - Knockout stage: **Super 16**, **Quarter Final**, **Semi Final**, or **Final**
4. You receive a unique **6-character code** (e.g. `ABC123`)

### Add Teams
5. Add team names and player names (up to 4 per team)
6. Click **"Generate Fixtures!"** → all matches auto-created

### Run the Tournament
7. Share the code with everyone → they enter it on the landing page
8. Play matches → click **"Enter Result"** → enter each team's final points and select the winner
9. Open **"Points Table"** at any time to see played matches, wins, losses, points scored/conceded, and net points
10. When all league/group matches complete → knockout bracket auto-seeds
11. Enter knockout results → bracket advances automatically
12. 🏆 After the Final, the tournament opens a read-only match history and congratulates the winning team and players. Results cannot be changed after completion.

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/tournaments` | Create tournament |
| GET | `/api/tournaments/:code` | Get by code |
| GET | `/api/tournaments/:code/overview` | Full data |
| POST | `/api/tournaments/:code/teams` | Add teams + generate fixtures |
| GET | `/api/tournaments/:code/fixtures` | All matches |
| GET | `/api/tournaments/:code/standings` | Group standings |
| PUT | `/api/tournaments/:code/matches/:id` | Enter result |

---

## Scoring System

- Match standings points: **Win = 2**, **Loss = 0**
- Record any non-negative whole-number score; no fixed point target or set count
- Select the winner independently of the entered score
- Standings tiebreaker: **Net Points** (points scored minus points conceded), then points scored
- Match results are locked once the tournament is complete
