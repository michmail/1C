/* =====================================================
   chat.js — Общий чат для сайта «1С Квест».
   Работает через Google Apps Script (таблица).
   ===================================================== */
(function () {
  'use strict';

  var CLOUD_URL = 'https://script.google.com/macros/s/AKfycbzxcmuXBhyqgCd1-sF44NmlALmGSgpcvq15RI25skt2tC_6g64kkH8amLXCdV4CFmSz4w/exec';
  var CLOUD_KEY ='';
  if (!CLOUD_URL) return;

  var _timer = null;
  var _messages = [];

  function getUser() {
    try {
      var db = JSON.parse(localStorage.getItem('r1c_db') || '{}');
      var session = db.session;
      return (db.users || []).find(function (u) { return u.id === session; }) || null;
    } catch (e) { return null; }
  }

  function callApi(action, data) {
    var body = Object.assign({ key: CLOUD_KEY, a: action, vid: '' }, data);
    return fetch(CLOUD_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify(body)
    }).then(function (r) { return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { return { ok: false, error: 'net' }; } })
      .catch(function () { return { ok: false, error: 'net' }; });
  }

  function createChatUI() {
    var btn = document.createElement('button');
    btn.id = 'r1c-chat-btn';
    btn.innerHTML = '💬';
    btn.title = 'Общий чат';
    btn.style.cssText = 'position:fixed;bottom:150px;right:20px;width:52px;height:52px;border-radius:50%;background:#2B4BDB;color:#fff;border:2px solid #222;font-size:22px;cursor:pointer;z-index:9998;box-shadow:0 4px 12px rgba(0,0,0,.3)';
    btn.style.display = 'none';
    document.body.appendChild(btn);

    var panel = document.createElement('div');
    panel.id = 'r1c-chat-panel';
    panel.innerHTML =
      '<div id="r1c-chat-head">' +
        '<b>💬 Общий чат</b>' +
        '<button id="r1c-chat-close" style="background:none;border:none;color:#fff;font-size:22px;cursor:pointer">×</button>' +
      '</div>' +
      '<div id="r1c-chat-msgs"></div>' +
      '<div id="r1c-chat-foot">' +
        '<input id="r1c-chat-input" type="text" placeholder="Сообщение..." />' +
        '<button id="r1c-chat-send">➤</button>' +
      '</div>';
    panel.style.cssText = 'position:fixed;bottom:210px;right:20px;width:340px;max-width:calc(100vw - 24px);height:420px;background:#fff;border:2px solid #222;border-radius:14px;display:none;flex-direction:column;z-index:10000;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.35);font-family:inherit';
    document.body.appendChild(panel);

    var style = document.createElement('style');
    style.textContent =
      '#r1c-chat-head{background:#2B4BDB;color:#fff;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;font-size:15px}' +
      '#r1c-chat-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f7f7f2}' +
      '.r1c-chat-msg{padding:8px 12px;border-radius:10px;max-width:85%;font-size:14px;line-height:1.4;word-wrap:break-word;position:relative}' +
      '.r1c-chat-msg.own{align-self:flex-end;background:#2B4BDB;color:#fff;border-bottom-right-radius:2px}' +
      '.r1c-chat-msg.other{align-self:flex-start;background:#fff;border:1px solid #ddd;color:#222;border-bottom-left-radius:2px}' +
      '.r1c-chat-msg .meta{font-size:11px;opacity:.7;margin-bottom:3px}' +
      '.r1c-chat-msg .del{position:absolute;top:4px;right:4px;background:transparent;border:none;cursor:pointer;font-size:12px;opacity:.6}' +
      '.r1c-chat-msg .del:hover{opacity:1}' +
      '#r1c-chat-foot{display:flex;border-top:1px solid #ddd;background:#fff}' +
      '#r1c-chat-input{flex:1;border:none;padding:12px;font-size:14px;outline:none;font-family:inherit}' +
      '#r1c-chat-send{border:none;background:#2B4BDB;color:#fff;font-size:18px;padding:0 16px;cursor:pointer;border-left:1px solid #ddd}';
    document.head.appendChild(style);

    return { btn: btn, panel: panel };
  }

  function renderMessages(msgs) {
    var el = document.querySelector('#r1c-chat-msgs');
    if (!el) return;
    var u = getUser();
    var myLogin = u ? u.login : '';
    var isAdm = u && u.role === 'admin';
    el.innerHTML = msgs.map(function (m) {
      var own = m.login === myLogin;
      var cls = own ? 'own' : 'other';
      var del = (isAdm || own) ? '<button class="del" data-del="' + m.id + '" title="Удалить">🗑</button>' : '';
      return '<div class="r1c-chat-msg ' + cls + '">' +
        '<div class="meta">' + (own ? 'Вы' : (m.name || m.login)) + '</div>' +
        m.message +
        del +
      '</div>';
    }).join('');
    el.scrollTop = el.scrollHeight;
  }

  function loadMessages() {
    callApi('chat_list', {}).then(function (r) {
      if (r.ok) {
        _messages = r.messages || [];
        renderMessages(_messages);
      }
    });
  }

  function sendMessage(text) {
    var u = getUser();
    if (!u) return;
    callApi('chat_post', {
      login: u.login,
      name: u.name,
      role: u.role,
      message: text
    }).then(function (r) {
      if (r.ok) loadMessages();
    });
  }

  function deleteMessage(id) {
    var u = getUser();
    if (!u) return;
    callApi('chat_delete', { id: id, role: u.role }).then(function (r) {
      if (r.ok) loadMessages();
    });
  }

  function initChat() {
    var ui = createChatUI();
    var input = ui.panel.querySelector('#r1c-chat-input');
    var sendBtn = ui.panel.querySelector('#r1c-chat-send');
    var closeBtn = ui.panel.querySelector('#r1c-chat-close');
    var msgsEl = ui.panel.querySelector('#r1c-chat-msgs');

    function toggle(show) {
      ui.panel.style.display = show ? 'flex' : 'none';
      if (show) { loadMessages(); input.focus(); }
    }

    ui.btn.addEventListener('click', function () { toggle(true); });
    closeBtn.addEventListener('click', function () { toggle(false); });

    sendBtn.addEventListener('click', function () {
      var text = input.value.trim();
      if (!text) return;
      input.value = '';
      sendMessage(text);
    });

    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); sendBtn.click(); }
    });

    msgsEl.addEventListener('click', function (e) {
      var del = e.target.closest('[data-del]');
      if (del) deleteMessage(del.dataset.del);
    });

    // Показ кнопки только после входа
    function updateVisibility() {
      var u = getUser();
      ui.btn.style.display = u ? 'block' : 'none';
      if (!u) toggle(false);
    }
    updateVisibility();
    window.addEventListener('storage', function (e) { if (e.key === 'r1c_db') updateVisibility(); });
    setInterval(updateVisibility, 2000);

    // Автообновление раз в 8 секунд, пока панель открыта
    setInterval(function () {
      if (ui.panel.style.display === 'flex') loadMessages();
    }, 8000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initChat);
  else initChat();
})();
