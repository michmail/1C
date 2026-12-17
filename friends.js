/* =====================================================
   friends.js — Друзья и онлайн-статус для сайта «1С Квест».
   Пункт в нижней панели + страница #/friends.
   ===================================================== */
(function () {
  'use strict';

  var CHAT_URL = 'https://script.google.com/macros/s/AKfycbw7I3uei6tMQTtayZeOGGxoTb4xXdkrFgqlNX67v0siBS2ke1rFcjszk7gnx5mjbZ8rLQ/exec';
  var PING_INTERVAL = 30000;
  var _pingTimer = null;

  function getUser() {
    try {
      var db = JSON.parse(localStorage.getItem('r1c_db') || '{}');
      var session = db.session;
      return (db.users || []).find(function (u) { return u.id === session; }) || null;
    } catch (e) { return null; }
  }

  function callApi(action, data) {
    var body = Object.assign({ a: action }, data);
    return fetch(CHAT_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { return { ok: false, error: 'net' }; } })
      .catch(function () { return { ok: false, error: 'net' }; });
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  /* ---------- пункт «Друзья» в меню ---------- */
  function injectMenu() {
    var tabbar = document.getElementById('tabbar');
    if (tabbar && !tabbar.querySelector('[data-r="friends"]')) {
      var a = document.createElement('a');
      a.href = '#/friends';
      a.dataset.r = 'friends';
      a.innerHTML = '<span class="ti"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M14 20c0-2.8 2-4.5 4.5-4.5 1 0 1.8.1 2.5.4"/></svg><b class="bd" hidden></b></span><span class="tl">Друзья</span>';
      tabbar.appendChild(a);
      var n = tabbar.querySelectorAll('a[data-r]').length;
      tabbar.style.setProperty('--n', n);
    }

    var navlist = document.getElementById('navlist');
    if (navlist && !navlist.querySelector('[data-r="friends"]')) {
      var a2 = document.createElement('a');
      a2.href = '#/friends';
      a2.dataset.r = 'friends';
      a2.className = 'nav-i';
      a2.innerHTML = '<span class="ti"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M14 20c0-2.8 2-4.5 4.5-4.5 1 0 1.8.1 2.5.4"/></svg></span><span class="tl">Друзья</span>';
      navlist.appendChild(a2);
      var n2 = navlist.querySelectorAll('a[data-r]').length;
      navlist.style.setProperty('--n', n2);
    }
  }

  var _menuObs = null;
  function watchMenu() {
    injectMenu();
    if (_menuObs) _menuObs.disconnect();
    _menuObs = new MutationObserver(function () { injectMenu(); });
    var tb = document.getElementById('tabbar');
    var sd = document.getElementById('navlist');
    if (tb) _menuObs.observe(tb, { childList: true });
    if (sd) _menuObs.observe(sd, { childList: true });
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
      '<h1 class="h-lg">Друзья</h1>' +
      '<p class="mut" style="margin:8px 0 18px">Добавляй друзей по логину. Видно, кто сейчас онлайн.</p>' +
      '<div class="card" style="margin-bottom:14px;display:flex;gap:8px;flex-wrap:wrap">' +
        '<input id="r1c-f-add-input" class="inp" placeholder="Логин друга" style="flex:1;min-width:180px" />' +
        '<button id="r1c-f-add-btn" class="btn pri">Добавить</button>' +
      '</div>' +
      '<div id="r1c-f-list"></div>';

    document.getElementById('r1c-f-add-btn').addEventListener('click', function () {
      var input = document.getElementById('r1c-f-add-input');
      var login = input.value.trim();
      if (!login) return;
      callApi('friends_request', { fromLogin: u.login, toLogin: login }).then(function (r) {
        if (r.ok) {
          input.value = '';
          loadFriends(u);
        } else {
          alert('Ошибка: ' + (r.error || 'неизвестно'));
        }
      });
    });

    loadFriends(u);
  }

  function loadFriends(u) {
    callApi('friends_list', { myLogin: u.login }).then(function (r) {
      if (!r.ok) return;
      var friendLogins = (r.friends || []).map(function (f) { return f.login; });
      if (!friendLogins.length) { renderFriends(r, []); return; }
      callApi('presence_list', { logins: friendLogins }).then(function (pr) {
        renderFriends(r, pr.ok ? pr.online : []);
      });
    });
  }

  function renderFriends(data, online) {
    var container = document.getElementById('r1c-f-list');
    if (!container) return;
    var u = getUser();
    if (!u) return;
    var myLogin = u.login;
    var onlineSet = {};
    (online || []).forEach(function (o) { onlineSet[o.login] = true; });

    var html = '';

    if (data.incoming && data.incoming.length) {
      html += '<h2 class="sec-t">Входящие заявки (' + data.incoming.length + ')</h2>';
      data.incoming.forEach(function (r) {
        html += '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">' +
          '<div><b>' + escapeHtml(r.from) + '</b></div>' +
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
          '<div><b>' + escapeHtml(r.to) + '</b></div>' +
          '<div class="mut sm">ожидает</div>' +
        '</div>';
      });
    }

    if (data.friends && data.friends.length) {
      html += '<h2 class="sec-t">Мои друзья (' + data.friends.length + ')</h2>';
      data.friends.forEach(function (f) {
        var isOn = onlineSet[f.login];
        html += '<div class="card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px">' +
          '<div><b>' + escapeHtml(f.login) + '</b> <span class="mut sm" style="color:' + (isOn ? '#2e7d32' : '#999') + '">' + (isOn ? '● онлайн' : '○ офлайн') + '</span></div>' +
          '<button class="btn sm ghost" data-remove="' + escapeHtml(f.login) + '">Удалить</button>' +
        '</div>';
      });
    } else if (!data.incoming || !data.incoming.length) {
      html += '<div class="empty-note">Пока нет друзей. Добавь кого-нибудь по логину!</div>';
    }

    container.innerHTML = html;

    container.querySelectorAll('[data-accept]').forEach(function (b) {
      b.addEventListener('click', function () {
        callApi('friends_respond', { id: b.dataset.accept, action: 'accept', myLogin: myLogin }).then(function () { loadFriends(u); });
      });
    });
    container.querySelectorAll('[data-reject]').forEach(function (b) {
      b.addEventListener('click', function () {
        callApi('friends_respond', { id: b.dataset.reject, action: 'reject', myLogin: myLogin }).then(function () { loadFriends(u); });
      });
    });
    container.querySelectorAll('[data-remove]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!confirm('Удалить ' + b.dataset.remove + ' из друзей?')) return;
        callApi('friends_remove', { fromLogin: myLogin, toLogin: b.dataset.remove }).then(function () { loadFriends(u); });
      });
    });
  }

  function pingPresence() {
    var u = getUser();
    if (!u) return;
    callApi('presence_ping', { login: u.login, name: u.name });
  }

  function onHashChange() {
    if (location.hash.indexOf('#/friends') === 0) {
      setTimeout(renderFriendsPage, 50);
    }
  }

  function init() {
    watchMenu();
    window.addEventListener('hashchange', onHashChange);

    if (location.hash.indexOf('#/friends') === 0) setTimeout(renderFriendsPage, 300);

    var view = document.getElementById('view');
    if (view) {
      var obs = new MutationObserver(function () {
        if (location.hash.indexOf('#/friends') === 0 && !document.getElementById('r1c-f-list')) {
          renderFriendsPage();
        }
      });
      obs.observe(view, { childList: true });
    }

    if (_pingTimer) clearInterval(_pingTimer);
    _pingTimer = setInterval(function () {
      if (getUser()) pingPresence();
    }, PING_INTERVAL);
    pingPresence();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
