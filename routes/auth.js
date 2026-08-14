const express = require('express');
const bcrypt  = require('bcryptjs');
const db      = require('../db');
const router  = express.Router();

router.post('/register', async (req, res) => {
  const { username, email, password, bio = '', avatar_url = '' } = req.body;
  if (!username || !email || !password) return res.status(400).json({ error: 'All fields required.' });
  try {
    const hash = await bcrypt.hash(password, 10);
    const [r] = db.query(
      'INSERT INTO users (username,email,password_hash,bio,avatar_url) VALUES (?,?,?,?,?)',
      [username, email, hash, bio, avatar_url]
    );
    req.session.userId = r.insertId;
    req.session.username = username;
    res.json({ userId: r.insertId, username });
  } catch (e) {
    res.status(400).json({ error: e.message.includes('UNIQUE') ? 'Username/email taken.' : e.message });
  }
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const [rows] = db.query('SELECT * FROM users WHERE email=?', [email]);
  const user = rows[0];
  if (!user || !await bcrypt.compare(password, user.password_hash))
    return res.status(401).json({ error: 'Invalid credentials.' });
  req.session.userId = user.id;
  req.session.username = user.username;
  res.json({ userId: user.id, username: user.username });
});

router.post('/logout', (req, res) => req.session.destroy(() => res.json({ ok: true })));

router.get('/me', (req, res) =>
  req.session.userId
    ? res.json({ userId: req.session.userId, username: req.session.username })
    : res.status(401).json({ error: 'Not logged in.' })
);

module.exports = router;
