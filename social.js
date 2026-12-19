/* =====================================================
   social.js — Чат + Друзья + Онлайн + Профиль.
   Список всех пользователей + фильтр поиска.
   ===================================================== */
(function () {
  'use strict';

 var ACCOUNTS_API_KEY = 'r1c-d6fe0f4a8086aa91';
  var ACCOUNTS_URL = 'https://script.google.com/macros/s/AKfycbxJ1m-fg7vFRH0Fpy9sYOHfYBtiQnv52OaQi3o5wHocrujcLD4p7ICrfI04AuukM9dW/exec';
  var SOCIAL_URL = 'https://script.google.com/macros/s/AKfycbwgbIc51kU7FtLMj5tjBkipxWXTDXeXqJurk8LAvYynTUSsGBv83jbc3WvhHQzLVu1M9w/exec';
  var PING_INTERVAL = 30000;
  var CHAT_REFRESH = 8000;
  var _pingTimer = null;
  var _chatTimer = null;
  var _friendsCache = null;
  var _noticeTimer = null;
  var _seenRequests = {};
  var NOTIFY_KEY='r1c_notifications_v1', NOTIFY_PREF_KEY='r1c_notification_prefs_v1';
  var _notifySeen={}, _notifyTimer=null;

  function getUser() {
    try {
      var db = JSON.parse(localStorage.getItem('r1c_db') || '{}');
      var session = db.session;
      return (db.users || []).find(function (u) { return u.id === session; }) || null;
    } catch (e) { return null; }
  }

  function callApi(url, action, data) {
    var body = Object.assign({ a: action }, data);
    // Ключ нужен только первой таблице аккаунтов; социальные действия идут во вторую таблицу.
    if (url === ACCOUNTS_URL) body.key = ACCOUNTS_API_KEY;
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.text(); })
      .then(function (t) { try { var out = JSON.parse(t); if (url === SOCIAL_URL && out && out.error === 'key') return { ok:false, error:'social_endpoint_is_accounts_api' }; return out; } catch (e) { return { ok:false, error:'net' }; } })
      .catch(function () { return { ok:false, error:'net' }; });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c];
    });
  }

  var CHAT_ICON = '<path d="M4 5h16v11H8l-4 4z"/>';

  function addChatMenuItem(container, cls) {
    if (!container) return;
    if (!container.querySelector('[data-r="chat"]')) {
      var a = document.createElement('a');
      a.href = '#/chat';
      a.dataset.r = 'chat';
      if (cls) a.className = cls;
      a.innerHTML = '<span class="ti"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + CHAT_ICON + '</svg><b class="bd" hidden></b></span><span class="tl">Чаты</span>';
      container.appendChild(a);
      container.style.setProperty('--n', container.querySelectorAll('a[data-r]').length);
    }
  }

  function addNotificationsMenuItem(container, cls) {
    if(!container || container.querySelector('[data-r="notifications"]'))return;
    var a=document.createElement('a');a.href='#/notifications';a.dataset.r='notifications';if(cls)a.className=cls;
    a.innerHTML='<span class="ti"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><b class="bd" hidden></b></span><span class="tl">Уведомления</span>';
    container.appendChild(a);container.style.setProperty('--n',container.querySelectorAll('a[data-r]').length);
  }
  function injectMenu() {
    addChatMenuItem(document.getElementById('tabbar'), '');
    addChatMenuItem(document.getElementById('navlist'), 'nav-i');
    addNotificationsMenuItem(document.getElementById('tabbar'), '');
    addNotificationsMenuItem(document.getElementById('navlist'), 'nav-i');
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

  /* ---------- страница чата ---------- */
  function renderChatPage() {
    var view = document.getElementById('view');
    if (!view) return;
    var u = getUser();
    if (!u) {
      view.innerHTML = '<div class="empty-note">Войди в профиль, чтобы открыть общий чат.<br><br><a class="btn pri" href="#/auth">Войти</a></div>';
      return;
    }

    view.innerHTML =
      '<div class="chat-wrap" style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap">' +
        '<aside class="chat-side" style="flex:0 0 200px;display:flex;flex-direction:column;gap:8px">' +
          '<a href="#/friends" class="btn pri block" style="text-decoration:none;text-align:center">👥 Друзья</a>' +
          '<a href="#/me" class="btn ghost block" style="text-decoration:none;text-align:center">👤 Профиль</a>' +
          '<div class="card" style="padding:10px 12px;font-size:12px" class="mut">Чат очищается каждый день в 00:00.</div>' +
          '<div id="social-side-friends" style="margin-top:6px;display:flex;flex-direction:column;gap:6px"></div>' +
        '</aside>' +
        '<div class="chat-main" style="flex:1;min-width:260px">' +
          '<h1 class="h-lg" style="margin:0 0 12px">Чаты</h1><p class="mut sm" style="margin:-6px 0 12px">Общий чат сообщества 1С Квест</p>' +
          '<div class="card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;height:calc(100vh - 260px);min-height:360px;max-height:640px">' +
            '<div id="social-msgs" style="flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:var(--card2)"></div>' +
            '<div style="display:flex;border-top:1px solid var(--line);background:var(--card)">' +
              '<input id="social-input" type="text" placeholder="Написать сообщение..." style="flex:1;border:none;padding:14px;font-size:14px;outline:none;font-family:inherit;background:transparent;color:var(--ink)" />' +
              '<button id="social-send" style="border:none;background:var(--acc);color:var(--acc-ink);font-size:18px;padding:0 20px;cursor:pointer">➤</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    var msgsEl = document.getElementById('social-msgs');
    var input = document.getElementById('social-input');
    var sendBtn = document.getElementById('social-send');

    sendBtn.addEventListener('click', function () {
      var text = input.value.trim();
      if (!text) return;
      input.value = '';
      callApi(SOCIAL_URL, 'chat_post', { login:u.login, name:u.name, role:u.role, message:text }).then(function (r) {
        if (r.ok) loadChat(msgsEl);
      });
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sendBtn.click(); }
    });
    msgsEl.addEventListener('click', function (e) {
      var del = e.target.closest('[data-del]');
      if (!del) return;
      callApi(SOCIAL_URL, 'chat_delete', { id:del.dataset.del, role:u.role }).then(function (r) {
        if (r.ok) loadChat(msgsEl);
      });
    });

    loadChat(msgsEl);
    loadSideFriends(u);

    if (_chatTimer) clearInterval(_chatTimer);
    _chatTimer = setInterval(function () {
      if ((location.hash || '').indexOf('#/chat') === 0 && document.getElementById('social-msgs')) {
        loadChat(msgsEl);
        loadSideFriends(u);
      } else { clearInterval(_chatTimer); _chatTimer = null; }
    }, CHAT_REFRESH);
  }

  function loadChat(container) {
    callApi(SOCIAL_URL, 'chat_list', {}).then(function (r) {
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

  function loadSideFriends(u) {
    var box = document.getElementById('social-side-friends');
    if (!box) return;
    callApi(SOCIAL_URL, 'friends_list', { myLogin:u.login }).then(function (fr) {
      if (!fr.ok || !fr.friends || !fr.friends.length) { box.innerHTML = ''; return; }
      var logins = fr.friends.map(function (f) { return f.login.toLowerCase(); });
      callApi(SOCIAL_URL, 'presence_list', { logins:logins }).then(function (pr) {
        var onlineSet = {};
        (pr.ok ? pr.online : []).forEach(function (o) { onlineSet[o.login.toLowerCase()] = true; });
        box.innerHTML = fr.friends.map(function (f) {
          var isOn = onlineSet[f.login.toLowerCase()];
          return '<div style="opacity:.65;padding:6px 10px;border-radius:8px;background:var(--card2);font-size:13px;display:flex;justify-content:space-between;align-items:center">' +
            '<span>' + escapeHtml(f.login) + '</span>' +
            '<span style="font-size:11px;color:' + (isOn ? '#2e7d32' : '#999') + '">' + (isOn ? '● онлайн' : '○ офлайн') + '</span>' +
          '</div>';
        }).join('');
      });
    });
  }

  /* ---------- страница друзей ---------- */
  function renderFriendsPage() {
    var view = document.getElementById('view');
    if (!view) return;
    var u = getUser();
    if (!u) {
      view.innerHTML = '<div class="empty-note">Войди в профиль, чтобы открыть друзей.<br><br><a class="btn pri" href="#/auth">Войти</a></div>';
      return;
    }

    view.innerHTML =
      '<a class="back" href="#/chat">← К чату</a>' +
      '<h1 class="h-lg">Чаты · Пользователи</h1>' +
      '<p class="mut" style="margin:8px 0 18px">Все участники сайта в одном списке. Ищи по имени, нику, логину или ID. Зелёная точка — онлайн, красная — офлайн.</p>' +
      '<div class="card" style="margin-bottom:14px">' +
        '<input id="social-search" class="inp" placeholder="Поиск: имя, ник, логин или ID пользователя" />' +
      '</div>' +
      '<div id="social-friends-list"></div>';

    var searchInput = document.getElementById('social-search');
    searchInput.addEventListener('input', function () { if (_friendsCache && _friendsCache.login === String(u.login).toLowerCase()) renderFriends(u, _friendsCache.data, _friendsCache.users, searchInput.value.trim(), _friendsCache.online); else loadFriends(u, searchInput.value.trim()); });

    loadFriends(u, '');
  }

  function loadFriends(u, query) {
    callApi(SOCIAL_URL, 'friends_list', { myLogin:u.login }).then(function (fr) {
      if (!fr.ok) fr = { friends:[], incoming:[], outgoing:[] };
      var listBox = document.getElementById('social-friends-list');
      if (listBox) listBox.innerHTML = '<div class="empty-note">Загружаем зарегистрированные аккаунты…</div>';
      callApi(ACCOUNTS_URL, 'users_all', { requesterRole:u.role }).then(function (ur) {
        if (!ur || !ur.ok || !Array.isArray(ur.users)) {
          if (listBox) listBox.innerHTML = '<div class="empty-note">Не удалось загрузить список аккаунтов из первой Google-таблицы. Ответ сервера: ' + escapeHtml((ur && ur.error) || 'неизвестная ошибка') + '. Проверь публикацию первой Apps Script.</div>';
          return;
        }
        var allUsers = ur.users.filter(function (x) {
          return x && x.login;
        });
        // Не подменяем ошибку API одним локальным аккаунтом: показываем именно каталог из таблицы.
        var logins = allUsers.map(function (x) { return x.login; });
        if (!logins.length) {
          _friendsCache = { login:String(u.login).toLowerCase(), data:fr, users:allUsers, online:{} };
          renderFriends(u, fr, allUsers, query, {});
          return;
        }
        callApi(SOCIAL_URL, 'presence_list', { logins:logins }).then(function (pr) {
          var onlineSet = {};
          (pr.ok ? (pr.online || []) : []).forEach(function (o) {
            if (o && o.login) onlineSet[String(o.login).toLowerCase()] = true;
          });
          _friendsCache = { login:String(u.login).toLowerCase(), data:fr, users:allUsers, online:onlineSet };
          renderFriends(u, fr, allUsers, query, onlineSet);
        });
      });
    });
  }

  function renderFriends(u, data, allUsers, query, onlineSet) {
    var container = document.getElementById('social-friends-list');
    if (!container) return;
    var myLogin = String(u.login || '').toLowerCase();
    var q = String(query || '').trim().toLowerCase();

    var friendSet = {}, pendingOutSet = {}, pendingInSet = {};
    (data.friends || []).forEach(function (f) { if (f && f.login) friendSet[String(f.login).toLowerCase()] = true; });
    (data.outgoing || []).forEach(function (f) { if (f && f.to) pendingOutSet[String(f.to).toLowerCase()] = true; });
    (data.incoming || []).forEach(function (f) { if (f && f.from) pendingInSet[String(f.from).toLowerCase()] = true; });

    var html = '';
    if (data.incoming && data.incoming.length) {
      html += '<h2 class="sec-t">Входящие заявки (' + data.incoming.length + ')</h2>';
      data.incoming.forEach(function (r) {
        html += '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">' +
          '<a href="#/user/' + encodeURIComponent(r.from) + '" style="color:inherit;text-decoration:none"><b>' + escapeHtml(r.from) + '</b></a>' +
          '<div style="display:flex;gap:6px"><button class="btn sm pri" data-accept="' + escapeHtml(r.id) + '">Принять</button><button class="btn sm ghost" data-reject="' + escapeHtml(r.id) + '">Отклонить</button></div>' +
        '</div>';
      });
    }

    var users = (allUsers || []).filter(function (x) { return x && x.login; });
    users.sort(function (a, b) {
      var aOn = !!onlineSet[String(a.login).toLowerCase()];
      var bOn = !!onlineSet[String(b.login).toLowerCase()];
      if (aOn !== bOn) return aOn ? -1 : 1;
      return String(a.name || a.login).localeCompare(String(b.name || b.login), 'ru');
    });
    var filtered = users.filter(function (x) {
      var login = String(x.login || '');
      var name = String(x.name || '');
      var id = String(x.id || x.userId || x.uid || '');
      return !q || [name, login, id].some(function (v) { return v.toLowerCase().indexOf(q) !== -1; });
    });

    html += '<h2 class="sec-t">Все пользователи (' + filtered.length + ')</h2>';
    if (filtered.length) {
      filtered.forEach(function (x) {
        var login = String(x.login);
        var key = login.toLowerCase();
        var isMe = key === myLogin;
        var isOn = !!onlineSet[key];
        var id = x.id || x.userId || x.uid || '';
        var action = '';
        if (isMe) action = '<span class="mut sm">Это вы</span>';
        else if (friendSet[key]) action = '<span class="mut sm">В друзьях</span><button class="btn sm ghost" data-remove="' + escapeHtml(login) + '">Удалить</button>';
        else if (pendingOutSet[key]) action = '<span class="mut sm">Заявка отправлена</span>';
        else if (pendingInSet[key]) action = '<span class="mut sm">Есть заявка</span>';
        else action = '<button class="btn sm pri" data-add="' + escapeHtml(login) + '">В друзья</button>';

        html += '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:8px">' +
          '<div style="display:flex;align-items:center;gap:10px;min-width:0">' +
            '<span aria-label="' + (isOn ? 'В сети' : 'Не в сети') + '" title="' + (isOn ? 'Онлайн' : 'Офлайн') + '" style="display:inline-block;flex:0 0 10px;width:10px;height:10px;border-radius:50%;background:' + (isOn ? '#16a34a' : '#dc2626') + '"></span>' +
            '<div style="min-width:0"><a href="#/user/' + encodeURIComponent(login) + '" style="color:inherit;text-decoration:none"><b>' + escapeHtml(x.name || login) + '</b></a>' +
            '<div class="mut sm">@' + escapeHtml(login) + (id ? ' · ID: ' + escapeHtml(id) : '') + '</div>' +
            '<div class="mut sm" style="color:' + (isOn ? '#16a34a' : '#dc2626') + '">' + (isOn ? 'Онлайн' : 'Офлайн') + '</div></div>' +
          '</div><div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">' +
            '<a class="btn sm ghost" href="#/user/' + encodeURIComponent(login) + '" style="text-decoration:none">Профиль</a>' + (friendSet[key] ? '<a class="btn sm pri" href="#/chat/user/' + encodeURIComponent(login) + '" style="text-decoration:none">Написать</a>' : '') + action +
          '</div></div>';
      });
    } else {
      html += '<div class="empty-note">' + (q ? 'По запросу «' + escapeHtml(query) + '» пользователей не найдено.' : 'Пользователей пока нет.') + '</div>';
    }

    container.innerHTML = html;
    container.querySelectorAll('[data-accept]').forEach(function (b) {
      b.addEventListener('click', function () {
        callApi(SOCIAL_URL, 'friends_respond', { id:b.dataset.accept, action:'accept', myLogin:u.login }).then(function () { loadFriends(u, query); });
      });
    });
    container.querySelectorAll('[data-reject]').forEach(function (b) {
      b.addEventListener('click', function () {
        callApi(SOCIAL_URL, 'friends_respond', { id:b.dataset.reject, action:'reject', myLogin:u.login }).then(function () { loadFriends(u, query); });
      });
    });
    container.querySelectorAll('[data-remove]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('Удалить ' + b.dataset.remove + ' из друзей?')) return;
        callApi(SOCIAL_URL, 'friends_remove', { fromLogin:u.login, toLogin:b.dataset.remove }).then(function () { loadFriends(u, query); });
      });
    });
    container.querySelectorAll('[data-add]').forEach(function (b) {
      b.addEventListener('click', function () {
        callApi(SOCIAL_URL, 'friends_request', { fromLogin:u.login, toLogin:b.dataset.add }).then(function (r) {
          if (r.ok) loadFriends(u, query);
          else alert('Не удалось отправить заявку: ' + (r.error==='social_endpoint_is_accounts_api'?'адрес второй Google Apps Script указывает на таблицу аккаунтов. Проверь SOCIAL_URL и публикацию второй Apps Script.':(r.error || 'ошибка')));
        });
      });
    });
  }

  /* ---------- профиль пользователя ---------- */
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

    callApi(ACCOUNTS_URL, 'users_search', { query:login, requesterRole:u.role }).then(function (sr) {
      var found = sr.ok ? (sr.users || []) : [];
      var info = found.find(function (x) { return x.login.toLowerCase() === login; });
      if (!info) {
        view.innerHTML = '<div class="empty-note">Пользователь не найден.<br><br><a class="btn pri" href="#/friends">К друзьям</a></div>';
        return;
      }
      callApi(SOCIAL_URL, 'presence_list', { logins:[login] }).then(function (pr) {
        var isOn = pr.ok && (pr.online || []).some(function (o) { return o.login.toLowerCase() === login; });
        info.online = isOn;
        var isMe = login === u.login.toLowerCase();

        callApi(SOCIAL_URL, 'friends_list', { myLogin:u.login }).then(function (fr) {
          var isFriend = (fr.friends || []).some(function (f) { return f.login === login; });
          var isPendingOut = (fr.outgoing || []).some(function (f) { return f.to === login; });
          var isPendingIn = (fr.incoming || []).some(function (f) { return f.from === login; });

          var actionBtn = '';
          if (isMe) actionBtn = '<span class="mut">Это вы</span>';
          else if (isFriend) actionBtn = '<button class="btn pri" id="social-user-remove">Удалить из друзей</button>';
          else if (isPendingOut) actionBtn = '<span class="mut">Заявка отправлена</span>';
          else if (isPendingIn) actionBtn = '<span class="mut">Входящая заявка — открой раздел друзей, чтобы принять</span>';
          else actionBtn = '<button class="btn pri" id="social-user-add">Добавить в друзья</button>';

          view.innerHTML =
            '<a class="back" href="#/friends">← К друзьям</a>' +
            '<div class="card edge" style="display:flex;gap:16px;align-items:center">' +
              '<div class="ava xl" style="--av:#FFD800;font-size:48px">' + escapeHtml((info.name || info.login).charAt(0).toUpperCase()) + '</div>' +
              '<div style="flex:1">' +
                '<h1 style="margin:0">' + escapeHtml(info.name || info.login) + '</h1>' +
                '<div class="mut sm" style="margin-top:4px">@' + escapeHtml(info.login) + '</div>' +
                '<div class="mut sm" style="margin-top:4px">ID: ' + escapeHtml(info.id || 'не указан') + '</div>' +
                '<div class="mut sm" style="margin-top:4px">' + escapeHtml(info.bio || 'Пользователь пока ничего не рассказал о себе.') + '</div>' +
                '<div class="mut sm" style="margin-top:4px">На сайте с: ' + escapeHtml(info.created || 'дата не указана') + '</div>' +
                '<div class="mut sm" style="margin-top:4px">Опыт: ' + escapeHtml(info.xp || 0) + ' XP · Уроков пройдено: ' + escapeHtml(info.lessons || 0) + '</div>' +
                '<div class="mut sm" style="margin-top:6px;color:' + (info.online ? '#2e7d32' : '#999') + '">' + (info.online ? '● онлайн' : '○ офлайн') + '</div>' +
              '</div>' +
            '</div>' +
            '<div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">' + actionBtn + (isFriend ? '<a class="btn pri" href="#/chat/user/' + encodeURIComponent(login) + '" style="text-decoration:none">Написать сообщение</a>' : '') + (isMe ? '<a class="btn ghost" href="#/notifications/settings" style="text-decoration:none">⚙ Настройки уведомлений</a>' : '') + '</div>';

          var addBtn = document.getElementById('social-user-add');
          if (addBtn) addBtn.addEventListener('click', function () {
            callApi(SOCIAL_URL, 'friends_request', { fromLogin:u.login, toLogin:login }).then(function (r) {
              if (r.ok) renderUserPage(login);
              else alert('Ошибка: ' + (r.error || 'неизвестно'));
            });
          });
          var remBtn = document.getElementById('social-user-remove');
          if (remBtn) remBtn.addEventListener('click', function () {
            if (!confirm('Удалить ' + login + ' из друзей?')) return;
            callApi(SOCIAL_URL, 'friends_remove', { fromLogin:u.login, toLogin:login }).then(function () { renderUserPage(login); });
          });
        });
      });
    });
  }

function renderDirectChat(login){
  var view=document.getElementById('view'),u=getUser();if(!view)return;
  if(!u){view.innerHTML='<div class="empty-note">Войди в профиль, чтобы открыть переписку.</div>';return;}
  login=String(login||'').toLowerCase();
  if(!login||login===String(u.login).toLowerCase()){view.innerHTML='<div class="empty-note">Неверный адрес переписки.</div>';return;}
  if(_chatTimer){clearInterval(_chatTimer);_chatTimer=null;}
  // Place a stable marker immediately: MutationObserver must not launch duplicate requests while GAS responds.
  view.innerHTML='<div id="dm-loading" class="card" style="padding:18px"><a class="back" href="#/chat">← К чатам</a><h1 class="h-lg">Чат с @'+escapeHtml(login)+'</h1><p class="mut">Подключаем переписку…</p><div id="dm-load-status" class="mut">Проверяем дружбу и загружаем сообщения.</div></div>';
  var generation=Date.now(),finished=false;
  Promise.all([
    callApi(SOCIAL_URL,'friends_list',{myLogin:u.login}),
    callApi(SOCIAL_URL,'dm_list',{myLogin:u.login,otherLogin:login})
  ]).then(function(results){
    if(finished||location.hash!=='#/chat/user/'+encodeURIComponent(login))return;
    var fr=results[0],messages=results[1];
    var ok=fr&&fr.ok&&(fr.friends||[]).some(function(f){return String(f.login).toLowerCase()===login;});
    if(!ok){view.innerHTML='<div class="empty-note">Личные сообщения доступны только после принятия заявки в друзья.</div><a class="btn ghost" href="#/user/'+encodeURIComponent(login)+'">Открыть профиль</a>';return;}
    view.innerHTML='<a class="back" href="#/chat">← К чатам</a><h1 class="h-lg">Чат с @'+escapeHtml(login)+'</h1><div id="dm-messages" class="card" style="height:55vh;min-height:300px;overflow:auto;display:flex;flex-direction:column;gap:9px;padding:14px"></div><div class="card" style="display:flex;gap:8px;margin-top:10px"><input id="dm-input" class="inp" style="flex:1" placeholder="Написать сообщение..."><button id="dm-send" class="btn pri">Отправить</button></div>';
    var box=document.getElementById('dm-messages'),input=document.getElementById('dm-input'),send=document.getElementById('dm-send');
    function paint(r){if(!box||!r)return;if(!r.ok){box.innerHTML='<div class="mut">Не удалось загрузить сообщения. <button id="dm-retry" class="btn ghost">Повторить</button></div>';var retry=document.getElementById('dm-retry');if(retry)retry.onclick=refresh;return;}box.innerHTML=(r.messages||[]).map(function(m){var own=String(m.fromLogin).toLowerCase()===String(u.login).toLowerCase();return '<div style="align-self:'+(own?'flex-end':'flex-start')+';max-width:85%;padding:9px 12px;border-radius:12px;background:'+(own?'var(--acc)':'var(--card2)')+';color:'+(own?'var(--acc-ink)':'var(--ink)')+'"><div style="font-size:11px;opacity:.65">'+(own?'Вы':escapeHtml(login))+'</div>'+escapeHtml(m.message)+'</div>';}).join('')||'<div class="mut sm" style="text-align:center">Сообщений пока нет.</div>';box.scrollTop=box.scrollHeight;}
    function refresh(){callApi(SOCIAL_URL,'dm_list',{myLogin:u.login,otherLogin:login}).then(paint);}
    paint(messages);
    function submit(){var message=input.value.trim();if(!message)return;send.disabled=true;callApi(SOCIAL_URL,'dm_send',{fromLogin:u.login,toLogin:login,message:message}).then(function(r){send.disabled=false;if(r&&r.ok){input.value='';refresh();}else alert('Сообщение не отправлено: '+((r&&r.error)||'ошибка'));});}
    send.addEventListener('click',submit);input.addEventListener('keydown',function(e){if(e.key==='Enter')submit();});
    _chatTimer=setInterval(function(){if(location.hash==='#/chat/user/'+encodeURIComponent(login)&&document.getElementById('dm-messages'))refresh();else{clearInterval(_chatTimer);_chatTimer=null;}},CHAT_REFRESH);
  }).catch(function(){var st=document.getElementById('dm-load-status');if(st)st.textContent='Не удалось подключиться. Обновите страницу или попробуйте ещё раз.';});
}

function renderDialogs(){var u=getUser(),view=document.getElementById('view');if(!view)return;if(!u){view.innerHTML='<div class="empty-note">Войди в профиль, чтобы открыть чаты.</div>';return;}view.innerHTML='<h1 class="h-lg">Чаты</h1><p class="mut">Личные переписки</p><div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><a class="btn pri" href="#/friends">Найти пользователей</a><a class="btn ghost" href="#/chat/general">Общий чат</a></div><div id="dm-dialogs" class="card">Загрузка...</div>';callApi(SOCIAL_URL,'dm_conversations',{myLogin:u.login}).then(function(r){var el=document.getElementById('dm-dialogs');if(!el)return;var items=r.ok?(r.conversations||[]):[];el.innerHTML=items.map(function(c){return '<a href="#/chat/user/'+encodeURIComponent(c.login)+'" style="display:block;padding:12px;border-bottom:1px solid var(--line);color:inherit;text-decoration:none"><b>@'+escapeHtml(c.login)+'</b><div class="mut sm">'+escapeHtml(c.lastMessage||'')+'</div></a>';}).join('')||'<div class="mut" style="padding:14px">Пока нет личных переписок. Найди пользователя и нажми «Написать».</div>';});}

  function readNotifyPrefs(){try{return JSON.parse(localStorage.getItem(NOTIFY_PREF_KEY)||'{}')}catch(e){return {};}}
  function saveNotifyPrefs(p){localStorage.setItem(NOTIFY_PREF_KEY,JSON.stringify(p));}
  function readNotifications(){try{return JSON.parse(localStorage.getItem(NOTIFY_KEY)||'[]')}catch(e){return [];}}
  function saveNotifications(items){localStorage.setItem(NOTIFY_KEY,JSON.stringify(items.slice(0,100)));}
  function addNotification(id,type,title,body,href,peer){
    var prefs=readNotifyPrefs();if(prefs.enabled===false)return;
    if(type==='friend'&&prefs.friends===false)return;
    if(type==='general'&&prefs.general===false)return;
    if(type==='dm'&&(prefs.dm===false||(prefs.mutedChats||{})[String(peer||'').toLowerCase()]))return;
    var items=readNotifications();if(items.some(function(n){return n.id===id;}))return;
    items.unshift({id:id,type:type,title:title,body:body,href:href,created:Date.now(),read:false});saveNotifications(items);
    var badge=document.querySelector('[data-r="notifications"] .bd');if(badge){badge.hidden=false;badge.textContent=String(items.filter(function(n){return !n.read;}).length);}
  }
  function pollNotifications(){
    var u=getUser();if(!u)return;
    callApi(SOCIAL_URL,'friends_list',{myLogin:u.login}).then(function(r){if(r&&r.ok)(r.incoming||[]).forEach(function(x){addNotification('friend:'+x.id,'friend','Запрос в друзья','@'+x.from+' хочет добавить вас в друзья.','#/friends');});});
    callApi(SOCIAL_URL,'chat_list',{}).then(function(r){
      if(!r||!r.ok)return;var items=r.messages||[];
      if(!_notifySeen.generalReady){_notifySeen.generalReady=true;_notifySeen.general=items.length?String(items[items.length-1].id):'';return;}
      items.forEach(function(m){if(String(m.login).toLowerCase()!==String(u.login).toLowerCase()&&String(m.id)!==_notifySeen.general)addNotification('general:'+m.id,'general','Новое сообщение в общем чате',(m.name||m.login)+': '+m.message,'#/chat/general');});
      if(items.length)_notifySeen.general=String(items[items.length-1].id);
    });
    callApi(SOCIAL_URL,'dm_conversations',{myLogin:u.login}).then(function(r){if(!r||!r.ok)return;(r.conversations||[]).forEach(function(c){
      var peer=String(c.login||'').toLowerCase(),stamp=String(c.created||''),key='dm:'+peer;if(!peer||peer===String(u.login).toLowerCase())return;
      if(!_notifySeen[key]){_notifySeen[key]=stamp;return;}
      if(_notifySeen[key]!==stamp){_notifySeen[key]=stamp;if(String(c.lastFromLogin||'').toLowerCase()!==String(u.login).toLowerCase())addNotification('dm:'+peer+':'+stamp,'dm','Новое личное сообщение','Новое сообщение от @'+peer,'#/chat/user/'+encodeURIComponent(peer),peer);}
    });});
  }
  function renderNotificationSettingsPage(){
    var view=document.getElementById('view');if(!view)return;var p=readNotifyPrefs();
    view.innerHTML='<a class="back" href="#/notifications">← К уведомлениям</a><h1 class="h-lg">Настройки уведомлений</h1><section id="np-settings" class="card" style="padding:16px">'+
    '<label style="display:flex;justify-content:space-between;padding:10px 0">Все уведомления <input type="checkbox" id="np-enabled" '+(p.enabled===false?'':'checked')+'></label>'+
    '<label style="display:flex;justify-content:space-between;padding:10px 0">Заявки в друзья <input type="checkbox" id="np-friends" '+(p.friends===false?'':'checked')+'></label>'+
    '<label style="display:flex;justify-content:space-between;padding:10px 0">Общий чат <input type="checkbox" id="np-general" '+(p.general===false?'':'checked')+'></label>'+
    '<label style="display:flex;justify-content:space-between;padding:10px 0">Личные сообщения <input type="checkbox" id="np-dm" '+(p.dm===false?'':'checked')+'></label><div class="mut sm">Настройки сохраняются отдельно на этом устройстве.</div></section>';
  }

  function renderNotificationsPage(){
    var view=document.getElementById('view'),u=getUser();if(!view)return;
    if(!u){view.innerHTML='<div class="empty-note">Войдите, чтобы просматривать уведомления.</div>';return;}
    var p=readNotifyPrefs(),items=readNotifications();
    view.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between"><h1 class="h-lg">Уведомления</h1><a href="#/notifications/settings" aria-label="Настройки уведомлений" title="Настройки уведомлений" style="font-size:22px;text-decoration:none;padding:8px">⚙</a></div>'+
      '<section class="card" style="margin:14px 0;padding:16px"><a href="#/notifications/settings">⚙ Настройки уведомлений</a></section>' +
      '<label style="display:flex;justify-content:space-between;padding:8px 0">Все уведомления <input type="checkbox" id="np-enabled" '+(p.enabled===false?'':'checked')+'></label>'+
      '<label style="display:flex;justify-content:space-between;padding:8px 0">Заявки в друзья <input type="checkbox" id="np-friends" '+(p.friends===false?'':'checked')+'></label>'+
      '<label style="display:flex;justify-content:space-between;padding:8px 0">Общий чат <input type="checkbox" id="np-general" '+(p.general===false?'':'checked')+'></label>'+
      '<label style="display:flex;justify-content:space-between;padding:8px 0">Личные сообщения <input type="checkbox" id="np-dm" '+(p.dm===false?'':'checked')+'></label></section>'+
      '<section class="card" style="padding:16px"><h3 style="margin:0 0 10px">Отключить уведомления отдельного чата</h3><div id="np-chat-list" class="mut">Загрузка списка переписок…</div></section>'+
      '<h2 style="margin:20px 0 10px">Последние уведомления</h2><div id="np-items"></div>';
    ['enabled','friends','general','dm'].forEach(function(k){var el=document.getElementById('np-'+k);if(el)el.addEventListener('change',function(){var x=readNotifyPrefs();x[k]=el.checked;saveNotifyPrefs(x);});});
    callApi(SOCIAL_URL,'dm_conversations',{myLogin:u.login}).then(function(r){var box=document.getElementById('np-chat-list');if(!box)return;var cs=r&&r.conversations||[];box.innerHTML=cs.map(function(c){var peer=String(c.login||'').toLowerCase(),muted=(p.mutedChats||{})[peer];return '<label style="display:flex;justify-content:space-between;padding:8px 0;border-top:1px solid var(--line)">@'+escapeHtml(peer)+' <input type="checkbox" data-mute-chat="'+escapeHtml(peer)+'" '+(muted?'':'checked')+'></label>';}).join('')||'Пока нет личных переписок.';box.querySelectorAll('[data-mute-chat]').forEach(function(el){el.addEventListener('change',function(){var x=readNotifyPrefs();x.mutedChats=x.mutedChats||{};if(el.checked)delete x.mutedChats[el.dataset.muteChat];else x.mutedChats[el.dataset.muteChat]=true;saveNotifyPrefs(x);});});});
    var list=document.getElementById('np-items');list.innerHTML=items.map(function(n){return '<a href="'+escapeHtml(n.href||'#/chat')+'" data-notice="'+escapeHtml(n.id)+'" style="display:block;padding:12px;margin:8px 0;border:1px solid var(--line);border-radius:12px;color:var(--ink);text-decoration:none;background:var(--card)"><b>'+escapeHtml(n.title)+'</b><div class="mut sm">'+escapeHtml(n.body)+'</div></a>';}).join('')||'<div class="empty-note">Уведомлений пока нет.</div>';
    items.forEach(function(n){n.read=true;});saveNotifications(items);
    var badge=document.querySelector('[data-r="notifications"] .bd');if(badge)badge.hidden=true;
  }

  function route() {
    var h = location.hash || '';
    if (h.indexOf('#/chat/user/') === 0) { var peer=decodeURIComponent(h.slice('#/chat/user/'.length)); setTimeout(function(){renderDirectChat(peer);},50); } else if (h === '#/chat/general') setTimeout(renderChatPage,50); else if (h === '#/chat' || h === '#/chat/') setTimeout(renderDialogs,50);
    else if (h.indexOf('#/friends') === 0) setTimeout(renderFriendsPage, 50);
    else if (h === '#/notifications/settings') setTimeout(renderNotificationSettingsPage,50);
    else if (h.indexOf('#/notifications') === 0) setTimeout(renderNotificationsPage,50);
    else if (h.indexOf('#/user/') === 0) {
      var login = decodeURIComponent(h.slice('#/user/'.length));
      setTimeout(function () { renderUserPage(login); }, 50);
    }
  }

  function pingPresence() {
    var u = getUser();
    if (!u || document.hidden) return;
    callApi(SOCIAL_URL, 'presence_ping', { login:u.login, name:u.name });
  }

  function pollFriendNotices() {
    var u=getUser();if(!u)return;
    callApi(SOCIAL_URL,'friends_list',{myLogin:u.login}).then(function(r){if(!r||!r.ok)return;var current={};
      (r.incoming||[]).forEach(function(req){var id=String(req.id);current[id]=true;if(!_seenRequests[id]){_seenRequests[id]=true;var note=document.createElement('button');note.type='button';note.textContent='Новая заявка в друзья от @'+req.from+' — открыть';note.style.cssText='position:fixed;z-index:99999;left:12px;right:12px;bottom:84px;padding:14px;border:0;border-radius:12px;background:#1f2937;color:white';note.onclick=function(){location.hash='#/friends';note.remove();};document.body.appendChild(note);setTimeout(function(){if(note.parentNode)note.remove();},10000);}});
      Object.keys(_seenRequests).forEach(function(id){if(!current[id])delete _seenRequests[id];});
    });
  }

  function init() {
    watchMenu();
    window.addEventListener('hashchange', route);
    route();
    if (_pingTimer) clearInterval(_pingTimer);
    _pingTimer = setInterval(function () { if (getUser()) pingPresence(); }, PING_INTERVAL);
    pingPresence();pollFriendNotices();pollNotifications();if(_noticeTimer)clearInterval(_noticeTimer);_noticeTimer=setInterval(function(){pollFriendNotices();pollNotifications();},20000);
    document.addEventListener('visibilitychange',function(){if(!document.hidden){pingPresence();pollFriendNotices();}});

    var view = document.getElementById('view');
    if (view) {
      var obs = new MutationObserver(function () {
        var h = location.hash || '';
        if (h.indexOf('#/chat/user/') === 0 && !document.getElementById('dm-messages') && !document.getElementById('dm-loading')) { var peer=decodeURIComponent(h.slice('#/chat/user/'.length)); renderDirectChat(peer); } else if (h === '#/chat/general' && !document.getElementById('social-msgs')) renderChatPage(); else if ((h === '#/chat' || h === '#/chat/') && !document.getElementById('dm-dialogs')) renderDialogs();
        else if (h.indexOf('#/friends') === 0 && !document.getElementById('social-friends-list')) renderFriendsPage();
        else if (h === '#/notifications/settings' && !document.getElementById('np-settings')) renderNotificationSettingsPage();
        else if (h.indexOf('#/notifications') === 0 && !document.getElementById('np-items')) renderNotificationsPage();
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
