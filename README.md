# School Management System

This project is a Dockerized school management system starter built with:

- `Spring Boot 3`
- `React + Vite`
- `PostgreSQL 16`
- `Docker Compose`

Current scope:

- Modern login screen
- Separate `ADMIN` and `PARENT` portal access
- Seeded PostgreSQL-backed accounts
- Full frontend/backend runtime through Docker

## Project structure

- `backend/` Spring Boot REST API
- `frontend/` React application
- `docker-compose.yml` local full-stack runtime with PostgreSQL
- `deploy/` one-touch Start/Stop launchers for client machines (see below)
- `scripts/` backup/restore command-line scripts used internally by `deploy/`

## Seeded login accounts

- `ADMIN`: `admin` / `admin@123`
- `PARENT`: `parent` / `parent@123`

These accounts are inserted automatically when the backend starts and the records do not already exist.

## One-touch deployment (Windows client machine)

For a client machine, use the `deploy/` folder instead of typing any Docker
commands. Docker Desktop still runs the app behind the scenes — the client
just double-clicks icons.

### Prerequisite (one-time)

Docker Desktop must be installed on the client machine once. If it isn't,
the Start icon (below) will open the download page automatically the first
time it's run — install it, restart the computer, then continue.

Download: https://www.docker.com/products/docker-desktop/

Getting the latest code from GitHub (recommended, so updates are one click
later) also needs Git for Windows installed once:

Download: https://git-scm.com/downloads

### First-time setup (one-time)

**Option A — clone from GitHub (recommended):**

1. Open Command Prompt in the folder where you want the project (e.g. `C:\`).
2. Run:
   ```bash
   git clone https://github.com/manojramakrishnan/eschoolhub.git
   ```
3. This creates a `C:\eschoolhub` folder with the latest code. Open its
   `deploy` folder and double-click **`Create Desktop Shortcuts.bat`**.
4. Three new icons appear on the Desktop:
   - **SEMS - Start**
   - **SEMS - Stop (Backup First)**
   - **SEMS - Update to Latest Version**
5. Close that window. From now on the client only ever uses those three
   Desktop icons — no need to open the project folder again.

**Option B — extract from a zip you were given:**

Same as above, except extract the zip instead of running `git clone` in
step 2. This works fine day-to-day, but the **Update** icon won't work
afterwards (there's no GitHub link to pull from) — you'd need a new zip
for future updates instead.

### Day-to-day use

- **To start the app:** double-click the **SEMS - Start** desktop icon.
  It checks Docker Desktop is running (starting it if needed), starts the
  application, waits until it's ready, and opens the browser automatically
  at `http://localhost:3000`.
  - The very first start takes a few minutes (and needs internet access)
    while everything is downloaded and built. Every start after that is
    much faster and works without internet.
- **To stop the app:** double-click the **SEMS - Stop (Backup First)** desktop
  icon. It automatically takes a database backup, then shuts the application
  down without deleting any data.
- **To update to the latest version:** double-click the **SEMS - Update to
  Latest Version** desktop icon (only works if the project was set up via
  `git clone`, Option A above). It:
  1. Takes a safety database backup (if the app is currently running).
  2. Runs `git pull` to fetch the latest code from
     `https://github.com/manojramakrishnan/eschoolhub.git`.
  3. Rebuilds and restarts the application with the new code.
  4. Opens the browser once it's ready again.

  If the update can't complete automatically (for example, local files were
  hand-edited on that machine and conflict with the update), it stops and
  explains what to do rather than overwriting anything silently.

No terminal, PowerShell window, or Docker/Git command is ever typed by the
client — all three icons handle everything internally and print plain-English
status messages as they go.

### Notes

- Windows may show a firewall permission prompt the first time Docker creates
  its network — click **Allow**.
- Backups created this way land in the same `backups/` folder described below,
  and can be restored the same way (see "Restoring from a backup").
- If Docker Desktop is set to launch at Windows startup (its own setting),
  starting the app is even faster since Docker is already running.
- For manual/developer use instead of the Update icon:
  ```bash
  git pull
  docker compose up -d --build
  ```

## Run with Docker

Command to start the server:

```bash
docker compose build --no-cache backend frontend
docker compose up
```

Command to stop the server:

```bash
docker compose down
```

> **Warning:** Do NOT add `-v` to this command (`docker compose down -v`). The `-v`
> flag deletes the PostgreSQL data volume, permanently erasing all student, fee,
> and account data. Use the safe shutdown script below instead, which backs up
> the database first and then stops the containers without touching the volume.

If the application is running in one Windows PowerShell window, run the stop command in another PowerShell window.

Endpoints:

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080`
- PostgreSQL: `localhost:5432`

Database defaults:

- Database: `sems`
- Username: `sems`
- Password: `sems`

## Backing up & restoring the database

The `scripts/` folder contains backup/restore helpers for the PostgreSQL data
running inside the `sems-postgres` Docker container. Bash scripts (`.sh`) work
on macOS/Linux/WSL; PowerShell scripts (`.ps1`) work on Windows.

### Recommended: safe shutdown (backup + stop, in one step)

Always shut the system down this way instead of a plain `docker compose down`,
so a backup is guaranteed before the containers stop.

**macOS / Linux / WSL:**

```bash
./scripts/shutdown-with-backup.sh
```

**Windows PowerShell:**

```powershell
.\scripts\shutdown-with-backup.ps1
```

This will:

1. Run `pg_dump` inside the running `sems-postgres` container.
2. Save the result to `backups/sems-backup-<timestamp>.sql`.
3. Stop the containers with `docker compose down` (data volume preserved).

### Taking a backup manually (without shutting down)

**macOS / Linux / WSL:**

```bash
./scripts/backup-db.sh
```

**Windows PowerShell:**

```powershell
.\scripts\backup-db.ps1
```

Each run creates a new timestamped file, e.g. `backups/sems-backup-20260802-090000.sql`.
The containers must already be running (`docker compose up -d`) for this to work.

### Restoring from a backup

Step by step:

1. Start the stack if it isn't already running:
   ```bash
   docker compose up -d
   ```
2. Locate the backup file you want to restore, e.g. `backups/sems-backup-20260802-090000.sql`.
3. Run the restore script, passing the backup file path:

   **macOS / Linux / WSL:**
   ```bash
   ./scripts/restore-db.sh ./backups/sems-backup-20260802-090000.sql
   ```

   **Windows PowerShell:**
   ```powershell
   .\scripts\restore-db.ps1 -BackupFile .\backups\sems-backup-20260802-090000.sql
   ```
4. Confirm the prompt by typing `YES` when asked — this step will overwrite
   whatever data currently exists in the `sems` database.
5. Restart the backend so it re-reads the restored data cleanly:
   ```bash
   docker compose restart backend
   ```
6. Reload the frontend at `http://localhost:3000` and confirm the restored
   records (students, fee collections, accounts) look correct.

### Notes

- Backups are plain SQL dumps (`pg_dump` default format) — human-readable and
  restorable with standard `psql`/`pg_dump` tooling even outside Docker.
- Backups are **not** automatically deleted; periodically clean out old files
  in `backups/` if disk space matters, and keep at least one recent backup
  copied somewhere outside the project folder (external drive, cloud storage)
  in case the whole machine or Docker volume is lost.
- If you already ran `docker compose down -v` in the past and lost data, that
  data is not recoverable unless you have a backup file from before that point.

## API overview

- `GET /api/auth/accounts`
- `POST /api/auth/login`

## Notes

- The frontend is currently focused on the login experience only.
- The backend uses PostgreSQL by default, both locally and in Docker.
- The login screen is proxy-connected to the Spring Boot API through Nginx in the frontend container.
