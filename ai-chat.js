/* =====================================================
   ai-chat.js — ИИ-помощник сайта «1С Квест».
   Groq API + мужской голос + загрузка файлов (админ) + очередь при лимите.
   ===================================================== */
(function () {
  'use strict';

  var GROQ_KEY = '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';
  var API_URL = 'https://api.groq.com/openai/v1/chat/completions';
  var MODEL = 'openai/gpt-oss-120b';
  var POS_KEY = 'r1c_ai_btn_pos';
  var SIZE_KEY = 'r1c_ai_panel_size';
  var PANEL_POS_KEY = 'r1c_ai_panel_pos';
  var QUEUE_KEY = 'r1c_ai_file_queue';
  var RETRY_DELAY = 60000;   // 1 минута между попытками
  var MAX_QUEUE = 10;

  function getUserData() {
    try {
      var db = JSON.parse(localStorage.getItem('r1c_db') || '{}');
      var session = db.session;
      var user = (db.users || []).find(function (u) { return u.id === session; });
      return { login: user ? user.login : '', name: user ? user.name : '', role: user ? user.role : 'student' };
    } catch (e) { return { login: '', name: '', role: 'student' }; }
  }
  function isLoggedIn() { return !!getUserData().login; }
  function isAdmin() { var u = getUserData(); return u.role === 'admin' || u.login === 'admin'; }

  function getPageContext() {
    try {
      var h = (location.hash || '#/').replace(/^#\/?/, '');
      var parts = h.split('/').filter(Boolean);
      return { page: parts[0] || 'home', lessonId: (parts[0] === 'lesson' || parts[0] === 'play') ? parts[1] : '', mode: parts[2] || '' };
    } catch (e) { return { page: 'home', lessonId: '', mode: '' }; }
  }

  function createVoiceInput() {
    var R = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!R) return null;
    var rec = new R(); rec.lang = 'ru-RU'; rec.interimResults = false; rec.maxAlternatives = 1;
    return rec;
  }

  // --- ГОЛОС ---
  var _voicesCache = null;
  function getVoices() {
    if (_voicesCache && _voicesCache.length) return _voicesCache;
    try { var v = window.speechSynthesis.getVoices(); if (v && v.length) _voicesCache = v; } catch (e) {}
    return _voicesCache || [];
  }
  function pickMaleRuVoice() {
    var voices = getVoices().filter(function (v) { return /ru[-_]RU|ru\b/i.test(v.lang || ''); });
    if (!voices.length) return null;
    var hints = ['dmitr', 'yuri', 'yury', 'pavel', 'ivan', 'maxim', 'alexey', 'alex', 'male', 'муж', 'дмитр', 'юри', 'павел', 'иван', 'максим'];
    for (var i = 0; i < voices.length; i++) {
      var n = (voices[i].name || '').toLowerCase();
      if (hints.some(function (h) { return n.indexOf(h) >= 0; })) return voices[i];
    }
    var local = voices.filter(function (v) { return v.localService; });
    if (local.length) return local[0];
    return voices[0];
  }
  function splitSentences(text) {
    var parts = String(text || '').match(/[^.!?\n]+[.!?…]?/g);
    if (!parts) return [text];
    return parts.map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function speak(text) {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    var voice = pickMaleRuVoice();
    var sentences = splitSentences(text);
    if (!sentences.length) return;
    var idx = 0;
    function next() {
      if (idx >= sentences.length) return;
      var s = sentences[idx++];
      var u = new SpeechSynthesisUtterance(s);
      u.lang = 'ru-RU';
      if (voice) u.voice = voice;
      var isMale = voice && /male|dmitr|yuri|yury|pavel|ivan|maxim|муж|дмитр|юри|павел|иван|максим/i.test(voice.name || '');
      u.pitch = isMale ? 0.95 : 0.78;
      u.rate = 0.92; u.volume = 1.0;
      u.onend = function () { setTimeout(next, 160); };
      u.onerror = function () { setTimeout(next, 100); };
      window.speechSynthesis.speak(u);
    }
    next();
  }

  function botSvg(size) {
    var s = size || 42;
    return '<svg viewBox="0 0 64 64" width="' + s + '" height="' + s + '" aria-hidden="true">' +
      '<rect x="16" y="22" width="32" height="24" rx="10" fill="currentColor"/>' +
      '<circle cx="25" cy="33" r="4" fill="var(--ai-eye-bg)"/>' +
      '<circle cx="39" cy="33" r="4" fill="var(--ai-eye-bg)"/>' +
      '<path d="M27 41 Q32 45 37 41" stroke="var(--ai-eye-bg)" stroke-width="2.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M32 12 L32 20 M25 15 L28 20 M39 15 L36 20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>' +
      '<circle cx="32" cy="10" r="3" fill="var(--ai-accent)"/>' +
      '</svg>';
  }

  // --- ЧТЕНИЕ ФАЙЛОВ ---
  function readTxt(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function (e) { resolve(e.target.result || ''); };
      r.onerror = function () { reject(new Error('Не удалось прочитать TXT')); };
      r.readAsText(file);
    });
  }
  function readPdf(file) {
    return new Promise(function (resolve, reject) {
      if (!window.pdfjsLib) { reject(new Error('pdf.js не загружен')); return; }
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.2.2/pdf.worker.js';
      var r = new FileReader();
      r.onload = function (e) {
        var ta = new Uint8Array(e.target.result);
        window.pdfjsLib.getDocument({ data: ta }).promise.then(function (pdf) {
          var promises = [];
          for (var i = 1; i <= pdf.numPages; i++) {
            promises.push(pdf.getPage(i).then(function (page) {
              return page.getTextContent().then(function (c) {
                return c.items.map(function (it) { return it.str; }).join(' ');
              });
            }));
          }
          Promise.all(promises).then(function (texts) { resolve(texts.join('\n\n')); }).catch(reject);
        }).catch(reject);
      };
      r.onerror = function () { reject(new Error('Не удалось прочитать PDF')); };
      r.readAsArrayBuffer(file);
    });
  }
  function readDocx(file) {
    return new Promise(function (resolve, reject) {
      if (!window.mammoth) { reject(new Error('mammoth.js не загружен')); return; }
      var r = new FileReader();
      r.onload = function (e) {
        window.mammoth.extractRawText({ arrayBuffer: e.target.result })
          .then(function (res) { resolve(res.value || ''); }).catch(reject);
      };
      r.onerror = function () { reject(new Error('Не удалось прочитать DOCX')); };
      r.readAsArrayBuffer(file);
    });
  }
  function readFile(file) {
    var n = (file.name || '').toLowerCase();
    if (n.endsWith('.txt')) return readTxt(file);
    if (n.endsWith('.pdf')) return readPdf(file);
    if (n.endsWith('.docx')) return readDocx(file);
    return Promise.reject(new Error('Поддерживаются только TXT, PDF, DOCX'));
  }

  // --- ОЧЕРЕДЬ ФАЙЛОВ ---
  function getQueue() {
    try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || '[]'); } catch (e) { return []; }
  }
  function saveQueue(q) {
    try { localStorage.setItem(QUEUE_KEY, JSON.stringify(q)); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('r1c-ai-queue')); } catch (e) {}
  }
  function addToQueue(item) {
    var q = getQueue();
    if (q.length >= MAX_QUEUE) q.shift();
    q.push(item);
    saveQueue(q);
  }
  function removeFromQueue(id) {
    var q = getQueue().filter(function (x) { return x.id !== id; });
    saveQueue(q);
  }
  function updateQueueItem(id, patch) {
    var q = getQueue().map(function (x) { return x.id === id ? Object.assign({}, x, patch) : x; });
    saveQueue(q);
  }

  // Обработка одного файла из очереди
  async function processQueueItem(item) {
    var prompt = 'Проанализируй следующий учебный материал по 1С и составь на его основе тест: 5 вопросов с 4 вариантами ответов каждый, укажи правильный ответ и краткое объяснение. Материал:\n\n' + (item.text || '').slice(0, 12000);
    try {
      var resp = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + GROQ_KEY },
        body: JSON.stringify({
          model: MODEL,
          messages: [
            { role: 'system', content: 'Ты ИИ-помощник сайта «1С Квест» в режиме АДМИНИСТРАТОРА. Ты создаёшь учебные материалы, тесты и задания по 1С. Отвечай на русском, структурированно.' },
            { role: 'user', content: prompt }
          ],
          max_tokens: 1500
        })
      });
      if (resp.status === 429) {
        // Лимит — оставляем в очереди
        return { ok: false, rate: true };
      }
      var raw = await resp.text();
      var result = JSON.parse(raw);
      if (result.choices && result.choices[0] && result.choices[0].message) {
        return { ok: true, answer: result.choices[0].message.content };
      }
      return { ok: false, error: 'no_answer' };
    } catch (e) {
      return { ok: false, error: e.message || 'network' };
    }
  }

  // Авто-обработка очереди (раз в минуту)
  var _queueTimer = null;
  function startQueueProcessor(onResult) {
    if (_queueTimer) clearInterval(_queueTimer);
    _queueTimer = setInterval(async function () {
      if (!isAdmin()) return;
      var q = getQueue().filter(function (x) { return x.status !== 'done' && x.status !== 'error'; });
      if (!q.length) return;
      for (var i = 0; i < q.length; i++) {
        var item = q[i];
        updateQueueItem(item.id, { status: 'processing' });
        var res = await processQueueItem(item);
        if (res.ok) {
          updateQueueItem(item.id, { status: 'done', answer: res.answer, doneAt: Date.now() });
          if (onResult) onResult(item, res.answer);
        } else if (res.rate) {
          updateQueueItem(item.id, { status: 'queued', lastError: 'rate_limit' });
          break; // ждём следующего тика
        } else {
          updateQueueItem(item.id, { status: 'error', lastError: res.error || 'unknown' });
        }
      }
    }, RETRY_DELAY);
  }

  // --- UI ---
  function createChatUI() {
    var btn = document.createElement('button');
    btn.id = 'ai-chat-btn';
    btn.title = 'ИИ-помощник (перетащи, чтобы переместить)';
    btn.innerHTML = botSvg(42);
    btn.style.cssText = [
      'position:fixed','bottom:80px','right:20px','width:68px','height:68px',
      'border-radius:50%','background:var(--ai-bg)','color:var(--ai-fg)',
      'border:2px solid var(--ai-border)','padding:0','display:none',
      'align-items:center','justify-content:center','cursor:grab','z-index:9999',
      'touch-action:none','user-select:none','box-shadow:var(--ai-shadow)',
      'opacity:.85',
      'transition:opacity .2s ease,transform .2s ease,background .25s ease,color .25s ease,border-color .25s ease,box-shadow .25s ease'
    ].join(';');
    document.body.appendChild(btn);

    var panel = document.createElement('div');
    panel.id = 'ai-chat-panel';
    panel.innerHTML =
      '<div id="ai-chat-head">' +
        '<span class="ai-title"><span class="ai-dot"></span>ИИ-помощник 1С</span>' +
        '<span class="ai-head-btns">' +
          '<button id="ai-chat-min" title="Свернуть">–</button>' +
          '<button id="ai-chat-close" title="Закрыть">×</button>' +
        '</span>' +
      '</div>' +
      '<div id="ai-chat-msgs"></div>' +
      '<div id="ai-chat-typing" hidden><span></span><span></span><span></span></div>' +
      '<div id="ai-chat-foot">' +
        '<button id="ai-chat-file" title="Загрузить файл (только админ)" style="display:none">📎</button>' +
        '<button id="ai-chat-mic" title="Голосовой ввод">🎤</button>' +
        '<input id="ai-chat-input" type="text" placeholder="Задай вопрос по 1С..." />' +
        '<button id="ai-chat-send">➤</button>' +
      '</div>' +
      '<input id="ai-chat-file-input" type="file" accept=".txt,.pdf,.docx" style="display:none" />' +
      '<div id="ai-chat-resize" title="Потяни, чтобы изменить размер"></div>';

    panel.style.cssText = [
      'position:fixed','bottom:170px','right:20px','width:340px','max-width:calc(100vw - 24px)','height:460px',
      'min-width:260px','min-height:300px','display:none','flex-direction:column','z-index:10000','overflow:hidden',
      'font-family:inherit','background:var(--ai-panel-bg)','color:var(--ai-panel-fg)',
      'border:2px solid var(--ai-panel-border)','border-radius:var(--ai-panel-radius)','box-shadow:var(--ai-panel-shadow)'
    ].join(';');
    document.body.appendChild(panel);

    var style = document.createElement('style');
    style.textContent =
      ':root{--ai-bg:rgba(255,216,0,.85);--ai-fg:#222;--ai-border:rgba(34,34,34,.9);--ai-accent:#222;--ai-eye-bg:#FFD800;--ai-shadow:0 4px 14px rgba(0,0,0,.28);--ai-radius:50%;' +
        '--ai-panel-bg:#fff;--ai-panel-fg:#222;--ai-panel-border:#222;--ai-panel-radius:16px;--ai-panel-shadow:0 14px 40px rgba(0,0,0,.35);--ai-head-bg:#222;--ai-head-fg:#FFD800;--ai-msg-bg:#fff;--ai-msg-border:#ddd;--ai-msg-user-bg:#FFD800;--ai-msg-user-fg:#222;--ai-input-bg:#fff;--ai-foot-border:#ddd;--ai-resize:#bbb}' +
      'html[data-mode="dark"]{--ai-panel-bg:#1C1C1E;--ai-panel-fg:#fff;--ai-panel-border:#3A3A3C;--ai-msg-bg:#2C2C2E;--ai-msg-border:#3A3A3C;--ai-msg-user-bg:#FFD800;--ai-msg-user-fg:#222;--ai-input-bg:#2C2C2E;--ai-foot-border:#3A3A3C;--ai-resize:#5A5A5C;--ai-bg:rgba(255,216,0,.8);--ai-border:rgba(255,255,255,.35);--ai-eye-bg:#1C1C1E}' +
      'html[data-skin="tg"]{--ai-bg:rgba(51,144,236,.85);--ai-fg:#fff;--ai-border:rgba(255,255,255,.25);--ai-accent:#fff;--ai-eye-bg:#3390EC;--ai-shadow:0 6px 20px rgba(0,0,0,.25);--ai-radius:50%;--ai-panel-radius:22px;--ai-panel-bg:#fff;--ai-panel-border:transparent;--ai-head-bg:#fff;--ai-head-fg:#000}' +
      'html[data-skin="tg"][data-mode="dark"]{--ai-panel-bg:#1C1C1E;--ai-panel-fg:#fff;--ai-panel-border:transparent;--ai-head-bg:#1C1C1E;--ai-head-fg:#fff;--ai-msg-bg:#2C2C2E;--ai-msg-border:#3A3A3C;--ai-input-bg:#2C2C2E;--ai-bg:rgba(51,144,236,.8);--ai-eye-bg:#1C1C1E}' +
      'html[data-skin="vk"]{--ai-bg:rgba(0,119,255,.85);--ai-fg:#fff;--ai-border:rgba(255,255,255,.25);--ai-accent:#fff;--ai-eye-bg:#0077FF;--ai-shadow:0 4px 14px rgba(0,119,255,.4);--ai-radius:50%;--ai-panel-radius:12px;--ai-panel-bg:#fff;--ai-panel-border:transparent;--ai-head-bg:#0077FF;--ai-head-fg:#fff}' +
      'html[data-skin="vk"][data-mode="dark"]{--ai-panel-bg:#222;--ai-panel-fg:#E1E3E6;--ai-head-bg:#2C2D2E;--ai-head-fg:#E1E3E6;--ai-msg-bg:#2C2D2E;--ai-msg-border:#3F4042;--ai-input-bg:#2C2D2E;--ai-foot-border:#3F4042;--ai-bg:rgba(0,119,255,.8);--ai-eye-bg:#222}' +
      'html[data-skin="aqua"]{--ai-bg:rgba(255,255,255,.18);--ai-fg:#fff;--ai-border:rgba(255,255,255,.55);--ai-accent:#5FE0FF;--ai-eye-bg:rgba(255,255,255,.2);--ai-shadow:0 8px 26px rgba(0,30,64,.35);--ai-radius:50%;' +
        '--ai-panel-bg:rgba(8,48,86,.55);--ai-panel-fg:#fff;--ai-panel-border:rgba(255,255,255,.35);--ai-head-bg:rgba(0,0,0,.25);--ai-head-fg:#fff;--ai-msg-bg:rgba(255,255,255,.14);--ai-msg-border:rgba(255,255,255,.25);--ai-msg-user-bg:rgba(95,224,255,.35);--ai-msg-user-fg:#fff;--ai-input-bg:rgba(255,255,255,.1);--ai-foot-border:rgba(255,255,255,.2);--ai-resize:rgba(255,255,255,.45)}' +
      'html[data-skin="aqua"] #ai-chat-btn{backdrop-filter:blur(18px) saturate(1.7);-webkit-backdrop-filter:blur(18px) saturate(1.7)}' +
      'html[data-skin="aqua"] #ai-chat-panel{backdrop-filter:blur(26px) saturate(1.7);-webkit-backdrop-filter:blur(26px) saturate(1.7)}' +
      '#ai-chat-btn:hover{opacity:1;transform:scale(1.05)}' +
      '#ai-chat-btn:active{cursor:grabbing;transform:scale(.96)}' +
      '#ai-chat-btn.pulse{animation:aiPulse 1.1s ease}' +
      '@keyframes aiPulse{0%{transform:scale(1)}30%{transform:scale(1.15) rotate(-4deg)}60%{transform:scale(.96)}100%{transform:scale(1)}}' +
      '#ai-chat-panel{animation:aiPanelIn .25s cubic-bezier(.2,1.2,.4,1)}' +
      '@keyframes aiPanelIn{from{opacity:0;transform:translateY(12px) scale(.94)}to{opacity:1;transform:none}}' +
      '#ai-chat-panel.min{height:52px!important;min-height:52px!important}' +
      '#ai-chat-panel.min #ai-chat-msgs,#ai-chat-panel.min #ai-chat-foot,#ai-chat-panel.min #ai-chat-typing,#ai-chat-panel.min #ai-chat-resize{display:none}' +
      '#ai-chat-head{background:var(--ai-head-bg);color:var(--ai-head-fg);padding:10px 12px;display:flex;justify-content:space-between;align-items:center;font-size:15px;cursor:move;user-select:none}' +
      '.ai-title{display:flex;align-items:center;gap:8px;font-weight:700}' +
      '.ai-dot{width:9px;height:9px;border-radius:50%;background:#3BE37A;box-shadow:0 0 0 0 rgba(59,227,122,.6);animation:aiDot 1.8s infinite}' +
      '@keyframes aiDot{0%{box-shadow:0 0 0 0 rgba(59,227,122,.6)}70%{box-shadow:0 0 0 8px rgba(59,227,122,0)}100%{box-shadow:0 0 0 0 rgba(59,227,122,0)}}' +
      '.ai-head-btns{display:flex;gap:4px}' +
      '.ai-head-btns button{background:transparent;border:none;color:var(--ai-head-fg);font-size:20px;line-height:1;cursor:pointer;width:28px;height:28px;border-radius:50%;opacity:.75;transition:background .15s,opacity .15s}' +
      '.ai-head-btns button:hover{opacity:1;background:rgba(128,128,128,.2)}' +
      '#ai-chat-msgs{flex:1;overflow-y:auto;padding:12px;display:flex;flex-direction:column;gap:10px;background:transparent;scroll-behavior:smooth}' +
      '.ai-msg{padding:9px 12px;border-radius:14px;max-width:86%;font-size:14px;line-height:1.45;word-wrap:break-word;animation:aiMsgIn .28s cubic-bezier(.2,1.2,.4,1)}' +
      '@keyframes aiMsgIn{from{opacity:0;transform:translateY(8px) scale(.97)}to{opacity:1;transform:none}}' +
      '.ai-msg.user{align-self:flex-end;background:var(--ai-msg-user-bg);color:var(--ai-msg-user-fg);border-bottom-right-radius:4px}' +
      '.ai-msg.bot{align-self:flex-start;background:var(--ai-msg-bg);border:1px solid var(--ai-msg-border);color:var(--ai-panel-fg);border-bottom-left-radius:4px;position:relative;padding-right:30px}' +
      '.ai-msg.bot .ai-speak{position:absolute;top:4px;right:4px;background:transparent;border:none;cursor:pointer;font-size:14px;opacity:.55;border-radius:50%;padding:2px;transition:opacity .15s,background .15s}' +
      '.ai-msg.bot .ai-speak:hover{opacity:1;background:rgba(128,128,128,.18)}' +
      '.ai-msg.err{align-self:center;background:#ffe0e0;color:#c00;font-size:12px;border:none}' +
      '#ai-chat-typing{display:flex;gap:4px;padding:6px 12px;align-items:center}' +
      '#ai-chat-typing span{width:7px;height:7px;border-radius:50%;background:var(--ai-panel-fg);opacity:.4;animation:aiTyping 1.2s infinite}' +
      '#ai-chat-typing span:nth-child(2){animation-delay:.15s}#ai-chat-typing span:nth-child(3){animation-delay:.3s}' +
      '@keyframes aiTyping{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-5px);opacity:1}}' +
      '#ai-chat-foot{display:flex;border-top:1px solid var(--ai-foot-border);background:var(--ai-input-bg);align-items:center}' +
      '#ai-chat-file{border:none;background:transparent;font-size:18px;padding:0 8px;cursor:pointer;color:var(--ai-panel-fg)}' +
      '#ai-chat-mic{border:none;background:transparent;font-size:18px;padding:0 8px;cursor:pointer;color:var(--ai-panel-fg)}' +
      '#ai-chat-mic.rec{color:#e53935;animation:aiRec .8s infinite}' +
      '@keyframes aiRec{50%{opacity:.4}}' +
      '#ai-chat-input{flex:1;border:none;padding:13px 8px;font-size:14px;outline:none;font-family:inherit;background:transparent;color:var(--ai-panel-fg)}' +
      '#ai-chat-input::placeholder{color:var(--ai-panel-fg);opacity:.5}' +
      '#ai-chat-send{border:none;background:var(--ai-msg-user-bg);color:var(--ai-msg-user-fg);font-size:18px;padding:0 18px;cursor:pointer;align-self:stretch;border-radius:0 0 var(--ai-panel-radius) 0;transition:filter .15s,transform .15s}' +
      '#ai-chat-send:hover{filter:brightness(1.06)}' +
      '#ai-chat-send:active{transform:scale(.94)}' +
      '#ai-chat-send:disabled{opacity:.4;cursor:wait}' +
      '#ai-chat-resize{position:absolute;right:0;bottom:0;width:18px;height:18px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 50%,var(--ai-resize) 50%,var(--ai-resize) 60%,transparent 60%,transparent 70%,var(--ai-resize) 70%,var(--ai-resize) 80%,transparent 80%);opacity:.7}' +
      '@media(max-width:480px){#ai-chat-panel{width:calc(100vw - 24px);right:12px;bottom:160px}}';
    document.head.appendChild(style);

    return { btn: btn, panel: panel };
  }

  function makeDraggable(btn) {
    var dragging = false, moved = false, sx = 0, sy = 0, sl = 0, st = 0;
    function apply(left, top) {
      var size = 68;
      left = Math.max(0, Math.min(window.innerWidth - size, left));
      top = Math.max(0, Math.min(window.innerHeight - size, top));
      btn.style.left = left + 'px'; btn.style.top = top + 'px';
      btn.style.right = 'auto'; btn.style.bottom = 'auto';
    }
    function save() {
      try { var r = btn.getBoundingClientRect(); localStorage.setItem(POS_KEY, JSON.stringify({ left: r.left, top: r.top })); } catch (e) {}
    }
    function restore() {
      try { var s = JSON.parse(localStorage.getItem(POS_KEY) || 'null'); if (s) apply(s.left, s.top); } catch (e) {}
    }
    btn.addEventListener('pointerdown', function (e) {
      dragging = true; moved = false; sx = e.clientX; sy = e.clientY;
      var r = btn.getBoundingClientRect(); sl = r.left; st = r.top;
      btn.setPointerCapture(e.pointerId); btn.style.cursor = 'grabbing';
    });
    btn.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
      apply(sl + dx, st + dy);
    });
    btn.addEventListener('pointerup', function () { if (!dragging) return; dragging = false; btn.style.cursor = 'grab'; if (moved) save(); });
    btn.addEventListener('pointercancel', function () { dragging = false; btn.style.cursor = 'grab'; });
    btn.addEventListener('click', function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    restore();
  }

  function makePanelInteractive(panel) {
    var head = panel.querySelector('#ai-chat-head');
    var dragging = false, sx = 0, sy = 0, sl = 0, st = 0;
    head.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button')) return;
      dragging = true; sx = e.clientX; sy = e.clientY;
      var r = panel.getBoundingClientRect(); sl = r.left; st = r.top;
      head.setPointerCapture(e.pointerId);
    });
    head.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      var r = panel.getBoundingClientRect();
      var left = Math.max(0, Math.min(window.innerWidth - r.width, sl + dx));
      var top = Math.max(0, Math.min(window.innerHeight - r.height, st + dy));
      panel.style.left = left + 'px'; panel.style.top = top + 'px';
      panel.style.right = 'auto'; panel.style.bottom = 'auto';
    });
    head.addEventListener('pointerup', function () {
      if (!dragging) return; dragging = false;
      try {
        var r = panel.getBoundingClientRect();
        localStorage.setItem(PANEL_POS_KEY, JSON.stringify({ left: r.left, top: r.top }));
      } catch (e) {}
    });

    var rz = panel.querySelector('#ai-chat-resize');
    var resizing = false, rsx = 0, rsy = 0, rsw = 0, rsh = 0;
    rz.addEventListener('pointerdown', function (e) {
      e.stopPropagation();
      resizing = true; rsx = e.clientX; rsy = e.clientY;
      var r = panel.getBoundingClientRect(); rsw = r.width; rsh = r.height;
      rz.setPointerCapture(e.pointerId);
    });
    rz.addEventListener('pointermove', function (e) {
      if (!resizing) return;
      var w = Math.max(260, Math.min(600, rsw + (e.clientX - rsx)));
      var h = Math.max(300, Math.min(window.innerHeight - 80, rsh + (e.clientY - rsy)));
      panel.style.width = w + 'px'; panel.style.height = h + 'px';
    });
    rz.addEventListener('pointerup', function () {
      if (!resizing) return; resizing = false;
      try { localStorage.setItem(SIZE_KEY, JSON.stringify({ w: panel.offsetWidth, h: panel.offsetHeight })); } catch (e) {}
    });

    try {
      var sz = JSON.parse(localStorage.getItem(SIZE_KEY) || 'null');
      if (sz) { panel.style.width = sz.w + 'px'; panel.style.height = sz.h + 'px'; }
      var ps = JSON.parse(localStorage.getItem(PANEL_POS_KEY) || 'null');
      if (ps) {
        panel.style.left = ps.left + 'px'; panel.style.top = ps.top + 'px';
        panel.style.right = 'auto'; panel.style.bottom = 'auto';
      }
    } catch (e) {}
  }

  function initChat() {
    var ui = createChatUI();
    makeDraggable(ui.btn);
    makePanelInteractive(ui.panel);

    var msgs = ui.panel.querySelector('#ai-chat-msgs');
    var input = ui.panel.querySelector('#ai-chat-input');
    var sendBtn = ui.panel.querySelector('#ai-chat-send');
    var closeBtn = ui.panel.querySelector('#ai-chat-close');
    var minBtn = ui.panel.querySelector('#ai-chat-min');
    var micBtn = ui.panel.querySelector('#ai-chat-mic');
    var fileBtn = ui.panel.querySelector('#ai-chat-file');
    var fileInput = ui.panel.querySelector('#ai-chat-file-input');
    var typing = ui.panel.querySelector('#ai-chat-typing');
    var busy = false;

    function addMsg(text, cls, speakable) {
      var el = document.createElement('div');
      el.className = 'ai-msg ' + cls;
      el.textContent = text;
      if (speakable) {
        var sp = document.createElement('button');
        sp.className = 'ai-speak'; sp.innerHTML = '🔊'; sp.title = 'Озвучить';
        sp.addEventListener('click', function () { speak(text); });
        el.appendChild(sp);
      }
      msgs.appendChild(el);
      msgs.scrollTop = msgs.scrollHeight;
    }

    function openPanel() {
      ui.panel.style.display = 'flex';
      ui.panel.classList.remove('min');
      setTimeout(function () { input.focus(); }, 50);
    }
    function closePanel() { ui.panel.style.display = 'none'; }

    ui.btn.addEventListener('click', function () {
      if (ui.panel.style.display === 'flex') closePanel();
      else openPanel();
    });
    closeBtn.addEventListener('click', closePanel);
    minBtn.addEventListener('click', function () { ui.panel.classList.toggle('min'); });

    var rec = createVoiceInput();
    if (!rec) micBtn.style.display = 'none';
    else {
      var recording = false;
      micBtn.addEventListener('click', function () {
        if (recording) { rec.stop(); return; }
        try { rec.start(); recording = true; micBtn.classList.add('rec'); }
        catch (e) { addMsg('Не удалось запустить голосовой ввод: ' + e.message, 'err'); }
      });
      rec.addEventListener('result', function (e) { input.value = e.results[0][0].transcript; input.focus(); });
      rec.addEventListener('end', function () { recording = false; micBtn.classList.remove('rec'); });
      rec.addEventListener('error', function (e) {
        recording = false; micBtn.classList.remove('rec');
        if (e.error !== 'no-speech' && e.error !== 'aborted') addMsg('Ошибка голоса: ' + e.error, 'err');
      });
    }

    if (isAdmin()) fileBtn.style.display = 'block';

    fileBtn.addEventListener('click', function () {
      if (!isAdmin()) { addMsg('Загрузка файлов доступна только администратору.', 'err'); return; }
      fileInput.click();
    });

    fileInput.addEventListener('change', async function (e) {
      var file = e.target.files[0];
      if (!file) return;
      fileInput.value = '';
      if (!isAdmin()) { addMsg('Загрузка файлов доступна только администратору.', 'err'); return; }

      addMsg('📎 Загружен файл: ' + file.name + ' (' + Math.round(file.size/1024) + ' КБ). Читаю...', 'user');

      try {
        var text = await readFile(file);
        if (!text || !text.trim()) { addMsg('Не удалось извлечь текст из файла.', 'err'); return; }
        var trimmed = text.trim().slice(0, 12000);
        addMsg('📄 Текст извлечён (' + trimmed.length + ' символов). Ставлю в очередь на обработку...', 'user');

        var item = { id: 'f' + Date.now() + Math.random().toString(36).slice(2,6), name: file.name, text: trimmed, status: 'queued', created: Date.now() };
        addToQueue(item);
        addMsg('Файл добавлен в очередь. Если ИИ сейчас недоступен (лимит), обработка начнётся автоматически, когда лимит восстановится.', 'bot');
      } catch (err) {
        addMsg('Ошибка чтения файла: ' + (err.message || err), 'err');
      }
    });

    // Обработка очереди
    startQueueProcessor(function (item, answer) {
      addMsg('✅ Файл «' + item.name + '» обработан. Результат:', 'bot');
      addMsg(answer, 'bot', true);
    });

    async function send() {
      if (busy) return;
      var text = input.value.trim();
      if (!text) return;

      var user = getUserData();
      if (!user.login) { addMsg('Сначала войди в профиль на сайте, чтобы пользоваться помощником.', 'err'); return; }

      addMsg(text, 'user');
      input.value = '';
      busy = true; sendBtn.disabled = true; typing.hidden = false;

      var ctx = getPageContext();
      var admin = isAdmin();
      var systemPrompt = admin
        ? 'Ты ИИ-помощник сайта «1С Квест» в режиме АДМИНИСТРАТОРА. Ты можешь давать правильные ответы на тесты, объяснять решения, помогать проходить игры, анализировать учебные материалы, составлять и редактировать тесты, задания и тексты уроков. Отвечай подробно, по делу, на русском языке.'
        : 'Ты учебный ИИ-помощник сайта «1С Квест» для УЧЕНИКА. ГЛАВНЫЕ ПРАВИЛА: 1) Ты НЕ решаешь за ученика тесты, контрольные вопросы и игры. Никогда не даёшь готовые ответы на вопросы тестов, не называешь правильные варианты, не проходишь игру вместо ученика. 2) Ты НЕ пишешь готовый код или готовое решение задания, если это практическая работа — вместо этого объясняешь тему и даёшь подсказку. 3) Ты объясняешь понятия, термины, принципы работы 1С, приводишь простые примеры, задаёшь наводящие вопросы. 4) Если ученик просит решить тест или игру — вежливо откажи и предложи объяснить соответствующую тему. 5) Отвечай кратко, понятно, на русском языке.';

      var contextNote = '';
      if (ctx.page === 'lesson' && ctx.lessonId) contextNote = '\n\nСейчас пользователь открыл урок с ID: ' + ctx.lessonId + '.';
      else if (ctx.page === 'play') contextNote = '\n\nСейчас пользователь проходит задание (тест/теория) по уроку ' + ctx.lessonId + ', режим: ' + (ctx.mode || 'неизвестно') + '.';
      else if (ctx.page === 'games') contextNote = '\n\nСейчас пользователь в разделе игр.';

      try {
        var resp = await fetch(API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + GROQ_KEY },
          body: JSON.stringify({
            model: MODEL,
            messages: [
              { role: 'system', content: systemPrompt + contextNote },
              { role: 'user', content: text }
            ],
            max_tokens: 700
          })
        });

        if (resp.status === 429) {
          typing.hidden = true;
          addMsg('Лимит ИИ исчерпан. Сообщение добавлено в очередь — ответ придёт автоматически, когда лимит восстановится.', 'err');
          // Кладём в очередь как текстовый запрос
          addToQueue({ id: 'm' + Date.now() + Math.random().toString(36).slice(2,6), name: 'Вопрос', text: text, prompt: systemPrompt + contextNote, status: 'queued', created: Date.now() });
          return;
        }

        var raw = await resp.text();
        var result;
        try { result = JSON.parse(raw); } catch (e) { typing.hidden = true; addMsg('Ошибка сервера: ' + raw.slice(0, 200), 'err'); return; }

        typing.hidden = true;
        if (result.choices && result.choices[0] && result.choices[0].message) {
          addMsg(result.choices[0].message.content, 'bot', true);
          if (ui.btn.style.display !== 'none') { ui.btn.classList.remove('pulse'); void ui.btn.offsetWidth; ui.btn.classList.add('pulse'); }
        } else if (result.error) {
          addMsg('Ошибка: ' + (result.error.message || JSON.stringify(result.error)), 'err');
        } else {
          addMsg('Не удалось получить ответ. Ответ сервера: ' + raw.slice(0, 200), 'err');
        }
      } catch (e) {
        typing.hidden = true;
        addMsg('Нет связи с ИИ. Проверь интернет.', 'err');
      } finally {
        busy = false; sendBtn.disabled = false; input.focus();
      }
    }

    sendBtn.addEventListener('click', send);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); send(); } });

    function updateVisibility() {
      if (isLoggedIn()) ui.btn.style.display = 'flex';
      else { ui.btn.style.display = 'none'; closePanel(); }
      if (isAdmin()) fileBtn.style.display = 'block';
      else fileBtn.style.display = 'none';
    }
    updateVisibility();
    window.addEventListener('storage', function (e) { if (e.key === 'r1c_db') updateVisibility(); });
    setInterval(updateVisibility, 2000);
  }

  // Экспорт для админ-панели
  window.R1CAIQueue = {
    getQueue: getQueue,
    saveQueue: saveQueue,
    addToQueue: addToQueue,
    removeFromQueue: removeFromQueue,
    updateQueueItem: updateQueueItem,
    processQueueItem: processQueueItem,
    isAdmin: isAdmin
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initChat);
  else initChat();
})();
