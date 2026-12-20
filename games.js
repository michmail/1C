/* =====================================================
   1С Квест — две игры: «Архитектор базы» (логика, переделана) и «Охота на баги» (2D-аркада).
   Подключается до app.js и получает общий набор помощников (kit) из каркаса игр.
   ===================================================== */
(window.R1C_GAME_MODS=window.R1C_GAME_MODS||[]).push(function(K){
'use strict';
var GAME_START=K.GAME_START,gameDef=K.gameDef,gmIntro=K.gmIntro,gmResult=K.gmResult,gmStat=K.gmStat,gmKeys=K.gmKeys,gmOn=K.gmOn,gmLater=K.gmLater,
    stage=K.stage,$=K.$,$$=K.$$,esc=K.esc,shuffle=K.shuffle,gameFinish=K.gameFinish,buzz=K.buzz,DBG=K.DBG,ic=K.ic,GM=K.GM,calm=K.calm,hearts3=K.hearts3;

/* =====================================================
   АРХИТЕКТОР БАЗЫ
   Шаг 1 — какой объект конфигурации нужен. Шаг 2 — куда положить каждое поле.
   В конце показывается «дерево конфигурации», как в Конфигураторе.
   ===================================================== */
var KINDS=[
  {k:'cat',n:'Справочник',h:'список: товары, клиенты',i:'📚',grp:'Справочники'},
  {k:'doc',n:'Документ',h:'событие: продажа, приход',i:'📄',grp:'Документы'},
  {k:'ireg',n:'Регистр сведений',h:'данные по датам',i:'🗓️',grp:'Регистры сведений'},
  {k:'areg',n:'Регистр накопления',h:'остатки и обороты',i:'📦',grp:'Регистры накопления'},
  {k:'enum',n:'Перечисление',h:'фиксированный набор значений',i:'🔖',grp:'Перечисления'},
  {k:'const',n:'Константа',h:'одно значение на всю базу',i:'📌',grp:'Константы'},
  {k:'rep',n:'Отчёт',h:'только показывает данные',i:'📊',grp:'Отчёты'}
];
var KIND=function(k){return KINDS.filter(function(x){return x.k===k})[0]};
var BUCKETS={
  cat:[['attr','Реквизит'],['tab','Табличная часть'],['no','Не создавать']],
  doc:[['attr','Реквизит (шапка)'],['tab','Табличная часть'],['no','Не создавать']],
  ireg:[['dim','Измерение'],['res','Ресурс'],['attr','Реквизит'],['no','Не создавать']],
  areg:[['dim','Измерение'],['res','Ресурс'],['attr','Реквизит'],['no','Не создавать']],
  enum:[['val','Значение'],['no','Не подходит']]
};
var BN={attr:'Реквизиты',tab:'Табличные части',dim:'Измерения',res:'Ресурсы',val:'Значения'};
var BORDER=['dim','res','val','attr','tab'];

var BRIEFS=[
 {t:'Список товаров',name:'Товары',kind:'cat',txt:'Магазину нужен список товаров: что продаём, как это называется и в чём измеряется.',
  kwhy:'Товаров много, они живут долго и на них ссылаются документы — это справочник.',
  items:[['Артикул','attr','Одно значение на товар — обычный реквизит.'],
         ['Единица измерения','attr','Тоже одно значение на товар.'],
         ['Штрихкоды (у товара их несколько)','tab','Нужно много значений для одного товара — это табличная часть.'],
         ['Наименование','no','Наименование и Код у справочника уже есть «из коробки» — это стандартные реквизиты.'],
         ['Остаток на складе','no','Остаток не хранят в справочнике — его считает регистр накопления.'],
         ['Цена (меняется по датам)','no','Значения, которые меняются по датам, хранит регистр сведений, а не справочник.']]},
 {t:'Наши клиенты',name:'Клиенты',kind:'cat',txt:'Нужна картотека клиентов: реквизиты для договоров и контактные лица.',
  kwhy:'Клиентов много, они повторяются в документах — это справочник.',
  items:[['ИНН','attr','Одно значение на клиента — реквизит.'],
         ['Юридический адрес','attr','Один адрес на клиента — реквизит.'],
         ['Контактные лица','tab','У клиента может быть несколько контактов — это табличная часть.'],
         ['Сумма долга клиента','no','Долг считается по движениям документов в регистре, а не вводится руками.'],
         ['Код','no','Код — стандартный реквизит справочника, создавать его не нужно.'],
         ['Дата последней покупки','no','Это выясняется из документов продаж. Хранить отдельно — значит завести устаревшие данные.']]},
 {t:'Кадровый учёт',name:'Сотрудники',kind:'cat',txt:'Отделу кадров нужен список сотрудников с основными данными и телефонами.',
  kwhy:'Сотрудники — долгоживущий список, на него ссылаются приказы и табели. Это справочник.',
  items:[['Табельный номер','attr','Одно значение на человека — реквизит.'],
         ['Дата рождения','attr','Одно значение на человека — реквизит.'],
         ['Телефоны (рабочий, личный, домашний)','tab','Телефонов может быть несколько — табличная часть.'],
         ['ФИО','no','ФИО — это Наименование, оно у справочника уже есть.'],
         ['Возраст','no','Возраст вычисляется из даты рождения. Если его хранить — он устареет уже на следующий день.'],
         ['Должность','attr','Одно значение на человека (обычно ссылка на справочник должностей) — реквизит.']]},
 {t:'Продажа клиенту',name:'РеализацияТоваров',kind:'doc',txt:'Менеджер оформляет отгрузку: кому, с какого склада и какие товары в каком количестве.',
  kwhy:'Продажа — это событие с датой и номером, которое двигает остатки. Событие — документ.',
  items:[['Клиент','attr','Один клиент на всю продажу — реквизит шапки.'],
         ['Склад отгрузки','attr','Один склад на документ — реквизит шапки.'],
         ['Товар','tab','Товаров в продаже несколько — они идут строками табличной части.'],
         ['Количество','tab','Количество своё у каждого товара — колонка табличной части.'],
         ['Дата документа','no','Дата и Номер у документа есть из коробки.'],
         ['Остаток товара после продажи','no','Остаток считает регистр накопления по проведённым документам.']]},
 {t:'Приход от поставщика',name:'ПоступлениеТоваров',kind:'doc',txt:'Кладовщик принимает товар: от кого, на какой склад, какие позиции и по какой цене.',
  kwhy:'Приход — событие, после которого на складе становится больше товара. Это документ.',
  items:[['Поставщик','attr','Один поставщик на приход — реквизит шапки.'],
         ['Склад','attr','Принимаем на один склад — реквизит шапки.'],
         ['Товар','tab','Позиций в приходе несколько — табличная часть.'],
         ['Цена закупки','tab','Цена своя у каждой позиции — колонка табличной части.'],
         ['Номер','no','Номер — стандартный реквизит документа, создавать не нужно.'],
         ['Ответственный менеджер','attr','Один на документ — реквизит шапки.']]},
 {t:'Заказ клиента',name:'ЗаказКлиента',kind:'doc',txt:'Клиент заказывает товары к определённой дате. Менеджер заводит заказ и пишет комментарий.',
  kwhy:'Заказ — это конкретное событие с датой, номером и строками. Документ.',
  items:[['Клиент','attr','Один клиент на заказ — реквизит шапки.'],
         ['Желаемая дата отгрузки','attr','Одна дата на весь заказ — реквизит шапки.'],
         ['Комментарий','attr','Один текст на заказ — реквизит шапки.'],
         ['Товар','tab','Заказанных товаров несколько — табличная часть.'],
         ['Количество','tab','Количество у каждой позиции своё — колонка табличной части.'],
         ['Телефон клиента','no','Телефон уже хранится у клиента в справочнике. Копировать его в заказ — значит дублировать данные.']]},
 {t:'История цен',name:'ЦеныТоваров',kind:'ireg',txt:'Нужно узнавать цену товара на любую дату в прошлом: цена меняется, а старые документы должны помнить старую.',
  kwhy:'Значения, которые меняются по датам, хранит периодический регистр сведений.',
  items:[['Период','no','У периодического регистра сведений поле «Период» уже есть.'],
         ['Товар','dim','Цена хранится «в разрезе товара» — это измерение.'],
         ['Вид цены','dim','Розничная, оптовая… Цена в разрезе вида цены — тоже измерение.'],
         ['Цена','res','Что именно храним — число. Это ресурс.'],
         ['Кто изменил цену','attr','Справочная информация, по ней не отбирают и не группируют — реквизит.'],
         ['Название товара','no','Название лежит в справочнике. Регистр хранит только ссылку на товар.']]},
 {t:'Курсы валют',name:'КурсыВалют',kind:'ireg',txt:'Бухгалтерии нужен курс каждой валюты на любую дату, чтобы пересчитывать суммы.',
  kwhy:'Курс меняется во времени, хранить его нужно по датам — это периодический регистр сведений.',
  items:[['Период','no','Период у периодического регистра сведений есть изначально.'],
         ['Валюта','dim','Курс хранится в разрезе валют — измерение.'],
         ['Курс','res','Число, которое храним, — ресурс.'],
         ['Кратность','res','Тоже число, которое храним вместе с курсом, — ресурс.'],
         ['Источник курса','attr','Пояснительная информация — реквизит.'],
         ['Название валюты','no','Название лежит в справочнике валют.']]},
 {t:'Остатки на складах',name:'ТоварыНаСкладах',kind:'areg',txt:'Нужно в любой момент знать, сколько каких товаров лежит на каждом складе.',
  kwhy:'Остатки и обороты считает регистр накопления (вид «Остатки»), а документы его наполняют.',
  items:[['Товар','dim','«Чего» остаток — разрез учёта, то есть измерение.'],
         ['Склад','dim','«Где» остаток — тоже измерение.'],
         ['Количество','res','Сколько — это числовой ресурс.'],
         ['Себестоимость','res','Сумма, которую считаем, — ресурс.'],
         ['Дата движения','no','Период у регистра накопления есть из коробки.'],
         ['Документ-основание','no','Документ, который сделал запись, хранится в стандартном поле «Регистратор».']]},
 {t:'Продажи по менеджерам',name:'Продажи',kind:'areg',txt:'Руководитель хочет смотреть, кто, кому и на какую сумму продал, и считать обороты за период.',
  kwhy:'Суммы и количества по разрезам, которые нужно считать за период, — это регистр накопления (вид «Обороты»).',
  items:[['Менеджер','dim','«Кто продал» — разрез учёта, измерение.'],
         ['Клиент','dim','«Кому продали» — разрез учёта, измерение.'],
         ['Сумма продажи','res','Число, которое суммируем, — ресурс.'],
         ['Количество','res','Тоже суммируемое число — ресурс.'],
         ['Наименование клиента','no','Название клиента берём из справочника по ссылке, копировать не нужно.'],
         ['Дата продажи','no','Период у регистра накопления уже есть.']]},
 {t:'Статусы заказа',name:'СтатусыЗаказов',kind:'enum',txt:'Заказ может быть новым, в работе, выполненным или отменённым. Список состояний менять не будем.',
  kwhy:'Набор значений заранее известен и не меняется во время работы — это перечисление.',
  items:[['Новый','val','Одно из возможных состояний — значение перечисления.'],
         ['В работе','val','Одно из возможных состояний — значение перечисления.'],
         ['Выполнен','val','Одно из возможных состояний — значение перечисления.'],
         ['Отменён','val','Одно из возможных состояний — значение перечисления.'],
         ['Иванов И. И.','no','Конкретный человек — данные, они живут в справочнике.'],
         ['Сумма заказа','no','Это число, которое считается, а не одно из состояний.']]},
 {t:'Способы оплаты',name:'СпособыОплаты',kind:'enum',txt:'Касса принимает деньги тремя способами. Пользователь не должен добавлять свои способы.',
  kwhy:'Фиксированный список, который не расширяет пользователь, — перечисление.',
  items:[['Наличные','val','Один из способов — значение перечисления.'],
         ['Банковская карта','val','Один из способов — значение перечисления.'],
         ['Безналичный расчёт','val','Один из способов — значение перечисления.'],
         ['Конкретный банк «Север»','no','Банков много, их добавляют и меняют — они должны жить в справочнике.'],
         ['Сумма платежа','no','Это число, а не вариант выбора.']]}
];

/* =====================================================
   КЕЙС-СТУДИЯ — сюжетные задачи из реальной работы 1С.
   ===================================================== */
GAME_START.case=function(){
 var g=gameDef('case');
 var cases=[
  {t:'Склад теряет остатки',s:'После проведения продажи остаток товара не уменьшается. Заказчик просит «поправить справочник товаров».',q:'С чего начнёшь?',o:['Добавлю реквизит «Остаток» в справочник','Проверю движения документа и регистр накопления','Переименую документ продажи'],a:1,e:'Остатки рассчитываются по движениям документов в регистре накопления. Реквизит справочника не заменяет учёт движений.'},
  {t:'Цена меняется каждый день',s:'Нужно хранить историю цен и получать цену на любую прошлую дату.',q:'Какой объект подходит лучше?',o:['Константа','Регистр сведений с периодичностью','Перечисление'],a:1,e:'Регистр сведений может хранить историю значений по периодам и измерениям.'},
  {t:'У клиента несколько телефонов',s:'В карточке клиента должно быть несколько контактных номеров с типом и комментарием.',q:'Как лучше смоделировать данные?',o:['Один строковый реквизит','Табличная часть контактов','Отдельная константа'],a:1,e:'Табличная часть хранит несколько однотипных строк внутри одного элемента справочника.'},
  {t:'Отчёт показывает пусто',s:'Документы введены, но отчёт не видит данные после проведения.',q:'Что проверить в первую очередь?',o:['Формирование движений и запрос отчёта','Цвет формы','Синоним справочника'],a:0,e:'Отчёт обычно читает данные из регистров. Нужно проверить, записывает ли документ ожидаемые движения.'},
  {t:'Слишком много дублей',s:'Пользователи создают одного и того же контрагента несколько раз.',q:'Какое решение наиболее полезно?',o:['Проверка уникальности и поиск перед созданием','Удалить все документы','Спрятать поле Наименование'],a:0,e:'Нужно выявить совпадения по ключевым данным и предупреждать пользователя до создания дубля.'},
  {t:'Медленный список',s:'Список документов долго открывается после роста базы.',q:'Какой подход разумнее?',o:['Добавить случайные паузы','Проверить запрос, отборы и объём загружаемых данных','Сделать шрифт меньше'],a:1,e:'Начни с анализа запроса и объёма данных. Загружай только необходимые поля и строки.'},
  {t:'Нужны фиксированные статусы',s:'У заявки может быть только один из заранее утверждённых статусов.',q:'Что использовать?',o:['Перечисление','Регистр накопления','Табличную часть'],a:0,e:'Перечисление подходит для закрытого набора вариантов, который задаёт разработчик.'}
 ];
 gmIntro(g,['7 рабочих ситуаций из мира 1С','Выбирай решение, которое выдержит реальную эксплуатацию','После каждого ответа — разбор и объяснение последствий','За точные решения получаешь очки и открываешь итоговый разбор'],start);
 function start(){
  gameStop();var bank=shuffle(cases).slice(0,5),i=0,score=0,good=0,streak=0,results=[];
  function paint(){
   if(i>=bank.length)return finish();
   var c=bank[i];
   stage().innerHTML='<div class="case-progress"><div class="row between"><span class="chip">Кейс '+(i+1)+' / '+bank.length+'</span><b>'+score+' очков</b></div><div class="gm-bar"><i style="width:'+(i/bank.length*100)+'%"></i></div></div><article class="card case-card"><span class="case-kicker">РАБОЧАЯ СИТУАЦИЯ</span><h2>'+esc(c.t)+'</h2><p>'+esc(c.s)+'</p><h3>'+esc(c.q)+'</h3><div class="case-options">'+c.o.map((v,k)=>'<button class="btn case-option" data-k="'+k+'">'+esc(v)+'</button>').join('')+'</div><div id="case-fb"></div></article>';
   $$('.case-option',stage()).forEach(b=>b.onclick=function(){answer(+b.dataset.k)});
  }
  function answer(k){
   var c=bank[i],ok=k===c.a;if(ok){good++;streak++;score+=120+Math.min(60,(streak-1)*20)}else streak=0;
   $$('.case-option',stage()).forEach((b,j)=>{b.disabled=true;if(j===c.a)b.classList.add('good');else if(j===k)b.classList.add('bad')});
   $('#case-fb').innerHTML='<div class="case-explain '+(ok?'good':'bad')+'"><b>'+(ok?'Верное решение · +'+(120+Math.min(60,(streak-1)*20)):'Разберём решение')+'</b><p>'+esc(c.e)+'</p><button class="btn pri block" id="case-next">'+(i===bank.length-1?'Завершить кейсы':'Следующая ситуация')+'</button></div>';
   $('#case-next').onclick=function(){i++;paint()};
  }
  function finish(){
   var res=gameFinish('case',score,Math.min(25,Math.floor(score/50)),{correct:good,rounds:bank.length});
   gmResult(g,score,res,gmStat(good,'решений верно')+gmStat(bank.length-good,'разобрано ошибок')+gmStat(streak,'серия в конце'),{emoji:good===bank.length?'🏆':'🧩',title:good===bank.length?'Ты мыслишь как разработчик!':'Кейсы разобраны',sub:'Разбор '+bank.length+' рабочих ситуаций',onAgain:()=>GAME_START.case()});
  }
  paint();
 }
};

GAME_START.architect=function(){
  var g=gameDef('architect'),N=5;
  gmIntro(g,[
    'Тебе приходит задача от «заказчика»: что нужно хранить или учитывать.',
    '<b>Шаг 1.</b> Выбери, какой объект создать в конфигурации: справочник, документ, регистр…',
    '<b>Шаг 2.</b> Разложи поля по местам: реквизит, табличная часть, измерение, ресурс. Часть полей создавать вообще не нужно — они уже есть или считаются сами.',
    'В конце каждой задачи показывается готовое «дерево конфигурации», как в Конфигураторе. 5 задач за игру.'
  ],run);
  function run(){
    var set=shuffle(BRIEFS).slice(0,N),r=0,total=0,kindOk=0,fieldOk=0,fieldAll=0,perfect=0;
    stage().innerHTML='<div class="gm-top"><span class="pill" id="arN"></span><span class="pill">'+ic('bolt')+'<b id="arS">0</b></span></div><div id="arBody"></div>';
    var body=$('#arBody');
    function head(){var b=set[r];$('#arN').textContent='Задача '+(r+1)+' из '+N;$('#arS').textContent=total;return b}
    function showKind(){
      var b=head();
      body.innerHTML='<div class="card arc-brief"><span class="arc-tag">Задача от заказчика</span><h2>'+esc(b.t)+'</h2><p>'+esc(b.txt)+'</p></div>'+
        '<div class="arc-step"><b>Шаг 1.</b> Какой объект создадим?</div>'+
        '<div class="arc-kinds">'+KINDS.map(function(k){return '<button class="arc-k" data-k="'+k.k+'"><span class="arc-ki">'+k.i+'</span><b>'+k.n+'</b><small>'+k.h+'</small></button>'}).join('')+'</div>'+
        '<div id="arFb"></div>';
      if(DBG())stage().dataset.ans=JSON.stringify({kind:b.kind,items:b.items.map(function(x){return [x[0],x[1]]})});
      $('.arc-kinds',body).onclick=function(e){var bt=e.target.closest('.arc-k');if(!bt||bt.disabled)return;pickKind(bt.dataset.k)};
    }
    function pickKind(k){
      var b=set[r],ok=k===b.kind;
      $$('.arc-k',body).forEach(function(x){x.disabled=true;if(x.dataset.k===b.kind)x.classList.add('good');else if(x.dataset.k===k)x.classList.add('bad')});
      if(ok){total+=30;kindOk++}else buzz(30);
      $('#arS').textContent=total;
      $('#arFb').innerHTML='<div class="gm-fb '+(ok?'ok':'bad')+'"><b>'+(ok?'Верно! +30.':'Не то.')+'</b> '+(ok?'':'Нужен объект «'+KIND(b.kind).n+'». ')+esc(b.kwhy)+'</div>'+
        '<button class="btn pri block" id="arNx" style="margin-top:12px">Дальше: поля</button>';
      $('#arNx').onclick=showFields;
      var nb=$('#arNx');if(nb&&nb.scrollIntoView)nb.scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'});
    }
    function showFields(){
      var b=set[r],bk=BUCKETS[b.kind],kd=KIND(b.kind),
          items=b.items.map(function(it,i){return {i:i,l:it[0],a:it[1],w:it[2],v:null}}),order=shuffle(items),locked=false;
      body.innerHTML='<div class="card arc-obj"><span class="arc-oi">'+kd.i+'</span><div><small>'+kd.n+'</small><b>«'+esc(b.name)+'»</b></div></div>'+
        '<div class="arc-step"><b>Шаг 2.</b> Куда положим каждое поле?</div>'+
        '<div class="arc-fields" id="arF">'+order.map(function(it){
          return '<div class="arc-f" data-i="'+it.i+'"><div class="arc-fn">'+esc(it.l)+'</div><div class="arc-bk" style="--n:'+bk.length+'">'+
            bk.map(function(x){return '<button data-b="'+x[0]+'">'+x[1]+'</button>'}).join('')+'</div><div class="arc-why"></div></div>'}).join('')+'</div>'+
        '<button class="btn pri block" id="arCk" style="margin-top:14px" disabled>Проверить</button><div id="arFb"></div>';
      var ck=$('#arCk');
      $('#arF').onclick=function(e){
        var bt=e.target.closest('.arc-bk button');if(!bt||locked)return;
        var row=bt.closest('.arc-f'),it=items[+row.dataset.i];
        $$('button',row).forEach(function(x){x.classList.toggle('on',x===bt)});
        it.v=bt.dataset.b;
        ck.disabled=items.some(function(x){return x.v===null});
      };
      ck.onclick=function(){
        if(locked||items.some(function(x){return x.v===null}))return;
        locked=true;ck.remove();
        var good=0;
        items.forEach(function(it){
          var row=$('.arc-f[data-i="'+it.i+'"]',body),ok=it.v===it.a;if(ok)good++;
          row.classList.add(ok?'good':'bad');
          $$('button',row).forEach(function(x){x.disabled=true;if(x.dataset.b===it.a)x.classList.add('right')});
          $('.arc-why',row).innerHTML=(ok?'':'<b>Правильно: '+esc(bk.filter(function(x){return x[0]===it.a})[0][1])+'.</b> ')+esc(it.w);
        });
        var pts=good*10+(good===items.length?10:0);total+=pts;fieldOk+=good;fieldAll+=items.length;if(good===items.length)perfect++;
        $('#arS').textContent=total;if(good<items.length)buzz(30);
        $('#arFb').innerHTML='<div class="gm-fb '+(good===items.length?'ok':'bad')+'"><b>'+(good===items.length?'Всё на местах! +'+pts+'.':'На местах '+good+' из '+items.length+'. +'+pts+'.')+'</b> Вот как выглядит готовый объект в Конфигураторе:</div>'+
          treeHTML(b)+'<button class="btn pri block" id="arNx" style="margin-top:12px">'+(r>=N-1?'Результат':'Следующая задача')+'</button>';
        $('#arNx').onclick=function(){r++;if(r>=N)finish();else showKind()};
        var nb=$('#arNx');if(nb&&nb.scrollIntoView)nb.scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'});
      };
    }
    function treeHTML(b){
      var kd=KIND(b.kind),groups={};
      b.items.forEach(function(it){if(it[1]!=='no')(groups[it[1]]=groups[it[1]]||[]).push(it[0].replace(/\s*\(.*\)\s*$/,''))});
      var li=BORDER.filter(function(k){return groups[k]}).map(function(k){
        return '<li><span class="arc-tg">'+BN[k]+'</span><ul>'+groups[k].map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></li>'}).join('');
      return '<div class="arc-tree" aria-label="Дерево конфигурации"><div class="arc-tr-h">Конфигурация</div><ul><li><span class="arc-tg top">'+kd.i+' '+kd.grp+'</span><ul><li><b>'+esc(b.name)+'</b><ul>'+li+'</ul></li></ul></li></ul></div>';
    }
    function finish(){
      var wantXP=Math.min(25,Math.floor(total/20)),res=gameFinish('architect',total,wantXP,perfect===N?{perfect:true}:null);
      gmResult(g,total,res,gmStat(kindOk+'/'+N,'объектов выбрано')+gmStat(fieldOk+'/'+fieldAll,'полей на месте')+gmStat(perfect,'задач без ошибок'),
        {emoji:perfect===N?'👑':total>=360?'🏗️':'📐',title:perfect===N?'Безупречный проект!':total>=360?'Крепкая архитектура':'Проект сдан'});
    }
    showKind();
  }
};

/* =====================================================
   ОХОТА НА БАГИ — 2D-аркада на canvas.
   ===================================================== */
var BUG_NAMES=['NULL','404','Отказ','Цикл∞','Зависло','Дубль','Тип?','Ошибка','Таймаут','Блокировка'];
GAME_START.bugs=function(){
  var g=gameDef('bugs');
  gmIntro(g,[
    'Твой корабль «Проведение» стреляет сам — тебе нужно только двигаться.',
    'Тяни палец (или мышь) по полю. На клавиатуре — ← → или A D. Пробел — пауза.',
    'Сбивай багов: жуки покрупнее выдерживают несколько попаданий. Не подставляйся под их выстрелы.',
    'Бонусы: ⚡ — второй и третий ствол, 🛡 — щит на один удар, ✚ — дополнительная жизнь. Каждые 5 волн прилетает босс «Зависание».'
  ],run);
  function run(){
    stage().innerHTML='<div class="gm-top"><span class="pill gm-hearts" id="bgH"></span><span class="pill">'+ic('bolt')+'<b id="bgS">0</b></span><span class="pill" id="bgW">Волна 1</span><button class="btn sm ghost rn-pause" id="bgP" aria-label="Пауза">Ⅱ</button></div>'+
      '<div class="bg-wrap" id="bgWrap"><canvas id="bgC"></canvas><div class="rn-ov" id="bgO" hidden>Пауза<small>Нажми, чтобы продолжить</small></div></div>';
    var cv=$('#bgC'),cx=cv.getContext('2d'),wrap=$('#bgWrap'),OV=$('#bgO');
    var LW=360,LH=520,DPR=1,K0=1,FM='ui-monospace,Menlo,Consolas,monospace';
    function fit(){
      var avail=Math.max(280,wrap.parentElement.clientWidth||360),k=Math.min(avail/LW,Math.max(.62,(innerHeight-285)/LH),1.45);
      K0=k;DPR=Math.min(2,window.devicePixelRatio||1);
      cv.style.width=Math.round(LW*k)+'px';cv.style.height=Math.round(LH*k)+'px';
      cv.width=Math.round(LW*k*DPR);cv.height=Math.round(LH*k*DPR);
    }
    fit();gmOn(window,'resize',fit);
    var rnd=Math.random;
    var S={t:0,score:0,lives:3,wave:0,px:LW/2,tx:LW/2,py:LH-62,inv:0,shield:false,gun:1,fireT:0,combo:0,comboT:0,kills:0,
           bul:[],ebl:[],en:[],pk:[],pt:[],queue:[],pause:false,over:false,shake:0,flash:0,banner:0,bannerTxt:'',boss:false,waveDone:0,maxWave:1};
    var stars=[];for(var i=0;i<70;i++)stars.push({x:rnd()*LW,y:rnd()*LH,z:.3+rnd()*.9,s:rnd()*6});
    function hud(){$('#bgH').innerHTML=hearts3(S.lives);$('#bgS').textContent=S.score;$('#bgW').textContent=S.boss?'Босс!':'Волна '+Math.max(1,S.wave)}
    function banner(t){S.bannerTxt=t;S.banner=1.6}
    function spawnWave(){
      S.wave++;S.maxWave=S.wave;S.boss=S.wave%5===0;S.queue=[];
      if(S.boss){
        S.queue.push({at:S.t+.4,mk:function(){return {k:'boss',x:LW/2,y:-60,w:112,h:58,hp:34+S.wave*3,mx:34+S.wave*3,vx:70,vy:50,ph:0,fire:1.2,name:'Зависание',sc:300}}});
        banner('Босс: «Зависание»');
      }else{
        var n=Math.min(18,4+S.wave*2),cols=Math.min(7,n),t0=S.t+.6;
        for(var i=0;i<n;i++)(function(i){
          var kind=S.wave>=3&&i%5===4?'loop':S.wave>=2&&i%3===2?'beetle':'gnat',col=i%cols,row=Math.floor(i/cols);
          S.queue.push({at:t0+row*.9+col*.18,mk:function(){
            var x=28+col*((LW-56)/Math.max(1,cols-1));
            if(kind==='gnat')return {k:'gnat',x:x,y:-24,w:26,h:22,hp:1,mx:1,vy:60+S.wave*4,ph:rnd()*6,amp:30+rnd()*20,x0:x,fire:3+rnd()*4,name:'',sc:10};
            if(kind==='beetle')return {k:'beetle',x:x,y:-30,w:40,h:34,hp:3+(S.wave>6?1:0),mx:3+(S.wave>6?1:0),vy:34+S.wave*2,ph:rnd()*6,amp:16,x0:x,fire:2.4+rnd()*2.5,name:BUG_NAMES[(rnd()*BUG_NAMES.length)|0],sc:25};
            return {k:'loop',x:x,y:-24,w:30,h:30,hp:2,mx:2,vy:52+S.wave*3,ph:rnd()*6,amp:54,x0:x,fire:2.8+rnd()*3,name:'',sc:20};
          }});
        })(i);
      }
      hud();
    }
    function shoot(){
      var y=S.py-18,d=S.gun;
      if(d===1)S.bul.push({x:S.px,y:y,vx:0,vy:-560});
      else if(d===2){S.bul.push({x:S.px-8,y:y,vx:0,vy:-560});S.bul.push({x:S.px+8,y:y,vx:0,vy:-560})}
      else{S.bul.push({x:S.px,y:y,vx:0,vy:-580});S.bul.push({x:S.px-11,y:y+4,vx:-70,vy:-540});S.bul.push({x:S.px+11,y:y+4,vx:70,vy:-540})}
    }
    function burst(x,y,col,n){for(var i=0;i<n;i++){var a=rnd()*6.283,sp=40+rnd()*150;S.pt.push({x:x,y:y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,l:.45+rnd()*.35,m:.8,c:col})}}
    function hurt(){
      if(S.inv>0||S.over)return;
      if(S.shield){S.shield=false;S.inv=1;burst(S.px,S.py,'#7CE0FF',16);return}
      S.lives--;S.inv=1.6;S.shake=.35;S.flash=.35;S.gun=Math.max(1,S.gun-1);S.combo=0;buzz(45);burst(S.px,S.py,'#FFB060',22);hud();
      if(S.lives<=0){S.over=true;burst(S.px,S.py,'#FF6050',40);gmLater(finish,900)}
    }
    function kill(e){
      var m=Math.min(4,1+Math.floor(S.combo/4));S.combo++;S.comboT=1.4;
      S.score+=e.sc*m;S.kills++;burst(e.x,e.y,e.k==='gnat'?'#FF7468':e.k==='beetle'?'#8CE05A':e.k==='loop'?'#C79CFF':'#FFD84A',e.k==='boss'?60:14);
      if(e.k==='boss'){S.shake=.6;S.flash=.5;S.score+=200;var i;for(i=0;i<3;i++)S.pk.push({x:e.x+(i-1)*34,y:e.y,k:['gun','shield','life'][i],vy:50})}
      else if(rnd()<.11)S.pk.push({x:e.x,y:e.y,k:['gun','shield','life'][(rnd()*3)|0],vy:70});
      hud();
    }
    function enemyFire(e){
      var dx=S.px-e.x,dy=S.py-e.y,l=Math.hypot(dx,dy)||1,sp=130+S.wave*5;
      if(e.k==='boss'){for(var a=-2;a<=2;a++){var an=Math.atan2(dy,dx)+a*.28;S.ebl.push({x:e.x,y:e.y+24,vx:Math.cos(an)*sp,vy:Math.sin(an)*sp})}}
      else S.ebl.push({x:e.x,y:e.y+10,vx:dx/l*sp,vy:Math.max(60,dy/l*sp)});
    }
    function update(dt){
      S.t+=dt;
      /* корабль */
      S.px+=(S.tx-S.px)*Math.min(1,dt*14);S.px=Math.max(18,Math.min(LW-18,S.px));
      if(S.inv>0)S.inv-=dt;if(S.shake>0)S.shake-=dt;if(S.flash>0)S.flash-=dt;if(S.banner>0)S.banner-=dt;
      if(S.comboT>0){S.comboT-=dt;if(S.comboT<=0)S.combo=0}
      S.fireT-=dt;if(S.fireT<=0&&!S.over){S.fireT=.2;shoot()}
      /* волны */
      for(var q=S.queue.length-1;q>=0;q--)if(S.queue[q].at<=S.t){S.en.push(S.queue[q].mk());S.queue.splice(q,1)}
      if(!S.over&&!S.queue.length&&!S.en.length){S.waveDone+=dt;if(S.waveDone>1.1){S.waveDone=0;spawnWave()}}
      /* пули игрока */
      var i,j;
      for(i=S.bul.length-1;i>=0;i--){var b=S.bul[i];b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.y<-20||b.x<-20||b.x>LW+20)S.bul.splice(i,1)}
      /* враги */
      for(i=S.en.length-1;i>=0;i--){
        var e=S.en[i];e.ph+=dt;
        if(e.k==='gnat'){e.y+=e.vy*dt;e.x=e.x0+Math.sin(e.ph*2.2)*e.amp}
        else if(e.k==='beetle'){e.y+=e.vy*dt;e.x=e.x0+Math.sin(e.ph*1.3)*e.amp}
        else if(e.k==='loop'){e.y+=e.vy*dt;e.x=e.x0+Math.sin(e.ph*2.6)*e.amp;e.y+=Math.cos(e.ph*2.6)*18*dt}
        else{ /* босс: выезжает и ходит из стороны в сторону */
          if(e.y<70)e.y+=e.vy*dt;e.x+=e.vx*dt;if(e.x<70||e.x>LW-70)e.vx=-e.vx;
        }
        e.fire-=dt;
        if(e.fire<=0&&e.y>10&&e.y<LH-160&&(S.wave>=2||e.k==='boss')){enemyFire(e);e.fire=e.k==='boss'?1.25:(2.4+rnd()*3)/(1+S.wave*.04)}
        else if(e.fire<=0)e.fire=2;
        /* попадания пуль */
        for(j=S.bul.length-1;j>=0;j--){
          var bb=S.bul[j];
          if(Math.abs(bb.x-e.x)<e.w/2+3&&Math.abs(bb.y-e.y)<e.h/2+6){S.bul.splice(j,1);e.hp--;e.hit=.08;burst(bb.x,bb.y,'#FFE9A0',2);if(e.hp<=0){kill(e);S.en.splice(i,1);break}}
        }
        if(S.en[i]!==e)continue;
        if(e.hit>0)e.hit-=dt;
        if(Math.abs(e.x-S.px)<e.w/2+9&&Math.abs(e.y-S.py)<e.h/2+10){if(e.k!=='boss'){e.hp=0;kill(e);S.en.splice(i,1)}hurt();continue}
        if(e.y>LH+40){S.en.splice(i,1);S.combo=0}
      }
      /* пули врагов */
      for(i=S.ebl.length-1;i>=0;i--){
        var p=S.ebl[i];p.x+=p.vx*dt;p.y+=p.vy*dt;
        if(p.y>LH+20||p.y<-20||p.x<-20||p.x>LW+20){S.ebl.splice(i,1);continue}
        if(Math.abs(p.x-S.px)<9&&Math.abs(p.y-S.py)<11){S.ebl.splice(i,1);hurt()}
      }
      /* бонусы */
      for(i=S.pk.length-1;i>=0;i--){
        var k=S.pk[i];k.y+=k.vy*dt;
        if(Math.abs(k.x-S.px)<24&&Math.abs(k.y-S.py)<26){
          if(k.k==='gun'){S.gun=Math.min(3,S.gun+1);S.score+=30}
          else if(k.k==='shield'){S.shield=true;S.score+=30}
          else{if(S.lives<5)S.lives++;S.score+=50;hud()}
          burst(k.x,k.y,'#9CF0B4',10);S.pk.splice(i,1);continue;
        }
        if(k.y>LH+20)S.pk.splice(i,1);
      }
      for(i=S.pt.length-1;i>=0;i--){var q2=S.pt[i];q2.x+=q2.vx*dt;q2.y+=q2.vy*dt;q2.l-=dt;if(q2.l<=0)S.pt.splice(i,1)}
      for(i=0;i<stars.length;i++){var s=stars[i];s.y+=s.z*(40+S.wave*2)*dt;if(s.y>LH){s.y=-4;s.x=rnd()*LW}}
      hud();
    }
    function bugShape(e){
      var x=e.x,y=e.y,t=S.t,f=e.hit>0;
      cx.save();cx.translate(x,y);
      if(e.k==='gnat'){
        var w=Math.sin(t*28+e.ph)*5;
        cx.fillStyle=f?'#fff':'#FF6E5E';cx.beginPath();cx.ellipse(0,0,8,10,0,0,7);cx.fill();
        cx.fillStyle='rgba(255,200,190,.7)';cx.beginPath();cx.ellipse(-11,-2,9,4+w*.2,-.5,0,7);cx.ellipse(11,-2,9,4+w*.2,.5,0,7);cx.fill();
        cx.fillStyle='#fff';cx.fillRect(-4,-4,3,3);cx.fillRect(1,-4,3,3);
      }else if(e.k==='beetle'){
        cx.strokeStyle='#4A7A2A';cx.lineWidth=2;
        for(var l=-1;l<=1;l++){var sw=Math.sin(t*10+l)*3;cx.beginPath();cx.moveTo(-14,l*8);cx.lineTo(-22,l*8+sw);cx.moveTo(14,l*8);cx.lineTo(22,l*8-sw);cx.stroke()}
        var gr=cx.createLinearGradient(0,-16,0,16);gr.addColorStop(0,f?'#fff':'#B6F26A');gr.addColorStop(1,f?'#eee':'#4C9A1E');
        cx.fillStyle=gr;cx.beginPath();cx.ellipse(0,0,15,17,0,0,7);cx.fill();
        cx.strokeStyle='rgba(0,0,0,.35)';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(0,-15);cx.lineTo(0,15);cx.stroke();
        cx.fillStyle='#10131C';cx.fillRect(-7,-12,5,4);cx.fillRect(2,-12,5,4);
        /* полоска здоровья */
        cx.fillStyle='rgba(0,0,0,.5)';cx.fillRect(-14,21,28,4);cx.fillStyle='#FFD84A';cx.fillRect(-14,21,28*e.hp/e.mx,4);
        if(e.name){cx.fillStyle='rgba(255,255,255,.75)';cx.font='600 9px '+FM;cx.textAlign='center';cx.fillText(e.name,0,-23)}
      }else if(e.k==='loop'){
        cx.rotate(t*3+e.ph);cx.strokeStyle=f?'#fff':'#C79CFF';cx.lineWidth=4;cx.beginPath();cx.arc(0,0,11,.4,5.9);cx.stroke();
        cx.fillStyle=f?'#fff':'#C79CFF';cx.beginPath();cx.moveTo(11,-6);cx.lineTo(17,2);cx.lineTo(5,2);cx.closePath();cx.fill();
      }else{
        var gb=cx.createLinearGradient(0,-28,0,28);gb.addColorStop(0,f?'#fff':'#FFE06A');gb.addColorStop(1,f?'#eee':'#D2501E');
        cx.fillStyle=gb;cx.beginPath();cx.ellipse(0,0,52,26,0,0,7);cx.fill();
        cx.fillStyle='#10131C';cx.fillRect(-30,-9,18,12);cx.fillRect(12,-9,18,12);
        cx.fillStyle='#FF3B30';cx.fillRect(-26,-6,10,6);cx.fillRect(16,-6,10,6);
        cx.fillStyle='rgba(0,0,0,.5)';cx.fillRect(-52,34,104,6);cx.fillStyle='#FF6050';cx.fillRect(-52,34,104*e.hp/e.mx,6);
        cx.fillStyle='rgba(255,255,255,.85)';cx.font='700 11px '+FM;cx.textAlign='center';cx.fillText(e.name,0,-34);
      }
      cx.restore();
    }
    function draw(){
      cx.setTransform(DPR*K0,0,0,DPR*K0,0,0);
      var sx=S.shake>0&&!calm()?(rnd()-.5)*8*S.shake*2:0,sy=S.shake>0&&!calm()?(rnd()-.5)*8*S.shake*2:0;
      cx.translate(sx,sy);
      var bgr=cx.createLinearGradient(0,0,0,LH);bgr.addColorStop(0,'#0B1030');bgr.addColorStop(1,'#1B1040');
      cx.fillStyle=bgr;cx.fillRect(-10,-10,LW+20,LH+20);
      /* звёзды */
      for(var i=0;i<stars.length;i++){var s=stars[i];cx.globalAlpha=.25+.6*s.z*(.6+.4*Math.sin(S.t*2+s.s));cx.fillStyle='#CFE0FF';cx.fillRect(s.x,s.y,s.z*2.2,s.z*2.2)}
      cx.globalAlpha=1;
      /* бонусы */
      S.pk.forEach(function(k){
        var col=k.k==='gun'?'#FFD84A':k.k==='shield'?'#7CE0FF':'#7CE0A5';
        cx.save();cx.translate(k.x,k.y);cx.fillStyle=col;cx.globalAlpha=.25;cx.beginPath();cx.arc(0,0,17+Math.sin(S.t*6)*2,0,7);cx.fill();cx.globalAlpha=1;
        cx.fillStyle='#10131C';cx.beginPath();cx.arc(0,0,12,0,7);cx.fill();cx.strokeStyle=col;cx.lineWidth=2;cx.stroke();
        cx.fillStyle=col;cx.font='700 13px '+FM;cx.textAlign='center';cx.textBaseline='middle';cx.fillText(k.k==='gun'?'⚡':k.k==='shield'?'🛡':'✚',0,1);cx.restore();
      });
      S.en.forEach(bugShape);
      /* пули */
      cx.globalCompositeOperation='lighter';
      cx.fillStyle='#FFE08A';S.bul.forEach(function(b){cx.fillRect(b.x-1.6,b.y-9,3.2,16)});
      cx.fillStyle='#FF5A4A';S.ebl.forEach(function(b){cx.beginPath();cx.arc(b.x,b.y,4.2,0,7);cx.fill()});
      cx.globalCompositeOperation='source-over';
      /* корабль */
      if(!S.over&&(S.inv<=0||Math.floor(S.t*14)%2)){
        cx.save();cx.translate(S.px,S.py);
        var fl=8+Math.sin(S.t*40)*3;cx.fillStyle='rgba(255,170,60,.9)';cx.beginPath();cx.moveTo(-5,12);cx.lineTo(0,12+fl);cx.lineTo(5,12);cx.closePath();cx.fill();
        var sg=cx.createLinearGradient(0,-20,0,16);sg.addColorStop(0,'#FFF3A0');sg.addColorStop(1,'#FFB000');
        cx.fillStyle=sg;cx.beginPath();cx.moveTo(0,-20);cx.lineTo(15,14);cx.lineTo(0,8);cx.lineTo(-15,14);cx.closePath();cx.fill();
        cx.strokeStyle='#10131C';cx.lineWidth=1.5;cx.stroke();
        cx.fillStyle='#10131C';cx.font='800 8px '+FM;cx.textAlign='center';cx.fillText('1С',0,6);
        if(S.shield){cx.strokeStyle='rgba(124,224,255,.9)';cx.lineWidth=2.5;cx.beginPath();cx.arc(0,-1,24+Math.sin(S.t*8),0,7);cx.stroke()}
        cx.restore();
      }
      /* частицы */
      cx.globalCompositeOperation='lighter';
      S.pt.forEach(function(p){cx.globalAlpha=Math.max(0,p.l/p.m);cx.fillStyle=p.c;cx.fillRect(p.x-2,p.y-2,4,4)});
      cx.globalAlpha=1;cx.globalCompositeOperation='source-over';
      /* комбо и баннер */
      if(S.combo>=4){cx.fillStyle='rgba(255,255,255,.85)';cx.font='800 13px '+FM;cx.textAlign='left';cx.fillText('Серия ×'+Math.min(4,1+Math.floor(S.combo/4)),10,LH-12)}
      if(S.banner>0){cx.globalAlpha=Math.min(1,S.banner*1.4);cx.fillStyle='#fff';cx.font='800 24px '+FM;cx.textAlign='center';cx.fillText(S.bannerTxt||('Волна '+S.wave),LW/2,LH*.34);cx.globalAlpha=1}
      if(S.flash>0){cx.fillStyle='rgba(255,80,60,'+Math.min(.35,S.flash)+')';cx.fillRect(-10,-10,LW+20,LH+20)}
    }
    var last=0;
    function loop(ts){
      if(!stage())return;
      if(!last)last=ts;var dt=Math.min(.05,(ts-last)/1000);last=ts;
      if(!S.pause)update(dt);
      draw();GM.raf=requestAnimationFrame(loop);
    }
    function pause(on){if(S.over)return;S.pause=on===undefined?!S.pause:on;OV.hidden=!S.pause;last=0}
    function setTx(clientX){var r=cv.getBoundingClientRect();S.tx=(clientX-r.left)/r.width*LW}
    var drag=false;
    gmOn(cv,'pointerdown',function(e){if(S.pause)pause(false);drag=true;try{cv.setPointerCapture(e.pointerId)}catch(_){}setTx(e.clientX)});
    gmOn(cv,'pointermove',function(e){if(drag||e.pointerType==='mouse')setTx(e.clientX)});
    gmOn(cv,'pointerup',function(){drag=false});gmOn(cv,'pointercancel',function(){drag=false});
    var keyL=false,keyR=false,keyT=0;
    gmKeys(function(e){
      var k=e.key;
      if(k==='ArrowLeft'||k==='a'||k==='A'||k==='ф'||k==='Ф'){e.preventDefault();S.tx=Math.max(18,S.tx-46)}
      else if(k==='ArrowRight'||k==='d'||k==='D'||k==='в'||k==='В'){e.preventDefault();S.tx=Math.min(LW-18,S.tx+46)}
      else if(k===' '||k==='Escape'||k==='p'){e.preventDefault();pause()}
    });
    $('#bgP').onclick=function(){pause()};OV.onclick=function(){pause(false)};
    gmOn(document,'visibilitychange',function(){if(document.hidden)pause(true)});
    spawnWave();banner('Волна 1');hud();
    GM.raf=requestAnimationFrame(loop);
    function finish(){
      if(!stage())return;
      var res=gameFinish('bugs',S.score,Math.min(25,Math.floor(S.score/60)));
      gmResult(g,S.score,res,gmStat(S.kills,'багов сбито')+gmStat(S.maxWave,'волна')+gmStat(S.gun,'стволов'),{emoji:S.maxWave>=5?'🏆':'🐞',title:S.maxWave>=5?'Продакшен спасён!':'Баги победили'});
    }
  }
};
});
