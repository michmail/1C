(function(){
'use strict';
/* =====================================================================
   Эмулятор 1С:Предприятие 8.3 (учебный). Окно запуска, Конфигуратор,
   1С:Предприятие. Один файл логики для trainer.html.
   Состояние хранится в localStorage → 'r1c_trainer_config' (формат
   совместим с проверкой практики на сайте: objects, documents,
   records, registers, enums).
   ===================================================================== */
/* ───────────── утилиты ───────────── */
const $ = (s,r)=>(r||document).querySelector(s);
const $$ = (s,r)=>Array.prototype.slice.call((r||document).querySelectorAll(s));
const esc = s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS = {
  get(k,d){ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):d }catch(e){ return d } },
  set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)) }catch(e){} }
};
let _uid = Date.now();
const uid = p=>(p||'o')+(++_uid).toString(36);
const pad = (n,l)=>String(n).padStart(l||2,'0');
const later = (()=>{ const t={}; return (k,fn,ms)=>{ clearTimeout(t[k]); t[k]=setTimeout(fn,ms==null?350:ms) } })();
const N = s=>String(s||'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]/g,'');

/* ───────────── иконки (16×16) ───────────── */
const IC = {
  new:'<path d="M3.5 1.5h6l3 3v10h-9z" fill="#fff" stroke="#6b7280"/><path d="M9.5 1.5v3h3" fill="none" stroke="#6b7280"/>',
  open:'<path d="M1.5 4.5h4.5l1.5 1.5h7v7.5h-13z" fill="#f4c542" stroke="#a67c00"/>',
  save:'<path d="M2.5 2.5h9l2 2v9h-11z" fill="#4a7fc1" stroke="#27518a"/><rect x="4.5" y="2.5" width="6" height="4" fill="#e8eef8"/><rect x="4.5" y="9" width="7" height="4.5" fill="#fff"/>',
  cut:'<circle cx="4.5" cy="12" r="2" fill="none" stroke="#444"/><circle cx="11.5" cy="12" r="2" fill="none" stroke="#444"/><path d="M5.5 10.3L10 2M10.5 10.3L6 2" stroke="#444" fill="none"/>',
  copy:'<path d="M2.5 2.5h6v8h-6z" fill="#fff" stroke="#666"/><path d="M6.5 5.5h6v8h-6z" fill="#fff" stroke="#666"/>',
  paste:'<rect x="2.5" y="3.5" width="9" height="10" fill="#d8b36a" stroke="#8a6a2b"/><rect x="5" y="2" width="4" height="3" fill="#888"/><path d="M8 7.5h5.5v6H8z" fill="#fff" stroke="#666"/>',
  undo:'<path d="M5 6.5h5a3 3 0 010 6H6" fill="none" stroke="#3b6fb6" stroke-width="1.8"/><path d="M6.5 3L3 6.5 6.5 10" fill="none" stroke="#3b6fb6" stroke-width="1.8"/>',
  redo:'<path d="M11 6.5H6a3 3 0 000 6h4" fill="none" stroke="#3b6fb6" stroke-width="1.8"/><path d="M9.5 3L13 6.5 9.5 10" fill="none" stroke="#3b6fb6" stroke-width="1.8"/>',
  find:'<circle cx="6.5" cy="6.5" r="4" fill="#e8f2ff" stroke="#3b6fb6" stroke-width="1.5"/><path d="M9.5 9.5L14 14" stroke="#3b6fb6" stroke-width="2"/>',
  cfg:'<rect x="1.5" y="1.5" width="5.5" height="5.5" fill="#f2c200" stroke="#9a7a00"/><rect x="9" y="1.5" width="5.5" height="5.5" fill="#6fa8dc" stroke="#3d6a99"/><rect x="1.5" y="9" width="5.5" height="5.5" fill="#6fa8dc" stroke="#3d6a99"/><rect x="9" y="9" width="5.5" height="5.5" fill="#f2c200" stroke="#9a7a00"/>',
  props:'<rect x="2" y="2.5" width="12" height="11" fill="#fff" stroke="#6b7280"/><path d="M4 5.5h8M4 8h8M4 10.5h5" stroke="#3b6fb6"/>',
  upd:'<ellipse cx="7" cy="4" rx="5" ry="2" fill="#f2c200" stroke="#9a7a00"/><path d="M2 4v6c0 1.1 2.2 2 5 2s5-.9 5-2V4" fill="#f7d84a" stroke="#9a7a00"/><path d="M10 10.5l4 2.5-4 2.5z" fill="#2e9e44"/>',
  play:'<path d="M4 2.5l9 5.5-9 5.5z" fill="#2e9e44" stroke="#1d6e2e"/>',
  ent:'<path d="M4 2.5l9 5.5-9 5.5z" fill="#f7d84a" stroke="#9a7a00"/>',
  check:'<path d="M3.5 1.5h7l3 3v10h-10z" fill="#fff" stroke="#6b7280"/><path d="M5.5 9l2 2 4-5" fill="none" stroke="#2e9e44" stroke-width="2"/>',
  msg:'<path d="M2 3h12v8H8l-3 3v-3H2z" fill="#fff6c7" stroke="#a67c00"/>',
  help:'<circle cx="8" cy="8" r="6.5" fill="#4a7fc1" stroke="#27518a"/><path d="M6 6.2a2 2 0 114 0c0 1.4-2 1.5-2 3" fill="none" stroke="#fff" stroke-width="1.5"/><circle cx="8" cy="11.8" r=".9" fill="#fff"/>',
  /* типы объектов */
  common:'<rect x="2" y="2" width="12" height="12" rx="2" fill="#7aa7d9" stroke="#3d6a99"/><path d="M4.5 6h7M4.5 8.5h7M4.5 11h4" stroke="#fff"/>',
  const:'<rect x="2" y="2" width="12" height="12" rx="2" fill="#e3e3e3" stroke="#777"/><path d="M5 6.5h6M5 9.5h6" stroke="#444" stroke-width="1.6"/>',
  catalogs:'<rect x="2" y="2" width="12" height="12" fill="#fff" stroke="#3d6a99"/><path d="M2 9h12M6 5.5v8.5" stroke="#3d6a99"/><rect x="2" y="2" width="12" height="3.5" fill="#7aa7d9" stroke="#3d6a99"/>',
  docs:'<path d="M3.5 1.5h7l3 3v10h-10z" fill="#fff" stroke="#3d6a99"/><path d="M5.5 7h6M5.5 9.5h6M5.5 12h4" stroke="#3d6a99"/>',
  journals:'<path d="M2.5 3.5h7v10h-7z" fill="#fff" stroke="#3d6a99"/><path d="M6.5 1.5h7v10h-7z" fill="#fff" stroke="#3d6a99"/><path d="M8 5h4M8 7.5h4" stroke="#3d6a99"/>',
  enums:'<rect x="2" y="2" width="12" height="12" fill="#fff" stroke="#3d6a99"/><circle cx="5" cy="5.5" r="1" fill="#2e9e44"/><circle cx="5" cy="8" r="1" fill="#2e9e44"/><circle cx="5" cy="10.5" r="1" fill="#2e9e44"/><path d="M7.5 5.5h5M7.5 8h5M7.5 10.5h5" stroke="#3d6a99"/>',
  reports:'<path d="M3.5 1.5h7l3 3v10h-10z" fill="#fff" stroke="#3d6a99"/><path d="M5.5 12V9M8 12V6.5M10.5 12V8" stroke="#e0832b" stroke-width="2"/>',
  processors:'<circle cx="8" cy="8" r="3" fill="none" stroke="#666" stroke-width="2"/><path d="M8 1.5v3M8 11.5v3M1.5 8h3M11.5 8h3M3.4 3.4l2 2M10.6 10.6l2 2M12.6 3.4l-2 2M5.4 10.6l-2 2" stroke="#666" stroke-width="1.6"/>',
  regInfo:'<rect x="2" y="2" width="12" height="12" fill="#fff" stroke="#b9770e"/><rect x="2" y="2" width="12" height="3.5" fill="#f2c94c" stroke="#b9770e"/><path d="M2 9h12M6 5.5v8.5M10 5.5v8.5" stroke="#e0a12b"/>',
  regAccum:'<rect x="2" y="2" width="12" height="12" fill="#fff" stroke="#b9770e"/><rect x="2" y="2" width="12" height="3.5" fill="#f2c94c" stroke="#b9770e"/><path d="M2 9h12M6 5.5v8.5" stroke="#e0a12b"/><path d="M11 8v5M8.5 10.5h5" stroke="#2e9e44" stroke-width="1.8"/>',
  other:'<path d="M1.5 3.5h5l1.5 1.5h6.5v8h-13z" fill="#dfe6ee" stroke="#7b8794"/>',
  folder:'<path d="M1.5 3.5h5l1.5 1.5h6.5v8h-13z" fill="#f4c542" stroke="#a67c00"/>',
  root:'<rect x="1.5" y="1.5" width="5.5" height="5.5" fill="#f2c200" stroke="#9a7a00"/><rect x="9" y="1.5" width="5.5" height="5.5" fill="#6fa8dc" stroke="#3d6a99"/><rect x="1.5" y="9" width="5.5" height="5.5" fill="#6fa8dc" stroke="#3d6a99"/><rect x="9" y="9" width="5.5" height="5.5" fill="#f2c200" stroke="#9a7a00"/>',
  attr:'<rect x="1.5" y="5.5" width="13" height="5" rx="2.5" fill="#7fa4c6" stroke="#4e7aa3"/>',
  dim:'<rect x="1.5" y="5.5" width="13" height="5" rx="2.5" fill="#e2b04a" stroke="#a87a1a"/>',
  res:'<rect x="1.5" y="5.5" width="13" height="5" rx="2.5" fill="#79b97f" stroke="#3d8a45"/>',
  tab:'<rect x="2" y="3" width="12" height="10" fill="#fff" stroke="#3d6a99"/><path d="M2 6.5h12M2 9.8h12M6.5 3v10" stroke="#3d6a99"/><rect x="2" y="3" width="12" height="3.5" fill="#bcd3ea" stroke="#3d6a99"/>',
  eval:'<rect x="3" y="3" width="10" height="10" rx="2" fill="#bfe3c6" stroke="#2e9e44"/>',
  minus:'<rect x="1.5" y="6.5" width="13" height="3" rx="1.5" fill="#8aa7c4" stroke="#5d7b9a"/>',
  /* кнопки списков */
  add:'<circle cx="8" cy="8" r="6.5" fill="#38a34a" stroke="#27782f"/><path d="M8 4.5v7M4.5 8h7" stroke="#fff" stroke-width="2"/>',
  tadd:'<rect x="1.5" y="4" width="10" height="9" fill="#fff" stroke="#3d6a99"/><path d="M1.5 7h10M1.5 10h10M5 4v9" stroke="#3d6a99"/><path d="M12 1.5v6M9 4.5h6" stroke="#2e9e44" stroke-width="2"/>',
  edit:'<path d="M3 13l1-3.2 7.2-7.2 2.2 2.2-7.2 7.2z" fill="#6bb36d" stroke="#2e7d32"/><path d="M3 13l1-3.2 2.2 2.2z" fill="#f7e3b0"/>',
  del:'<path d="M4 4l8 8M12 4l-8 8" stroke="#d32f2f" stroke-width="2.2"/>',
  up:'<path d="M8 2.5l5 5H9.8V13H6.2V7.5H3z" fill="#4f93d8" stroke="#2a67a8"/>',
  down:'<path d="M8 13.5l5-5H9.8V3H6.2v5.5H3z" fill="#4f93d8" stroke="#2a67a8"/>',
  sort:'<path d="M3 3h6M3 6h4M3 9h2" stroke="#666"/><path d="M12 3v9M9.5 9.5L12 12l2.5-2.5" fill="none" stroke="#3b6fb6" stroke-width="1.5"/>',
  /* Предприятие */
  elem:'<path d="M3.5 1.5h7l3 3v10h-10z" fill="#fff9d8" stroke="#a89a4c"/><path d="M5.5 7h6M5.5 9.5h6M5.5 12h4" stroke="#a89a4c"/>',
  docn:'<path d="M3 3h10v9H3z" fill="#fff" stroke="#6b7280"/><path d="M5 6h6M5 8.5h6" stroke="#6b7280"/>',
  docp:'<path d="M2.5 2.5h10v8h-10z" fill="#fff" stroke="#6b7280"/><path d="M4.5 5.5h6M4.5 7.5h6" stroke="#6b7280"/><path d="M7 11.5l2 2 5-5.5" fill="none" stroke="#2e9e44" stroke-width="2"/>',
  deleted:'<path d="M3.5 1.5h7l3 3v10h-10z" fill="#fff" stroke="#6b7280"/><circle cx="11" cy="11" r="4" fill="#fff" stroke="#d32f2f"/><path d="M9.2 9.2l3.6 3.6M12.8 9.2l-3.6 3.6" stroke="#d32f2f" stroke-width="1.4"/>',
  star:'<path d="M8 1.8l1.9 4 4.4.5-3.3 3 .9 4.3L8 11.4 4.1 13.6 5 9.3 1.7 6.3l4.4-.5z" fill="none" stroke="#9a9a9a" stroke-width="1.1"/>',
  link:'<path d="M7 9a2.5 2.5 0 003.5 0l2-2a2.5 2.5 0 00-3.5-3.5l-.8.8M9 7a2.5 2.5 0 00-3.5 0l-2 2A2.5 2.5 0 007 12.5l.8-.8" fill="none" stroke="#777" stroke-width="1.3"/>',
  kebab:'<circle cx="8" cy="3.5" r="1.3" fill="#777"/><circle cx="8" cy="8" r="1.3" fill="#777"/><circle cx="8" cy="12.5" r="1.3" fill="#777"/>',
  back:'<path d="M9.5 3L4.5 8l5 5M5 8h8" fill="none" stroke="#888" stroke-width="1.8"/>',
  fwd:'<path d="M6.5 3L11.5 8l-5 5M11 8H3" fill="none" stroke="#888" stroke-width="1.8"/>',
  close:'<path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="#666" stroke-width="1.4"/>',
  burger:'<path d="M2 4h12M2 8h12M2 12h12" stroke="#555" stroke-width="1.8"/>',
  srch:'<circle cx="6.5" cy="6.5" r="4" fill="none" stroke="#2a67a8" stroke-width="1.6"/><path d="M9.5 9.5L14 14" stroke="#2a67a8" stroke-width="2"/>',
  cal:'<rect x="2" y="3" width="12" height="11" fill="#fff" stroke="#6b7280"/><rect x="2" y="3" width="12" height="3" fill="#d85a4a"/><path d="M5 8.5h2M9 8.5h2M5 11h2M9 11h2" stroke="#6b7280"/>',
  user:'<circle cx="8" cy="5.5" r="3" fill="#8aa7c4"/><path d="M2.5 14c0-3 2.5-4.5 5.5-4.5s5.5 1.5 5.5 4.5z" fill="#8aa7c4"/>',
  plusg:'<circle cx="8" cy="8" r="6.5" fill="#38a34a"/><path d="M8 4.5v7M4.5 8h7" stroke="#fff" stroke-width="2"/>',
  refresh:'<path d="M13 8a5 5 0 11-1.6-3.7" fill="none" stroke="#2e9e44" stroke-width="2"/><path d="M13.5 2v4h-4" fill="#2e9e44" stroke="#2e9e44"/>',
  post:'<path d="M3 2.5h8v8H3z" fill="#fff" stroke="#6b7280"/><path d="M5 5h4M5 7h4" stroke="#6b7280"/><path d="M8 10.5l3 3 4-4.5" fill="none" stroke="#2e9e44" stroke-width="2"/>',
  unpost:'<path d="M3 2.5h8v8H3z" fill="#fff" stroke="#6b7280"/><path d="M5 5h4M5 7h4" stroke="#6b7280"/><path d="M9 10l5 5M14 10l-5 5" stroke="#d32f2f" stroke-width="1.6"/>',
  run:'<path d="M4 2.5l9 5.5-9 5.5z" fill="#fff" stroke="#6b7280"/>',
  home:'<path d="M2 8l6-5.5L14 8M3.5 7v6.5h9V7" fill="none" stroke="#666" stroke-width="1.4"/>',
  sec_c:'<rect x="3" y="3" width="18" height="18" rx="3" fill="#f6efd2" stroke="#b5a46a"/><path d="M7 8h10M7 12h10M7 16h6" stroke="#8a7a3a" stroke-width="1.6"/>',
  min:'<path d="M3 8.5h10" stroke="#222" stroke-width="1.2"/>',
  max:'<rect x="3.5" y="3.5" width="9" height="9" fill="none" stroke="#222" stroke-width="1.2"/>',
  rest:'<path d="M5.5 3.5h7v7M3.5 5.5h7v7h-7z" fill="none" stroke="#222" stroke-width="1.1"/>',
  x:'<path d="M3.5 3.5l9 9M12.5 3.5l-9 9" stroke="#222" stroke-width="1.3"/>'
};
const ico = (n,s,c)=>`<svg class="ic${c?' '+c:''}" width="${s||16}" height="${s||16}" viewBox="0 0 16 16" aria-hidden="true">${IC[n]||IC.other}</svg>`;
const DI = {
  q:'<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#3e7bc4" stroke="#245592" stroke-width="1.5"/><path d="M11.5 12.5a4.5 4.5 0 119 0c0 3-4.5 3.2-4.5 6.5" fill="none" stroke="#fff" stroke-width="3"/><circle cx="16" cy="24" r="2" fill="#fff"/></svg>',
  i:'<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#3e7bc4" stroke="#245592" stroke-width="1.5"/><circle cx="16" cy="9" r="2.2" fill="#fff"/><path d="M16 14v10" stroke="#fff" stroke-width="3.4"/></svg>',
  w:'<svg width="32" height="32" viewBox="0 0 32 32"><path d="M16 3L30 28H2z" fill="#f4c20d" stroke="#a37c00" stroke-width="1.5" stroke-linejoin="round"/><path d="M16 11v8" stroke="#222" stroke-width="3"/><circle cx="16" cy="23.5" r="1.8" fill="#222"/></svg>',
  e:'<svg width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="#d9382f" stroke="#8f1d17" stroke-width="1.5"/><path d="M10.5 10.5l11 11M21.5 10.5l-11 11" stroke="#fff" stroke-width="3.4"/></svg>'
};

/* ───────────── справочники типов ───────────── */
const KINDS = {
  catalogs:{one:'Справочник', def:'Справочник', ref:'СправочникСсылка'},
  docs:{one:'Документ', def:'Документ', ref:'ДокументСсылка'},
  enums:{one:'Перечисление', def:'Перечисление', ref:'ПеречислениеСсылка'},
  reports:{one:'Отчет', def:'Отчет'},
  processors:{one:'Обработка', def:'Обработка'},
  const:{one:'Константа', def:'Константа'},
  regInfo:{one:'Регистр сведений', def:'РегистрСведений'},
  regAccum:{one:'Регистр накопления', def:'РегистрНакопления'},
  journals:{one:'Журнал документов', def:'ЖурналДокументов'}
};
const TREE = [
  {id:'common', name:'Общие', children:['Подсистемы','Общие модули','Параметры сеанса','Роли','Общие реквизиты','Планы обмена','Критерии отбора','Подписки на события','Регламентные задания','Функциональные опции','Параметры функциональных опций','Определяемые типы','Хранилища настроек','Общие команды','Группы команд','Общие формы','Общие макеты','Общие картинки','XDTO-пакеты','Web-сервисы','HTTP-сервисы','WS-ссылки','Стили','Языки']},
  {id:'const', name:'Константы'},
  {id:'catalogs', name:'Справочники'},
  {id:'docs', name:'Документы'},
  {id:'journals', name:'Журналы документов'},
  {id:'enums', name:'Перечисления'},
  {id:'reports', name:'Отчеты'},
  {id:'processors', name:'Обработки'},
  {id:'charcs', name:'Планы видов характеристик'},
  {id:'accounts', name:'Планы счетов'},
  {id:'calc', name:'Планы видов расчета'},
  {id:'regInfo', name:'Регистры сведений'},
  {id:'regAccum', name:'Регистры накопления'},
  {id:'regAccount', name:'Регистры бухгалтерии'},
  {id:'regCalc', name:'Регистры расчета'},
  {id:'business', name:'Бизнес-процессы'},
  {id:'tasks', name:'Задачи'},
  {id:'ext', name:'Внешние источники данных'}
];
const BUILTIN_TYPES = ['Строка','Число','Дата','Булево','ХранилищеЗначения'];

/* ───────────── состояние ───────────── */
const KEY = 'r1c_trainer_config';
const BASES_KEY = 'r1c_trainer_bases';
const ACTIVE_BASE_KEY = 'r1c_trainer_active_base';
let config = LS.get(KEY,null) || {};
let baseRegistry = LS.get(BASES_KEY,null);
if(!Array.isArray(baseRegistry) || !baseRegistry.length){
  baseRegistry = [{id:'base_default',name:config.name||'Учебная база',data:JSON.parse(JSON.stringify(config)),updatedAt:new Date().toISOString()}];
  LS.set(BASES_KEY,baseRegistry);
}
let activeBaseId = LS.get(ACTIVE_BASE_KEY,baseRegistry[0].id);
if(!baseRegistry.some(b=>b.id===activeBaseId)) activeBaseId=baseRegistry[0].id;
const activeBase = baseRegistry.find(b=>b.id===activeBaseId);
if(activeBase && activeBase.data && typeof activeBase.data==='object') config=JSON.parse(JSON.stringify(activeBase.data));
let selectedBaseId = activeBaseId;
function snap(){ return JSON.parse(JSON.stringify({objects:config.objects,enums:config.enums})); }
function defTab(){ return [{name:'СписокТоваров',synonym:'Список товаров',attributes:[{name:'Товар',synonym:'Товар',type:'СправочникСсылка.Товары'},{name:'Количество',synonym:'Количество',type:'Число'}]}]; }
function normObj(o){
  o.attributes = o.attributes||[];
  o.attributes.forEach(a=>{ if(a.type==null) a.type='Строка'; if(a.synonym==null) a.synonym=synFromName(a.name); });
  o.module = o.module||'';
  o.comment = o.comment||'';
  if(o.synonym==null||o.synonym==='') o.synonym = synFromName(o.name);
  if(o.folder==='docs' && !o.tabulars) o.tabulars = defTab();
  if(o.folder==='catalogs' && !o.tabulars) o.tabulars = [];
  if(o.folder==='reports' && !o.tabulars) o.tabulars = [];
  if(o.folder==='processors' && !o.tabulars) o.tabulars = [];
  if((o.folder==='regAccum'||o.folder==='regInfo')){ o.dims=o.dims||[]; o.res=o.res||[]; }
  if(o.folder==='journals') o.cols=o.cols||[];
  if(o.folder==='const' && !o.vtype) o.vtype='Строка';
  if(o.folder==='enums') o.enumSyn = o.enumSyn||{};
}
function normCfg(){
  config.name = config.name||'Учебная база';
  config.objects = config.objects||[];
  config.documents = config.documents||[];
  config.records = config.records||{};
  config.registers = config.registers||{};
  config.enums = config.enums||{};
  config.objects.forEach(o=>{ if(!o.id) o.id=uid('o'); if(!o.folder) o.folder='catalogs'; normObj(o); });
  config.documents.forEach(d=>{ if(!d.id) d.id=uid('d'); d.vals=d.vals||{}; d.tabs=d.tabs||{}; });
  Object.keys(config.records).forEach(k=>config.records[k].forEach(r=>{ if(!r.id) r.id=uid('r'); r.vals=r.vals||{}; r.tabs=r.tabs||{}; }));
  if(!config.db) config.db = snap();
}
function save(){
  LS.set(KEY,config);
  let b=baseRegistry.find(x=>x.id===activeBaseId);
  if(!b){ b={id:activeBaseId,name:config.name||'Учебная база',data:{}}; baseRegistry.push(b); }
  b.name=config.name||b.name||'Учебная база';
  b.data=JSON.parse(JSON.stringify(config));
  b.updatedAt=new Date().toISOString();
  LS.set(BASES_KEY,baseRegistry);
  LS.set(ACTIVE_BASE_KEY,activeBaseId);
}
function freshBase(name){
  return {name:name||'Новая учебная база',objects:[],documents:[],records:{},registers:{},enums:{},db:{objects:[],enums:{}}};
}
function renderLauncherBases(){
  const list=$('.llist');
  if(!list) return;
  list.innerHTML=baseRegistry.map(b=>`<div class="lrow${b.id===selectedBaseId?' sel':''}" data-lrow="${esc(b.id)}"><div class="lic">${ico('root',32)}</div><div class="ltx"><b>${esc(b.name)}</b><span>${b.id===activeBaseId?'Текущая информационная база':'Локальная учебная база'}</span></div></div>`).join('');
}
async function activateBase(id){
  const next=baseRegistry.find(b=>b.id===id);
  if(!next) return false;
  if(id===activeBaseId){ selectedBaseId=id; renderLauncherBases(); return true; }
  if(S.front!=='launch'){ msg('Для переключения информационной базы сначала вернись в окно запуска.'); return false; }
  if(S.apps.cfg){ await closeApp('cfg'); if(S.apps.cfg) return false; }
  if(S.apps.ep){ await closeApp('ep'); if(S.apps.ep) return false; }
  const fresh=baseRegistry.find(b=>b.id===id);
  if(!fresh) return false;
  activeBaseId=id; selectedBaseId=id;
  config=JSON.parse(JSON.stringify(fresh.data||freshBase(fresh.name)));
  normCfg(); save(); updateTitles(); renderLauncherBases();
  return true;
}
async function addBase(){
  const name=await askText('Добавление информационной базы','Наименование новой базы','Новая учебная база');
  if(name==null) return;
  const clean=String(name).trim();
  if(!clean){ msg('Укажи наименование информационной базы.',{icon:'w'}); return; }
  const b={id:uid('base'),name:clean,data:freshBase(clean),updatedAt:new Date().toISOString()};
  baseRegistry.push(b); save();
  await activateBase(b.id);
  msg('Учебная база «'+clean+'» создана.');
}
async function renameBase(){
  const b=baseRegistry.find(x=>x.id===selectedBaseId); if(!b) return;
  const name=await askText('Переименование информационной базы','Новое наименование',b.name);
  if(name==null) return;
  const clean=String(name).trim();
  if(!clean){ msg('Наименование не может быть пустым.',{icon:'w'}); return; }
  b.name=clean;
  if(b.data && typeof b.data==='object') b.data.name=clean;
  if(b.id===activeBaseId){ config.name=clean; save(); updateTitles(); }
  else LS.set(BASES_KEY,baseRegistry);
  renderLauncherBases();
  msg('Информационная база переименована.');
}
async function duplicateBase(){
  const source=baseRegistry.find(x=>x.id===selectedBaseId); if(!source) return;
  const name=await askText('Копирование информационной базы','Наименование копии',source.name+' — копия');
  if(name==null) return;
  const clean=String(name).trim();
  if(!clean){ msg('Наименование не может быть пустым.',{icon:'w'}); return; }
  const data=JSON.parse(JSON.stringify(source.data||freshBase(source.name)));
  data.name=clean;
  const b={id:uid('base'),name:clean,data,updatedAt:new Date().toISOString()};
  baseRegistry.push(b); LS.set(BASES_KEY,baseRegistry);
  selectedBaseId=b.id; renderLauncherBases();
  msg('Создана копия базы «'+clean+'».');
}
async function deleteBase(){
  const b=baseRegistry.find(x=>x.id===selectedBaseId); if(!b) return;
  if(baseRegistry.length===1){ msg('Нельзя удалить последнюю информационную базу.'); return; }
  const answer=await ask('Удалить информационную базу «'+b.name+'»? Все сохранённые в ней учебные данные будут удалены.',{title:'Удаление информационной базы',icon:'w'});
  if(answer!==0) return;
  baseRegistry=baseRegistry.filter(x=>x.id!==b.id);
  if(b.id===activeBaseId){
    activeBaseId=baseRegistry[0].id;
    config=JSON.parse(JSON.stringify(baseRegistry[0].data||freshBase(baseRegistry[0].name)));
    normCfg(); save(); updateTitles();
  } else LS.set(BASES_KEY,baseRegistry);
  selectedBaseId=activeBaseId; renderLauncherBases();
  msg('Информационная база удалена.');
}
normCfg();

/* ───────────── портативная информационная база ───────────── */
function exportInfobase(){
  const payload={
    format:'1c-quest-infobase',
    version:1,
    name:config.name||'Учебная база',
    exportedAt:new Date().toISOString(),
    config:JSON.parse(JSON.stringify(config))
  };
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;
  a.download=(payload.name.replace(/[^\wА-Яа-яЁё.-]+/g,'_')||'Учебная база')+'.ibx.json';
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
  msg('Информационная база выгружена в файл «'+esc(a.download)+'».');
}
async function importInfobase(){
  const input=document.createElement('input');
  input.type='file';input.accept='.json,.ibx,.dt,application/json';
  input.style.display='none';document.body.appendChild(input);
  input.onchange=async()=>{
    const file=input.files&&input.files[0];input.remove();
    if(!file)return;
    try{
      const text=await file.text();
      let payload;
      try{payload=JSON.parse(text)}catch(e){
        if(/\.dt$/i.test(file.name)){
          throw new Error('Настоящий DT-файл выгрузки 1С содержит бинарный формат платформы. В учебном эмуляторе поддерживается только файл .ibx.json.');
        }
        throw new Error('Выбранный файл не является корректным JSON.');
      }
      if(payload.format!=='1c-quest-infobase'||!payload.config||!Array.isArray(payload.config.objects)){
        throw new Error('Это не портативная информационная база 1С Квест.');
      }
      const ok=await dlg({title:'Загрузить информационную базу',w:460,icon:'open',cls:'dform',
        body:`<p>Файл: <b>${esc(file.name)}</b></p><p>База: <b>${esc(payload.name||payload.config.name||'Учебная база')}</b></p><p>Текущее состояние будет заменено данными из файла.</p>`,
        buttons:[{t:'Загрузить',v:true,def:1},{t:'Отмена',v:false,cancel:1}]});
      if(!ok)return;
      config=payload.config;
      normCfg();save();
      WM.wins=[];S.apps.cfg=false;S.apps.ep=false;
      $('#app-cfg').innerHTML='';$('#app-ep').innerHTML='';
      if(S.front==='cfg'){S.apps.cfg=true;buildCfg();showApp('cfg')}
      else if(S.front==='ep'){S.apps.ep=true;buildEp();showApp('ep')}
      else showApp('launch');
      updateTitles();
      msg('Информационная база «'+esc(config.name)+'» загружена.');
    }catch(e){msg(e&&e.message?e.message:'Не удалось загрузить информационную базу.');}
  };
  input.click();
}

/* ───────────── имена ───────────── */
function synFromName(n){
  n = String(n||'');
  if(!n) return '';
  const parts = n.replace(/_/g,' ').replace(/([а-яёa-z0-9])([А-ЯЁA-Z])/g,'$1 $2').split(' ');
  return parts.map((w,i)=> i===0 ? w : (w.length>1 && w===w.toUpperCase() ? w : w.charAt(0).toLowerCase()+w.slice(1))).join(' ');
}
function validName(n){ return /^[A-Za-zА-Яа-яЁё_][A-Za-zА-Яа-яЁё_0-9]*$/.test(n); }
function nextName(base, taken){
  let i=1; const set = taken.map(N);
  while(set.indexOf(N(base+i))>=0) i++;
  return base+i;
}
const OBJ_BY_ID = id=>config.objects.find(o=>o.id===id);
const DB_BY_ID = id=>(config.db.objects||[]).find(o=>o.id===id);
function dbChanged(){ return JSON.stringify(snap())!==JSON.stringify(config.db); }
function objChanged(o){
  const d = DB_BY_ID(o.id); if(!d) return true;
  const a = JSON.stringify([o, config.enums[o.id]||null]);
  const b = JSON.stringify([d, (config.db.enums||{})[o.id]||null]);
  return a!==b;
}
function fmtDate(iso, withTime){
  if(!iso) return '';
  const m = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}):(\d{2}))?/);
  if(!m) return String(iso);
  let s = m[3]+'.'+m[2]+'.'+m[1];
  if(withTime!==false) s += ' '+(m[4]||'00')+':'+(m[5]||'00')+':'+(m[6]||'00');
  return s;
}
function nowIso(){ const d=new Date(); return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())+'T'+pad(d.getHours())+':'+pad(d.getMinutes())+':'+pad(d.getSeconds()); }
function parseDate(s){
  const m = String(s||'').trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if(!m) return null;
  return m[3]+'-'+pad(m[2])+'-'+pad(m[1])+'T'+pad(m[4]||0)+':'+pad(m[5]||0)+':'+pad(m[6]||0);
}

/* ───────────── окна сообщений (диалоги) ───────────── */
const DLG = [];
function frontStyle(){ return document.body.getAttribute('data-front')==='ep' ? 'ep' : 'cf'; }
function dlg(o){
  return new Promise(res=>{
    const back = document.createElement('div');
    back.className = 'dback '+frontStyle();
    const btns = o.buttons || [{t:'ОК',v:true,def:1}];
    back.innerHTML = `<div class="dlg ${o.cls||''}" role="dialog" style="${o.w?'width:'+o.w+'px;max-width:96vw':''}">
      <div class="dcap"><span class="dt">${esc(o.title||'1С:Предприятие')}</span><button class="dx" data-x="1" aria-label="Закрыть">${ico('x',12)}</button></div>
      <div class="dbody">${o.icon?`<div class="dicon">${DI[o.icon]}</div>`:''}<div class="dtext">${o.body||''}</div></div>
      <div class="dbtns">${btns.map((b,i)=>`<button class="dbtn${b.def?' def':''}" data-i="${i}">${esc(b.t)}</button>`).join('')}</div></div>`;
    $('#modals').appendChild(back);
    const entry = {back, done:false};
    const finish = v=>{ if(entry.done) return; entry.done=true; const k=DLG.indexOf(entry); if(k>=0) DLG.splice(k,1); back.remove(); res(v); };
    entry.finish = finish;
    entry.btns = btns;
    entry.collect = o.collect ? ()=>o.collect(back) : null;
    DLG.push(entry);
    back.addEventListener('click',e=>{
      const b = e.target.closest('[data-i]');
      if(b){ const bt=btns[+b.dataset.i]; if(bt.keep && bt.fn){ bt.fn(back); return; } finish(entry.collect && bt.v===true ? entry.collect() : bt.v); return; }
      if(e.target.closest('[data-x]')){ const c=btns.find(x=>x.cancel); finish(c?c.v:null); }
    });
    if(o.onOpen) o.onOpen(back, finish);
    const f = $('input,textarea,select',back) || $('.dbtn.def',back) || $('.dbtn',back);
    if(f){ try{ f.focus(); if(f.select && f.tagName==='INPUT' && o.selectAll!==false) f.select(); }catch(e){} }
  });
}
document.addEventListener('keydown',e=>{
  const t = DLG[DLG.length-1]; if(!t) return;
  if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); const c=t.btns.find(x=>x.cancel); t.finish(c?c.v:null); }
  else if(e.key==='Enter' && e.target.tagName!=='TEXTAREA' && !(e.target.tagName==='BUTTON' && !e.target.classList.contains('def'))){
    const d = t.btns.findIndex(x=>x.def); if(d<0) return;
    e.preventDefault(); e.stopPropagation();
    const bt=t.btns[d]; if(bt.keep && bt.fn){ bt.fn(t.back); return; }
    t.finish(t.collect && bt.v===true ? t.collect() : bt.v);
  }
},true);
const msg = (text,o)=>dlg(Object.assign({title:frontStyle()==='ep'?'1С:Предприятие':'Конфигуратор', icon:'i', body:esc(text).replace(/\n/g,'<br>')},o||{}));
const ask = (text,o)=>{
  o = o||{};
  const names = o.buttons || ['Да','Нет'];
  return dlg({title:o.title||(frontStyle()==='ep'?'1С:Предприятие':'Конфигуратор'), icon:o.icon||'q', body:esc(text).replace(/\n/g,'<br>'),
    buttons:names.map((t,i)=>({t, v:i, def:i===(o.def||0), cancel:(t==='Отмена'||(i===names.length-1&&names.length===2&&t==='Нет'))}))});
};
const askText = (title,label,val,o)=>dlg({title, w:(o&&o.w)||360, cls:'dform', body:`<label class="dl">${esc(label)}</label><input class="dinp" id="__in" value="${esc(val||'')}" autocomplete="off" spellcheck="false">`,
  buttons:[{t:'ОК',v:true,def:1},{t:'Отмена',v:null,cancel:1}], collect:b=>$('#__in',b).value});

/* ───────────── контекстное меню и выпадающие меню ───────────── */
let CTXI = [];
function closeCtx(){ const m=$('#ctx'); m.classList.remove('on'); m.innerHTML=''; CTXI=[]; if(closeCtx.cb){ const f=closeCtx.cb; closeCtx.cb=null; f(); } }
function itemsHTML(items, path){
  return items.map((it,i)=>{
    if(it==='-'||it===null) return '<div class="msep"></div>';
    const p = path.concat(i); const id = CTXI.length; CTXI.push(it);
    const sub = it.sub ? `<span class="marr">▸</span>` : (it.k?`<span class="mkey">${esc(it.k)}</span>`:'');
    return `<div class="mi${it.dis?' dis':''}${it.sub?' hassub':''}" data-id="${id}"><span class="mic">${it.ic?ico(it.ic):''}</span><span class="mt">${esc(it.t)}</span>${sub}${it.sub?`<div class="submenu">${itemsHTML(it.sub,p)}</div>`:''}</div>`;
  }).join('');
}
function ctx(x,y,items,opts){
  closeCtx.cb = null;
  const m = $('#ctx'); CTXI = [];
  m.className = 'ctxm on '+frontStyle()+((opts&&opts.bar)?' bar':'');
  m.innerHTML = itemsHTML(items.filter(Boolean),[]);
  m.style.left='0px'; m.style.top='0px';
  const W=window.innerWidth, H=window.innerHeight, r=m.getBoundingClientRect();
  let l=x, t=y; if(l+r.width>W-4) l=Math.max(2,W-r.width-4); if(t+r.height>H-4) t=Math.max(2,H-r.height-4);
  m.style.left=l+'px'; m.style.top=t+'px';
  if(opts&&opts.onClose) closeCtx.cb=opts.onClose;
  /* подменю: открываем влево, если не помещается */
  $$('.hassub',m).forEach(el=>{
    el.addEventListener('mouseenter',()=>{ const s=$('.submenu',el); s.classList.remove('left'); const rr=s.getBoundingClientRect(); if(rr.right>W-4) s.classList.add('left'); });
  });
}
document.addEventListener('click',e=>{
  const m = $('#ctx');
  const it = e.target.closest('#ctx .mi');
  if(it){
    const obj = CTXI[+it.dataset.id];
    if(obj.dis) return;
    if(obj.sub){ it.classList.toggle('open'); e.stopPropagation(); return; }
    closeCtx(); if(obj.fn) obj.fn();
    return;
  }
  if(m.classList.contains('on') && !e.target.closest('#ctx') && !e.target.closest('[data-menu]')) closeCtx();
});
document.addEventListener('pointerdown',e=>{ if($('#ctx').classList.contains('on') && !e.target.closest('#ctx') && !e.target.closest('[data-menu]')) closeCtx(); },true);
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && $('#ctx').classList.contains('on')){ closeCtx(); } });


/* =====================================================================
   ОБОЛОЧКА: окно запуска, панель задач, переключение программ,
   окна MDI (Конфигуратор), палитра свойств, панель сообщений.
   ===================================================================== */
const S = { apps:{launch:false,cfg:false,ep:false}, front:'launch' };
const APP_TITLE = {
  launch:()=>'Запуск 1С:Предприятия',
  cfg:()=>'Конфигуратор - '+config.name,
  ep:()=>config.name+' - 1С:Предприятие'
};
const isNarrow = ()=>document.body.classList.contains('narrow');
function setNarrow(){
  const n = window.innerWidth < 780;
  document.body.classList.toggle('narrow', n);
  document.body.classList.toggle('short', window.innerHeight < 520);
  if(S.apps.cfg) layoutCfg();
}

/* заголовок окна программы */
function appCaption(app){
  return `<div class="acap"><span class="ai">${ico(app==='launch'?'root':app==='cfg'?'cfg':'ent',16)}</span><span class="at" data-at="${app}">${esc(APP_TITLE[app]())}</span>
    <span class="abs"><button data-ab="min" title="Свернуть">${ico('min',12)}</button><button data-ab="max" title="Развернуть">${ico('max',12)}</button><button data-ab="x:${app}" title="Закрыть">${ico('x',12)}</button></span></div>`;
}
function updateTitles(){
  $$('[data-at]').forEach(el=>{ el.textContent = APP_TITLE[el.dataset.at](); });
  taskbar();
}

/* панель задач */
function taskbar(){
  const items = ['launch','cfg','ep'].filter(a=>S.apps[a]);
  const d = new Date();
  $('#taskbar').innerHTML = `<div class="tstart" title="Пуск">${ico('root',14)}</div>`+
    items.map(a=>`<button class="tbtn${S.front===a?' on':''}" data-front="${a}">${ico(a==='launch'?'root':a==='cfg'?'cfg':'ent',16)}<span>${esc(APP_TITLE[a]())}</span></button>`).join('')+
    `<span class="tclock">${pad(d.getHours())}:${pad(d.getMinutes())}<br>${pad(d.getDate())}.${pad(d.getMonth()+1)}.${d.getFullYear()}</span>`;
}
setInterval(()=>{ const c=$('.tclock'); if(c){ const d=new Date(); c.innerHTML=pad(d.getHours())+':'+pad(d.getMinutes())+'<br>'+pad(d.getDate())+'.'+pad(d.getMonth()+1)+'.'+d.getFullYear(); } },30000);

function showApp(a){
  S.front = a;
  ['launch','cfg','ep'].forEach(x=>$('#app-'+x).classList.toggle('on', x===a));
  document.body.setAttribute('data-front', a);
  closeCtx();
  taskbar();
  if(a==='cfg') layoutCfg();
  if(a==='ep') epShown();
}
function openApp(a){
  if(!S.apps[a]){
    S.apps[a]=true;
    if(a==='launch') buildLauncher();
    if(a==='cfg') buildCfg();
    if(a==='ep') buildEp();
    showApp(a);
    if(a!=='launch') bootSplash(a);
    return;
  }
  showApp(a);
}
/* заставка при запуске программы, как в настоящей 1С */
function bootSplash(a){
  const old = $('#bsplash'); if(old) old.remove();
  const el = document.createElement('div'); el.id='bsplash'; el.className='bs '+a;
  const ent = a==='ep';
  el.innerHTML = `<div class="bsc"><div class="bsl">${ico('root',54)}<div class="bst"><div class="bs1">1С:Предприятие<sup>8.3</sup></div><div class="bs2">Платформа 8.3.24 (учебная версия)</div></div></div>
    <div class="bsm">${ent?'Запуск 1С:Предприятия…':'Загрузка Конфигуратора…'}</div>
    <div class="bsb"><i></i></div><div class="bsf">${esc(config.name)} · File=&quot;C:\\1C\\${esc(config.name)}&quot;</div></div>`;
  $('#screen').appendChild(el);
  const done = ()=>{ if(!el.isConnected) return; el.classList.add('out'); setTimeout(()=>el.remove(),260); };
  el.addEventListener('click',done);
  setTimeout(done, ent?1500:1200);
}
async function closeApp(a){
  if(a==='cfg'){
    for(const w of WM.wins.slice()){ const ok = await wmClose(w); if(ok===false) return; }
    S.apps.cfg=false; WM.wins=[]; $('#app-cfg').innerHTML='';
  } else if(a==='ep'){
    const ok = await epCloseAll(); if(ok===false) return;
    S.apps.ep=false; $('#app-ep').innerHTML='';
  } else { S.apps.launch=false; $('#app-launch').innerHTML=''; }
  const rest = ['cfg','ep','launch'].filter(x=>S.apps[x]);
  if(!rest.length){ openApp('launch'); return; }
  showApp(rest[0]);
}
document.addEventListener('click',e=>{
  const f = e.target.closest('button[data-front]'); if(f){ showApp(f.dataset.front); return; }
  const ab = e.target.closest('[data-ab]');
  if(ab){ const v=ab.dataset.ab; if(v.indexOf('x:')===0) closeApp(v.slice(2)); }
});

/* ───────────── окно запуска ───────────── */
function buildLauncher(){
  const host = $('#app-launch');
  host.innerHTML = `<div class="launch-bg"><div class="lwin">
    <div class="lcap"><span class="ai">${ico('root',16)}</span><span class="at">Запуск 1С:Предприятия</span></div>
    <div class="lbody">
      <div class="llist" aria-label="Информационные базы"></div>
      <div class="lbtns">
        <button class="lbtn" data-l="ent"><u>1</u>С:Предприятие</button>
        <button class="lbtn" data-l="cfg"><u>К</u>онфигуратор</button>
        <button class="lbtn" data-l="add"><u>Д</u>обавить...</button>
        <button class="lbtn" data-l="chg"><u>И</u>зменить...</button>
        <button class="lbtn" data-l="copy">Копировать...</button>
        <button class="lbtn" data-l="del"><u>У</u>далить</button>
        <button class="lbtn" data-l="set"><u>Н</u>астройка...</button>
        <button class="lbtn" data-l="ext">Вы<u>х</u>од</button>
      </div>
    </div>
    <div class="lfoot">Учебные базы хранятся локально в этом браузере. Экспорт и импорт учебной базы доступны в Конфигураторе.</div></div></div>`;
  renderLauncherBases();
}
document.addEventListener('click',e=>{
  const row=e.target.closest('[data-lrow]');
  if(row){ selectedBaseId=row.dataset.lrow; renderLauncherBases(); return; }
  const b = e.target.closest('[data-l]'); if(!b) return;
  const k = b.dataset.l;
  if(k==='ent'||k==='cfg'){
    Promise.resolve(activateBase(selectedBaseId)).then(ok=>{ if(ok) openApp(k==='ent'?'ep':'cfg'); });
  }
  else if(k==='add') addBase();
  else if(k==='chg') renameBase();
  else if(k==='copy') duplicateBase();
  else if(k==='del') deleteBase();
  else if(k==='ext') msg('Это учебный тренажёр: окно закрыть нельзя. Закрой вкладку браузера, чтобы выйти.',{title:'Запуск 1С:Предприятия'});
  else if(k==='set') msg('Настройки запуска будут добавлены в следующем этапе лаборатории.',{title:'Настройка запуска'});
});
document.addEventListener('dblclick',e=>{
  const row=e.target.closest('[data-lrow]'); if(!row) return;
  selectedBaseId=row.dataset.lrow;
  Promise.resolve(activateBase(selectedBaseId)).then(ok=>{ if(ok) openApp('ep'); });
});

/* ───────────── панель сообщений (Конфигуратор) ───────────── */
const MSGS = [];
function msgPush(text, ref){ MSGS.push({text, ref}); msgRender(); }
function msgClear(){ MSGS.length=0; msgRender(); }
function msgRender(){
  const h = $('#cfg-msgs'); if(!h) return;
  if(!MSGS.length){ h.classList.remove('on'); h.innerHTML=''; return; }
  h.classList.add('on');
  h.innerHTML = `<div class="dcaption"><span>Сообщения</span><button data-msgx="1" title="Закрыть">${ico('x',12)}</button></div><div class="mlist">${MSGS.map((m,i)=>`<div class="mrow" data-mi="${i}">${esc(m.text)}</div>`).join('')}</div>`;
  const l = $('.mlist',h); l.scrollTop = l.scrollHeight;
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-msgx]')){ msgClear(); return; }
  const r = e.target.closest('[data-mi]');
  if(r){ const m=MSGS[+r.dataset.mi]; if(m&&m.ref&&m.ref.go) m.ref.go(); }
});

/* ───────────── окна MDI ───────────── */
const WM = {wins:[], z:20, seq:0, view:'tree'};
function mdiRect(){ const m=$('#cfg-mdi'); return m?m.getBoundingClientRect():{width:600,height:400}; }
function placeWin(w){
  const el = w.el;
  if(w.max){ el.classList.add('max'); el.style.left=el.style.top=el.style.width=el.style.height=''; }
  else { el.classList.remove('max'); el.style.left=w.x+'px'; el.style.top=w.y+'px'; el.style.width=w.ww+'px'; el.style.height=w.hh+'px'; }
}
function setWinTitle(w,t){ w.title=t; $('.wt',w.el).textContent=t; wtabsRender(); }
function wmOpen(key, spec){
  let w = WM.wins.find(x=>x.key===key);
  if(w){ if(w.min){ w.min=false; w.el.style.display=''; } wmFocus(w); return w; }
  w = Object.assign({key, id:++WM.seq, max:false, min:false, z:0}, spec);
  const el = document.createElement('div'); el.className='win'; el.dataset.w=w.id;
  el.innerHTML = `<div class="wcap"><span class="wi">${ico(w.icon||'other')}</span><span class="wt"></span><span class="wbs"><button data-wb="min" title="Свернуть">${ico('min',12)}</button><button data-wb="max" title="Развернуть">${ico('max',12)}</button><button data-wb="x" title="Закрыть">${ico('x',12)}</button></span></div><div class="wbody"></div><div class="wgrip"></div>`;
  $('#cfg-mdi').appendChild(el); w.el=el; w.body=$('.wbody',el);
  const n = WM.wins.length, R = mdiRect();
  w.ww = Math.min(w.w||640, Math.max(300,R.width-24)); w.hh = Math.min(w.h||480, Math.max(220,R.height-16));
  w.x = Math.max(0,Math.min(18+(n%6)*26, R.width-w.ww-4)); w.y = Math.max(0,Math.min(10+(n%6)*26, R.height-w.hh-4));
  WM.wins.push(w);
  placeWin(w); setWinTitle(w, w.title);
  w.build(w);
  wmFocus(w);
  return w;
}
function wmFocus(w){
  w.z = ++WM.z; w.el.style.zIndex = w.z;
  WM.wins.forEach(x=>x.el.classList.toggle('act', x===w));
  WM.view='win'; layoutCfg(); wtabsRender();
  if(w.onFocus) w.onFocus(w);
}
async function wmClose(w){
  if(w.onClose){ const ok = await w.onClose(w); if(ok===false) return false; }
  w.el.remove(); WM.wins = WM.wins.filter(x=>x!==w);
  const top = WM.wins.filter(x=>!x.min).sort((a,b)=>b.z-a.z)[0];
  if(top) wmFocus(top); else { WM.view='tree'; layoutCfg(); }
  wtabsRender(); minChips();
  return true;
}
function wmActive(){ return WM.wins.filter(x=>!x.min && x.el.classList.contains('act'))[0] || null; }
function minChips(){
  const m = $('#cfg-mdi'); if(!m) return;
  let c = $('.minchips',m); if(!c){ c=document.createElement('div'); c.className='minchips'; m.appendChild(c); }
  c.innerHTML = WM.wins.filter(w=>w.min).map(w=>`<button class="mchip" data-wmin="${w.id}">${ico(w.icon||'other',14)}<span>${esc(w.title)}</span></button>`).join('');
}
function wtabsRender(){
  const h = $('#cfg-wtabs'); if(!h) return;
  const act = wmActive();
  h.innerHTML = `<button class="wtab${WM.view==='tree'?' on':''}" data-wt="tree">${ico('cfg',14)}<span>Конфигурация</span></button>`+
    WM.wins.map(w=>`<button class="wtab${(WM.view==='win'&&act===w)?' on':''}" data-wt="${w.id}">${ico(w.icon||'other',14)}<span>${esc(w.title)}</span></button>`).join('');
}
function layoutCfg(){
  const app = $('#app-cfg'); if(!app) return;
  app.classList.toggle('v-tree', isNarrow() && WM.view==='tree');
  app.classList.toggle('v-win', isNarrow() && WM.view==='win');
  const p = $('#cfg-pal'); if(p) p.classList.toggle('on', PAL.open);
  WM.wins.forEach(w=>{ if(!w.max && !isNarrow()){ const R=mdiRect(); if(R.width){ w.ww=Math.min(w.ww,Math.max(300,R.width-6)); w.hh=Math.min(w.hh,Math.max(200,R.height-6)); w.x=Math.max(0,Math.min(w.x,R.width-120)); w.y=Math.max(0,Math.min(w.y,R.height-40)); placeWin(w); } } });
}
document.addEventListener('click',e=>{
  const wt = e.target.closest('[data-wt]');
  if(wt){ if(wt.dataset.wt==='tree'){ WM.view='tree'; layoutCfg(); wtabsRender(); } else { const w=WM.wins.find(x=>String(x.id)===wt.dataset.wt); if(w) wmFocus(w); } return; }
  const mc = e.target.closest('[data-wmin]');
  if(mc){ const w=WM.wins.find(x=>String(x.id)===mc.dataset.wmin); if(w){ w.min=false; w.el.style.display=''; wmFocus(w); minChips(); } return; }
  const wb = e.target.closest('[data-wb]');
  if(wb){
    const w = WM.wins.find(x=>x.el===wb.closest('.win')); if(!w) return;
    const k = wb.dataset.wb;
    if(k==='x') wmClose(w);
    else if(k==='max'){ w.max=!w.max; placeWin(w); wmFocus(w); }
    else if(k==='min'){ if(isNarrow()){ WM.view='tree'; layoutCfg(); wtabsRender(); } else { w.min=true; w.el.style.display='none'; const t=WM.wins.filter(x=>!x.min).sort((a,b)=>b.z-a.z)[0]; if(t) wmFocus(t); minChips(); } }
    return;
  }
  const fw = e.target.closest('.win');
  if(fw){ const w=WM.wins.find(x=>x.el===fw); if(w && !fw.classList.contains('act')) wmFocus(w); }
},true);
document.addEventListener('dblclick',e=>{
  const c = e.target.closest('.wcap'); if(!c || e.target.closest('button')) return;
  const w = WM.wins.find(x=>x.el===c.parentNode); if(w && !isNarrow()){ w.max=!w.max; placeWin(w); }
});
/* перетаскивание и изменение размера */
(function(){
  let drag=null;
  document.addEventListener('pointerdown',e=>{
    if(isNarrow()) return;
    const cap = e.target.closest('.wcap'), grip = e.target.closest('.wgrip');
    if(!cap && !grip) return;
    if(e.target.closest('.wbs')) return;
    const el = (cap||grip).closest('.win'); const w = WM.wins.find(x=>x.el===el); if(!w || w.max) return;
    drag = {w, mode: grip?'size':'move', sx:e.clientX, sy:e.clientY, x:w.x, y:w.y, ww:w.ww, hh:w.hh};
    try{ (cap||grip).setPointerCapture(e.pointerId); }catch(_){}
    e.preventDefault();
  });
  document.addEventListener('pointermove',e=>{
    if(!drag) return;
    const R = mdiRect(), w = drag.w, dx=e.clientX-drag.sx, dy=e.clientY-drag.sy;
    if(drag.mode==='move'){ w.x=Math.max(-w.ww+80,Math.min(R.width-60,drag.x+dx)); w.y=Math.max(0,Math.min(R.height-26,drag.y+dy)); }
    else { w.ww=Math.max(300,drag.ww+dx); w.hh=Math.max(180,drag.hh+dy); }
    placeWin(w);
  });
  const up = ()=>{ drag=null; };
  document.addEventListener('pointerup',up); document.addEventListener('pointercancel',up);
})();

/* ───────────── палитра свойств ───────────── */
const PAL = {open:false, spec:null, tab:0};
function palShow(spec, focusLabel){
  PAL.spec = spec; PAL.open = true; if(PAL.tab>=spec.tabs.length) PAL.tab=0;
  palRender(focusLabel);
}
function palHide(){ PAL.open=false; const p=$('#cfg-pal'); if(p){ p.classList.remove('on'); p.innerHTML=''; } layoutCfg(); }
function palRender(focusLabel){
  const host = $('#cfg-pal'); if(!host) return;
  if(!PAL.open || !PAL.spec){ host.classList.remove('on'); return; }
  host.classList.add('on');
  const s = PAL.spec, t = s.tabs[PAL.tab];
  const row = (r,i)=>{
    const v = r.get ? r.get() : '';
    let c;
    if(r.k==='check') c = `<input type="checkbox" data-pr="${i}" ${v?'checked':''}>`;
    else if(r.k==='sel') c = `<select data-pr="${i}">${r.opts.map(o=>`<option${o===v?' selected':''}>${esc(o)}</option>`).join('')}</select>`;
    else if(r.k==='type') c = `<div class="pty"><span>${esc(v)}</span><button data-ptype="${i}" title="Выбрать тип">…</button></div>`;
    else if(r.k==='ro') c = `<span class="pro">${esc(v)}</span>`;
    else c = `<input type="text" data-pr="${i}" value="${esc(v)}" autocomplete="off" spellcheck="false">`;
    return `<div class="pgr" data-prow="${i}"><div class="pgl">${esc(r.l)}</div><div class="pgv">${c}</div></div>`;
  };
  host.innerHTML = `<div class="dcaption"><span class="dct">${esc(s.title)}</span><button class="dcx" data-pal="x" title="Закрыть">${ico('x',12)}</button></div>
    <div class="ptabs">${s.tabs.map((x,i)=>`<button class="ptab${i===PAL.tab?' on':''}" data-pt="${i}">${esc(x.name)}</button>`).join('')}</div>
    <div class="pgrid">${t.rows.map(row).join('')}</div>`;
  if(focusLabel){
    const i = t.rows.findIndex(r=>r.l===focusLabel);
    const inp = i>=0 ? $('[data-pr="'+i+'"]',host) : null;
    if(inp){ try{ inp.focus(); if(inp.select) inp.select(); }catch(_){} }
  }
}
document.addEventListener('click',e=>{
  if(e.target.closest('[data-pal="x"]')){ palHide(); return; }
  const pt = e.target.closest('[data-pt]'); if(pt){ PAL.tab=+pt.dataset.pt; palRender(); return; }
  const ty = e.target.closest('[data-ptype]');
  if(ty && PAL.spec){
    const r = PAL.spec.tabs[PAL.tab].rows[+ty.dataset.ptype];
    pickType(r.get()).then(v=>{ if(v){ r.set(v,false); palRender(); } });
  }
});
document.addEventListener('input',e=>{
  const el = e.target.closest('[data-pr]'); if(!el || !PAL.spec) return;
  const r = PAL.spec.tabs[PAL.tab].rows[+el.dataset.pr];
  if(r.k==='check'||r.k==='sel') return;
  if(r.set) r.set(el.value,true);
});
document.addEventListener('change',e=>{
  const el = e.target.closest('[data-pr]'); if(!el || !PAL.spec) return;
  const r = PAL.spec.tabs[PAL.tab].rows[+el.dataset.pr];
  const v = r.k==='check' ? el.checked : el.value;
  const ok = r.set ? r.set(v,false) : true;
  if(ok===false) el.value = r.get();
});
document.addEventListener('focusin',e=>{ const r=e.target.closest('.pgr'); if(r){ $$('.pgr.f').forEach(x=>x.classList.remove('f')); r.classList.add('f'); } });

/* выбор типа данных */
function typeList(){
  const g = [{n:'Простые типы',l:BUILTIN_TYPES.slice()}];
  const refs = (kind,pre)=>config.objects.filter(o=>o.folder===kind).map(o=>pre+'.'+o.name);
  const c = refs('catalogs','СправочникСсылка'), d = refs('docs','ДокументСсылка'), e = refs('enums','ПеречислениеСсылка');
  if(c.length) g.push({n:'Справочники',l:c}); if(d.length) g.push({n:'Документы',l:d}); if(e.length) g.push({n:'Перечисления',l:e});
  return g;
}
function pickType(cur){
  const groups = typeList();
  const body = `<div class="tpick">${groups.map(g=>`<div class="tpg">${esc(g.n)}</div>`+g.l.map(t=>`<label class="tpi"><input type="radio" name="__t" value="${esc(t)}"${t===cur?' checked':''}><span>${esc(t)}</span></label>`).join('')).join('')}</div>`;
  return dlg({title:'Редактирование типа данных', w:360, body, cls:'dform',
    buttons:[{t:'ОК',v:true,def:1},{t:'Отмена',v:null,cancel:1}],
    collect:b=>{ const c=$('input[name="__t"]:checked',b); return c?c.value:cur; }});
}


/* =====================================================================
   КОНФИГУРАТОР: каркас, меню, панель инструментов, дерево конфигурации,
   создание/удаление объектов, обновление конфигурации БД, запуск.
   ===================================================================== */
const TS = {open:{}, sel:null};
const FOLDER_ICON = {common:'common',const:'const',catalogs:'catalogs',docs:'docs',journals:'journals',enums:'enums',reports:'reports',processors:'processors',regInfo:'regInfo',regAccum:'regAccum'};
const folderIcon = id=>FOLDER_ICON[id]||'other';
const kindName = o=>(KINDS[o.folder]||{one:o.type||'Объект'}).one;
const SUBS = {
  catalogs:[['attrs','Реквизиты'],['tabs','Табличные части'],['forms','Формы'],['cmds','Команды'],['tmpl','Макеты']],
  docs:[['attrs','Реквизиты'],['tabs','Табличные части'],['forms','Формы'],['cmds','Команды'],['tmpl','Макеты']],
  reports:[['attrs','Реквизиты'],['tabs','Табличные части'],['forms','Формы'],['cmds','Команды'],['tmpl','Макеты']],
  processors:[['attrs','Реквизиты'],['tabs','Табличные части'],['forms','Формы'],['cmds','Команды'],['tmpl','Макеты']],
  enums:[['vals','Значения'],['forms','Формы'],['cmds','Команды'],['tmpl','Макеты']],
  regInfo:[['dims','Измерения'],['res','Ресурсы'],['attrs','Реквизиты'],['forms','Формы'],['cmds','Команды'],['tmpl','Макеты']],
  regAccum:[['dims','Измерения'],['res','Ресурсы'],['attrs','Реквизиты'],['forms','Формы'],['cmds','Команды'],['tmpl','Макеты']],
  journals:[['cols','Графы'],['forms','Формы'],['cmds','Команды'],['tmpl','Макеты']],
  const:[['forms','Формы']]
};
const SUB_ICON = {attrs:'attr',tabs:'tab',vals:'eval',dims:'dim',res:'res',cols:'attr',forms:'other',cmds:'other',tmpl:'other'};
const SUB_BASE = {attrs:'Реквизит',tabs:'ТабличнаяЧасть',vals:'Значение',dims:'Измерение',res:'Ресурс',cols:'Графа'};
function subArr(o,sub){
  if(sub==='attrs') return o.attributes;
  if(sub==='tabs') return o.tabulars||(o.tabulars=[]);
  if(sub==='vals') return config.enums[o.id]||(config.enums[o.id]=[]);
  if(sub==='dims') return o.dims||(o.dims=[]);
  if(sub==='res') return o.res||(o.res=[]);
  if(sub==='cols') return o.cols||(o.cols=[]);
  return null;
}
const itemName = (it)=>typeof it==='string'?it:it.name;

/* ───────────── каркас ───────────── */
function buildCfg(){
  const h = $('#app-cfg');
  h.innerHTML = appCaption('cfg')+
    `<div class="menubar" id="cfg-menu"></div>
     <div class="toolbar" id="cfg-tool"></div>
     <div class="cfg-work">
       <div class="dockL" id="cfg-dockL"><div class="dcaption"><span>Конфигурация</span></div>
         <div class="cfgbar" id="cfg-bar"></div>
         <div class="tree" id="cfg-tree" tabindex="0"></div></div>
       <div class="mdi-wrap"><div class="wtabs" id="cfg-wtabs"></div><div class="mdi" id="cfg-mdi"></div></div>
       <aside class="dockR" id="cfg-pal"></aside>
     </div>
     <div class="msgs" id="cfg-msgs"></div>
     <div class="statusbar"><span id="cfg-hint">Для получения подсказки нажмите F1</span><span class="sbr"><span id="cfg-pos"></span><span>CAP</span><span>NUM</span><span>OVR</span></span></div>`;
  TS.open['R']=true;
  renderMenuBar(); renderToolbar(); renderTree(); wtabsRender(); layoutCfg();
}

/* ───────────── меню ───────────── */
const stub = n=>()=>{ msgPush('Команда «'+n.replace(/\.\.\.$/,'')+'» в учебной версии недоступна.'); };
function activeModule(){ const w=wmActive(); return w && w.kind==='module' ? w : null; }
function execEd(cmd){ const w=activeModule(); if(!w){ return; } w.ta.focus(); try{ document.execCommand(cmd); }catch(e){} }
function saveActive(){ const w=wmActive(); if(w && w.save) w.save(); else { save(); } }
function menus(){
  const wins = WM.wins.map(w=>({t:w.title, ic:w.icon, fn:()=>{ if(w.min){ w.min=false; w.el.style.display=''; minChips(); } wmFocus(w); }}));
  return {
    'Файл':[{t:'Новый...',k:'Ctrl+N',ic:'new',fn:stub('Новый')},{t:'Открыть...',k:'Ctrl+O',ic:'open',fn:stub('Открыть')},{t:'Закрыть',k:'Ctrl+F4',fn:()=>{ const w=wmActive(); if(w) wmClose(w); }},'-',
      {t:'Сохранить',k:'Ctrl+S',ic:'save',fn:saveActive},{t:'Сохранить как...',fn:stub('Сохранить как')},'-',{t:'Печать...',k:'Ctrl+P',fn:stub('Печать')},{t:'Параметры страницы...',fn:stub('Параметры страницы')},'-',{t:'Выход',fn:()=>closeApp('cfg')}],
    'Правка':[{t:'Отменить',k:'Ctrl+Z',ic:'undo',fn:()=>execEd('undo')},{t:'Вернуть',k:'Ctrl+Y',ic:'redo',fn:()=>execEd('redo')},'-',
      {t:'Вырезать',k:'Ctrl+X',ic:'cut',fn:()=>execEd('cut')},{t:'Копировать',k:'Ctrl+C',ic:'copy',fn:()=>execEd('copy')},{t:'Вставить',k:'Ctrl+V',ic:'paste',fn:()=>{ const w=activeModule(); if(w){ w.ta.focus(); msgPush('Для вставки в учебной версии используй долгое нажатие в поле модуля или Ctrl+V.'); } }},'-',
      {t:'Выделить все',k:'Ctrl+A',fn:()=>{ const w=activeModule(); if(w){ w.ta.focus(); w.ta.select(); } }},'-',{t:'Найти...',k:'Ctrl+F',ic:'find',fn:findInModule},{t:'Заменить...',k:'Ctrl+H',fn:stub('Заменить')},'-',{t:'Свойства',k:'Alt+Enter',ic:'props',fn:palForActive}],
    'Конфигурация':[{t:'Открыть конфигурацию',fn:()=>{ WM.view='tree'; layoutCfg(); wtabsRender(); }},{t:'Закрыть конфигурацию',fn:stub('Закрыть конфигурацию')},{t:'Сохранить конфигурацию',ic:'save',fn:()=>{ save(); msgPush('Конфигурация сохранена.'); }},'-',
      {t:'Конфигурация базы данных',sub:[{t:'Обновить конфигурацию базы данных',k:'F7',ic:'upd',fn:updateDb},{t:'Сохранить конфигурацию БД в файл...',fn:stub('Сохранить конфигурацию БД в файл')}]},
      {t:'Поддержка',sub:[{t:'Настройка поддержки...',fn:stub('Настройка поддержки')}]},{t:'Расширения конфигурации',fn:stub('Расширения конфигурации')},'-',
      {t:'Сохранить конфигурацию в файл...',fn:exportInfobase},{t:'Загрузить конфигурацию из файла...',fn:importInfobase},'-',
      {t:'Проверка конфигурации',ic:'check',fn:checkConfig},{t:'Окно конфигурации',k:'Ctrl+Shift+C',ic:'cfg',fn:()=>{ WM.view='tree'; layoutCfg(); wtabsRender(); const t=$('#cfg-tree'); if(t) t.focus(); }}],
    'Отладка':[{t:'Начать отладку',k:'F5',ic:'play',fn:startDebug},{t:'Запуск без отладки',k:'Ctrl+F5',ic:'ent',fn:startDebug},'-',
      {t:'Подключение',sub:[{t:'Автоматическое подключение...',fn:stub('Автоматическое подключение')}]},{t:'Остановка по ошибке...',fn:stub('Остановка по ошибке')},'-',{t:'Список точек останова',k:'Alt+F9',fn:stub('Список точек останова')},{t:'Удалить все точки останова',fn:stub('Удалить все точки останова')}],
    'Администрирование':[{t:'Пользователи',fn:openUsers},{t:'Активные пользователи',fn:stub('Активные пользователи')},{t:'Журнал регистрации',fn:stub('Журнал регистрации')},'-',{t:'Выгрузить информационную базу...',fn:exportInfobase},{t:'Загрузить информационную базу...',fn:importInfobase},'-',{t:'Тестирование и исправление...',fn:stub('Тестирование и исправление')},{t:'Параметры информационной базы...',fn:stub('Параметры информационной базы')}],
    'Сервис':[{t:'Синтакс-помощник',k:'Ctrl+Shift+F1',ic:'help',fn:stub('Синтакс-помощник')},{t:'Шаблоны текста...',k:'Ctrl+Shift+T',fn:stub('Шаблоны текста')},'-',{t:'Параметры...',fn:stub('Параметры')}],
    'Окна':[{t:'Каскадом',fn:cascade},{t:'Закрыть все',fn:async()=>{ for(const w of WM.wins.slice()){ if(await wmClose(w)===false) break; } }},'-',{t:'Окно конфигурации',ic:'cfg',fn:()=>{ WM.view='tree'; layoutCfg(); wtabsRender(); }}].concat(wins.length?['-']:[]).concat(wins),
    'Справка':[{t:'Содержание справки',k:'F1',ic:'help',fn:stub('Содержание справки')},{t:'Синтакс-помощник',k:'Ctrl+Shift+F1',fn:stub('Синтакс-помощник')},'-',{t:'О программе...',fn:about}]
  };
}
function renderMenuBar(){
  $('#cfg-menu').innerHTML = Object.keys(menus()).map(k=>`<span class="mb" data-menu="${k}">${k}</span>`).join('');
}
let menuOn = null;
function openMenu(el){
  const k = el.dataset.menu, r = el.getBoundingClientRect();
  menuOn = k;
  $$('.mb').forEach(x=>x.classList.toggle('on', x===el));
  ctx(r.left, r.bottom, menus()[k], {bar:true, onClose:()=>{ menuOn=null; $$('.mb').forEach(x=>x.classList.remove('on')); }});
}
document.addEventListener('click',e=>{
  const mb = e.target.closest('.mb'); if(!mb) return;
  if(menuOn===mb.dataset.menu){ closeCtx(); return; }
  openMenu(mb);
});
document.addEventListener('mouseover',e=>{
  const mb = e.target.closest('.mb'); if(mb && menuOn && menuOn!==mb.dataset.menu) openMenu(mb);
});
function about(){
  dlg({title:'О программе', w:380, icon:'i', body:'<b>1С:Предприятие 8.3 — учебная версия</b><br>Тренажёр для курса «1С Квест».<br>Внешний вид повторяет настоящую платформу, но это упрощённая модель: код модулей здесь не выполняется.',buttons:[{t:'ОК',v:true,def:1,cancel:1}]});
}
function cascade(){
  WM.wins.forEach((w,i)=>{ w.max=false; w.min=false; w.el.style.display=''; w.x=14+(i%8)*26; w.y=8+(i%8)*26; placeWin(w); });
  minChips();
}

/* ───────────── панель инструментов ───────────── */
function renderToolbar(){
  const T = [
    ['new','Новый',stub('Новый')],['open','Открыть',stub('Открыть')],['save','Сохранить (Ctrl+S)',saveActive],0,
    ['cut','Вырезать',()=>execEd('cut')],['copy','Копировать',()=>execEd('copy')],['paste','Вставить',()=>execEd('paste')],0,
    ['undo','Отменить (Ctrl+Z)',()=>execEd('undo')],['redo','Вернуть (Ctrl+Y)',()=>execEd('redo')],0,
    ['find','Найти (Ctrl+F)',findInModule],0,
    ['cfg','Окно конфигурации',()=>{ WM.view='tree'; layoutCfg(); wtabsRender(); const t=$('#cfg-tree'); if(t) t.focus(); }],
    ['props','Свойства (Alt+Enter)',palForActive],0,
    ['check','Проверить модуль (Ctrl+F7)',checkActiveModule],
    ['upd','Обновить конфигурацию базы данных (F7)',updateDb],
    ['play','Начать отладку (F5)',startDebug],
    ['ent','1С:Предприятие (Ctrl+F5)',startDebug]
  ];
  $('#cfg-tool').innerHTML = T.map((t,i)=>t?`<button class="tb" data-tb="${i}" title="${esc(t[1])}">${ico(t[0],18)}</button>`:'<span class="tsep"></span>').join('');
  $('#cfg-tool').onclick = e=>{ const b=e.target.closest('[data-tb]'); if(b){ closeCtx(); T[+b.dataset.tb][2](); } };
}

/* ───────────── дерево конфигурации ───────────── */
function nodeHTML(key, depth, o){
  const tg = o.kids===false ? '<span class="tg none"></span>' : `<span class="tg">${TS.open[key]?'−':'+'}</span>`;
  const cls = 'tn'+(TS.sel===key?' sel':'')+(o.bold?' bold':'')+(o.dim?' dim':'');
  return `<div class="${cls}" data-k="${esc(key)}" style="padding-left:${6+depth*17}px">${tg}${ico(o.icon,16)}<span class="tl">${esc(o.label)}</span></div>`;
}
function renderTree(){
  const t = $('#cfg-tree'); if(!t) return;
  const top = t.scrollTop;
  const q = ($('#cfg-find')||{}).value||'';
  const out = [];
  out.push(nodeHTML('R',0,{icon:'root',label:'Конфигурация',kids:true}));
  if(TS.open['R']){
    TREE.forEach(f=>{
      const objs = config.objects.filter(o=>o.folder===f.id);
      const hasKids = f.children || objs.length;
      const fk = 'F:'+f.id;
      out.push(nodeHTML(fk,1,{icon:folderIcon(f.id),label:f.name,kids:!!hasKids}));
      if(TS.open[fk]){
        (f.children||[]).forEach(c=>out.push(nodeHTML('C:'+c,2,{icon:'other',label:c,kids:false,dim:1})));
        objs.forEach(o=>{
          const ok = 'O:'+o.id, subs = SUBS[o.folder]||[];
          out.push(nodeHTML(ok,2,{icon:folderIcon(o.folder),label:o.name,kids:subs.length>0,bold:objChanged(o)}));
          if(TS.open[ok]) subs.forEach(([sub,lab])=>{
            const arr = subArr(o,sub), sk='S:'+o.id+':'+sub;
            out.push(nodeHTML(sk,3,{icon:SUB_ICON[sub],label:lab,kids:!!(arr&&arr.length)}));
            if(TS.open[sk] && arr) arr.forEach((it,i)=>out.push(nodeHTML('A:'+o.id+':'+sub+':'+i,4,{icon:SUB_ICON[sub]==='tab'?'tab':SUB_ICON[sub],label:itemName(it),kids:false})));
          });
        });
      }
    });
  }
  t.innerHTML = out.join('');
  t.scrollTop = top;
  renderCfgBar();
}
function renderCfgBar(){
  const b = $('#cfg-bar'); if(!b) return;
  b.innerHTML = `<button data-cb="add" title="Добавить (Ins)">${ico('add',16)}</button><button data-cb="edit" title="Изменить (F2)">${ico('edit',16)}</button><button data-cb="del" title="Удалить (Del)">${ico('del',16)}</button><span class="tsep"></span><button data-cb="props" title="Свойства (Alt+Enter)">${ico('props',16)}</button>`;
}
function parseKey(k){
  const p = String(k||'').split(':');
  return {t:p[0], a:p[1], b:p[2], c:p[3]};
}
function selectNode(k){
  TS.sel = k;
  $$('#cfg-tree .tn').forEach(n=>n.classList.toggle('sel', n.dataset.k===k));
  const n = parseKey(k);
  if(PAL.open){
    if(n.t==='O'){ const o=OBJ_BY_ID(n.a); if(o) palShow(palObject(o)); }
    else if(n.t==='A'){ const o=OBJ_BY_ID(n.a); if(o){ const it=subArr(o,n.b)[+n.c]; if(it!=null) palShow(palItem(o,n.b,+n.c,()=>later('tree',renderTree))); } }
  }
}
function toggleNode(k){ TS.open[k]=!TS.open[k]; renderTree(); }
document.addEventListener('click',e=>{
  const tn = e.target.closest('#cfg-tree .tn');
  if(tn){
    const k = tn.dataset.k;
    $('#cfg-tree').focus();
    selectNode(k);
    if(e.target.closest('.tg') && !e.target.closest('.tg.none')) toggleNode(k);
    return;
  }
  const cb = e.target.closest('[data-cb]');
  if(cb){
    const k = cb.dataset.cb;
    if(k==='add') treeAdd(); else if(k==='edit') treeOpen(); else if(k==='del') treeDelete(); else if(k==='props') palForActive();
  }
});
document.addEventListener('dblclick',e=>{
  const tn = e.target.closest('#cfg-tree .tn'); if(!tn) return;
  const k = tn.dataset.k, n = parseKey(k);
  if(n.t==='R'||n.t==='F'||n.t==='C'){ if(!tn.querySelector('.tg.none')) toggleNode(k); return; }
  treeOpen(k);
});
document.addEventListener('contextmenu',e=>{
  const tn = e.target.closest('#cfg-tree .tn');
  if(!tn){ if(e.target.closest('#cfg-tree')) e.preventDefault(); return; }
  e.preventDefault();
  const k = tn.dataset.k; selectNode(k);
  const n = parseKey(k);
  let items = [];
  if(n.t==='F'){
    const has = !!KINDS[n.a];
    items = [{t:'Добавить',k:'Ins',ic:'add',fn:()=>treeAdd(k),dis:!has},'-',{t:TS.open[k]?'Свернуть':'Развернуть',fn:()=>toggleNode(k)}];
  } else if(n.t==='O'){
    const o = OBJ_BY_ID(n.a);
    items = [{t:'Изменить',k:'F2',ic:'edit',fn:()=>openObj(o.id)},{t:'Добавить',k:'Ins',ic:'add',fn:()=>createObj(o.folder)},{t:'Удалить',k:'Del',ic:'del',fn:()=>deleteObj(o.id)},'-'];
    if(hasObjModule(o)) items.push({t:'Открыть модуль объекта',fn:()=>openModule(o.id,'obj')});
    items.push({t:'Открыть модуль менеджера',fn:()=>openModule(o.id,'mgr')},'-',{t:'Свойства',k:'Alt+Enter',ic:'props',fn:()=>{ palShow(palObject(o),'Имя'); }});
  } else if(n.t==='S'){
    const o = OBJ_BY_ID(n.a), can = !!subArr(o,n.b);
    items = [{t:'Добавить',k:'Ins',ic:'add',fn:()=>treeAdd(k),dis:!can},'-',{t:TS.open[k]?'Свернуть':'Развернуть',fn:()=>toggleNode(k)}];
  } else if(n.t==='A'){
    const o = OBJ_BY_ID(n.a);
    items = [{t:'Изменить',k:'F2',ic:'edit',fn:()=>treeOpen(k)},{t:'Добавить',k:'Ins',ic:'add',fn:()=>treeAdd('S:'+n.a+':'+n.b)},{t:'Удалить',k:'Del',ic:'del',fn:()=>treeDelete(k)},'-',{t:'Свойства',k:'Alt+Enter',ic:'props',fn:()=>palShow(palItem(o,n.b,+n.c,()=>later('tree',renderTree)),'Имя')}];
  } else if(n.t==='R'){
    items = [{t:'Открыть модуль управляемого приложения',fn:stub('Модуль управляемого приложения')},{t:'Свойства',k:'Alt+Enter',fn:stub('Свойства конфигурации')}];
  } else return;
  ctx(e.clientX,e.clientY,items);
});
const hasObjModule = o=>['catalogs','docs','reports','processors','regInfo','regAccum'].indexOf(o.folder)>=0;

/* действия из дерева */
function treeAdd(key){
  const n = parseKey(key||TS.sel);
  if(n.t==='F'){ if(!KINDS[n.a]){ msgPush('В учебной версии нельзя добавлять объекты этого типа.'); return; } createObj(n.a); }
  else if(n.t==='O'){ const o=OBJ_BY_ID(n.a); createObj(o.folder); }
  else if(n.t==='S'||n.t==='A'){ const o=OBJ_BY_ID(n.a); if(!o||!subArr(o,n.b)){ msgPush('Здесь добавлять нечего.'); return; } addSubItem(o, n.b); }
  else msgPush('Выбери папку или объект в дереве конфигурации.');
}
function treeOpen(key){
  const n = parseKey(key||TS.sel);
  if(n.t==='O'){ openObj(n.a); }
  else if(n.t==='S'){ const o=OBJ_BY_ID(n.a); if(subArr(o,n.b)) openObj(o.id,'Данные'); else openObj(o.id,'Формы'); }
  else if(n.t==='A'){ const o=OBJ_BY_ID(n.a); if(n.b==='tabs'){ openTabWin(o,+n.c); } else { openObj(o.id, o.folder==='enums'?'Данные':'Данные', {sub:n.b, idx:+n.c}); } }
  else if(n.t==='F'||n.t==='R'){ toggleNode(key||TS.sel); }
}
function treeDelete(key){
  const n = parseKey(key||TS.sel);
  if(n.t==='O') deleteObj(n.a);
  else if(n.t==='A'){ const o=OBJ_BY_ID(n.a); delSubItem(o,n.b,+n.c); }
  else msgPush('Выбери объект или реквизит, который нужно удалить.');
}
document.addEventListener('keydown',e=>{
  if(S.front!=='cfg' || DLG.length) return;
  const inTree = e.target.id==='cfg-tree';
  if(e.key==='F5'||(e.key==='F5'&&e.ctrlKey)){ e.preventDefault(); startDebug(); return; }
  if(e.key==='F7'&&e.ctrlKey){ e.preventDefault(); checkActiveModule(); return; }
  if(e.key==='F7'){ e.preventDefault(); updateDb(); return; }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){ e.preventDefault(); saveActive(); return; }
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'&&activeModule()){ e.preventDefault(); findInModule(); return; }
  if(e.altKey&&e.key==='Enter'){ e.preventDefault(); palForActive(); return; }
  if(!inTree) return;
  if(e.key==='Insert'){ e.preventDefault(); treeAdd(); }
  else if(e.key==='Delete'){ e.preventDefault(); treeDelete(); }
  else if(e.key==='F2'||e.key==='Enter'){ e.preventDefault(); treeOpen(); }
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){
    e.preventDefault(); const ns=$$('#cfg-tree .tn'); const i=ns.findIndex(n=>n.dataset.k===TS.sel); const j=Math.max(0,Math.min(ns.length-1,i+(e.key==='ArrowDown'?1:-1))); if(ns[j]){ selectNode(ns[j].dataset.k); ns[j].scrollIntoView({block:'nearest'}); }
  } else if(e.key==='ArrowRight'){ const k=TS.sel; if(k&&!TS.open[k]){ const tn=$('#cfg-tree .tn.sel'); if(tn&&!tn.querySelector('.tg.none')) toggleNode(k); } }
  else if(e.key==='ArrowLeft'){ const k=TS.sel; if(k&&TS.open[k]) toggleNode(k); }
});

/* ───────────── создание, удаление объектов ───────────── */
function createObj(folder){
  const K = KINDS[folder]; if(!K){ msgPush('В учебной версии нельзя добавлять объекты этого типа.'); return null; }
  const name = nextName(K.def, config.objects.filter(o=>o.folder===folder).map(o=>o.name));
  const o = {id:uid('o'), name, synonym:synFromName(name), type:K.one, folder, comment:'', attributes:[], module:''};
  normObj(o); config.objects.push(o);
  if(folder==='enums') config.enums[o.id]=[];
  save();
  TS.open['R']=true; TS.open['F:'+folder]=true; TS.sel='O:'+o.id;
  renderTree();
  const el = $('#cfg-tree .tn.sel'); if(el) el.scrollIntoView({block:'nearest'});
  openObj(o.id, 'Основные', {focusName:true});
  return o;
}
async function deleteObj(id){
  const o = OBJ_BY_ID(id); if(!o) return;
  const r = await ask('Удалить объект «'+kindName(o)+'.'+o.name+'»?',{title:'Конфигуратор',icon:'q'});
  if(r!==0) return;
  for(const w of WM.wins.filter(x=>x.objId===id)){ w.dirty=false; await wmClose(w); }
  config.objects = config.objects.filter(x=>x.id!==id);
  delete config.records[id]; delete config.enums[id];
  config.documents = config.documents.filter(d=>d.typeId!==id);
  save(); TS.sel=null; renderTree(); if(PAL.open) palHide();
}

/* ───────────── окно «Пользователи», проверка конфигурации ───────────── */
function openUsers(){
  wmOpen('users',{title:'Пользователи',icon:'user',w:520,h:300,kind:'users',build:w=>{
    w.body.innerHTML = `<div class="listwin"><div class="lwtools"><button class="tb" title="Добавить">${ico('add',16)}</button><button class="tb" title="Изменить">${ico('edit',16)}</button></div>
      <table class="gtbl"><thead><tr><th>Имя</th><th>Полное имя</th><th>Аутентификация</th></tr></thead><tbody><tr class="sel"><td>${ico('user',14)} Администратор</td><td>Администратор</td><td>Пароль 1С:Предприятия</td></tr></tbody></table></div>`;
  }});
}
function allModules(){
  const out=[]; config.objects.forEach(o=>{ if(o.module&&o.module.trim()) out.push({o,kind:'obj',code:o.module}); if(o.mgrModule&&o.mgrModule.trim()) out.push({o,kind:'mgr',code:o.mgrModule}); });
  return out;
}
function checkConfig(){
  msgClear(); let n=0;
  allModules().forEach(m=>{ const er=syntaxCheck(m.code,m.o,m.kind); er.forEach(x=>{ msgPush(x.text,{go:()=>openModule(m.o.id,m.kind,x.line)}); n++; }); });
  const names={}; config.objects.forEach(o=>{ const k=o.folder+':'+N(o.name); if(names[k]) { msgPush('Объект «'+o.name+'» дублируется.'); n++; } names[k]=1; });
  if(!n) msgPush('Проверка конфигурации завершена. Ошибок не обнаружено.');
}

/* ───────────── обновление конфигурации БД и запуск ───────────── */
function dbDiff(){
  const rows=[]; const dbObjs=config.db.objects||[];
  config.objects.forEach(o=>{ const d=dbObjs.find(x=>x.id===o.id); if(!d) rows.push([kindName(o)+'.'+o.name,'добавление']); else if(objChanged(o)) rows.push([kindName(o)+'.'+o.name,'изменение']); });
  dbObjs.forEach(d=>{ if(!config.objects.find(x=>x.id===d.id)) rows.push([(KINDS[d.folder]||{one:'Объект'}).one+'.'+d.name,'удаление']); });
  return rows;
}
function applyDb(){ config.db = snap(); save(); renderTree(); }
async function updateDb(){
  const rows = dbDiff();
  if(!rows.length){ msg('Конфигурация базы данных не требует обновления: она совпадает с основной конфигурацией.'); return; }
  const body = `<div class="rs-h">Будут выполнены изменения в структуре информационной базы:</div><div class="rs-box"><table class="gtbl"><thead><tr><th>Объект</th><th>Операция</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${esc(r[0])}</td><td>${r[1]}</td></tr>`).join('')}</tbody></table></div>`;
  const r = await dlg({title:'Реструктуризация информационной базы', w:480, body, cls:'dform',
    buttons:[{t:'Принять',v:true,def:1},{t:'Отмена',v:false,cancel:1}]});
  if(r) applyDb();
}
async function startDebug(){
  if(dbChanged()){
    const r = await ask('Конфигурация базы данных не соответствует основной конфигурации.\nОбновить конфигурацию базы данных?',{buttons:['Да','Нет','Отмена']});
    if(r===2 || r==null) return;
    if(r===0) applyDb();
  }
  openApp('ep'); epRefresh();
}


/* =====================================================================
   КОНФИГУРАТОР: окно редактирования объекта (бежевые закладки слева),
   списки реквизитов, палитра свойств, окно табличной части.
   ===================================================================== */
const OTABS = {
  catalogs:['Основные','Подсистемы','Функциональные опции','Иерархия','Владельцы','Данные','Нумерация','Формы','Поле ввода','Команды','Макеты','Ввод на основании','Права','Обмен данными','Прочее'],
  docs:['Основные','Подсистемы','Функциональные опции','Данные','Нумерация','Формы','Движения','Команды','Макеты','Ввод на основании','Права','Обмен данными','Прочее'],
  enums:['Основные','Подсистемы','Функциональные опции','Данные','Формы','Команды','Макеты','Права','Прочее'],
  reports:['Основные','Подсистемы','Функциональные опции','Данные','Формы','Макеты','Команды','Права','Прочее'],
  processors:['Основные','Подсистемы','Данные','Формы','Макеты','Команды','Права','Прочее'],
  regInfo:['Основные','Подсистемы','Функциональные опции','Данные','Формы','Команды','Макеты','Права','Прочее'],
  regAccum:['Основные','Подсистемы','Функциональные опции','Данные','Формы','Команды','Макеты','Права','Прочее'],
  journals:['Основные','Подсистемы','Функциональные опции','Данные','Формы','Команды','Макеты','Права','Прочее'],
  const:['Основные','Формы','Права','Прочее']
};
const P = (o,k,d)=>{ const p=o.props||{}; return p[k]==null?d:p[k]; };
const setP = (o,k,v)=>{ o.props=o.props||{}; o.props[k]=v; save(); };
const winTitleFor = o=>kindName(o)+' '+o.name;

/* ───────────── имена ───────────── */
function badName(msgTxt){ return msg(msgTxt,{icon:'w'}); }
function checkObjName(o,v){
  if(!v) return 'Имя не может быть пустым.';
  if(!validName(v)) return 'Имя «'+v+'» содержит недопустимые символы. Имя может состоять из букв, цифр и знака подчеркивания и не должно начинаться с цифры.';
  if(config.objects.some(x=>x!==o&&x.folder===o.folder&&N(x.name)===N(v))) return 'Объект «'+kindName(o)+'.'+v+'» уже существует.';
  return null;
}
function applyObjName(o,v){
  const old = o.name; if(v===old) return;
  o.name = v;
  if(o.synAuto!==false && (!o.synonym || o.synonym===synFromName(old))){
    o.synonym = synFromName(v);
    $$('[data-f="syn"]').forEach(i=>{ i.value=o.synonym; });
    const si = $('#cfg-pal [data-prow="1"] input'); if(si && PAL.spec && PAL.spec.kind==='obj' && PAL.tab===0) si.value=o.synonym;
  }
  config.documents.forEach(d=>{ if(d.typeId===o.id) d.typeName=v; });
  save();
  WM.wins.filter(x=>x.objId===o.id).forEach(x=>setWinTitle(x, x.titleFn?x.titleFn(o):winTitleFor(o)));
  if(PAL.open && PAL.spec && PAL.spec.kind==='obj' && PAL.spec.objId===o.id){ palTitle('Свойства: '+v); const ni=$('#cfg-pal [data-prow="0"] input'); if(ni && PAL.tab===0 && document.activeElement!==ni) ni.value=v; }
  later('tree',renderTree);
}
function nameSetter(o){
  return (v,live)=>{
    v = String(v).trim(); const err = checkObjName(o,v);
    if(live){ if(!err) applyObjName(o,v); return true; }
    if(err){ badName(err); return false; }
    applyObjName(o,v); return true;
  };
}
function palTitle(t){ if(PAL.spec) PAL.spec.title=t; const e=$('#cfg-pal .dct'); if(e) e.textContent=t; }

/* ───────────── палитры свойств ───────────── */
function palObject(o){
  const hier = o.folder==='catalogs';
  const dataRows = [];
  if(hier) dataRows.push({l:'Иерархический',k:'check',get:()=>!!P(o,'hier',false),set:v=>{ setP(o,'hier',!!v); return true; }},{l:'Длина кода',get:()=>String(P(o,'codeLen',9)),set:v=>{ setP(o,'codeLen',v); return true; }},{l:'Длина наименования',get:()=>String(P(o,'nameLen',25)),set:v=>{ setP(o,'nameLen',v); return true; }});
  if(o.folder==='docs') dataRows.push({l:'Проведение',k:'sel',opts:['Разрешить','Запретить'],get:()=>P(o,'post','Разрешить'),set:v=>{ setP(o,'post',v); return true; }},{l:'Автонумерация',k:'check',get:()=>!!P(o,'autonum',true),set:v=>{ setP(o,'autonum',!!v); return true; }});
  if(o.folder==='regAccum') dataRows.push({l:'Вид регистра',k:'sel',opts:['Обороты','Остатки'],get:()=>P(o,'rkind','Обороты'),set:v=>{ setP(o,'rkind',v); return true; }});
  if(o.folder==='regInfo') dataRows.push({l:'Периодичность',k:'sel',opts:['Непериодический','В пределах секунды','В пределах дня','В пределах месяца'],get:()=>P(o,'per','Непериодический'),set:v=>{ setP(o,'per',v); return true; }});
  if(o.folder==='const') dataRows.push({l:'Тип',k:'type',get:()=>o.vtype,set:v=>{ o.vtype=v; save(); $$('[data-ctypeval]').forEach(e=>{ e.textContent=v; }); return true; }});
  if(!dataRows.length) dataRows.push({l:'Нет настраиваемых свойств',k:'ro',get:()=>''});
  return {kind:'obj', objId:o.id, title:'Свойства: '+o.name, tabs:[
    {name:'Основные',rows:[
      {l:'Имя',get:()=>o.name,set:nameSetter(o)},
      {l:'Синоним',get:()=>o.synonym,set:v=>{ o.synonym=v; o.synAuto=false; save(); $$('[data-f="syn"]').forEach(i=>{ if(i.value!==v) i.value=v; }); return true; }},
      {l:'Комментарий',get:()=>o.comment,set:v=>{ o.comment=v; save(); $$('[data-f="com"]').forEach(i=>{ if(i.value!==v) i.value=v; }); return true; }}]},
    {name:'Данные',rows:dataRows},
    {name:'Использование',rows:[{l:'Подсистемы',k:'ro',get:()=>'Не используется'},{l:'Функциональные опции',k:'ro',get:()=>'Не используется'}]},
    {name:'Представление',rows:[
      {l:'Представление объекта',get:()=>(o.ext||{}).repObj||'',set:v=>{ o.ext=o.ext||{}; o.ext.repObj=v; save(); return true; }},
      {l:'Представление списка',get:()=>(o.ext||{}).repList||'',set:v=>{ o.ext=o.ext||{}; o.ext.repList=v; save(); return true; }}]}
  ]};
}
function itemNameErr(arr,idx,v){
  if(!v) return 'Имя не может быть пустым.';
  if(!validName(v)) return 'Имя «'+v+'» содержит недопустимые символы. Имя может состоять из букв, цифр и знака подчеркивания и не должно начинаться с цифры.';
  if(arr.some((x,j)=>j!==idx&&N(itemName(x))===N(v))) return 'Элемент с именем «'+v+'» уже существует.';
  return null;
}
function palArr(arr, idx, c){
  const it = arr[idx], isStr = typeof it==='string';
  const get = ()=>itemName(arr[idx]);
  const syn = ()=>{ if(isStr) return (c.o.enumSyn||{})[get()]||synFromName(get()); return arr[idx].synonym; };
  const rename = v=>{
    const old = get();
    if(isStr){ arr[idx]=v; const m=c.o.enumSyn=c.o.enumSyn||{}; if(m[old]!=null){ m[v]=m[old]; delete m[old]; } }
    else { const x=arr[idx]; x.name=v; if(x.synAuto!==false && (!x.synonym||x.synonym===synFromName(old))) x.synonym=synFromName(v); }
    save(); palTitle('Свойства: '+v); if(c.patch) c.patch();
    const si = $('#cfg-pal [data-prow="1"] input'); if(si && PAL.tab===0) si.value = syn();
  };
  const rows = [
    {l:'Имя',get,set:(v,live)=>{ v=String(v).trim(); const err=itemNameErr(arr,idx,v); if(live){ if(!err) rename(v); return true; } if(err){ badName(err); return false; } rename(v); return true; }},
    {l:'Синоним',get:syn,set:v=>{ if(isStr){ (c.o.enumSyn=c.o.enumSyn||{})[get()]=v; } else { arr[idx].synonym=v; arr[idx].synAuto=false; } save(); return true; }},
    {l:'Комментарий',get:()=>isStr?'':(arr[idx].comment||''),set:v=>{ if(!isStr){ arr[idx].comment=v; save(); } return true; }}
  ];
  const tabs = [{name:'Основные',rows}];
  if(c.typed) tabs.push({name:'Данные',rows:[
    {l:'Тип',k:'type',get:()=>arr[idx].type||'Строка',set:v=>{ arr[idx].type=v; save(); return true; }},
    {l:'Проверка заполнения',k:'sel',opts:['Не проверять','Выдавать ошибку'],get:()=>arr[idx].fill||'Не проверять',set:v=>{ arr[idx].fill=v; save(); return true; }},
    {l:'Подсказка',get:()=>arr[idx].tip||'',set:v=>{ arr[idx].tip=v; save(); return true; }}]});
  else if(c.tabular) tabs.push({name:'Данные',rows:[{l:'Реквизитов',k:'ro',get:()=>String((arr[idx].attributes||[]).length)}]});
  return {kind:'item', objId:c.o.id, title:'Свойства: '+get(), tabs};
}
function palItem(o,sub,idx,patch){
  return palArr(subArr(o,sub), idx, {o, patch, typed:['attrs','dims','res','cols'].indexOf(sub)>=0, tabular:sub==='tabs'});
}
function palForActive(){
  if(PAL.open){ palHide(); return; }
  const w = wmActive(); let o = null;
  if(w && w.objId) o = OBJ_BY_ID(w.objId);
  else { const n=parseKey(TS.sel); if(n.t==='O'||n.t==='A'||n.t==='S') o=OBJ_BY_ID(n.a); }
  if(o) palShow(palObject(o),'Имя'); else msgPush('Выбери объект в дереве конфигурации или открой его окно.');
}

/* ───────────── списки (реквизиты, значения…) ───────────── */
function subSpec(o,sub){
  const titles = {attrs:'Реквизиты',tabs:'Табличные части',vals:'Значения',dims:'Измерения',res:'Ресурсы',cols:'Графы'};
  return {
    o, sub, title:titles[sub], icon:SUB_ICON[sub], nodeIcon:sub==='tabs'?'tab':'minus', addIcon:sub==='tabs'?'tadd':'add',
    arr:()=>subArr(o,sub),
    make:name=>{
      if(sub==='vals'){ (o.enumSyn=o.enumSyn||{})[name]=synFromName(name); return name; }
      if(sub==='tabs') return {id:uid('t'),name,synonym:synFromName(name),attributes:[]};
      return {name,synonym:synFromName(name),type:sub==='res'?'Число':'Строка',comment:''};
    },
    pal:(i,patch)=>palItem(o,sub,i,patch),
    open: sub==='tabs' ? (i)=>openTabWin(o,i) : null
  };
}
function listUI(host, c){
  let sel = -1;
  const A = ()=>c.arr();
  const patch = ()=>{ const t=$('.li.sel .lt',host); if(t && sel>=0 && A()[sel]!=null) t.textContent=itemName(A()[sel]); later('tree',renderTree); };
  const openPal = focus=>{ if(sel>=0) palShow(c.pal(sel,patch), focus?'Имя':null); };
  function draw(){
    const arr = A(), has = sel>=0;
    host.innerHTML = `<div class="lbt"><button data-lt="add" title="Добавить (Ins)">${ico(c.addIcon||'add',16)}</button><button data-lt="edit" title="Изменить (F2)"${has?'':' disabled'}>${ico('edit',16)}</button><button data-lt="del" title="Удалить (Del)"${has?'':' disabled'}>${ico('del',16)}</button><button data-lt="up" title="Вверх"${has&&sel>0?'':' disabled'}>${ico('up',16)}</button><button data-lt="down" title="Вниз"${has&&sel<arr.length-1?'':' disabled'}>${ico('down',16)}</button><button data-lt="sort" title="Сортировка" disabled>${ico('sort',16)}</button></div>
      <div class="lbx" tabindex="0"><div class="lnode"><span class="mm">−</span>${ico(c.nodeIcon||'minus',16)}<span class="lnl">${esc(c.title)}</span></div>${arr.map((it,i)=>`<div class="li${i===sel?' sel':''}" data-li="${i}">${ico(c.icon,16)}<span class="lt">${esc(itemName(it))}</span></div>`).join('')}</div>`;
  }
  const api = {
    add(){
      const arr = A(); const name = nextName(SUB_BASE[c.sub]||'Элемент', arr.map(itemName));
      arr.push(c.make(name)); save(); sel = arr.length-1; draw();
      TS.open['O:'+c.o.id]=TS.open['O:'+c.o.id]; later('tree',renderTree);
      openPal(true);
    },
    edit(){ if(sel<0) return; if(c.open){ c.open(sel); } else openPal(true); },
    async del(){
      if(sel<0) return; const arr=A(); const nm=itemName(arr[sel]);
      const r = await ask('Удалить «'+nm+'»?',{icon:'q'}); if(r!==0) return;
      removeItem(c.o, c.sub, sel, arr);
      sel = Math.min(sel, arr.length-1); draw(); if(PAL.open && PAL.spec && PAL.spec.kind==='item'){ if(sel>=0) palShow(c.pal(sel,patch)); else palHide(); }
      later('tree',renderTree);
    },
    up(){ if(sel>0){ const a=A(); [a[sel-1],a[sel]]=[a[sel],a[sel-1]]; sel--; save(); draw(); later('tree',renderTree); } },
    down(){ const a=A(); if(sel>=0&&sel<a.length-1){ [a[sel+1],a[sel]]=[a[sel],a[sel+1]]; sel++; save(); draw(); later('tree',renderTree); } },
    select(i){ sel=i; draw(); if(PAL.open && sel>=0) palShow(c.pal(sel,patch)); },
    get sel(){ return sel; }
  };
  host.addEventListener('click',e=>{
    const b = e.target.closest('[data-lt]');
    if(b && !b.disabled){ api[b.dataset.lt] && api[b.dataset.lt](); return; }
    const li = e.target.closest('.li');
    if(li){ sel=+li.dataset.li; $$('.li',host).forEach(x=>x.classList.toggle('sel',x===li)); $$('[data-lt]',host).forEach(x=>{ const k=x.dataset.lt; if(k==='sort') return; const arr=A(); x.disabled = k==='up'?sel<=0 : k==='down'?sel>=arr.length-1 : false; }); if(PAL.open) palShow(c.pal(sel,patch)); return; }
    if(e.target.closest('.lnode')){ sel=-1; draw(); }
  });
  host.addEventListener('dblclick',e=>{ if(e.target.closest('.li')) api.edit(); });
  host.addEventListener('keydown',e=>{
    if(e.key==='Insert'){ e.preventDefault(); api.add(); }
    else if(e.key==='Delete'){ e.preventDefault(); api.del(); }
    else if(e.key==='F2'){ e.preventDefault(); api.edit(); }
    else if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); const n=A().length; if(!n) return; const j=Math.max(0,Math.min(n-1,(sel<0?-1:sel)+(e.key==='ArrowDown'?1:-1))); api.select(j); const f=$('.lbx',host); if(f) f.focus(); }
  });
  draw();
  return api;
}
function removeItem(o,sub,idx,arr){
  arr = arr||subArr(o,sub);
  const it = arr[idx];
  if(sub==='vals' && o.enumSyn) delete o.enumSyn[it];
  arr.splice(idx,1); save();
  if(sub==='tabs'){ WM.wins.filter(x=>x.kind==='tab'&&x.objId===o.id&&x.tabId===(it&&it.id)).forEach(x=>wmClose(x)); }
}
async function delSubItem(o,sub,idx){
  const arr = subArr(o,sub); if(!arr||arr[idx]==null) return;
  const r = await ask('Удалить «'+itemName(arr[idx])+'»?',{icon:'q'}); if(r!==0) return;
  removeItem(o,sub,idx,arr);
  const w = WM.wins.find(x=>x.key==='obj:'+o.id); if(w) w.render();
  TS.sel=null; renderTree();
}
function addSubItem(o,sub){
  const w = openObj(o.id,'Данные'); if(!w) return;
  const L = w.lists && w.lists[sub];
  if(L) L.add();
  else { const arr=subArr(o,sub); const name=nextName(SUB_BASE[sub]||'Элемент',arr.map(itemName)); arr.push(subSpec(o,sub).make(name)); save(); renderTree(); }
}

/* ───────────── окно объекта ───────────── */
function openObj(id, tab, opts){
  const o = OBJ_BY_ID(id); if(!o) return null; opts = opts||{};
  const w = wmOpen('obj:'+id,{title:winTitleFor(o), icon:folderIcon(o.folder), w:680, h:560, kind:'obj', objId:id, build:buildObjWin,
    onFocus:w=>{ if(PAL.open && PAL.spec && PAL.spec.objId!==w.objId){ const oo=OBJ_BY_ID(w.objId); if(oo) palShow(palObject(oo)); } }});
  if(tab && w.tab!==tab) w.go(tab);
  if(opts.sub && w.lists[opts.sub]){ const L=w.lists[opts.sub]; const arr=subArr(o,opts.sub); if(opts.idx!=null && arr[opts.idx]!=null) L.select(opts.idx); if(PAL.open||true) L.edit && opts.sub!=='tabs' && palShow(subSpec(o,opts.sub).pal(opts.idx,()=>later('tree',renderTree)),'Имя'); }
  if(opts.focusName) w.focusName();
  return w;
}
function buildObjWin(w){
  const id = w.objId; w.tab = w.tab||'Основные'; w.lists = {};
  w.body.innerHTML = `<div class="oedit"><div class="otabs"></div><div class="opanel"></div></div>
    <div class="obtns"><button class="obt" data-oa="act">Действия <i class="car"></i></button><span class="sp"></span><button class="obt" data-oa="back">&lt;Назад</button><button class="obt" data-oa="next">Далее&gt;</button><button class="obt" data-oa="close">Закрыть</button><button class="obt" data-oa="help">Справка</button></div>`;
  const tabsEl = $('.otabs',w.body), panel = $('.opanel',w.body);
  const O = ()=>OBJ_BY_ID(id);
  w.render = ()=>{
    const o = O(); if(!o) return;
    const tabs = OTABS[o.folder]||['Основные'];
    tabsEl.innerHTML = tabs.map(t=>`<button class="ot${t===w.tab?' on':''}" data-ot="${esc(t)}">${t===w.tab?'<i class="tri"></i>':''}<span>${esc(t)}</span></button>`).join('');
    w.lists = {}; renderPanel(w,o,panel);
  };
  w.go = t=>{ w.tab=t; w.render(); };
  w.focusName = ()=>{ w.go('Основные'); const i=$('#nm',panel); if(i){ i.focus(); try{ i.select(); }catch(_){} } };
  w.body.addEventListener('click',e=>{
    const o = O(); if(!o) return;
    const ot = e.target.closest('[data-ot]'); if(ot){ w.go(ot.dataset.ot); return; }
    const oa = e.target.closest('[data-oa]');
    if(oa){
      const k = oa.dataset.oa, tabs=OTABS[o.folder]||[], i=tabs.indexOf(w.tab);
      if(k==='close') wmClose(w);
      else if(k==='back'){ if(i>0) w.go(tabs[i-1]); }
      else if(k==='next'){ if(i<tabs.length-1) w.go(tabs[i+1]); }
      else if(k==='help') msgPush('Справка в учебной версии недоступна.');
      else if(k==='act'){ const r=oa.getBoundingClientRect(); ctx(r.left,r.bottom,[{t:'Свойства',k:'Alt+Enter',ic:'props',fn:()=>palShow(palObject(o),'Имя')},hasObjModule(o)?{t:'Открыть модуль объекта',fn:()=>openModule(o.id,'obj')}:null,{t:'Открыть модуль менеджера',fn:()=>openModule(o.id,'mgr')},'-',{t:'Закрыть',fn:()=>wmClose(w)}].filter(Boolean)); }
      return;
    }
    const om = e.target.closest('[data-omod]'); if(om){ openModule(o.id, om.dataset.omod); return; }
    const sd = e.target.closest('[data-std]'); if(sd){ stdAttrs(o); return; }
    const ms = e.target.closest('[data-misc]'); if(ms){ msg('В этой конфигурации «'+ms.dataset.misc+'» не настроены.',{icon:'i'}); return; }
    const ct = e.target.closest('[data-ctype]'); if(ct){ pickType(o.vtype).then(v=>{ if(v){ o.vtype=v; save(); const s=$('[data-ctypeval]',panel); if(s) s.textContent=v; } }); return; }
  });
  panel.addEventListener('input',e=>fieldEvent(e,true));
  panel.addEventListener('change',e=>fieldEvent(e,false));
  function fieldEvent(e,live){
    const o = O(); if(!o) return; const el = e.target, f = el.dataset.f; if(!f) return;
    if(f==='name'){ nameSetter(o)(el.value,live) === false && (el.value=o.name); return; }
    if(f==='syn'){ o.synonym=el.value; o.synAuto=false; save(); if(PAL.open) palRender(); return; }
    if(f==='com'){ o.comment=el.value; save(); return; }
    if(f.indexOf('p:')===0){
      const k=f.slice(2);
      if(el.type==='checkbox') setP(o,k,el.checked);
      else if(el.type==='radio'){ if(el.checked) setP(o,k,el.value); }
      else setP(o,k,el.value);
      return;
    }
    if(f.indexOf('mv:')===0){ o.moves=o.moves||{}; o.moves[f.slice(3)]=el.checked; save(); return; }
  }
  w.titleFn = o=>winTitleFor(o);
  w.render();
}

/* ───────────── содержимое закладок ───────────── */
const frow = (l,c,st)=>`<div class="frow${st?' st':''}"><label>${l}</label><div>${c}</div></div>`;
const inp = (f,v,x)=>`<input type="text" data-f="${f}" value="${esc(v)}" autocomplete="off" spellcheck="false"${x||''}>`;
function renderPanel(w,o,panel){
  const t = w.tab;
  if(t==='Основные') panel.innerHTML = mainHTML(o);
  else if(t==='Данные'){ panel.innerHTML = dataHTML(o); mountLists(w,o,panel); }
  else if(t==='Прочее') panel.innerHTML = miscHTML(o);
  else if(t==='Движения') panel.innerHTML = movesHTML(o);
  else panel.innerHTML = genHTML(o,t);
}
function mainHTML(o){
  const ext = o.ext||{};
  let h = '<div class="fgrid">';
  h += frow('Имя:', `<input type="text" id="nm" data-f="name" value="${esc(o.name)}" autocomplete="off" spellcheck="false">`);
  h += frow('Синоним:', inp('syn',o.synonym));
  h += frow('Комментарий:', inp('com',o.comment));
  if(o.folder==='const') h += frow('Тип:', `<div class="pty big"><span data-ctypeval="1">${esc(o.vtype)}</span><button data-ctype="1" title="Выбрать тип">…</button></div>`);
  if(o.folder==='catalogs'||o.folder==='docs'){
    h += '<div class="fgap"></div>';
    h += frow('Представление объекта:', inp('p:repObj',P(o,'repObj','')), 1);
    h += frow('Расширенное представление объекта:', inp('p:repObjX',P(o,'repObjX','')), 1);
    h += frow('Представление списка:', inp('p:repList',P(o,'repList','')), 1);
    h += frow('Расширенное представление списка:', inp('p:repListX',P(o,'repListX','')), 1);
    h += frow('Пояснение:', `<textarea data-f="p:expl" rows="4">${esc(P(o,'expl',''))}</textarea>`, 1);
  }
  return h+'</div>';
}
function spinner(f,v){ return `<span class="spin"><input type="number" data-f="${f}" value="${esc(v)}" min="0"></span>`; }
function dataHTML(o){
  const L = s=>`<div class="lbhost" data-lh="${s}"></div>`;
  const btns = `<div class="btnrow"><button class="obt wide" data-std="1">Стандартные реквизиты</button><button class="obt wide" data-misc="Характеристики">Характеристики</button></div><div class="btnrow"><button class="obt wide" data-misc="Общие реквизиты">Общие реквизиты</button></div>`;
  const f = o.folder;
  if(f==='catalogs') return `<div class="dpage">
    <div class="nrow"><label>Длина кода</label>${spinner('p:codeLen',P(o,'codeLen',9))}</div>
    <div class="nrow"><label>Длина наименования</label>${spinner('p:nameLen',P(o,'nameLen',25))}</div>
    <div class="gbs"><fieldset><legend>Тип кода</legend><label class="rd"><input type="radio" name="ctype" data-f="p:codeType" value="Число"${P(o,'codeType','Строка')==='Число'?' checked':''}><span>Число</span></label><label class="rd"><input type="radio" name="ctype" data-f="p:codeType" value="Строка"${P(o,'codeType','Строка')==='Строка'?' checked':''}><span>Строка</span></label></fieldset>
    <fieldset><legend>Основное представление</legend><label class="rd"><input type="radio" name="rtype" data-f="p:mainRep" value="В виде кода"${P(o,'mainRep','В виде наименования')==='В виде кода'?' checked':''}><span>В виде кода</span></label><label class="rd"><input type="radio" name="rtype" data-f="p:mainRep" value="В виде наименования"${P(o,'mainRep','В виде наименования')==='В виде наименования'?' checked':''}><span>В виде наименования</span></label></fieldset></div>
    ${L('attrs')}${L('tabs')}${btns}</div>`;
  if(f==='docs'||f==='reports'||f==='processors') return `<div class="dpage">${f==='reports'?`<div class="nrow wide"><label>Основная схема компоновки данных</label><div class="pty big"><span></span><button data-misc="Основная схема компоновки данных" title="Выбрать">…</button></div></div>`:''}${L('attrs')}${L('tabs')}${f==='docs'?btns:''}</div>`;
  if(f==='enums') return `<div class="dpage">${L('vals')}</div>`;
  if(f==='regAccum'||f==='regInfo') return `<div class="dpage"><div class="gbs"><fieldset><legend>${f==='regAccum'?'Вид регистра':'Периодичность'}</legend>${(f==='regAccum'?['Обороты','Остатки']:['Непериодический','В пределах секунды','В пределах дня','В пределах месяца']).map(x=>`<label class="rd"><input type="radio" name="rk" data-f="p:${f==='regAccum'?'rkind':'per'}" value="${x}"${P(o,f==='regAccum'?'rkind':'per',f==='regAccum'?'Обороты':'Непериодический')===x?' checked':''}><span>${x}</span></label>`).join('')}</fieldset></div>${L('dims')}${L('res')}${L('attrs')}</div>`;
  if(f==='journals') return `<div class="dpage">${L('cols')}</div>`;
  if(f==='const') return `<div class="dpage"><div class="gh">У константы нет реквизитов. Тип значения задаётся на закладке «Основные».</div></div>`;
  return `<div class="dpage"></div>`;
}
function mountLists(w,o,panel){
  $$('[data-lh]',panel).forEach(h=>{
    const sub = h.dataset.lh;
    w.lists[sub] = listUI(h, subSpec(o,sub));
  });
}
const GEN = {
  'Подсистемы':[['h','Подсистемы, в которые входит объект:'],['list','Подсистемы','Подсистем нет. Подсистемы создаются в ветке «Общие → Подсистемы».']],
  'Функциональные опции':[['h','Функциональные опции, которые управляют доступностью объекта:'],['list','Функциональные опции','Список пуст.']],
  'Иерархия':[['chk','Иерархический справочник','hier',false],['sel','Вид иерархии','hkind',['Иерархия групп и элементов','Иерархия элементов']],['chk','Группы сверху','gtop',true],['num','Количество уровней иерархии','levels',2]],
  'Владельцы':[['h','Справочники-владельцы:'],['list','Владельцы','Владельцев нет.']],
  'Формы':[['sel','Основная форма элемента','f1',['<не задана>']],['sel','Основная форма списка','f2',['<не задана>']],['sel','Основная форма выбора','f3',['<не задана>']],['list','Формы','Платформа создаст формы автоматически. Отдельные формы в учебной версии не редактируются.']],
  'Поле ввода':[['chk','Быстрый выбор','qs',false],['sel','Ввод по строке','ls',['Не выбран','Только по наименованию','По наименованию и коду']]],
  'Команды':[['list','Команды','Команд нет.']],
  'Макеты':[['list','Макеты','Макетов нет.']],
  'Ввод на основании':[['h','Объекты, на основании которых можно вводить этот объект:'],['list','Вводится на основании','Список пуст.']],
  'Права':[['h','Права доступа задаются ролями (ветка «Общие → Роли»).'],['list','Роли','Ролей пока нет.']],
  'Обмен данными':[['chk','Разрешить загрузку данных','dl',true],['sel','Режим выгрузки','dm',['Не выгружать','Выгружать']]]
};
function genHTML(o,t){
  let spec = GEN[t];
  if(t==='Нумерация') spec = o.folder==='docs'
    ? [['sel','Тип номера','ntype',['Строка','Число']],['num','Длина номера','nlen',9],['chk','Автонумерация','autonum',true],['sel','Периодичность номеров','nper',['Непериодический','В пределах года','В пределах месяца']]]
    : [['chk','Автонумерация','autonum',true],['chk','Контроль уникальности кода','uniq',true],['sel','Режим автонумерации','nmode',['В пределах справочника','Внутри владельца','Внутри группы']]];
  if(!spec) spec = [['h','Для этой закладки нет настраиваемых параметров.']];
  return '<div class="gpage">'+spec.map(r=>{
    const k=r[0];
    if(k==='h') return `<div class="gh">${esc(r[1])}</div>`;
    if(k==='chk') return `<label class="ck"><input type="checkbox" data-f="p:${r[2]}"${P(o,r[2],r[3])?' checked':''}><span>${esc(r[1])}</span></label>`;
    if(k==='sel') return frow(esc(r[1])+':',`<select data-f="p:${r[2]}">${r[3].map(x=>`<option${P(o,r[2],r[3][0])===x?' selected':''}>${esc(x)}</option>`).join('')}</select>`);
    if(k==='num') return frow(esc(r[1])+':',spinner('p:'+r[2],P(o,r[2],r[3])));
    if(k==='list') return `<div class="gl"><div class="glh">${esc(r[1])}</div><div class="glb"><i>${esc(r[2])}</i></div></div>`;
    return '';
  }).join('')+'</div>';
}
function movesHTML(o){
  const regs = config.objects.filter(r=>r.folder==='regAccum'||r.folder==='regInfo');
  return `<div class="gpage">${frow('Проведение:',`<select data-f="p:post">${['Разрешить','Запретить'].map(x=>`<option${P(o,'post','Разрешить')===x?' selected':''}>${x}</option>`).join('')}</select>`)}
    ${frow('Оперативное проведение:',`<select data-f="p:oper">${['Разрешить','Запретить'].map(x=>`<option${P(o,'oper','Разрешить')===x?' selected':''}>${x}</option>`).join('')}</select>`)}
    <div class="gl"><div class="glh">Регистры, по которым документ делает движения</div><div class="glb">${regs.length?regs.map(r=>`<label class="ck"><input type="checkbox" data-f="mv:${r.id}"${(o.moves||{})[r.id]?' checked':''}><span>${esc(kindName(r))}.${esc(r.name)}</span></label>`).join(''):'<i>Регистров пока нет. Создай регистр накопления в дереве конфигурации.</i>'}</div></div>
    <div class="btnrow"><button class="obt wide" data-misc="Конструктор движений">Конструктор движений</button></div></div>`;
}
function miscHTML(o){
  return `<div class="gpage"><div class="gl"><div class="glh">Модули</div><div class="glb mods">${hasObjModule(o)?'<button class="obt wide" data-omod="obj">Открыть модуль объекта</button>':''}<button class="obt wide" data-omod="mgr">Открыть модуль менеджера</button></div></div>
    <label class="ck"><input type="checkbox" data-f="p:help"${P(o,'help',false)?' checked':''}><span>Включать в содержание справки</span></label></div>`;
}
function stdAttrs(o){
  const R = {
    catalogs:[['Ссылка','Ссылка'],['ПометкаУдаления','Пометка удаления'],['Предопределенный','Предопределенный'],['ИмяПредопределенныхДанных','Имя предопределенных данных'],['Код','Код'],['Наименование','Наименование']],
    docs:[['Ссылка','Ссылка'],['ПометкаУдаления','Пометка удаления'],['Номер','Номер'],['Дата','Дата'],['Проведен','Проведен']]
  }[o.folder] || [['Ссылка','Ссылка']];
  dlg({title:'Стандартные реквизиты', w:420, cls:'dform', body:`<table class="gtbl"><thead><tr><th>Реквизит</th><th>Синоним</th></tr></thead><tbody>${R.map(r=>`<tr><td>${ico('attr',14)} ${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</tbody></table>`, buttons:[{t:'Закрыть',v:true,def:1,cancel:1}]});
}

/* ───────────── окно табличной части ───────────── */
function openTabWin(o, idx){
  const t = (o.tabulars||[])[idx]; if(!t) return;
  if(!t.id){ t.id = uid('t'); save(); }
  const w = wmOpen('tab:'+o.id+':'+t.id,{title:kindName(o)+' '+o.name+': '+t.name, icon:'tab', w:520, h:400, kind:'tab', objId:o.id, tabId:t.id,
    titleFn:null,
    build:w=>{
      w.body.innerHTML = `<div class="tabwin"><div class="lbhost"></div></div><div class="obtns"><span class="sp"></span><button class="obt" data-ta="close">Закрыть</button></div>`;
      const c = {o, sub:'attrs', title:'Реквизиты', icon:'attr', nodeIcon:'minus', addIcon:'add',
        arr:()=>t.attributes,
        make:name=>({name,synonym:synFromName(name),type:'Строка',comment:''}),
        pal:(i,patch)=>palArr(t.attributes,i,{o,patch,typed:true})};
      w.list = listUI($('.lbhost',w.body), c);
      w.body.addEventListener('click',e=>{ if(e.target.closest('[data-ta="close"]')) wmClose(w); });
    }});
  return w;
}


/* =====================================================================
   КОНФИГУРАТОР: редактор модуля (подсветка как в 1С), проверка синтаксиса.
   Текст модуля хранится в o.module (модуль объекта) и o.mgrModule
   (модуль менеджера). Сохраняется по Ctrl+S / кнопке «Сохранить».
   ===================================================================== */
const KW = new Set(('процедура конецпроцедуры функция конецфункции если тогда иначеесли иначе конецесли для каждого из по цикл конеццикла пока возврат продолжить прервать попытка исключение конецпопытки вызватьисключение новый перем экспорт знач и или не истина ложь неопределено null выполнить перейти').split(' '));
const lc = s=>s.toLowerCase().replace(/ё/g,'е');
function hlLine(s){
  let out = '', i = 0; const n = s.length;
  const wr = (c,t)=>{ out += c?`<span class="${c}">${esc(t)}</span>`:esc(t); };
  const trimmed = s.replace(/^\s+/,'');
  if(trimmed.charAt(0)==='&' ){ wr('d',s); return out; }
  if(trimmed.charAt(0)==='#'){ wr('d',s); return out; }
  while(i<n){
    const ch = s.charAt(i);
    if(ch==='/' && s.charAt(i+1)==='/'){ wr('c',s.slice(i)); break; }
    if(ch==='"'){
      let j=i+1;
      while(j<n){ if(s.charAt(j)==='"'){ if(s.charAt(j+1)==='"'){ j+=2; continue; } j++; break; } j++; }
      wr('s',s.slice(i,j)); i=j; continue;
    }
    if(/[0-9]/.test(ch)){ let j=i; while(j<n && /[0-9.]/.test(s.charAt(j))) j++; wr('n',s.slice(i,j)); i=j; continue; }
    if(/[A-Za-zА-Яа-яЁё_]/.test(ch)){
      let j=i; while(j<n && /[A-Za-zА-Яа-яЁё_0-9]/.test(s.charAt(j))) j++;
      const w = s.slice(i,j); wr(KW.has(lc(w))?'k':'i', w); i=j; continue;
    }
    wr('',ch); i++;
  }
  return out;
}
function hlAll(text){ return text.split('\n').map(hlLine).join('\n')+'\n'; }

/* ───────────── проверка синтаксиса ───────────── */
const BLOCK_CLOSE = {конецпроцедуры:'процедура', конецфункции:'функция', конецесли:'если', конеццикла:'цикл', конецпопытки:'попытка'};
const CLOSE_NAME = {процедура:'КонецПроцедуры', функция:'КонецФункции', если:'КонецЕсли', цикл:'КонецЦикла', попытка:'КонецПопытки'};
function syntaxCheck(code, o, kind){
  const errs = [];
  const pre = '{'+kindName(o)+'.'+o.name+'.'+(kind==='mgr'?'МодульМенеджера':'МодульОбъекта');
  const E = (line,col,text)=>errs.push({line, text:pre+'('+line+','+col+')}: '+text});
  const lines = code.split('\n');
  const clean = lines.map(l=>l.replace(/"([^"]|"")*"/g,'""').replace(/\/\/.*$/,'').trim());
  const stack = [];
  const sig = i=>{ for(let j=i+1;j<lines.length;j++){ if(clean[j] && clean[j].charAt(0)!=='&' && clean[j].charAt(0)!=='#') return j; } return -1; };
  for(let i=0;i<lines.length;i++){
    const t = clean[i]; if(!t) continue;
    if(t.charAt(0)==='&' || t.charAt(0)==='#') continue;
    const words = t.match(/[A-Za-zА-Яа-яЁё_][A-Za-zА-Яа-яЁё_0-9]*/g)||[];
    const w0 = lc(words[0]||'');
    const lineLC = lc(t);
    const hasWord = k=>words.some(x=>lc(x)===k);
    if(w0==='процедура' || w0==='функция'){
      if(stack.length){ E(i+1,1,'Ожидается ключевое слово \''+CLOSE_NAME[stack[stack.length-1].k]+'\''); }
      if(!/\(/.test(t) || !/\)/.test(t)) E(i+1,t.length+1,'Ожидается символ \'(\' или \')\' в заголовке');
      stack.push({k:w0,line:i+1}); continue;
    }
    if(BLOCK_CLOSE[w0]){
      const need = BLOCK_CLOSE[w0];
      const top = stack[stack.length-1];
      if(!top){ E(i+1,1,'Неожиданное ключевое слово \''+words[0]+'\''); }
      else if(top.k!==need){ E(i+1,1,'Ожидается ключевое слово \''+CLOSE_NAME[top.k]+'\''); stack.pop(); if(stack.length && stack[stack.length-1].k===need) stack.pop(); }
      else stack.pop();
      continue;
    }
    if(w0==='если' || w0==='иначеесли'){
      let ok = hasWord('тогда'); const nx = sig(i); if(!ok && nx>=0 && /^тогда/.test(lc(clean[nx]))) ok = true;
      if(!ok) E(i+1,t.length+1,'Ожидается ключевое слово \'Тогда\'');
      if(w0==='если') stack.push({k:'если',line:i+1}); else if(!stack.length || stack[stack.length-1].k!=='если') E(i+1,1,'Неожиданное ключевое слово \'ИначеЕсли\'');
      continue;
    }
    if(w0==='иначе'){ if(!stack.length || stack[stack.length-1].k!=='если') E(i+1,1,'Неожиданное ключевое слово \'Иначе\''); continue; }
    if(w0==='для' || w0==='пока'){
      let ok = hasWord('цикл'); const nx = sig(i); if(!ok && nx>=0 && /^цикл/.test(lc(clean[nx]))) ok = true;
      if(!ok) E(i+1,t.length+1,'Ожидается ключевое слово \'Цикл\'');
      stack.push({k:'цикл',line:i+1}); continue;
    }
    if(w0==='попытка'){ stack.push({k:'попытка',line:i+1,exc:false}); continue; }
    if(w0==='исключение'){ const top=stack[stack.length-1]; if(!top||top.k!=='попытка') E(i+1,1,'Неожиданное ключевое слово \'Исключение\''); else top.exc=true; continue; }
    if(w0==='цикл' || w0==='тогда') continue;
    /* обычный оператор: нужна «;» (последний оператор перед закрывающим словом можно без неё) */
    if(!stack.length) continue;
    if(/[;,(+\-*/=<>|]$/.test(t)) continue;
    const nx = sig(i);
    if(nx<0) continue;
    const nt = clean[nx], nw = lc((nt.match(/[A-Za-zА-Яа-яЁё_]+/)||[''])[0]);
    if(BLOCK_CLOSE[nw] || nw==='иначе' || nw==='иначеесли' || nw==='исключение') continue;
    if(/^[)+\-*/.,=<>|]/.test(nt)) continue;
    E(i+1,t.length+1,'Ожидается оператор (;)');
  }
  stack.forEach(s=>E(s.line,1,'Ожидается ключевое слово \''+CLOSE_NAME[s.k]+'\''));
  return errs;
}

/* ───────────── окно модуля ───────────── */
function modTitle(o,kind){ return kindName(o)+' '+o.name+': '+(kind==='mgr'?'Модуль менеджера':'Модуль объекта'); }
function openModule(id, kind, line){
  const o = OBJ_BY_ID(id); if(!o) return null;
  const w = wmOpen('mod:'+kind+':'+id,{title:modTitle(o,kind), icon:'docs', w:700, h:520, kind:'module', objId:id, mkind:kind, build:buildModule,
    titleFn:o=>modTitle(o,kind),
    onClose:async w=>{
      if(!w.dirty) return true;
      const r = await ask('Модуль «'+modTitle(OBJ_BY_ID(w.objId)||o,kind)+'» был изменен.\nСохранить изменения?',{buttons:['Да','Нет','Отмена']});
      if(r===2||r==null) return false;
      if(r===0) w.save();
      return true;
    },
    onFocus:w=>{ updatePos(w); }});
  if(line) gotoLine(w,line);
  return w;
}
function buildModule(w){
  const o = OBJ_BY_ID(w.objId), key = w.mkind==='mgr'?'mgrModule':'module';
  w.body.innerHTML = `<div class="mtool"><button class="tb" data-m="save" title="Сохранить (Ctrl+S)">${ico('save',16)}</button><span class="tsep"></span><button class="tb" data-m="check" title="Проверить модуль (Ctrl+F7)">${ico('check',16)}</button><span class="tsep"></span><button class="tb" data-m="undo" title="Отменить">${ico('undo',16)}</button><button class="tb" data-m="redo" title="Вернуть">${ico('redo',16)}</button><span class="tsep"></span><button class="tb" data-m="find" title="Найти (Ctrl+F)">${ico('find',16)}</button></div>
    <div class="medit"><div class="mgut"><pre></pre></div><div class="mcode"><pre class="mhl"></pre><textarea class="mta" wrap="off" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off"></textarea></div></div>`;
  const ta = $('.mta',w.body), hl = $('.mhl',w.body), gut = $('.mgut pre',w.body);
  w.ta = ta; w.dirty = false; ta.value = o[key]||'';
  const paint = ()=>{
    const v = ta.value;
    hl.innerHTML = hlAll(v);
    const lines = v.split('\n');
    gut.innerHTML = lines.map(l=>/^\s*(процедура|функция)\s/i.test(l)?'<i class="fold">−</i>':'<i></i>').join('\n')+'\n';
    sync();
  };
  const sync = ()=>{ hl.scrollTop = ta.scrollTop; hl.scrollLeft = ta.scrollLeft; gut.style.transform = 'translateY('+(-ta.scrollTop)+'px)'; };
  w.paint = paint;
  w.save = ()=>{
    const oo = OBJ_BY_ID(w.objId); if(!oo) return;
    oo[key] = ta.value; save(); w.dirty = false; setWinTitle(w, modTitle(oo,w.mkind)); later('tree',renderTree);
    $('#cfg-hint').textContent = 'Модуль сохранён';
  };
  w.titleFn = oo=>modTitle(oo,w.mkind);
  const mark = ()=>{ if(!w.dirty){ w.dirty = true; } };
  ta.addEventListener('input',()=>{
    if(/[“”„«»‘’]/.test(ta.value)){ const s=ta.selectionStart, e=ta.selectionEnd; ta.value = ta.value.replace(/[“”„«»]/g,'"').replace(/[‘’]/g,"'"); ta.setSelectionRange(s,e); }
    mark(); paint(); updatePos(w);
  });
  ta.addEventListener('scroll',sync);
  ta.addEventListener('keyup',()=>updatePos(w)); ta.addEventListener('click',()=>updatePos(w));
  ta.addEventListener('keydown',e=>{
    if(e.key==='Tab' && !e.ctrlKey && !e.altKey){
      e.preventDefault();
      if(!document.execCommand('insertText',false,'\t')){ ta.setRangeText('\t',ta.selectionStart,ta.selectionEnd,'end'); ta.dispatchEvent(new Event('input')); }
    } else if(e.key==='Enter' && !e.ctrlKey && !e.altKey && !e.shiftKey){
      const v = ta.value, s = ta.selectionStart, ls = v.lastIndexOf('\n',s-1)+1, ind = (v.slice(ls,s).match(/^[ \t]*/)||[''])[0];
      e.preventDefault();
      const ins = '\n'+ind;
      if(!document.execCommand('insertText',false,ins)){ ta.setRangeText(ins,ta.selectionStart,ta.selectionEnd,'end'); ta.dispatchEvent(new Event('input')); }
    }
  });
  w.body.addEventListener('click',e=>{
    const b = e.target.closest('[data-m]'); if(!b) return;
    const k = b.dataset.m;
    if(k==='save') w.save();
    else if(k==='check') checkModuleWin(w);
    else if(k==='find') findInModule();
    else { ta.focus(); try{ document.execCommand(k); }catch(_){} }
  });
  paint();
  if(!o[key] && !w.noFocus) setTimeout(()=>{ try{ ta.focus(); }catch(_){} },30);
}
function updatePos(w){
  const p = $('#cfg-pos'); if(!p) return;
  if(!w || w.kind!=='module'){ p.textContent=''; return; }
  const v = w.ta.value, s = w.ta.selectionStart, before = v.slice(0,s), ln = before.split('\n').length, col = s-before.lastIndexOf('\n');
  p.textContent = 'Стр: '+ln+'  Кол: '+col;
}
function gotoLine(w, line){
  const v = w.ta.value.split('\n'); let a = 0;
  for(let i=0;i<line-1 && i<v.length;i++) a += v[i].length+1;
  const b = a + (v[line-1]||'').length;
  w.ta.focus(); w.ta.setSelectionRange(a,b);
  const lh = parseFloat(getComputedStyle(w.ta).lineHeight)||18;
  w.ta.scrollTop = Math.max(0,(line-3)*lh); w.paint();
}
function checkModuleWin(w){
  const o = OBJ_BY_ID(w.objId); if(!o) return;
  msgClear();
  const errs = syntaxCheck(w.ta.value, o, w.mkind);
  if(!errs.length) msgPush('Синтаксических ошибок не обнаружено!');
  else errs.forEach(x=>msgPush(x.text,{go:()=>{ wmFocus(w); gotoLine(w,x.line); }}));
}
function checkActiveModule(){
  const w = activeModule();
  if(!w){ msgPush('Открой модуль, который нужно проверить.'); return; }
  checkModuleWin(w);
}
async function findInModule(){
  const w = activeModule(); if(!w){ msgPush('Поиск доступен в окне модуля.'); return; }
  const r = await askText('Найти','Что искать:',findInModule.last||'');
  if(!r) return;
  findInModule.last = r;
  const v = lc(w.ta.value), q = lc(r);
  let i = v.indexOf(q, w.ta.selectionEnd);
  if(i<0) i = v.indexOf(q);
  if(i<0){ msgPush('Текст «'+r+'» не найден.'); return; }
  w.ta.focus(); w.ta.setSelectionRange(i,i+q.length);
  const ln = w.ta.value.slice(0,i).split('\n').length, lh = parseFloat(getComputedStyle(w.ta).lineHeight)||18;
  w.ta.scrollTop = Math.max(0,(ln-3)*lh); w.paint(); updatePos(w);
}


/* =====================================================================
   1С:ПРЕДПРИЯТИЕ (режим пользователя, интерфейс «Такси»).
   Работает с КОПИЕЙ конфигурации базы данных (config.db) — как в 1С:
   новые объекты появляются после «Обновить конфигурацию базы данных».
   Данные: config.records[objId] (элементы справочников),
           config.documents (документы).
   ===================================================================== */
const EP = {tabs:[], act:'home'};
const dbObjs = ()=>config.db.objects||[];
const dbObj = id=>dbObjs().find(o=>o.id===id);
const recs = id=>config.records[id]||(config.records[id]=[]);
const dbEnum = id=>(config.db.enums||{})[id]||[];
const synOf = o=>o.synonym||o.name;
const SEC_DEFS = [['catalogs','Справочники'],['docs','Документы'],['journals','Журналы документов'],['reports','Отчеты'],['processors','Обработки'],['regAccum','Регистры накопления'],['regInfo','Регистры сведений']];

function buildEp(){
  $('#app-ep').innerHTML = appCaption('ep')+`<div class="epw">
    <div class="ephead">
      <button class="eb" data-e="menu" title="Главное меню">${ico('burger',20)}</button>
      <button class="eb" data-e="home" title="Начальная страница">${ico('home',20)}</button>
      <span class="ehist"><button class="eb" data-e="hback" title="Назад">${ico('back',16)}</button><button class="eb" data-e="hfwd" title="Вперед">${ico('fwd',16)}</button></span>
      <div class="esearch"><input id="ep-q" placeholder="Поиск (Ctrl+Shift+F)" autocomplete="off"><button class="eb" data-e="gsearch" title="Найти">${ico('srch',16)}</button></div>
      <span class="esp"></span>
      <span class="euser" title="Текущий пользователь">${ico('user',18)}<span>Администратор</span></span>
    </div>
    <div class="epbody"><nav class="epsec" id="ep-sec"></nav><div class="epmain"><div class="eptabs" id="ep-tabs"></div><div class="epcontent" id="ep-content"></div></div></div>
    <div class="epnotes" id="ep-notes"></div></div>`;
  EP.tabs = []; EP.act = 'home';
  epRender();
}
function epShown(){ if(S.apps.ep) epRender(); }
function epRefresh(){
  /* после обновления конфигурации: закрываем вкладки удалённых объектов */
  EP.tabs = EP.tabs.filter(t=>!t.objId || dbObj(t.objId));
  if(EP.act!=='home' && EP.act.indexOf('sec:')!==0 && !EP.tabs.find(t=>t.key===EP.act)) EP.act='home';
  epRender();
}
async function epCloseAll(){
  for(const t of EP.tabs.slice()){ const ok = await epCloseTab(t.key); if(ok===false) return false; }
  return true;
}

/* ───────────── рендер каркаса ───────────── */
function secList(){
  const d = dbObjs(), out = [{id:'home',name:'Главное',ic:'home'}];
  SEC_DEFS.forEach(([f,n])=>{ if(d.some(o=>o.folder===f)) out.push({id:f,name:n,ic:folderIcon(f)}); });
  return out;
}
function epRender(){
  const sec = $('#ep-sec'); if(!sec) return;
  const cur = EP.act.indexOf('sec:')===0 ? EP.act.slice(4) : (EP.act==='home'?'home':null);
  sec.innerHTML = secList().map(s=>`<button class="esec${s.id===cur?' on':''}" data-e="sec:${s.id}">${s.id==='home'?`<span class="esi">${ico('home',24)}</span>`:`<span class="esi">${ico(s.ic,24)}</span>`}<span class="est">${esc(s.name)}</span></button>`).join('');
  $('#ep-tabs').innerHTML = `<button class="etab${EP.act==='home'||EP.act.indexOf('sec:')===0?' on':''}" data-e="home">${ico('home',14)}<span>Начальная страница</span></button>`+
    EP.tabs.map(t=>`<div class="etab${EP.act===t.key?' on':''}" data-e="tab:${esc(t.key)}"><span class="ett">${esc(tabTitle(t))}${t.dirty?' *':''}</span><button class="etx" data-e="xtab:${esc(t.key)}" title="Закрыть">${ico('close',10)}</button></div>`).join('');
  epContent();
}
function epContent(){
  const h = $('#ep-content'); if(!h) return;
  const t = EP.tabs.find(x=>x.key===EP.act);
  const st = h.scrollTop;
  if(!t){ h.innerHTML = EP.act.indexOf('sec:')===0 ? secPage(EP.act.slice(4)) : homePage(); }
  else if(t.kind==='list') h.innerHTML = listForm(t);
  else if(t.kind==='elem') h.innerHTML = elemForm(t);
  else if(t.kind==='doc') h.innerHTML = docForm(t);
  else if(t.kind==='report') h.innerHTML = reportForm(t);
  else if(t.kind==='allf') h.innerHTML = allForm(t);
  h.scrollTop = st;
  if(t && t.focus){ const f=$(t.focus,h); t.focus=null; if(f){ try{ f.focus(); if(f.select) f.select(); }catch(_){} } }
}
function tabTitle(t){
  const o = dbObj(t.objId);
  if(t.kind==='list') return o?synOf(o):'Список';
  if(t.kind==='report') return o?synOf(o):'Отчет';
  if(t.kind==='allf') return 'Все функции';
  if(t.kind==='elem') return t.recId ? (t.f.name||'Элемент') : (o?synOf(o):'')+' (создание)';
  if(t.kind==='doc') return t.docId ? (o?synOf(o):'')+' '+t.f.number : (o?synOf(o):'')+' (создание)';
  return 'Окно';
}
function linksFor(f){
  return dbObjs().filter(o=>o.folder===f);
}
function homePage(){
  const have = SEC_DEFS.filter(([f])=>dbObjs().some(o=>o.folder===f));
  if(!have.length) return `<div class="ehome"><div class="elogo">1С:Предприятие</div><p class="ehint">В информационной базе «${esc(config.name)}» пока нет объектов.<br>Создай их в Конфигураторе и обнови конфигурацию базы данных (F7).</p></div>`;
  return `<div class="ehome"><div class="elogo">1С:Предприятие</div><p class="ehint">Выбери раздел в панели слева или нужный список ниже.</p>${have.map(([f,n])=>`<div class="secgrp">${esc(n)}</div><div class="slinks">${linksFor(f).map(o=>`<a class="slink" data-e="open:${o.id}">${ico(folderIcon(f),16)}<span>${esc(synOf(o))}</span></a>`).join('')}</div>`).join('')}</div>`;
}
function secPage(f){
  if(f==='home') return homePage();
  const name = (SEC_DEFS.find(x=>x[0]===f)||[0,'Раздел'])[1], os = linksFor(f);
  const create = (f==='catalogs'||f==='docs');
  return `<div class="esecpage"><h1 class="etitle">${esc(name)}</h1>
    <div class="seccols"><div class="seccol"><div class="secgrp">Просмотреть</div>${os.map(o=>`<a class="slink" data-e="open:${o.id}">${ico(folderIcon(f),16)}<span>${esc(synOf(o))}</span></a>`).join('')||'<div class="ehint">Нет объектов</div>'}</div>
    ${create?`<div class="seccol"><div class="secgrp">Создать</div>${os.map(o=>`<a class="slink" data-e="new:${o.id}">${ico('plusg',16)}<span>${esc(synOf(o))}</span></a>`).join('')}</div>`:''}</div></div>`;
}
function allForm(t){
  const groups = SEC_DEFS.concat([['enums','Перечисления'],['const','Константы']]);
  return `<div class="eform"><div class="ehdr"><h1>Все функции</h1><span class="esp"></span><button class="eb" data-e="xtab:${t.key}">${ico('close',14)}</button></div>
    <div class="allf">${groups.map(([f,n])=>{ const os=linksFor(f); if(!os.length) return ''; return `<div class="secgrp">${esc(n)}</div>`+os.map(o=>`<a class="slink" data-e="${(f==='enums'||f==='const')?'noopen':'open'}:${o.id}">${ico(folderIcon(f),16)}<span>${esc(synOf(o))}</span></a>`).join(''); }).join('')||'<div class="ehint">Объектов нет</div>'}</div></div>`;
}

/* ───────────── вкладки ───────────── */
function epOpen(spec){
  let t = EP.tabs.find(x=>x.key===spec.key);
  if(!t){ t = Object.assign({dirty:false},spec); EP.tabs.push(t); }
  EP.act = t.key; epRender(); return t;
}
async function epCloseTab(key){
  const t = EP.tabs.find(x=>x.key===key); if(!t) return true;
  if(t.dirty){
    EP.act = key; epRender();
    const r = await ask('Данные были изменены.\nСохранить изменения?',{buttons:['Да','Нет','Отмена']});
    if(r===2||r==null) return false;
    if(r===0){ if(!(t.kind==='doc'?saveDoc(t):saveElem(t))) return false; }
  }
  const i = EP.tabs.indexOf(t); EP.tabs.splice(i,1);
  if(EP.act===key) EP.act = EP.tabs[Math.max(0,i-1)] ? EP.tabs[Math.max(0,i-1)].key : 'home';
  epRender(); return true;
}
function openList(id){
  const o = dbObj(id); if(!o) return;
  if(o.folder==='reports') return epOpen({key:'rep:'+id, kind:'report', objId:id, res:null});
  if(['catalogs','docs','journals','regAccum','regInfo'].indexOf(o.folder)<0){ epNote(synOf(o),'Для этого типа объектов в учебной версии нет формы.'); return; }
  epOpen({key:'list:'+id, kind:'list', objId:id, sel:-1, q:''});
}
function newCode(list,len){ let m=0; list.forEach(r=>{ const n=parseInt(r.code,10); if(!isNaN(n)&&n>m) m=n; }); return String(m+1).padStart(len||9,'0'); }
function newElem(id, copyOf){
  const o = dbObj(id); if(!o) return;
  const f = {name:'', code:newCode(recs(id)), vals:{}, tabs:{}};
  if(copyOf){ f.name=copyOf.name; f.vals=JSON.parse(JSON.stringify(copyOf.vals||{})); f.tabs=JSON.parse(JSON.stringify(copyOf.tabs||{})); }
  epOpen({key:'elem:'+id+':new'+(++EP.seq||(EP.seq=1)), kind:'elem', objId:id, recId:null, f, dirty:false, focus:'[data-fk="name"]'});
}
function openElem(id,recId){
  const r = recs(id).find(x=>x.id===recId); if(!r) return;
  const key = 'elem:'+id+':'+recId, ex = EP.tabs.find(x=>x.key===key);
  if(ex){ EP.act=key; epRender(); return; }
  epOpen({key, kind:'elem', objId:id, recId, f:{name:r.name,code:r.code,vals:JSON.parse(JSON.stringify(r.vals||{})),tabs:JSON.parse(JSON.stringify(r.tabs||{}))}, dirty:false});
}
function newDoc(id){
  const o = dbObj(id); if(!o) return;
  const list = config.documents.filter(d=>d.typeId===id);
  const f = {number:newCode(list.map(d=>({code:d.number}))), date:nowIso(), vals:{}, tabs:{}};
  (o.tabulars||[]).forEach(t=>{ f.tabs[t.name]=[]; });
  epOpen({key:'doc:'+id+':new'+(++EP.seq||(EP.seq=1)), kind:'doc', objId:id, docId:null, f, dirty:false});
}
function openDoc(id,docId){
  const d = config.documents.find(x=>x.id===docId); if(!d) return;
  const key = 'doc:'+id+':'+docId, ex = EP.tabs.find(x=>x.key===key);
  if(ex){ EP.act=key; epRender(); return; }
  epOpen({key, kind:'doc', objId:id, docId, f:{number:d.number,date:d.date,vals:JSON.parse(JSON.stringify(d.vals||{})),tabs:JSON.parse(JSON.stringify(d.tabs||{}))}, dirty:false});
}

/* ───────────── сохранение ───────────── */
function saveElem(t, silent){
  const o = dbObj(t.objId), f = t.f;
  if(!String(f.name).trim()){ msg('Поле «Наименование» не заполнено.',{icon:'w'}); return false; }
  let r = t.recId ? recs(o.id).find(x=>x.id===t.recId) : null;
  const isNew = !r;
  if(!r){ r = {id:uid('r')}; recs(o.id).push(r); t.recId = r.id; t.key = 'elem:'+o.id+':'+r.id; if(!f.code) f.code=newCode(recs(o.id)); }
  r.name = String(f.name).trim(); r.code = f.code; r.vals = JSON.parse(JSON.stringify(f.vals)); r.tabs = JSON.parse(JSON.stringify(f.tabs));
  save(); t.dirty = false; EP.act = t.key;
  if(!silent) epNote(r.name+' (Справочник)', isNew?'Элемент справочника создан':'Элемент справочника записан');
  return true;
}
function syncDocMovements(doc, o, posted){
  config.registers = config.registers || {};
  const linked = Object.keys(o.moves||{}).filter(id=>o.moves[id] && config.objects.some(x=>x.id===id && (x.folder==='regInfo'||x.folder==='regAccum')));
  Object.keys(config.registers).forEach(id=>{
    if(!Array.isArray(config.registers[id])) config.registers[id]=[];
    config.registers[id]=config.registers[id].filter(m=>m.recorder!==doc.id);
  });
  if(!posted) return;
  linked.forEach(id=>{
    const reg=config.objects.find(x=>x.id===id);
    const rows=(reg.folder==='regAccum' && doc.tabs && Object.keys(doc.tabs).length)
      ? Object.values(doc.tabs).flat().filter(x=>x&&typeof x==='object') : [null];
    const source=rows.length?rows:[null];
    source.forEach(row=>{
      const values=Object.assign({},doc.vals||{},row||{});
      const dims={}; (reg.dims||[]).forEach(a=>{dims[a.name]=values[a.name]??'';});
      const resources={}; (reg.res||[]).forEach(a=>{resources[a.name]=Number(values[a.name]||0)||0;});
      config.registers[id].push({id:uid('mv'),period:doc.date,recorder:doc.id,documentNumber:doc.number,dimensions:dims,resources:resources,simulation:false});
    });
  });
}
function saveDoc(t, post, silent){
  const o = dbObj(t.objId), f = t.f;
  const iso = /^\d{4}-\d{2}-\d{2}/.test(String(f.date)) ? String(f.date) : parseDate(f.date);
  if(!iso){ msg('Поле «Дата» заполнено неверно. Формат: ДД.ММ.ГГГГ ЧЧ:ММ:СС',{icon:'w'}); return false; }
  let d = t.docId ? config.documents.find(x=>x.id===t.docId) : null;
  const isNew = !d;
  if(!d){ d = {id:uid('d'), typeId:o.id, typeName:o.name, posted:false}; config.documents.push(d); t.docId = d.id; t.key='doc:'+o.id+':'+d.id; }
  d.typeName = o.name; d.number = f.number; d.date = iso; d.vals = JSON.parse(JSON.stringify(f.vals)); d.tabs = JSON.parse(JSON.stringify(f.tabs));
  if(post===true) d.posted = true; else if(post===false) d.posted = false;
  if(post===true || post===false) syncDocMovements(d,o,post===true);
  f.date = fmtDate(iso);
  save(); t.dirty = false; EP.act = t.key;
  if(!silent){
    if(post===true) epNote(synOf(o)+' '+d.number+' от '+fmtDate(d.date), 'Документ проведен');
    else if(post===false) epNote(synOf(o)+' '+d.number+' от '+fmtDate(d.date), 'Проведение документа отменено');
    else epNote(synOf(o)+' '+d.number+' от '+fmtDate(d.date), isNew?'Документ создан':'Документ записан');
  }
  return true;
}
function epNote(title,text){
  const h = $('#ep-notes'); if(!h) return;
  const n = document.createElement('div'); n.className='enote';
  n.innerHTML = `<div class="ent">${esc(title)}</div><div class="enx">${esc(text)}</div>`;
  h.appendChild(n); setTimeout(()=>n.classList.add('go'),4200); setTimeout(()=>n.remove(),4700);
}

/* ───────────── форма списка ───────────── */
function formHead(title, key, extra){
  return `<div class="ehdr"><span class="ehn"><button class="eb dis">${ico('back',16)}</button><button class="eb dis">${ico('fwd',16)}</button></span><button class="eb star" title="Добавить в избранное" data-e="star">${ico('star',20)}</button><h1>${esc(title)}</h1><span class="esp"></span>${extra||''}<button class="eb" title="Ссылка" data-e="noop">${ico('link',16)}</button><button class="eb" title="Еще" data-e="hkebab">${ico('kebab',16)}</button><button class="eb" title="Закрыть" data-e="xtab:${esc(key)}">${ico('close',14)}</button></div>`;
}
function listRows(t){
  const o = dbObj(t.objId), q = N(t.q||'');
  if(o.folder==='catalogs') return recs(o.id).map((r,i)=>({ref:r,i,cells:[r.code||'',r.name], icon:r.del?'deleted':'elem'})).filter(x=>!q||N(x.cells.join(' ')).indexOf(q)>=0);
  if(o.folder==='docs') return config.documents.map((d,i)=>({ref:d,i})).filter(x=>x.ref.typeId===o.id).map(x=>({ref:x.ref,i:x.i,cells:[fmtDate(x.ref.date),x.ref.number].concat((o.attributes||[]).slice(0,3).map(a=>String((x.ref.vals||{})[a.name]||''))),icon:x.ref.del?'deleted':(x.ref.posted?'docp':'docn')})).filter(x=>!q||N(x.cells.join(' ')).indexOf(q)>=0);
  if(o.folder==='journals') return config.documents.map((d,i)=>({ref:d,i,cells:[fmtDate(d.date),d.number,(dbObj(d.typeId)||{synonym:d.typeName}).synonym||d.typeName],icon:d.posted?'docp':'docn'})).filter(x=>!q||N(x.cells.join(' ')).indexOf(q)>=0);
  if(o.folder==='regAccum'||o.folder==='regInfo') return (config.registers[o.id]||[]).map((m,i)=>({ref:m,i,cells:[fmtDate(m.period),m.documentNumber||m.recorder].concat((o.dims||[]).map(a=>String((m.dimensions||{})[a.name]??''))).concat((o.res||[]).map(a=>String((m.resources||{})[a.name]??''))),icon:'docp'})).filter(x=>!q||N(x.cells.join(' ')).indexOf(q)>=0);
  return [];
}
function listCols(o){
  if(o.folder==='catalogs') return ['Код','Наименование'];
  if(o.folder==='docs') return ['Дата','Номер'].concat((o.attributes||[]).slice(0,3).map(a=>a.synonym||a.name));
  if(o.folder==='journals') return ['Дата','Номер','Тип документа'];
  if(o.folder==='regAccum'||o.folder==='regInfo') return ['Период','Регистратор'].concat((o.dims||[]).map(a=>a.synonym||a.name)).concat((o.res||[]).map(a=>a.synonym||a.name));
  return [];
}
function listForm(t){
  const o = dbObj(t.objId); if(!o) return '<div class="ehint">Объект не найден</div>';
  const rows = listRows(t), cols = listCols(o), canCreate = o.folder==='catalogs'||o.folder==='docs';
  const jr = o.folder==='journals';
  const body = rows.length ? rows.map((r,k)=>`<tr data-e="row:${k}" class="${t.sel===k?'sel':''}${r.ref.del?' del':''}"><td class="c0">${ico(r.icon,16)}<span>${esc(r.cells[0])}</span></td>${r.cells.slice(1).map(c=>`<td>${esc(c)}</td>`).join('')}</tr>`).join('')
    : `<tr class="emptyrow"><td colspan="${cols.length}">${(o.folder==='regAccum'||o.folder==='regInfo')?'Записей нет. Движения появляются, когда документ при проведении записывает данные в регистр (это делает код модуля).':'Список пуст. Нажми «Создать».'}</td></tr>`;
  return `<div class="eform eform-list">${formHead(synOf(o),t.key)}
    <div class="ecmd">${canCreate?`<button class="ebtn pri" data-e="create">Создать</button>`:''}${jr?`<button class="ebtn" data-e="jcreate">Создать ${ico('down',10)}</button>`:''}
      ${o.folder==='catalogs'?`<button class="ebtn ico" data-e="copy" title="Скопировать (F9)">${ico('copy',16)}</button>`:''}<span class="esp"></span>
      <div class="lsearch"><input data-lq="1" placeholder="Поиск (Ctrl+F)" value="${esc(t.q||'')}" autocomplete="off"><button data-e="lqx" title="Очистить">${ico('close',10)}</button></div>
      <button class="ebtn more" data-e="lmore">Еще ${ico('down',10)}</button></div>
    <div class="egridwrap"><table class="etbl list"><thead><tr>${cols.map((c,i)=>`<th>${i===0?'<span class="ph"></span>':''}${esc(c)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div></div>`;
}
function listMenu(t, k){
  const o = dbObj(t.objId), rows = listRows(t), r = k!=null && rows[k] ? rows[k] : (t.sel>=0?rows[t.sel]:null);
  const items = [];
  if(o.folder==='catalogs'||o.folder==='docs') items.push({t:'Создать',k:'Ins',ic:'plusg',fn:()=>o.folder==='catalogs'?newElem(o.id):newDoc(o.id)});
  if(o.folder==='catalogs') items.push({t:'Скопировать',k:'F9',ic:'copy',dis:!r,fn:()=>newElem(o.id,r.ref)});
  items.push({t:'Изменить',k:'F2',ic:'edit',dis:!r,fn:()=>openRow(t,r)});
  if(o.folder!=='regAccum'&&o.folder!=='regInfo') items.push({t:r&&r.ref.del?'Снять пометку удаления':'Пометить на удаление / Снять пометку',k:'Del',ic:'del',dis:!r,fn:()=>markDel(t,r)});
  items.push({t:'Обновить',k:'F5',ic:'refresh',fn:()=>epContent()});
  if(o.folder==='docs'||o.folder==='journals'){ items.push('-',{t:'Провести',ic:'post',dis:!r,fn:()=>postRow(t,r,true)},{t:'Отменить проведение',ic:'unpost',dis:!r,fn:()=>postRow(t,r,false)}); }
  items.push('-',{t:'Вывести список...',fn:()=>epNote('Вывод списка','В учебной версии недоступно.')});
  return items;
}
function openRow(t,r){
  if(!r) return; const o = dbObj(t.objId);
  if(o.folder==='catalogs') openElem(o.id,r.ref.id);
  else if(r.ref.typeId) openDoc(r.ref.typeId, r.ref.id);
}
async function markDel(t,r){
  if(!r) return;
  const was = !!r.ref.del;
  const ans = await ask(was?'Снять с выбранного объекта пометку на удаление?':'Пометить выбранный объект на удаление?',{});
  if(ans!==0) return;
  r.ref.del = !was; save(); epContent();
}
function postRow(t,r,v){
  if(!r||!r.ref.typeId) return;
  r.ref.posted = v; save(); epContent();
  const o = dbObj(r.ref.typeId);
  epNote((o?synOf(o):r.ref.typeName)+' '+r.ref.number+' от '+fmtDate(r.ref.date), v?'Документ проведен':'Проведение документа отменено');
}

/* ───────────── поля формы ───────────── */
function refTarget(type){
  const m = String(type||'').match(/^(Справочник|Документ|Перечисление)Ссылка\.(.+)$/); if(!m) return null;
  const folder = {Справочник:'catalogs',Документ:'docs',Перечисление:'enums'}[m[1]];
  return {folder, o:dbObjs().find(x=>x.folder===folder&&N(x.name)===N(m[2]))||null, name:m[2]};
}
function refOptions(type){
  const t = refTarget(type); if(!t||!t.o) return null;
  if(t.folder==='catalogs') return recs(t.o.id).filter(r=>!r.del).map(r=>r.name);
  if(t.folder==='enums') return dbEnum(t.o.id).slice();
  return config.documents.filter(d=>d.typeId===t.o.id).map(d=>synOf(t.o)+' '+d.number+' от '+fmtDate(d.date));
}
function ctl(type, v, path, cls){
  type = type||'Строка';
  if(type==='Булево') return `<input type="checkbox" data-fk="${esc(path)}"${v?' checked':''}>`;
  if(refTarget(type)) return `<div class="refc" data-fk="${esc(path)}" data-ref="${esc(type)}"><input readonly value="${esc(v||'')}" placeholder=""><button class="rb" tabindex="-1">${ico('down',10)}</button></div>`;
  if(type==='Дата') return `<div class="datec"><input data-fk="${esc(path)}" value="${esc(v==null||v===''?'':(String(v).indexOf('-')>0?fmtDate(v,false):v))}" placeholder="  .  .    " autocomplete="off"><button class="rb" data-e="today:${esc(path)}" tabindex="-1">${ico('cal',14)}</button></div>`;
  if(type==='Число') return `<input class="num" data-fk="${esc(path)}" value="${esc(v==null?'':v)}" inputmode="decimal" autocomplete="off">`;
  return `<input data-fk="${esc(path)}" value="${esc(v==null?'':v)}" autocomplete="off" spellcheck="false">`;
}
function getField(t,path){
  const f = t.f;
  if(path==='name'||path==='code'||path==='number'||path==='date') return f[path];
  if(path.indexOf('v:')===0) return f.vals[path.slice(2)];
  if(path.indexOf('t:')===0){ const p=path.split(':'); const rows=f.tabs[p[1]]||[]; return (rows[+p[2]]||{})[p.slice(3).join(':')]; }
}
function setField(t,path,v){
  const f = t.f;
  if(path==='name'||path==='code'||path==='number'||path==='date') f[path]=v;
  else if(path.indexOf('v:')===0) f.vals[path.slice(2)]=v;
  else if(path.indexOf('t:')===0){ const p=path.split(':'); const rows=f.tabs[p[1]]||(f.tabs[p[1]]=[]); const r=rows[+p[2]]||(rows[+p[2]]={}); r[p.slice(3).join(':')]=v; }
  if(!t.dirty){ t.dirty=true; const tt=$('.etab.on .ett'); if(tt && tt.textContent.slice(-2)!==' *') tt.textContent += ' *'; }
}
function tparts(t){
  const o = dbObj(t.objId);
  return (o.tabulars||[]).map(tp=>{
    const rows = t.f.tabs[tp.name]||[], sel = t.tsel&&t.tsel[tp.name]!=null?t.tsel[tp.name]:-1;
    const cols = tp.attributes||[];
    return `<div class="tpart"><div class="tptitle">${esc(tp.synonym||tp.name)}</div>
      <div class="tpcmd"><button class="ebtn" data-e="addrow:${esc(tp.name)}">Добавить</button><span class="udg"><button class="ebtn ico" data-e="rowup:${esc(tp.name)}" title="Вверх">${ico('up',14)}</button><button class="ebtn ico" data-e="rowdn:${esc(tp.name)}" title="Вниз">${ico('down',14)}</button></span><span class="esp"></span><button class="ebtn more" data-e="tpmore:${esc(tp.name)}">Еще ${ico('down',10)}</button></div>
      <div class="egridwrap tp"><table class="etbl"><thead><tr><th class="n">N</th>${cols.map(c=>`<th>${esc(c.synonym||c.name)}</th>`).join('')}</tr></thead><tbody>${rows.map((r,i)=>`<tr data-e="trow:${esc(tp.name)}:${i}" class="${sel===i?'sel':''}"><td class="n">${i+1}</td>${cols.map(c=>`<td>${ctl(c.type,r[c.name],'t:'+tp.name+':'+i+':'+c.name)}</td>`).join('')}</tr>`).join('')||`<tr class="emptyrow"><td colspan="${cols.length+1}">Нажми «Добавить», чтобы добавить строку.</td></tr>`}</tbody></table></div></div>`;
  }).join('');
}
function attrRows(t){
  const o = dbObj(t.objId);
  return (o.attributes||[]).map(a=>`<div class="erow"><label>${esc(a.synonym||a.name)}:</label><div class="ectl">${ctl(a.type, t.f.vals[a.name], 'v:'+a.name)}</div></div>`).join('');
}
function elemForm(t){
  const o = dbObj(t.objId); if(!o) return '';
  const title = t.recId ? t.f.name+' ('+synOf(o)+')' : synOf(o)+' (создание)';
  return `<div class="eform">${formHead(title,t.key)}
    <div class="ecmd"><button class="ebtn pri" data-e="saveclose">Записать и закрыть</button><button class="ebtn" data-e="save">Записать</button><span class="esp"></span><button class="ebtn more" data-e="fmore">Еще ${ico('down',10)}</button></div>
    <div class="efields"><div class="erow"><label>Код:</label><div class="ectl short"><input data-fk="code" value="${esc(t.f.code)}" autocomplete="off"></div></div>
    <div class="erow"><label>Наименование:</label><div class="ectl"><input data-fk="name" value="${esc(t.f.name)}" autocomplete="off" spellcheck="false"></div></div>${attrRows(t)}</div>${tparts(t)}</div>`;
}
function docForm(t){
  const o = dbObj(t.objId); if(!o) return '';
  const d = t.docId ? config.documents.find(x=>x.id===t.docId) : null;
  const title = t.docId ? synOf(o)+' '+t.f.number+' от '+(String(t.f.date).indexOf('-')>0?fmtDate(t.f.date):t.f.date) : synOf(o)+' (создание)';
  const posted = d && d.posted;
  return `<div class="eform">${formHead(title,t.key, posted?`<span class="pstat ok">${ico('docp',16)}Проведен</span>`:(d?`<span class="pstat">${ico('docn',16)}Не проведен</span>`:''))}
    <div class="ecmd"><button class="ebtn pri" data-e="postclose">Провести и закрыть</button><button class="ebtn" data-e="save">Записать</button><button class="ebtn" data-e="post">Провести</button><span class="esp"></span><button class="ebtn more" data-e="fmore">Еще ${ico('down',10)}</button></div>
    <div class="efields"><div class="erow inl"><label>Номер:</label><div class="ectl short"><input data-fk="number" value="${esc(t.f.number)}" autocomplete="off"></div><label class="from">от:</label><div class="ectl mid"><div class="datec"><input data-fk="date" value="${esc(String(t.f.date).indexOf('-')>0?fmtDate(t.f.date):t.f.date)}" autocomplete="off"><button class="rb" data-e="todaydt" tabindex="-1">${ico('cal',14)}</button></div></div></div>${attrRows(t)}</div>${tparts(t)}</div>`;
}
function reportForm(t){
  const o = dbObj(t.objId); if(!o) return '';
  let res = '<div class="repmsg">Отчет не сформирован. Нажмите «Сформировать» для получения отчета.</div>';
  if(t.res){
    const docs = config.documents.filter(d=>d.posted);
    res = `<div class="reptitle">${esc(synOf(o))}</div><div class="repsub">Сформирован: ${fmtDate(nowIso())}</div>`+(docs.length
      ? `<table class="etbl rep"><thead><tr><th>Документ</th><th>Дата</th></tr></thead><tbody>${docs.map(d=>`<tr><td>${esc(((dbObj(d.typeId)||{}).synonym)||d.typeName)} ${esc(d.number)}</td><td>${fmtDate(d.date)}</td></tr>`).join('')}</tbody></table>`
      : '<div class="repmsg">Нет данных для отображения.</div>');
  }
  return `<div class="eform">${formHead(synOf(o),t.key)}
    <div class="ecmd"><button class="ebtn pri" data-e="rep">Сформировать</button><button class="ebtn" data-e="repset">Настройка...</button><span class="esp"></span><button class="ebtn more" data-e="fmore">Еще ${ico('down',10)}</button></div>
    <div class="repbox">${res}</div></div>`;
}

/* ───────────── события ───────────── */
function curTab(){ return EP.tabs.find(x=>x.key===EP.act); }
function mainMenu(btn){
  const r = btn.getBoundingClientRect();
  ctx(r.left, r.bottom+2, [
    {t:'Все функции...',ic:'cfg',fn:()=>epOpen({key:'allf',kind:'allf'})},'-',
    {t:'Файл',sub:[{t:'Печать...',k:'Ctrl+P',fn:()=>epNote('Печать','В учебной версии недоступно.')},{t:'Предварительный просмотр...',fn:()=>epNote('Печать','В учебной версии недоступно.')}]},
    {t:'Сервис',sub:[{t:'Калькулятор',k:'Ctrl+F2',fn:()=>epNote('Калькулятор','В учебной версии недоступно.')},{t:'Календарь',fn:()=>epNote('Календарь','В учебной версии недоступно.')},{t:'Параметры...',fn:()=>epNote('Параметры','В учебной версии недоступно.')}]},
    {t:'Справка',sub:[{t:'Справка',k:'F1',fn:()=>epNote('Справка','В учебной версии недоступно.')},{t:'О программе...',fn:about}]},'-',
    {t:'Выход',fn:()=>closeApp('ep')}
  ]);
}
async function epAction(a, el, ev){
  const t = curTab();
  const p = a.indexOf(':')>=0 ? a.slice(0,a.indexOf(':')) : a, arg = a.indexOf(':')>=0 ? a.slice(a.indexOf(':')+1) : '';
  switch(p){
    case 'menu': return mainMenu(el);
    case 'home': EP.act='home'; return epRender();
    case 'sec': EP.act = arg==='home'?'home':'sec:'+arg; return epRender();
    case 'tab': EP.act=arg; return epRender();
    case 'xtab': return void epCloseTab(arg);
    case 'open': return openList(arg);
    case 'new': { const o=dbObj(arg); return o.folder==='docs'?newDoc(arg):newElem(arg); }
    case 'noopen': return epNote('Объект','Перечисления и константы в учебной версии не открываются отдельно.');
    case 'star': return epNote('Избранное','Добавление в избранное в учебной версии недоступно.');
    case 'noop': case 'hback': case 'hfwd': case 'gsearch': case 'hkebab': return;
    case 'row': if(t&&t.kind==='list'){ const k=+arg; t.sel=k; $$('#ep-content tbody tr').forEach((r,i)=>r.classList.toggle('sel',i===k)); } return;
    case 'create': { const o=dbObj(t.objId); return o.folder==='docs'?newDoc(o.id):newElem(o.id); }
    case 'jcreate': { const docs=dbObjs().filter(x=>x.folder==='docs'); const r=el.getBoundingClientRect(); return ctx(r.left,r.bottom,docs.length?docs.map(d=>({t:synOf(d),ic:'docn',fn:()=>newDoc(d.id)})):[{t:'Нет документов',dis:true}]); }
    case 'copy': { const r=listRows(t)[t.sel]; if(r) newElem(t.objId,r.ref); else epNote('Копирование','Сначала выбери элемент в списке.'); return; }
    case 'lqx': t.q=''; return epContent();
    case 'lmore': { const r=el.getBoundingClientRect(); return ctx(r.right-240,r.bottom,listMenu(t)); }
    case 'save': return void (t.kind==='doc'?saveDoc(t):saveElem(t)) || epRender();
    case 'saveclose': if(saveElem(t)){ await epCloseTab(t.key); } else epRender(); return;
    case 'post': if(saveDoc(t,true)) epRender(); return;
    case 'postclose': if(saveDoc(t,true)){ await epCloseTab(t.key); } return;
    case 'fmore': { const r=el.getBoundingClientRect(); const it=[]; if(t.kind==='doc'){ it.push({t:'Записать',ic:'save',fn:()=>{ if(saveDoc(t)) epRender(); }},{t:'Провести',ic:'post',fn:()=>{ if(saveDoc(t,true)) epRender(); }},{t:'Отменить проведение',ic:'unpost',dis:!t.docId,fn:()=>{ if(saveDoc(t,false)) epRender(); }}); } else if(t.kind==='elem'){ it.push({t:'Записать',ic:'save',fn:()=>{ if(saveElem(t)) epRender(); }}); } else if(t.kind==='report'){ it.push({t:'Сформировать',fn:()=>{ t.res=1; epContent(); }}); } it.push('-',{t:'Справка',k:'F1',ic:'help',fn:()=>epNote('Справка','В учебной версии недоступна.')}); return ctx(r.right-220,r.bottom,it); }
    case 'rep': t.res=1; return epContent();
    case 'repset': return epNote('Настройка отчета','В учебной версии недоступна.');
    case 'today': { const inp=$('[data-fk="'+arg+'"]'); const now=new Date(); const s=pad(now.getDate())+'.'+pad(now.getMonth()+1)+'.'+now.getFullYear(); if(inp){ inp.value=s; setField(t,arg,s); } return; }
    case 'todaydt': { setField(t,'date',fmtDate(nowIso())); return epContent(); }
    case 'addrow': { const tp=(dbObj(t.objId).tabulars||[]).find(x=>x.name===arg); if(!tp) return; const rows=t.f.tabs[arg]||(t.f.tabs[arg]=[]); rows.push({}); t.tsel=t.tsel||{}; t.tsel[arg]=rows.length-1; t.dirty=true; t.focus='[data-fk^="t:'+arg+':'+(rows.length-1)+':"] , [data-fk^="t:'+arg+':'+(rows.length-1)+':"] input'; epRender(); return; }
    case 'trow': { const i=arg.lastIndexOf(':'); const nm=arg.slice(0,i), k=+arg.slice(i+1); t.tsel=t.tsel||{}; t.tsel[nm]=k; $$('.tpart').forEach(pt=>{ if($('[data-e="addrow:'+nm+'"]',pt)) $$('tbody tr',pt).forEach((r,j)=>r.classList.toggle('sel',j===k)); }); return; }
    case 'rowup': case 'rowdn': { const rows=t.f.tabs[arg]||[]; const k=(t.tsel||{})[arg]; if(k==null||k<0) return; const j=k+(p==='rowup'?-1:1); if(j<0||j>=rows.length) return; [rows[k],rows[j]]=[rows[j],rows[k]]; t.tsel[arg]=j; t.dirty=true; return epRender(); }
    case 'tpmore': { const r=el.getBoundingClientRect(); return ctx(r.right-200,r.bottom,[{t:'Удалить',k:'Del',ic:'del',fn:()=>{ const rows=t.f.tabs[arg]||[]; const k=(t.tsel||{})[arg]; if(k==null||k<0||!rows[k]) return; rows.splice(k,1); t.tsel[arg]=Math.min(k,rows.length-1); t.dirty=true; epRender(); }},{t:'Очистить',fn:()=>{ t.f.tabs[arg]=[]; t.tsel={}; t.dirty=true; epRender(); }}]); }
  }
}
document.addEventListener('click',e=>{
  if(S.front!=='ep') return;
  const rf = e.target.closest('#app-ep [data-ref]');
  if(rf && rf.dataset.fk){
    const t = curTab(); if(!t) return;
    const opts = refOptions(rf.dataset.ref), r = rf.getBoundingClientRect();
    const items = opts===null ? [{t:'Тип не найден в конфигурации базы данных',dis:true}] : [{t:'<не выбрано>',fn:()=>{ setField(t,rf.dataset.fk,''); $('input',rf).value=''; }}].concat(opts.length?opts.map(o=>({t:o,fn:()=>{ setField(t,rf.dataset.fk,o); $('input',rf).value=o; }})):[{t:'Список пуст. Сначала создай значения.',dis:true}]);
    ctx(r.left, r.bottom, items); return;
  }
  const b = e.target.closest('#app-ep [data-e]'); if(!b) return;
  if(b.disabled) return;
  epAction(b.dataset.e, b, e);
});
document.addEventListener('dblclick',e=>{
  if(S.front!=='ep') return;
  const r = e.target.closest('#app-ep [data-e^="row:"]'); if(!r) return;
  const t = curTab(); if(t&&t.kind==='list'){ const k=+r.dataset.e.slice(4); const row=listRows(t)[k]; if(row) openRow(t,row); }
});
document.addEventListener('input',e=>{
  if(S.front!=='ep') return;
  const lq = e.target.closest('[data-lq]');
  if(lq){ const t=curTab(); if(t){ t.q=lq.value; t.sel=-1; const pos=lq.selectionStart; epContent(); const n=$('[data-lq]'); if(n){ n.focus(); try{ n.setSelectionRange(pos,pos); }catch(_){} } } return; }
  const f = e.target.closest('#app-ep input[data-fk]'); if(!f) return;
  const t = curTab(); if(t) setField(t,f.dataset.fk,f.value);
});
document.addEventListener('change',e=>{
  if(S.front!=='ep') return;
  const f = e.target.closest('#app-ep input[type="checkbox"][data-fk]'); if(!f) return;
  const t = curTab(); if(t) setField(t,f.dataset.fk,f.checked);
});
document.addEventListener('contextmenu',e=>{
  if(S.front!=='ep') return;
  const tr = e.target.closest('#ep-content tr[data-e^="row:"]');
  if(tr){ e.preventDefault(); const t=curTab(); const k=+tr.dataset.e.split(':')[1]; t.sel=k; $$('#ep-content tbody tr').forEach((r,i)=>r.classList.toggle('sel',i===k)); ctx(e.clientX,e.clientY,listMenu(t,k)); return; }
  if(e.target.closest('#ep-content')){
    const t=curTab(); if(t&&t.kind==='list'){ e.preventDefault(); ctx(e.clientX,e.clientY,listMenu(t,null)); }
  }
});
document.addEventListener('keydown',e=>{
  if(S.front!=='ep' || DLG.length) return;
  const t = curTab(), typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s' && t && (t.kind==='elem'||t.kind==='doc')){ e.preventDefault(); if(t.kind==='doc'?saveDoc(t):saveElem(t)) epRender(); return; }
  if(!t || t.kind!=='list' || typing) return;
  const rows = listRows(t), r = t.sel>=0?rows[t.sel]:null, o = dbObj(t.objId);
  if(e.key==='Insert'){ e.preventDefault(); if(o.folder==='catalogs') newElem(o.id); else if(o.folder==='docs') newDoc(o.id); }
  else if(e.key==='F2'||e.key==='Enter'){ e.preventDefault(); openRow(t,r); }
  else if(e.key==='Delete'){ e.preventDefault(); markDel(t,r); }
  else if(e.key==='F9' && o.folder==='catalogs' && r){ e.preventDefault(); newElem(o.id,r.ref); }
  else if(e.key==='F5'){ e.preventDefault(); epContent(); }
  else if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); t.sel=Math.max(0,Math.min(rows.length-1,(t.sel<0?-1:t.sel)+(e.key==='ArrowDown'?1:-1))); epContent(); }
});


/* =====================================================================
   ЗАПУСК
   ===================================================================== */
document.addEventListener('contextmenu',e=>{
  if(!e.defaultPrevented && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) e.preventDefault();
});
/* двойное касание на телефоне: iOS не присылает dblclick, поэтому делаем его сами */
(function(){
  let pt='mouse', last={key:null,t:0}, nat=0;
  const keyOf = el => el.dataset.k ? '#cfg-tree .tn[data-k="'+el.dataset.k.replace(/"/g,'\\"')+'"]' : null;
  document.addEventListener('pointerdown',e=>{ pt=e.pointerType||'mouse'; },true);
  document.addEventListener('dblclick',()=>{ nat=Date.now(); },true);
  document.addEventListener('click',e=>{
    if(pt!=='touch') return;
    const el = e.target.closest('#cfg-tree .tn,[data-lrow],.li,#app-ep [data-e^="row:"]'); if(!el){ last.key=null; return; }
    const now = Date.now(), key = keyOf(el) || el;
    if(last.key===key && now-last.t<420){
      last.key=null;
      setTimeout(()=>{ if(Date.now()-nat<=80) return; const t = typeof key==='string' ? document.querySelector(key) : (document.contains(el)?el:null); if(t) t.dispatchEvent(new MouseEvent('dblclick',{bubbles:true,cancelable:true,view:window})); },40);
    } else { last.key=key; last.t=now; }
  },true);
})();
setNarrow();
window.addEventListener('resize',()=>{ setNarrow(); });
/* без входа на сайте эмулятор не открывается */
function siteLoggedIn(){
  try{ const d=JSON.parse(localStorage.getItem('r1c_db')||'null'); return !!(d&&d.session&&(d.users||[]).some(u=>u.id===d.session)); }catch(e){ return false; }
}
function showGate(){
  document.body.removeAttribute('data-front');
  document.body.classList.add('gated');
  const g=document.createElement('div'); g.className='gate';
  g.innerHTML='<div class="gate-card"><span class="gate-tile">1С</span><h1>Тренажёр открывается после входа</h1><p>Войди или создай профиль на сайте — и эмулятор запустится.</p><a class="gate-btn" href="index.html#/auth" target="_top">Войти или создать профиль</a></div>';
  document.body.appendChild(g);
}
if(siteLoggedIn()) openApp('launch'); else showGate();
function byHash(){
  if(!siteLoggedIn()) return;
  /* для ссылок: trainer.html#cfg или #ent открывают программу сразу */
  const h = (location.hash||'').replace('#','');
  if(h==='cfg') openApp('cfg'); else if(h==='ent'||h==='ep') openApp('ep');
}
byHash();
window.addEventListener('hashchange',byHash);

})();
