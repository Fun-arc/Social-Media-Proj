const express = require('express');
const db      = require('../db');
const auth    = require('../middleware/auth');
const router  = express.Router();

// Update own profile — must be BEFORE /:id to avoid capture
router.put('/me/profile', auth, (req, res) => {
  const { bio = '', avatar_url = '' } = req.body;
  db.query('UPDATE users SET bio=?, avatar_url=? WHERE id=?', [bio, avatar_url, req.session.userId]);
  res.json({ ok: true });
});

// Get user profile + follow status
router.get('/:id', auth, (req, res) => {
  const [rows] = db.query(`
    SELECT id, username, bio, avatar_url, created_at,
      (SELECT COUNT(*) FROM followers WHERE following_id=users.id) followers_count,
      (SELECT COUNT(*) FROM followers WHERE follower_id=users.id)  following_count,
      (SELECT COUNT(*) FROM followers WHERE follower_id=? AND following_id=users.id) i_follow
    FROM users WHERE id=?`, [req.session.userId, req.params.id]);
  rows[0] ? res.json(rows[0]) : res.status(404).json({ error: 'Not found.' });
});

// Search / list all users
router.get('/', auth, (req, res) => {
  const q = req.query.search ? `%${req.query.search}%` : '%';
  const [rows] = db.query(
    `SELECT id, username, bio, avatar_url,
      (SELECT COUNT(*) FROM followers WHERE following_id=users.id) followers_count
     FROM users WHERE username LIKE ? ORDER BY username`, [q]);
  res.json(rows);
});

router.post('/:id/follow', auth, (req, res) => {
  db.query('INSERT OR IGNORE INTO followers (follower_id,following_id) VALUES (?,?)',
    [req.session.userId, req.params.id]);
  res.json({ ok: true });
});

router.delete('/:id/follow', auth, (req, res) => {
  db.query('DELETE FROM followers WHERE follower_id=? AND following_id=?',
    [req.session.userId, req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
