/* =====================================================
   social.js — Чат + Друзья + Онлайн + Профиль пользователя.
   Работает со второй Google-таблицей (Apps Script).
   Заменяет chat.js и friends.js.
   ===================================================== */
(function () {
  'use strict';

  var SOCIAL_URL = 'https://script.google.com/macros/s/AKfycbw7I3uei6tMQTtayZeOGGxoTb4xXdkrFgqlNX67v0siBS2ke1rFcjszk7gnx5mjbZ8rLQ/exec';
  var PING_INTERVAL = 30000;
  var CHAT_REFRESH = 8000;
  var _pingTimer = null;
  var _chatTimer = null;

  function getUser() {
    try {
      var db = JSON.parse(localStorage.getItem('r1c_db') || '{}');
      var session = db.session;
      return (db.users || []).find(function (u) { return u.id === session; }) || null;
    } catch (e) { return null; }
  }

  function callApi(action, data) {
    var body = Object.assign({ a: action }, data);
    return fetch(SOCIAL_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { return { ok:false, error:'net' }; } })
      .catch(function () { return { ok:false, error:'net' }; });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c];
    });
  }

  /* ---------- добавление пунктов меню ---------- */
  var ICONS = {
    chat: '<path d="M4 5h16v11H8l-4 4z"/>',
    friends: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M14 20c0-2.8 2-4.5 4.5-4.5 1 0 1.8.1 2.5.4"/>'
  };

  function addMenuItems(container, cls) {
    if (!container) return false;
    var changed = false;
    ['chat', 'friends'].forEach(function (key) {
      if (!container.querySelector('[data-r="' + key + '"]')) {
        var a = document.createElement('a');
        a.href = '#/' + key;
        a.dataset.r = key;
        if (cls) a.className = cls;
        a.innerHTML = '<span class="ti"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[key] + '</svg><b class="bd" hidden></b></span><span class="tl">' + (key === 'chat' ? 'Чат' : 'Друзья') + '</span>';
        container.appendChild(a);
        changed = true;
      }
    });
    if (changed) container.style.setProperty('--n', container.querySelectorAll('a[data-r]').length);
    return changed;
  }

  function injectMenu() {
    addMenuItems(document.getElementById('tabbar'), '');
    addMenuItems(document.getElementById('navlist'), 'nav-i');
  }

  var _menuObs = null;
  function watchMenu() {
    injectMenu();
    if (_menuObs) _menuObs.disconnect();
    _menuObs = new MutationObserver(function () { injectMenu(); });
    ['tabbar', 'navlist'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) _menuObs.observe(el, { childList:true });
    });
  }

  /* ---------- ЧАТ ---------- */
  function renderChatPage() {
    var view = document.getElementById('view');
    if (!view) return;
    var u = getUser();
    if (!u) {
      view.innerHTML = '<div class="empty-note">Войди в профиль, чтобы открыть общий чат.<br><br><a class="btn pri" href="#/auth">Войти</a></div>';
      return;
    }
    view.innerHTML =
      '<h1 class="h-lg">Общий чат</h1>' +
      '<p class="mut" style="margin:8px 0 18px">Сообщения видны всем пользователям. Чат очищается каждый день в 00:00.</p>' +
      '<div class="card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;height:calc(100vh - 260px);min-height:360px;max-height:640px">' +
        '<div id="social-msgs" style="flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:var(--card2)"></div>' +
        '<div style="display:flex;border-top:1px solid var(--line);background:var(--card)">' +
          '<input id="social-input" type="text" placeholder="Написать сообщение..." style="flex:1;border:none;padding:14px;font-size:14px;outline:none;font-family:inherit;background:transparent;color:var(--ink)" />' +
          '<button id="social-send" style="border:none;background:var(--acc);color:var(--acc-ink);font-size:18px;padding:0 20px;cursor:pointer">➤</button>' +
        '</div>' +
      '</div>';

    var msgsEl = document.getElementById('social-msgs');
    var input = document.getElementById('social-input');
    var sendBtn = document.getElementById('social-send');

    sendBtn.addEventListener('click', function () {
      var text = input.value.trim();
      if (!text) return;
      input.value = '';
      callApi('chat_post', { login:u.login, name:u.name, role:u.role, message:text }).then(function (r) {
        if (r.ok) loadChat(msgsEl);
      });
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sendBtn.click(); }
    });
    msgsEl.addEventListener('click', function (e) {
      var del = e.target.closest('[data-del]');
      if (!del) return;
      callApi('chat_delete', { id:del.dataset.del, role:u.role }).then(function (r) {
        if (r.ok) loadChat(msgsEl);
      });
    });

    loadChat(msgsEl);
    if (_chatTimer) clearInterval(_chatTimer);
    _chatTimer = setInterval(function () {
      if ((location.hash || '').indexOf('#/chat') === 0 && document.getElementById('social-msgs')) loadChat(msgsEl);
      else { clearInterval(_chatTimer); _chatTimer = null; }
    }, CHAT_REFRESH);
  }

  function loadChat(container) {
    callApi('chat_list', {}).then(function (r) {
      if (!r.ok || !container) return;
      var u = getUser();
      var myLogin = u ? u.login.toLowerCase() : '';
      var isAdm = u && u.role === 'admin';
      var msgs = r.messages || [];
      container.innerHTML = msgs.map(function (m) {
        var own = String(m.login).toLowerCase() === myLogin;
        var del = (isAdm || own) ? '<button data-del="' + m.id + '" title="Удалить" style="position:absolute;top:4px;right:6px;background:transparent;border:none;cursor:pointer;font-size:12px;opacity:.55">🗑</button>' : '';
        var meta = own ? 'Вы' : (m.name || m.login);
        if (m.role === 'admin') meta += ' · админ';
        return '<div style="padding:9px 30px 9px 12px;border-radius:12px;max-width:85%;font-size:14px;line-height:1.45;word-wrap:break-word;position:relative;' +
          (own ? 'align-self:flex-end;background:var(--acc);color:var(--acc-ink);border-bottom-right-radius:3px'
               : 'align-self:flex-start;background:var(--card);border:1px solid var(--line);color:var(--ink);border-bottom-left-radius:3px') + '">' +
          '<div style="font-size:11px;opacity:.65;margin-bottom:3px">' + escapeHtml(meta) + '</div>' +
          escapeHtml(m.message) + del + '</div>';
      }).join('') || '<div class="mut sm" style="text-align:center;padding:20px">Пока сообщений нет. Напиши первым!</div>';
      container.scrollTop = container.scrollHeight;
    });
  }

  /* ---------- ДРУЗЬЯ ---------- */
  function renderFriendsPage() {
    var view = document.getElementById('view');
    if (!view) return;
    var u = getUser();
    if (!u) {
      view.innerHTML = '<div class="empty-note">Войди в профиль, чтобы открыть друзей.<br><br><a class="btn pri" href="#/auth">Войти</a></div>';
      return;
    }
    view.innerHTML =
      '<h1 class="h-lg">Друзья</h1>' +
      '<p class="mut" style="margin:8px 0 18px">Найди пользователя по логину или имени, добавь в друзья и смотри, кто онлайн.</p>' +
      '<div class="card" style="margin-bottom:14px">' +
        '<input id="social-search" class="inp" placeholder="Поиск: логин или имя" />' +
      '</div>' +
      '<div id="social-friends-list"></div>';

    var searchInput = document.getElementById('social-search');
    searchInput.addEventListener('input', function () {
      loadFriends(u, searchInput.value.trim());
    });
    loadFriends(u, '');
  }

  function loadFriends(u, query) {
    callApi('friends_list', { myLogin:u.login }).then(function (fr) {
      if (!fr.ok) fr = { friends:[], incoming:[], outgoing:[] };
      callApi('users_list', {}).then(function (ur) {
        var users = ur.ok ? (ur.users || []) : [];
        renderFriends(u, fr, users, query || '');
      });
    });
  }

  function renderFriends(u, data, users, query) {
    var container = document.getElementById('social-friends-list');
    if (!container) return;
    var myLogin = u.login.toLowerCase();
    var q = (query || '').toLowerCase();

    var friendSet = {}, pendingOutSet = {}, pendingInSet = {};
    (data.friends || []).forEach(function (f) { friendSet[f.login.toLowerCase()] = true; });
    (data.outgoing || []).forEach(function (f) { pendingOutSet[f.to.toLowerCase()] = true; });
    (data.incoming || []).forEach(function (f) { pendingInSet[f.from.toLowerCase()] = true; });

    var html = '';

    if (data.incoming && data.incoming.length) {
      html += '<h2 class="sec-t">Входящие заявки (' + data.incoming.length + ')</h2>';
      data.incoming.forEach(function (r) {
        html += '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">' +
          '<a href="#/user/' + encodeURIComponent(r.from) + '" style="color:inherit;text-decoration:none"><b>' + escapeHtml(r.from) + '</b></a>' +
          '<div style="display:flex;gap:6px">' +
            '<button class="btn sm pri" data-accept="' + r.id + '">Принять</button>' +
            '<button class="btn sm ghost" data-reject="' + r.id + '">Отклонить</button>' +
          '</div>' +
        '</div>';
      });
    }

    if (data.outgoing && data.outgoing.length) {
      html += '<h2 class="sec-t">Исходящие (' + data.outgoing.length + ')</h2>';
      data.outgoing.forEach(function (r) {
        html += '<div class="card" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
          '<a href="#/user/' + encodeURIComponent(r.to) + '" style="color:inherit;text-decoration:none"><b>' + escapeHtml(r.to) + '</b></a>' +
          '<span class="mut sm">ожидает</span>' +
        '</div>';
      });
    }

    if (data.friends && data.friends.length) {
      html += '<h2 class="sec-t">Мои друзья (' + data.friends.length + ')</h2>';
      data.friends.forEach(function (f) {
        var login = f.login.toLowerCase();
        var info = users.find(function (x) { return x.login === login; });
        var isOn = info && info.online;
        var displayName = (info && info.name) ? info.name : f.login;
        html += '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">' +
          '<a href="#/user/' + encodeURIComponent(login) + '" style="color:inherit;text-decoration:none"><b>' + escapeHtml(displayName) + '</b></a> ' +
          '<span class="mut sm" style="color:' + (isOn ? '#2e7d32' : '#999') + '">' + (isOn ? '● онлайн' : '○ офлайн') + '</span>' +
          '<div style="display:flex;gap:6px">' +
            '<a class="btn sm ghost" href="#/user/' + encodeURIComponent(login) + '" style="text-decoration:none">Профиль</a>' +
            '<button class="btn sm ghost" data-remove="' + escapeHtml(f.login) + '">Удалить</button>' +
          '</div>' +
        '</div>';
      });
    }

    var others = users.filter(function (x) { return x.login !== myLogin; });
    if (q) others = others.filter(function (x) { return (x.login || '').toLowerCase().includes(q) || (x.name || '').toLowerCase().includes(q); });
    others = others.filter(function (x) { return !friendSet[x.login]; });

    if (others.length) {
      html += '<h2 class="sec-t">' + (q ? 'Найдено' : 'Пользователи') + ' (' + others.length + ')</h2>';
      others.forEach(function (x) {
        var login = x.login.toLowerCase();
        var btn;
        if (pendingOutSet[login]) btn = '<span class="mut sm">заявка отправлена</span>';
        else if (pendingInSet[login]) btn = '<span class="mut sm">хочет добавить вас</span>';
        else btn = '<button class="btn sm pri" data-add="' + escapeHtml(x.login) + '">В друзья</button>';
        html += '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">' +
          '<a href="#/user/' + encodeURIComponent(login) + '" style="color:inherit;text-decoration:none"><b>' + escapeHtml(x.name || x.login) + '</b></a> ' +
          '<span class="mut sm" style="color:' + (x.online ? '#2e7d32' : '#999') + '">' + (x.online ? '● онлайн' : '○ офлайн') + '</span>' +
          '<div style="display:flex;gap:6px">' +
            '<a class="btn sm ghost" href="#/user/' + encodeURIComponent(login) + '" style="text-decoration:none">Профиль</a>' +
            btn +
          '</div>' +
        '</div>';
      });
    }

    if (!html) html = '<div class="empty-note">Пока никого. Пригласи друзей зайти на сайт!</div>';
    container.innerHTML = html;

    container.querySelectorAll('[data-accept]').forEach(function (b) {
      b.addEventListener('click', function () {
        callApi('friends_respond', { id:b.dataset.accept, action:'accept', myLogin:u.login }).then(function () { loadFriends(u, query); });
      });
    });
    container.querySelectorAll('[data-reject]').forEach(function (b) {
      b.addEventListener('click', function () {
        callApi('friends_respond', { id:b.dataset.reject, action:'reject', myLogin:u.login }).then(function () { loadFriends(u, query); });
      });
    });
    container.querySelectorAll('[data-remove]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('Удалить ' + b.dataset.remove + ' из друзей?')) return;
        callApi('friends_remove', { fromLogin:u.login, toLogin:b.dataset.remove }).then(function () { loadFriends(u, query); });
      });
    });
    container.querySelectorAll('[data-add]').forEach(function (b) {
      b.addEventListener('click', function () {
        callApi('friends_request', { fromLogin:u.login, toLogin:b.dataset.add }).then(function (r) {
          if (r.ok) loadFriends(u, query);
          else alert('Ошибка: ' + (r.error || 'неизвестно'));
        });
      });
    });
  }

  /* ---------- ПРОФИЛЬ ПОЛЬЗОВАТЕЛЯ ---------- */
  function renderUserPage(login) {
    var view = document.getElementById('view');
    if (!view) return;
    var u = getUser();
    if (!u) {
      view.innerHTML = '<div class="empty-note">Войди в профиль.<br><br><a class="btn pri" href="#/auth">Войти</a></div>';
      return;
    }
    login = (login || '').toLowerCase();
    view.innerHTML = '<div class="empty-note">Загрузка профиля...</div>';

    callApi('users_list', {}).then(function (ur) {
      var users = ur.ok ? (ur.users || []) : [];
      var info = users.find(function (x) { return x.login === login; });
      if (!info) {
        view.innerHTML = '<div class="empty-note">Пользователь не найден.<br><br><a class="btn pri" href="#/friends">К друзьям</a></div>';
        return;
      }
      var isMe = login === u.login.toLowerCase();
      callApi('friends_list', { myLogin:u.login }).then(function (fr) {
        var isFriend = (fr.friends || []).some(function (f) { return f.login === login; });
        var isPendingOut = (fr.outgoing || []).some(function (f) { return f.to === login; });
        var isPendingIn = (fr.incoming || []).some(function (f) { return f.from === login; });

        var actionBtn = '';
        if (isMe) actionBtn = '<span class="mut">Это вы</span>';
        else if (isFriend) actionBtn = '<button class="btn pri" id="social-user-remove">Удалить из друзей</button>';
        else if (isPendingOut) actionBtn = '<span class="mut">Заявка отправлена</span>';
        else if (isPendingIn) actionBtn = '<span class="mut">Хочет добавить вас</span>';
        else actionBtn = '<button class="btn pri" id="social-user-add">Добавить в друзья</button>';

        view.innerHTML =
          '<a class="back" href="#/friends">← К друзьям</a>' +
          '<div class="card edge" style="display:flex;gap:16px;align-items:center">' +
            '<div class="ava xl" style="--av:#FFD800;font-size:48px">' + escapeHtml((info.name || info.login).charAt(0).toUpperCase()) + '</div>' +
            '<div style="flex:1">' +
              '<h1 style="margin:0">' + escapeHtml(info.name || info.login) + '</h1>' +
              '<div class="mut sm" style="margin-top:4px">@' + escapeHtml(info.login) + '</div>' +
              '<div class="mut sm" style="margin-top:6px;color:' + (info.online ? '#2e7d32' : '#999') + '">' + (info.online ? '● онлайн' : '○ офлайн') + '</div>' +
            '</div>' +
          '</div>' +
          '<div style="margin-top:16px;display:flex;gap:8px">' + actionBtn + '</div>';

        var addBtn = document.getElementById('social-user-add');
        if (addBtn) addBtn.addEventListener('click', function () {
          callApi('friends_request', { fromLogin:u.login, toLogin:login }).then(function (r) {
            if (r.ok) renderUserPage(login);
            else alert('Ошибка: ' + (r.error || 'неизвестно'));
          });
        });
        var remBtn = document.getElementById('social-user-remove');
        if (remBtn) remBtn.addEventListener('click', function () {
          if (!confirm('Удалить ' + login + ' из друзей?')) return;
          callApi('friends_remove', { fromLogin:u.login, toLogin:login }).then(function () { renderUserPage(login); });
        });
      });
    });
  }

  /* ---------- роутинг по хэшу ---------- */
  function route() {
    var h = location.hash || '';
    if (h.indexOf('#/chat') === 0) setTimeout(renderChatPage, 50);
    else if (h.indexOf('#/friends') === 0) setTimeout(renderFriendsPage, 50);
    else if (h.indexOf('#/user/') === 0) {
      var login = decodeURIComponent(h.slice('#/user/'.length));
      setTimeout(function () { renderUserPage(login); }, 50);
    }
  }

  function pingPresence() {
    var u = getUser();
    if (!u) return;
    callApi('presence_ping', { login:u.login, name:u.name });
  }

  function init() {
    watchMenu();
    window.addEventListener('hashchange', route);
    route();
    if (_pingTimer) clearInterval(_pingTimer);
    _pingTimer = setInterval(function () { if (getUser()) pingPresence(); }, PING_INTERVAL);
    pingPresence();

    var view = document.getElementById('view');
    if (view) {
      var obs = new MutationObserver(function () {
        var h = location.hash || '';
        if (h.indexOf('#/chat') === 0 && !document.getElementById('social-msgs')) renderChatPage();
        else if (h.indexOf('#/friends') === 0 && !document.getElementById('social-friends-list')) renderFriendsPage();
        else if (h.indexOf('#/user/') === 0 && !document.getElementById('social-user-add') && !document.getElementById('social-user-remove') && !document.querySelector('.ava.xl')) {
          var login = decodeURIComponent(h.slice('#/user/'.length));
          renderUserPage(login);
        }
      });
      obs.observe(view, { childList:true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
