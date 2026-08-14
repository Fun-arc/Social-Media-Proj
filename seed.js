// seed.js — Populates the database with sample users, posts, comments, likes & follows
const bcrypt = require('bcryptjs');
const db     = require('./db');

async function seed() {
  // Clear existing data (fresh seed)
  db.exec('DELETE FROM likes; DELETE FROM comments; DELETE FROM followers; DELETE FROM posts; DELETE FROM users;');

  const hash = await bcrypt.hash('password123', 10);

  const users = [
    { username: 'alex_dev',   email: 'alex@example.com',   bio: 'Full-stack dev. React + Node. Building things on the internet.' },
    { username: 'priya_css',  email: 'priya@example.com',  bio: 'Frontend engineer. Obsessed with CSS, a11y, and design systems.' },
    { username: 'tomasz_k',   email: 'tomasz@example.com', bio: 'Backend @ scale. PostgreSQL, Redis, Go. Writing about distributed systems.' },
    { username: 'sarah_ux',   email: 'sarah@example.com',  bio: 'Product designer → engineer. Making software feel less hostile.' },
    { username: 'devraj',     email: 'devraj@example.com', bio: 'Open source contributor. Python, Rust. Currently learning compilers.' },
  ];

  for (const u of users) {
    db.query('INSERT INTO users (username,email,password_hash,bio) VALUES (?,?,?,?)',
      [u.username, u.email, hash, u.bio]);
  }

  // Get the inserted user IDs
  const [allUsers] = db.query('SELECT id, username FROM users ORDER BY id');
  const uid = (name) => allUsers.find(u => u.username === name)?.id;

  const posts = [
    { user: 'alex_dev',   content: 'Just shipped a new open source project — a lightweight state manager for React with zero boilerplate. Built it over the weekend. GitHub link in bio.' },
    { user: 'priya_css',  content: 'Hot take: most "mobile-first" designs I see are just desktop designs squished into a phone. Real mobile-first means starting from constraints, not adapting from abundance.' },
    { user: 'tomasz_k',   content: 'After 2 years, migrated our monolith to a service-oriented architecture. Lessons:\n\n1. Don\'t do it prematurely\n2. Strangler fig pattern is your friend\n3. Distributed tracing from day one\n\nHappy to answer questions.' },
    { user: 'sarah_ux',   content: 'Reminder: good UX is invisible. If users are talking about your interface, that\'s usually a sign something is wrong.' },
    { user: 'devraj',     content: 'Reading through the CPython source today. The amount of C macros in there is... humbling. Respect to the core devs keeping this all together.' },
    { user: 'alex_dev',   content: 'The best code review feedback I ever got: "This works, but will you understand it at 2am during an outage?" Changed how I write code.' },
    { user: 'priya_css',  content: 'CSS logical properties are so underrated. Once you start thinking in `inline` and `block` instead of `left/right` and `top/bottom`, you can\'t go back. Makes RTL support almost free.' },
    { user: 'tomasz_k',   content: 'Spent 4 hours debugging a production issue. The root cause: a developer (me, 6 months ago) had left a `sleep(1)` in the code "just to be safe". Never again.' },
    { user: 'devraj',     content: 'Writing a parser from scratch for a toy language. Day 3. Starting to understand why people use parser generators. Also starting to understand why some people don\'t.' },
    { user: 'sarah_ux',   content: 'The best feature request I\'ve gotten: "Can you make the error message actually tell me what went wrong?" Turns out our errors just said "Something went wrong." Fixed immediately.' },
  ];

  for (const p of posts) {
    db.query('INSERT INTO posts (user_id, content) VALUES (?,?)', [uid(p.user), p.content]);
  }

  const [allPosts] = db.query('SELECT id FROM posts ORDER BY id');

  // Comments
  const comments = [
    { postIdx: 0, user: 'priya_css', content: 'Nice! What did you use for state serialization?' },
    { postIdx: 0, user: 'devraj',    content: 'Gave it a star. The API looks really clean.' },
    { postIdx: 0, user: 'tomasz_k',  content: 'How does it handle async state updates?' },
    { postIdx: 1, user: 'alex_dev',  content: 'So true. I see this in design reviews all the time.' },
    { postIdx: 1, user: 'sarah_ux',  content: 'This is why I start every new project by designing the 320px breakpoint first.' },
    { postIdx: 2, user: 'alex_dev',  content: 'What tracing stack did you go with? Jaeger or something self-hosted?' },
    { postIdx: 2, user: 'devraj',    content: 'How long did the migration take total? We\'re considering something similar.' },
    { postIdx: 3, user: 'priya_css', content: 'Bookmarking this for the next time someone asks me to justify accessibility work.' },
    { postIdx: 5, user: 'sarah_ux',  content: 'This. Readable code > clever code every time.' },
    { postIdx: 5, user: 'devraj',    content: 'Changed how I name variables after reading a similar piece. Now I write names like documentation.' },
    { postIdx: 7, user: 'alex_dev',  content: 'Haha. The `sleep` tax. We all pay it eventually.' },
    { postIdx: 8, user: 'priya_css', content: 'Which language? Curious what syntax decisions you\'re making.' },
    { postIdx: 8, user: 'tomasz_k',  content: 'I went through this phase. Ended up using ANTLR. Saved my sanity.' },
  ];

  for (const c of comments) {
    const postId = allPosts[c.postIdx]?.id;
    if (postId) db.query('INSERT INTO comments (post_id,user_id,content) VALUES (?,?,?)',
      [postId, uid(c.user), c.content]);
  }

  // Likes — spread them naturally
  const likeMap = [
    { postIdx: 0, users: ['priya_css','sarah_ux','devraj','tomasz_k'] },
    { postIdx: 1, users: ['alex_dev','tomasz_k','devraj'] },
    { postIdx: 2, users: ['alex_dev','priya_css','sarah_ux','devraj'] },
    { postIdx: 3, users: ['alex_dev','priya_css','tomasz_k','devraj'] },
    { postIdx: 4, users: ['alex_dev','priya_css','sarah_ux'] },
    { postIdx: 5, users: ['priya_css','tomasz_k','sarah_ux','devraj'] },
    { postIdx: 6, users: ['alex_dev','sarah_ux','devraj'] },
    { postIdx: 7, users: ['alex_dev','priya_css','devraj'] },
    { postIdx: 8, users: ['priya_css','tomasz_k','alex_dev'] },
    { postIdx: 9, users: ['alex_dev','tomasz_k','priya_css'] },
  ];

  for (const { postIdx, users: likers } of likeMap) {
    const postId = allPosts[postIdx]?.id;
    if (!postId) continue;
    for (const u of likers) {
      db.query('INSERT OR IGNORE INTO likes (post_id,user_id) VALUES (?,?)', [postId, uid(u)]);
    }
  }

  // Follows — some mutual, some one-way
  const followPairs = [
    ['alex_dev',  'priya_css'],
    ['alex_dev',  'tomasz_k'],
    ['alex_dev',  'devraj'],
    ['priya_css', 'alex_dev'],
    ['priya_css', 'sarah_ux'],
    ['tomasz_k',  'alex_dev'],
    ['tomasz_k',  'devraj'],
    ['sarah_ux',  'priya_css'],
    ['sarah_ux',  'alex_dev'],
    ['devraj',    'tomasz_k'],
    ['devraj',    'alex_dev'],
    ['devraj',    'priya_css'],
  ];

  for (const [a, b] of followPairs) {
    db.query('INSERT OR IGNORE INTO followers (follower_id,following_id) VALUES (?,?)', [uid(a), uid(b)]);
  }

  console.log(`✅ Seeded: ${users.length} users, ${posts.length} posts, ${comments.length} comments`);
  console.log('   Login with any user: email like alex@example.com, password: password123');
}

seed().catch(e => { console.error('❌', e.message); process.exit(1); });
