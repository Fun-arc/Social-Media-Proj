const express = require('express');
const db      = require('../db');
const auth    = require('../middleware/auth');
const router  = express.Router();

router.get('/:postId', auth, (req, res) => {
  const [rows] = db.query(
    `SELECT c.id, c.content, c.created_at, u.id user_id, u.username, u.avatar_url
     FROM comments c JOIN users u ON c.user_id=u.id
     WHERE c.post_id=? ORDER BY c.created_at ASC`, [req.params.postId]);
  res.json(rows);
});

router.post('/:postId', auth, (req, res) => {
  const { content } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'Comment cannot be empty.' });
  const [r] = db.query('INSERT INTO comments (post_id,user_id,content) VALUES (?,?,?)',
    [req.params.postId, req.session.userId, content.trim()]);
  const [rows] = db.query(
    `SELECT c.id, c.content, c.created_at, u.id user_id, u.username, u.avatar_url
     FROM comments c JOIN users u ON c.user_id=u.id WHERE c.id=?`, [r.insertId]);
  res.json(rows[0]);
});

router.delete('/:id', auth, (req, res) => {
  const [r] = db.query('DELETE FROM comments WHERE id=? AND user_id=?',
    [req.params.id, req.session.userId]);
  r.affectedRows ? res.json({ ok: true }) : res.status(403).json({ error: 'Not allowed.' });
});

module.exports = router;
