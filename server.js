const express = require('express');
const bcrypt = require('bcrypt');
const Database = require('better-sqlite3');
const path = require('path');
const session = require('express-session');

const app = express();
const db = new Database('users.db');

// Init DB
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    UserId    INTEGER PRIMARY KEY AUTOINCREMENT,
    FirstName TEXT    NOT NULL,
    LastName  TEXT    NOT NULL,
    Email     TEXT    NOT NULL UNIQUE,
    Password  TEXT    NOT NULL
  )
`);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(session({
  secret: 'replace-with-a-long-random-secret-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 * 24 }
}));
app.use(express.static(path.join(__dirname, 'public')));

// ── Register ──────────────────────────────────────────────────────────────────
app.post('/api/register', async (req, res) => {
  const { firstName, lastName, email, password } = req.body;

  if (!firstName || !lastName || !email || !password)
    return res.status(400).json({ error: 'All fields are required.' });

  if (password.length < 8)
    return res.status(400).json({ error: 'Password must be at least 8 characters.' });

  const existing = db.prepare('SELECT UserId FROM users WHERE Email = ?').get(email);
  if (existing)
    return res.status(409).json({ error: 'An account with that email already exists.' });

  const SALT_ROUNDS = 12;
  const hash = await bcrypt.hash(password, SALT_ROUNDS);

  const result = db.prepare(
    'INSERT INTO users (FirstName, LastName, Email, Password) VALUES (?, ?, ?, ?)'
  ).run(firstName, lastName, email, hash);

  req.session.userId = result.lastInsertRowid;
  req.session.name   = firstName;

  res.json({ success: true, name: firstName });
});

// ── Login ─────────────────────────────────────────────────────────────────────
app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password)
    return res.status(400).json({ error: 'Email and password are required.' });

  const user = db.prepare('SELECT * FROM users WHERE Email = ?').get(email);
  if (!user)
    return res.status(401).json({ error: 'Invalid email or password.' });

  const match = await bcrypt.compare(password, user.Password);
  if (!match)
    return res.status(401).json({ error: 'Invalid email or password.' });

  req.session.userId = user.UserId;
  req.session.name   = user.FirstName;

  res.json({ success: true, name: user.FirstName });
});

// ── Logout ────────────────────────────────────────────────────────────────────
app.post('/api/logout', (req, res) => {
  req.session.destroy(() => res.json({ success: true }));
});

// ── Protected: Dashboard ──────────────────────────────────────────────────────
app.get('/api/me', (req, res) => {
  if (!req.session.userId)
    return res.status(401).json({ error: 'Not authenticated.' });

  const user = db.prepare(
    'SELECT UserId, FirstName, LastName, Email FROM users WHERE UserId = ?'
  ).get(req.session.userId);

  res.json(user);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
