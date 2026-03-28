# Auth App — Node.js + Express + SQLite

A simple, secure login & registration system.

## Features
- User registration with First Name, Last Name, Email & Password
- Passwords hashed with **bcrypt** (salt rounds: 12) — never stored in plain text
- Session-based authentication via **express-session**
- SQLite database (file: `users.db`) — no external DB server needed
- Protected `/api/me` endpoint to verify session

## Database Schema

```sql
CREATE TABLE users (
  UserId    INTEGER PRIMARY KEY AUTOINCREMENT,
  FirstName TEXT    NOT NULL,
  LastName  TEXT    NOT NULL,
  Email     TEXT    NOT NULL UNIQUE,
  Password  TEXT    NOT NULL   -- bcrypt hash with salt
);
```

## Setup

### Prerequisites
- Node.js v18+ installed

### Install & Run

```bash
# 1. Install dependencies
npm install

# 2. Start the server
npm start

# (optional) Dev mode with auto-reload
npm run dev
```

Then open: **http://localhost:3000**

## API Endpoints

| Method | Route           | Description                        |
|--------|-----------------|------------------------------------|
| POST   | /api/register   | Create account                     |
| POST   | /api/login      | Sign in                            |
| POST   | /api/logout     | Destroy session                    |
| GET    | /api/me         | Get current user (session check)   |

## Security Notes

- Passwords use bcrypt with **12 salt rounds** (computationally expensive, slows brute-force)
- Sessions are HTTP-only cookies (protected from JS access)
- Duplicate email check prevents duplicate accounts
- Password minimum length: 8 characters enforced server-side

## Production Checklist

Before going live:
- [ ] Replace the session `secret` in `server.js` with a long random string (e.g. from `openssl rand -hex 32`)
- [ ] Set `cookie.secure: true` if serving over HTTPS
- [ ] Store the session secret in an environment variable (`.env` + `dotenv`)
- [ ] Consider using PostgreSQL instead of SQLite for concurrent production load
