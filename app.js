/* =====================================================
   app.js — движок сайта «1С Квест».
   Маршруты, уроки, жизни, тесты, практика в эмуляторе, профиль, вход, админка.
   Содержимое уроков лежит в course.js. Эмулятор (trainer.html / trainer.js) не затрагивается.

   Важно: вход и админка работают только в браузере (localStorage). Это учебная защита,
   настоящая появится вместе с сервером.
   ===================================================== */
(()=>{'use strict';

/* ---------- мелочи ---------- */
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const LS={
  get(k,d){try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}},
  del(k){try{localStorage.removeItem(k)}catch(e){}}
};
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.random()*a.length|0];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const plural=(n,a,b,c)=>{n=Math.abs(n)%100;const m=n%10;return n>10&&n<20?c:m>1&&m<5?b:m===1?a:c};
const dayKey=t=>{const d=new Date(t);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const today=()=>dayKey(Date.now());

/* ---------- иконки ---------- */
const IC={
  route:'<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5"/>',
  monitor:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  book:'<path d="M12 6c-2-1.5-5-2-8-2v14c3 0 6 .5 8 2 2-1.5 5-2 8-2V4c-3 0-6 .5-8 2z"/><path d="M12 6v14"/>',
  user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/>',
  shield:'<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/>',
  flame:'<path d="M12 3c1 4 5 5.5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.2 1 2 2 2 0-3-.5-5 1-8z"/>',
  bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  x:'<path d="M6 6l12 12M18 6 6 18"/>',
  left:'<path d="M15 5l-7 7 7 7"/>',
  right:'<path d="M9 5l7 7-7 7"/>',
  check:'<path d="M5 12.5l4.5 4.5L19 7"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  play:'<path d="M7 4v16l13-8z"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4-4"/>',
  bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z"/>',
  max:'<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  min:'<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>',
  trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  test:'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>',
  code:'<path d="M5 7l5 5-5 5M12 18h7"/>',
  logout:'<path d="M9 4H5v16h4M16 8l4 4-4 4M20 12H9"/>',
  login:'<path d="M15 4h4v16h-4M8 8l-4 4 4 4M4 12h11"/>',
  star:'<path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  dot:'<circle cx="12" cy="12" r="3.5"/>',
  down:'<path d="M12 4v12M6 11l6 6 6-6M5 21h14"/>',
  up:'<path d="M12 20V8M6 13l6-6 6 6M5 3h14"/>'
};
const ic=(n,cls='')=>`<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]||''}</svg>`;
const heartSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>';

/* ---------- настройки оформления ---------- */
const PREF=Object.assign({mode:'system',acc:'yellow',paper:'grid',motion:'on',emo:'🦉',avc:'#FFD800'},LS.get('r1c_prefs',{}));
const savePref=()=>LS.set('r1c_prefs',PREF);
const calm=()=>PREF.motion==='off'||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
function applyPref(){
  const h=document.documentElement;
  const dark=PREF.mode==='dark'||(PREF.mode==='system'&&matchMedia('(prefers-color-scheme:dark)').matches);
  h.dataset.mode=dark?'dark':'light'; h.dataset.acc=PREF.acc; h.dataset.paper=PREF.paper;
  if(PREF.motion==='off')h.dataset.motion='off'; else delete h.dataset.motion;
  const m=$('meta[name=theme-color]'); if(m)m.content=dark?'#0E1017':'#F5F5EF';
}
try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{if(PREF.mode==='system')applyPref()})}catch(e){}

/* ---------- база в браузере ---------- */
let DB=null;
const blankDB=()=>({v:2,users:[],session:null,logs:[],progress:{},stats:{},subs:[],checks:[],adminOpenAll:false,config:{}});
const save=()=>LS.set('r1c_db',DB);
function log(m){DB.logs.unshift({t:Date.now(),msg:m});if(DB.logs.length>300)DB.logs.length=300;save()}
const user=()=>DB.users.find(u=>u.id===DB.session)||null;
const isAdmin=()=>{const u=user();return !!u&&u.role==='admin'};
const uid=()=>DB.session||'guest';

/* пароли: PBKDF2 (если браузер умеет), иначе запасной простой хеш */
const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
function c53(str,seed=0){
  let h1=0xdeadbeef^seed,h2=0x41c6ce57^seed;
  for(let i=0,ch;i<str.length;i++){ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);
  h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (4294967296*(2097151&h2)+(h1>>>0)).toString(16);
}
const canPb=()=>!!(window.crypto&&crypto.subtle);
async function hashPw(pw,salt,alg){
  if(alg==='pbkdf2'&&canPb()){
    const k=await crypto.subtle.importKey('raw',enc.encode(pw),'PBKDF2',false,['deriveBits']);
    const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:120000},k,256);
    return hex(bits);
  }
  return c53(salt+'|'+pw)+c53(pw+'|'+salt,7);
}
async function mkCred(pw){
  const salt=Math.random().toString(36).slice(2)+Date.now().toString(36);
  const alg=canPb()?'pbkdf2':'c53';
  return {salt,alg,hash:await hashPw(pw,salt,alg)};
}

async function initDB(){
  let d=LS.get('r1c_db',null);
  if(!d||!Array.isArray(d.users))d=blankDB();
  d.progress=d.progress||{};d.stats=d.stats||{};d.logs=d.logs||[];d.subs=d.subs||[];d.checks=d.checks||[];
  DB=d;
  /* старый прогресс: «тест пройден» считался по 4–5 верным ответам */
  for(const k in d.progress)for(const l in d.progress[k]){
    const p=d.progress[k][l];
    if(p.pass===undefined&&p.test&&(p.score||0)>=4){p.pass=true;p.best=100}
  }
  /* админ по умолчанию и перевод старых паролей из открытого вида в хеш */
  if(!d.users.some(u=>u.login==='admin'))d.users.push({id:'admin',name:'Администратор',login:'admin',pass:'admin1c',role:'admin',created:Date.now()});
  for(const u of d.users){
    if(typeof u.pass==='string'&&!u.hash){Object.assign(u,await mkCred(u.pass));delete u.pass}
  }
  if(!d.users.some(u=>u.id===d.session))d.session=null;
  save();
}

/* ---------- прогресс, опыт, серия ---------- */
const PRG=()=>DB.progress[uid()]||(DB.progress[uid()]={});
const getP=id=>(DB.progress[uid()]||{})[id]||{};
function setP(id,patch){const m=PRG();m[id]=Object.assign(m[id]||{},patch);save()}
const passed=id=>!!getP(id).pass;
const STAT=()=>DB.stats[uid()]||(DB.stats[uid()]={xp:0,streak:0,last:'',days:{}});
const addXP=n=>{STAT().xp+=n;save()};
function step(n=1){
  const s=STAT(),t=today();
  if(s.last!==t){s.streak=s.last===dayKey(Date.now()-864e5)?s.streak+1:1;s.last=t}
  s.days[t]=(s.days[t]||0)+n;
  const keys=Object.keys(s.days).sort();while(keys.length>45)delete s.days[keys.shift()];
  save();
}
const stepsToday=()=>(STAT().days||{})[today()]||0;
function streakNow(){const s=STAT();return (s.last===today()||s.last===dayKey(Date.now()-864e5))?s.streak:0}
const RANKS=[[0,'Стажёр'],[80,'Практикант'],[200,'Помощник программиста'],[400,'Программист'],[700,'Старший программист'],[1100,'Архитектор']];
function rankOf(xp){
  let i=0;RANKS.forEach((r,k)=>{if(xp>=r[0])i=k});
  const nx=RANKS[i+1];
  return {name:RANKS[i][1],i,next:nx?nx[0]:null,nextName:nx?nx[1]:'',from:RANKS[i][0],pct:nx?Math.round((xp-RANKS[i][0])/(nx[0]-RANKS[i][0])*100):100};
}
function mergeGuest(toId){
  const g=DB.progress.guest;
  if(g){
    const t=DB.progress[toId]||(DB.progress[toId]={});
    for(const l in g){
      const a=t[l]||(t[l]={}),b=g[l];
      ['theory','pass','task','test'].forEach(f=>{if(b[f])a[f]=true});
      a.best=Math.max(a.best||0,b.best||0);a.tries=(a.tries||0)+(b.tries||0);
    }
    delete DB.progress.guest;
  }
  const gs=DB.stats.guest;
  if(gs){
    const s=DB.stats[toId]||(DB.stats[toId]={xp:0,streak:0,last:'',days:{}});
    s.xp+=gs.xp||0;
    for(const d in gs.days||{})s.days[d]=(s.days[d]||0)+gs.days[d];
    if((gs.last||'')>(s.last||'')){s.last=gs.last;s.streak=Math.max(s.streak,gs.streak||0)}
    delete DB.stats.guest;
  }
}

/* ---------- устройство курса ---------- */
const LESSONS=COURSE.flatMap((u,ui)=>u.lessons.map(l=>({l,u,ui})));
const byId=id=>LESSONS.find(x=>x.l.id===id);
const numOf=id=>LESSONS.findIndex(x=>x.l.id===id)+1;
const trackLessons=t=>LESSONS.filter(x=>x.u.track===t);
const trackDef=t=>TRACKS.find(x=>x.id===t);
const bypass=()=>isAdmin()||!!DB.adminOpenAll;
function trackOpen(t){const tr=trackDef(t);return bypass()||!tr.after||passed(tr.after)}
function unlocked(id){
  if(bypass())return true;
  const x=byId(id);if(!x)return false;
  if(!trackOpen(x.u.track))return false;
  if(x.l.req&&!x.l.req.every(passed))return false;
  const tl=trackLessons(x.u.track),k=tl.findIndex(y=>y.l.id===id);
  return k===0||passed(tl[k-1].l.id);
}
function lockReason(id){
  const x=byId(id);if(!x)return '';
  const tr=trackDef(x.u.track);
  if(tr.after&&!passed(tr.after))return 'Откроется после урока «'+byId(tr.after).l.title+'»';
  const need=(x.l.req||[]).find(r=>!passed(r));
  if(need)return 'Сначала пройди урок «'+byId(need).l.title+'»';
  const tl=trackLessons(x.u.track),k=tl.findIndex(y=>y.l.id===id);
  return k>0?'Сначала пройди урок «'+tl[k-1].l.title+'»':'';
}
function lstate(id){
  const p=getP(id);
  if(p.pass&&p.task)return {k:'closed',label:'Закрыт',cls:'done'};
  if(p.pass)return {k:'posted',label:'Проведён',cls:'done'};
  if(p.theory||p.tries)return {k:'saved',label:'Записан',cls:'draft'};
  return {k:'new',label:'Новый',cls:''};
}
function currentLesson(){
  for(const tr of TRACKS){
    if(!trackOpen(tr.id))continue;
    const x=trackLessons(tr.id).find(y=>unlocked(y.l.id)&&!passed(y.l.id));
    if(x)return x;
  }
  return null;
}
function nextAfter(id){
  const x=byId(id),tl=trackLessons(x.u.track),k=tl.findIndex(y=>y.l.id===id);
  return tl[k+1]||null;
}
const doneCount=()=>LESSONS.filter(x=>passed(x.l.id)).length;

/* ---------- мини-разметка текста ---------- */
const KW=new Set(('процедура конецпроцедуры функция конецфункции если тогда иначеесли иначе конецесли для каждого из по цикл конеццикла пока возврат перем экспорт знач попытка исключение конецпопытки вызватьисключение новый и или не истина ложь неопределено null прервать продолжить').split(' '));
function hl(line){
  const re=/(\/\/.*$)|("(?:[^"]|"")*"?)|('[0-9]{4,14}')|(&[А-Яа-яЁёA-Za-z]+)|([А-Яа-яЁёA-Za-z_][А-Яа-яЁёA-Za-z_0-9]*)|(\d+(?:\.\d+)?)/g;
  let out='',last=0,m;
  while((m=re.exec(line))){
    out+=esc(line.slice(last,m.index));last=re.lastIndex;
    const s=esc(m[0]);
    if(m[1])out+=`<span class="c">${s}</span>`;
    else if(m[2])out+=`<span class="s">${s}</span>`;
    else if(m[3])out+=`<span class="n">${s}</span>`;
    else if(m[4])out+=`<span class="d">${s}</span>`;
    else if(m[5])out+=KW.has(m[5].toLowerCase().replace(/ё/g,'е'))?`<span class="k">${s}</span>`:s;
    else out+=`<span class="n">${s}</span>`;
  }
  return out+esc(line.slice(last));
}
const codeBlock=(code,cls='')=>`<div class="code ${cls}">${String(code).replace(/\n+$/,'').split('\n').map((l,i)=>`<span class="l" data-i="${i}">${hl(l)||'&#8203;'}</span>`).join('')}</div>`;

/* термины словаря подсвечиваются сами (первое упоминание на карточке) */
const TERMS=GLOSSARY.map((g,i)=>{
  const stem=w=>{const l=w.length;return w.slice(0,l>=8?l-2:l>=5?l-1:l)};
  const src=g.t.toLowerCase().split(/\s+/).map(w=>stem(w).replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/е/g,'[её]')).join('\\s+');
  return {i,re:new RegExp('(^|[^А-Яа-яЁёA-Za-z0-9_])('+src+'[а-яё]{0,5})(?![А-Яа-яЁёA-Za-z0-9_])','i')};
});
function linkTerms(s,used){
  const hits=[];
  TERMS.forEach(t=>{
    if(used.has(t.i))return;
    const m=t.re.exec(s);
    if(m)hits.push({i:t.i,at:m.index+m[1].length,len:m[2].length,txt:m[2]});
  });
  hits.sort((a,b)=>a.at-b.at||b.len-a.len);
  let out='',pos=0;
  for(const h of hits){
    if(h.at<pos)continue;
    used.add(h.i);
    out+=esc(s.slice(pos,h.at))+`<button class="term" data-act="term" data-i="${h.i}">${esc(h.txt)}</button>`;
    pos=h.at+h.len;
  }
  return out+esc(s.slice(pos));
}
const txt=(s,used)=>used?linkTerms(s,used):esc(s);
function inl(s,used){
  return String(s==null?'':s).split(/(`[^`]+`|\*\*[^*]+\*\*)/).map(p=>{
    if(!p)return '';
    if(p[0]==='`'&&p.length>2)return `<code class="i">${esc(p.slice(1,-1))}</code>`;
    if(p.startsWith('**')&&p.length>4)return `<b>${txt(p.slice(2,-2),used)}</b>`;
    return txt(p,used);
  }).join('').replace(/\n/g,'<br>');
}
function rich(src,used){
  const out=[];
  String(src||'').split(/```(?:[a-zа-я0-9]*)\n?([\s\S]*?)```/).forEach((seg,k)=>{
    if(k%2){out.push(codeBlock(seg));return}
    seg.split(/\n{2,}/).forEach(par=>{
      par=par.replace(/^\n+|\n+$/g,'');if(!par.trim())return;
      let buf=[],list=[];
      const flushP=()=>{if(buf.length){out.push(`<p>${inl(buf.join('\n'),used)}</p>`);buf=[]}};
      const flushL=()=>{if(list.length){out.push(`<ul>${list.map(x=>`<li>${inl(x,used)}</li>`).join('')}</ul>`);list=[]}};
      par.split('\n').forEach(l=>{
        if(/^\s*•\s/.test(l)){flushP();list.push(l.replace(/^\s*•\s/,''))}
        else{flushL();buf.push(l)}
      });
      flushP();flushL();
    });
  });
  return out.join('');
}

/* ---------- окно снизу, подсказка, конфетти ---------- */
let sheetCb=null;
function openSheet(html,cb){
  const s=$('#sheet');$('.box',s).innerHTML='<div class="grab"></div>'+html;
  s.classList.add('open');s.setAttribute('aria-hidden','false');sheetCb=cb||null;
  setTimeout(()=>{const f=$('.box input',s);if(f)f.focus()},350);
}
function closeSheet(){const s=$('#sheet');s.classList.remove('open');s.setAttribute('aria-hidden','true');sheetCb=null}
function confirmSheet(title,text,okLabel,fn,danger){
  openSheet(`<h3>${esc(title)}</h3><p class="mut">${esc(text)}</p><div class="stack"><button class="btn ${danger?'red':'pri'} block" data-act="sheet-ok">${esc(okLabel)}</button><button class="btn ghost block" data-act="sheet-close">Отмена</button></div>`,fn);
}
let toastT;
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>t.classList.remove('show'),2800)}
function confetti(x,y,n=46){
  if(calm())return;
  const cols=['#FFD800','#D6291F','#2B4BDB','#16794A','#F29A2E','#8566E8'];
  for(let i=0;i<n;i++){
    const b=document.createElement('i');b.className='bit';b.style.background=cols[i%cols.length];
    document.body.appendChild(b);
    const a=Math.random()*Math.PI*2,v=110+Math.random()*250,dx=Math.cos(a)*v,dy=Math.sin(a)*v-170;
    const an=b.animate([
      {transform:`translate(${x}px,${y}px) rotate(0deg)`,opacity:1},
      {transform:`translate(${x+dx}px,${y+dy+430}px) rotate(${Math.random()*720-360}deg)`,opacity:0}
    ],{duration:1100+Math.random()*700,easing:'cubic-bezier(.2,.7,.3,1)'});
    an.onfinish=()=>b.remove();
  }
}

/* =====================================================
   Каркас, маршруты и экраны (кроме занятия и тренажёра)
   ===================================================== */
const UI={track:LS.get('r1c_track','cfg'),dq:'',dg:'all',admTab:'over',authTab:'in',R:null};
if(!TRACKS.some(t=>t.id===UI.track))UI.track='cfg';
const ava=(sz='')=>`<span class="ava ${sz}" data-me style="--av:${PREF.avc}">${PREF.emo}</span>`;
const notFound=()=>`<div class="empty-note">Такой страницы нет.<br><br><a class="btn pri" href="#/">На главную</a></div>`;

function parse(){
  const h=(location.hash||'#/').replace(/^#\/?/,'');
  const [path,qs]=h.split('?');
  const p=path.split('/').filter(Boolean).map(decodeURIComponent);
  return {name:p[0]||'home',a:p[1]||'',b:p[2]||'',q:new URLSearchParams(qs||'')};
}
function go(to){
  const cur=location.hash||'#/';
  if(cur===to||(to==='#/'&&cur==='#')){render();return}
  location.hash=to;
}

/* ---------- меню: боковое на ПК, нижнее на телефоне ---------- */
let navSig='';
function chrome(R){
  const u=user(),s=STAT(),rk=rankOf(s.xp);
  const items=[{r:'home',t:'Курс',i:'route'},{r:'sim',t:'Тренажёр',i:'monitor'},{r:'dict',t:'Словарь',i:'book'},{r:'me',t:'Профиль',i:'user'}];
  if(isAdmin())items.push({r:'admin',t:'Админ',i:'shield'});
  const act=({home:'home',lesson:'home',play:'home',sim:'sim',dict:'dict',me:'me',auth:'me',admin:'admin'})[R.name]||'home';
  const idx=Math.max(0,items.findIndex(x=>x.r===act));
  const href=r=>r==='home'?'#/':'#/'+r;
  const tb=$('#tabbar'),sig=items.map(x=>x.r).join();
  if(sig!==navSig){
    navSig=sig;
    tb.innerHTML='<i class="tab-ind"></i>'+items.map(x=>`<a href="${href(x.r)}" data-r="${x.r}">${ic(x.i)}<span>${x.t}</span></a>`).join('');
  }
  tb.style.setProperty('--n',items.length);tb.style.setProperty('--i',idx);
  $$('a',tb).forEach(a=>a.classList.toggle('on',a.dataset.r===act));
  $('#side').innerHTML=
    `<a class="brand" href="#/" style="text-decoration:none;color:inherit"><span class="tile">1С</span>Квест</a>`+
    items.map(x=>`<a class="nav-i ${x.r===act?'on':''}" href="${href(x.r)}">${ic(x.i)}${x.t}</a>`).join('')+
    `<div class="nav-sp"></div>`+
    `<div class="row" style="gap:8px;margin-bottom:10px"><span class="pill flame">${ic('flame')}${streakNow()}</span><span class="pill">${ic('bolt')}${s.xp} XP</span></div>`+
    (u?`<a class="me-card" href="#/me">${ava('sm')}<span><b>${esc(u.name)}</b><small>${esc(rk.name)}</small></span></a>`
      :`<a class="btn pri block" href="#/auth" style="text-decoration:none">Войти</a>`);
  $('#top').innerHTML=
    `<a class="brand" href="#/" style="text-decoration:none;color:inherit"><span class="tile">1С</span>Квест</a>`+
    `<div class="top-r"><span class="pill flame">${ic('flame')}${streakNow()}</span><span class="pill">${ic('bolt')}${s.xp}</span>`+
    (u?'':`<a class="pill" href="#/auth" style="text-decoration:none;color:inherit">${ic('login')}Войти</a>`)+`</div>`;
}
const refreshAva=()=>$$('.ava[data-me]').forEach(a=>{a.style.setProperty('--av',PREF.avc);a.textContent=PREF.emo});

/* ---------- главная ---------- */
function ringHTML(done,goal){
  const C=+(2*Math.PI*33).toFixed(1);
  return `<div class="ring" title="Шагов сегодня: ${done} из ${goal}"><svg viewBox="0 0 76 76"><circle class="bg" cx="38" cy="38" r="33"/><circle class="fg" cx="38" cy="38" r="33" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${(C*(1-done/goal)).toFixed(1)}"/></svg><span>${done}<small>из ${goal}</small></span></div>`;
}
function trackSeg(){
  const i=TRACKS.findIndex(t=>t.id===UI.track);
  return `<div class="seg2" id="trackseg" style="--n:${TRACKS.length};--i:${i}"><i class="thumb"></i>${TRACKS.map(t=>`<button data-act="track" data-t="${t.id}" class="${t.id===UI.track?'on':''}">${esc(t.title)}${trackOpen(t.id)?'':' '+ic('lock')}</button>`).join('')}</div>`;
}
function unitsHTML(track){
  const tr=trackDef(track),cur=currentLesson();
  let h='';
  if(!trackOpen(track))h+=`<div class="empty-note">${ic('lock')}<br>Этот раздел откроется после урока «${esc(byId(tr.after).l.title)}»</div>`;
  COURSE.forEach((u,ui)=>{
    if(u.track!==track)return;
    const bn=COURSE.filter(x=>x.track===track).indexOf(u)+1;
    const dn=u.lessons.filter(l=>passed(l.id)).length;
    h+=`<section data-uc="${ui%8+1}"><div class="uh"><span class="ut">Блок ${bn}</span><div><h3>${esc(u.title)}</h3><small>${esc(u.desc)}</small></div><span class="cnt">${dn}/${u.lessons.length}</span></div><ul class="ls">`;
    u.lessons.forEach(l=>{
      const st=lstate(l.id),open=unlocked(l.id),isCur=cur&&cur.l.id===l.id;
      const cls=!open?'lock':passed(l.id)?'done':isCur?'cur':'';
      const node=!open?ic('lock'):passed(l.id)?ic('check'):numOf(l.id);
      const n=l.test.length;
      h+=`<li class="lr ${cls}"><span class="lnode">${node}</span><button class="lcard" data-act="${open?'go':'locked'}" data-to="#/lesson/${l.id}" data-id="${l.id}"><span><b>${esc(l.title)}</b><small>${esc(l.time)} · ${n} ${plural(n,'вопрос','вопроса','вопросов')}</small></span>${open?`<span class="chip ${st.cls}">${st.label}</span>`:''}</button></li>`;
    });
    h+='</ul></section>';
  });
  return h;
}
function homeView(){
  const u=user(),s=STAT(),hr=new Date().getHours(),rk=rankOf(s.xp);
  const hello=hr<5?'Доброй ночи':hr<12?'Доброе утро':hr<18?'Добрый день':'Добрый вечер';
  const nm=u?u.name.trim().split(/\s+/)[0]:'';
  const goal=10,done=Math.min(stepsToday(),goal),sk=streakNow();
  const sub=done>=goal?'Цель на сегодня выполнена. Можно идти дальше, а можно отдохнуть.'
    :sk>0?`Серия — ${sk} ${plural(sk,'день','дня','дней')}. Сегодня ${done} из ${goal} шагов.`
    :'Пройди один урок — и серия стартует сегодня.';
  const cur=currentLesson();
  let contCard;
  if(cur){
    const p=getP(cur.l.id),st=lstate(cur.l.id);
    const d3=(ok,t)=>`<span class="${ok?'ok':''}">${ic(ok?'check':'dot')}${t}</span>`;
    contCard=`<div class="card edge cont"><div class="cont-h"><span class="tile">1С</span>Документ «Урок ${numOf(cur.l.id)}»<span class="chip ${st.cls}">${st.label}</span></div>
      <div class="cont-b"><div><div class="mut sm">${esc(cur.u.title)}</div><h2>${esc(cur.l.title)}</h2></div>
      <div class="dots3">${d3(p.theory,'Теория')}${d3(p.pass,'Тест')}${d3(p.task,'Практика')}</div>
      <button class="btn pri block" data-act="go" data-to="#/lesson/${cur.l.id}">${p.theory||p.tries?'Продолжить':'Начать урок'}</button></div></div>`;
  }else{
    contCard=`<div class="card edge cont"><div class="cont-h"><span class="tile">1С</span>Документ «Курс»<span class="chip done">Проведён</span></div>
      <div class="cont-b" style="align-items:flex-start"><span class="stamp slam">Проведён</span><h2>Курс пройден</h2><p class="mut">Все тесты сданы. Загляни в уроки, где не сделана практика, или потренируйся в эмуляторе.</p><a class="btn pri" href="#/sim" style="text-decoration:none">Открыть тренажёр</a></div></div>`;
  }
  return `<div class="greet"><div><h1 class="h-lg">${hello}${nm?', '+esc(nm):''}!</h1><p>${sub}</p></div>${ringHTML(done,goal)}</div>
  <div class="home-grid">
    <div class="hg-cont">${contCard}</div>
    <div class="hg-side"><div class="facts">
      <div class="fact"><b>${sk}</b><span>${plural(sk,'день','дня','дней')} подряд</span></div>
      <div class="fact"><b>${s.xp}</b><span>${esc(rk.name)}</span></div>
      <div class="fact"><b>${doneCount()}/${LESSONS.length}</b><span>уроков сдано</span></div>
    </div></div>
    <div class="hg-units"><div style="margin-top:24px">${trackSeg()}</div><div id="units">${unitsHTML(UI.track)}</div>${u?'':`<div class="card guest-note"><div style="flex:1"><b>Ты не вошёл</b><p class="mut sm">Прогресс хранится только в этом браузере. Создай профиль, чтобы он не потерялся.</p></div><a class="btn sm pri" href="#/auth" style="text-decoration:none">Создать</a></div>`}</div>
  </div>`;
}

/* ---------- обзор урока ---------- */
function lessonView(id){
  const x=byId(id);if(!x)return notFound();
  const {l,u}=x;
  if(!unlocked(id))return `<a class="back" href="#/">${ic('left')}К курсу</a><div class="empty-note">${ic('lock')}<br><br><b>${esc(l.title)}</b><br>${esc(lockReason(id))}</div>`;
  const p=getP(id),st=lstate(id),adm=isAdmin();
  const canTest=p.theory||adm,canTask=p.pass||adm;
  const nq=l.test.length;
  const stamp=p.pass?`<span class="stamp sm">${p.task?'Закрыт':'Проведён'}</span>`:'';
  const stp=(cls,icon,title,desc,btn)=>`<div class="card step ${cls}"><span class="sn">${ic(icon)}</span><div style="min-width:0"><h3>${title}</h3><p>${desc}</p></div>${btn}</div>`;
  return `<a class="back" href="#/">${ic('left')}К курсу</a>
  <div class="lh"><div class="row between" style="align-items:flex-start"><span class="chip ${st.cls}">${esc(u.title)} · ${st.label}</span>${stamp}</div>
    <h1>${esc(l.title)}</h1>
    <div class="meta"><span class="chip">${esc(l.time)}</span><span class="chip">${l.cards.length} ${plural(l.cards.length,'карточка','карточки','карточек')}</span><span class="chip">${nq} ${plural(nq,'вопрос','вопроса','вопросов')}</span></div></div>
  ${l.simple?`<div class="note" style="margin-bottom:16px">${ic('bulb')}<div><b>Простыми словами</b><p>${inl(l.simple)}</p></div></div>`:''}
  ${stp(p.theory?'ok':'','book','1. Теория',`Короткие карточки, термины можно нажимать.`,`<a class="btn sm ${p.theory?'':'pri'}" href="#/play/${id}/theory" style="text-decoration:none">${p.theory?'Повторить':'Начать'}</a>`)}
  ${stp((p.pass?'ok':'')+(canTest?'':' off'),'test','2. Тест',`${nq} ${plural(nq,'вопрос','вопроса','вопросов')}, нужно 80%, 3 жизни${p.best?` · лучший результат ${p.best}%`:''}`,canTest?`<a class="btn sm ${p.pass?'':'pri'}" href="#/play/${id}/test" style="text-decoration:none">${p.pass?'Пересдать':p.tries?'Ещё раз':'Пройти'}</a>`:`<span class="chip">${ic('lock')}</span>`)}
  ${stp((p.task?'ok':'')+(canTask?'':' off'),'code','3. Практика',inl(l.task.text),canTask?`<a class="btn sm ${p.task?'':'pri'}" href="#/sim/${id}" style="text-decoration:none">${p.task?'Открыть':'К заданию'}</a>`:`<span class="chip">${ic('lock')}</span>`)}
  ${adm?`<div class="admin-bar"><span>Для администратора</span><button class="btn sm ghost" data-act="adm-th" data-id="${id}">Засчитать теорию</button><button class="btn sm ghost" data-act="adm-test" data-id="${id}">Засчитать тест</button><button class="btn sm ghost" data-act="adm-task" data-id="${id}">Засчитать практику</button><button class="btn sm ghost" data-act="adm-reset" data-id="${id}">Сбросить урок</button></div>`:''}`;
}

/* ---------- словарь ---------- */
function dictList(){
  const n=s=>String(s).toLowerCase().replace(/ё/g,'е');
  const q=n(UI.dq.trim());
  const arr=GLOSSARY.map((g,i)=>({g,i})).filter(({g})=>(UI.dg==='all'||g.g===UI.dg)&&(!q||n(g.t+' '+g.d).includes(q))).sort((a,b)=>a.g.t.localeCompare(b.g.t,'ru'));
  return arr.length?arr.map(({g})=>`<div class="card gl-i"><b>${esc(g.t)}<span class="tag ${g.g==='code'?'code':''}">${g.g==='code'?'Код':'Конфигуратор'}</span></b><p>${esc(g.d)}</p></div>`).join(''):`<div class="empty-note">Ничего не нашлось. Попробуй другое слово.</div>`;
}
function dictView(){
  const F=[['all','Все'],['cfg','Конфигуратор'],['code','Код']];
  return `<h1 class="h-lg">Словарь</h1><p class="mut" style="margin:8px 0 18px">Термины из уроков. В теории они подчёркнуты точками: нажми на слово, и появится объяснение.</p>
  <div class="search">${ic('search')}<input class="inp" id="dq" type="search" placeholder="Найти термин" value="${esc(UI.dq)}" autocomplete="off"></div>
  <div class="tabs-row" style="margin-top:14px" id="dg">${F.map(([k,t])=>`<button class="${UI.dg===k?'on':''}" data-act="dg" data-k="${k}">${t}</button>`).join('')}</div>
  <div class="gl" id="gl">${dictList()}</div>`;
}

/* ---------- профиль ---------- */
const EMOS=['🦉','🦊','🐼','🐯','🦄','🐙','🚀','⚡','🎧','🧠','🔥','🌵'];
const AVCS=['#FFD800','#F0644A','#4A6DF0','#2FA77A','#8566E8','#F29A2E','#2AA3BE','#E0507F'];
const ACCS=[['yellow','#FFD800','Жёлтый'],['blue','#3B5BFF','Синий'],['red','#E5372B','Красный'],['green','#1FA971','Зелёный'],['violet','#7C5CFF','Фиолетовый']];
const PAPERS=[['grid','Клетка'],['ruled','Линейка'],['dots','Точки'],['plain','Чисто']];
function meView(){
  const u=user(),s=STAT(),rk=rankOf(s.xp),sk=streakNow();
  const mi=Math.max(0,['light','dark','system'].indexOf(PREF.mode));
  const adm=u&&u.role==='admin';
  return `<div class="stack" style="gap:18px">
  <div class="pf-top">${ava('xl')}<div><h1>${u?esc(u.name):'Гость'}</h1><div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><span class="chip done">${esc(rk.name)}</span>${adm?'<span class="chip">Администратор</span>':''}${u?'':'<span class="chip draft">Без профиля</span>'}</div></div></div>
  <div class="card"><div class="row between"><b>${s.xp} XP</b><span class="mut sm">${rk.next?`до «${esc(rk.nextName)}» ещё ${rk.next-s.xp}`:'высший ранг'}</span></div><div class="bar" style="margin-top:10px"><i data-w="${rk.pct}"></i></div></div>
  <div class="facts" style="margin-top:0"><div class="fact"><b>${sk}</b><span>${plural(sk,'день','дня','дней')} подряд</span></div><div class="fact"><b>${LESSONS.filter(x=>getP(x.l.id).task).length}</b><span>практик</span></div><div class="fact"><b>${doneCount()}/${LESSONS.length}</b><span>уроков сдано</span></div></div>
  <h2 class="sec-t" style="margin:8px 0 0">Оформление</h2>
  <div class="group">
    <div class="card"><div class="lbl">Тема</div>
      <div class="seg2" id="modeseg" style="--n:3;--i:${mi}"><i class="thumb"></i><button data-act="mode" data-k="light" class="${PREF.mode==='light'?'on':''}">Светлая</button><button data-act="mode" data-k="dark" class="${PREF.mode==='dark'?'on':''}">Тёмная</button><button data-act="mode" data-k="system" class="${PREF.mode==='system'?'on':''}">Системная</button></div>
      <div class="lbl">Акцент</div>
      <div class="swatches" id="accs">${ACCS.map(a=>`<button class="sw-c ${PREF.acc===a[0]?'on':''}" style="background:${a[1]}" data-act="acc" data-k="${a[0]}" aria-label="${a[2]}"></button>`).join('')}</div>
      <div class="lbl">Фон</div>
      <div class="paper-ch" id="papers">${PAPERS.map(p=>`<button data-p="${p[0]}" data-act="paper" data-k="${p[0]}" class="${PREF.paper===p[0]?'on':''}">${p[1]}</button>`).join('')}</div>
      <div class="opt-row"><div><b>Анимации</b><div class="mut sm">Выключи, если телефон тормозит</div></div><button class="sw ${PREF.motion!=='off'?'on':''}" data-act="motion" role="switch" aria-checked="${PREF.motion!=='off'}" aria-label="Анимации"></button></div>
    </div>
    <div class="card"><div class="lbl">Аватар</div>
      <div class="emos" id="emos">${EMOS.map(e=>`<button class="emo ${PREF.emo===e?'on':''}" data-act="emo" data-k="${e}">${e}</button>`).join('')}</div>
      <div class="swatches" id="avcs">${AVCS.map(c=>`<button class="sw-c ${PREF.avc===c?'on':''}" style="background:${c}" data-act="avc" data-k="${c}" aria-label="Цвет ${c}"></button>`).join('')}</div>
    </div>
    <div class="card"><div class="lbl">Аккаунт</div>
      ${u?`<div class="fld"><label for="nm">Как к тебе обращаться</label><input class="inp" id="nm" value="${esc(u.name)}" maxlength="30"></div>
      <button class="btn sm" data-act="rename" style="align-self:flex-start">Сохранить имя</button>
      <button class="btn ghost block" data-act="logout">${ic('logout')}Выйти</button>`
      :`<p class="mut">Создай профиль, чтобы к тебе обращались по имени, а прогресс не терялся.</p><a class="btn pri block" href="#/auth" style="text-decoration:none">Войти или создать профиль</a>`}
      <button class="btn ghost block" data-act="reset-me" style="color:var(--red)">${ic('trash')}Сбросить мой прогресс</button>
    </div>
  </div></div>`;
}

/* ---------- вход и регистрация ---------- */
function authForm(tab){
  return `<div class="form-h"><span>${tab==='in'?'Вход в систему':'Новый пользователь'}</span><span class="chip draft">Новый</span></div>
  ${tab==='up'?`<div class="fld"><label for="aName">Как тебя зовут</label><input class="inp" id="aName" autocomplete="given-name" maxlength="30" placeholder="Например, Арсений"></div>`:''}
  <div class="fld"><label for="aLogin">Логин</label><input class="inp" id="aLogin" autocomplete="username" autocapitalize="none" spellcheck="false"></div>
  <div class="fld"><label for="aPass">Пароль</label><input class="inp" id="aPass" type="password" autocomplete="${tab==='in'?'current-password':'new-password'}" placeholder="${tab==='up'?'Не короче 6 символов':''}"></div>
  <div id="authMsg" aria-live="polite"></div>
  <button class="btn pri block" data-act="auth-go">${tab==='in'?'Войти':'Создать профиль'}</button>
  ${tab==='up'?'<p class="mut sm">Прогресс, который ты набрал как гость, перенесётся в профиль.</p>':''}`;
}
function authView(){
  const i=UI.authTab==='in'?0:1;
  return `<div class="auth"><h1 id="authh">${i?'Новый профиль':'С возвращением'}</h1><p class="mut" style="margin-bottom:18px">Профиль хранит прогресс, серию и ранг.</p>
  <div class="seg2" id="authseg" style="--n:2;--i:${i}"><i class="thumb"></i><button data-act="auth-tab" data-k="in" class="${i?'':'on'}">Вход</button><button data-act="auth-tab" data-k="up" class="${i?'on':''}">Регистрация</button></div>
  <div class="card edge" id="authform">${authForm(UI.authTab)}</div></div>`;
}
async function authGo(btn){
  const tab=UI.authTab,name=($('#aName')||{value:''}).value.trim(),login=$('#aLogin').value.trim().toLowerCase(),pw=$('#aPass').value,msg=$('#authMsg');
  const err=t=>{msg.innerHTML=`<div class="msg err">${esc(t)}</div>`};
  if(!login||!pw)return err('Заполни логин и пароль.');
  btn.disabled=true;
  try{
    if(tab==='up'){
      if(login.length<3)return err('Логин — не короче 3 символов.');
      if(!/^[a-z0-9_.\-а-яё]+$/i.test(login))return err('В логине только буквы, цифры, точка, дефис и подчёркивание.');
      if(pw.length<6)return err('Пароль — не короче 6 символов.');
      if(DB.users.some(x=>x.login.toLowerCase()===login))return err('Такой логин уже занят. Придумай другой.');
      const cred=await mkCred(pw),id='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
      DB.users.push(Object.assign({id,name:name||login,login,role:'student',created:Date.now()},cred));
      mergeGuest(id);DB.session=id;log('Регистрация: '+login);save();
      toast('Добро пожаловать, '+(name||login)+'!');UI.authTab='in';go('#/');
    }else{
      const u=DB.users.find(x=>x.login.toLowerCase()===login);
      const ok=u&&u.hash&&(await hashPw(pw,u.salt,u.alg))===u.hash;
      if(!ok){await sleep(500);return err('Неверный логин или пароль.')}
      mergeGuest(u.id);DB.session=u.id;log('Вход: '+login);save();
      toast('С возвращением, '+u.name+'!');UI.authTab='in';go('#/');
    }
  }finally{btn.disabled=false}
}

/* ---------- админка ---------- */
const ADM=[['over','Обзор'],['users','Пользователи'],['course','Курс'],['access','Доступ'],['logs','Журнал'],['sync','Перенос']];
function admBody(){
  const t=UI.admTab;
  if(t==='over'){
    const nq=LESSONS.reduce((a,x)=>a+x.l.test.length,0);
    const pass=Object.keys(DB.progress).reduce((a,k)=>a+Object.values(DB.progress[k]).filter(p=>p.pass).length,0);
    const act=DB.users.filter(x=>(DB.stats[x.id]||{}).last===today()).length;
    const top=DB.users.map(x=>({n:x.name,xp:(DB.stats[x.id]||{}).xp||0})).sort((a,b)=>b.xp-a.xp).slice(0,5);
    return `<div class="kpis"><div class="card kpi"><b>${DB.users.length}</b><span>пользователей</span></div><div class="card kpi"><b>${act}</b><span>занимались сегодня</span></div><div class="card kpi"><b>${pass}</b><span>тестов сдано</span></div><div class="card kpi"><b>${nq}</b><span>вопросов в курсе</span></div></div>
    <h2 class="sec-t">Лучшие по опыту</h2><div class="card"><div class="stack" style="gap:8px">${top.map((x,i)=>`<div class="row between"><span>${i+1}. ${esc(x.n)}</span><b>${x.xp} XP</b></div>`).join('')}</div></div>`;
  }
  if(t==='users'){
    return `<div class="card"><div class="tscroll"><table class="tbl"><thead><tr><th>Имя</th><th>Логин</th><th>Роль</th><th>Сдано</th><th></th></tr></thead><tbody>${DB.users.map(x=>{
      const n=Object.values(DB.progress[x.id]||{}).filter(p=>p.pass).length;
      return `<tr><td>${esc(x.name)}</td><td>${esc(x.login)}</td><td><select class="inp" style="min-height:40px;width:auto" data-chg="role" data-id="${esc(x.id)}">${['admin','teacher','student'].map(r=>`<option ${x.role===r?'selected':''}>${r}</option>`).join('')}</select></td><td>${n}</td><td style="white-space:nowrap"><button class="btn sm ghost" data-act="adm-pw" data-id="${esc(x.id)}">Пароль</button> <button class="btn sm ghost" data-act="adm-del" data-id="${esc(x.id)}">Удалить</button></td></tr>`;
    }).join('')}</tbody></table></div></div>`;
  }
  if(t==='course'){
    return COURSE.map((u,ui)=>`<div class="card" style="margin-bottom:12px"><b>Блок ${ui+1}. ${esc(u.title)}</b> <span class="chip">${esc(trackDef(u.track).title)}</span>${u.lessons.map(l=>`<div class="row between" style="padding:9px 0;border-top:1.5px solid var(--line);margin-top:9px"><a href="#/lesson/${l.id}" style="color:inherit">${numOf(l.id)}. ${esc(l.title)}</a><span class="mut sm">${l.test.length} в. · ${l.cards.length} к.</span></div>`).join('')}</div>`).join('');
  }
  if(t==='access'){
    return `<div class="card"><div class="opt-row"><div><b>Открыть все уроки всем</b><div class="mut sm">Пока выключено: каждый урок открывается после сдачи предыдущего на 80%. Администратору открыто всегда.</div></div><button class="sw ${DB.adminOpenAll?'on':''}" data-act="adm-open" role="switch" aria-checked="${!!DB.adminOpenAll}" aria-label="Открыть все уроки"></button></div></div>`;
  }
  if(t==='logs'){
    return `<div class="card"><div class="logbox">${DB.logs.length?DB.logs.map(l=>`<div>${new Date(l.t).toLocaleString('ru-RU')} — ${esc(l.msg)}</div>`).join(''):'Пока пусто'}</div></div>`;
  }
  return `<div class="card"><p>Сайт пока хранит всё в браузере, поэтому прогресс не переезжает между устройствами сам. Скачай файл здесь и загрузи на другом устройстве.</p>
    <p class="mut sm">В файле лежат и хеши паролей. Не отправляй его посторонним.</p>
    <button class="btn pri" data-act="export" style="align-self:flex-start">${ic('down')}Скачать копию</button>
    <div class="fld"><label for="imp">Загрузить копию</label><input class="inp" id="imp" type="file" accept="application/json" data-chg="import" style="padding:12px 15px;min-height:52px"></div></div>`;
}
function adminView(){
  return `<h1 class="h-lg">Админ-панель</h1>
  <div class="msg" style="background:var(--blu-soft);color:var(--blu);margin:14px 0">Панель работает только в этом браузере и не защищает данные по-настоящему. Настоящая защита появится вместе с сервером.</div>
  <div class="tabs-row" id="admtabs">${ADM.map(([k,t])=>`<button class="${UI.admTab===k?'on':''}" data-act="adm-tab" data-k="${k}">${t}</button>`).join('')}</div>
  <div id="admbody">${admBody()}</div>`;
}
function exportDB(){
  const o=Object.assign({},DB,{__trainer:LS.get('r1c_trainer_config',null),__prefs:PREF});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(o,null,2)],{type:'application/json'}));
  a.download='1c-kvest-backup-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();
}
function importDB(file){
  const r=new FileReader();
  r.onload=()=>{
    let o;try{o=JSON.parse(r.result)}catch(e){return toast('Это не похоже на копию 1С Квест.')}
    if(!o||!Array.isArray(o.users)||typeof o.progress!=='object')return toast('Это не похоже на копию 1С Квест.');
    confirmSheet('Заменить данные?','Текущие пользователи и прогресс на этом устройстве будут заменены данными из файла.','Заменить',()=>{
      const t=o.__trainer;delete o.__trainer;delete o.__prefs;
      LS.set('r1c_db',o);if(t)LS.set('r1c_trainer_config',t);
      location.hash='#/';location.reload();
    },true);
  };
  r.readAsText(file);
}

/* =====================================================
   Занятие: карточки теории и тест
   ===================================================== */
let PL=null;
const KIND={c:'Выбери ответ',b:'Собери строку',f:'Впиши пропуск',g:'Найди ошибку'};
const GOODS=['Верно!','Точно!','Отлично!','В точку!'],BADS=['Не совсем','Почти','Не то'];
const fz=s=>{const m={a:'а',b:'в',e:'е',k:'к',m:'м',h:'н',o:'о',p:'р',c:'с',t:'т',x:'х',y:'у'};
  return String(s).toLowerCase().replace(/ё/g,'е').replace(/\s+/g,'').replace(/[a-z]/g,c=>m[c]||c).replace(/;+$/,'')};
const smartJoin=a=>a.join(' ').replace(/\s+([),;.\]])/g,'$1').replace(/([(.\[])\s+/g,'$1');

function prepQ(q){
  if(q.t==='b'){
    const ans=q.s.split('|');
    const toks=ans.concat(q.x||[]).map((t,id)=>({id,t}));
    let sh=shuffle(toks);
    if(toks.length>1&&sh.map(t=>t.t).join('|')===ans.join('|'))sh=sh.reverse();
    return {k:'b',src:q,ans,toks:sh,st:{placed:[],last:null}};
  }
  if(q.t==='f')return {k:'f',src:q,st:{val:''}};
  if(q.t==='bug')return {k:'g',src:q,lines:q.code.split('\n'),st:{sel:null}};
  return {k:'c',src:q,opts:shuffle(q.o.map((t,i)=>({t,ok:i===q.a}))),st:{sel:null}};
}
const newTheory=x=>({mode:'theory',id:x.l.id,x,i:0,n:x.l.cards.length,dir:1});
const newTest=x=>({mode:'test',id:x.l.id,x,qs:x.l.test.map(prepQ),i:0,hearts:3,right:0,wrong:0,phase:'ask'});

function playEntry(R){
  const x=byId(R.a);
  if(!x||(R.b!=='theory'&&R.b!=='test'))return notFound();
  if(!unlocked(x.l.id))return `<a class="back" href="#/">${ic('left')}К курсу</a><div class="empty-note">${ic('lock')}<br><br>${esc(lockReason(x.l.id))}</div>`;
  if(!PL||PL.id!==x.l.id||PL.mode!==R.b)PL=R.b==='theory'?newTheory(x):newTest(x);
  const th=PL.mode==='theory',n=th?PL.n:PL.qs.length;
  return `<div class="play"><div class="play-h"><button class="ibtn" data-act="exit" aria-label="Закрыть">${ic('x')}</button><div class="segs" id="segs">${Array.from({length:n},()=>'<i></i>').join('')}</div>${th?'<span class="mut sm" id="cnt"></span>':`<span class="hearts" id="hearts">${heartSvg}<b>${PL.hearts}</b></span>`}</div><div class="play-b" id="pb"></div><div class="play-f" id="pf"></div></div>`;
}
function updHead(hit){
  if(!PL)return;
  const th=PL.mode==='theory';
  $$('#segs i').forEach((el,k)=>{
    const on=th?k<PL.i:(k<PL.i||(k===PL.i&&PL.phase!=='ask')||PL.phase==='end');
    el.classList.toggle('on',on);
    el.classList.toggle('cur',!on&&k===PL.i&&PL.phase!=='end');
  });
  if(th){const c=$('#cnt');if(c)c.textContent=(PL.i+1)+' / '+PL.n}
  else{
    const h=$('#hearts');
    if(h){$('b',h).textContent=PL.hearts;if(hit){h.classList.remove('hit');void h.offsetWidth;h.classList.add('hit')}}
  }
}

/* ---- теория ---- */
function cardHTML(c,anim){
  const used=new Set();
  let h=`<div class="tcard ${anim}"><h2>${esc(c.t)}</h2>`;
  if(c.x)h+=`<div class="rich">${rich(c.x,used)}</div>`;
  if(c.code)h+=codeBlock(c.code);
  if(c.x2)h+=`<div class="rich">${rich(c.x2,used)}</div>`;
  if(c.s)h+=`<div class="note">${ic('bulb')}<div><b>Проще запомнить</b><p>${inl(c.s,used)}</p></div></div>`;
  if(c.shots)h+=`<div class="shots">${c.shots.map(s=>`<img class="shot" loading="lazy" src="${esc(s)}" alt="Скриншот к уроку" onerror="this.replaceWith(Object.assign(document.createElement('p'),{className:'mut sm',textContent:'Скриншот не загрузился'}))">`).join('')}</div>`;
  return h+'</div>';
}
function paintTheory(anim){
  const c=PL.x.l.cards[PL.i],last=PL.i===PL.n-1;
  $('#pb').innerHTML=cardHTML(c,anim?(PL.dir<0?'step-in rev':'step-in'):'')+(PL.i===0&&'ontouchstart' in window?`<div class="swipe-hint">${ic('left')}Листай карточки пальцем${ic('right')}</div>`:'');
  const pf=$('#pf');pf.className='play-f';
  pf.innerHTML=`<div class="pf-row"><button class="btn ico" data-act="th-prev" ${PL.i===0?'disabled':''} aria-label="Назад">${ic('left')}</button><button class="btn pri block" data-act="th-next">${last?'К тесту':'Дальше'}</button></div>`;
  updHead();
}
function thNext(){
  if(!PL||PL.mode!=='theory')return;
  if(PL.i<PL.n-1){PL.i++;PL.dir=1;paintTheory(true);window.scrollTo(0,0)}
  else{
    if(!getP(PL.id).theory){setP(PL.id,{theory:true});step(1)}
    go('#/play/'+PL.id+'/test');
  }
}
function thPrev(){if(PL&&PL.mode==='theory'&&PL.i>0){PL.i--;PL.dir=-1;paintTheory(true);window.scrollTo(0,0)}}
function bindSwipe(){
  const el=$('#pb');if(!el||el.__sw)return;el.__sw=1;
  let sx=0,sy=0,t0=0,ign=false;
  el.addEventListener('touchstart',e=>{const t=e.touches[0];sx=t.clientX;sy=t.clientY;t0=Date.now();ign=!!e.target.closest('.code,.fillbox')},{passive:true});
  el.addEventListener('touchend',e=>{
    if(ign||!PL||PL.mode!=='theory')return;
    const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;
    if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.6&&Date.now()-t0<700){dx<0?thNext():thPrev()}
  },{passive:true});
}

/* ---- тест ---- */
const isReady=q=>q.k==='c'?q.st.sel!==null:q.k==='b'?q.st.placed.length>0:q.k==='f'?q.st.val.trim().length>0:q.st.sel!==null;
function judge(q){
  const s=q.src,st=q.st;
  if(q.k==='c')return {ok:q.opts[st.sel].ok,right:q.opts.find(x=>x.ok).t.replace(/`/g,'')};
  if(q.k==='b'){const got=st.placed.map(id=>q.toks.find(t=>t.id===id).t);return {ok:got.join('\u0001')===q.ans.join('\u0001'),right:smartJoin(q.ans)}}
  if(q.k==='f')return {ok:s.a.some(a=>fz(a)===fz(st.val)),right:s.a[0]};
  return {ok:st.sel===s.a,right:'строка '+(s.a+1)+': '+q.lines[s.a].trim()};
}
function qHTML(q,anim){
  const s=q.src,fb=PL.phase!=='ask',st=q.st;
  let h=`<div class="qwrap ${anim?'step-in':''}"><div class="qk">${ic('test')}${KIND[q.k]}</div><h2 class="qt">${inl(s.q)}</h2>`;
  if(q.k==='c'){
    if(s.code)h+=codeBlock(s.code);
    h+=`<div class="opts">${q.opts.map((o,j)=>{
      let c=st.sel===j?'sel':'';
      if(fb){if(o.ok)c='ok';else if(st.sel===j)c='no';else c=''}
      return `<button class="opt ${c}" data-act="opt" data-j="${j}" ${fb?'disabled':''}><span class="n">${j+1}</span><span>${inl(o.t)}</span></button>`;
    }).join('')}</div>`;
  }else if(q.k==='b'){
    const cls=fb?(q.ok?'ok':'no'):'';
    h+=`<div class="slot ${st.placed.length?'':'ph'} ${cls}">${st.placed.map(id=>`<button class="tok ${st.last===id?'in':''}" data-act="untok" data-id="${id}" ${fb?'disabled':''}>${esc(q.toks.find(t=>t.id===id).t)}</button>`).join('')}</div>
    <div class="bank">${q.toks.map(t=>st.placed.includes(t.id)?`<span class="tok ghost">${esc(t.t)}</span>`:`<button class="tok" data-act="tok" data-id="${t.id}" ${fb?'disabled':''}>${esc(t.t)}</button>`).join('')}</div>`;
  }else if(q.k==='f'){
    const w=Math.max(6,Math.max(...s.a.map(a=>a.length))+3),cls=fb?(q.ok?'ok':'no'):'';
    const hm=t=>String(t||'').split('\n').map(hl).join('\n');
    h+=`<div class="fillbox">${hm(s.pre)}<input id="fin" class="${cls}" style="width:${w}ch" value="${esc(st.val)}" ${fb?'disabled':''} autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" aria-label="Пропуск">${hm(s.post)}</div>`;
  }else{
    h+=`<div class="code pick ${fb?'locked':''}">${q.lines.map((l,i)=>{
      let c=st.sel===i?'sel':'';
      if(fb){if(i===s.a)c='ok';else if(st.sel===i)c='no';else c=''}
      return `<span class="l ${c}" data-act="line" data-i="${i}">${hl(l)||'&#8203;'}</span>`;
    }).join('')}</div><p class="mut sm">Нажми на строку, в которой ошибка.</p>`;
  }
  return h+'</div>';
}
function fbHTML(q){
  const s=q.src,last=PL.i>=PL.qs.length-1||PL.hearts<=0;
  return `<div class="fb ${q.ok?'good':'bad'}"><h3>${ic(q.ok?'check':'x')}${esc(pick(q.ok?GOODS:BADS))}</h3>
  ${q.ok?'':`<div class="ans">Правильно: ${esc(q.right)}</div>`}
  ${s.e?`<div class="why"><b>Почему так</b>${inl(s.e)}</div>`:''}
  ${s.w?`<div class="why"><b>Почему не иначе</b>${inl(s.w)}</div>`:''}
  <button class="btn ${q.ok?'good':'red'} block" data-act="next">${last?'Завершить':'Дальше'}</button></div>`;
}
function paintFoot(){
  const pf=$('#pf'),q=PL.qs[PL.i];
  if(PL.phase==='ask'){
    pf.className='play-f';
    pf.innerHTML=`<button class="btn pri block" data-act="check" ${isReady(q)?'':'disabled'}>Проверить</button>`+(isAdmin()?`<button class="btn sm ghost block" data-act="adm-pass-test" style="margin-top:8px">Админ: засчитать тест</button>`:'');
  }else{pf.className='play-f has-fb';pf.innerHTML=fbHTML(q)}
}
function paintQ(anim){
  $('#pb').innerHTML=qHTML(PL.qs[PL.i],anim);
  paintFoot();updHead();
}
function paintTest(anim){
  paintQ(anim);
  if(anim&&PL.qs[PL.i].k==='f')setTimeout(()=>{const f=$('#fin');if(f&&!f.disabled)f.focus({preventScroll:true})},450);
}
function doCheck(){
  const q=PL.qs[PL.i];
  if(PL.phase!=='ask'||!isReady(q))return;
  const r=judge(q);q.ok=r.ok;q.right=r.right;PL.phase='fb';
  step(1);
  if(r.ok)PL.right++;else{PL.wrong++;PL.hearts--}
  paintQ(false);updHead(!r.ok);
  if(r.ok&&!calm()){const b=$('#pb .qt');if(b){const r=b.getBoundingClientRect();confetti(r.left+40,r.top+10,14)}}
  setTimeout(()=>{const f=$('#pf .fb');if(f)f.scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'})},60);
}
function doNext(){
  if(!PL||PL.mode!=='test'||PL.phase!=='fb')return;
  if(PL.hearts<=0||PL.i>=PL.qs.length-1){finishTest();return}
  PL.i++;PL.phase='ask';paintTest(true);window.scrollTo(0,0);
}
function finishTest(){
  const n=PL.qs.length,pct=Math.round(PL.right/n*100),dead=PL.hearts<=0,ok=!dead&&pct>=80;
  const id=PL.id,p=getP(id),first=!p.pass;
  PL.phase='end';PL.dead=dead;PL.pct=pct;PL.ok=ok;PL.gain=0;
  setP(id,{tries:(p.tries||0)+1});
  if(ok){
    PL.gain=first?PL.right*10:0;
    setP(id,{pass:true,test:true,best:Math.max(p.best||0,pct),score:PL.right});
    if(PL.gain)addXP(PL.gain);
    log('Тест сдан: '+id+' ('+pct+'%)');
  }
  paintEnd();chrome(UI.R);
}
function paintEnd(){
  const n=PL.qs.length,id=PL.id,pf=$('#pf');
  let body,foot;
  if(PL.ok){
    const nxt=nextAfter(id);
    body=`<div class="result step-in"><span class="stamp slam">Проведён</span><h1>Тест сдан</h1><div class="score">${PL.right}<small>/${n}</small></div>
      <div class="reward"><span class="chip done">${PL.pct}%</span>${PL.gain?`<span class="chip draft">+${PL.gain} XP</span>`:''}<span class="chip">жизней: ${PL.hearts}</span></div>
      <p class="mut">Теперь закрепи это руками: практика ждёт в тренажёре.${nxt?' Следующий урок уже открыт.':''}</p></div>`;
    foot=`<div class="stack" style="gap:10px"><a class="btn pri block" href="#/sim/${id}">К практике</a><a class="btn ghost block" href="#/">К курсу</a></div>`;
    setTimeout(()=>confetti(innerWidth/2,innerHeight*0.3,70),350);
  }else if(PL.dead){
    body=`<div class="result step-in"><span class="broken"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg></span><h1>Жизни закончились</h1>
      <p class="mut">Урок начнётся заново: перечитай теорию, а потом попробуй ещё раз. Ошибки учат лучше, чем кажется.</p></div>`;
    foot=`<div class="stack" style="gap:10px"><a class="btn pri block" href="#/play/${id}/theory">Начать урок заново</a><button class="btn ghost block" data-act="retry">Сразу пересдать тест</button></div>`;
  }else{
    body=`<div class="result step-in"><div class="score">${PL.right}<small>/${n}</small></div><h1>Почти получилось</h1>
      <p class="mut">Для зачёта нужно 80%, а получилось ${PL.pct}%. Разбери ошибки в теории и попробуй ещё раз.</p></div>`;
    foot=`<div class="stack" style="gap:10px"><button class="btn pri block" data-act="retry">Пересдать тест</button><a class="btn ghost block" href="#/play/${id}/theory">Перечитать теорию</a></div>`;
  }
  $('#pb').innerHTML=body;pf.className='play-f';pf.innerHTML=foot;updHead();window.scrollTo(0,0);
}

/* =====================================================
   Практика в эмуляторе
   ===================================================== */
function simView(id){
  const x=id?byId(id):null;
  if(id&&!x)return notFound();
  if(x&&!unlocked(id))return `<a class="back" href="#/">${ic('left')}К курсу</a><div class="empty-note">${ic('lock')}<br><br>${esc(lockReason(id))}</div>`;
  const l=x&&x.l,p=l?getP(id):{};
  const head=l?`<a class="back" href="#/lesson/${id}">${ic('left')}К уроку</a>
    <div class="card task"><div class="row between"><h3>Практика · ${esc(l.title)}</h3>${p.task?'<span class="chip done">Закрыт</span>':''}</div><p>${inl(l.task.text)}</p>
    ${l.task.steps?`<ol>${l.task.steps.map(s=>`<li>${inl(s)}</li>`).join('')}</ol>`:''}
    ${l.task.sample?`<details><summary>Показать образец кода${ic('right')}</summary><div>${codeBlock(l.task.sample)}</div></details>`:''}</div>`
    :`<h1 class="h-lg">Тренажёр 1С</h1><p class="mut" style="margin:8px 0 2px">Свободная практика: пробуй что угодно. Задания к урокам открываются со страницы урока.</p>`;
  return `<div class="simpage" id="simpage">${head}<div id="simres"></div>
    <div class="rot">${ic('phone')}Телефон удобнее держать горизонтально или открыть тренажёр на весь экран.</div>
    <div class="simbar">${l?`<button class="btn pri sm" data-act="sim-check">Проверить задание</button>`:''}<button class="btn sm" data-act="sim-full">${ic('max')}На весь экран</button><button class="btn sm ghost" data-act="sim-reset">${ic('refresh')}Сбросить тренажёр</button>${l&&isAdmin()?`<button class="btn sm ghost" data-act="adm-task" data-id="${id}">Админ: засчитать</button>`:''}</div>
    <div class="sim-frame"><iframe id="simif" src="trainer.html" title="Тренажёр 1С"></iframe></div>
    <button class="btn dark sim-exit" data-act="sim-full" aria-label="Выйти из полного экрана">${ic('min')}</button>
    ${l?`<button class="btn sim-task" data-act="sim-task" aria-label="Показать задание">${ic('book')}</button>`:''}</div>`;
}
/* в iPhone нет правой кнопки мыши: долгое нажатие превращаем в её нажатие внутри эмулятора, сам эмулятор не меняется */
function shim(ifr){
  let d,w;try{d=ifr.contentDocument;w=ifr.contentWindow}catch(e){return}
  if(!d||!w||d.__shim)return;d.__shim=1;
  try{const st=d.createElement('style');st.textContent='*{-webkit-touch-callout:none}';(d.head||d.documentElement).appendChild(st)}catch(e){}
  let t=null,sx=0,sy=0,mute=0,fired=false;
  d.addEventListener('touchstart',e=>{
    if(e.touches.length!==1)return;
    const T=e.touches[0],tg=e.target;sx=T.clientX;sy=T.clientY;fired=false;clearTimeout(t);
    t=setTimeout(()=>{
      t=null;fired=true;
      try{tg.dispatchEvent(new w.MouseEvent('contextmenu',{bubbles:true,cancelable:true,clientX:sx,clientY:sy,view:w}))}catch(_){}
      try{navigator.vibrate&&navigator.vibrate(12)}catch(_){}
    },480);
  },{passive:true});
  d.addEventListener('touchmove',e=>{
    const T=e.touches[0];
    if(t&&Math.hypot(T.clientX-sx,T.clientY-sy)>10){clearTimeout(t);t=null}
  },{passive:true});
  d.addEventListener('touchend',e=>{
    if(t){clearTimeout(t);t=null}
    if(fired){fired=false;mute=Date.now()+700;if(e.cancelable)e.preventDefault()}
  });
  d.addEventListener('touchcancel',()=>{clearTimeout(t);t=null;fired=false});
  w.addEventListener('click',e=>{if(Date.now()<mute){e.stopImmediatePropagation();e.preventDefault()}},true);
}
function afterSim(){
  const f=$('#simif');if(!f)return;
  f.addEventListener('load',()=>shim(f));
}
function toggleFull(){
  const s=$('#simpage');if(!s)return;
  const on=s.classList.toggle('sim-full');
  document.body.style.overflow=on?'hidden':'';
  document.body.toggleAttribute('data-focus',on);
  const w=$('.vwrap');if(w)w.classList.remove('v-fwd','v-back');
  if(on)window.scrollTo(0,0);
}
function simTask(){
  const x=byId(UI.R.a);if(!x)return;const t=x.l.task;
  openSheet(`<h3>Задание</h3><p>${inl(t.text)}</p>${t.steps?`<ol class="miss">${t.steps.map(s=>`<li>${inl(s)}</li>`).join('')}</ol>`:''}${t.sample?`<details class="task"><summary style="cursor:pointer;font-weight:700">Образец кода</summary><div style="margin-top:10px">${codeBlock(t.sample)}</div></details>`:''}<button class="btn pri block" data-act="sim-check-full">Проверить задание</button>`);
}
function simCheck(){
  const id=UI.R.a,x=byId(id);if(!x)return;
  const cfg=LS.get('r1c_trainer_config',{})||{};
  cfg.objects=cfg.objects||[];cfg.documents=cfg.documents||[];cfg.records=cfg.records||{};cfg.registers=cfg.registers||{};cfg.enums=cfg.enums||{};
  let miss;
  try{miss=x.l.task.check(cfg)}catch(e){miss=['Не получилось проверить: '+e.message]}
  const box=$('#simres');
  if(miss.length){
    box.innerHTML=`<div class="msg err" style="margin-bottom:12px"><b>Пока не хватает:</b><ul class="miss">${miss.map(m=>`<li>${esc(m)}</li>`).join('')}</ul></div>`;
    box.scrollIntoView({behavior:calm()?'auto':'smooth',block:'center'});
    return;
  }
  const first=!getP(id).task,nxt=nextAfter(id);
  setP(id,{task:true});
  if(first){addXP(50);step(3);log('Практика выполнена: '+id)}
  box.innerHTML=`<div class="card edge" style="margin-bottom:12px;display:flex;flex-direction:column;gap:12px;align-items:flex-start"><span class="stamp slam">Закрыт</span><b>Задание выполнено${first?' · +50 XP':''}</b>
    <div class="row" style="gap:8px;flex-wrap:wrap">${nxt?`<a class="btn pri sm" href="#/lesson/${nxt.l.id}">Следующий урок</a>`:''}<a class="btn ghost sm" href="#/">К курсу</a></div></div>`;
  const r=box.getBoundingClientRect();confetti(r.left+r.width/2,Math.max(80,r.top+30),64);
  box.scrollIntoView({behavior:calm()?'auto':'smooth',block:'center'});
  chrome(UI.R);
}

/* =====================================================
   Показ экрана, события, запуск
   ===================================================== */
let navDir='fwd',hist=[location.hash||'#/'];
window.addEventListener('hashchange',()=>{
  const h=location.hash||'#/',n=hist.length;
  if(n>=2&&hist[n-2]===h){hist.pop();navDir='back'}else{hist.push(h);if(hist.length>60)hist.shift();navDir='fwd'}
  render();
});
const TITLES={home:'Курс',lesson:'Урок',play:'Занятие',sim:'Тренажёр',dict:'Словарь',me:'Профиль',auth:'Вход',admin:'Админ-панель'};
function render(o={}){
  const R=UI.R=parse();
  if(R.name==='auth'&&user()){location.replace('#/me');return}
  if(R.name==='admin'&&!isAdmin()){location.replace(user()?'#/me':'#/auth');return}
  if(R.name!=='play')PL=null;
  if(!o.quiet)closeSheet();
  if(R.name!=='sim'){document.body.style.overflow=''}
  chrome(R);
  document.body.toggleAttribute('data-focus',R.name==='play');
  let html='',wide=false,after=null;
  switch(R.name){
    case 'home':html=homeView();wide=true;break;
    case 'lesson':html=lessonView(R.a);break;
    case 'play':html=playEntry(R);after=()=>{if(!PL)return;PL.mode==='theory'?paintTheory(false):paintTest(false);bindSwipe()};break;
    case 'sim':html=simView(R.a);wide=true;after=afterSim;break;
    case 'dict':
      if(!o.quiet&&R.q.get('q')!==null){UI.dq=R.q.get('q');UI.dg='all'}
      html=dictView();break;
    case 'me':html=meView();break;
    case 'auth':html=authView();break;
    case 'admin':html=adminView();wide=true;break;
    default:html=notFound();
  }
  const v=$('#view');
  const anim=o.quiet?'':(navDir==='back'?' v-back':' v-fwd');
  v.innerHTML=`<div class="vwrap${wide?' wide':''}${anim}">${html}</div>`;
  if(!o.quiet)window.scrollTo(0,0);
  document.title=(TITLES[R.name]||'1С Квест')+' — 1С Квест';
  if(after)after();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    $$('.bar i[data-w]').forEach(i=>i.style.width=i.dataset.w+'%');
    $$('.ring .fg[data-off]').forEach(c=>c.style.strokeDashoffset=c.dataset.off);
  }));
}

/* ---------- действия по нажатию ---------- */
const markOn=el=>{[...el.parentElement.children].forEach(c=>c.classList.toggle('on',c===el))};
const segTo=(el)=>{const b=$$('button',el.parentElement);el.parentElement.style.setProperty('--i',b.indexOf(el));markOn(el)};
const lessonHere=()=>{render({quiet:true})};
const ACT={
  go:el=>go(el.dataset.to),
  locked:el=>toast(lockReason(el.dataset.id)||'Этот урок пока закрыт'),
  term:el=>{
    const g=GLOSSARY[+el.dataset.i];
    openSheet(`<h3>${esc(g.t)}</h3><div><span class="tag ${g.g==='code'?'code':''}">${g.g==='code'?'Код':'Конфигуратор'}</span></div><p>${esc(g.d)}</p><a class="btn ghost block" href="#/dict?q=${encodeURIComponent(g.t)}" data-act="sheet-close">Открыть в словаре</a>`);
  },
  'sheet-close':()=>closeSheet(),
  'sheet-ok':()=>{const cb=sheetCb;closeSheet();if(cb)cb()},

  track:el=>{
    UI.track=el.dataset.t;LS.set('r1c_track',UI.track);segTo(el);
    const u=$('#units');u.innerHTML=unitsHTML(UI.track);u.classList.remove('step-in');void u.offsetWidth;u.classList.add('step-in');
  },
  dg:el=>{UI.dg=el.dataset.k;markOn(el);$('#gl').innerHTML=dictList()},

  mode:el=>{PREF.mode=el.dataset.k;savePref();applyPref();segTo(el)},
  acc:el=>{PREF.acc=el.dataset.k;savePref();applyPref();markOn(el)},
  paper:el=>{PREF.paper=el.dataset.k;savePref();applyPref();markOn(el)},
  avc:el=>{PREF.avc=el.dataset.k;savePref();markOn(el);refreshAva()},
  emo:el=>{PREF.emo=el.dataset.k;savePref();markOn(el);refreshAva()},
  motion:el=>{
    PREF.motion=PREF.motion==='off'?'on':'off';savePref();applyPref();
    el.classList.toggle('on',PREF.motion!=='off');el.setAttribute('aria-checked',String(PREF.motion!=='off'));
  },
  rename:()=>{
    const u=user(),n=($('#nm').value||'').trim();
    if(!u)return;if(!n)return toast('Имя не может быть пустым');
    u.name=n;save();chrome(UI.R);const h=$('.pf-top h1');if(h)h.textContent=n;toast('Готово, имя сохранено');
  },
  logout:()=>{DB.session=null;save();toast('Ты вышел из профиля');go('#/')},
  'reset-me':()=>confirmSheet('Сбросить прогресс?','Уроки, опыт и серия обнулятся. Вернуть их будет нельзя.','Сбросить',()=>{
    delete DB.progress[uid()];delete DB.stats[uid()];save();toast('Прогресс сброшен');chrome(UI.R);render({quiet:true});
  },true),

  'auth-tab':el=>{
    UI.authTab=el.dataset.k;segTo(el);
    $('#authform').innerHTML=authForm(UI.authTab);$('#authh').textContent=UI.authTab==='in'?'С возвращением':'Новый профиль';
  },
  'auth-go':el=>authGo(el),

  'adm-tab':el=>{UI.admTab=el.dataset.k;markOn(el);$('#admbody').innerHTML=admBody()},
  'adm-pw':el=>{
    const u=DB.users.find(x=>x.id===el.dataset.id);if(!u)return;
    openSheet(`<h3>Новый пароль</h3><p class="mut">Для пользователя «${esc(u.login)}».</p><div class="fld"><input class="inp" id="npw" type="text" autocomplete="off" placeholder="Не короче 6 символов"></div><div id="npwm"></div><button class="btn pri block" data-act="adm-pw-ok" data-id="${esc(u.id)}">Сохранить пароль</button>`);
  },
  'adm-pw-ok':async el=>{
    const u=DB.users.find(x=>x.id===el.dataset.id),pw=($('#npw').value||'');
    if(!u)return;
    if(pw.length<6){$('#npwm').innerHTML='<div class="msg err">Пароль — не короче 6 символов.</div>';return}
    Object.assign(u,await mkCred(pw));delete u.pass;log('Смена пароля: '+u.login);save();closeSheet();toast('Пароль обновлён');
  },
  'adm-del':el=>{
    const u=DB.users.find(x=>x.id===el.dataset.id);if(!u)return;
    if(u.id===DB.session)return toast('Себя удалить нельзя');
    if(u.role==='admin'&&DB.users.filter(x=>x.role==='admin').length<2)return toast('Нужен хотя бы один администратор');
    confirmSheet('Удалить пользователя?','«'+u.name+'» и весь его прогресс будут удалены.','Удалить',()=>{
      DB.users=DB.users.filter(x=>x.id!==u.id);delete DB.progress[u.id];delete DB.stats[u.id];DB.subs=DB.subs.filter(s=>s.userId!==u.id);
      log('Удалён пользователь: '+u.login);save();$('#admbody').innerHTML=admBody();toast('Пользователь удалён');
    },true);
  },
  'adm-open':el=>{DB.adminOpenAll=!DB.adminOpenAll;save();el.classList.toggle('on',DB.adminOpenAll);el.setAttribute('aria-checked',String(DB.adminOpenAll));log('Открыть все уроки: '+(DB.adminOpenAll?'да':'нет'))},
  export:()=>exportDB(),
  'adm-th':el=>{setP(el.dataset.id,{theory:true});toast('Теория засчитана');lessonHere()},
  'adm-test':el=>{const p=getP(el.dataset.id);setP(el.dataset.id,{theory:true,pass:true,test:true,best:Math.max(p.best||0,100),tries:(p.tries||0)+1});toast('Тест засчитан');chrome(UI.R);lessonHere()},
  'adm-task':el=>{setP(el.dataset.id,{task:true});toast('Практика засчитана');if(UI.R.name==='sim')return;lessonHere()},
  'adm-reset':el=>{delete PRG()[el.dataset.id];save();toast('Урок сброшен');chrome(UI.R);lessonHere()},

  exit:()=>{
    if(!PL)return go('#/');
    const id=PL.id;
    if(PL.mode==='test'&&PL.phase!=='end'&&(PL.i>0||PL.phase==='fb'))
      return confirmSheet('Выйти из теста?','Результат этого захода не сохранится.','Выйти',()=>go('#/lesson/'+id),true);
    go('#/lesson/'+id);
  },
  'th-prev':()=>thPrev(),
  'th-next':()=>thNext(),
  opt:el=>{
    const q=PL&&PL.qs&&PL.qs[PL.i];if(!q||PL.phase!=='ask')return;
    q.st.sel=+el.dataset.j;
    $$('#pb .opt').forEach((b,k)=>b.classList.toggle('sel',k===q.st.sel));
    const c=$('#pf [data-act=check]');if(c)c.disabled=false;
  },
  line:el=>{
    const q=PL&&PL.qs&&PL.qs[PL.i];if(!q||PL.phase!=='ask')return;
    q.st.sel=+el.dataset.i;
    $$('#pb .l').forEach((b,k)=>b.classList.toggle('sel',k===q.st.sel));
    const c=$('#pf [data-act=check]');if(c)c.disabled=false;
  },
  tok:el=>{const q=PL.qs[PL.i];if(PL.phase!=='ask')return;q.st.placed.push(+el.dataset.id);q.st.last=+el.dataset.id;paintQ(false)},
  untok:el=>{const q=PL.qs[PL.i];if(PL.phase!=='ask')return;q.st.placed=q.st.placed.filter(i=>i!==+el.dataset.id);q.st.last=null;paintQ(false)},
  check:()=>doCheck(),
  next:()=>doNext(),
  retry:()=>{PL=newTest(byId(PL.id));render()},
  'adm-pass-test':()=>{
    const id=PL.id,p=getP(id);
    setP(id,{theory:true,pass:true,test:true,best:Math.max(p.best||0,100),tries:(p.tries||0)+1});
    toast('Тест засчитан (админ)');go('#/lesson/'+id);
  },

  'sim-check':()=>simCheck(),
  'sim-task':()=>simTask(),
  'sim-check-full':()=>{closeSheet();toggleFull();simCheck()},
  'sim-full':()=>toggleFull(),
  'sim-reset':()=>confirmSheet('Сбросить тренажёр?','Объекты, документы и код, которые ты создал в тренажёре, исчезнут.','Сбросить',()=>{
    LS.del('r1c_trainer_config');
    const f=$('#simif');
    try{f.contentWindow.location.replace('trainer.html')}catch(e){f.src='trainer.html?'+Date.now()}
    const r=$('#simres');if(r)r.innerHTML='';toast('Тренажёр очищен');
  },true)
};
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]');
  if(!el||el.disabled)return;
  const fn=ACT[el.dataset.act];
  if(fn)fn(el,e);
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='fin'&&PL&&PL.qs){
    const q=PL.qs[PL.i];q.st.val=t.value;
    const c=$('#pf [data-act=check]');if(c)c.disabled=!isReady(q);
  }else if(t.id==='dq'){UI.dq=t.value;$('#gl').innerHTML=dictList()}
});
document.addEventListener('change',e=>{
  const t=e.target,k=t.dataset&&t.dataset.chg;
  if(k==='role'){
    const u=DB.users.find(x=>x.id===t.dataset.id);if(!u)return;
    if(u.id===DB.session&&t.value!=='admin'){t.value='admin';return toast('Снять права с самого себя нельзя')}
    if(u.role==='admin'&&t.value!=='admin'&&DB.users.filter(x=>x.role==='admin').length<2){t.value='admin';return toast('Нужен хотя бы один администратор')}
    u.role=t.value;log('Роль '+u.login+': '+t.value);save();toast('Роль изменена');
  }else if(k==='import'&&t.files&&t.files[0]){importDB(t.files[0]);t.value=''}
});
document.addEventListener('keydown',e=>{
  const tg=e.target,tag=tg&&tg.tagName;
  if(e.key==='Escape'){
    if($('#sheet').classList.contains('open'))closeSheet();
    else if($('#simpage.sim-full'))toggleFull();
    return;
  }
  if(e.key==='Enter'&&tag==='INPUT'){
    if(tg.closest('#authform')){e.preventDefault();const b=$('#authform [data-act=auth-go]');if(b)b.click();return}
    if(tg.id==='npw'){e.preventDefault();const b=$('[data-act=adm-pw-ok]');if(b)b.click();return}
    if(tg.id==='fin'){e.preventDefault();doCheck();return}
  }
  if(!UI.R||UI.R.name!=='play'||!PL)return;
  if(e.key==='Enter'&&tag!=='BUTTON'&&tag!=='A'&&tag!=='INPUT'){
    const b=$('#pf [data-act=next]')||$('#pf [data-act=th-next]')||$('#pf [data-act=check]:not(:disabled)');
    if(b){e.preventDefault();b.click()}
  }
  if(PL.mode==='theory'&&tag!=='INPUT'&&tag!=='TEXTAREA'){
    if(e.key==='ArrowRight')thNext();else if(e.key==='ArrowLeft')thPrev();
  }
});

/* ---------- запуск ---------- */
async function boot(){
  applyPref();
  await initDB();
  hist=[location.hash||'#/'];
  const sp=$('#splash');
  let seen=false;try{seen=!!sessionStorage.getItem('r1c_sp')}catch(e){}
  if(sp){
    if(seen||calm())sp.remove();
    else{
      try{sessionStorage.setItem('r1c_sp','1')}catch(e){}
      const u=user();
      if(u){const hi=document.createElement('div');hi.className='hi';hi.textContent='Привет, '+u.name.trim().split(/\s+/)[0]+'!';$('.sp',sp).insertBefore(hi,$('.ln',sp))}
      setTimeout(()=>sp.remove(),2500);
    }
  }
  render();
}
boot();
})();
