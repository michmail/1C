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
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timeout = controller ? setTimeout(function(){controller.abort();},12000) : null;
    return fetch(url, {
      method: 'POST', signal: controller ? controller.signal : undefined,
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(body)
    }).then(function (r) { if(timeout)clearTimeout(timeout); return r.text(); })
      .then(function (t) { try { var out = JSON.parse(t); if (url === SOCIAL_URL && out && out.error === 'key') return { ok:false, error:'social_endpoint_is_accounts_api' }; return out; } catch (e) { return { ok:false, error:'net' }; } })
      .catch(function () { if(timeout)clearTimeout(timeout); return { ok:false, error:'net' }; });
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

  /* ---------- список диалогов ---------- */
  function renderDialogs() {
    var view=document.getElementById('view'),u=getUser();if(!view)return;
    if(!u){view.innerHTML='<div class="empty-note">Войдите, чтобы открыть чаты.<br><br><a class="btn pri" href="#/auth">Войти</a></div>';return;}
    view.innerHTML='<div class="social-tabs"><a class="social-tab on" href="#/chat">Чаты</a><a class="social-tab" href="#/notifications">Уведомления</a><a class="social-tab" href="#/friends">Друзья</a></div><div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap"><h1 class="h-lg">Чаты</h1><a class="btn pri" href="#/friends" style="text-decoration:none">Найти пользователей</a></div><div class="card" style="margin:12px 0"><a href="#/chat/general" class="btn ghost block" style="text-decoration:none">💬 Общий чат</a></div><div id="dm-dialogs"><div class="empty-note">Загружаем диалоги…</div></div>';
    var box=document.getElementById('dm-dialogs'),seq=0;
    function load(){
      if(!box||!document.getElementById('dm-dialogs')||location.hash!=='#/chat')return;
      var current=++seq;
      callApi(SOCIAL_URL,'dm_conversations',{myLogin:u.login}).then(function(r){
        if(current!==seq||!document.getElementById('dm-dialogs'))return;
        if(!r||!r.ok){box.innerHTML='<div class="empty-note">Не удалось загрузить диалоги: '+escapeHtml((r&&r.error)||'ошибка соединения')+'.</div>';return;}
        var rows=r.conversations||[];
        box.innerHTML=rows.length?rows.map(function(c){
          var peer=String(c.login||'');return '<a href="#/chat/user/'+encodeURIComponent(peer)+'" class="card" style="display:block;margin:8px 0;padding:14px;color:inherit;text-decoration:none"><b>@'+escapeHtml(peer)+'</b><div class="mut sm" style="margin-top:5px">'+escapeHtml(c.lastMessage||'Открыть переписку')+'</div></a>';
        }).join(''):'<div class="empty-note">Личных диалогов пока нет. Найдите пользователя и добавьте его в друзья.</div>';
      }).catch(function(e){if(box)box.innerHTML='<div class="empty-note">Ошибка загрузки диалогов: '+escapeHtml(e.message||'сеть')+'</div>';});
    }
    load();if(_chatTimer)clearInterval(_chatTimer);_chatTimer=setInterval(load,CHAT_REFRESH);
  }

  /* ---------- личная переписка ---------- */
  function renderDirectChat(peer) {
    var view=document.getElementById('view'),u=getUser();if(!view)return;
    peer=String(peer||'').trim().toLowerCase();
    if(!u||!peer){view.innerHTML='<div class="empty-note">Не удалось открыть переписку.</div>';return;}
    var hash='#/chat/user/'+encodeURIComponent(peer);
    view.innerHTML='<a class="back" href="#/chat">← Ко всем чатам</a><h1 class="h-lg">Чат с @'+escapeHtml(peer)+'</h1><div class="card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;height:calc(100vh - 260px);min-height:320px;max-height:640px"><div id="dm-messages" style="flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:var(--card2)"><div class="empty-note">Загружаем сообщения…</div></div><div style="display:flex;border-top:1px solid var(--line);background:var(--card)"><input id="dm-input" type="text" maxlength="2000" placeholder="Написать сообщение…" style="flex:1;border:0;padding:14px;font:inherit;background:transparent;color:var(--ink)"><button id="dm-send" class="btn pri">➤</button></div></div>';
    var box=document.getElementById('dm-messages'),input=document.getElementById('dm-input'),send=document.getElementById('dm-send'),seq=0;
    function load(){
      if(location.hash!==hash||!document.getElementById('dm-messages'))return;
      var current=++seq;
      callApi(SOCIAL_URL,'dm_list',{myLogin:u.login,otherLogin:peer}).then(function(r){
        if(current!==seq||location.hash!==hash||!document.getElementById('dm-messages'))return;
        if(!r||!r.ok){box.innerHTML='<div class="empty-note">Не удалось загрузить сообщения: '+escapeHtml((r&&r.error)||'ошибка сети')+'</div>';return;}
        var rows=r.messages||[];
        box.innerHTML=rows.map(function(m){var own=String(m.fromLogin).toLowerCase()===String(u.login).toLowerCase();return '<div style="align-self:'+(own?'flex-end':'flex-start')+';max-width:85%;padding:10px 13px;border-radius:12px;background:'+(own?'var(--acc)':'var(--card)')+';color:'+(own?'var(--acc-ink)':'var(--ink)')+';border:1px solid var(--line);overflow-wrap:anywhere"><div style="font-size:11px;opacity:.65;margin-bottom:4px">'+(own?'Вы':'@'+escapeHtml(peer))+'</div>'+escapeHtml(m.message||'')+'</div>';}).join('')||'<div class="empty-note">Сообщений пока нет.</div>';
        box.scrollTop=box.scrollHeight;
      }).catch(function(e){if(box)box.innerHTML='<div class="empty-note">Ошибка: '+escapeHtml(e.message||'сеть')+'</div>';});
    }
    function submit(){
      var message=input.value.trim();if(!message)return;
      send.disabled=true;
      callApi(SOCIAL_URL,'dm_send',{fromLogin:u.login,toLogin:peer,message:message}).then(function(r){
        send.disabled=false;
        if(r&&r.ok){input.value='';load();}
        else alert(r&&r.error==='not_friends'?'Личные сообщения доступны только после принятия заявки в друзья.':'Не удалось отправить сообщение: '+((r&&r.error)||'ошибка сети'));
      }).catch(function(){send.disabled=false;alert('Не удалось отправить сообщение. Проверьте соединение.');});
    }
    send.addEventListener('click',submit);input.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();submit();}});
    load();if(_chatTimer)clearInterval(_chatTimer);_chatTimer=setInterval(load,CHAT_REFRESH);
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
      '<div class="chat-wrap social-chat-layout" style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap">' +
        '<aside class="chat-side" style="flex:0 0 200px;display:flex;flex-direction:column;gap:8px">' +
          '<a href="#/friends" class="btn pri block" style="text-decoration:none;text-align:center">👥 Друзья</a>' +
          '<a href="#/me" class="btn ghost block" style="text-decoration:none;text-align:center">👤 Профиль</a>' +
          '<div class="card" style="padding:10px 12px;font-size:12px" class="mut">Чат очищается каждый день в 00:00.</div>' +
          '<div id="social-side-friends" style="margin-top:6px;display:flex;flex-direction:column;gap:6px"></div>' +
        '</aside>' +
        '<div class="chat-main" style="flex:1;min-width:260px">' +
          '<h1 class="h-lg" style="margin:0 0 12px">Чаты</h1><p class="mut sm" style="margin:-6px 0 12px">Общий чат сообщества 1С Квест</p>' +
          '<div class="card social-chat-card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;height:calc(100dvh - 270px);min-height:360px;max-height:680px">' +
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
  var _profileRequest=0;
  function renderUserPage(login) {
    var view=document.getElementById('view'),u=getUser();if(!view)return;
    if(!u){view.innerHTML='<div class="empty-note">Войди в профиль.<br><br><a class="btn pri" href="#/auth">Войти</a></div>';return;}
    login=String(login||'').toLowerCase();var request=++_profileRequest,hash='#/user/'+encodeURIComponent(login);
    view.innerHTML='<div class="empty-note">Загрузка профиля…</div>';
    Promise.all([
      callApi(ACCOUNTS_URL,'users_search',{query:login,requesterRole:u.role}),
      callApi(SOCIAL_URL,'presence_list',{logins:[login]}),
      callApi(SOCIAL_URL,'friends_list',{myLogin:u.login})
    ]).then(function(rs){
      if(request!==_profileRequest||location.hash!==hash)return;
      var sr=rs[0],pr=rs[1],fr=rs[2];
      if(!sr||!sr.ok)throw new Error((sr&&sr.error)||'Не удалось получить данные аккаунта');
      var info=(sr.users||[]).find(function(x){return String(x.login||'').toLowerCase()===login;});
      if(!info){view.innerHTML='<div class="empty-note">Пользователь не найден.<br><br><a class="btn pri" href="#/friends">К друзьям</a></div>';return;}
      info.online=!!(pr&&pr.ok&&(pr.online||[]).some(function(o){return String(o.login||'').toLowerCase()===login;}));
      var isMe=login===String(u.login).toLowerCase(),friends=fr&&fr.friends||[],incoming=fr&&fr.incoming||[],outgoing=fr&&fr.outgoing||[];
      var isFriend=friends.some(function(x){return String(x.login).toLowerCase()===login;});
      var isPendingOut=outgoing.some(function(x){return String(x.to).toLowerCase()===login;});
      var isPendingIn=incoming.some(function(x){return String(x.from).toLowerCase()===login;});
      var action=isMe?'<span class="mut">Это вы</span>':isFriend?'<button class="btn pri" id="social-user-remove">Удалить из друзей</button>':isPendingOut?'<span class="mut">Заявка отправлена</span>':isPendingIn?'<a class="btn pri" href="#/friends">Принять заявку</a>':'<button class="btn pri" id="social-user-add">Добавить в друзья</button>';
      view.innerHTML='<a class="back" href="#/friends">← К друзьям</a><div class="card edge" style="display:flex;gap:16px;align-items:center"><div class="ava xl" style="--av:#FFD800;font-size:48px">'+escapeHtml((info.name||info.login||'?').charAt(0).toUpperCase())+'</div><div style="flex:1;min-width:0"><h1 style="margin:0">'+escapeHtml(info.name||info.login)+'</h1><div class="mut sm">@'+escapeHtml(info.login)+'</div><div class="mut sm">ID: '+escapeHtml(info.id||'не указан')+'</div><div class="mut sm">'+escapeHtml(info.bio||'Пользователь пока ничего не рассказал о себе.')+'</div><div class="mut sm">На сайте с: '+escapeHtml(info.created||'дата не указана')+'</div><div class="mut sm">Опыт: '+escapeHtml(info.xp||0)+' XP · Уроков пройдено: '+escapeHtml(info.lessons||0)+'</div><div class="mut sm" style="color:'+(info.online?'#2e7d32':'#999')+'">'+(info.online?'● онлайн':'○ офлайн')+'</div></div></div><div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">'+action+(isFriend?'<a class="btn pri" href="#/chat/user/'+encodeURIComponent(login)+'" style="text-decoration:none">Написать сообщение</a>':'')+(isMe?'<a class="btn ghost" href="#/notifications/settings">⚙ Настройки уведомлений</a>':'')+'</div>';
      var add=document.getElementById('social-user-add');if(add)add.onclick=function(){add.disabled=true;callApi(SOCIAL_URL,'friends_request',{fromLogin:u.login,toLogin:login}).then(function(r){if(r&&r.ok)renderUserPage(login);else{add.disabled=false;alert('Ошибка: '+((r&&r.error)||'неизвестно'));}});};
      var rem=document.getElementById('social-user-remove');if(rem)rem.onclick=function(){if(confirm('Удалить '+login+' из друзей?'))callApi(SOCIAL_URL,'friends_remove',{fromLogin:u.login,toLogin:login}).then(function(){renderUserPage(login);});};
    }).catch(function(e){if(request!==_profileRequest||location.hash!==hash)return;view.innerHTML='<div class="empty-note">Не удалось загрузить профиль: '+escapeHtml(e.message||'ошибка сети')+'<br><button class="btn ghost" id="profile-retry">Повторить</button></div>';var retry=document.getElementById('profile-retry');if(retry)retry.onclick=function(){renderUserPage(login);};});
  }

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
  var _pollBusy=false;
  function pollNotifications(){
    var u=getUser();if(!u||_pollBusy)return;_pollBusy=true;
    var me=String(u.login||'').toLowerCase();
    Promise.all([
      callApi(SOCIAL_URL,'friends_list',{myLogin:u.login}),
      callApi(SOCIAL_URL,'chat_list',{}),
      callApi(SOCIAL_URL,'dm_conversations',{myLogin:u.login})
    ]).then(function(rs){
      var fr=rs[0],chat=rs[1],dm=rs[2];
      if(fr&&fr.ok)(fr.incoming||[]).forEach(function(x){
        addNotification('friend:'+x.id,'friend','Запрос в друзья','@'+x.from+' хочет добавить вас в друзья.','#/friends');
      });
      if(chat&&chat.ok){
        var rows=chat.messages||[],last=localStorage.getItem('r1c_general_cursor');
        if(last!==null){
          rows.forEach(function(m){var id=String(m.id);if(id!==last&&String(m.login||'').toLowerCase()!==me)addNotification('general:'+id,'general','Новое сообщение в общем чате',(m.name||m.login)+': '+m.message,'#/chat/general');});
        }
        if(rows.length)localStorage.setItem('r1c_general_cursor',String(rows[rows.length-1].id));
      }
      if(dm&&dm.ok){
        var conv=dm.conversations||[];
        conv.forEach(function(c){
          var peer=String(c.login||'').toLowerCase(),stamp=String(c.created||''),key='r1c_dm_cursor:'+peer;
          if(!peer||peer===me)return;
          var prev=localStorage.getItem(key);
          if(prev!==null&&prev!==stamp&&String(c.lastFromLogin||'').toLowerCase()!==me)
            addNotification('dm:'+peer+':'+stamp,'dm','Новое личное сообщение','Новое сообщение от @'+peer,'#/chat/user/'+encodeURIComponent(peer),peer);
          localStorage.setItem(key,stamp);
        });
      }
      var badge=document.querySelector('[data-r="notifications"] .bd');
      if(badge){var unread=readNotifications().filter(function(n){return !n.read;}).length;badge.hidden=!unread;badge.textContent=String(unread);}
    }).catch(function(e){console.warn('Notification polling failed',e);}).then(function(){_pollBusy=false;});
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
    var items=readNotifications();
    view.innerHTML='<div style="display:flex;align-items:center;justify-content:space-between"><div class="social-tabs"><a class="social-tab" href="#/chat">Чаты</a><a class="social-tab on" href="#/notifications">Уведомления</a><a class="social-tab" href="#/friends">Друзья</a></div><h1 class="h-lg">Уведомления</h1><a href="#/notifications/settings" aria-label="Настройки уведомлений" title="Настройки уведомлений" style="font-size:22px;text-decoration:none;padding:8px">⚙</a></div>'+
      '<div id="np-items"></div>';
    var list=document.getElementById('np-items');
    list.innerHTML=items.map(function(n){return '<a href="'+escapeHtml(n.href||'#/chat')+'" data-notice="'+escapeHtml(n.id)+'" style="display:block;padding:12px;margin:8px 0;border:1px solid var(--line);border-radius:12px;color:var(--ink);text-decoration:none;background:var(--card)"><b>'+escapeHtml(n.title)+'</b><div class="mut sm">'+escapeHtml(n.body)+'</div></a>';}).join('')||'<div class="empty-note">Уведомлений пока нет. Новые заявки и сообщения появятся здесь.</div>';
    items.forEach(function(n){n.read=true;});saveNotifications(items);
    var badge=document.querySelector('[data-r="notifications"] .bd');if(badge)badge.hidden=true;
    pollNotifications();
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

  window.R1CSocialRoute = route;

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
    route();
    if (_pingTimer) clearInterval(_pingTimer);
    _pingTimer = setInterval(function () { if (getUser()) pingPresence(); }, PING_INTERVAL);
    pingPresence();pollFriendNotices();pollNotifications();if(_noticeTimer)clearInterval(_noticeTimer);_noticeTimer=setInterval(function(){pollFriendNotices();pollNotifications();},20000);
    document.addEventListener('visibilitychange',function(){if(!document.hidden){pingPresence();pollFriendNotices();}});


  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
