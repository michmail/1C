/* =====================================================
   Эмулятор 1С — логика + Контекстные меню (ПКМ).
   Загружается в trainer.html.
   ===================================================== */
(function(){
const $ = s => document.querySelector(s);
const LS = {
  get(k,d){ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):d }catch(e){ return d } },
  set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)) }catch(e){} }
};

/* ---------- ИКОНКИ И МЕНЮ ---------- */
const MENUS = {
  'Файл':[['Новый...','Ctrl+N','📄'],['Открыть...','Ctrl+O','📂'],['Закрыть'],['-'],['Сохранить','Ctrl+S','💾'],['Сохранить как...'],['-'],['Печать...','Ctrl+P','🖨️'],['Параметры страницы...'],['-'],['Выход']],
  'Правка':[['Отменить','Ctrl+Z','↩️'],['Вернуть','Ctrl+Y','↪️'],['-'],['Вырезать','Ctrl+X','✂️'],['Копировать','Ctrl+C','📋'],['Вставить','Ctrl+V','📌'],['-'],['Выделить все','Ctrl+A'],['-'],['Найти...','Ctrl+F','🔍'],['Заменить...','Ctrl+H'],['-'],['Свойства','Alt+Enter','⚙️']],
  'Конфигурация':[['Открыть конфигурацию'],['Закрыть конфигурацию'],['Сохранить конфигурацию'],['Обновить конфигурацию базы данных','F7','⚡'],['-'],['Конфигурация базы данных ▸'],['Расширения конфигурации ▸'],['-'],['Выгрузить конфигурацию в файлы...','','📤'],['Загрузить конфигурацию из файлов...','','📥'],['-'],['Проверка модулей','','✅'],['Проверка конфигурации...'],['-'],['Окно конфигурации','Ctrl+Shift+C']],
  'Отладка':[['Начать отладку','F5','▶️'],['Начало отладки ▸'],['-'],['Остановка по ошибке...','','🛑'],['Подключение...'],['-'],['Удалить все точки останова'],['Отключить все точки останова'],['Список точек останова...','Alt+F9','📍']],
  'Администрирование':[['Пользователи','','👥'],['Активные пользователи','','🟢'],['Журнал регистрации','','📜'],['-'],['Выгрузить информационную базу...','','📤'],['Загрузить информационную базу...','','📥'],['-'],['Тестирование и исправление...','','🔧'],['Параметры информационной базы...']],
  'Сервис':[['1С:Предприятие','Ctrl+F5','🚀'],['-'],['Калькулятор','Ctrl+F2','🧮'],['Календарь','','📅'],['Шаблоны текста','Ctrl+Shift+T','📝'],['-'],['Настройка...'],['Параметры...']],
  'Окна':[['Новое окно'],['Горизонтально разделить окно'],['Вертикально разделить окно'],['-'],['Закрыть'],['Закрыть все'],['-'],['Служебные окна ▸'],['-'],['Переместиться назад','Ctrl+Tab'],['Окна...']],
  'Справка':[['Справка','F1','❓'],['Содержание справки','Shift+F1'],['-'],['Синтакс-помощник','Ctrl+Shift+F1','📖'],['-'],['О программе...','','ℹ️']]
};

/* ---------- ДЕРЕВО КОНФИГУРАЦИИ ---------- */
const TREE = [
  {id:'common', name:'Общие', icon:'📁', children:['Подсистемы','Общие модули','Параметры сеанса','Роли','Общие реквизиты','Планы обмена','Критерии отбора','Подписки на события','Регламентные задания','Боты','Функциональные опции','Определяемые типы','Хранилища настроек','Общие команды','Общие формы','Общие макеты','Общие картинки','XDTO-пакеты','Web-сервисы','HTTP-сервисы','WS-ссылки','Сервисы интеграции','Цвета палитры','Стили','Языки']},
  {id:'const', name:'Константы', icon:'🔒', children:[]},
  {id:'catalogs', name:'Справочники', icon:'📒', children:[]},
  {id:'docs', name:'Документы', icon:'📄', children:[]},
  {id:'journals', name:'Журналы документов', icon:'📚', children:[]},
  {id:'enums', name:'Перечисления', icon:'🔤', children:[]},
  {id:'reports', name:'Отчёты', icon:'📊', children:[]},
  {id:'processors', name:'Обработки', icon:'⚙️', children:[]},
  {id:'charcs', name:'Планы видов характеристик', icon:'📁', children:[]},
  {id:'accounts', name:'Планы счетов', icon:'📁', children:[]},
  {id:'calc', name:'Планы видов расчёта', icon:'📁', children:[]},
  {id:'regInfo', name:'Регистры сведений', icon:'📋', children:[]},
  {id:'regAccum', name:'Регистры накопления', icon:'📈', children:[]},
  {id:'regAccount', name:'Регистры бухгалтерии', icon:'📁', children:[]},
  {id:'regCalc', name:'Регистры расчёта', icon:'📁', children:[]},
  {id:'business', name:'Бизнес-процессы', icon:'🔄', children:[]},
  {id:'tasks', name:'Задачи', icon:'✅', children:[]},
  {id:'ext', name:'Внешние источники данных', icon:'🔌', children:[]}
];

/* ---------- СОСТОЯНИЕ ---------- */
let MODE = 'config';
let config = LS.get('r1c_trainer_config', {name:'Учебная база', objects:[], documents:[], records:{}, registers:{}, enums:{}});
if(!config.registers) config.registers={};
if(!config.enums) config.enums={};
function saveCfg(){ LS.set('r1c_trainer_config', config); }

let selObj = null, tab = 'main', openMenu = null;
let treeOpen = {};
let epTab = null;

/* ---------- КОНТЕКСТНОЕ МЕНЮ (ПКМ) ---------- */
let ctxMenu = null;

function showContextMenu(e, commands){
  e.preventDefault();
  e.stopPropagation();
  hideContextMenu();

  // Фильтруем невалидные команды
  const items = commands.filter(Boolean);
  if(items.length === 0) return;

  ctxMenu = document.createElement('div');
  ctxMenu.className = 'context-menu-1c';
  
  let html = '';
  items.forEach((it, idx) => {
    if(it === '-') {
      html += `<div class="ctx-sep"></div>`;
    } else {
      const icon = it.icon ? `<span class="ctx-icon">${it.icon}</span>` : '';
      const label = it.label || '';
      const shortcut = it.shortcut ? `<span class="ctx-shortcut">${it.shortcut}</span>` : '';
      const sub = it.submenu ? `<span class="ctx-arrow">▸</span>` : '';
      html += `<div class="ctx-item" data-ctx-idx="${idx}">${icon}<span class="ctx-label">${label}</span>${shortcut}${sub}</div>`;
    }
  });
  
  ctxMenu.innerHTML = html;
  document.body.appendChild(ctxMenu);

  // Позиционирование
  let x = e.clientX, y = e.clientY;
  const rect = ctxMenu.getBoundingClientRect();
  if(x + rect.width > window.innerWidth) x = window.innerWidth - rect.width - 5;
  if(y + rect.height > window.innerHeight) y = window.innerHeight - rect.height - 5;
  ctxMenu.style.left = x + 'px';
  ctxMenu.style.top = y + 'px';
  ctxMenu.style.display = 'block';

  // Обработчики
  ctxMenu.querySelectorAll('.ctx-item').forEach(el => {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const idx = parseInt(el.dataset.ctxIdx);
      const cmd = items[idx];
      if(cmd && cmd.action) {
        hideContextMenu();
        cmd.action();
      }
    });
    el.addEventListener('mouseenter', ()=>{
      // Поддержка подменю (упрощённая)
      if(items[parseInt(el.dataset.ctxIdx)].submenu) {
        // В реальной 1С подменю, но для простоты сделаем заглушку
      }
    });
  });

  setTimeout(() => {
    document.addEventListener('click', hideContextMenu, {once:true});
    document.addEventListener('contextmenu', hideContextMenu, {once:true});
  }, 10);
}

function hideContextMenu(){
  if(ctxMenu) { ctxMenu.remove(); ctxMenu = null; }
}

/* ---------- ДЕЙСТВИЯ ДЛЯ КОНТЕКСТНОГО МЕНЮ ---------- */
function cmdCreate(folder){
  const name = prompt('Имя нового объекта:');
  if(!name) return;
  if(config.objects.some(o=>o.name===name)){ alert('Объект с таким именем уже есть'); return; }
  const map = {catalogs:'Справочник',docs:'Документ',reports:'Отчёт',enums:'Перечисление',const:'Константа',regAccum:'Регистр накопления',regInfo:'Регистр сведений',journals:'Журнал'};
  const type = map[folder] || 'Справочник';
  const o = {id:'o'+Date.now(), name, type, folder: folder || 'catalogs', synonym:name, attributes:[], module:''};
  config.objects.push(o); saveCfg(); selObj=o.id; tab='main'; renderAll();
}

function cmdRename(objId){
  const o = config.objects.find(x=>x.id===objId);
  if(!o) return;
  const name = prompt('Новое имя:', o.name);
  if(name && name !== o.name) {
    if(config.objects.some(x=>x.name===name)){ alert('Такое имя уже есть'); return; }
    o.name = name;
    saveCfg(); renderAll();
  }
}

function cmdDelete(objId){
  const o = config.objects.find(x=>x.id===objId);
  if(!o) return;
  if(confirm('Удалить объект «'+o.name+'»?')){
    config.objects = config.objects.filter(x=>x.id!==objId);
    delete config.records[objId];
    config.documents = (config.documents||[]).filter(d=>d.typeId!==objId);
    saveCfg(); selObj=null; renderAll();
  }
}

function cmdProperties(objId){
  if(!objId) return;
  selObj = objId; tab='main'; renderAll();
}

function cmdUpdate(){
  renderTree(); renderBody();
}

function cmdNewRecord(objId){
  const name = prompt('Наименование элемента:'); if(!name) return;
  const code = prompt('Код:','')||'';
  config.records[objId] = config.records[objId] || [];
  config.records[objId].push({name, code});
  saveCfg(); renderTree(); renderBody();
}

function cmdEditRecord(objId, idx){
  const row = config.records[objId]?.[idx];
  if(!row) return;
  const name = prompt('Наименование:', row.name);
  if(name === null) return;
  const code = prompt('Код:', row.code || '');
  row.name = name; row.code = code;
  saveCfg(); renderTree(); renderBody();
}

function cmdDeleteRecord(objId, idx){
  if(!confirm('Удалить элемент?')) return;
  config.records[objId].splice(idx, 1);
  saveCfg(); renderTree(); renderBody();
}

function cmdNewDoc(objId){
  const o = config.objects.find(x=>x.id===objId);
  config.documents = config.documents || [];
  config.documents.push({typeId:objId, typeName:o?.name||'', number:String(config.documents.length+1).padStart(4,'0'), date:new Date().toISOString().slice(0,10), posted:false});
  saveCfg(); renderTree(); renderBody();
}

function cmdDeleteDoc(idx){
  if(!confirm('Удалить документ?')) return;
  config.documents.splice(idx, 1);
  saveCfg(); renderTree(); renderBody();
}

/* ---------- ИНИЦИАЛИЗАЦИЯ ---------- */
function init(){
  renderMenu(); renderToolbar(); renderTree(); renderTabs(); renderBody(); bindGlobal();
}
function bindGlobal(){
  document.addEventListener('click', e=>{
    if(openMenu && !e.target.closest('.menu')){ openMenu=null; renderMenu(); }
    // Клик вне контекстного меню тоже его закрывает
    if(ctxMenu && !e.target.closest('.context-menu-1c')) hideContextMenu();
  });
}

/* ---------- МЕНЮ ---------- */
function renderMenu(){
  const m = $('#menu');
  m.innerHTML = Object.keys(MENUS).map(k=>{
    const dd = MENUS[k].map(it=>{
      if(it[0]==='-') return `<div class="sep"></div>`;
      const icon = it[2]||'';
      return `<div>${icon} ${it[0]}${it[1]?`<span class="sh">${it[1]}</span>`:''}</div>`;
    }).join('');
    return `<span class="${openMenu===k?'open':''}" data-menu="${k}">${k}<div class="dropdown">${dd}</div></span>`;
  }).join('');
  m.querySelectorAll('[data-menu]').forEach(el=>{
    el.onclick = ev=>{ ev.stopPropagation(); const k=el.dataset.menu; openMenu=(openMenu===k)?null:k; renderMenu(); };
  });
}

/* ---------- ПАНЕЛЬ ИНСТРУМЕНТОВ ---------- */
function renderToolbar(){
  const t = $('#toolbar');
  const items = [
    {ic:'📄', title:'Новый'}, {ic:'📂', title:'Открыть'}, {ic:'💾', title:'Сохранить'}, {div:1},
    {ic:'✂️', title:'Вырезать'}, {ic:'📋', title:'Копировать'}, {ic:'📌', title:'Вставить'}, {div:1},
    {ic:'🔄', title:'Обновить', act:()=>{ renderTree(); renderBody(); }},
    {ic:'⚡', title:'Обновить конфигурацию БД', act:()=>{ alert('Конфигурация БД обновлена'); }},
    {ic:'✅', title:'Проверить модуль', act:()=>{ alert('Синтаксических ошибок не обнаружено'); }},
    {ic:'🚀', title:'Начать отладку F5', act:()=>{ switchMode('enterprise'); }}
  ];
  t.innerHTML = items.map((it,i)=>{
    if(it.div) return `<span class="div"></span>`;
    return `<span class="t" data-tool="${i}" title="${it.title}">${it.ic}</span>`;
  }).join('') + `<input class="search" placeholder="🔍 Поиск (Ctrl+Alt+M)">`;
  t.querySelectorAll('[data-tool]').forEach(el=>{
    const it = items[+el.dataset.tool];
    if(it.act) el.onclick = it.act;
  });
}

/* ---------- РЕЖИМЫ ---------- */
function switchMode(m){ MODE = m; selObj = null; epTab = null; renderAll(); }
function renderAll(){ renderMenu(); renderToolbar(); renderTree(); renderTabs(); renderBody(); }

/* ---------- ДЕРЕВО ---------- */
function renderTree(){
  const tree = $('#tree');
  if(MODE==='enterprise'){
    $('#sideTitle').textContent='Разделы';
    $('#winTitle').textContent='1С:Предприятие - '+(config.name||'Учебная база');
    tree.innerHTML = `
      <div class="node l1 ${!epTab?'sel':''}" data-ep=""><span class="ic">🏠</span>Главное</div>
      ${config.objects.filter(o=>o.folder==='catalogs').map(o=>`<div class="node l1 ${epTab===o.id?'sel':''}" data-ep="${o.id}"><span class="ic">📒</span>${esc(o.name)}</div>`).join('')}
      ${config.objects.filter(o=>o.folder==='docs').map(o=>`<div class="node l1 ${epTab===o.id?'sel':''}" data-ep="${o.id}"><span class="ic">📄</span>${esc(o.name)}</div>`).join('')}
      ${config.objects.filter(o=>o.folder==='reports').map(o=>`<div class="node l1 ${epTab===o.id?'sel':''}" data-ep="${o.id}"><span class="ic">📊</span>${esc(o.name)}</div>`).join('')}
      <div class="node l1" data-mode-switch="config" style="margin-top:12px;color:#804000"><span class="ic">⚙️</span>Конфигуратор</div>
    `;
    tree.querySelectorAll('[data-ep]').forEach(el=>{
      el.onclick=()=>{ epTab=el.dataset.ep||null; renderTree(); renderTabs(); renderBody(); };
      el.oncontextmenu = (e) => {
        const objId = el.dataset.ep;
        if(!objId) {
          showContextMenu(e, [
            {label:'Обновить', icon:'🔄', action: ()=>renderTree()},
            {label:'Свойства', icon:'⚙️', action: ()=>{ alert('Свойства базы'); }}
          ]);
          return;
        }
        const o = config.objects.find(x=>x.id===objId);
        if(!o) return;
        let cmds = [
          {label:'Открыть', icon:'📂', action: ()=>{ epTab=objId; renderTree(); renderBody(); }},
          {label:'Свойства', icon:'⚙️', action: ()=>cmdProperties(objId)},
          '-',
          {label:'Обновить', icon:'🔄', action: cmdUpdate}
        ];
        if(o.folder==='catalogs' || o.folder==='docs'){
          cmds.unshift({label: o.folder==='catalogs'?'Создать элемент':'Создать документ', icon:'➕', action: ()=>{
            if(o.folder==='catalogs') cmdNewRecord(objId);
            else cmdNewDoc(objId);
          }});
        }
        showContextMenu(e, cmds);
      };
    });
    tree.querySelector('[data-mode-switch]')?.addEventListener('click',()=>switchMode('config'));
    return;
  }
  
  $('#sideTitle').textContent='Конфигурация';
  $('#winTitle').textContent='Конфигуратор - Конфигурация';
  const q = ($('#treeSearch')?.value||'').toLowerCase();
  const html = [`<div class="node root"><span class="arr">▾</span><span class="ic">📦</span>Конфигурация</div>`];
  TREE.forEach(t=>{
    const open = treeOpen[t.id]!==false;
    const objs = config.objects.filter(o=>o.folder===t.id && (!q || o.name.toLowerCase().includes(q)));
    html.push(`<div class="node l1 ${selObj==='F:'+t.id?'sel':''}" data-folder="${t.id}"><span class="arr">${open?'▾':'▸'}</span><span class="ic">${t.icon}</span>${esc(t.name)}<span class="cnt">${objs.length||''}</span></div>`);
    if(open){
      (t.children||[]).forEach(c=>{ if(!q||c.toLowerCase().includes(q)) html.push(`<div class="node l2" style="color:#606060"><span class="ic">📄</span>${esc(c)}</div>`); });
      objs.forEach(o=>{
        const ic = t.id==='catalogs'?'📒':t.id==='docs'?'📄':t.id==='enums'?'🔤':t.id==='reports'?'📊':t.id==='regAccum'?'📈':t.id==='regInfo'?'📋':t.id==='const'?'🔒':'📦';
        html.push(`<div class="node l2 ${selObj===o.id?'sel':''}" data-obj="${o.id}"><span class="ic">${ic}</span>${esc(o.name)}</div>`);
      });
    }
  });
  html.push(`<div class="node l1" data-mode-switch="enterprise" style="margin-top:8px;color:#804000"><span class="ic">🚀</span>1С:Предприятие</div>`);
  tree.innerHTML = html.join('');
  
  // Обработчики на папки
  tree.querySelectorAll('[data-folder]').forEach(el=>{
    el.onclick=()=>{ treeOpen[el.dataset.folder]=treeOpen[el.dataset.folder]===false; renderTree(); };
    el.oncontextmenu = (e) => {
      const folderId = el.dataset.folder;
      const folderName = TREE.find(t=>t.id===folderId)?.name || folderId;
      showContextMenu(e, [
        {label: `Добавить в «${folderName}»`, icon:'➕', action: ()=>cmdCreate(folderId)},
        {label:'Обновить', icon:'🔄', action: cmdUpdate},
        '-',
        {label:'Свойства папки', icon:'⚙️', action: ()=>{ alert('Свойства папки: '+folderName); }}
      ]);
    };
  });

  // Обработчики на объекты
  tree.querySelectorAll('[data-obj]').forEach(el=>{
    el.onclick=()=>{ selObj=el.dataset.obj; tab='main'; renderTree(); renderTabs(); renderBody(); };
    el.oncontextmenu = (e) => {
      const objId = el.dataset.obj;
      const o = config.objects.find(x=>x.id===objId);
      if(!o) return;
      showContextMenu(e, [
        {label:'Открыть', icon:'📂', action: ()=>{ selObj=objId; tab='main'; renderAll(); }},
        {label:'Свойства', icon:'⚙️', action: ()=>cmdProperties(objId)},
        '-',
        {label:'Переименовать', icon:'✏️', action: ()=>cmdRename(objId)},
        {label:'Удалить', icon:'🗑️', action: ()=>cmdDelete(objId)},
        '-',
        {label:'Обновить', icon:'🔄', action: cmdUpdate}
      ]);
    };
  });
  
  tree.querySelector('[data-mode-switch]')?.addEventListener('click',()=>switchMode('enterprise'));
}

/* ---------- ВКЛАДКИ ---------- */
function renderTabs(){
  const tabs = $('#tabs');
  if(MODE==='enterprise'){ tabs.innerHTML=''; return; }
  const o = config.objects.find(x=>x.id===selObj);
  if(!o){ tabs.innerHTML=`<div class="tab on">Конфигурация</div>`; return; }
  const list = ['main','data','movements','forms','rights','module'];
  const labels = {main:'📝 Основные', data:'📊 Данные', movements:'📈 Движения', forms:'🖼️ Формы', rights:'🔐 Права', module:'💻 Модули'};
  tabs.innerHTML = list.map(t=>`<div class="tab ${tab===t?'on':''}" data-tab="${t}">${labels[t]}</div>`).join('');
  tabs.querySelectorAll('[data-tab]').forEach(el=>{
    el.onclick=()=>{ tab=el.dataset.tab; renderTabs(); renderBody(); };
    el.oncontextmenu = (e) => {
      showContextMenu(e, [
        {label:'Закрыть вкладку', icon:'❌', action: ()=>{ tab='main'; renderTabs(); renderBody(); }},
        {label:'Закрыть все', icon:'❌', action: ()=>{ selObj=null; renderAll(); }},
        '-',
        {label:'Обновить', icon:'🔄', action: cmdUpdate}
      ]);
    };
  });
}

/* ---------- ТЕЛО ---------- */
function renderBody(){
  const b = $('#tabbody');
  if(MODE==='enterprise'){ b.innerHTML = epBody(); bindEp(); return; }
  const o = config.objects.find(x=>x.id===selObj);
  if(!o){
    b.innerHTML = `<div class="empty"><div class="big">📦</div><div>Выберите объект в дереве конфигурации слева</div><button class="sbtn pri" data-new-obj>➕ Добавить объект</button></div>`;
    b.querySelector('[data-new-obj]')?.addEventListener('click', ()=>cmdCreate('catalogs'));
    return;
  }
  if(tab==='main'){
    b.innerHTML = `<div class="grp">${esc(o.name)} — ${esc(o.type)}</div>
      <div class="props">
        <label>Имя:</label><input id="fName" value="${esc(o.name)}">
        <label>Синоним:</label><input id="fSyn" value="${esc(o.synonym||o.name)}">
        <label>Тип:</label><select id="fType">${['Справочник','Документ','Отчёт','Обработка','Регистр накопления','Регистр сведений','Перечисление','Константа','Журнал'].map(t=>`<option ${o.type===t?'selected':''}>${t}</option>`).join('')}</select>
        <label>Папка:</label><select id="fFolder">${TREE.map(t=>`<option value="${t.id}" ${o.folder===t.id?'selected':''}>${t.name}</option>`).join('')}</select>
        <label>Комментарий:</label><input id="fCom" value="${esc(o.comment||'')}">
      </div>
      <div class="actions">
        <button class="sbtn pri" data-save>💾 Записать</button>
        <button class="sbtn red" data-del>🗑️ Удалить</button>
      </div>`;
    b.querySelector('[data-save]').onclick = ()=>saveObj(o);
    b.querySelector('[data-del]').onclick = ()=>cmdDelete(o.id);
  } else if(tab==='data'){
    const attrs = (o.attributes||[]).map(a=>a.name).join(', ');
    let html = `<div class="grp">Реквизиты</div>
      <div class="props"><label>Реквизиты (через запятую):</label><input id="fAttrs" value="${esc(attrs)}"></div>
      <div class="actions"><button class="sbtn pri" data-saveattrs>💾 Записать</button></div>`;
    if(o.folder==='docs'){
      html += `<div class="grp">Табличная часть «СписокТоваров»</div>
        <table class="tbl"><thead><tr><th>Реквизит</th><th>Тип</th></tr></thead><tbody>
          <tr><td>Товар</td><td>СправочникСсылка.Товары</td></tr>
          <tr><td>Количество</td><td>Число</td></tr>
        </tbody></table>`;
    }
    if(o.folder==='regAccum'||o.folder==='regInfo'){
      html += `<div class="grp">Измерения и ресурсы</div>
        <table class="tbl"><thead><tr><th>Поле</th><th>Тип</th><th>Роль</th></tr></thead><tbody>
          <tr><td>Товар</td><td>СправочникСсылка.Товары</td><td>Измерение</td></tr>
          <tr><td>Количество</td><td>Число</td><td>Ресурс</td></tr>
        </tbody></table>`;
    }
    if(o.folder==='enums'){
      const vals = config.enums[o.id]||['Значение1','Значение2'];
      html += `<div class="grp">Значения перечисления</div>
        <div class="props"><label>Значения (через запятую):</label><input id="fEnumVals" value="${esc(vals.join(', '))}"></div>
        <div class="actions"><button class="sbtn pri" data-saveenum>💾 Записать значения</button></div>`;
    }
    b.innerHTML = html;
    b.querySelector('[data-saveattrs]')?.addEventListener('click', ()=>{
      o.attributes = $('#fAttrs').value.split(',').map(s=>s.trim()).filter(Boolean).map(n=>({name:n,type:'Строка'}));
      saveCfg(); alert('✅ Реквизиты сохранены');
    });
    b.querySelector('[data-saveenum]')?.addEventListener('click', ()=>{
      config.enums[o.id] = $('#fEnumVals').value.split(',').map(s=>s.trim()).filter(Boolean);
      saveCfg(); alert('✅ Значения сохранены');
    });
  } else if(tab==='movements'){
    b.innerHTML = `<div class="grp">Движения документа</div>
      <div class="props">
        <label>Проведение:</label><select><option>Разрешить</option><option ${o.name==='Бронь'?'selected':''}>Запретить</option></select>
      </div>
      <div class="grp">Регистры накопления</div>
      <table class="tbl"><thead><tr><th>Регистр</th><th>Использовать</th></tr></thead><tbody>
        ${config.objects.filter(r=>r.folder==='regAccum').map(r=>`<tr><td>${esc(r.name)}</td><td><input type="checkbox" checked></td></tr>`).join('')||'<tr><td colspan="2">Нет регистров</td></tr>'}
      </tbody></table>
      <div class="actions"><button class="sbtn">⚙️ Конструктор движений</button></div>`;
  } else if(tab==='forms'){
    b.innerHTML = `<div class="grp">Формы</div><table class="tbl"><thead><tr><th>Форма</th><th>Тип</th></tr></thead><tbody>
      <tr><td>Форма элемента</td><td>Основная</td></tr>
      <tr><td>Форма списка</td><td>Основная</td></tr>
      <tr><td>Форма выбора</td><td>Вспомогательная</td></tr>
    </tbody></table>`;
  } else if(tab==='rights'){
    b.innerHTML = `<div class="grp">Права</div><table class="tbl"><thead><tr><th>Роль</th><th>Чтение</th><th>Запись</th></tr></thead><tbody>
      <tr><td>Полные права</td><td>✔</td><td>✔</td></tr>
      <tr><td>ТолькоПросмотр</td><td>✔</td><td>—</td></tr>
    </tbody></table>`;
  } else {
    b.innerHTML = `<div class="grp">Модуль объекта</div>
      <div class="props"><label></label><textarea id="fModule" placeholder="// Модуль объекта">${esc(o.module||'')}</textarea></div>
      <div class="actions"><button class="sbtn pri" data-savemod>💾 Записать</button><button class="sbtn" data-checkmod>✅ Проверить модуль</button></div>`;
    b.querySelector('[data-savemod]').onclick = ()=>{ o.module=$('#fModule').value; saveCfg(); alert('✅ Модуль сохранён'); };
    b.querySelector('[data-checkmod]').onclick = ()=>{ alert('✅ Синтаксических ошибок не обнаружено'); };
  }

  // Контекстное меню на пустых областях вкладок
  b.oncontextmenu = (e) => {
    if(e.target.closest('.props') || e.target.closest('.actions') || e.target.closest('.tbl')) return;
    showContextMenu(e, [
      {label:'Обновить', icon:'🔄', action: cmdUpdate},
      {label:'Свойства объекта', icon:'⚙️', action: ()=>cmdProperties(o.id)},
      '-',
      {label:'Закрыть', icon:'❌', action: ()=>{ selObj=null; renderAll(); }}
    ]);
  };
}

/* ---------- РЕЖИМ ПРЕДПРИЯТИЯ ---------- */
function epBody(){
  if(!epTab){
    return `<div class="grp">Главное</div>
      <div style="padding:20px;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px">
        ${config.objects.filter(o=>['catalogs','docs','reports'].includes(o.folder)).map(o=>{
          const ic = o.folder==='catalogs'?'📒':o.folder==='docs'?'📄':'📊';
          return `<div class="sbtn" style="padding:16px;text-align:center;cursor:pointer" data-ep-open="${o.id}"><div style="font-size:24px">${ic}</div>${esc(o.name)}</div>`;
        }).join('') || '<div class="empty">Нет объектов. Переключитесь в Конфигуратор и создайте объекты.</div>'}
      </div>`;
  }
  const o = config.objects.find(x=>x.id===epTab);
  if(!o) return `<div class="empty">Объект не найден</div>`;
  if(o.folder==='catalogs'){
    const rows = config.records[o.id]||[];
    return `<div class="grp">${esc(o.name)} — Список</div>
      <div class="actions"><button class="sbtn pri" data-add-rec="${o.id}">➕ Добавить</button></div>
      <table class="tbl"><thead><tr><th>Наименование</th><th>Код</th><th></th></tr></thead><tbody>
        ${rows.map((r,i)=>`<tr data-row-idx="${i}" data-row-obj="${o.id}"><td>${esc(r.name)}</td><td>${esc(r.code||'')}</td><td><button class="sbtn red" data-del-rec="${o.id}:${i}">✕</button></td></tr>`).join('') || '<tr><td colspan="3">Справочник пуст</td></tr>'}
      </tbody></table>`;
  }
  if(o.folder==='docs'){
    const docs = (config.documents||[]).filter(d=>d.typeId===o.id);
    return `<div class="grp">${esc(o.name)} — Документы</div>
      <div class="actions"><button class="sbtn pri" data-add-doc="${o.id}">➕ Создать</button></div>
      <table class="tbl"><thead><tr><th>Номер</th><th>Дата</th><th>Проведён</th><th>Действие</th></tr></thead><tbody>
        ${docs.map((d,i)=>`<tr data-doc-idx="${i}" data-doc-obj="${o.id}"><td>${esc(d.number)}</td><td>${esc(d.date)}</td><td>${d.posted?'✅':'—'}</td><td><button class="sbtn" data-post="${i}">${d.posted?'↩️ Отменить':'▶️ Провести'}</button></td></tr>`).join('') || '<tr><td colspan="4">Документов нет</td></tr>'}
      </tbody></table>`;
  }
  if(o.folder==='reports'){
    return `<div class="grp">${esc(o.name)} — Отчёт</div><div class="actions"><button class="sbtn pri">📊 Сформировать</button></div><div class="empty">Отчёт будет сформирован по данным регистров</div>`;
  }
  return `<div class="empty">Для этого типа пока нет формы</div>`;
}
function bindEp(){
  $('#tabbody').querySelectorAll('[data-ep-open]').forEach(el=>el.onclick=()=>{ epTab=el.dataset.epOpen; renderTree(); renderBody(); });
  $('#tabbody').querySelectorAll('[data-add-rec]').forEach(el=>el.onclick=()=>cmdNewRecord(el.dataset.addRec));
  $('#tabbody').querySelectorAll('[data-del-rec]').forEach(el=>el.onclick=()=>{const [id,i]=el.dataset.delRec.split(':'); cmdDeleteRecord(id, +i);});
  $('#tabbody').querySelectorAll('[data-add-doc]').forEach(el=>el.onclick=()=>cmdNewDoc(el.dataset.addDoc));
  $('#tabbody').querySelectorAll('[data-post]').forEach(el=>el.onclick=()=>{
    const i=+el.dataset.post;
    config.documents[i].posted = !config.documents[i].posted;
    saveCfg(); renderBody();
  });
  
  // ПКМ на элементах списков
  $('#tabbody').querySelectorAll('[data-row-idx]').forEach(el=>{
    el.oncontextmenu = (e) => {
      const idx = +el.dataset.rowIdx;
      const objId = el.dataset.rowObj;
      showContextMenu(e, [
        {label:'Открыть', icon:'📂', action: ()=>{ alert('Открытие элемента'); }},
        {label:'Изменить', icon:'✏️', action: ()=>cmdEditRecord(objId, idx)},
        {label:'Удалить', icon:'🗑️', action: ()=>cmdDeleteRecord(objId, idx)},
        '-',
        {label:'Обновить', icon:'🔄', action: cmdUpdate}
      ]);
    };
  });
  $('#tabbody').querySelectorAll('[data-doc-idx]').forEach(el=>{
    el.oncontextmenu = (e) => {
      const idx = +el.dataset.docIdx;
      showContextMenu(e, [
        {label:'Открыть', icon:'📂', action: ()=>{ alert('Открытие документа'); }},
        {label:'Провести/Отменить', icon:'▶️', action: ()=>{ config.documents[idx].posted = !config.documents[idx].posted; saveCfg(); renderBody(); }},
        {label:'Удалить', icon:'🗑️', action: ()=>cmdDeleteDoc(idx)},
        '-',
        {label:'Обновить', icon:'🔄', action: cmdUpdate}
      ]);
    };
  });

  // ПКМ на пустой области списка
  $('#tabbody').oncontextmenu = (e)=>{
    if(e.target.closest('tr') || e.target.closest('button')) return;
    const o = config.objects.find(x=>x.id===epTab);
    if(!o) return;
    let cmds = [{label:'Обновить', icon:'🔄', action: cmdUpdate}];
    if(o.folder==='catalogs') cmds.unshift({label:'Создать элемент', icon:'➕', action: ()=>cmdNewRecord(o.id)});
    if(o.folder==='docs') cmds.unshift({label:'Создать документ', icon:'➕', action: ()=>cmdNewDoc(o.id)});
    showContextMenu(e, cmds);
  };
}

/* ---------- CRUD ---------- */
function saveObj(o){
  o.name = $('#fName').value.trim()||o.name;
  o.synonym = $('#fSyn').value.trim()||o.name;
  o.type = $('#fType').value;
  o.folder = $('#fFolder').value;
  o.comment = $('#fCom').value;
  saveCfg(); alert('✅ Объект записан'); renderAll();
}
function esc(s){ return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

/* ---------- СТАРТ ---------- */
init();
})();
