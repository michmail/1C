/* =====================================================
   chat.js — Общий чат для сайта «1С Квест».
   Пункт в нижней панели + страница #/chat.
   ===================================================== */
(function () {
  'use strict';

  var CHAT_URL = 'https://script.google.com/macros/s/AKfycbz_dvR9sAeVPZgbdV2ICayfuIyTnXpfw0j_BGYwjr5Z9QfP9q0tScZX_aM2qyy9KUjWcQ/exec';

  var _timer = null;
  var _messages = [];
  var _pageInjected = false;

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

  /* ---------- вставка пункта «Чат» в меню ---------- */
  function injectMenu() {
    // Нижняя панель
    var tabbar = document.getElementById('tabbar');
    if (tabbar && !tabbar.querySelector('[data-r="chat"]')) {
      var a = document.createElement('a');
      a.href = '#/chat';
      a.dataset.r = 'chat';
      a.innerHTML = '<span class="ti"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/></svg><b class="bd" hidden></b></span><span class="tl">Чат</span>';
      tabbar.appendChild(a);
      // Пересчёт позиции индикатора (если есть)
      var n = tabbar.querySelectorAll('a[data-r]').length;
      tabbar.style.setProperty('--n', n);
    }

    // Боковое меню (ПК)
    var navlist = document.getElementById('navlist');
    if (navlist && !navlist.querySelector('[data-r="chat"]')) {
      var a2 = document.createElement('a');
      a2.href = '#/chat';
      a2.dataset.r = 'chat';
      a2.className = 'nav-i';
      a2.innerHTML = '<span class="ti"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H8l-4 4z"/></svg></span><span class="tl">Чат</span>';
      navlist.appendChild(a2);
      var n2 = navlist.querySelectorAll('a[data-r]').length;
      navlist.style.setProperty('--n', n2);
    }
  }

  // Следим за перерисовкой меню (app.js может его перестраивать)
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
      '<h1 class="h-lg">Общий чат</h1>' +
      '<p class="mut" style="margin:8px 0 18px">Сообщения видны всем пользователям сайта. Чат очищается каждый день в 00:00.</p>' +
      '<div class="card" style="padding:0;overflow:hidden;display:flex;flex-direction:column;height:calc(100vh - 260px);min-height:360px;max-height:640px">' +
        '<div id="r1c-chat-msgs" style="flex:1;overflow-y:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:var(--card2)"></div>' +
        '<div style="display:flex;border-top:1px solid var(--line);background:var(--card)">' +
          '<input id="r1c-chat-input" type="text" placeholder="Написать сообщение..." style="flex:1;border:none;padding:14px;font-size:14px;outline:none;font-family:inherit;background:transparent;color:var(--ink)" />' +
          '<button id="r1c-chat-send" style="border:none;background:var(--acc);color:var(--acc-ink);font-size:18px;padding:0 20px;cursor:pointer">➤</button>' +
        '</div>' +
      '</div>';

    var msgsEl = document.getElementById('r1c-chat-msgs');
    var input = document.getElementById('r1c-chat-input');
    var sendBtn = document.getElementById('r1c-chat-send');

    sendBtn.addEventListener('click', function () {
      var text = input.value.trim();
      if (!text) return;
      input.value = '';
      sendMessage(text, msgsEl);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sendBtn.click(); }
    });
    msgsEl.addEventListener('click', function (e) {
      var del = e.target.closest('[data-del]');
      if (del) deleteMessage(del.dataset.del, msgsEl);
    });

    loadMessages(msgsEl);

    // автообновление раз в 8 секунд, пока открыта страница чата
    if (_timer) clearInterval(_timer);
    _timer = setInterval(function () {
      if (location.hash.indexOf('#/chat') === 0) loadMessages(msgsEl);
      else clearInterval(_timer);
    }, 8000);
  }

  function renderMessages(msgs, container) {
    if (!container) return;
    var u = getUser();
    var myLogin = u ? u.login : '';
    var isAdm = u && u.role === 'admin';
    container.innerHTML = msgs.map(function (m) {
      var own = m.login === myLogin;
      var del = (isAdm || own) ? '<button class="del" data-del="' + m.id + '" title="Удалить" style="position:absolute;top:4px;right:6px;background:transparent;border:none;cursor:pointer;font-size:12px;opacity:.55">🗑</button>' : '';
      var meta = own ? 'Вы' : (m.name || m.login);
      if (m.role === 'admin') meta += ' · админ';
      return '<div style="padding:9px 30px 9px 12px;border-radius:12px;max-width:85%;font-size:14px;line-height:1.45;word-wrap:break-word;position:relative;' +
        (own ? 'align-self:flex-end;background:var(--acc);color:var(--acc-ink);border-bottom-right-radius:3px' : 'align-self:flex-start;background:var(--card);border:1px solid var(--line);color:var(--ink);border-bottom-left-radius:3px') + '">' +
        '<div style="font-size:11px;opacity:.65;margin-bottom:3px">' + meta + '</div>' +
        escapeHtml(m.message) + del + '</div>';
    }).join('') || '<div class="mut sm" style="text-align:center;padding:20px">Пока сообщений нет. Напиши первым!</div>';
    container.scrollTop = container.scrollHeight;
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }

  function loadMessages(container) {
    callApi('chat_list', {}).then(function (r) {
      if (r.ok) {
        _messages = r.messages || [];
        renderMessages(_messages, container);
      }
    });
  }

  function sendMessage(text, container) {
    var u = getUser();
    if (!u) return;
    callApi('chat_post', { login: u.login, name: u.name, role: u.role, message: text }).then(function (r) {
      if (r.ok) loadMessages(container);
    });
  }

  function deleteMessage(id, container) {
    var u = getUser();
    if (!u) return;
    callApi('chat_delete', { id: id, role: u.role }).then(function (r) {
      if (r.ok) loadMessages(container);
    });
  }

  /* ---------- отслеживание маршрута ---------- */
  function onHashChange() {
    if (location.hash.indexOf('#/chat') === 0) {
      setTimeout(renderChatPage, 50); // даём app.js отрисовать каркас
    }
  }

  function init() {
    watchMenu();
    window.addEventListener('hashchange', onHashChange);
    // Если открыли сразу с #/chat
    if (location.hash.indexOf('#/chat') === 0) setTimeout(renderChatPage, 300);
    // Страховка: если app.js перерисует #view, перезапустим страницу чата
    var view = document.getElementById('view');
    if (view) {
      var obs = new MutationObserver(function () {
        if (location.hash.indexOf('#/chat') === 0 && !document.getElementById('r1c-chat-msgs')) {
          renderChatPage();
        }
      });
      obs.observe(view, { childList: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
