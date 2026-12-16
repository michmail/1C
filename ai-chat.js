/* =====================================================
   ai-chat.js — ИИ-помощник сайта «1С Квест».
   Groq API + голос + перетаскиваемая SVG-иконка.
   Иконка появляется только после входа.
   ===================================================== */
(function () {
  'use strict';

  var GROQ_KEY = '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';
  var API_URL = 'https://api.groq.com/openai/v1/chat/completions';
  var MODEL = 'openai/gpt-oss-120b';
  var POS_KEY = 'r1c_ai_btn_pos';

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

  function isLoggedIn() {
    return !!getUserData().login;
  }

  function getPageContext() {
    try {
      var h = (location.hash || '#/').replace(/^#\/?/, '');
      var parts = h.split('/').filter(Boolean);
      return {
        page: parts[0] || 'home',
        lessonId: parts[0] === 'lesson' || parts[0] === 'play' ? parts[1] : '',
        mode: parts[2] || ''
      };
    } catch (e) {
      return { page: 'home', lessonId: '', mode: '' };
    }
  }

  function createVoiceInput() {
    var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return null;
    var rec = new Recognition();
    rec.lang = 'ru-RU';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    return rec;
  }

  function speak(text) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var u = new SpeechSynthesisUtterance(text);
    u.lang = 'ru-RU';
    u.rate = 1.0;
    u.pitch = 1.0;
    window.speechSynthesis.speak(u);
  }

  // Красивая SVG-иконка (робот-искра в жёлтом круге)
  var BOT_SVG = '<svg viewBox="0 0 64 64" width="34" height="34" aria-hidden="true">' +
    '<circle cx="32" cy="32" r="30" fill="#FFD800" stroke="#222" stroke-width="3"/>' +
    '<rect x="18" y="22" width="28" height="20" rx="8" fill="#222"/>' +
    '<circle cx="25" cy="31" r="3" fill="#FFD800"/>' +
    '<circle cx="39" cy="31" r="3" fill="#FFD800"/>' +
    '<path d="M27 38 Q32 42 37 38" stroke="#FFD800" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
    '<path d="M32 12 L32 18 M26 15 L28 19 M38 15 L36 19" stroke="#222" stroke-width="2.5" stroke-linecap="round"/>' +
    '</svg>';

  function createChatUI() {
    var btn = document.createElement('button');
    btn.id = 'ai-chat-btn';
    btn.innerHTML = BOT_SVG;
    btn.title = 'ИИ-помощник (перетащи, чтобы переместить)';
    btn.style.cssText = [
      'position:fixed',
      'bottom:80px',
      'right:20px',
      'width:60px',
      'height:60px',
      'border-radius:50%',
      'background:transparent',
      'border:none',
      'padding:0',
      'cursor:grab',
      'z-index:9999',
      'touch-action:none',
      'user-select:none',
      'filter:drop-shadow(0 4px 10px rgba(0,0,0,.3))'
    ].join(';');
    btn.style.display = 'none'; // скрыта до входа
    document.body.appendChild(btn);

    var panel = document.createElement('div');
    panel.id = 'ai-chat-panel';
    panel.innerHTML =
      '<div id="ai-chat-head"><b>ИИ-помощник 1С</b><button id="ai-chat-close" style="background:none;border:none;color:#fff;font-size:22px;cursor:pointer">×</button></div>' +
      '<div id="ai-chat-msgs"></div>' +
      '<div id="ai-chat-foot">' +
        '<button id="ai-chat-mic" title="Голосовой ввод">🎤</button>' +
        '<input id="ai-chat-input" type="text" placeholder="Задай вопрос по 1С..." />' +
        '<button id="ai-chat-send">➤</button>' +
      '</div>';
    panel.style.cssText = 'position:fixed;bottom:145px;right:20px;width:320px;max-width:calc(100vw - 40px);height:420px;background:#fff;border:2px solid #222;border-radius:14px;display:none;flex-direction:column;z-index:10000;overflow:hidden;box-shadow:0 8px 24px rgba(0,0,0,.35);font-family:inherit';
    document.body.appendChild(panel);

    var style = document.createElement('style');
    style.textContent =
      '#ai-chat-head{background:#222;color:#FFD800;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;font-size:15px}' +
      '#ai-chat-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:8px;background:#f7f7f2}' +
      '.ai-msg{padding:8px 12px;border-radius:10px;max-width:85%;font-size:14px;line-height:1.4;word-wrap:break-word}' +
      '.ai-msg.user{align-self:flex-end;background:#FFD800;color:#222;border-bottom-right-radius:2px}' +
      '.ai-msg.bot{align-self:flex-start;background:#fff;border:1px solid #ddd;color:#222;border-bottom-left-radius:2px;position:relative;padding-right:30px}' +
      '.ai-msg.bot .ai-speak{position:absolute;top:4px;right:4px;background:transparent;border:none;cursor:pointer;font-size:14px;opacity:.6}' +
      '.ai-msg.bot .ai-speak:hover{opacity:1}' +
      '.ai-msg.err{align-self:center;background:#ffe0e0;color:#c00;font-size:12px}' +
      '#ai-chat-foot{display:flex;border-top:1px solid #ddd;background:#fff}' +
      '#ai-chat-mic{border:none;background:#fff;font-size:18px;padding:0 12px;cursor:pointer;border-right:1px solid #ddd}' +
      '#ai-chat-mic.rec{background:#ffd0d0;color:#c00}' +
      '#ai-chat-input{flex:1;border:none;padding:12px;font-size:14px;outline:none;font-family:inherit}' +
      '#ai-chat-send{border:none;background:#FFD800;color:#222;font-size:18px;padding:0 16px;cursor:pointer;border-left:1px solid #ddd}' +
      '#ai-chat-send:disabled{opacity:.4;cursor:wait}';
    document.head.appendChild(style);

    return { btn: btn, panel: panel };
  }

  // Перетаскивание кнопки
  function makeDraggable(btn, panel) {
    var dragging = false, moved = false;
    var startX = 0, startY = 0, startLeft = 0, startTop = 0;

    function applyPos(left, top) {
      var maxL = window.innerWidth - 60;
      var maxT = window.innerHeight - 60;
      left = Math.max(0, Math.min(maxL, left));
      top = Math.max(0, Math.min(maxT, top));
      btn.style.left = left + 'px';
      btn.style.top = top + 'px';
      btn.style.right = 'auto';
      btn.style.bottom = 'auto';
    }

    function savePos() {
      try {
        var r = btn.getBoundingClientRect();
        localStorage.setItem(POS_KEY, JSON.stringify({ left: r.left, top: r.top }));
      } catch (e) {}
    }

    function restorePos() {
      try {
        var saved = JSON.parse(localStorage.getItem(POS_KEY) || 'null');
        if (saved && typeof saved.left === 'number' && typeof saved.top === 'number') {
          applyPos(saved.left, saved.top);
        }
      } catch (e) {}
    }

    btn.addEventListener('pointerdown', function (e) {
      dragging = true;
      moved = false;
      startX = e.clientX;
      startY = e.clientY;
      var r = btn.getBoundingClientRect();
      startLeft = r.left;
      startTop = r.top;
      btn.setPointerCapture(e.pointerId);
      btn.style.cursor = 'grabbing';
    });

    btn.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      var dy = e.clientY - startY;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      applyPos(startLeft + dx, startTop + dy);
    });

    btn.addEventListener('pointerup', function (e) {
      if (!dragging) return;
      dragging = false;
      btn.style.cursor = 'grab';
      if (moved) savePos();
    });

    btn.addEventListener('pointercancel', function () {
      dragging = false;
      btn.style.cursor = 'grab';
    });

    // Клик открывает панель, но только если это не было перетаскивание
    btn.addEventListener('click', function (e) {
      if (moved) {
        e.preventDefault();
        e.stopPropagation();
        moved = false;
        return;
      }
    }, true);

    restorePos();
  }

  function initChat() {
    var ui = createChatUI();
    makeDraggable(ui.btn, ui.panel);

    var msgs = ui.panel.querySelector('#ai-chat-msgs');
    var input = ui.panel.querySelector('#ai-chat-input');
    var sendBtn = ui.panel.querySelector('#ai-chat-send');
    var closeBtn = ui.panel.querySelector('#ai-chat-close');
    var micBtn = ui.panel.querySelector('#ai-chat-mic');
    var busy = false;

    function addMsg(text, cls, speakable) {
      var el = document.createElement('div');
      el.className = 'ai-msg ' + cls;
      el.textContent = text;
      if (speakable) {
        var sp = document.createElement('button');
        sp.className = 'ai-speak';
        sp.innerHTML = '🔊';
        sp.title = 'Озвучить';
        sp.addEventListener('click', function () { speak(text); });
        el.appendChild(sp);
      }
      msgs.appendChild(el);
      msgs.scrollTop = msgs.scrollHeight;
    }

    function togglePanel(show) {
      ui.panel.style.display = show ? 'flex' : 'none';
      if (show) input.focus();
    }

    ui.btn.addEventListener('click', function () {
      if (!movedFlag) togglePanel(true);
    });
    var movedFlag = false;
    closeBtn.addEventListener('click', function () { togglePanel(false); });

    // Голосовой ввод
    var rec = createVoiceInput();
    if (!rec) {
      micBtn.style.display = 'none';
    } else {
      var recording = false;
      micBtn.addEventListener('click', function () {
        if (recording) { rec.stop(); return; }
        try { rec.start(); recording = true; micBtn.classList.add('rec'); }
        catch (e) { addMsg('Не удалось запустить голосовой ввод: ' + e.message, 'err'); }
      });
      rec.addEventListener('result', function (e) {
        input.value = e.results[0][0].transcript;
        input.focus();
      });
      rec.addEventListener('end', function () { recording = false; micBtn.classList.remove('rec'); });
      rec.addEventListener('error', function (e) {
        recording = false; micBtn.classList.remove('rec');
        if (e.error !== 'no-speech' && e.error !== 'aborted') addMsg('Ошибка голоса: ' + e.error, 'err');
      });
    }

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

      var ctx = getPageContext();
      var isAdmin = user.role === 'admin' || user.login === 'admin';

      var systemPrompt;
      if (isAdmin) {
        systemPrompt =
          'Ты ИИ-помощник сайта «1С Квест» в режиме АДМИНИСТРАТОРА. ' +
          'Ты можешь и должен: давать правильные ответы на тесты, объяснять решения, помогать проходить игры, ' +
          'анализировать учебные материалы, составлять и редактировать тесты, задания и тексты уроков. ' +
          'Отвечай подробно, по делу, на русском языке.';
      } else {
        systemPrompt =
          'Ты учебный ИИ-помощник сайта «1С Квест» для УЧЕНИКА, который изучает 1С:Предприятие. ' +
          'ГЛАВНЫЕ ПРАВИЛА: ' +
          '1) Ты НЕ решаешь за ученика тесты, контрольные вопросы и игры. Никогда не даёшь готовые ответы на вопросы тестов, не называешь правильные варианты, не проходишь игру вместо ученика. ' +
          '2) Ты НЕ пишешь готовый код или готовое решение задания, если это практическая работа — вместо этого объясняешь тему и даёшь подсказку. ' +
          '3) Ты объясняешь понятия, термины, принципы работы 1С, приводишь простые примеры, задаёшь наводящие вопросы. ' +
          '4) Если ученик просит решить тест или игру — вежливо откажи и предложи объяснить соответствующую тему. ' +
          '5) Отвечай кратко, понятно, на русском языке.';
      }

      var contextNote = '';
      if (ctx.page === 'lesson' && ctx.lessonId) {
        contextNote = '\n\nСейчас пользователь открыл урок с ID: ' + ctx.lessonId + '.';
      } else if (ctx.page === 'play') {
        contextNote = '\n\nСейчас пользователь проходит задание (тест/теория) по уроку ' + ctx.lessonId + ', режим: ' + (ctx.mode || 'неизвестно') + '.';
      } else if (ctx.page === 'games') {
        contextNote = '\n\nСейчас пользователь в разделе игр.';
      }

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
              { role: 'system', content: systemPrompt + contextNote },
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
          addMsg(result.choices[0].message.content, 'bot', true);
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

    // Показ/скрытие кнопки при входе/выходе
    function updateVisibility() {
      if (isLoggedIn()) {
        ui.btn.style.display = 'block';
      } else {
        ui.btn.style.display = 'none';
        togglePanel(false);
      }
    }
    updateVisibility();

    // Слушаем изменения localStorage (вход/выход в другой вкладке)
    window.addEventListener('storage', function (e) {
      if (e.key === 'r1c_db') updateVisibility();
    });

    // Периодическая проверка (на случай, если вход/выход в этой же вкладке)
    setInterval(updateVisibility, 2000);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initChat);
  } else {
    initChat();
  }
})();
