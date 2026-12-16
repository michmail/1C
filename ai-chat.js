/* =====================================================
   ai-chat.js — ИИ-помощник сайта «1С Квест».
   Использует Groq API (бесплатный тариф).
   ===================================================== */
(function () {
  'use strict';

  var GROQ_KEY = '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';
  var API_URL = 'https://api.groq.com/openai/v1/chat/completions';
  var MODEL = 'openai/gpt-oss-120b';

  function getUserData() {
    try {
      var db = JSON.parse(localStorage.getItem('r1c_db') || '{}');
      var session = db.session;
      var user = (db.users || []).find(function (u) { return u.id === session; });
      return {
        login: user ? user.login : '',
        name: user ? user.name : '',
        role: user ? user.role : 'student'
      };
    } catch (e) {
      return { login: '', name: '', role: 'student' };
    }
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
      '<div id="ai-chat-head"><b>ИИ-помощник 1С</b><button id="ai-chat-close" style="background:none;border:none;color:#fff;font-size:22px;cursor:pointer">×</button></div>' +
      '<div id="ai-chat-msgs"></div>' +
      '<div id="ai-chat-foot"><input id="ai-chat-input" type="text" placeholder="Задай вопрос по 1С..." /><button id="ai-chat-send">➤</button></div>';
    panel.style.cssText = 'position:fixed;bottom:145px;right:20px;width:320px;max-width:calc(100vw - 40px);height:420px;background:#fff;border:2px solid #222;border-radius:14px;display:none;flex-direction:column;z-index:10000;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.35);font-family:inherit';
    document.body.appendChild(panel);

    var style = document.createElement('style');
    style.textContent =
      '#ai-chat-head{background:#222;color:#FFD800;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;font-size:15px}' +
      '#ai-chat-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f7f7f2}' +
      '.ai-msg{padding:8px 12px;border-radius:10px;max-width:85%;font-size:14px;line-height:1.4;word-wrap:break-word}' +
      '.ai-msg.user{align-self:flex-end;background:#FFD800;color:#222;border-bottom-right-radius:2px}' +
      '.ai-msg.bot{align-self:flex-start;background:#fff;border:1px solid #ddd;color:#222;border-bottom-left-radius:2px}' +
      '.ai-msg.err{align-self:center;background:#ffe0e0;color:#c00;font-size:12px}' +
      '#ai-chat-foot{display:flex;border-top:1px solid #ddd;background:#fff}' +
      '#ai-chat-input{flex:1;border:none;padding:12px;font-size:14px;outline:none;font-family:inherit}' +
      '#ai-chat-send{border:none;background:#FFD800;color:#222;font-size:18px;padding:0 16px;cursor:pointer;border-left:1px solid #ddd}' +
      '#ai-chat-send:disabled{opacity:.4;cursor:wait}';
    document.head.appendChild(style);

    return { btn: btn, panel: panel };
  }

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

      var user = getUserData();
      if (!user.login) {
        addMsg('Сначала войди в профиль на сайте, чтобы пользоваться помощником.', 'err');
        return;
      }

      addMsg(text, 'user');
      input.value = '';
      busy = true;
      sendBtn.disabled = true;

      var isAdmin = user.role === 'admin' || user.login === 'admin';
      var systemPrompt = isAdmin
        ? 'Ты ИИ-помощник сайта 1С Квест для администратора. Помогай создавать учебные материалы по 1С, объяснять темы, разбирать и составлять тесты и игровые задания. Отвечай на русском.'
        : 'Ты учебный помощник сайта 1С Квест для ученика. Объясняй понятия, задавай наводящие вопросы. Не выдавай готовые ответы на тесты и игры, не проходи игру вместо ученика. Отвечай на русском.';

      try {
        var resp = await fetch(API_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer ' + GROQ_KEY
          },
          body: JSON.stringify({
            model: MODEL,
            messages: [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: text }
            ],
            max_tokens: 700
          })
        });

        var raw = await resp.text();
        var result;
        try { result = JSON.parse(raw); } catch (e) {
          addMsg('Ошибка сервера: ' + raw.slice(0, 200), 'err');
          return;
        }

        if (result.choices && result.choices[0] && result.choices[0].message) {
          addMsg(result.choices[0].message.content, 'bot');
        } else if (result.error) {
          addMsg('Ошибка: ' + (result.error.message || JSON.stringify(result.error)), 'err');
        } else {
          addMsg('Не удалось получить ответ. Ответ сервера: ' + raw.slice(0, 200), 'err');
        }
      } catch (e) {
        addMsg('Нет связи с ИИ. Проверь интернет.', 'err');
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
