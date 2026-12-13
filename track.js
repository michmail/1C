/* =====================================================
   1С Квест — учёт посещений в Google Таблице.
   Сайт собирает короткие события (зашёл, вошёл, открыл страницу, сдал тест, сыграл) и пачками
   отправляет их в Google Apps Script, который дописывает строки в твою таблицу.
   Пароль и содержимое профиля не отправляются: только логин, имя, XP и название страницы.

   Чтобы включить: вставь адрес веб-приложения (заканчивается на /exec) в URL ниже.
   Пока адрес пустой, ничего никуда не отправляется.
   ===================================================== */
(function(){
  'use strict';
  var CFG={
    url:'',                       /* ← сюда адрес веб-приложения Google Apps Script */
    key:'r1c-d6fe0f4a8086aa91',             /* метка-ключ; должна совпадать с SECRET в скрипте таблицы */
    pingSec:120,                  /* как часто отмечать «я ещё на сайте» (только пока вкладка открыта) */
    flushMs:4000                  /* события копятся и уходят пачкой */
  };
  var ON=!!CFG.url&&/^https:\/\/script\.google\.com\//.test(CFG.url);
  var QK='r1c_tq',VK='r1c_vid',lastPage='',lastPageT=0,timer=0,busy=false;

  function rnd(n){
    try{var a=new Uint8Array(n);crypto.getRandomValues(a);return Array.prototype.map.call(a,function(x){return (x%36).toString(36)}).join('')}
    catch(e){return Math.random().toString(36).slice(2,2+n)}
  }
  function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null}
  function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v)}catch(e){}return null}
  var vid=ls(VK)||('v'+rnd(14));ls(VK,vid);
  var sid=ss('r1c_sid')||('s'+rnd(10));ss('r1c_sid',sid);

  function device(){
    var ua=navigator.userAgent||'',os='?',br='?';
    if(/iPhone|iPad|iPod/.test(ua))os='iOS';else if(/Android/.test(ua))os='Android';else if(/Windows/.test(ua))os='Windows';else if(/Mac OS X/.test(ua))os='macOS';else if(/Linux/.test(ua))os='Linux';
    if(/YaBrowser/.test(ua))br='Яндекс';else if(/Edg\//.test(ua))br='Edge';else if(/OPR\/|Opera/.test(ua))br='Opera';else if(/Firefox|FxiOS/.test(ua))br='Firefox';else if(/Chrome|CriOS/.test(ua))br='Chrome';else if(/Safari/.test(ua))br='Safari';
    var mobile=/Mobi|Android|iPhone|iPad/.test(ua);
    var standalone=false;try{standalone=!!(navigator.standalone||matchMedia('(display-mode: standalone)').matches)}catch(e){}
    return {ua:os+' · '+br+(mobile?' · моб.':' · ПК')+(standalone?' · приложение':''),
      scr:innerWidth+'×'+innerHeight,lang:navigator.language||'',
      tz:(function(){try{return Intl.DateTimeFormat().resolvedOptions().timeZone||''}catch(e){return ''}})(),
      skin:(document.documentElement.dataset.skin||'note')+'/'+(document.documentElement.dataset.mode||'')};
  }
  function who(){try{return window.R1C_WHO?window.R1C_WHO():null}catch(e){return null}}
  function route(){return (location.hash||'#/').replace(/^#\/?/,'').split('?')[0]||'home'}

  function load(){try{return JSON.parse(ls(QK)||'[]')}catch(e){return[]}}
  function store(q){ls(QK,JSON.stringify(q.slice(-80)))}

  function ev(name,data,page){
    if(!ON)return;
    var u=who(),q=load();
    q.push({e:name,t:Date.now(),p:page||route(),d:data||null,
      u:u?{l:u.login,n:u.name,x:u.xp,k:u.done}:null});
    store(q);
    if(name==='login'||name==='register'||name==='logout')flush();   /* важное — без задержки */
    else if(!timer)timer=setTimeout(flush,CFG.flushMs);
  }

  function send(body,final){
    var txt=JSON.stringify(body);
    if(final&&navigator.sendBeacon){
      try{if(navigator.sendBeacon(CFG.url,new Blob([txt],{type:'text/plain;charset=UTF-8'})))return Promise.resolve(true)}catch(e){}
    }
    /* text/plain + no-cors — «простой» запрос, браузер не делает предварительную проверку CORS */
    return fetch(CFG.url,{method:'POST',mode:'no-cors',keepalive:txt.length<60000,headers:{'Content-Type':'text/plain;charset=UTF-8'},body:txt,credentials:'omit'})
      .then(function(){return true},function(){return false});
  }
  function flush(final){
    clearTimeout(timer);timer=0;
    if(!ON||busy)return;
    var q=load();if(!q.length)return;
    store([]);busy=true;
    var body={key:CFG.key,vid:vid,sid:sid,sent:Date.now(),dev:device(),events:q.slice(0,40)};
    var rest=q.slice(40);
    send(body,final).then(function(ok){
      busy=false;
      if(!ok){store(q.concat(load()))}                   /* нет сети — отправим позже */
      else if(rest.length){store(rest.concat(load()));timer=setTimeout(flush,600)}
    });
  }

  /* имена событий из журнала сайта (log() в app.js) */
  var LOGMAP=[['Регистрация','register'],['Вход','login'],['Тест сдан','test'],['Практика выполнена','practice']];
  function fromLog(m){
    for(var i=0;i<LOGMAP.length;i++){
      if(m.indexOf(LOGMAP[i][0]+':')===0){
        var arg=m.slice(LOGMAP[i][0].length+1).trim();
        ev(LOGMAP[i][1],LOGMAP[i][1]==='test'||LOGMAP[i][1]==='practice'?{lesson:arg}:null);return;
      }
    }
  }

  window.R1CTrack={on:ON,ev:ev,log:fromLog,flush:flush,vid:vid,
    status:function(){return {on:ON,queued:load().length,vid:vid,sid:sid}}};
  if(!ON)return;

  /* первый заход вкладки */
  if(!ss('r1c_visit')){ss('r1c_visit','1');
    var ref='';try{ref=document.referrer?new URL(document.referrer).host:''}catch(e){}
    setTimeout(function(){ev('visit',ref?{ref:ref}:null)},900);   /* чуть позже, чтобы сайт успел прочитать сессию */
  }
  /* просмотр страниц */
  function page(){
    var r=route(),n=Date.now();
    if(r===lastPage&&n-lastPageT<3000)return;
    lastPage=r;lastPageT=n;ev('page',null,r);
  }
  window.addEventListener('hashchange',page);
  setTimeout(page,1200);
  /* «ещё на сайте» */
  setInterval(function(){if(!document.hidden&&who())ev('ping')},CFG.pingSec*1000);
  /* вкладку закрыли или свернули — отправляем всё, что накопилось */
  document.addEventListener('visibilitychange',function(){if(document.hidden)flush(true)});
  window.addEventListener('pagehide',function(){flush(true)});
  /* то, что не успело уйти в прошлый раз */
  setTimeout(flush,2500);
})();
