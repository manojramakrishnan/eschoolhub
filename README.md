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

## Seeded login accounts

- `ADMIN`: `admin` / `admin@123`
- `PARENT`: `parent` / `parent@123`

These accounts are inserted automatically when the backend starts and the records do not already exist.

## Run with Docker

Command to start the server:

```bash
docker compose build --no-cache backend frontend
docker compose up
```

Command to stop the server:

```bash
docker compose down -v
```

If the application is running in one Windows PowerShell window, run the stop command in another PowerShell window.

Endpoints:

- Frontend: `http://localhost:3000`
- Backend API: `http://localhost:8080`
- PostgreSQL: `localhost:5432`

Database defaults:

- Database: `sems`
- Username: `sems`
- Password: `sems`

## API overview

- `GET /api/auth/accounts`
- `POST /api/auth/login`

## Notes

- The frontend is currently focused on the login experience only.
- The backend uses PostgreSQL by default, both locally and in Docker.
- The login screen is proxy-connected to the Spring Boot API through Nginx in the frontend container.
