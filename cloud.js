(window.R1C_V=window.R1C_V||{}).cloud='1214c';
/* =====================================================
   1С Квест — аккаунты и прогресс в Google Таблице.
   Работает через тот же Apps Script, что и учёт посещений (адрес в config.js).
   • регистрация проверяет, что логин свободен (имена не проверяются);
   • вход с любого устройства: аккаунт ищется в таблице, прогресс подтягивается;
   • прогресс сохраняется сам: через пару секунд после изменения, раз в полторы минуты и при закрытии вкладки;
   • прогресс с двух устройств объединяется (опыт, уроки, рекорды — берётся большее, ничего не теряется).
   Пароль в таблицу не уходит: туда попадает только необратимый отпечаток.
   Пока адрес в config.js пустой, всё остаётся как раньше: аккаунты только в этом браузере.
   ===================================================== */
(function(){
  'use strict';
  var G=window.R1C_CFG||{};
  var ON=!!G.url&&/^https:\/\/script\.google\.com\//.test(G.url);
  var SK='r1c_cloud',ST=readState(),A=null,tmr=0,busy=false,hiddenAt=0,warned=false;

  function readState(){try{return JSON.parse(localStorage.getItem(SK)||'{}')||{}}catch(e){return{}}}
  function persist(){try{localStorage.setItem(SK,JSON.stringify(ST))}catch(e){}}
  function vid(){try{return localStorage.getItem('r1c_vid')||''}catch(e){return ''}}

  /* ---------- запрос к таблице ---------- */
  function call(a,body,opt){
    opt=opt||{};
    var ctl=window.AbortController?new AbortController():null;
    var to=setTimeout(function(){if(ctl)ctl.abort()},opt.timeout||20000);
    var txt=JSON.stringify(Object.assign({key:G.key,a:a,vid:vid()},body));
    /* text/plain — «простой» запрос: браузер не делает предварительную проверку CORS, а ответ читается */
    return fetch(G.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:txt,credentials:'omit',redirect:'follow',
      signal:ctl?ctl.signal:undefined,keepalive:!!opt.keepalive&&txt.length<60000})
      .then(function(r){return r.text()})
      .then(function(t){clearTimeout(to);try{var j=JSON.parse(t);return j&&typeof j==='object'?j:{ok:false,error:'net'}}catch(e){return {ok:false,error:'net'}}},
            function(){clearTimeout(to);return {ok:false,error:'net'}});
  }

  /* ---------- подписка: приходит с сервера вместе со входом и каждым pull ---------- */
  function setSub(x){
    if(!x||typeof x!=='object')return;
    var was=sub(),until=+x.until||0;
    ST.sub={until:until,plan:String(x.plan||''),off:(+x.now||Date.now())-Date.now()};
    ST.pay=!!x.pay;if(x.plans&&typeof x.plans==='object')ST.plans=x.plans;ST.trial=+x.trial||0;ST.trialDays=+x.trialDays||0;persist();
    var now=sub();
    if(was.active!==now.active||was.until!==now.until||was.trial!==now.trial){try{window.dispatchEvent(new CustomEvent('r1c-sub'))}catch(e){}}
  }
  /* срок считаем по часам сервера, а не телефона: сдвиг часов у человека ничего не даёт */
  function sub(){
    var s=ST.sub||{until:0,plan:'',off:0},left=s.until-(Date.now()+(s.off||0));
    var tl=ST.trial?ST.trial-(Date.now()+(s.off||0)):0;
    return {until:s.until,plan:s.plan,active:left>0,left:Math.max(0,left),pay:!!ST.pay,plans:ST.plans||null,off:s.off||0,
      trial:ST.trial||0,trialDays:ST.trialDays||0,trialLeft:Math.max(0,tl),trialActive:tl>0,known:!!ST.sub};
  }
  function order(plan){
    if(!active())return Promise.resolve({ok:false,error:'auth'});
    return call('order',{token:ST.tok,plan:plan,ret:location.origin+location.pathname}).then(function(r){if(r.error==='auth')lost();return r});
  }
  function check(o){
    if(!active())return Promise.resolve({ok:false,error:'auth'});
    return call('check',{token:ST.tok,order:o}).then(function(r){
      if(r.ok&&r.sub)setSub(r.sub);
      else if(r.error==='auth')lost();
      return r;
    });
  }

  /* ---------- объединение прогресса ---------- */
  var DATE=/^\d{4}-\d{2}-\d{2}/;
  function isObj(x){return x&&typeof x==='object'&&!Array.isArray(x)}
  function clone(x){return x===undefined?x:JSON.parse(JSON.stringify(x))}
  /* вливает y в x. Числа — большее, «да/нет» — если где-то «да», даты — более поздняя. Объекты и массивы объединяются */
  function mergeVal(x,y,key){
    if(y===undefined||y===null)return x;
    if(x===undefined||x===null)return clone(y);
    if(Array.isArray(x)&&Array.isArray(y)){
      var seen={};x.forEach(function(v){seen[JSON.stringify(v)]=1});
      y.forEach(function(v){var k=JSON.stringify(v);if(!seen[k]){seen[k]=1;x.push(clone(v))}});return x;
    }
    if(isObj(x)&&isObj(y)){
      if(key==='gx'&&x.d!==y.d){                       /* дневной счётчик: побеждает более свежий день */
        if(String(y.d||'')>String(x.d||'')){Object.keys(x).forEach(function(k){delete x[k]});Object.assign(x,clone(y))}
        return x;
      }
      Object.keys(y).forEach(function(k){x[k]=mergeVal(x[k],y[k],k)});return x;
    }
    if(typeof x==='number'&&typeof y==='number')return Math.max(x,y);
    if(typeof x==='boolean'&&typeof y==='boolean')return x||y;
    if(typeof x==='string'&&typeof y==='string'){
      if(DATE.test(x)&&DATE.test(y))return x>y?x:y;
      return x===''?y:x;
    }
    return x;
  }
  function eq(a,b){return JSON.stringify(sortKeys(a))===JSON.stringify(sortKeys(b))}
  function sortKeys(o){
    if(Array.isArray(o))return o.map(sortKeys);
    if(isObj(o)){var r={};Object.keys(o).sort().forEach(function(k){r[k]=sortKeys(o[k])});return r}
    return o;
  }

  /* ---------- состояние ---------- */
  function active(){return ON&&A&&ST.tok&&ST.login&&A.login()===ST.login}
  function lost(){
    ST.tok='';persist();
    if(!warned&&A){warned=true;A.note('Сессия в таблице истекла. Выйди и войди снова, чтобы прогресс снова сохранялся.')}
  }
  /* принять данные сервера: «replace» — после сброса на другом устройстве, «merge» — обычный случай */
  function ingest(str,meta,localDirty){
    var rem=null;try{rem=str?JSON.parse(str):null}catch(e){}
    if(!rem||typeof rem!=='object')return {remote:null};
    var re=rem.e|0,le=ST.epoch|0;
    if(re>le){A.ingest(rem,meta,'replace',false);ST.epoch=re}
    else if(re<le){return {remote:rem,force:true}}
    else A.ingest(rem,meta,'merge',localDirty);
    return {remote:rem};
  }
  function differs(rem){
    if(!rem)return true;
    var cur=A.collect().obj;
    return !(eq(cur.p,rem.p||{})&&eq(cur.s,rem.s||{}));
  }

  /* ---------- сохранение ---------- */
  function dirty(){
    if(!ON||!A)return;
    var l=A.login();if(!l||ST.login!==l||!ST.tok)return;
    ST.dirty=1;ST.seq=(ST.seq|0)+1;persist();
    if(!tmr)tmr=setTimeout(function(){tmr=0;pushLoop()},5000);
  }
  function snapshot(){var c=A.collect();c.obj.e=ST.epoch|0;return c}
  function pushLoop(){
    if(busy||!active())return Promise.resolve(false);
    busy=true;
    return (function step(i){
      var seq=ST.seq|0,c=snapshot();
      return call('push',{token:ST.tok,rev:ST.rev|0,data:JSON.stringify(c.obj),meta:c.meta,force:!!ST.force}).then(function(r){
        if(r.ok){ST.rev=r.rev;ST.force=0;if((ST.seq|0)===seq)ST.dirty=0;persist();return true}
        if(r.error==='conflict'&&i<3){            /* пока мы сохраняли, другое устройство тоже записало — объединяем и повторяем */
          ST.rev=r.rev;ingest(r.data,null,true);persist();return step(i+1);
        }
        if(r.error==='auth')lost();
        return false;                              /* нет сети и т. п.: флаг «есть несохранённое» остаётся, попробуем позже */
      });
    })(0).then(function(ok){busy=false;if(ok)A.refresh();return ok},function(){busy=false;return false});
  }
  function pull(){
    if(busy||!active())return Promise.resolve(false);
    busy=true;
    return call('pull',{token:ST.tok}).then(function(r){
      var need=false;
      if(!r.ok){if(r.error==='auth')lost();return false}
      ST.tok=r.token||ST.tok;
      if(r.sub)setSub(r.sub);
      var wasDirty=!!ST.dirty;
      if((r.rev|0)!==(ST.rev|0)||wasDirty){
        var g=ingest(r.data,{name:r.name,bio:r.bio},wasDirty);
        if(g.force)ST.force=1;
        need=!!g.force||wasDirty||differs(g.remote);
        ST.rev=r.rev;if(need)ST.dirty=1;
        A.refresh();
      }
      persist();return need;
    }).then(function(need){busy=false;return need?pushLoop():false},function(){busy=false;return false});
  }

  /* ---------- вход / выход ---------- */
  function afterAuth(res,login,isNew){
    ST={login:login,tok:res.token,rev:res.rev|0,epoch:0,dirty:0,seq:0,force:0};
    if(!isNew){
      var g=ingest(res.data,{name:res.name,bio:res.bio},false);
      if(!g.remote||g.force||differs(g.remote))ST.dirty=1;
      if(g.force)ST.force=1;
    }else ST.dirty=1;
    persist();warned=false;
    if(res.sub)setSub(res.sub);
    A.refresh();
    return pushLoop();
  }
  function logout(){
    try{
      if(active()&&ST.dirty){
        var c=snapshot();
        call('push',{token:ST.tok,rev:ST.rev|0,data:JSON.stringify(c.obj),meta:c.meta},{keepalive:true});
      }
    }catch(e){}
    ST={};persist();
  }
  /* «Сбросить прогресс»: пишем пустое состояние и новую эпоху, чтобы другие устройства не вернули старое */
  function reset(){
    if(!active())return Promise.resolve(false);
    ST.epoch=(ST.epoch|0)+1;ST.force=1;ST.dirty=1;ST.seq=(ST.seq|0)+1;persist();
    return pushLoop();
  }

  /* ---------- по расписанию ---------- */
  function final(){
    if(!active()||!ST.dirty)return;
    var c=snapshot();
    call('push',{token:ST.tok,rev:ST.rev|0,data:JSON.stringify(c.obj),meta:c.meta,force:!!ST.force},{keepalive:true});
  }
  function tick(){
    if(document.hidden||!active())return;
    if(ST.dirty)pushLoop();else pull();
  }
  setInterval(tick,90000);
  document.addEventListener('visibilitychange',function(){
    if(document.hidden){hiddenAt=Date.now();final()}
    else if(hiddenAt&&Date.now()-hiddenAt>20000){hiddenAt=0;tick()}
  });
  window.addEventListener('pagehide',final);
  window.addEventListener('online',function(){setTimeout(tick,500)});

  window.R1CCloud={
    on:ON,
    bind:function(adapter){A=adapter;if(active())setTimeout(tick,900)},
    salt:function(login){return call('salt',{login:login})},
    register:function(o){return call('register',o)},
    login:function(o){return call('login',o)},
    afterAuth:afterAuth,logout:logout,reset:reset,dirty:dirty,sub:sub,order:order,check:check,
    sync:function(){return ST.dirty?pushLoop():pull()},
    merge:mergeVal,eq:eq,
    status:function(){return {on:ON,login:ST.login||'',token:!!ST.tok,rev:ST.rev|0,dirty:!!ST.dirty,epoch:ST.epoch|0}}
  };
})();
