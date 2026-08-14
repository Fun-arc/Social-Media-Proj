require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));
app.use(session({
  secret: process.env.SESSION_SECRET || 'secret123',
  resave: false,
  saveUninitialized: false,
  cookie: { maxAge: 7 * 24 * 60 * 60 * 1000 }
}));

// Mount routes
app.use('/api/auth',     require('./routes/auth'));
app.use('/api/users',    require('./routes/users'));
app.use('/api/posts',    require('./routes/posts'));
app.use('/api/comments', require('./routes/comments'));

// Serve pages
const send = page => (req, res) => res.sendFile(path.join(__dirname, 'public', page));
app.get('/',        send('index.html'));
app.get('/feed',    send('feed.html'));
app.get('/profile', send('profile.html'));
app.get('/explore', send('explore.html'));

app.listen(process.env.PORT || 3001, () =>
  console.log(`🚀 Running on http://localhost:${process.env.PORT || 3001}`)
);
