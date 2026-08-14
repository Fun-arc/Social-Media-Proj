const express = require('express');
const db      = require('../db');
const auth    = require('../middleware/auth');
const router  = express.Router();

const postSelect = (myId) => `
  SELECT p.id, p.content, p.image_url, p.created_at,
    u.id user_id, u.username, u.avatar_url,
    (SELECT COUNT(*) FROM likes    WHERE post_id=p.id) likes_count,
    (SELECT COUNT(*) FROM comments WHERE post_id=p.id) comments_count,
    (SELECT COUNT(*) FROM likes    WHERE post_id=p.id AND user_id=${myId}) i_liked
  FROM posts p JOIN users u ON p.user_id=u.id`;

router.get('/feed', auth, (req, res) => {
  const id = req.session.userId;
  const [rows] = db.query(
    `${postSelect(id)} WHERE p.user_id=? OR p.user_id IN
     (SELECT following_id FROM followers WHERE follower_id=?)
     ORDER BY p.created_at DESC LIMIT 30`, [id, id]);
  res.json(rows);
});

router.get('/all', auth, (req, res) => {
  const [rows] = db.query(`${postSelect(req.session.userId)} ORDER BY p.created_at DESC LIMIT 50`);
  res.json(rows);
});

router.get('/user/:uid', auth, (req, res) => {
  const [rows] = db.query(
    `${postSelect(req.session.userId)} WHERE p.user_id=? ORDER BY p.created_at DESC`,
    [req.params.uid]);
  res.json(rows);
});

router.post('/', auth, (req, res) => {
  const { content, image_url = '' } = req.body;
  if (!content?.trim()) return res.status(400).json({ error: 'Content required.' });
  const [r] = db.query('INSERT INTO posts (user_id,content,image_url) VALUES (?,?,?)',
    [req.session.userId, content.trim(), image_url]);
  res.json({ postId: r.insertId });
});

router.delete('/:id', auth, (req, res) => {
  const [r] = db.query('DELETE FROM posts WHERE id=? AND user_id=?',
    [req.params.id, req.session.userId]);
  r.affectedRows ? res.json({ ok: true }) : res.status(403).json({ error: 'Not allowed.' });
});

router.post('/:id/like', auth, (req, res) => {
  const [ex] = db.query('SELECT 1 FROM likes WHERE post_id=? AND user_id=?',
    [req.params.id, req.session.userId]);
  if (ex.length) {
    db.query('DELETE FROM likes WHERE post_id=? AND user_id=?', [req.params.id, req.session.userId]);
  } else {
    db.query('INSERT OR IGNORE INTO likes (post_id,user_id) VALUES (?,?)', [req.params.id, req.session.userId]);
  }
  const [cnt] = db.query('SELECT COUNT(*) c FROM likes WHERE post_id=?', [req.params.id]);
  res.json({ liked: !ex.length, likes_count: cnt[0].c });
});

module.exports = router;
