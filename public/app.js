// ── Shared utilities ──

const API = async (url, opts = {}) => {
  const isWrite = opts.method && opts.method !== 'GET';
  const headers = isWrite ? { 'Content-Type': 'application/json' } : {};
  const res  = await fetch(url, { credentials: 'include', headers, ...opts });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
};

const toast = (msg, type = 'ok') => {
  const el = document.createElement('div');
  el.className = `toast toast-${type}`;
  el.textContent = msg;
  document.getElementById('toast').appendChild(el);
  setTimeout(() => el.remove(), 3500);
};

const avatar = (u, cls = 'av-sm') => {
  if (u.avatar_url)
    return `<img src="${u.avatar_url}" class="av ${cls}" alt="${u.username}" onerror="this.outerHTML='<div class=\\'av ${cls}\\'>${u.username[0]}</div>'">`;
  return `<div class="av ${cls}">${u.username[0]}</div>`;
};

const timeAgo = (dt) => {
  const s = Math.floor((Date.now() - new Date(dt.replace(' ', 'T') + 'Z')) / 1000);
  if (s < 60)    return 'just now';
  if (s < 3600)  return Math.floor(s / 60) + 'm ago';
  if (s < 86400) return Math.floor(s / 3600) + 'h ago';
  return Math.floor(s / 86400) + 'd ago';
};

// ── Post card HTML ──
const postHTML = (p, myId) => `
  <div class="post" id="post-${p.id}">
    <div class="post-header">
      <a class="post-user" href="/profile?id=${p.user_id}">
        ${avatar(p, 'av-sm')}
        <div>
          <div class="uname">${p.username}</div>
          <div class="utime">${timeAgo(p.created_at)}</div>
        </div>
      </a>
      ${p.user_id == myId ? `<button class="btn-icon" onclick="deletePost(${p.id})" title="Delete post">✕</button>` : ''}
    </div>
    <div class="post-body">${escHtml(p.content)}</div>
    ${p.image_url ? `<img src="${p.image_url}" class="post-img" alt="post">` : ''}
    <div class="post-actions">
      <button class="act-btn ${p.i_liked ? 'liked' : ''}" id="like-${p.id}" onclick="toggleLike(${p.id})">
        <span id="li-${p.id}">${p.i_liked ? '♥' : '♡'}</span>
        <span id="lc-${p.id}">${p.likes_count}</span>
      </button>
      <button class="act-btn" onclick="toggleComments(${p.id})">
        &#128172; <span id="cc-${p.id}">${p.comments_count}</span>
      </button>
    </div>
    <div class="comments" id="comments-${p.id}">
      <div class="comment-list" id="clist-${p.id}"></div>
      <div class="comment-input">
        ${avatar({ username: window._me?.username || '?', avatar_url: window._me?.avatar_url || '' }, 'av-sm')}
        <input type="text" placeholder="Leave a comment..." id="cinput-${p.id}"
          onkeydown="if(event.key==='Enter')addComment(${p.id})">
        <button class="btn btn-sm btn-primary" onclick="addComment(${p.id})">Reply</button>
      </div>
    </div>
  </div>`;

const commentHTML = (c, myId) => `
  <div class="comment" id="comment-${c.id}">
    ${avatar(c, 'av-sm')}
    <div class="comment-body">
      <div class="comment-meta">
        <span class="comment-user">${c.username}</span>
        <div style="display:flex;align-items:center;gap:8px">
          <span class="comment-time">${timeAgo(c.created_at)}</span>
          ${c.user_id == myId ? `<button class="btn-icon" onclick="deleteComment(${c.id})">✕</button>` : ''}
        </div>
      </div>
      <div class="comment-text">${escHtml(c.content)}</div>
    </div>
  </div>`;

// Prevent XSS
const escHtml = (s) => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');

// ── Auth guard ──
async function guardAuth() {
  try {
    const me = await API('/api/auth/me');
    window._me = me;
    return me;
  } catch {
    window.location.href = '/';
  }
}

// ── Actions ──
async function toggleLike(id) {
  try {
    const d = await API(`/api/posts/${id}/like`, { method: 'POST' });
    document.getElementById(`like-${id}`).className = 'act-btn' + (d.liked ? ' liked' : '');
    document.getElementById(`li-${id}`).textContent  = d.liked ? '♥' : '♡';
    document.getElementById(`lc-${id}`).textContent  = d.likes_count;
  } catch (e) { toast(e.message, 'err'); }
}

async function toggleComments(postId) {
  const sec = document.getElementById(`comments-${postId}`);
  sec.classList.toggle('open');
  if (sec.classList.contains('open') && !sec.dataset.loaded) {
    sec.dataset.loaded = '1';
    await loadComments(postId);
  }
}

async function loadComments(postId) {
  const list  = document.getElementById(`clist-${postId}`);
  const items = await API(`/api/comments/${postId}`);
  list.innerHTML = items.length
    ? items.map(c => commentHTML(c, window._me?.userId)).join('')
    : '<p class="empty" style="padding:10px 0;font-size:12px">No comments yet.</p>';
}

async function addComment(postId) {
  const inp = document.getElementById(`cinput-${postId}`);
  if (!inp.value.trim()) return;
  try {
    const c = await API(`/api/comments/${postId}`, { method: 'POST', body: JSON.stringify({ content: inp.value }) });
    const list = document.getElementById(`clist-${postId}`);
    list.insertAdjacentHTML('beforeend', commentHTML(c, window._me?.userId));
    const el = document.getElementById(`cc-${postId}`);
    el.textContent = parseInt(el.textContent) + 1;
    inp.value = '';
  } catch (e) { toast(e.message, 'err'); }
}

async function deleteComment(id) {
  try {
    await API(`/api/comments/${id}`, { method: 'DELETE' });
    document.getElementById(`comment-${id}`)?.remove();
  } catch (e) { toast(e.message, 'err'); }
}

async function deletePost(id) {
  if (!confirm('Delete this post?')) return;
  try {
    await API(`/api/posts/${id}`, { method: 'DELETE' });
    document.getElementById(`post-${id}`)?.remove();
    toast('Post deleted.');
  } catch (e) { toast(e.message, 'err'); }
}
