/* ===== app.js ===== */
const $ = s => document.querySelector(s);
const LS = {
  get(k,d){ try{ const v=localStorage.getItem(k); return v?JSON.parse(v):d }catch(e){ return d } },
  set(k,v){ try{ localStorage.setItem(k,JSON.stringify(v)) }catch(e){} }
};

/* ===== СЛОВАРЬ ===== */
const GLOSSARY = [
  {t:'Конфигуратор', d:'Режим разработки: создание объектов, форм, кода.'},
  {t:'Предприятие', d:'Режим пользователя: ввод данных, документы, отчёты.'},
  {t:'Справочник', d:'Объект для хранения условно-постоянной информации (товары, сотрудники).'},
  {t:'Документ', d:'Объект для фиксации событий (продажа, поступление).'},
  {t:'Перечисление', d:'Фиксированный список значений, задаётся в конфигураторе.'},
  {t:'Регистр накопления', d:'Итоговая таблица для подсчёта (количество, суммы).'},
  {t:'Регистр сведений', d:'Таблица для хранения истории значений (например, оклады).'},
  {t:'Отчёт', d:'Объект, который формирует данные в виде таблицы или диаграммы (СКД).'},
  {t:'СКД', d:'Схема компоновки данных — механизм построения отчётов.'},
  {t:'Реквизит', d:'Поле объекта (имя, цена, дата).'},
  {t:'Табличная часть', d:'Список строк внутри объекта (товары в накладной).'},
  {t:'Ввод на основании', d:'Заполнение нового документа данными из другого.'},
  {t:'Движения', d:'Записи, которые документ делает в регистры при проведении.'},
  {t:'Обработчик события', d:'Код, который платформа вызывает при событии (ПередЗаписью и др.).'}
];

/* ===== КУРС (подробно, 10 уроков по 5+ вопросов) ===== */
const COURSE = [
  {id:'u1', title:'Основы и архитектура', desc:'Клиенты, сервер, данные.', lessons:[
    {id:'l1', title:'Архитектура 1С:Предприятие',
     theory:`1С:Предприятие — платформа для автоматизации бизнеса.
Клиентские приложения:
• Толстый клиент — полные возможности: разработка, администрирование, локальная сеть.
• Тонкий клиент — работа через Интернет, без разработки, меньший размер.
• Web-клиент — без установки, в браузере, без разработки.

Сервер (кластер) — процессы ragent, rmngr, rphost. Работа с данными и формами выполняется на сервере.

Варианты работы:
• Файловый — один файл 1CV8.1CD, для 1–5 пользователей.
• Клиент-серверный — СУБД (MSSQL, PostgreSQL и др.), для многих пользователей.`,
     shots:[], test:[
       {q:'Какой клиент позволяет разрабатывать?', opts:['Тонкий','Web','Толстый'], a:2},
       {q:'Где выполняются запросы к базе?', opts:['На клиенте','На сервере','В браузере'], a:1},
       {q:'Что не требует установки?', opts:['Толстый','Тонкий','Web-клиент'], a:2},
       {q:'Какой вариант для многих пользователей?', opts:['Файловый','Клиент-серверный','Локальный'], a:1},
       {q:'Какой процесс управляет кластером?', opts:['ragent','rmngr','rphost'], a:1}
     ], task:{type:'create-catalog', name:'Номенклатура', text:'Создай справочник «Номенклатура».', check:c=>c.objects.some(o=>o.folder==='catalogs'&&o.name==='Номенклатура')}}
  ]},
  {id:'u2', title:'Справочники', desc:'Реквизиты, иерархия, табличные части.', lessons:[
    {id:'l2', title:'Справочник «Сотрудники»',
     theory:`Справочник — объект для условно-постоянной информации.
Стандартные реквизиты: Код, Наименование.
Длина наименования: 70. Синоним «Наименование» → «ФИО».
Табличная часть «ТрудоваяДеятельность»:
• МестоРаботы (Строка 50)
• ДатаНачалаРаботы (Дата)
• ДатаУвольнения (Дата)
• Должность (Строка 30)

Подчинённый справочник «Дети» подчинён «Сотрудники», реквизит «ГодРождения» (Число).`,
     shots:['shots/shot_01.png','shots/shot_02.png','shots/shot_03.png','shots/shot_04.png','shots/shot_05.png'],
     test:[
       {q:'Что хранит справочник?', opts:['События','Условно-постоянную информацию','Отчёты'], a:1},
       {q:'Какой реквизит стандартный?', opts:['Телефон','Наименование','Сумма'], a:1},
       {q:'Что такое табличная часть?', opts:['Строки с реквизитами','Главное поле','Иерархия'], a:0},
       {q:'Какой справочник подчинён?', opts:['Дети','Сотрудники','Клиенты'], a:0},
       {q:'Что задаёт длина наименования?', opts:['Число строк','Сколько символов влезет','Тип'], a:1}
     ], task:{type:'catalog-with-attr', name:'Сотрудники', attr:'МестоРаботы', text:'Создай справочник «Сотрудники» и реквизит «МестоРаботы».', check:c=>c.objects.some(o=>o.folder==='catalogs'&&o.name==='Сотрудники'&&(o.attributes||[]).some(a=>a.name==='МестоРаботы'))}}
  ]},
  {id:'u3', title:'Перечисления и константы', desc:'Фиксированные списки.', lessons:[
    {id:'l3', title:'Перечисления',
     theory:`Перечисление — неиерархический список конечной длины.
Заполняется только в конфигураторе.
Пример: «СпособыОплаты» — Наличные, БанковскаяКарта.
Константы — одиночные значения (например, ГенеральныйДиректор, АдресОрганизации).`,
     shots:['shots/shot_06.png','shots/shot_07.png','shots/shot_08.png'],
     test:[
       {q:'Где заполняется перечисление?', opts:['В пользовательском режиме','В конфигураторе','В коде'], a:1},
       {q:'Что хранит константа?', opts:['Список','Одно значение','Таблицу'], a:1},
       {q:'Перечисление — это...', opts:['Список','Документ','Регистр'], a:0},
       {q:'Можно ли добавить значение перечисления пользователю?', opts:['Да','Нет','Только админ'], a:1},
       {q:'Где хранится перечисление?', opts:['В базе','В конфигурации','В форме'], a:1}
     ], task:{type:'create-enum', name:'СпособыОплаты', text:'Создай перечисление «СпособыОплаты».', check:c=>c.objects.some(o=>o.folder==='enums'&&o.name==='СпособыОплаты')}}
  ]},
  {id:'u4', title:'Документы', desc:'Структура, табличные части, нумерация.', lessons:[
    {id:'l4', title:'Документ «Продажа»',
     theory:`Документ фиксирует событие во времени.
Стандартные реквизиты: Номер, Дата, Проведён.
Табличная часть «СписокТоваров»:
• Товар (СправочникСсылка.Товары)
• Количество (Число)
Нумерация: длина номера, периодичность (год/месяц/день), контроль уникальности.`,
     shots:['shots/shot_09.png','shots/shot_10.png','shots/shot_11.png','shots/shot_12.png','shots/shot_13.png'],
     test:[
       {q:'Что фиксирует документ?', opts:['Событие во времени','Сущность','Список'], a:0},
       {q:'Что делает проведение?', opts:['Запись в базу','Движения в регистрах','Удаление'], a:1},
       {q:'Что такое табличная часть?', opts:['Строки','Шапка','Модуль'], a:0},
       {q:'Стандартный реквизит документа?', opts:['Номер','Телефон','Сумма'], a:0},
       {q:'Можно ли изменить проведённый документ?', opts:['Да','Нет, сначала отменить','Только админ'], a:1}
     ], task:{type:'create-doc', name:'Продажа', text:'Создай документ «Продажа» с табличной частью «СписокТоваров».', check:c=>c.objects.some(o=>o.folder==='docs'&&o.name==='Продажа')}}
  ]},
  {id:'u5', title:'Регистры накопления', desc:'Движения, ресурсы, измерения.', lessons:[
    {id:'l5', title:'Регистр «ПродажиТоваров»',
     theory:`Регистр накопления — итоговая таблица.
Вид «Обороты» — накапливает количество.
Измерение: Товар. Ресурс: Количество.
Регистратор: документ «Продажа» делает движения через конструктор.
Код ОбработкаПроведения:
Движения.ПродажиТоваров.Записывать = Истина;
Для Каждого Стр Из СписокТоваров Цикл
  Движение = Движения.ПродажиТоваров.Добавить();
  Движение.Товар = Стр.Товар;
  Движение.Количество = Стр.Количество;
КонецЦикла;`,
     shots:['shots/shot_14.png','shots/shot_15.png','shots/shot_16.png','shots/shot_17.png','shots/shot_18.png'],
     test:[
       {q:'Что является ресурсом регистра?', opts:['То, в разрезе чего','То, что считаем','Служебное'], a:1},
       {q:'Что такое регистратор?', opts:['Документ','Справочник','Отчёт'], a:0},
       {q:'Вид регистра для остатков?', opts:['Обороты','Остатки','Сведения'], a:1},
       {q:'Что делает конструктор движений?', opts:['Пишет код','Создаёт отчёт','Удаляет'], a:0},
       {q:'Где хранятся движения?', opts:['В документе','В регистре','В форме'], a:1}
     ], task:{type:'register', name:'ПродажиТоваров', text:'Создай регистр «ПродажиТоваров» и проведи документ «Продажа».', check:c=>c.objects.some(o=>o.folder==='regAccum'&&o.name==='ПродажиТоваров')&&c.documents.some(d=>d.typeName==='Продажа'&&d.posted)}}
  ]},
  {id:'u6', title:'Отчёты на СКД', desc:'Схема компоновки данных.', lessons:[
    {id:'l6', title:'Отчёт по продажам',
     theory:`СКД: набор данных «Запрос».
Ресурс: Сумма(Сумма).
Настройки: Список или Диаграмма, группировка, сортировка, условное оформление.
Условие: Проведен = Истина.`,
     shots:['shots/shot_19.png','shots/shot_20.png','shots/shot_21.png','shots/shot_22.png','shots/shot_23.png'],
     test:[
       {q:'Что такое СКД?', opts:['Схема компоновки данных','Справочник','Регистр'], a:0},
       {q:'Что используется как ресурс?', opts:['Сумма','Товар','Дата'], a:0},
       {q:'Какой тип отчёта можно выбрать?', opts:['Список или диаграмму','Только список','Только диаграмму'], a:0},
       {q:'Как отфильтровать непроведённые?', opts:['Условие Проведен','Группировка','Сортировка'], a:0},
       {q:'Что задаёт группировка?', opts:['Порядок строк','Ресурсы','Тип'], a:0}
     ], task:{type:'report', name:'ОтчетПоПродажам', text:'Создай отчёт «ОтчетПоПродажам» на СКД.', check:c=>c.objects.some(o=>o.folder==='reports'&&o.name==='ОтчетПоПродажам')}}
  ]},
  {id:'u7', title:'Касса и документы', desc:'ПКО, РКО, касса.', lessons:[
    {id:'l7', title:'ПКО и РКО',
     theory:`ПКО — приходный кассовый ордер (приход).
РКО — расходный кассовый ордер (расход).
Реквизиты: Контрагент (СправочникСсылка.Контрагенты), Сумма (Число 10,2).
Регистр накопления «Касса»: вид Остатки, ресурс Сумма.
ПКО делает движение Приход, РКО — Расход.`,
     shots:['shots/shot_24.png','shots/shot_25.png','shots/shot_26.png','shots/shot_27.png','shots/shot_28.png','shots/shot_29.png'],
     test:[
       {q:'Что делает ПКО?', opts:['Приход денег','Расход денег','Списание'], a:0},
       {q:'Что делает РКО?', opts:['Приход','Расход','Отчёт'], a:1},
       {q:'Что является ресурсом регистра «Касса»?', opts:['Сумма','Контрагент','Дата'], a:0},
       {q:'Вид регистра «Касса»?', opts:['Обороты','Остатки','Сведения'], a:1},
       {q:'Что такое регистратор?', opts:['Документ','Справочник','Отчёт'], a:0}
     ], task:{type:'create-doc', name:'ПКО', text:'Создай документ «ПКО» с реквизитами Контрагент и Сумма.', check:c=>c.objects.some(o=>o.folder==='docs'&&o.name==='ПКО')}}
  ]},
  {id:'u8', title:'Журналы и нумерация', desc:'Журнал, сквозная нумерация.', lessons:[
    {id:'l8', title:'Журнал кассовых документов',
     theory:`Журнал объединяет ПКО и РКО.
Графы: Контрагент, Сумма.
Остаток в журнале — через запрос к виртуальной таблице остатков (функция ПолучитьОстаток).
Нумератор «КассовыеДокументы» — сквозная нумерация для разных видов документов.`,
     shots:['shots/shot_30.png','shots/shot_31.png','shots/shot_32.png','shots/shot_33.png','shots/shot_34.png','shots/shot_35.png'],
     test:[
       {q:'Зачем нужен нумератор?', opts:['Для сквозной нумерации','Для отчётов','Для форм'], a:0},
       {q:'Что объединяет журнал?', opts:['Документы разных видов','Только ПКО','Только отчёты'], a:0},
       {q:'Что выводит ПолучитьОстаток?', opts:['Остаток денег','Сумму продаж','Список'], a:0},
       {q:'Где настраивается нумератор?', opts:['В документе','В отчёте','В форме'], a:0},
       {q:'Можно ли сделать общий номер для ПКО и РКО?', opts:['Да','Нет','Только вручную'], a:0}
     ], task:{type:'journal', name:'КассовыеДокументы', text:'Создай журнал «КассовыеДокументы» и нумератор.', check:c=>c.objects.some(o=>o.folder==='journals'&&o.name==='КассовыеДокументы')}}
  ]},
  {id:'u9', title:'Учёт экскурсий', desc:'Документы, ввод на основании, отчёт.', lessons:[
    {id:'l9', title:'Посещение экскурсий',
     theory:`Справочники «Клиенты», «Экскурсии».
Документ «Бронь»: Клиент, Экскурсия (проведение запрещено).
Перечисление «СпособОплаты»: Наличные, БанковскаяКарта.
Документ «ПосещениеЭкскурсии»: Бронь, Клиент, Экскурсия, Сумма, СпособОплаты.
Ввод на основании «Бронь» → «ПосещениеЭкскурсии» через конструктор.
Отчёт «ДоходыСЭкскурсий» на СКД.`,
     shots:['shots/shot_36.png','shots/shot_37.png','shots/shot_38.png','shots/shot_39.png','shots/shot_40.png','shots/shot_41.png'],
     test:[
       {q:'Что такое ввод на основании?', opts:['Заполнение из другого','Копирование','Удаление'], a:0},
       {q:'Где указан способ оплаты?', opts:['В перечислении','В справочнике','В отчёте'], a:0},
       {q:'Что блокирует проведение «Бронь»?', opts:['Настройка','Код','Форма'], a:0},
       {q:'Что хранит «ПосещениеЭкскурсии»?', opts:['Сумму и способ оплаты','Только клиента','Только экскурсию'], a:0},
       {q:'Где строится отчёт?', opts:['На СКД','В справочнике','В форме'], a:0}
     ], task:{type:'create-doc', name:'Бронь', text:'Создай документ «Бронь» с реквизитами Клиент и Экскурсия.', check:c=>c.objects.some(o=>o.folder==='docs'&&o.name==='Бронь')}}
  ]},
  {id:'u10', title:'Успеваемость студентов', desc:'Регистры, диаграммы, оформление.', lessons:[
    {id:'l10', title:'Отчёт по успеваемости',
     theory:`Справочники «Студенты», «Дисциплины».
Документ «ЗанятияСтудентов»: Дисциплина, табличная часть СписокСтудентов: Студент, Оценка.
Регистр «УспеваемостьСтудентов»: вид Обороты, измерения Студент и Дисциплина, ресурс Оценка.
Отчёт: средний балл, гистограмма, условное оформление по цветам.`,
     shots:['shots/shot_42.png','shots/shot_43.png','shots/shot_44.png','shots/shot_45.png','shots/shot_46.png','shots/shot_47.png'],
     test:[
       {q:'Что такое средний балл?', opts:['Ресурс','Измерение','Реквизит'], a:0},
       {q:'Что является измерением?', opts:['Студент','Оценка','СреднийБалл'], a:0},
       {q:'Какой вид диаграммы используется?', opts:['Гистограмма','Круговая','Линия'], a:0},
       {q:'Зачем условное оформление?', opts:['Цвет','Сортировка','Группировка'], a:0},
       {q:'Где задаётся средний балл?', opts:['В ресурсах','В измерениях','В условиях'], a:0}
     ], task:{type:'register', name:'УспеваемостьСтудентов', text:'Создай регистр «УспеваемостьСтудентов» и документ «ЗанятияСтудентов».', check:c=>c.objects.some(o=>o.folder==='regAccum'&&o.name==='УспеваемостьСтудентов')}}
  ]}
];

/* ===== СОСТОЯНИЕ ===== */
let DB = LS.get('r1c_db', null);
if(!DB || !DB.users){
  DB = {users:[], session:null, logs:[], progress:{}, subs:[], checks:[], adminOpenAll:false, config:{name:'Учебная база',objects:[],documents:[],records:{},registers:{}}};
  DB.users.push({id:'admin', name:'Администратор', login:'admin', pass:'admin1c', role:'admin', created:Date.now()});
  LS.set('r1c_db', DB);
}
function save(){ LS.set('r1c_db', DB); }
function log(msg){ DB.logs.unshift({t:Date.now(), msg}); DB.logs=DB.logs.slice(0,300); save(); }
function me(){ return DB.users.find(u=>u.id===DB.session)||null; }
function isAdmin(){ const u=me(); return u&&u.role==='admin'; }

/* ===== РОУТЕР ===== */
let route='home', ctx={};
function go(r,c={}){ route=r; ctx=c; render(); window.scrollTo(0,0); }

function render(){
  const u = me();
  const theme = LS.get('r1c_theme', window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');
  document.documentElement.setAttribute('data-theme', theme);
  $('#app').innerHTML = topbar(u) + `<main class="main">${screen(u)}</main>`;
  bind();
  animateIn();
}
function animateIn(){
  document.querySelectorAll('.page, .card, .unit').forEach((el,i)=>{
    el.style.opacity='0'; el.style.transform='translateY(10px)';
    setTimeout(()=>{ el.style.transition='opacity .4s ease, transform .4s ease'; el.style.opacity='1'; el.style.transform='none'; }, i*40);
  });
}
function topbar(u){
  return `<header class="topbar"><div class="topin">
    <button class="brand" data-go="home"><span class="logo">1С</span> 1С Квест</button>
    <nav class="nav">
      <button class="nbtn" data-go="home">Курсы</button>
      <button class="nbtn" data-go="glossary">Словарь</button>
      <button class="nbtn" data-go="sim">Эмулятор</button>
      ${u?`<button class="nbtn" data-go="subs">Подписка</button>`:''}
      ${u&&u.role==='admin'?`<button class="nbtn" data-go="admin">Админка</button>`:''}
      <button class="nbtn" data-theme-toggle>🌓</button>
      ${u?`<button class="nbtn solid" data-logout>Выйти</button>`:`<button class="nbtn solid" data-go="auth">Войти</button>`}
    </nav>
  </div></header>`;
}
function screen(u){
  switch(route){
    case 'home': return viewHome(u);
    case 'auth': return viewAuth();
    case 'lesson': return viewLesson(u, ctx.lessonId);
    case 'sim': return viewSim(u, ctx.lessonId);
    case 'subs': return viewSubs(u);
    case 'glossary': return viewGlossary();
    case 'admin': return isAdmin()?viewAdmin():`<div class="card"><h2>Доступ запрещён</h2><button class="btn primary" data-go="auth">Войти</button></div>`;
    default: return viewHome(u);
  }
}

/* ===== ГЛАВНАЯ ===== */
function lessonUnlocked(u, idx){
  if(!u) return true;
  if(DB.adminOpenAll) return true;
  // первый урок всегда открыт
  if(idx===0) return true;
  // предыдущий должен быть пройден на 5
  const prev = allLessons()[idx-1];
  const p = DB.progress[u.id]?.[prev.id];
  return !!(p && p.score>=5);
}
function allLessons(){ return COURSE.flatMap(u=>u.lessons); }
function viewHome(u){
  const done = u?(DB.progress[u.id]||{}):{};
  const total = allLessons().length;
  const cnt = Object.values(done).filter(l=>l.task).length;
  const pct = total?Math.round(cnt/total*100):0;
  let idx = 0;
  return `<div class="page">
    <section class="hero">
      <span class="lab">Интерактивный курс${u?', '+u.name:''}</span>
      <h1>Учись 1С прямо в браузере</h1>
      <p>Теория → тест (5 вопросов) → практика. Сердечки: 3 жизни.</p>
      <div class="row" style="max-width:420px;width:100%"><div class="track"><i style="width:${pct}%"></i></div><b>${pct}%</b></div>
      <div class="stats">
        <div class="stat"><b>${COURSE.length}</b><span>блоков</span></div>
        <div class="stat"><b>${total}</b><span>уроков</span></div>
        <div class="stat"><b>${cnt}</b><span>пройдено</span></div>
      </div>
      <button class="btn dark" data-go="sim" style="align-self:flex-start">Открыть эмулятор 1С →</button>
    </section>
    <div class="units">
      ${COURSE.map(unit=>`<div class="unit">
        <div class="uhead"><div><h2>${unit.title}</h2><p>${unit.desc}</p></div></div>
        ${unit.lessons.map(l=>{
          const curIdx = idx++;
          const p=done[l.id]||{};
          const st=p.task?'done':p.test?'test':p.theory?'theory':'';
          const label=st==='done'?'✓ пройден':st==='test'?'тест пройден':st==='theory'?'теория':'не начат';
          const locked = !lessonUnlocked(u, curIdx);
          return `<button class="lesson-btn ${locked?'locked':''}" ${locked?'disabled':''} data-lesson="${l.id}">
            <span><b>${l.title}</b> ${locked?'🔒':''}</span>
            <span class="rstate ${st==='done'?'done':''}">${label}</span>
          </button>`;
        }).join('')}
      </div>`).join('')}
    </div>
    ${!u?`<div class="card"><h3>Хочешь сохранять прогресс?</h3><p class="muted">Зарегистрируйся.</p><button class="btn primary" data-go="auth">Создать аккаунт</button></div>`:''}
  </div>`;
}

/* ===== СЛОВАРЬ ===== */
function viewGlossary(){
  return `<div class="page"><h1>Словарь терминов</h1>
    <div class="card">
      ${GLOSSARY.map(g=>`<div class="gloss"><b>${g.t}</b><p class="muted">${g.d}</p></div>`).join('')}
    </div></div>`;
}

/* ===== АВТОРИЗАЦИЯ ===== */
let authTab='login';
function viewAuth(){
  return `<div class="auth"><div class="authcard">
    <h2>${authTab==='login'?'Вход':'Регистрация'}</h2>
    <div class="tabs">
      <button class="tab ${authTab==='login'?'on':''}" data-auth-tab="login">Вход</button>
      <button class="tab ${authTab==='reg'?'on':''}" data-auth-tab="reg">Регистрация</button>
    </div>
    <div id="authMsg"></div>
    ${authTab==='reg'?`<div class="field"><label>Имя</label><input id="aName"></div>`:''}
    <div class="field"><label>Логин</label><input id="aLogin"></div>
    <div class="field"><label>Пароль</label><input id="aPass" type="password"></div>
    <button class="btn primary big" data-auth-submit>${authTab==='login'?'Войти':'Зарегистрироваться'}</button>
  </div></div>`;
}
function authSubmit(){
  const login=$('#aLogin').value.trim(), pass=$('#aPass').value, msg=$('#authMsg');
  if(!login||!pass){ msg.innerHTML='<div class="err">Заполни логин и пароль</div>'; return; }
  if(authTab==='reg'){
    const name=($('#aName')?.value||'').trim()||login;
    if(DB.users.some(u=>u.login===login)){ msg.innerHTML='<div class="err">Логин занят</div>'; return; }
    const id='u'+Date.now();
    DB.users.push({id,name,login,pass,role:'student',created:Date.now()});
    DB.session=id; save(); log('Регистрация: '+login); go('home'); return;
  }
  const u=DB.users.find(x=>x.login===login && x.pass===pass);
  if(!u){ msg.innerHTML='<div class="err">Неверный логин или пароль</div>'; return; }
  DB.session=u.id; save(); log('Вход: '+login); go('home');
}

/* ===== УРОК ===== */
function findLesson(id){ for(const u of COURSE) for(const l of u.lessons) if(l.id===id) return {unit:u, lesson:l}; return null; }
function viewLesson(u, lessonId){
  const found = findLesson(lessonId);
  if(!found) return `<div class="card">Урок не найден</div>`;
  const {unit, lesson} = found;
  const p = u ? (DB.progress[u.id]?.[lesson.id]||{}) : {};
  return `<div class="page split">
    <aside class="recap">
      <span class="lab">${unit.title}</span>
      <h2>${lesson.title}</h2>
      <div class="rc"><b>Теория</b><p>${p.theory?'✓':'прочитай'}</p></div>
      <div class="rc"><b>Тест</b><p>${p.test?(p.score+'/5'):'не пройден'}</p></div>
      <div class="rc"><b>Практика</b><p>${p.task?'✓':'выполни'}</p></div>
      <button class="btn ghost" data-go="home">← К курсам</button>
    </aside>
    <section class="work">
      <div class="card" id="theoryCard">
        <span class="lab">Теория</span>
        <h1 style="font-size:22px">${lesson.title}</h1>
        <p style="white-space:pre-line">${lesson.theory}</p>
        ${(lesson.shots||[]).map(s=>`<img class="screenshot" src="${s}" alt="Скриншот" onerror="this.style.display='none'">`).join('')}
        <button class="btn primary" data-theory-done="${lesson.id}">${p.theory?'Теория изучена ✓':'Я изучил теорию'}</button>
      </div>
      <div class="card" id="testCard" style="display:${p.theory?'flex':'none'}">
        <span class="lab">Тест (5 вопросов, 3 сердечка)</span>
        <div class="hearts" id="hearts"></div>
        <div id="testBody">${renderTest(lesson)}</div>
      </div>
      <div class="card" id="taskCard" style="display:${p.test?'flex':'none'}">
        <span class="lab">Практика</span>
        <h2>Задание</h2>
        <p>${lesson.task.text}</p>
        <button class="btn dark" data-go="sim" data-lesson-id="${lesson.id}">Перейти в эмулятор →</button>
      </div>
    </section>
  </div>`;
}
let testState = {hearts:3, answers:[]};
function renderTest(lesson){
  testState = {hearts:3, answers:[]};
  return `<div id="heartsBox" class="hearts"></div>
    ${lesson.test.map((t,i)=>`
      <div class="q" style="font-size:16px">${i+1}. ${t.q}</div>
      <div class="opts" data-qi="${i}">${t.opts.map((o,j)=>`<button class="opt" data-test="${lesson.id}" data-i="${i}" data-j="${j}">${o}</button>`).join('')}</div>
    `).join('')}
    <div class="actions"><button class="btn primary" data-finish-test="${lesson.id}">Ответить и проверить</button></div>
    <div id="testResult"></div>`;
}
function markTheory(lessonId){
  const u=me(); if(!u){ alert('Войди'); return; }
  DB.progress[u.id]=DB.progress[u.id]||{};
  DB.progress[u.id][lessonId]=DB.progress[u.id][lessonId]||{};
  DB.progress[u.id][lessonId].theory=true; save(); render();
}
function answerTest(lessonId, i, j){
  const u=me(); if(!u){ alert('Войди'); return; }
  const {lesson}=findLesson(lessonId);
  const ok = lesson.test[i].a===j;
  const btns=document.querySelectorAll(`[data-test="${lessonId}"][data-i="${i}"]`);
  btns.forEach(b=>b.classList.remove('ok','no'));
  btns[j].classList.add(ok?'ok':'no');
  if(ok){
    testState.answers[i]=true;
  } else {
    testState.answers[i]=false;
    testState.hearts--;
    renderHearts();
    if(testState.hearts<=0){
      alert('Сердечки кончились! Возврат к теории.');
      go('lesson',{lessonId}); return;
    }
  }
  // сохраняем промежуточно
  DB.progress[u.id]=DB.progress[u.id]||{};
  DB.progress[u.id][lessonId]=DB.progress[u.id][lessonId]||{};
  DB.progress[u.id][lessonId].test=true;
  save();
}
function renderHearts(){
  const box=document.getElementById('heartsBox'); if(!box) return;
  box.innerHTML = [0,1,2].map(i=>`<svg class="heart ${i<testState.hearts?'':'lost'}" viewBox="0 0 24 24" width="24" height="24"><path d="M12 21s-8-5.3-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 10c0 5.7-8 11-8 11z"/></svg>`).join('');
}
function finishTest(lessonId){
  const u=me(); if(!u){ alert('Войди'); return; }
  const {lesson}=findLesson(lessonId);
  const answers = testState.answers;
  let score=0, wrong=[];
  lesson.test.forEach((t,i)=>{
    if(answers[i]) score++;
    else wrong.push(i+1);
  });
  DB.progress[u.id]=DB.progress[u.id]||{};
  DB.progress[u.id][lessonId]=DB.progress[u.id][lessonId]||{};
  DB.progress[u.id][lessonId].score=score;
  DB.progress[u.id][lessonId].test=true;
  save();
  const res = document.getElementById('testResult');
  if(score===lesson.test.length){
    res.innerHTML = `<div class="fb good"><h3>Отлично! ${score}/${lesson.test.length}</h3><p>Урок пройден. Можешь перейти к практике.</p></div>`;
    document.getElementById('taskCard').style.display='flex';
  } else {
    res.innerHTML = `<div class="fb bad"><h3>Баллы: ${score}/${lesson.test.length}</h3><p>Ошибки в вопросах: ${wrong.join(', ')}. Повтори теорию и попробуй снова.</p><button class="btn primary" data-go="lesson" data-lesson-id="${lessonId}">К теории</button></div>`;
  }
}

/* ===== ЭМУЛЯТОР ===== */
function viewSim(u, lessonId){
  const found = lessonId ? findLesson(lessonId) : null;
  const url = 'trainer.html'+(lessonId?'?lesson='+encodeURIComponent(lessonId):'');
  return `<div class="page" style="padding:0">
    ${found?`<div class="simple"><b>Задание:</b> ${found.lesson.task.text}</div>`:''}
    <div class="simbar">
      <button class="btn ghost" data-go="home">← На главную</button>
      ${lessonId?`<button class="btn ghost" data-go="lesson" data-lesson-id="${lessonId}">← К уроку</button>`:''}
    </div>
    <div class="sim-wrap"><iframe src="${url}"></iframe></div>
  </div>`;
}

/* ===== ПОДПИСКИ ===== */
function viewSubs(u){
  const sub = DB.subs.find(s=>s.userId===u?.id);
  return `<div class="page"><h1>Подписка</h1>
    <p class="muted">${sub?`Активна до ${new Date(sub.until).toLocaleDateString()}`:'Не активна'}</p>
    <div class="plans">
      ${[{id:'m',title:'Месяц',price:'99 ₽',days:30},{id:'y',title:'Год',price:'899 ₽',days:365,best:true},{id:'life',title:'Навсегда',price:'1990 ₽',days:36500}].map(p=>`<div class="plan ${p.best?'best':''}"><h2>${p.title}</h2><div class="price">${p.price}</div><button class="btn primary" data-buy="${p.id}" data-days="${p.days}">Оформить</button></div>`).join('')}
    </div></div>`;
}
function buySub(id, days){
  const u=me(); if(!u) return;
  const until=Date.now()+days*86400000;
  DB.subs=DB.subs.filter(s=>s.userId!==u.id);
  DB.subs.push({userId:u.id, until, plan:id}); save();
  log('Подписка '+id+' для '+u.login); render();
}

/* ===== АДМИНКА ===== */
let adminTab='users';
function viewAdmin(){
  return `<div class="page"><h1>Админ-панель</h1>
    <div class="admin-tabs">
      <button class="admin-tab ${adminTab==='users'?'on':''}" data-admin-tab="users">Пользователи</button>
      <button class="admin-tab ${adminTab==='courses'?'on':''}" data-admin-tab="courses">Курсы</button>
      <button class="admin-tab ${adminTab==='access'?'on':''}" data-admin-tab="access">Доступ</button>
      <button class="admin-tab ${adminTab==='logs'?'on':''}" data-admin-tab="logs">Журнал</button>
      <button class="admin-tab ${adminTab==='sync'?'on':''}" data-admin-tab="sync">Перенос прогресса</button>
    </div>
    ${adminTab==='users'?adminUsers():''}
    ${adminTab==='courses'?adminCourses():''}
    ${adminTab==='access'?adminAccess():''}
    ${adminTab==='logs'?adminLogs():''}
    ${adminTab==='sync'?adminSync():''}
  </div>`;
}
function adminUsers(){
  return `<div class="card"><h2>Пользователи (${DB.users.length})</h2>
    <table class="sim-table"><thead><tr><th>Имя</th><th>Логин</th><th>Роль</th><th>Действия</th></tr></thead><tbody>
    ${DB.users.map(u=>`<tr><td>${u.name}</td><td>${u.login}</td>
    <td><select data-role-user="${u.id}">${['admin','teacher','student'].map(r=>`<option ${u.role===r?'selected':''}>${r}</option>`).join('')}</select></td>
    <td><button class="btn ghost" data-reset-pass="${u.id}">Сброс</button><button class="btn ghost" data-del-user="${u.id}">Удалить</button></td></tr>`).join('')}
    </tbody></table></div>`;
}
function adminCourses(){
  return `<div class="card"><h2>Курсы и уроки</h2>
    ${COURSE.map(unit=>`<div style="border:1px solid var(--line);border-radius:8px;padding:12px;margin-bottom:8px">
      <b>${unit.title}</b><p class="small">${unit.desc}</p>
      ${unit.lessons.map(l=>`<div style="display:flex;justify-content:space-between;padding:6px 0;border-top:1px solid var(--line)">
        <span>${l.title}</span><span class="small">вопросов: ${l.test.length}</span></div>`).join('')}
    </div>`).join('')}</div>`;
}
function adminAccess(){
  return `<div class="card"><h2>Доступ</h2>
    <label class="field"><span>Открыть все уроки всем студентам</span>
    <button class="switch ${DB.adminOpenAll?'on':''}" data-toggle-all><span class="knob"></span></button></label>
    <p class="muted small">Если выключено — открыт только первый урок, каждый следующий открывается только после прохождения на 5 баллов.</p></div>`;
}
function adminLogs(){
  return `<div class="card"><h2>Журнал</h2><div class="log">${DB.logs.length?DB.logs.map(l=>`<div>${new Date(l.t).toLocaleString()} — ${l.msg}</div>`).join(''):'<div>Пусто</div>'}</div></div>`;
}
function adminSync(){
  return `<div class="card"><h2>Перенос прогресса</h2>
    <button class="btn primary" data-export>Скачать JSON</button>
    <label class="field"><span>Импорт JSON</span><input type="file" id="importFile" accept="application/json"></label></div>`;
}
function exportData(){
  const b=new Blob([JSON.stringify(DB,null,2)],{type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download='1c-quest-backup.json'; a.click();
}
function importData(file){
  const r=new FileReader();
  r.onload=()=>{ try{ DB=JSON.parse(r.result); save(); alert('Импорт выполнен'); render(); }catch(e){ alert('Ошибка'); } };
  r.readAsText(file);
}

/* ===== СОБЫТИЯ ===== */
function bind(){
  document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{
    const r=b.dataset.go;
    if(r==='lesson') go('lesson',{lessonId:b.dataset.lessonId});
    else if(r==='sim') go('sim',{lessonId:b.dataset.lessonId});
    else go(r);
  });
  document.querySelectorAll('[data-lesson]').forEach(b=>b.onclick=()=>{ if(!b.disabled) go('lesson',{lessonId:b.dataset.lesson}); });
  document.querySelector('[data-theme-toggle]')?.addEventListener('click',()=>{
    const cur=document.documentElement.getAttribute('data-theme');
    const next=cur==='dark'?'light':'dark'; LS.set('r1c_theme',next);
    document.documentElement.setAttribute('data-theme',next);
  });
  document.querySelector('[data-logout]')?.addEventListener('click',()=>{ DB.session=null; save(); go('home'); });
  document.querySelectorAll('[data-auth-tab]').forEach(b=>b.onclick=()=>{ authTab=b.dataset.authTab; render(); });
  document.querySelector('[data-auth-submit]')?.addEventListener('click', authSubmit);
  document.querySelectorAll('[data-theory-done]').forEach(b=>b.onclick=()=>markTheory(b.dataset.theoryDone));
  document.querySelectorAll('[data-test]').forEach(b=>b.onclick=()=>answerTest(b.dataset.test, +b.dataset.i, +b.dataset.j));
  document.querySelectorAll('[data-finish-test]').forEach(b=>b.onclick=()=>finishTest(b.dataset.finishTest));
  document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>buySub(b.dataset.buy,+b.dataset.days));
  document.querySelectorAll('[data-admin-tab]').forEach(b=>b.onclick=()=>{ adminTab=b.dataset.adminTab; render(); });
  document.querySelector('[data-toggle-all]')?.addEventListener('click',()=>{ DB.adminOpenAll=!DB.adminOpenAll; save(); render(); });
  document.querySelectorAll('[data-del-user]').forEach(b=>b.onclick=()=>{
    DB.users=DB.users.filter(u=>u.id!==b.dataset.delUser);
    DB.subs=DB.subs.filter(s=>s.userId!==b.dataset.delUser); save(); render();
  });
  document.querySelectorAll('[data-role-user]').forEach(s=>s.onchange=()=>{
    const u=DB.users.find(x=>x.id===s.dataset.roleUser); if(u){ u.role=s.value; save(); }
  });
  document.querySelectorAll('[data-reset-pass]').forEach(b=>b.onclick=()=>{
    const u=DB.users.find(x=>x.id===b.dataset.resetPass); if(u){
      const p=prompt('Новый пароль для '+u.login+':','123456'); if(p){ u.pass=p; save(); alert('Пароль обновлён'); }
    }
  });
  document.querySelector('[data-export]')?.addEventListener('click', exportData);
  document.querySelector('#importFile')?.addEventListener('change',(e)=>{ if(e.target.files[0]) importData(e.target.files[0]); });
  renderHearts();
}

render();
