/* =====================================================
   ai-chat.js — ИИ-помощник для сайта «1С Квест».
   Подключается к Cloudflare Worker.
   ===================================================== */
(function () {
  'use strict';

  var WORKER_URL = 'https://1c-quest-ai-worker.michmail1976-e90.workers.dev/chat';

  /* ---------- получаем данные пользователя ---------- */
  function getUserData() {
    try {
      var db = JSON.parse(localStorage.getItem('r1c_db') || '{}');
      var session = db.session;
      var user = (db.users || []).find(function (u) { return u.id === session; });

      // Токен облака из отдельного ключа r1c_cloud
      var cloud = JSON.parse(localStorage.getItem('r1c_cloud') || '{}');
      var token = cloud.tok || '';

      return {
        login: user ? user.login : '',
        role: user ? user.role : 'student',
        token: token,
        name: user ? user.name : ''
      };
    } catch (e) {
      return { login: '', role: 'student', token: '', name: '' };
    }
  }

  /* ---------- создаём интерфейс чата ---------- */
  function createChatUI() {
    var btn = document.createElement('button');
    btn.id = 'ai-chat-btn';
    btn.innerHTML = '🤖';
    btn.title = 'ИИ-помощник';
    btn.style.cssText = [
      'position:fixed',
      'bottom:80px',
      'right:20px',
      'width:56px',
      'height:56px',
      'border-radius:50%',
      'background:#FFD800',
      'border:2px solid #222',
      'font-size:26px',
      'cursor:pointer',
      'z-index:9999',
      'box-shadow:0 4px 12px rgba(0,0,0,.3)'
    ].join(';');
    document.body.appendChild(btn);

    var panel = document.createElement('div');
    panel.id = 'ai-chat-panel';
    panel.innerHTML = [
      '<div id="ai-chat-head">',
      '  <b>ИИ-помощник 1С</b>',
      '  <button id="ai-chat-close" style="background:none;border:none;color:#fff;font-size:22px;cursor:pointer">×</button>',
      '</div>',
      '<div id="ai-chat-msgs"></div>',
      '<div id="ai-chat-foot">',
      '  <input id="ai-chat-input" type="text" placeholder="Задай вопрос по 1С..." />',
      '  <button id="ai-chat-send">➤</button>',
      '</div>'
    ].join('');
    panel.style.cssText = [
      'position:fixed',
      'bottom:145px',
      'right:20px',
      'width:320px',
      'max-width:calc(100vw - 40px)',
      'height:420px',
      'background:#fff',
      'border:2px solid #222',
      'border-radius:14px',
      'display:none',
      'flex-direction:column',
      'z-index:10000',
      'overflow:hidden',
      'box-shadow:0 8px 24px rgba(0,0,0,.35)',
      'font-family:inherit'
    ].join(';');
    document.body.appendChild(panel);

    // Стили для внутренних элементов
    var style = document.createElement('style');
    style.textContent = [
      '#ai-chat-head{background:#222;color:#FFD800;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;font-size:15px}',
      '#ai-chat-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f7f7f2}',
      '.ai-msg{padding:8px 12px;border-radius:10px;max-width:85%;font-size:14px;line-height:1.4;word-wrap:break-word}',
      '.ai-msg.user{align-self:flex-end;background:#FFD800;color:#222;border-bottom-right-radius:2px}',
      '.ai-msg.bot{align-self:flex-start;background:#fff;border:1px solid #ddd;color:#222;border-bottom-left-radius:2px}',
      '.ai-msg.err{align-self:center;background:#ffe0e0;color:#c00;font-size:12px}',
      '#ai-chat-foot{display:flex;border-top:1px solid #ddd;background:#fff}',
      '#ai-chat-input{flex:1;border:none;padding:12px;font-size:14px;outline:none;font-family:inherit}',
      '#ai-chat-send{border:none;background:#FFD800;color:#222;font-size:18px;padding:0 16px;cursor:pointer;border-left:1px solid #ddd}',
      '#ai-chat-send:disabled{opacity:.4;cursor:wait}'
    ].join('\n');
    document.head.appendChild(style);

    return { btn: btn, panel: panel };
  }

  /* ---------- логика чата ---------- */
  function initChat() {
    var ui = createChatUI();
    var msgs = ui.panel.querySelector('#ai-chat-msgs');
    var input = ui.panel.querySelector('#ai-chat-input');
    var sendBtn = ui.panel.querySelector('#ai-chat-send');
    var closeBtn = ui.panel.querySelector('#ai-chat-close');
    var busy = false;

    function addMsg(text, cls) {
      var el = document.createElement('div');
      el.className = 'ai-msg ' + cls;
      el.textContent = text;
      msgs.appendChild(el);
      msgs.scrollTop = msgs.scrollHeight;
    }

    function togglePanel(show) {
      ui.panel.style.display = show ? 'flex' : 'none';
      if (show) input.focus();
    }

    ui.btn.addEventListener('click', function () { togglePanel(true); });
    closeBtn.addEventListener('click', function () { togglePanel(false); });

    async function send() {
      if (busy) return;
      var text = input.value.trim();
      if (!text) return;

      var data = getUserData();

      if (!data.login || !data.token) {
        addMsg('Сначала войди в профиль, чтобы пользоваться помощником.', 'err');
        return;
      }

      addMsg(text, 'user');
      input.value = '';
      busy = true;
      sendBtn.disabled = true;

      try {
        var resp = await fetch(WORKER_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            login: data.login,
            token: data.token,
            message: text,
            role: data.role
          })
        });
        var result = await resp.json();

        if (result.ok) {
          addMsg(result.reply, 'bot');
        } else {
          addMsg('Ошибка: ' + (result.error || 'неизвестно'), 'err');
        }
      } catch (e) {
        addMsg('Нет связи с помощником. Проверь интернет.', 'err');
      } finally {
        busy = false;
        sendBtn.disabled = false;
        input.focus();
      }
    }

    sendBtn.addEventListener('click', send);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); send(); }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChat);
  } else {
    initChat();
  }
})();
