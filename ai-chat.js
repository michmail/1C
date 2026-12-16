/* =====================================================
   ai-chat.js — ИИ-помощник сайта «1С Квест».
   Единая авторизация с сайтом: токен берётся из общего хранилища.
   Никаких prompt() и второго входа.
   ===================================================== */
(function () {
  'use strict';

  // URL вашего Worker (проверь в панели Cloudflare!)
  var API_BASE = 'https://1c-quest-ai.michmail1976-e90.workers.dev';

  // Ключи, которые уже использует сайт (app.js / cloud.js)
  var TOKEN_KEYS = ['r1c_token', 'r1c_session_token', 'token'];

  function getToken() {
    for (var i = 0; i < TOKEN_KEYS.length; i++) {
      try {
        var v = localStorage.getItem(TOKEN_KEYS[i]);
        if (v) {
          try { var j = JSON.parse(v); if (j && j.token) return j.token; } catch (e) {}
          return v;
        }
      } catch (e) {}
    }
    try {
      var db = JSON.parse(localStorage.getItem('r1c_db') || '{}');
      if (db && db.session && db.users) {
        var u = db.users.find(function (x) { return x.id === db.session; });
        if (u && u.token) return u.token;
      }
    } catch (e) {}
    return '';
  }

  function currentUser() {
    try {
      var db = JSON.parse(localStorage.getItem('r1c_db') || '{}');
      if (db && db.session && db.users) {
        return db.users.find(function (x) { return x.id === db.session; }) || null;
      }
    } catch (e) {}
    return null;
  }

  function createChatUI() {
    var btn = document.createElement('button');
    btn.id = 'ai-chat-btn';
    btn.innerHTML = '🤖';
    btn.title = 'ИИ-помощник';
    btn.style.cssText = 'position:fixed;bottom:80px;right:20px;width:56px;height:56px;border-radius:50%;background:#FFD800;border:2px solid #222;font-size:26px;cursor:pointer;z-index:9999;box-shadow:0 4px 12px rgba(0,0,0,.3)';
    document.body.appendChild(btn);

    var panel = document.createElement('div');
    panel.id = 'ai-chat-panel';
    panel.innerHTML =
      '<div id="ai-chat-head"><b>ИИ-помощник 1С</b>' +
      '<span id="ai-chat-role"></span>' +
      '<button id="ai-chat-close" style="background:none;border:none;color:#fff;font-size:22px;cursor:pointer">×</button></div>' +
      '<div id="ai-chat-msgs"></div>' +
      '<div id="ai-chat-foot">' +
      '<button id="ai-chat-mic" title="Голосовой ввод">🎤</button>' +
      '<input id="ai-chat-input" type="text" placeholder="Задай вопрос по 1С..." />' +
      '<button id="ai-chat-send">➤</button>' +
      '</div>';
    panel.style.cssText = 'position:fixed;bottom:145px;right:20px;width:340px;max-width:calc(100vw - 40px);height:460px;background:#fff;border:2px solid #222;border-radius:14px;display:none;flex-direction:column;z-index:10000;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.35);font-family:inherit';
    document.body.appendChild(panel);

    var style = document.createElement('style');
    style.textContent =
      '#ai-chat-head{background:#222;color:#FFD800;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:15px}' +
      '#ai-chat-role{font-size:11px;color:#aaa;margin-left:auto}' +
      '#ai-chat-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f7f7f2}' +
      '.ai-msg{padding:8px 12px;border-radius:10px;max-width:85%;font-size:14px;line-height:1.4;word-wrap:break-word}' +
      '.ai-msg.user{align-self:flex-end;background:#FFD800;color:#222;border-bottom-right-radius:2px}' +
      '.ai-msg.bot{align-self:flex-start;background:#fff;border:1px solid #ddd;color:#222;border-bottom-left-radius:2px}' +
      '.ai-msg.err{align-self:center;background:#ffe0e0;color:#c00;font-size:12px}' +
      '#ai-chat-foot{display:flex;border-top:1px solid #ddd;background:#fff}' +
      '#ai-chat-input{flex:1;border:none;padding:12px;font-size:14px;outline:none;font-family:inherit}' +
      '#ai-chat-send,#ai-chat-mic{border:none;background:#FFD800;color:#222;font-size:18px;padding:0 12px;cursor:pointer;border-left:1px solid #ddd}' +
      '#ai-chat-mic{background:#fff;border-left:none;border-right:1px solid #ddd}' +
      '#ai-chat-send:disabled{opacity:.4;cursor:wait}';
    document.head.appendChild(style);

    return { btn: btn, panel: panel };
  }

  function initChat() {
    var ui = createChatUI();
    var msgs = ui.panel.querySelector('#ai-chat-msgs');
    var input = ui.panel.querySelector('#ai-chat-input');
    var sendBtn = ui.panel.querySelector('#ai-chat-send');
    var micBtn = ui.panel.querySelector('#ai-chat-mic');
    var closeBtn = ui.panel.querySelector('#ai-chat-close');
    var roleEl = ui.panel.querySelector('#ai-chat-role');
    var busy = false;

    function addMsg(text, cls) {
      var el = document.createElement('div');
      el.className = 'ai-msg ' + cls;
      el.textContent = text;
      msgs.appendChild(el);
      msgs.scrollTop = msgs.scrollHeight;
      return el;
    }

    function togglePanel(show) {
      ui.panel.style.display = show ? 'flex' : 'none';
      if (show) {
        var u = currentUser();
        roleEl.textContent = u ? (u.role === 'admin' ? 'админ' : 'ученик') : '';
        input.focus();
      }
    }

    ui.btn.addEventListener('click', function () { togglePanel(true); });
    closeBtn.addEventListener('click', function () { togglePanel(false); });

    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      micBtn.style.display = 'none';
    } else {
      micBtn.addEventListener('click', function () {
        var rec = new SR();
        rec.lang = 'ru-RU';
        rec.interimResults = false;
        rec.onresult = function (e) {
          input.value = e.results[0][0].transcript;
          send();
        };
        rec.onerror = function () { addMsg('Не удалось распознать голос.', 'err'); };
        rec.start();
      });
    }

    function speak(text) {
      try {
        if (!window.speechSynthesis) return;
        var u = new SpeechSynthesisUtterance(text);
        u.lang = 'ru-RU';
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      } catch (e) {}
    }

    async function send() {
      if (busy) return;
      var text = input.value.trim();
      if (!text) return;

      var token = getToken();
      if (!token) {
        addMsg('Войди в профиль сайта, чтобы пользоваться ИИ.', 'err');
        var b = document.createElement('button');
        b.className = 'ai-msg err';
        b.textContent = 'Перейти ко входу';
        b.style.cursor = 'pointer';
        b.onclick = function () { location.hash = '#/auth'; togglePanel(false); };
        msgs.appendChild(b);
        msgs.scrollTop = msgs.scrollHeight;
        return;
      }

      addMsg(text, 'user');
      input.value = '';
      busy = true;
      sendBtn.disabled = true;

      var waitEl = addMsg('Думаю…', 'bot');

      try {
        var resp = await fetch(API_BASE + '/api/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + token
          },
          body: JSON.stringify({ message: text })
        });

        var raw = await resp.text();
        var result;
        try { result = JSON.parse(raw); } catch (e) {
          waitEl.textContent = 'Ошибка сервера: ' + raw.slice(0, 120);
          waitEl.className = 'ai-msg err';
          return;
        }

        if (result.ok) {
          waitEl.textContent = result.answer || 'Нет ответа';
          waitEl.className = 'ai-msg bot';
          if (window.speechSynthesis && localStorage.getItem('r1c_ai_voice') === '1') {
            speak(result.answer);
          }
        } else if (result.error === 'unauthorized') {
          waitEl.textContent = 'Сессия истекла. Войди в профиль сайта заново.';
          waitEl.className = 'ai-msg err';
        } else if (result.error === 'rate_limit') {
          waitEl.textContent = result.message || 'Дневной лимит ИИ исчерпан.';
          waitEl.className = 'ai-msg err';
        } else {
          waitEl.textContent = 'Ошибка: ' + (result.error || 'неизвестно');
          waitEl.className = 'ai-msg err';
        }
      } catch (e) {
        waitEl.textContent = 'Нет связи с помощником. Проверь интернет.';
        waitEl.className = 'ai-msg err';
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
