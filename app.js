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
  up:'<path d="M12 20V8M6 13l6-6 6 6M5 3h14"/>',
  gamepad:'<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M8 10.5v4M6 12.5h4M16 11.5h.01M18.2 13.5h.01"/>',
  chat:'<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H6l-3 2v-6.5A7.5 7.5 0 1 1 20 11.5Z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/>',
  bell:'<path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
  trophy:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a4 4 0 0 0 4 4M17 6h3v2a4 4 0 0 1-4 4"/>',
  upload:'<path d="M12 16V4M7 9l5-5 5 5M4 16v4h16v-4"/>'
};
const ic=(n,cls='')=>`<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]||''}</svg>`;
const heartSvg='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/></svg>';

/* ---------- настройки оформления ---------- */
const PREF=Object.assign({mode:'system',acc:'yellow',paper:'grid',motion:'on',sound:true,emo:'🦉',avc:'#FFD800'},LS.get('r1c_prefs',{}));
const savePref=()=>LS.set('r1c_prefs',PREF);
const calm=()=>PREF.motion==='off'||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches);
function applyPref(){
  const h=document.documentElement;
  const dark=PREF.mode==='dark'||(PREF.mode==='system'&&matchMedia('(prefers-color-scheme:dark)').matches);
  h.dataset.mode=dark?'dark':'light'; h.dataset.acc=PREF.acc; h.dataset.paper=PREF.paper; /* стиль приложения управляется только R1CSkins */
  if(PREF.motion==='off')h.dataset.motion='off'; else delete h.dataset.motion;
  const m=$('meta[name=theme-color]'); if(m)m.content=dark?'#0E1017':'#F5F5EF';
  syncSimTheme();
}
try{matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>{if(PREF.mode==='system')applyPref()})}catch(e){}

/* ---------- база в браузере ---------- */
let DB=null;
const blankDB=()=>({v:2,users:[],session:null,logs:[],progress:{},stats:{},subs:[],checks:[],adminOpenAll:false,config:{}});
const save=()=>{LS.set('r1c_db',DB);try{window.R1CCloud&&R1CCloud.dirty()}catch(e){}};
function log(m){DB.logs.unshift({t:Date.now(),msg:m});if(DB.logs.length>300)DB.logs.length=300;save();try{window.R1CTrack&&R1CTrack.log(m)}catch(e){}}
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
const addXP=n=>{
  const s=STAT(),r0=rankOf(s.xp).i,t=today();
  s.xp+=n;s.xd=s.xd||{};s.xd[t]=(s.xd[t]||0)+n;
  const ks=Object.keys(s.xd).sort();while(ks.length>20)delete s.xd[ks.shift()];
  save();
  const r1=rankOf(s.xp).i;
  if(r1>r0)setTimeout(()=>rankUp(r1),500);
  checkBadges();checkWeeklyQuests();
};
function step(n=1){
  const s=STAT(),t=today();
  if(s.last!==t){s.streak=s.last===dayKey(Date.now()-864e5)?s.streak+1:1;s.last=t}
  s.days[t]=(s.days[t]||0)+n;
  const keys=Object.keys(s.days).sort();while(keys.length>45)delete s.days[keys.shift()];
  save();checkBadges();checkWeeklyQuests();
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
const UI={afterAuth:null,authWhy:'',track:LS.get('r1c_track','cfg'),dq:'',dg:'all',admTab:'over',admQuery:'',gameQ:'',gameCat:'Все',authTab:'in',R:null};
if(!TRACKS.some(t=>t.id===UI.track))UI.track='cfg';
const avatarContent=()=>user()&&user().avatar?`<img src="${esc(user().avatar)}" alt="">`:PREF.emo;
const ava=(sz='')=>`<span class="ava ${sz}" data-me style="--av:${PREF.avc}">${avatarContent()}</span>`;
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

/* ---------- меню: слева как во ВКонтакте на ПК, внизу как в Telegram на телефоне ---------- */
let navSig='';
const NAV=[{r:'sim',t:'Тренажёр',i:'monitor',paid:1},{r:'games',t:'Игры',i:'gamepad',paid:1},{r:'home',t:'Главная',i:'route'},{r:'dict',t:'Словарь',i:'book'},{r:'chat',t:'Чаты',i:'chat',login:1},{r:'me',t:'Профиль',i:'user'}];
const TAB_IX={sim:0,games:1,home:2,lesson:2,play:2,dict:3,chat:4,friends:4,notifications:4,me:5,auth:5,pay:5,user:5,admin:6};
/* красный счётчик, как у непрочитанных в Telegram */
function navBadge(r){
  if(!user()||r!=='games')return 0;
  try{const s=STAT();return s.qd===today()?0:questList().filter(q=>q.v<q.n).length}catch(e){return 0}
}
function chrome(R){
  const u=user(),s=STAT(),rk=rankOf(s.xp),guest=!u;
  const items=NAV.filter(x=>(!x.login||!!u)&&(!x.paid||hasSub()));
  if(isAdmin())items.push({r:'admin',t:'Админ',i:'shield'});
  const sideItems=items;
  const act=({home:'home',lesson:'home',play:'home',sim:'sim',games:'games',dict:'dict',rating:'rating',me:'me',auth:'me',pay:'me',user:'me',chat:'chat',friends:'chat',notifications:'chat',admin:'admin'})[R.name]||'home';
  const idx=Math.max(0,items.findIndex(x=>x.r===act));
  const href=r=>r==='home'?'#/':'#/'+r;
  const cell=(x,cls)=>`<a ${cls?`class="${cls}" `:''}href="${href(x.r)}" data-r="${x.r}"><span class="ti">${ic(x.i)}<b class="bd" hidden></b><span class="lkb">${ic('lock')}</span></span><span class="tl">${x.t}</span></a>`;
  const sig=sideItems.map(x=>x.r).join();
  const tb=$('#tabbar');
  if(sig!==navSig){navSig=sig;tb.innerHTML='<i class="tab-ind"></i>'+items.map(x=>cell(x)).join('')}
  tb.style.setProperty('--n',items.length);tb.style.setProperty('--i',idx);
  const sd=$('#side');
  if(sd.dataset.sig!==sig){
    sd.dataset.sig=sig;
    sd.innerHTML=`<a class="brand" href="#/" style="text-decoration:none;color:inherit"><span class="tile">1С</span>Квест</a><nav class="nav-list" id="navlist"><i class="nav-ind"></i>${sideItems.map(x=>cell(x,'nav-i')).join('')}</nav><div class="nav-sp"></div><div class="side-foot"></div>`;
  }
  $('#navlist').style.setProperty('--i',Math.max(0,sideItems.findIndex(x=>x.r===act)));
  $$('a[data-r]',tb).concat($$('a[data-r]',sd)).forEach(a=>{
    const r=a.dataset.r,n=navBadge(r),bd=$('.bd',a);
    a.classList.toggle('on',r===act);
    a.classList.toggle('lk',false);
    if(bd){bd.hidden=!n;if(n)bd.textContent=n>99?'99+':n}
  });
  $('.side-foot',sd).innerHTML=
    (guest?'':`<div class="row" style="gap:8px;margin-bottom:10px"><span class="pill flame">${ic('flame')}${streakNow()}</span><span class="pill">${ic('bolt')}${s.xp} XP</span></div>`)+
    (u?`<a class="me-card" href="#/me">${ava('sm')}<span><b>${esc(u.name)}</b><small>${esc(rk.name)}</small></span></a>`
      :`<a class="btn pri block" href="#/auth" style="text-decoration:none">Войти</a>`);
  $('#top').innerHTML=
    `<a class="brand" href="#/" style="text-decoration:none;color:inherit"><span class="tile">1С</span>Квест</a>`+
    `<div class="top-r"><button class="btn ico top-search" data-act="quick-search" aria-label="Поиск по сайту" title="Поиск">${ic('search')}</button>`+(guest?`<a class="pill login" href="#/auth" style="text-decoration:none;color:inherit">${ic('login')}Войти</a>`
      :`<span class="pill flame">${ic('flame')}${streakNow()}</span><span class="pill">${ic('bolt')}${s.xp}</span>`)+`</div>`;
}
/* подчёркивание под активной вкладкой, как у папок в Telegram */
function tabsInd(root){
  $$('.tabs-row',root||document).forEach(r=>{
    const on=$('button.on',r);if(!on)return;
    r.style.setProperty('--x',on.offsetLeft+'px');r.style.setProperty('--w',on.offsetWidth+'px');
  });
}
const refreshAva=()=>$$('.ava[data-me]').forEach(a=>{a.style.setProperty('--av',PREF.avc);a.innerHTML=avatarContent()});

/* ---------- главная ---------- */
function ringHTML(done,goal){
  const C=+(2*Math.PI*33).toFixed(1);
  return `<div class="ring" title="Шагов сегодня: ${done} из ${goal}"><svg viewBox="0 0 76 76"><circle class="bg" cx="38" cy="38" r="33"/><circle class="fg" cx="38" cy="38" r="33" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${(C*(1-done/goal)).toFixed(1)}"/></svg><span>${done}<small>из ${goal}</small></span></div>`;
}
function trackSeg(){
  const i=TRACKS.findIndex(t=>t.id===UI.track);
  return `<div class="seg2" id="trackseg" style="--n:${TRACKS.length};--i:${i}"><i class="thumb"></i>${TRACKS.map(t=>`<button data-act="track" data-t="${t.id}" class="${t.id===UI.track?'on':''}">${esc(t.title)}${(!user()||trackOpen(t.id))?'':' '+ic('lock')}</button>`).join('')}</div>`;
}
function unitsHTML(track){
  const tr=trackDef(track),guest=!user(),cur=guest?null:currentLesson();
  const related={
    l1:['l11'],l2:['l20'],l3:['l12'],l4:['l18','l19'],l5:['l19'],
    l6:['l20'],l7:['l19'],l8:['l20'],l9:['l17','l20'],l10:['l19']
  };
  const relatedTo=id=>Object.keys(related).filter(k=>related[k].includes(id));
  const linksFor=id=>{
    const ids=related[id]||relatedTo(id);
    if(!ids.length)return '';
    return `<div class="lr-related"><span>Код по теме:</span>${ids.map(rid=>{
      const x=byId(rid);return x?`<a href="#/lesson/${rid}">${esc(x.l.title)} ${ic('right')}</a>`:'';
    }).join('')}</div>`;
  };
  let h='';
  if(!guest&&!trackOpen(track))h+=`<div class="empty-note">${ic('lock')}<br>Этот раздел откроется после урока «${esc(byId(tr.after).l.title)}»</div>`;
  COURSE.forEach((u,ui)=>{
    if(u.track!==track)return;
    const bn=COURSE.filter(x=>x.track===track).indexOf(u)+1;
    const dn=guest?0:u.lessons.filter(l=>passed(l.id)).length;
    h+=`<section data-uc="${ui%8+1}"><div class="uh"><span class="ut">Блок ${bn}</span><div><h3>${esc(u.title)}</h3><small>${esc(u.desc)}</small></div><span class="cnt">${guest?u.lessons.length+' '+plural(u.lessons.length,'урок','урока','уроков'):dn+'/'+u.lessons.length}</span></div><ul class="ls">`;
    u.lessons.forEach(l=>{
      if(guest){
        h+=`<li class="lr"><span class="lnode">${ic('book')}</span><div class="lcard-wrap"><button class="lcard" data-act="go" data-to="#/lesson/${l.id}"><span><b>${esc(l.title)}</b><small>${esc(l.time)} · ${lessonPaywalled(l.id)?'по подписке':'прочитать бесплатно'}</small></span></button>${linksFor(l.id)}</div></li>`;return;
      }
      const st=lstate(l.id),open=unlocked(l.id),isCur=cur&&cur.l.id===l.id;
      const cls=!open?'lock':passed(l.id)?'done':isCur?'cur':'';
      const node=!open?ic('lock'):passed(l.id)?ic('check'):numOf(l.id);
      const n=l.test.length;
      h+=`<li class="lr ${cls}"><span class="lnode">${node}</span><div class="lcard-wrap"><button class="lcard" data-act="${open?'go':'locked'}" data-to="#/lesson/${l.id}" data-id="${l.id}"><span><b>${esc(l.title)}</b><small>${esc(l.time)} · ${n} ${plural(n,'вопрос','вопроса','вопросов')}</small></span>${open?(lessonPaywalled(l.id)?`<span class="chip draft">Подписка</span>`:`<span class="chip ${st.cls}">${st.label}</span>`):''}</button>${linksFor(l.id)}</div></li>`;
    });
    h+='</ul></section>';
  });
  return h;
}
function guestHome(){
  const nq=LESSONS.reduce((a,x)=>a+x.l.test.length,0);
  return `<section class="g-hero"><div class="g-copy"><h1 class="h-lg">Учись 1С так, как работают в 1С</h1>
    <p>${LESSONS.length} ${plural(LESSONS.length,'урок','урока','уроков')}, ${nq} вопросов и тренажёр, похожий на настоящую программу. Теорию можно читать без входа; тесты, тренажёр и игры доступны после входа.</p>
    <div class="row" style="gap:10px;flex-wrap:wrap"><button class="btn pri" data-act="authgate" data-to="#/" data-tab="up">Создать профиль</button><button class="btn ghost" data-act="authgate" data-to="#/" data-tab="in">Войти</button></div></div>
    <div class="g-lock" aria-hidden="true"><span class="tile">1С</span><i>${ic('lock')}</i></div></section>
  <div class="g-units"><div>${trackSeg()}</div><div id="units">${unitsHTML(UI.track)}</div></div>`;
}
function weekActivityHTML(){
  const days=STAT().days||{},names=['Вс','Пн','Вт','Ср','Чт','Пт','Сб'],items=[];
  for(let i=6;i>=0;i--){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-i);const key=dayKey(d.getTime());items.push({key,n:names[d.getDay()],v:days[key]||0,today:i===0})}
  const max=Math.max(1,...items.map(x=>x.v));
  return `<section class="week-card card"><div class="row between"><div><b>Твоя неделя</b><div class="mut sm">Учебные шаги за последние 7 дней</div></div><span class="chip">${items.reduce((a,x)=>a+x.v,0)} шагов</span></div><div class="week-bars">${items.map(x=>`<div class="week-day" title="${x.v} шагов"><div class="week-track"><i style="height:${x.v?Math.max(8,Math.round(x.v/max*100)):3}%"></i></div><b>${x.n}</b><small>${x.v||'·'}</small></div>`).join('')}</div></section>`;
}
/* 2 — карта профессионального маршрута с реальным прогрессом по урокам */
function academyView(){
 const completed=doneCount(),total=LESSONS.length,pct=Math.round(completed/Math.max(1,total)*100),next=currentLesson();
 const blocks=TRACKS.map((tr,i)=>{
  const list=trackLessons(tr.id),done=list.filter(x=>passed(x.l.id)).length,pc=Math.round(done/Math.max(1,list.length)*100),open=trackOpen(tr.id);
  return '<article class="path-stage '+(open?'open':'locked')+'"><div class="path-stage-top"><span class="path-number">'+(i+1)+'</span><span class="chip '+(done===list.length?'done':open?'':'draft')+'">'+(done===list.length?'Этап пройден':open?'Доступен':'Закрыт')+'</span></div><h2>'+esc(tr.title)+'</h2><p class="mut sm">'+esc(tr.sub||'')+'</p><div class="path-progress"><i style="width:'+pc+'%"></i></div><div class="row between"><small>'+done+' из '+list.length+' уроков</small><b>'+pc+'%</b></div><div class="path-lessons">'+list.map(x=>'<a class="path-lesson '+(passed(x.l.id)?'done':'')+'" href="'+(unlocked(x.l.id)?'#/lesson/'+encodeURIComponent(x.l.id):'#')+'" '+(!unlocked(x.l.id)?'data-act="locked" data-id="'+esc(x.l.id)+'"':'')+'><span>'+(passed(x.l.id)?'✓':unlocked(x.l.id)?'○':'🔒')+'</span><span>'+esc(x.l.title)+'</span><small>'+esc(x.l.time)+'</small></a>').join('')+'</div></article>';
 }).join('');
 return '<a class="back" href="#/">← Главная</a><section class="academy-hero"><span class="chip">ТВОЙ ПУТЬ В 1С</span><h1>От новичка до разработчика</h1><p>Не просто список уроков — твоя карта развития. Каждый закрытый урок открывает следующий шаг.</p><div class="academy-total"><b>'+completed+' / '+total+'</b><span>уроков завершено</span><div class="path-progress"><i style="width:'+pct+'%"></i></div><strong>'+pct+'%</strong></div>'+(next?'<a class="btn pri" href="#/lesson/'+encodeURIComponent(next.l.id)+'">Продолжить: '+esc(next.l.title)+'</a>':'<a class="btn pri" href="#/games">Проверить навыки в играх</a>')+'</section><div class="path-road">'+blocks+'</div>';
}

/* 3 — короткий персональный план на сегодня */
function todayPlanHTML(){
 const next=currentLesson(),weak=LESSONS.filter(x=>getP(x.l.id).tries>0&&!passed(x.l.id)).sort((x,y)=>(getP(y.l.id).tries||0)-(getP(x.l.id).tries||0))[0];
 const steps=[{e:'📘',t:next?'Продолжи обучение':'Повтори курс',d:next?next.l.title:'Все уроки пройдены',href:next?'#/lesson/'+encodeURIComponent(next.l.id):'#/academy',done:!next},{e:'🧠',t:'Закрепи сложную тему',d:weak?weak.l.title:'Повтори любой пройденный урок',href:weak?'#/lesson/'+encodeURIComponent(weak.l.id):'#/academy',done:false},{e:'🎮',t:'Проверь себя в игре',d:'Короткий игровой раунд',href:'#/games',done:gamesToday()>0}];
 return '<section class="today-plan card"><div class="row between"><div><span class="chip">ПЕРСОНАЛЬНЫЙ МАРШРУТ</span><h2>Три шага на сегодня</h2><p class="mut sm">Небольшой план, чтобы двигаться вперёд без перегруза.</p></div><span class="plan-count">'+steps.filter(x=>x.done).length+'/3</span></div><div class="today-steps">'+steps.map((x,i)=>'<a class="today-step '+(x.done?'done':'')+'" href="'+x.href+'"><span class="today-step-n">'+(x.done?'✓':i+1)+'</span><span><b>'+x.t+'</b><small>'+esc(x.d)+'</small></span><span class="today-step-go">›</span></a>').join('')+'</div></section>';
}

function homeView(){
  if(!user())return guestHome();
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
  return `<div class="greet"><div><h1 class="h-lg">${hello}${nm?', '+esc(nm):''}!</h1><p>${sub}</p></div>${ringHTML(done,goal)}</div>${learningShortcuts()}${todayPlanHTML()}${isAdmin()?`<div class="card" style="margin:12px 0"><div class="row between" style="gap:12px;flex-wrap:wrap"><div><b>Материалы для ИИ</b><div class="mut sm">Загрузи документ и подготовь черновик теста.</div></div>${aiUploadButton('Загрузить файл')}</div></div>`:''}
  <div class="home-grid">
    <div class="hg-cont">${contCard}</div>
    <div class="hg-side"><div class="facts">
      <div class="fact"><b>${sk}</b><span>${plural(sk,'день','дня','дней')} подряд</span></div>
      <div class="fact"><b>${s.xp}</b><span>${esc(rk.name)}</span></div>
      <div class="fact"><b>${doneCount()}/${LESSONS.length}</b><span>уроков сдано</span></div>
    </div>${weekActivityHTML()}${questsHTML()}${weeklyQuestsHTML()}<div class="home-actions"><a class="btn ghost block" href="#/academy">🧭 Моя траектория обучения</a><a class="btn ghost block" href="#/review">🧠 Разбор ошибок · ${mistakeStore().filter(x=>!x.reviewed).length}</a></div></div>
    <div class="hg-units"><div style="margin-top:24px">${trackSeg()}</div><div id="units">${unitsHTML(UI.track)}</div>${u?'':`<div class="card guest-note"><div style="flex:1"><b>Ты не вошёл</b><p class="mut sm">Прогресс хранится только в этом браузере. Создай профиль, чтобы он не потерялся.</p></div><a class="btn sm pri" href="#/auth" style="text-decoration:none">Создать</a></div>`}</div>
  </div>`;
}

/* ---------- личные инструменты обучения ---------- */
function learnStore(){
  const u=user();return 'r1c_learn_'+(u&&u.id||'guest');
}
function learnRead(){
  try{return JSON.parse(localStorage.getItem(learnStore())||'{}')||{}}catch(e){return {}}
}
function learnWrite(v){try{localStorage.setItem(learnStore(),JSON.stringify(v));return true}catch(e){return false}}
function lessonFav(id){const d=learnRead();return Array.isArray(d.fav)?d.fav.includes(id):false}
function toggleLessonFav(id){
  const d=learnRead();d.fav=Array.isArray(d.fav)?d.fav:[];
  d.fav=d.fav.includes(id)?d.fav.filter(x=>x!==id):[...d.fav,id];
  learnWrite(d);render({quiet:true});toast(d.fav.includes(id)?'Урок добавлен в избранное':'Урок удалён из избранного');
}
function saveLessonNote(id){
  const d=learnRead();d.notes=d.notes&&typeof d.notes==='object'?d.notes:{};
  d.notes[id]=($('#lesson-note')?.value||'').slice(0,4000);
  learnWrite(d);toast('Заметка сохранена на этом устройстве');
}
function rememberLesson(id){
  const d=learnRead();d.recent=Array.isArray(d.recent)?d.recent:[];
  d.recent=[id,...d.recent.filter(x=>x!==id)].slice(0,5);learnWrite(d);
}
function learningShortcuts(){
  const d=learnRead(),fav=(d.fav||[]).map(byId).filter(Boolean).slice(0,4),recent=(d.recent||[]).map(byId).filter(Boolean).slice(0,4);
  const section=(name,arr,empty)=>`<div class="learn-mini"><div class="row between"><b>${name}</b><span class="mut sm">${arr.length}</span></div>${arr.length?arr.map(x=>`<a class="learn-link" href="#/lesson/${encodeURIComponent(x.l.id)}"><span>${esc(x.l.title)}</span>${ic('right')}</a>`).join(''):`<p class="mut sm">${empty}</p>`}</div>`;
  return `<section class="learn-tools card"><div class="row between"><div><b>Мои материалы</b><p class="mut sm">Быстрый доступ к важным урокам</p></div><span class="chip">Личное</span></div><div class="learn-tools-grid">${section('Избранное',fav,'Пока нет сохранённых уроков.')}${section('Недавно открывал',recent,'Открытые уроки появятся здесь.')}</div></section>`;
}
/* ---------- обзор урока ---------- */
function lessonView(id){
  const x=byId(id);if(!x)return notFound();
  const {l,u}=x;
  if(user())rememberLesson(id);
  if(!user()){
    if(lessonPaywalled(id))return paywall('Урок «'+l.title+'» открывается по подписке. '+freeTxt()+' Чтобы оформить подписку, нужен профиль.');
    return `<a class="back" href="#/">${ic('left')}К курсу</a>
      <div class="lh"><span class="chip">${esc(u.title)} · Бесплатный обзор</span><h1>${esc(l.title)}</h1>
      <div class="meta"><span class="chip">${esc(l.time)}</span><span class="chip">${l.cards.length} ${plural(l.cards.length,'карточка','карточки','карточек')}</span></div></div>
      ${l.simple?`<div class="note" style="margin-bottom:16px">${ic('bulb')}<div><b>Простыми словами</b><p>${inl(l.simple)}</p></div></div>`:''}
      <div class="lesson-preview">${l.cards.map((c,i)=>`<article class="card edge"><span class="chip">${i+1} / ${l.cards.length}</span><h2>${esc(c.t)}</h2>${c.x?`<div class="rich">${inl(c.x)}</div>`:''}${c.code?codeBlock(c.code):''}${c.x2?`<div class="rich">${inl(c.x2)}</div>`:''}${c.s?`<div class="note">${ic('bulb')}<div><b>Проще запомнить</b><p>${inl(c.s)}</p></div></div>`:''}</article>`).join('')}</div>
      <div class="card guest-note"><div style="flex:1"><b>Хочешь пройти тест или практику?</b><p class="mut sm">Создай бесплатный профиль — откроются тесты, тренажёр и игры.</p></div><a class="btn pri" href="#/auth" style="text-decoration:none">Войти или зарегистрироваться</a></div>`;
  }
  if(!unlocked(id))return `<a class="back" href="#/">${ic('left')}К курсу</a><div class="empty-note">${ic('lock')}<br><br><b>${esc(l.title)}</b><br>${esc(lockReason(id))}</div>`;
  if(lessonPaywalled(id))return paywall('Урок «'+l.title+'» открывается по подписке. '+freeTxt());
  const p=getP(id),st=lstate(id),adm=isAdmin();
  const canTest=p.theory||adm,canTask=p.pass||adm;
  const nq=l.test.length;
  const stamp=p.pass?`<span class="stamp sm">${p.task?'Закрыт':'Проведён'}</span>`:'';
  const stp=(cls,icon,title,desc,btn)=>`<div class="card step ${cls}"><span class="sn">${ic(icon)}</span><div style="min-width:0"><h3>${title}</h3><p>${desc}</p></div>${btn}</div>`;
  return `<a class="back" href="#/">${ic('left')}К курсу</a>
  <div class="lh"><div class="row between" style="align-items:flex-start"><span class="chip ${st.cls}">${esc(u.title)} · ${st.label}</span>${stamp}</div>
    <h1>${esc(l.title)}</h1>
    <div class="meta"><span class="chip">${esc(l.time)}</span><span class="chip">${l.cards.length} ${plural(l.cards.length,'карточка','карточки','карточек')}</span><span class="chip">${nq} ${plural(nq,'вопрос','вопроса','вопросов')}</span></div></div>
  <div class="row lesson-tools-actions"><button class="btn sm ${lessonFav(id)?'pri':'ghost'}" data-act="lesson-fav" data-id="${esc(id)}">${ic('star')}${lessonFav(id)?'В избранном':'В избранное'}</button><span class="mut sm">Личные инструменты</span></div>
  ${l.simple?`<div class="note" style="margin-bottom:16px">${ic('bulb')}<div><b>Простыми словами</b><p>${inl(l.simple)}</p></div></div>`:''}
  <div class="card lesson-note-card"><div class="row between"><b>Моя заметка к уроку</b><span class="mut sm">Только на этом устройстве</span></div><textarea id="lesson-note" class="inp" rows="3" maxlength="4000" placeholder="Запиши важную мысль, вопрос или то, что нужно повторить…">${esc((learnRead().notes||{})[id]||'')}</textarea><button class="btn sm pri" data-act="lesson-note-save" data-id="${esc(id)}">Сохранить заметку</button></div>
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

/* ---------- подписка ---------- */
/* Цену, срок подписки и начало пробного периода решает сервер (таблица); тут только показываем и закрываем разделы.
   Закрытие включается в config.js: pay:true. Пока pay:false — сайт полностью бесплатный, но блоки и таймеры уже видны. */
const PAYC=()=>window.R1C_CFG||{};
const CL=()=>window.R1CCloud&&typeof R1CCloud.sub==='function'?R1CCloud:null;   /* страховка: файл cloud.js мог остаться старым */
const payOn=()=>!!PAYC().pay&&!!(CL()&&R1CCloud.on);
const subInfo=()=>CL()?R1CCloud.sub():{active:false,until:0,left:0,plan:'',pay:false,plans:null,off:0,trial:0,trialDays:0,trialLeft:0,trialActive:false};
const FREE_N=()=>{const n=PAYC().freeLessons;return typeof n==='number'?n:3};
const TRIAL_N=()=>{const n=PAYC().trialDays;return typeof n==='number'?n:3};
/* пробный период: время начала берём с сервера (аккаунт в таблице), без облака — по дате создания профиля на этом устройстве */
function trialInfo(){
  const si=subInfo(),u=user();
  if(si.known){          /* сервер уже ответил: верим ему (там может быть и «без пробного периода») */
    if(!si.trial)return {end:0,left:0,active:false,days:0,off:0};
    return {end:si.trial,left:si.trialLeft,active:si.trialActive,days:si.trialDays||TRIAL_N(),off:si.off||0};
  }
  const d=TRIAL_N();
  if(!u||!d||!u.created)return {end:0,left:0,active:false,days:d,off:0};
  const end=u.created+d*864e5,left=Math.max(0,end-Date.now());
  return {end,left,active:left>0,days:d,off:0};
}
/* что с доступом сейчас: sub — подписка идёт, trial — пробный период, ended — всё закончилось, none — нет данных */
function accessState(){
  const u=user();
  if(!u)return {k:'none'};
  if(u.role==='admin'||DB.adminOpenAll)return {k:'admin'};
  const si=subInfo();
  if(si.active)return {k:'sub',end:si.until,left:si.left,off:si.off||0,plan:si.plan};
  const t=trialInfo();
  if(t.active)return {k:'trial',end:t.end,left:t.left,off:t.off,days:t.days};
  return {k:'ended',wasSub:!!si.until,end:si.until||t.end};
}
const hasSub=()=>{const k=accessState().k;return k==='sub'||k==='trial'||k==='admin'};
const lessonFree=id=>LESSONS.findIndex(x=>x.l.id===id)<FREE_N();
const freeTxt=()=>{const n=FREE_N();return n>0?'Бесплатно: '+n+' '+plural(n,'урок','урока','уроков')+' в начале курса.':'Бесплатных уроков нет.'};
const lessonPaywalled=id=>payOn()&&!hasSub()&&!lessonFree(id);
const simPaywalled=()=>payOn()&&!hasSub()&&PAYC().gateSim!==false;
const gamesPaywalled=()=>payOn()&&!hasSub()&&!!PAYC().gateGames;
const PLAN_DEF={day:{days:1,rub:1,title:'1 день'},half:{days:15,rub:15,title:'15 дней'},month:{days:30,rub:30,title:'30 дней'}};
const planList=()=>{const pl=subInfo().plans||PLAN_DEF;return Object.keys(PLAN_DEF).filter(k=>pl[k]).map(k=>Object.assign({k},pl[k]))};
const rub=n=>String(n).replace('.',',')+' ₽';
function fmtUntil(ms){
  try{return new Date(ms).toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}catch(e){return new Date(ms).toISOString().slice(0,16)}
}
function leftText(ms){
  const m=Math.max(0,Math.floor(ms/60000)),d=Math.floor(m/1440),h=Math.floor(m%1440/60);
  if(d>=1)return d+' '+plural(d,'день','дня','дней')+(h?' '+h+' ч':'');
  return h>=1?h+' ч '+(m%60)+' мин':(m%60)+' мин';
}
/* живой таймер: элементы с data-end обновляются раз в 20 секунд; на нуле страница перерисуется сама */
function timerSpan(st){return `<span class="tmr" data-end="${st.end}" data-off="${st.off||0}">${esc(leftText(st.left))}</span>`}
let tmrIv=0;
function tickTimers(){
  const els=document.querySelectorAll('.tmr[data-end]');
  if(!els.length)return;
  let over=false;
  els.forEach(e=>{
    const left=(+e.dataset.end)-(Date.now()+(+e.dataset.off||0));
    if(left<=0){over=true;return}
    const t=leftText(left);if(e.textContent!==t)e.textContent=t;
  });
  if(over)try{window.dispatchEvent(new CustomEvent('r1c-sub'))}catch(e){}
}
function startTimers(){if(!tmrIv)tmrIv=setInterval(tickTimers,20000)}
/* заголовок платной стены зависит от того, что закончилось */
function wallTitle(){
  const s=accessState();
  return s.k==='ended'?(s.wasSub?'Подписка закончилась':'Пробный период закончился'):'Нужна подписка';
}
function paywall(what){
  return `<a class="back" href="#/">${ic('left')}К курсу</a>
  <div class="card edge paywall">${ic('lock')}<h2>${wallTitle()}</h2><p class="mut">${esc(what)}</p>
  <div class="paywall-pl">${planList().map(p=>`<span class="chip">${esc(p.title)} — ${rub(p.rub)}</span>`).join('')}</div>
  <a class="btn pri block" href="#/pay" style="text-decoration:none">Выбрать подписку</a></div>`;
}
/* ссылки на условия оплаты и реквизиты: их требуют платёжные сервисы, и они нужны людям перед оплатой */
const LEGAL_ON={home:1,pay:1,me:1,auth:1};
const legalLinks=()=>`<p class="legal-links"><a href="#/pay">Тарифы</a><span aria-hidden="true">·</span><a href="terms.html">Условия оплаты и оферта</a><span aria-hidden="true">·</span><a href="contacts.html">Контакты и реквизиты</a></p>`;
const PAY_ERR={paycfg:'Оплата ещё не подключена. Напиши владельцу сайта.',auth:'Сессия истекла. Выйди из профиля и войди снова.',net:'Нет связи. Проверь интернет и повтори.',rate:'Слишком много попыток. Подожди минуту.',ret:'В настройках оплаты неверный адрес сайта. Напиши владельцу.',pay:'Платёжный сервис не ответил. Попробуй чуть позже.',plan:'Такого тарифа нет.',bad:'Заказ не найден.'};
/* строка состояния: «Пробный период — осталось …», «Подписка активна — осталось …», «Подписка закончилась» */
function stateLine(st){
  if(st.k==='sub')return {cls:'ok',t:'Подписка активна',d:`До ${esc(fmtUntil(st.end))} · осталось ${timerSpan(st)}`};
  if(st.k==='trial')return {cls:'trial',t:'Пробный период',d:`Осталось ${timerSpan(st)} из ${st.days} ${plural(st.days,'дня','дней','дней')}`};
  if(st.k==='ended')return {cls:'end',t:st.wasSub?'Подписка закончилась':'Пробный период закончился',d:st.wasSub?`Закончилась ${esc(fmtUntil(st.end))}`:'Чтобы учиться дальше, оформи подписку'};
  return null;
}
/* карточка наверху главной */
function subBanner(){
  const st=accessState(),ln=stateLine(st);
  if(!ln)return '';
  const pct=st.k==='trial'&&st.days?Math.max(2,Math.min(100,Math.round(st.left/(st.days*864e5)*100))):st.k==='sub'?Math.max(2,Math.min(100,Math.round(st.left/((subInfo().plans&&subInfo().plans[st.plan]?subInfo().plans[st.plan].days:30)*864e5)*100))):0;
  const note=payOn()?'':'<div class="sub-note">Пока сайт полностью бесплатный. Закрытие по подписке включится позже.</div>';
  return `<a class="card subban ${ln.cls}" href="#/pay"><div class="subban-in"><div><b>${ln.t}</b><div class="sub-d">${ln.d}</div></div><span class="btn sm ${st.k==='ended'?'pri':''}">${st.k==='sub'?'Продлить':st.k==='trial'?'Подписка':'Оформить'}</span></div>${pct?`<div class="subbar"><i style="width:${pct}%"></i></div>`:''}${note}</a>`;
}
/* карточка в профиле */
function subCard(){
  const u=user();if(!u)return '';
  const st=accessState();
  if(st.k==='admin')return `<div class="card"><b>Подписка</b><div class="mut sm">Администратор: доступ открыт всегда.</div></div>`;
  const ln=stateLine(st);if(!ln)return '';
  return `<div class="card subcard ${ln.cls}"><div class="row between" style="gap:12px"><div><b>${ln.t}</b><div class="mut sm">${ln.d}</div>${payOn()?'':'<div class="mut sm" style="margin-top:4px">Пока всё бесплатно, закрытие включится позже.</div>'}</div><a class="btn sm ${st.k==='sub'?'':'pri'}" href="#/pay" style="text-decoration:none">${st.k==='sub'?'Продлить':'Подписка'}</a></div></div>`;
}
function payView(R){
  const C=CL(),s=subInfo(),st=accessState(),ln=stateLine(st),u=user();
  const live=!!(C&&C.on);                   /* облако подключено — оплата возможна */
  const pl=planList();
  const buy=p=>!u?`<a class="btn pri sm" href="#/auth" style="text-decoration:none">Войти</a>`
    :live?`<button class="btn pri sm" data-act="pay-buy" data-plan="${p.k}">${st.k==='sub'?'Продлить':'Оплатить'}</button>`
    :`<button class="btn sm" disabled>Скоро</button>`;
  return `<a class="back" href="#/${u?'me':''}">${ic('left')}${u?'Профиль':'На главную'}</a>
  <div class="stack" style="gap:16px">
    <div><h1 style="margin:0 0 6px">Подписка</h1><p class="mut" style="margin:0">${esc(freeTxt())} ${TRIAL_N()>0?`Новым пользователям — пробный период ${TRIAL_N()} ${plural(TRIAL_N(),'день','дня','дней')} с полным доступом. `:''}Потом уроки, тренажёр и тесты открываются по подписке.</p></div>
    ${ln?`<div class="card edge subcard ${ln.cls}"><b>${ln.t}</b><div class="mut sm" style="margin-top:4px" id="paystate">${ln.d}</div></div>`
       :`<div class="card edge"><b>Пробный период</b><div class="mut sm" style="margin-top:4px">Войди или создай профиль — пробный период включится сам.</div></div>`}
    ${live?'':'<div class="card"><b>Оплата подключается</b><div class="mut sm" style="margin-top:4px">Кнопки оплаты заработают, как только платёжный сервис подтвердит подключение. Сейчас сайт полностью бесплатный.</div></div>'}
    <div id="paybox"></div>
    <div class="plans">${pl.map(p=>`<div class="card plan"><div><div class="plan-t">${esc(p.title)}</div><div class="mut sm">${st.k==='sub'?'добавится к текущему сроку':'полный доступ'}</div></div>
      <div class="plan-r"><span class="plan-p">${rub(p.rub)}</span>${buy(p)}</div></div>`).join('')}</div>
    <p class="mut sm" style="margin:0">Оплата проходит на защищённой странице платёжного сервиса ЮKassa — карта или СБП. Сайт данные карты не видит. Автосписаний нет: подписка просто заканчивается в конце срока. Подробнее — в <a href="terms.html">условиях оплаты</a>.</p>
  </div>`;
}
let payTimer=0;
function payWatch(order){
  clearTimeout(payTimer);
  const say=(cls,h)=>{const b=$('#paybox');if(b)b.innerHTML=`<div class="paymsg ${cls}">${h}</div>`};
  const fin=()=>{try{history.replaceState(null,'',location.pathname+location.search+'#/pay')}catch(e){}};
  let n=0;
  say('wait','<span class="spin"></span><span>Проверяем оплату…</span>');
  const step=async()=>{
    if(UI.R.name!=='pay'||UI.R.q.get('o')!==order)return;
    const r=await R1CCloud.check(order);
    if(UI.R.name!=='pay'||UI.R.q.get('o')!==order)return;
    if(r.ok&&r.status==='paid'){fin();toast('Оплата прошла');UI.R=parse();render({quiet:true});setTimeout(()=>say('ok',`Оплата прошла. Подписка активна до ${esc(fmtUntil(subInfo().until))}.`),50);return}
    if(r.ok&&(r.status==='canceled'||r.status==='expired')){fin();say('bad','Платёж отменён или не завершён. Деньги не списаны. Можно выбрать тариф и попробовать снова.');return}
    if(r.ok&&r.status==='mismatch'){fin();say('bad','Платёж не прошёл проверку, подписка не выдана. Напиши владельцу сайта — разберёмся.');return}
    if(!r.ok&&r.error==='auth'){say('bad','Нужно войти заново, чтобы подтвердить оплату. Выйди из профиля и войди снова — подписка включится сама.');return}
    if(++n>=40){say('wait',`Банк ещё подтверждает платёж. Подписка включится сама, как только он придёт (обычно до пары минут). <button class="btn sm" data-act="pay-recheck" data-o="${esc(order)}">Проверить ещё раз</button>`);return}
    payTimer=setTimeout(step,r&&r.error==='rate'?8000:3000);
  };
  step();
}
/* ---------- профиль ---------- */
const EMOS=['🦉','🦊','🐼','🐯','🦄','🐙','🚀','⚡','🎧','🧠','🔥','🌵'];
const AVCS=['#FFD800','#F0644A','#4A6DF0','#2FA77A','#8566E8','#F29A2E','#2AA3BE','#E0507F'];
const ACCS=[['yellow','#FFD800','Жёлтый'],['pink','#FF4F9A','Розовый'],['teal','#00B8D4','Бирюзовый'],['blue','#3B5BFF','Синий'],['red','#E5372B','Красный'],['green','#1FA971','Зелёный'],['violet','#7C5CFF','Фиолетовый']];
const PAPERS=[['aurora','Аврора'],['grid','Клетка'],['ruled','Линейка'],['dots','Точки'],['plain','Чисто']];
function cloudLine(){
  const u=user(),C=window.R1CCloud;
  if(!C||!C.on||!u||!u.cloud)return '';
  const st=C.status();
  return `<div class="opt-row"><div><b>Облако</b><div class="mut sm" id="cloudst">${!st.token?'Сессия истекла — выйди и войди снова':st.dirty?'Есть изменения, сохраняются…':'Всё сохранено в таблице'}</div></div><button class="btn sm" data-act="cloud-sync">Сохранить сейчас</button></div>`;
}
function meView(){
  const u=user(),s=STAT(),rk=rankOf(s.xp),sk=streakNow();
  const mi=Math.max(0,['light','dark','system'].indexOf(PREF.mode));
  const adm=u&&u.role==='admin';
  return `<div class="stack" style="gap:18px">
  <div class="pf-top">${ava('xl')}<div><h1>${u?esc(u.name):'Гость'}</h1><div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><span class="chip done">${esc(rk.name)}</span>${adm?'<span class="chip">Администратор</span>':''}${u?'':'<span class="chip draft">Без профиля</span>'}</div></div></div>
  ${u?`<div class="card"><div class="lbl">Фото профиля</div><div class="row" style="gap:12px;flex-wrap:wrap;align-items:center">${ava('md')}<label class="btn sm" for="avatar-file">Загрузить с устройства</label>${u.avatar?'<button class="btn sm ghost" data-act="avatar-clear">Удалить фото</button>':''}<input id="avatar-file" type="file" accept="image/jpeg,image/png,image/webp" data-chg="avatar" hidden></div><p class="mut sm" style="margin-top:8px">JPG, PNG или WebP. Изображение хранится только в этом браузере.</p></div>`:''}
  <div class="card"><div class="row between"><b>${s.xp} XP</b><span class="mut sm">${rk.next?`до «${esc(rk.nextName)}» ещё ${rk.next-s.xp}`:'высший ранг'}</span></div><div class="bar" style="margin-top:10px"><i data-w="${rk.pct}"></i></div></div>
  <div class="facts" style="margin-top:0"><div class="fact"><b>${sk}</b><span>${plural(sk,'день','дня','дней')} подряд</span></div><div class="fact"><b>${LESSONS.filter(x=>getP(x.l.id).task).length}</b><span>практик</span></div><div class="fact"><b>${doneCount()}/${LESSONS.length}</b><span>уроков сдано</span></div></div>
  ${subCard()}
  ${adm?`<div class="card"><h3>Материалы для ИИ</h3><p class="mut sm">Загрузка PDF, DOCX и TXT для подготовки учебных материалов.</p>${aiUploadButton('Загрузить документ')}</div>`:''}
  ${badgesHTML()}
  ${window.R1CSkins?R1CSkins.panel():''}
    <div class="card"><div class="lbl">Тема</div>
      <div class="seg2" id="modeseg" style="--n:3;--i:${mi}"><i class="thumb"></i><button data-act="mode" data-k="light" class="${PREF.mode==='light'?'on':''}">Светлая</button><button data-act="mode" data-k="dark" class="${PREF.mode==='dark'?'on':''}">Тёмная</button><button data-act="mode" data-k="system" class="${PREF.mode==='system'?'on':''}">Системная</button></div>
      <div class="lbl">Акцент</div>
      <div class="swatches" id="accs">${ACCS.map(a=>`<button class="sw-c ${PREF.acc===a[0]?'on':''}" style="background:${a[1]}" data-act="acc" data-k="${a[0]}" aria-label="${a[2]}"></button>`).join('')}</div>
      <div class="lbl">Фон</div>
      <div class="paper-ch" id="papers">${PAPERS.map(p=>`<button data-p="${p[0]}" data-act="paper" data-k="${p[0]}" class="${PREF.paper===p[0]?'on':''}">${p[1]}</button>`).join('')}</div>
      <div class="opt-row"><div><b>Анимации</b><div class="mut sm">Выключи, если телефон тормозит</div></div><button class="sw ${PREF.motion!=='off'?'on':''}" data-act="motion" role="switch" aria-checked="${PREF.motion!=='off'}" aria-label="Анимации"></button></div>
      <div class="opt-row"><div><b>Звук заставки</b><div class="mut sm">«Та-дам» при входе в профиль</div></div><button class="sw ${PREF.sound!==false?'on':''}" data-act="sound" role="switch" aria-checked="${PREF.sound!==false}" aria-label="Звук заставки"></button></div>
    </div>
    <div class="card"><div class="lbl">Аватар</div>
      <div class="emos" id="emos">${EMOS.map(e=>`<button class="emo ${PREF.emo===e?'on':''}" data-act="emo" data-k="${e}">${e}</button>`).join('')}</div>
      <div class="swatches" id="avcs">${AVCS.map(c=>`<button class="sw-c ${PREF.avc===c?'on':''}" style="background:${c}" data-act="avc" data-k="${c}" aria-label="Цвет ${c}"></button>`).join('')}</div>
    </div>
    <div class="card"><div class="lbl">Аккаунт</div>
      ${u?`<div class="fld"><label for="nm">Как к тебе обращаться</label><input class="inp" id="nm" value="${esc(u.name)}" maxlength="30"></div>
      <button class="btn sm" data-act="rename" style="align-self:flex-start">Сохранить имя</button>
      <div class="fld"><label for="bio">О себе</label><textarea class="inp" id="bio" maxlength="120" rows="3" placeholder="Коротко расскажи о себе">${esc(u.bio||'')}</textarea></div>
      <button class="btn sm" data-act="bio-save" style="align-self:flex-start">Сохранить описание</button>
      ${cloudLine()}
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
  ${window.R1CCloud&&R1CCloud.on?'<p class="mut sm" style="margin:2px 0 0">Профиль и прогресс хранятся в таблице сайта, поэтому войти можно с любого устройства. Пароль в таблицу не попадает — там только его необратимый отпечаток. Для статистики записываются время входа и просмотренные страницы.</p>':(window.R1CTrack&&R1CTrack.on?'<p class="mut sm" style="margin:2px 0 0">Для статистики сайта сохраняются логин, имя, время входа и просмотренные страницы. Пароль никуда не отправляется.</p>':'')}
`;
}
function authView(){
  const i=UI.authTab==='in'?0:1;
  return `<div class="auth"><h1 id="authh">${i?'Новый профиль':'С возвращением'}</h1><p class="mut" style="margin-bottom:18px">Профиль хранит прогресс, серию и ранг.</p>${UI.authWhy?`<div class="msg gate" role="status">${ic('lock')}<span>${esc(UI.authWhy)}</span></div>`:''}
  <div class="seg2" id="authseg" style="--n:2;--i:${i}"><i class="thumb"></i><button data-act="auth-tab" data-k="in" class="${i?'':'on'}">Вход</button><button data-act="auth-tab" data-k="up" class="${i?'on':''}">Регистрация</button></div>
  <div class="card edge" id="authform">${authForm(UI.authTab)}</div></div>`;
}
function afterAuthGo(){const to=UI.afterAuth&&UI.afterAuth!=='#/auth'?UI.afterAuth:'#/';UI.afterAuth=null;UI.authWhy='';go(to)}
const CLOUD_ERR={
  exists:'Такой логин уже занят. Придумай другой.',
  reserved:'Этот логин зарезервирован. Придумай другой.',
  login:'Логин — от 3 до 30 символов: буквы, цифры, точка, дефис, подчёркивание (не с дефиса и не с точки).',
  bad:'Неверный логин или пароль.',
  locked:'Слишком много неудачных попыток. Подожди 10 минут и попробуй снова.',
  rate:'Слишком часто. Подожди минуту и попробуй снова.',
  net:'Нет связи с таблицей. Проверь интернет и попробуй ещё раз.',
  big:'Прогресс слишком большой для таблицы. Напиши администратору.'
};
const cloudErr=r=>CLOUD_ERR[r&&r.error]||'Не получилось. Попробуй ещё раз.';
/* аккаунт из этого браузера получил другой id в таблице — переносим прогресс на новый id */
function remapUser(a,b){
  const C=window.R1CCloud;
  ['progress','stats'].forEach(k=>{
    if(DB[k][a]){DB[k][b]=DB[k][b]||{};C.merge(DB[k][b],DB[k][a]);delete DB[k][a]}
  });
  if(DB.session===a)DB.session=b;
}
async function authGo(btn){
  soundPrime();
  const C=window.R1CCloud,cloud=!!(C&&C.on);
  const tab=UI.authTab,name=($('#aName')||{value:''}).value.trim(),login=$('#aLogin').value.trim().toLowerCase(),pw=$('#aPass').value,msg=$('#authMsg');
  const err=t=>{msg.innerHTML=`<div class="msg err">${esc(t)}</div>`};
  if(!login||!pw)return err('Заполни логин и пароль.');
  const label=btn.textContent;
  btn.disabled=true;if(cloud)btn.textContent=tab==='up'?'Создаю профиль…':'Проверяю…';
  const welcome=(u,again)=>{
    toast(again?'С возвращением, '+u.name+'!':'Добро пожаловать, '+u.name+'!');UI.authTab='in';afterAuthGo();
    introPlay({greet:(again?'С возвращением, ':'Добро пожаловать, ')+u.name.trim().split(/\s+/)[0]+'!',sound:true});
  };
  try{
    if(tab==='up'){
      if(login.length<3)return err('Логин — не короче 3 символов.');
      if(!/^[a-z0-9_.\-а-яё]+$/i.test(login))return err('В логине только буквы, цифры, точка, дефис и подчёркивание.');
      if(cloud&&!/^[a-z0-9_а-яё]/i.test(login))return err(CLOUD_ERR.login);
      if(pw.length<6)return err('Пароль — не короче 6 символов.');
      if(DB.users.some(x=>x.login.toLowerCase()===login))return err('Такой логин уже занят. Придумай другой.');
      const cred=await mkCred(pw),id='u'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
      let reg=null;
      if(cloud){                                 /* свободен ли логин — решает таблица, имена не проверяются */
        reg=await C.register({login,name:name||login,id,salt:cred.salt,alg:cred.alg,hash:cred.hash});
        if(!reg.ok)return err(cloudErr(reg));
      }
      const u=Object.assign({id,name:name||login,login,role:'student',created:Date.now()},cred,cloud?{cloud:true}:{});
      DB.users.push(u);
      mergeGuest(id);DB.session=id;log('Регистрация: '+login);save();
      if(cloud)C.afterAuth(reg,login,true);
      welcome(u,false);
    }else{
      let u=DB.users.find(x=>x.login.toLowerCase()===login);
      const localOk=async()=>!!(u&&u.hash&&(await hashPw(pw,u.salt,u.alg))===u.hash);
      if(cloud&&login!=='admin'){
        const s=await C.salt(login);
        if(!s.ok){                               /* таблица не отвечает: пускаем только тех, кто уже входил на этом устройстве */
          if(s.error==='rate')return err(cloudErr(s));
          if(!u)return err('Нет связи с таблицей. С нового устройства войти можно только онлайн.');
          if(!await localOk()){await sleep(500);return err('Неверный логин или пароль.')}
          mergeGuest(u.id);DB.session=u.id;log('Вход: '+login);save();
          toast('Нет связи с таблицей: вошёл без синхронизации');UI.authTab='in';afterAuthGo();
          return;
        }
        if(s.found){
          const hash=await hashPw(pw,s.salt,s.alg);
          const r=await C.login({login,hash});
          if(!r.ok){if(r.error==='bad')await sleep(300);return err(cloudErr(r))}
          if(u&&u.id!==r.id){remapUser(u.id,r.id);u.id=r.id}
          if(!u){u={id:r.id,login,role:'student',created:Date.now()};DB.users.push(u)}
          Object.assign(u,{name:r.name||u.name||login,bio:r.bio||u.bio||'',salt:s.salt,alg:s.alg,hash,cloud:true});
          delete u.pass;
          mergeGuest(u.id);DB.session=u.id;log('Вход: '+login);save();
          C.afterAuth(r,login,false);
          welcome(u,true);
        }else{                                   /* в таблице такого логина нет */
          if(!await localOk()){await sleep(500);return err('Неверный логин или пароль.')}
          /* старый аккаунт, созданный в этом браузере до подключения таблицы: переносим его туда */
          const reg=await C.register({login,name:u.name,id:u.id,salt:u.salt,alg:u.alg,hash:u.hash,bio:u.bio||''});
          if(!reg.ok)return err(cloudErr(reg));
          u.cloud=true;mergeGuest(u.id);DB.session=u.id;log('Вход: '+login);save();
          C.afterAuth(reg,login,true);
          welcome(u,true);
        }
      }else{
        if(!await localOk()){await sleep(500);return err('Неверный логин или пароль.')}
        mergeGuest(u.id);DB.session=u.id;log('Вход: '+login);save();
        welcome(u,true);
      }
    }
  }finally{btn.disabled=false;btn.textContent=label}
}

/* ---------- админка ---------- */
const ADM=[['over','Обзор'],['analytics','Аналитика'],['users','Пользователи'],['health','Проверка курса'],['announce','Объявление'],['activity','Активность'],['tools','Инструменты'],['course','Курс'],['access','Доступ'],['logs','Журнал'],['sync','Перенос'],['materials','Материалы'],['badges','Достижения']];
function admUsersHTML(){
  const q=UI.admQuery.trim().toLowerCase();
  return DB.users.filter(x=>!q||x.name.toLowerCase().includes(q)||x.login.toLowerCase().includes(q)).map(x=>{
    const n=Object.values(DB.progress[x.id]||{}).filter(p=>p.pass).length;
    return `<tr><td>${esc(x.name)}</td><td>${esc(x.login)}</td><td><select class="inp" style="min-height:40px;width:auto" data-chg="role" data-id="${esc(x.id)}">${['admin','teacher','student'].map(r=>`<option ${x.role===r?'selected':''}>${r}</option>`).join('')}</select></td><td>${n}</td><td>${(DB.stats[x.id]||{}).xp||0}</td><td style="white-space:nowrap"><button class="btn sm ghost" data-act="adm-xp" data-id="${esc(x.id)}">XP</button> <button class="btn sm ghost" data-act="adm-reset-user" data-id="${esc(x.id)}">Прогресс</button> <button class="btn sm ghost" data-act="adm-pw" data-id="${esc(x.id)}">Пароль</button> <button class="btn sm ghost" data-act="adm-del" data-id="${esc(x.id)}">Удалить</button></td></tr>`;
  }).join('')||'<tr><td colspan="6" class="mut">Пользователи не найдены</td></tr>';
}
function ratingView(){
  if(!user())return `<div class="card"><h1>Рейтинг учеников</h1><p class="mut">Войди, чтобы увидеть рейтинг и свой прогресс.</p><a class="btn pri" href="#/auth">Войти</a></div>`;
  const rows=DB.users.filter(x=>x.role!=='admin').map(x=>({name:x.name,login:x.login,xp:(DB.stats[x.id]||{}).xp||0,done:Object.values(DB.progress[x.id]||{}).filter(p=>p.pass).length})).sort((x,y)=>y.xp-x.xp||y.done-x.done);
  return `<div class="stack" style="gap:14px"><div><h1 class="h-lg">Рейтинг учеников</h1><p class="mut">Соревнуйся в опыте и прохождении уроков.</p></div><div class="card"><div class="stack" style="gap:0">${rows.map((x,i)=>`<div class="row between" style="padding:12px 0;border-bottom:1px solid var(--line)"><div class="row" style="gap:12px;min-width:0"><b style="width:28px">${i+1}</b><div style="min-width:0"><b>${esc(x.name)}</b><div class="mut sm">@${esc(x.login)} · ${x.done} уроков</div></div></div><b>${x.xp} XP</b></div>`).join('')||'<div class="empty-note">Пока нет участников.</div>'}</div></div><p class="mut sm">Рейтинг учитывает только аккаунты и прогресс, доступные этому браузеру.</p></div>`;
}
function aiUploadButton(label){return `<button class="btn pri" type="button" data-act="ai-upload">${ic('upload')}${label||'Загрузить учебный документ'}</button>`}
function adminAnalytics(){
 const total=DB.users.length,students=DB.users.filter(u=>u.role==='student').length,passed=Object.values(DB.progress).reduce((n,p)=>n+Object.values(p||{}).filter(x=>x.pass).length,0),xp=DB.users.reduce((n,u)=>n+((DB.stats[u.id]||{}).xp||0),0),todayUsers=DB.users.filter(u=>(DB.stats[u.id]||{}).last===today()).length;
 const avg=students?Math.round(passed/students*10)/10:0;
 return '<div class="kpis"><div class="card kpi"><b>'+total+'</b><span>Аккаунтов</span></div><div class="card kpi"><b>'+students+'</b><span>Учеников</span></div><div class="card kpi"><b>'+todayUsers+'</b><span>Активны сегодня</span></div><div class="card kpi"><b>'+passed+'</b><span>Сдано уроков</span></div><div class="card kpi"><b>'+xp+'</b><span>XP всего</span></div><div class="card kpi"><b>'+avg+'</b><span>Сдано на ученика</span></div></div><div class="card"><h3>Сводка обучения</h3><p class="mut">Среднее число успешно пройденных уроков на одного ученика: <b>'+avg+'</b>.</p><button class="btn sm pri" data-act="admin-export-progress">Экспорт статистики CSV</button></div>';
}
function adminCourseHealth(){
 const issues=[],ids=new Set();LESSONS.forEach((x,i)=>{const l=x.l||x,id=l.id||x.id;if(!id)issues.push('Урок №'+(i+1)+': отсутствует ID');else if(ids.has(id))issues.push('Повторяется ID урока: '+id);else ids.add(id);if(!Array.isArray(l.test)||!l.test.length)issues.push((l.title||'Урок №'+(i+1))+': нет тестовых вопросов');if(!l.title)issues.push('Урок №'+(i+1)+': отсутствует название')});
 return '<div class="card"><h3>Диагностика учебного курса</h3><p class="mut">Проверка структуры уроков и тестов без изменения содержимого.</p><p>Проверено уроков: <b>'+LESSONS.length+'</b></p><p>Замечаний: <b>'+issues.length+'</b></p><div class="health-list">'+(issues.length?issues.map(x=>'<div class="health-item">'+esc(x)+'</div>').join(''):'<div class="msg" style="background:var(--grn-soft);color:var(--grn)">Ошибок структуры не обнаружено.</div>')+'</div></div>';
}
function boardItems(){DB.config=DB.config||{};return Array.isArray(DB.config.board)?DB.config.board:[]}
function boardHTML(){
 const items=boardItems().filter(x=>!x.until||x.until>Date.now()).sort((x,y)=>(Number(!!y.pin)-Number(!!x.pin))||(y.created||0)-(x.created||0));
 if(!items.length)return '';
 const seen=LS.get('r1c_board_seen_'+uid(),[]),cats=['Все',...new Set(items.map(x=>x.category||'Новости'))];
 return '<section class="notice-board"><div class="row between"><div><h2 class="sec-t" style="margin:0">Доска объявлений</h2><p class="mut sm">Новости и важные сообщения проекта</p></div><span class="chip">'+items.length+' '+plural(items.length,'запись','записи','записей')+'</span></div><div class="notice-tools"><input id="board-search" class="inp" type="search" placeholder="Поиск по объявлениям…" aria-label="Поиск по объявлениям"><div class="notice-filters">'+cats.map((c,i)=>'<button class="chip '+(!i?'done':'')+'" data-act="board-filter" data-k="'+esc(c)+'">'+esc(c)+'</button>').join('')+'</div></div><div class="notice-list" id="notice-list">'+items.map(x=>'<article class="notice-item '+(x.pin?'pinned':'')+'" data-category="'+esc(x.category||'Новости')+'" data-search="'+esc((x.title||'')+' '+(x.body||''))+'"><div class="row between"><span class="notice-cat">'+esc(x.category||'Новости')+'</span>'+(x.pin?'<span class="chip done">Закреплено</span>':'')+'</div><h3>'+esc(x.title||'Объявление')+'</h3><p>'+esc(x.body||'')+'</p><div class="row between"><small class="mut">'+new Date(x.created||Date.now()).toLocaleDateString('ru-RU')+'</small>'+(seen.includes(x.id)?'<span class="chip">Просмотрено</span>':'<button class="btn sm ghost" data-act="board-read" data-id="'+esc(x.id)+'">Отметить прочитанным</button>')+'</div></article>').join('')+'</div><p class="mut sm" id="board-empty" hidden>По этому запросу ничего не найдено.</p></section>';
}
function adminAnnouncement(){
 const items=boardItems().slice().sort((x,y)=>(y.created||0)-(x.created||0));
 return '<div class="card notice-editor"><h3>Доска объявлений</h3><p class="mut">Создавай новости, важные сообщения и обновления. Закреплённые записи отображаются первыми.</p><div class="fld"><label for="adm-ann-title">Заголовок</label><input id="adm-ann-title" class="inp" maxlength="90" placeholder="Например: Добавлен новый раздел"></div><div class="fld"><label for="adm-ann-cat">Категория</label><select id="adm-ann-cat" class="inp"><option>Новости</option><option>Обновления</option><option>Важно</option><option>События</option></select></div><div class="fld"><label for="adm-announcement">Текст</label><textarea id="adm-announcement" class="inp" rows="4" maxlength="1200" placeholder="Расскажи пользователям, что нового…"></textarea></div><div class="opt-row"><div><b>Закрепить объявление</b><div class="mut sm">Показывать выше остальных</div></div><input id="adm-ann-pin" type="checkbox" checked></div><div class="fld"><label for="adm-ann-days">Срок показа</label><select id="adm-ann-days" class="inp"><option value="0">Без срока</option><option value="7">7 дней</option><option value="30">30 дней</option><option value="90">90 дней</option></select></div><button class="btn pri block" data-act="announce-save">Опубликовать объявление</button><div class="notice-admin-list"><h3>Опубликовано: '+items.length+'</h3>'+(items.map(x=>'<div class="notice-admin-row"><div><b>'+esc(x.title||'Объявление')+'</b><small>'+esc(x.category||'Новости')+' · '+new Date(x.created||Date.now()).toLocaleDateString('ru-RU')+(x.pin?' · Закреплено':'')+'</small></div><div class="row"><button class="btn sm ghost" data-act="board-pin" data-id="'+esc(x.id)+'">'+(x.pin?'Открепить':'Закрепить')+'</button><button class="btn sm ghost" data-act="board-del" data-id="'+esc(x.id)+'">Удалить</button></div></div>').join('')||'<p class="mut sm">Пока объявлений нет.</p>')+'</div><p class="mut sm">Важно: сейчас записи сохраняются в локальной базе браузера администратора. Для общей доски на всех устройствах понадобится отдельная серверная синхронизация.</p></div>';
}
function adminActivity(){const rows=DB.users.map(u=>({u,s:DB.stats[u.id]||{}})).sort((a,b)=>(b.s.last||'').localeCompare(a.s.last||'')).slice(0,30);return '<div class="card"><h3>Последняя активность</h3><p class="mut">До 30 аккаунтов по последней сохранённой дате активности.</p><div class="stack">'+(rows.map(({u,s})=>'<div class="row between activity-row"><span><b>'+esc(u.name)+'</b><small>@'+esc(u.login)+' · '+esc(u.role)+'</small></span><b>'+esc(s.last||'Нет данных')+'</b></div>').join('')||'Нет аккаунтов')+'</div></div>'}
function adminTools(){return '<div class="card"><h3>Резервная копия</h3><p class="mut">Файл содержит пользовательские данные и хеши паролей — храни его в безопасном месте.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="admin-export-full">Скачать полную копию</button><button class="btn" data-act="admin-export-progress">Скачать статистику CSV</button></div></div><div class="card"><h3>Состояние локальных данных</h3><p>Пользователей: <b>'+DB.users.length+'</b></p><p>Записей журнала: <b>'+DB.logs.length+'</b></p></div>'}
function admBody(){
  const t=UI.admTab;
  if(t==='analytics')return adminAnalytics();
  if(t==='health')return adminCourseHealth();
  if(t==='announce')return adminAnnouncement();
  if(t==='activity')return adminActivity();
  if(t==='tools')return adminTools();
  if(t==='materials')return `<div class="card"><h2>Учебные материалы для ИИ</h2><p class="mut">Загрузи PDF, Word (.docx) или TXT через окно ИИ. Администратор сможет получить по документу черновик теста.</p>${aiUploadButton('Выбрать документ')}<p class="mut sm" style="margin-top:12px">Автоматическая публикация готовых уроков в курс пока не подключена.</p></div>`;
  if(t==='badges'){
    const target=DB.users.find(x=>x.id===UI.badgeUser)||user()||DB.users[0];
    if(!target)return '<div class="card">Пользователей пока нет.</div>';
    UI.badgeUser=target.id;
    const st=DB.stats[target.id]||(DB.stats[target.id]={}),have=st.bg||{};
    return `<div class="card"><h2>Выдача достижений</h2><p class="mut">Выбери аккаунт и выдай достижение вручную. Оно сразу появится в профиле с настоящей иконкой. Можно также снять его для повторной проверки.</p>
    <div class="fld"><label for="adm-badge-user">Аккаунт</label><select class="inp" id="adm-badge-user" data-chg="badge-user">${DB.users.map(x=>`<option value="${esc(x.id)}" ${x.id===target.id?'selected':''}>${esc(x.name)} (@${esc(x.login)})</option>`).join('')}</select></div>
    <div class="stack" style="gap:8px">${BADGES.map(b=>{const on=!!have[b.id];return `<div class="row between" style="gap:12px;padding:10px 0;border-bottom:1px solid var(--line)"><div class="row" style="gap:10px;min-width:0"><span style="font-size:25px">${b.e}</span><div style="min-width:0"><b>${esc(b.t)}</b><div class="mut sm">${esc(b.d)}</div></div></div><button class="btn sm ${on?'ghost':'pri'}" data-act="adm-badge-toggle" data-id="${esc(b.id)}" data-user="${esc(target.id)}">${on?'Снять':'Выдать'}</button></div>`}).join('')}</div>
    <button class="btn ghost sm" style="margin-top:12px" data-act="adm-badge-clear" data-user="${esc(target.id)}">Снять все достижения</button></div>`;
  }
  if(t==='over'){
    const nq=LESSONS.reduce((a,x)=>a+x.l.test.length,0);
    const pass=Object.keys(DB.progress).reduce((a,k)=>a+Object.values(DB.progress[k]).filter(p=>p.pass).length,0);
    const act=DB.users.filter(x=>(DB.stats[x.id]||{}).last===today()).length;
    const top=DB.users.map(x=>({n:x.name,xp:(DB.stats[x.id]||{}).xp||0})).sort((a,b)=>b.xp-a.xp).slice(0,5),xp=DB.users.reduce((a,x)=>a+((DB.stats[x.id]||{}).xp||0),0);
    return `<div class="kpis"><div class="card kpi"><b>${DB.users.length}</b><span>пользователей</span></div><div class="card kpi"><b>${act}</b><span>занимались сегодня</span></div><div class="card kpi"><b>${pass}</b><span>тестов сдано</span></div><div class="card kpi"><b>${xp}</b><span>XP всего</span></div><div class="card kpi"><b>${nq}</b><span>вопросов в курсе</span></div></div>
    <h2 class="sec-t">Лучшие по опыту</h2><div class="card"><div class="stack" style="gap:8px">${top.map((x,i)=>`<div class="row between"><span>${i+1}. ${esc(x.n)}</span><b>${x.xp} XP</b></div>`).join('')}</div></div>`;
  }
  if(t==='users'){
    return `<div class="card"><div class="fld"><label for="adm-q">Найти пользователя по имени или логину</label><input class="inp" id="adm-q" value="${esc(UI.admQuery)}" autocomplete="off"></div><div class="tscroll"><table class="tbl"><thead><tr><th>Имя</th><th>Логин</th><th>Роль</th><th>Сдано</th><th>XP</th><th>Действия</th></tr></thead><tbody id="admusbody">${admUsersHTML()}</tbody></table></div></div>
      <button class="btn sm" data-act="adm-export-stats">Скачать статистику CSV</button>`;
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
  setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
function exportStats(){
  const cell=v=>`"${String(v??'').replace(/"/g,'""')}"`;
  const rows=[['Имя','Логин','Роль','XP','Сдано уроков','Последняя активность'],...DB.users.map(u=>[
    u.name,u.login,u.role,(DB.stats[u.id]||{}).xp||0,
    Object.values(DB.progress[u.id]||{}).filter(p=>p.pass).length,
    (DB.stats[u.id]||{}).last||''
  ])];
  const csv='\uFEFF'+rows.map(r=>r.map(cell).join(';')).join('\r\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');
  a.href=url;a.download='1c-kvest-statistika-'+today()+'.csv';document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function setAvatar(file){
  const u=user();if(!u)return;
  if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type))return toast('Выбери изображение JPG, PNG или WebP.');
  if(file.size>8*1024*1024)return toast('Исходное изображение должно быть меньше 8 МБ.');
  try{
    const src=await new Promise((resolve,reject)=>{
      const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(new Error('Не удалось прочитать изображение.'));r.readAsDataURL(file);
    });
    const img=await new Promise((resolve,reject)=>{
      const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(new Error('Файл не является корректным изображением.'));im.src=src;
    });
    const scale=Math.min(1,512/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Не удалось обработать изображение.');
    ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    let data=canvas.toDataURL('image/jpeg',.82),quality=.72;
    while(data.length>360000&&quality>=.48){data=canvas.toDataURL('image/jpeg',quality);quality-=.08}
    if(data.length>360000)throw new Error('Не удалось сжать изображение до нужного размера.');
    u.avatar=data;save();render({quiet:true});toast('Фото профиля обновлено');
  }catch(e){toast(e.message||'Не удалось загрузить фото профиля.')}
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
  if(!user()&&R.b==='test'){
    UI.afterAuth='#/play/'+encodeURIComponent(R.a)+'/test';
    UI.authWhy='Тесты открываются после входа.';
    UI.authTab='in';
    location.replace('#/auth');
    return '';
  }
  if(!unlocked(x.l.id))return `<a class="back" href="#/">${ic('left')}К курсу</a><div class="empty-note">${ic('lock')}<br><br>${esc(lockReason(x.l.id))}</div>`;
  if(lessonPaywalled(x.l.id))return paywall('Этот урок открывается по подписке.');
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
  if(c.shots)h+=`<div class="shots">${c.shots.map((s,i)=>lessonIllustration(c,s,i)).join('')}</div>`;
  return h+'</div>';
}
function lessonIllustration(c,source,index){
  const lesson=PL&&PL.x&&PL.x.l,title=lesson?lesson.title:'Материалы курса';
  const sample=(c.code||(lesson&&lesson.task&&lesson.task.sample)||c.t).split('\n').slice(0,7);
  const rows=sample.map((line,i)=>`<div class="shot-line"><i>${i+1}</i><code>${esc(line)}</code></div>`).join('');
  const n=(String(source).match(/\d+/)||[])[0]||String(index+1);
  return `<figure class="lesson-shot" role="img" aria-label="Учебная иллюстрация к уроку «${esc(title)}»"><div class="ls-top"><span class="ls-logo">1С</span><b>Конфигуратор · ${esc(title)}</b><span class="ls-window">− □ ×</span></div><div class="ls-menu">Файл　 Правка　 Конфигурация　 Отладка　 Сервис</div><div class="ls-work"><aside><b>Конфигурация</b><span>▾ Справочники</span><span>　Товары</span><span>▸ Документы</span><span>▸ Регистры</span></aside><section><div class="ls-tab">${esc(c.t)} · иллюстрация ${esc(n)}</div><div class="ls-editor">${rows}</div><div class="ls-status">Учебный пример · визуализация интерфейса тренажёра</div></section></div></figure>`;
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
function mistakeStore(){const s=STAT();return Array.isArray(s.mistakes)?s.mistakes:[]}
function rememberMistake(q,lessonId){
 const src=q&&q.src;if(!src)return;
 const s=STAT();s.mistakes=Array.isArray(s.mistakes)?s.mistakes:[];
 const item={id:'m'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),lessonId,question:src.q||'',options:Array.isArray(src.o)?src.o.slice():[],answer:src.a,explain:src.e||'',why:src.w||'',created:Date.now()};
 s.mistakes.unshift(item);s.mistakes=s.mistakes.slice(0,100);save();
}
function mistakesView(){const all=mistakeStore().slice().sort((x,y)=>(x.reviewed?1:0)-(y.reviewed?1:0)||(x.created||0)-(y.created||0)),open=all.filter(x=>!x.reviewed),done=all.filter(x=>x.reviewed),due=open.filter(x=>!x.dueAt||x.dueAt<=Date.now()).length;return '<a class="back" href="#/">← Главная</a><section class="review-hero"><span class="eyebrow">ПЕРСОНАЛЬНЫЙ ТРЕНАЖЁР ПАМЯТИ</span><h1>Разбор ошибок</h1><p>Возвращайся к сложным вопросам по расписанию и закрепляй темы с интервалами.</p><div class="review-stats"><div><b>'+due+'</b><small>Пора повторить</small></div><div><b>'+open.length+'</b><small>Открытых</small></div><div><b>'+done.length+'</b><small>Закреплено</small></div></div></section>'+(all.length?'<div class="review-list">'+all.map(x=>{const dueNow=!x.reviewed&&(!x.dueAt||x.dueAt<=Date.now());return '<article class="card review-item '+(dueNow?'review-due':'')+'"><div class="row between"><span class="chip">'+esc((byId(x.lessonId)||{l:{title:'Урок'}}).l.title)+'</span><span class="chip '+(x.reviewed?'done':dueNow?'draft':'')+'">'+(x.reviewed?'Закреплено':dueNow?'Пора повторить':'Следующее повторение')+'</span></div><h3>'+esc(x.question)+'</h3><div class="review-answer"><b>Правильный ответ:</b> '+esc(Array.isArray(x.options)?x.options[x.answer]||'':String(x.answer??''))+'</div>'+(x.explain?'<p class="mut sm">'+esc(x.explain)+'</p>':'')+'<div class="row wrap"><button class="btn pri sm" data-act="mistake-done" data-id="'+esc(x.id)+'">'+(x.reviewed?'Повторить снова':'Я повторил — закрепить')+'</button><button class="btn ghost sm" data-act="mistake-remove" data-id="'+esc(x.id)+'">Убрать</button></div></article>'}).join('')+'</div>':'<div class="empty-note">Пока ошибок нет. Вопросы, на которых ошибёшься в тестах, появятся здесь автоматически.</div>')}
function doCheck(){
  const q=PL.qs[PL.i];
  if(PL.phase!=='ask'||!isReady(q))return;
  const r=judge(q);q.ok=r.ok;q.right=r.right;PL.phase='fb';
  step(1);
  if(r.ok)PL.right++;else{PL.wrong++;PL.hearts--;rememberMistake(q,PL.id)}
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
  if(x?lessonPaywalled(id):simPaywalled())return paywall(x?'Практика этого урока открывается по подписке.':'Тренажёр 1С открывается по подписке.');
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
  f.addEventListener('load',()=>{shim(f);syncSimTheme()});
  syncSimTheme();
}
function syncSimTheme(){
  const rootEl=document.documentElement,style=getComputedStyle(rootEl);
  const th={mode:rootEl.dataset.mode||'light',accent:style.getPropertyValue('--acc').trim(),accentInk:style.getPropertyValue('--acc-ink').trim(),surface:style.getPropertyValue('--card').trim(),ink:style.getPropertyValue('--ink').trim(),style:(window.R1CSkins&&R1CSkins.emu())||'site'};
  /* эмулятор читает тему из localStorage сам, ещё до первой отрисовки — без синей вспышки */
  LS.set('r1c_emu_theme',th);
  const f=$('#simif');if(!f)return;
  const root=f.contentDocument&&f.contentDocument.documentElement;if(!root)return;
  root.dataset.themeMode=th.mode;
  root.style.setProperty('--theme-accent',th.accent);
  root.style.setProperty('--theme-accent-ink',th.accentInk);
  root.style.setProperty('--theme-surface',th.surface);
  root.style.setProperty('--theme-ink',th.ink);
  root.dataset.emuStyle=th.style==='classic'?'classic':'site';
}
window.addEventListener('r1c-skin',()=>{try{syncSimTheme()}catch(e){}});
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
   Заставка в духе кино-логотипа: значок «1С» рисуется, камера влетает
   внутрь, значок рассыпается на полосы света, чёрный экран, сайт.
   Показывается при открытии сайта и после входа.
   ===================================================== */
/* заставка и звук живут в intro.js (картинка на canvas, звук собран заранее) */
const soundPrime=()=>{if(PREF.sound!==false&&window.R1CIntro)R1CIntro.prime()};
const soundIntro=()=>{if(window.R1CIntro)R1CIntro.soundTest()};
function introPlay(o={}){
  if(calm()||!window.R1CIntro)return false;
  return R1CIntro.play(Object.assign({sound:PREF.sound!==false},o));
}

/* =====================================================
   Игры про 1С: Слово дня, Код-раннер, Босс-битва,
   Собери код, Мемори. Общий каркас — вначале.
   ===================================================== */
const GAMES=[
  {id:'word',e:'🔤',t:'Слово дня 1С',tag:'Слова',d:'Одно слово в день. Угадай термин 1С за 6 попыток по подсказке.',c:'#16794A'},
  {id:'maze',e:'🕹️',t:'Серверная 3D',tag:'3D',d:'Настоящий 3D-лабиринт: найди 5 модулей конфигурации, отбивайся патчами от багов и дойди до выхода.',c:'#0F8A8A'},
  {id:'bugs',e:'🐞',t:'Охота на баги',tag:'2D-аркада',d:'Корабль «Проведение» стреляет сам: двигайся, уворачивайся, сбивай волны багов и босса «Зависание».',c:'#C23A5B'},
  {id:'case',e:'🧩',t:'Кейс-студия',tag:'Сценарии',d:'Решай рабочие ситуации 1С: остатки, цены, дубли, отчёты и производительность. Каждое решение сопровождается разбором.',c:'#7C5CFF'},
  {id:'architect',e:'🏗️',t:'Архитектор базы',tag:'Логика',d:'Заказчик описывает задачу: выбери объект конфигурации и разложи поля по местам. В конце — дерево, как в Конфигураторе.',c:'#E07B16'},
  {id:'build',e:'🧩',t:'Собери код',tag:'Синтаксис',d:'Собери строку кода 1С или запроса из кусочков. Среди них есть лишние — это ловушки.',c:'#8A5A12'},
  {id:'runner',e:'⚡',t:'Скорость платформы',tag:'Реакция',d:'Реагируй на команды и собирай правильный синтаксис в реальном времени.',c:'#2B4BDB'},
  {id:'debug',e:'🐞',t:'Отладочная дуэль',tag:'Знания',d:'Находи баги быстрее соперника и удерживайся в программе до финала.',c:'#D6291F'},
  {id:'memo',e:'🃏',t:'Карта конфигурации',tag:'Память',d:'Найди пары «объект — назначение» и собери карту учебной базы.',c:'#7A5CE0'},
  {id:'arena',e:'⏱️',t:'Экспресс-экзамен',tag:'Спринт',d:'Ответь на 10 случайных вопросов по 1С, пока не истекла минута.',c:'#167A91'}
];
const gameDef=id=>GAMES.find(g=>g.id===id);
const GM={t:[],kd:null,raf:0,off:[]};
function gameStop(){
  GM.t.forEach(id=>{clearTimeout(id);clearInterval(id)});GM.t=[];
  if(GM.kd){document.removeEventListener('keydown',GM.kd);GM.kd=null}
  if(GM.raf){cancelAnimationFrame(GM.raf);GM.raf=0}
  GM.off.forEach(f=>{try{f()}catch(e){}});GM.off=[];
}
const stage=()=>$('#gstage');
const gmTimer=(fn,ms)=>{const id=setInterval(()=>{if(stage())fn()},ms);GM.t.push(id);return id};
const gmLater=(fn,ms)=>{const id=setTimeout(()=>{if(stage())fn()},ms);GM.t.push(id);return id};
const gmKeys=fn=>{if(GM.kd)document.removeEventListener('keydown',GM.kd);GM.kd=e=>{if(e.metaKey||e.ctrlKey||e.altKey)return;fn(e)};document.addEventListener('keydown',GM.kd)};
const gmOn=(el,ev,fn,opt)=>{el.addEventListener(ev,fn,opt);GM.off.push(()=>el.removeEventListener(ev,fn,opt))};
const buzz=ms=>{try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}};
const DBG=()=>!!window.__GMDEBUG;
const hearts3=(n,total=3)=>Array.from({length:total},(_,k)=>`<span class="hrt ${k<n?'':'off'}">${heartSvg}</span>`).join('');
const retrig=(el,cls)=>{if(!el)return;el.classList.remove(cls);void el.offsetWidth;el.classList.add(cls)};
const GAME_START={};
function gameMount(id){gameStop();const alias={debug:'boss'}[id]||id;if(GAME_START[alias])GAME_START[alias]()}

function gameFavs(){return LS.get('r1c_game_favs_'+uid(),[])}
function gamesCardsHTML(){
  const q=(UI.gameQ||'').trim().toLowerCase(),fav=gameFavs();
  const items=GAMES.filter(g=>(UI.gameCat==='Все'||(UI.gameCat==='Избранное'?fav.includes(g.id):g.tag===UI.gameCat))&&(!q||(g.t+' '+g.d+' '+g.tag).toLowerCase().includes(q)));
  const wd=wordDay();
  const meta=g=>{
    const r=GR(g.id);
    if(g.id==='word'){
      if(wd.done)return wd.win?`<span class="gm-st ok">Сегодня угадано за ${wd.rows.length} из 6</span>`:`<span class="gm-st bad">Сегодня не угадано</span>`;
      return `<span class="gm-st new">${wd.rows.length?'Начато — доиграй':'Сегодняшнее слово ждёт'}</span>`;
    }
    return r.plays?`<span class="gm-st">Рекорд: <b>${r.best}</b> · сыграно: ${r.plays}</span>`:`<span class="gm-st">Ещё не играл</span>`;
  };
  return items.length?items.map(g=>`<div class="gm-entry"><a class="gm-card" href="#/games/${g.id}" style="--gc:${g.c}"><span class="gm-ico">${g.e}</span><span class="gm-tx"><b>${g.t}</b><small>${g.d}</small><span class="gm-meta"><span class="gm-tag">${g.tag}</span>${meta(g)}</span></span>${ic('right')}</a><button class="gm-fav ${fav.includes(g.id)?'on':''}" data-act="game-fav" data-id="${g.id}" aria-label="${fav.includes(g.id)?'Убрать из избранного':'В избранное'}" title="Избранное">${fav.includes(g.id)?'★':'☆'}</button></div>`).join(''):'<div class="empty-note">Ничего не найдено. Измени запрос или категорию.</div>';
}
function gamePassportHTML(){
 const played=GAMES.reduce((n,g)=>n+(GR(g.id).plays||0),0),records=GAMES.filter(g=>(GR(g.id).best||0)>0).length,best=GAMES.map(g=>({g,r:GR(g.id)})).sort((x,y)=>y.r.best-x.r.best)[0],tiers=[{n:'Новичок',v:0},{n:'Практикант',v:5},{n:'Тактик',v:15},{n:'Мастер 1С',v:30},{n:'Легенда',v:60}],idx=tiers.reduce((k,x,i)=>played>=x.v?i:k,0),next=tiers[idx+1],pc=next?Math.min(100,Math.round((played-tiers[idx].v)/(next.v-tiers[idx].v)*100)):100;
 return '<section class="game-passport"><div class="passport-emblem">🏆</div><div class="passport-main"><span class="passport-kicker">ТВОЙ ИГРОВОЙ ПУТЬ</span><h2>'+tiers[idx].n+'</h2><p>'+played+' игровых раундов · '+records+' игр с рекордом</p>'+(next?'<div class="passport-progress"><i style="width:'+pc+'%"></i></div><small>До звания «'+next.n+'» осталось '+Math.max(0,next.v-played)+' раундов</small>':'<small>Высшее звание получено</small>')+'</div><div class="passport-best"><b>'+(best&&best.r.best?best.r.best:'—')+'</b><small>лучший результат</small></div></section>';
}
function gamesView(){
  const s=STAT(),used=(s.gx&&s.gx.d===today())?s.gx.n:0,left=Math.max(0,GXP_CAP-used),pc=Math.round(used/GXP_CAP*100);
  const cats=['Все',...new Set(GAMES.map(g=>g.tag)),'Избранное'];
  return `<div class="games-head"><div><h1 class="h-lg">Игры и практика</h1><p class="mut">Закрепляй знания 1С в коротких игровых заданиях. Выбирай по настроению или тренируй конкретный навык.</p></div><div class="games-total"><b>${GAMES.length}</b><span>мини-игр</span></div></div>
  ${gamePassportHTML()}
  <div class="card gm-cap"><div class="row between"><b>Опыт за игры сегодня</b><span class="chip ${left?'':'done'}">${used} из ${GXP_CAP} XP</span></div><div class="gm-bar" style="margin:10px 0 0"><i style="width:${pc}%"></i></div>${left?'<div class="mut sm" style="margin-top:8px">Играй в своём темпе. Лимит влияет только на получение XP.</div>':'<div class="mut sm" style="margin-top:8px">Дневной лимит опыта выбран. Играть и улучшать рекорды можно дальше.</div>'}</div>
  <div class="games-tools"><label class="search">${ic('search')}<input class="inp" id="game-q" type="search" placeholder="Найти игру или навык…" value="${esc(UI.gameQ)}" autocomplete="off"></label><div class="games-filters" id="game-filters">${cats.map(c=>`<button class="game-filter ${UI.gameCat===c?'on':''}" data-act="game-filter" data-k="${esc(c)}">${esc(c)}</button>`).join('')}</div></div>
  <div class="gm-list" id="games-list">${gamesCardsHTML()}</div>
  <div class="games-tip card"><span>💡</span><div><b>Совет для обучения</b><p class="mut sm">После игры вернись к уроку по теме, в которой ошибался. Так игровые задания лучше закрепляют теорию.</p></div></div>
  ${questsHTML()}`;
}

function gameView(id){
  if(!gameDef(id))return notFound();
  return `<a class="back" href="#/games">${ic('left')}Игры</a><div id="gstage" class="gm gm-${id}"></div>`;
}

function gmIntro(g,rules,go){
  const r=GR(g.id);
  stage().innerHTML=`<div class="card edge gm-intro" style="--gc:${g.c}"><div class="gm-big">${g.e}</div><h1>${g.t}</h1>
  <ul class="gm-rules">${rules.map(x=>`<li>${x}</li>`).join('')}</ul>
  ${r.plays?`<div class="mut sm">Твой рекорд: <b>${r.best}</b></div>`:''}
  <button class="btn pri block" id="gmGo">Играть</button></div>`;
  $('#gmGo').onclick=()=>go();
  gmKeys(e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();go()}});
}
const gmXpLine=(res,txtNo)=>!res?'':`<div class="gm-xp${res.give>0?'':' no'}">${res.give>0?`+${res.give} XP`:res.left<=0?'Лимит опыта за игры на сегодня исчерпан':(txtNo||'Опыт даётся за результат получше — попробуй ещё раз')}${res.give>0&&res.left>0?` · сегодня можно взять ещё ${res.left}`:''}</div>`;
/* итог: res — ответ gameFinish (или null для тренировки без опыта) */
function gmResult(g,score,res,lines,o){
  o=o||{};gameStop();
  const xp=gmXpLine(res);
  const rec=res&&res.record;
  stage().innerHTML=`<div class="card edge gm-res" style="--gc:${g.c}"><div class="gm-big">${o.emoji||(rec?'🏆':g.e)}</div>
  <div class="mut sm">${o.title||(rec?'Новый рекорд!':'Игра окончена')}</div><div class="gm-score">${o.big!=null?o.big:score}</div>
  ${res||o.sub?`<div class="mut sm">${o.sub||('Рекорд: '+res.best)}</div>`:''}
  ${lines?`<div class="gm-lines">${lines}</div>`:''}${o.extra||''}
  ${xp}
  <button class="btn pri block" id="gmAgain">${o.again||'Сыграть ещё раз'}</button><a class="btn ghost block" href="#/games" style="text-decoration:none">К играм</a></div>`;
  const again=o.onAgain||(()=>GAME_START[g.id]());
  $('#gmAgain').onclick=again;
  gmKeys(e=>{if(e.key==='Enter'){e.preventDefault();again()}});
  if(rec&&res.best>0)confetti(innerWidth/2,innerHeight*.35,60);
}
const gmStat=(a,b)=>`<div><b>${a}</b><span>${b}</span></div>`;

/* ======================= ЭКСПРЕСС-ЭКЗАМЕН ======================= */
GAME_START.arena=()=>{
  const g=gameDef('arena'),bank=shuffle(LESSONS.flatMap(({l})=>l.test
    .filter(q=>Array.isArray(q.o)&&q.o.length>=2)
    .map(q=>({q:q.q,o:q.o,a:q.a,e:q.e})))).slice(0,10);
  if(bank.length<10){stage().innerHTML='<div class="msg err">Вопросов для раунда пока недостаточно.</div>';return}
  gmIntro(g,['10 случайных вопросов из курса','60 секунд на весь раунд','Верный ответ даёт очки, серия ответов увеличивает бонус'],start);
  function start(){
    gameStop();let i=0,score=0,correct=0,streak=0,seconds=60,locked=false;
    const finish=()=>{
      const extra={correct,rounds:10},res=gameFinish('arena',score,Math.min(25,Math.floor(score/60)),extra);
      gmResult(g,score,res,gmStat(correct,'верных')+gmStat(10-correct,'ошибок')+gmStat(60-seconds,'секунд'),
        {emoji:correct>=8?'🏆':'⏱️',title:correct>=8?'Отличный раунд!':'Раунд завершён',onAgain:()=>GAME_START.arena()});
    };
    const paint=()=>{
      if(i>=bank.length)return finish();
      locked=false;
      const q=bank[i];
      stage().innerHTML=`<div class="card edge arena-card" style="--gc:${g.c}"><div class="row between"><span class="chip">Вопрос ${i+1} из ${bank.length}</span><span class="arena-clock" id="arena-clock">${seconds} сек.</span></div><div class="arena-meter"><i style="width:${(i/bank.length)*100}%"></i></div><h2>${esc(q.q)}</h2><div class="arena-opts">${q.o.map((v,k)=>`<button class="btn arena-opt" data-k="${k}">${esc(v)}</button>`).join('')}</div><div class="row between"><span class="mut sm">Очки: <b>${score}</b></span><span class="mut sm">Серия: <b>${streak}</b></span></div><div id="arena-feedback" aria-live="polite"></div></div>`;
      $$('.arena-opt',stage()).forEach(b=>b.onclick=()=>answer(+b.dataset.k));
    };
    const answer=k=>{
      if(locked)return;locked=true;
      const q=bank[i],good=k===q.a;
      if(good){correct++;streak++;score+=100+Math.min(100,(streak-1)*20);buzz(14)}
      else{streak=0;buzz([45,25,45])}
      $$('.arena-opt',stage()).forEach((b,j)=>{b.disabled=true;if(j===q.a)b.classList.add('good');else if(j===k)b.classList.add('bad')});
      const f=$('#arena-feedback');if(f)f.innerHTML=`<p class="msg ${good?'ok':'err'}">${good?'Верно! +'+(100+Math.min(100,(streak-1)*20))+' очков':esc(q.e||'Неверно.')} </p>`;
      gmLater(()=>{i++;paint()},650);
    };
    paint();
    gmTimer(()=>{
      seconds=Math.max(0,seconds-1);
      const el=$('#arena-clock');if(el)el.textContent=seconds+' сек.';
      if(seconds<=0)finish();
    },1000);
    gmKeys(e=>{if(locked)return;const k=+e.key;if(k>=1&&k<=4){const b=$$('.arena-opt',stage())[k-1];if(b)b.click()}});
  }
};

/* ======================= 1. КОД-РАННЕР ======================= */
/* настоящий код 1С — его надо ловить */
const RN_OK=['Если','Тогда','КонецЕсли;','ИначеЕсли','Иначе','Процедура','КонецПроцедуры','Функция','КонецФункции','Возврат','Цикл','КонецЦикла;','Для Каждого','Истина','Ложь','Новый','Перем','Попытка','Исключение','И','ИЛИ','НЕ','Сообщить()','&НаКлиенте','&НаСервере','Неопределено','Экспорт','<>','Пока','Прервать;','Знач','Записать()'];
/* синтаксис из других языков — от него надо уворачиваться */
const RN_BAD=[
  ['==','В 1С сравнивают одним знаком «=».'],
  ['!=','«Не равно» в 1С пишется «<>».'],
  ['&&','«И» в 1С пишут словом: И.'],
  ['||','«Или» в 1С пишут словом: ИЛИ.'],
  ['return','Из функции значение возвращает слово «Возврат».'],
  ['function','В 1С это слово «Функция».'],
  ['true','Логическое «да» — Истина.'],
  ['false','Логическое «нет» — Ложь.'],
  ['else if','В 1С пишут слитно: ИначеЕсли.'],
  ['var','Переменную объявляют словом «Перем».'],
  ['print()','Сообщение выводят процедурой Сообщить().'],
  ['{ }','Блоки в 1С закрывают словами: КонецЕсли, КонецЦикла.'],
  ['КонецИф','Условие закрывается словом «КонецЕсли».'],
  ['Вернуть','Правильно «Возврат».'],
  ['Цыкл','Опечатка: слово пишется «Цикл».'],
  ['foreach','В 1С: Для Каждого … Из … Цикл.'],
  ['x++','В 1С нет «++»: пишут Х = Х + 1;'],
  ['+=','В 1С нет «+=»: пиши Итого = Итого + Сумма;'],
  ['int x;','В 1С тип не объявляют: достаточно Х = 5;'],
  ['!Условие','«Не» в 1С — слово НЕ, а не «!».'],
  ['Сообщить;','У процедуры скобки обязательны: Сообщить(Текст);'],
  ['КонецФункция','Правильно «КонецФункции».'],
  ['ЭндЕсли','Условие закрывается словом «КонецЕсли».'],
  ['&НаСервер','Директива называется «&НаСервере».']
];
const RN_GATES=[
  {q:'«Не равно» в 1С пишется:',o:['<>','!=','=/='],a:0,w:'В 1С «не равно» — «<>». Знак «!=» из других языков.'},
  {q:'Что закрывает условие?',o:['КонецЕсли;','Конец;','EndIf;'],a:0,w:'Блок «Если … Тогда» закрывается словом КонецЕсли.'},
  {q:'Логическое «да»:',o:['Истина','Да','True'],a:0,w:'В типе Булево два значения: Истина и Ложь.'},
  {q:'Код на сервере помечают:',o:['&НаСервере','&НаСервер','&Сервер'],a:0,w:'Директива пишется «&НаСервере» — с окончанием «е».'},
  {q:'Из функции значение вернёт:',o:['Возврат','Вернуть','Return'],a:0,w:'Результат функции задаёт слово «Возврат».'},
  {q:'Комментарий в коде 1С:',o:['// текст','# текст','-- текст'],a:0,w:'Комментарий начинается с двух косых черт.'},
  {q:'Склеить две строки:',o:['"а" + "б"','"а" & "б"','"а" . "б"'],a:0,w:'Строки в 1С склеивают плюсом.'},
  {q:'Дробное число в коде:',o:['12.5','12,5','12;5'],a:0,w:'Дробную часть отделяют точкой.'},
  {q:'Объявить переменную:',o:['Перем Х;','Var Х;','Dim Х;'],a:0,w:'Переменную объявляет слово «Перем».'},
  {q:'Сработает до записи элемента:',o:['ПередЗаписью','ПослеЗаписи','ПриОткрытии'],a:0,w:'ПередЗаписью вызывается до сохранения: тут можно поставить Отказ.'},
  {q:'Отменить запись:',o:['Отказ = Истина;','Отказ = Да;','Стоп = Истина;'],a:0,w:'Параметру Отказ присваивают Истина — платформа отменит запись.'},
  {q:'Дату в коде пишут:',o:['\'20250131\'','"31.01.2025"','#31.01.2025#'],a:0,w:'Дату пишут в апострофах: \'20250131\'.'},
  {q:'Что закрывает процедуру?',o:['КонецПроцедуры','КонецПроцедура','Конец'],a:0,w:'Процедура заканчивается словом «КонецПроцедуры».'},
  {q:'Где хранят остатки товаров?',o:['Регистр накопления','Справочник','Перечисление'],a:0,w:'Остатки и обороты считает регистр накопления.'},
  {q:'Где хранят список товаров?',o:['Справочник','Регистр накопления','Константа'],a:0,w:'Справочник — постоянный список: товары, клиенты, сотрудники.'},
  {q:'Продажа — это объект:',o:['Документ','Справочник','Константа'],a:0,w:'Событие с датой — документ.'},
  {q:'Фиксированный список статусов:',o:['Перечисление','Документ','Отчёт'],a:0,w:'Заранее заданные значения хранит перечисление.'},
  {q:'Режим для разработчика:',o:['Конфигуратор','Предприятие','Кластер'],a:0,w:'Объекты и код создают в Конфигураторе.'},
  {q:'Режим для пользователя:',o:['Предприятие','Конфигуратор','Отладчик'],a:0,w:'Работают с данными в режиме «Предприятие».'},
  {q:'Одно значение на всю базу:',o:['Константа','Справочник','Регистр сведений'],a:0,w:'Константа хранит одно значение, например название фирмы.'},
  {q:'История окладов по датам:',o:['Регистр сведений','Константа','Перечисление'],a:0,w:'Регистр сведений хранит значения «по состоянию на дату».'},
  {q:'Цикл со счётчиком:',o:['Для Сч = 1 По 10 Цикл','Для Сч = 1 До 10 Цикл','Для Сч от 1 до 10'],a:0,w:'В заголовке цикла — слово «По».'},
  {q:'Присваивание в 1С:',o:['Х = 5;','Х := 5;','Х <- 5;'],a:0,w:'Присваивают знаком «=».'},
  {q:'Перебор строк таблицы:',o:['Для Каждого Стр Из Товары Цикл','Для Каждого Стр В Товары Цикл','foreach Стр Из Товары'],a:0,w:'«Для Каждого … Из … Цикл».'},
  {q:'Создать запрос:',o:['Новый Запрос;','Создать Запрос;','Запрос();'],a:0,w:'Объекты создают словом «Новый».'},
  {q:'Пока выборка не кончилась:',o:['Пока Выборка.Следующий() Цикл','Пока Выборка.Далее Цикл','Для Выборка Цикл'],a:0,w:'Метод Следующий() двигает выборку и говорит, есть ли ещё строки.'}
];
GAME_START.runner=function(){
  const g=gameDef('runner');
  gmIntro(g,[
    'Беги по трём дорожкам. Навстречу летят кусочки кода.',
    'Лови <b>настоящий код 1С</b>: Если, Тогда, Возврат… Уворачивайся от <b>чужого синтаксиса</b>: &&, return, ==.',
    'Иногда на пути «ворота» с вопросом. Беги в дорожку с верным ответом.',
    'Свайп или касание нужной дорожки. На компьютере — стрелки ← →. Пробел — пауза. 3 жизни.'
  ],run);
  function run(){
    stage().innerHTML=`<div class="gm-top"><span class="pill gm-hearts" id="rnH"></span><span class="pill">${ic('bolt')}<b id="rnS">0</b></span><span class="pill rn-k" id="rnK">×1</span><button class="btn sm ghost rn-pause" id="rnP" aria-label="Пауза"><svg class="ic" viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg></button></div>
    <div class="rn-q" id="rnQ"></div>
    <div class="rn-wrap" id="rnW"><canvas id="rnC"></canvas><div class="rn-ov" id="rnO" hidden>Пауза<small>Нажми, чтобы продолжить</small></div></div>`;
    const cv=$('#rnC'),cx=cv.getContext('2d'),Q=$('#rnQ'),OV=$('#rnO');
    const FM=(getComputedStyle(document.documentElement).getPropertyValue('--f-m')||'').trim()||'ui-monospace,Menlo,Consolas,monospace';
    const FB=(getComputedStyle(document.documentElement).getPropertyValue('--f-b')||'').trim()||'system-ui,sans-serif';
    let W=0,H=0,DPR=1;
    const fit=()=>{
      const w=Math.max(260,Math.min(560,$('#rnW').clientWidth||360));
      const h=Math.round(Math.max(340,Math.min(540,innerHeight-400)));
      DPR=Math.min(2,window.devicePixelRatio||1);
      W=w;H=h;cv.style.width=w+'px';cv.style.height=h+'px';cv.width=Math.round(w*DPR);cv.height=Math.round(h*DPR);
    };
    fit();gmOn(window,'resize',fit);
    const PY=.8,RH=42;
    const S={lane:1,px:null,lives:3,score:0,combo:0,t:0,rows:[],acc:0,gap:.5,sinceGate:0,ok:0,bug:0,gates:0,gok:0,pops:[],shake:0,flash:0,paused:false,over:false,dist:0,qOff:0};
    const laneX=l=>(l+.5)*W/3;
    S.px=laneX(1);
    const bag={ok:shuffle(RN_OK),bad:shuffle(RN_BAD),gate:shuffle(RN_GATES)};
    const take=k=>{const b=bag[k];if(!b.length)bag[k]=shuffle(k==='ok'?RN_OK:k==='bad'?RN_BAD:RN_GATES);return bag[k].pop()};
    const speed=()=>(.34+.2*Math.min(1,S.t/100)+.14*Math.min(1,Math.max(0,S.t-100)/60));
    const hud=()=>{
      $('#rnH').innerHTML=hearts3(S.lives);$('#rnS').textContent=S.score;
      const m=Math.min(4,1+Math.floor(S.combo/5));$('#rnK').textContent='×'+m;$('#rnK').classList.toggle('hot',m>1);
    };
    const say=(t,cls)=>{Q.className='rn-q '+(cls||'');Q.innerHTML='<div>'+t+'</div>';retrig(Q,'pop')};
    const pop=(lane,txt,col)=>S.pops.push({x:laneX(lane),y:PY,t:0,txt,col});
    function spawn(){
      S.sinceGate++;
      if(S.sinceGate>=5&&(Math.random()<.55||S.sinceGate>=7)){
        const q=take('gate'),order=shuffle([0,1,2]),cells=order.map((oi,lane)=>({lane,txt:q.o[oi],ok:oi===q.a}));
        S.rows.push({y:-.06,k:'g',q,cells,done:false});S.sinceGate=0;S.gap=.62;S.qOff=0;
        say(`<span>Ворота:</span> ${esc(q.q)}`,'q');
        return;
      }
      const lanes=shuffle([0,1,2]);
      const nb=S.t<12?(Math.random()<.65?1:0):S.t<30?(Math.random()<.7?1:2):(Math.random()<.45?1:2);
      const ng=nb>=2?(Math.random()<.5?1:0):(Math.random()<.65?1:2);
      const cells=[];
      for(let i=0;i<nb;i++){const b=take('bad');cells.push({lane:lanes[i],txt:b[0],ok:false,why:b[1]})}
      for(let i=0;i<ng&&nb+i<3;i++)cells.push({lane:lanes[nb+i],txt:take('ok'),ok:true});
      if(!cells.length)cells.push({lane:lanes[0],txt:take('ok'),ok:true});
      S.rows.push({y:-.06,k:'t',cells,done:false});
      S.gap=.5-.09*Math.min(1,S.t/90);
    }
    function hurt(msg){
      S.lives--;S.combo=0;S.shake=.28;S.flash=.35;buzz(45);say(msg,'bad');hud();
      if(S.lives<=0){S.over=true;gmLater(finish,750)}
    }
    function hit(r){
      const c=r.cells.find(c=>c.lane===S.lane);
      if(r.k==='t'){
        if(!c)return;
        if(c.ok){S.combo++;const m=Math.min(4,1+Math.floor(S.combo/5)),p=5*m;S.score+=p;S.ok++;pop(S.lane,'+'+p,'#7CE0A5')}
        else{S.bug++;pop(S.lane,'✗','#FF7468');hurt(`✗ <b>${esc(c.txt)}</b> — это не 1С. ${esc(RN_BAD.find(b=>b[0]===c.txt)[1])}`)}
      }else{
        S.gates++;
        if(c.ok){S.gok++;S.combo+=2;S.score+=30;pop(S.lane,'+30','#7CE0A5');say(`✓ <b>${esc(c.txt)}</b>. ${esc(r.q.w)}`,'ok');}
        else{pop(S.lane,'✗','#FF7468');hurt(`✗ Верно: <b>${esc(r.q.o[r.q.a])}</b>. ${esc(r.q.w)}`)}
      }
      hud();
    }
    function update(dt){
      S.t+=dt;S.dist+=speed()*dt;
      S.px+=(laneX(S.lane)-S.px)*Math.min(1,dt*20);
      if(S.shake>0)S.shake-=dt;if(S.flash>0)S.flash-=dt;
      S.acc+=speed()*dt;
      if(S.acc>=S.gap){S.acc=0;spawn()}
      S.rows.forEach(r=>{r.y+=speed()*dt;if(!r.done&&r.y>=PY){r.done=true;hit(r)}});
      S.rows=S.rows.filter(r=>r.y<1.15);
      S.pops.forEach(p=>p.t+=dt);S.pops=S.pops.filter(p=>p.t<.8);
      if(S.t>=150&&!S.over){S.over=true;finish()}
    }
    const rr=(x,y,w,h,r)=>{cx.beginPath();cx.moveTo(x+r,y);cx.arcTo(x+w,y,x+w,y+h,r);cx.arcTo(x+w,y+h,x,y+h,r);cx.arcTo(x,y+h,x,y,r);cx.arcTo(x,y,x+w,y,r);cx.closePath()};
    const fitTxt=(t,maxW,px)=>{let s=px;do{cx.font=`700 ${s}px ${FM}`;if(cx.measureText(t).width<=maxW)break;s--}while(s>9);return s};
    function draw(){
      cx.setTransform(DPR,0,0,DPR,0,0);
      cx.clearRect(0,0,W,H);
      const sh=S.shake>0&&!calm()?(Math.random()-.5)*7:0;
      cx.save();cx.translate(sh,0);
      const bg=cx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0F1430');bg.addColorStop(1,'#1B2352');
      cx.fillStyle=bg;cx.fillRect(-10,0,W+20,H);
      /* разметка дороги */
      cx.strokeStyle='rgba(140,160,255,.22)';cx.lineWidth=2;cx.setLineDash([14,16]);cx.lineDashOffset=-(S.dist*H*.9)%30;
      for(let i=1;i<3;i++){cx.beginPath();cx.moveTo(i*W/3,0);cx.lineTo(i*W/3,H);cx.stroke()}
      cx.setLineDash([]);
      cx.strokeStyle='rgba(140,160,255,.07)';cx.lineWidth=1;
      const off=(S.dist*H)%40;for(let y=-40+off;y<H;y+=40){cx.beginPath();cx.moveTo(0,y);cx.lineTo(W,y);cx.stroke()}
      /* ряды */
      const lw=W/3;
      S.rows.forEach(r=>{
        const y=r.y*H;
        r.cells.forEach(c=>{
          const gate=r.k==='g',pw=lw-(gate?10:18),ph=gate?RH+10:RH,x=laneX(c.lane)-pw/2;
          rr(x,y-ph/2,pw,ph,12);
          cx.fillStyle=gate?'#2A2A52':'#243061';cx.fill();
          cx.lineWidth=gate?3:2;cx.strokeStyle=gate?'#FFD800':'#6C7BE0';cx.stroke();
          const px=fitTxt(c.txt,pw-14,gate?15:15);cx.fillStyle='#F2F4FF';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(c.txt,laneX(c.lane),y+1);
        });
      });
      /* игрок */
      const pw=46,py=PY*H;
      cx.fillStyle='rgba(0,0,0,.35)';cx.beginPath();cx.ellipse(S.px,py+28,22,6,0,0,7);cx.fill();
      rr(S.px-pw/2,py-pw/2,pw,pw,13);cx.fillStyle='#FFD800';cx.fill();cx.lineWidth=3;cx.strokeStyle='#10131C';cx.stroke();
      cx.fillStyle='#10131C';cx.font=`800 21px ${FB}`;cx.textAlign='center';cx.textBaseline='middle';cx.fillText('1С',S.px,py+1);
      cx.fillStyle='#E5372B';cx.beginPath();cx.arc(S.px+pw/2-3,py-pw/2+3,6,0,7);cx.fill();cx.lineWidth=2;cx.strokeStyle='#10131C';cx.stroke();
      /* всплывающие очки */
      S.pops.forEach(p=>{
        const k=p.t/.8;cx.globalAlpha=1-k;cx.fillStyle=p.col;cx.font=`800 22px ${FB}`;cx.textAlign='center';cx.fillText(p.txt,p.x,p.y*H-34-k*46);
      });cx.globalAlpha=1;
      cx.restore();
      if(S.flash>0){cx.fillStyle=`rgba(229,55,43,${Math.min(.4,S.flash)})`;cx.fillRect(0,0,W,H)}
      if(DBG())cv.dataset.s=JSON.stringify({lane:S.lane,lives:S.lives,t:+S.t.toFixed(1),over:S.over,rows:S.rows.filter(r=>!r.done).map(r=>({y:+r.y.toFixed(3),k:r.k,c:r.cells.map(c=>({l:c.lane,ok:c.ok}))}))});
    }
    let last=0;
    const loop=ts=>{
      GM.raf=requestAnimationFrame(loop);
      if(!last){last=ts;return}
      const dt=Math.min(.05,(ts-last)/1000);last=ts;
      if(!S.paused&&!S.over)update(dt);
      draw();
    };
    const setLane=l=>{if(S.paused||S.over)return;S.lane=Math.max(0,Math.min(2,l))};
    const pause=on=>{if(S.over)return;S.paused=on===undefined?!S.paused:on;OV.hidden=!S.paused;last=0};
    $('#rnP').onclick=()=>pause();OV.onclick=()=>pause(false);
    gmKeys(e=>{
      const k=e.key;
      if(k==='ArrowLeft'||k==='a'||k==='A'||k==='ф'||k==='Ф'){e.preventDefault();setLane(S.lane-1)}
      else if(k==='ArrowRight'||k==='d'||k==='D'||k==='в'||k==='В'){e.preventDefault();setLane(S.lane+1)}
      else if(k===' '||k==='Escape'||k==='p'){e.preventDefault();pause()}
    });
    /* свайпы и касания по дорожкам */
    let sx=null,moved=false;
    gmOn(cv,'pointerdown',e=>{sx=e.clientX;moved=false;if(S.paused)pause(false)});
    gmOn(cv,'pointermove',e=>{if(sx===null)return;const dx=e.clientX-sx;if(Math.abs(dx)>26){moved=true;setLane(S.lane+(dx>0?1:-1));sx=e.clientX}});
    gmOn(cv,'pointerup',e=>{
      if(sx!==null&&!moved){const r=cv.getBoundingClientRect();setLane(Math.min(2,Math.floor((e.clientX-r.left)/(r.width/3))))}
      sx=null;
    });
    gmOn(cv,'pointercancel',()=>{sx=null});
    gmOn(document,'visibilitychange',()=>{if(document.hidden)pause(true)});
    hud();say('Лови настоящий код 1С. Не задень чужой синтаксис!','');
    GM.raf=requestAnimationFrame(loop);
    function finish(){
      if(!GM.raf&&!stage())return;
      const res=gameFinish('runner',S.score,Math.min(25,Math.floor(S.score/40)));
      gmResult(g,S.score,res,gmStat(S.ok,'кусочков кода')+gmStat(S.bug,'багов задето')+gmStat(S.gok+'/'+S.gates,'ворот верно'),S.t>=150&&S.lives>0?{title:'Смена окончена'}:null);
    }
  }
};

/* ======================= 2. СЛОВО ДНЯ ======================= */
/* слова по 5–6 букв, порядок перемешан: слово дня = номер дня по кругу */
const WD_WORDS=[
  ['ОТЧЁТ','Объект, который только показывает данные: таблицей или диаграммой.'],
  ['КЛИЕНТ','Бывает тонкий, толстый и веб. Это программа, в которой работает пользователь.'],
  ['ПЕРЕМ','Слово, которым в коде объявляют переменную.'],
  ['ЗАПРОС','Текст на особом языке, которым достают данные из базы: ВЫБРАТЬ … ИЗ …'],
  ['МОДУЛЬ','Здесь пишут программу на языке 1С. Бывает у объекта, у формы и у всей конфигурации.'],
  ['ТОГДА','Слово после условия: Если Сумма > 0 …'],
  ['СКЛАД','Измерение регистра остатков: где именно лежит товар.'],
  ['ИСТИНА','Одно из двух значений типа Булево. Второе — Ложь.'],
  ['ФОРМА','Окно, в котором пользователь видит и вводит данные объекта.'],
  ['СЕРВЕР','«Кухня» 1С: хранит данные и выполняет запросы.'],
  ['КНОПКА','Элемент формы: нажал — и сработала команда.'],
  ['ОТКАЗ','Параметр обработчика ПередЗаписью. Поставь Истина — запись отменится.'],
  ['СТРОКА','Тип данных для текста. Значения пишут в двойных кавычках.'],
  ['РЕСУРС','Поле регистра накопления: что именно считаем — штуки или рубли.'],
  ['НОВЫЙ','Слово, которым создают объект: … Запрос; … Структура;'],
  ['ССЫЛКА','Указатель на элемент справочника или документ в базе.'],
  ['РЕЖИМ','Конфигуратор и Предприятие — два таких режима работы.'],
  ['ЧИСЛО','Тип данных для количеств и сумм.'],
  ['ДЕРЕВО','В Конфигураторе слева такое: в нём лежат объекты конфигурации.'],
  ['ИНАЧЕ','Ветка условия, которая сработает, если проверка оказалась ложной.'],
  ['ТОЧКА','Знак между «Объект» и «Цена»: Объект.Цена.'],
  ['БУЛЕВО','Тип данных с двумя значениями: Истина и Ложь.'],
  ['СПИСОК','Справочник — это постоянный такой: товары, клиенты, сотрудники.'],
  ['КОНЕЦ','Слово в начале закрывающих команд: …Если, …Цикла, …Процедуры.'],
  ['ЗАПИСЬ','Сохранение объекта в базу. Метод так и называется: Записать().']
];
const wdNorm=s=>String(s).toUpperCase().replace(/Ё/g,'Е');
const wdEntry=d=>{const n=Math.floor(Date.UTC(+d.slice(0,4),+d.slice(5,7)-1,+d.slice(8,10))/864e5);return WD_WORDS[((n%WD_WORDS.length)+WD_WORDS.length)%WD_WORDS.length]};
function wordDay(){
  const r=GR('word'),t=today();
  if(!r.day||r.day.d!==t)r.day={d:t,rows:[],done:false,win:false};
  return r.day;
}
function wdEval(guess,ans){
  const n=ans.length,res=Array(n).fill('a'),left={};
  for(let i=0;i<n;i++){if(guess[i]===ans[i])res[i]='c';else left[ans[i]]=(left[ans[i]]||0)+1}
  for(let i=0;i<n;i++){if(res[i]==='c')continue;if(left[guess[i]]>0){res[i]='p';left[guess[i]]--}}
  return res;
}
const WD_KB=['ЙЦУКЕНГШЩЗХЪ','ФЫВАПРОЛДЖЭ','ЯЧСМИТЬБЮ'];
const WD_CODE={KeyQ:'Й',KeyW:'Ц',KeyE:'У',KeyR:'К',KeyT:'Е',KeyY:'Н',KeyU:'Г',KeyI:'Ш',KeyO:'Щ',KeyP:'З',BracketLeft:'Х',BracketRight:'Ъ',KeyA:'Ф',KeyS:'Ы',KeyD:'В',KeyF:'А',KeyG:'П',KeyH:'Р',KeyJ:'О',KeyK:'Л',KeyL:'Д',Semicolon:'Ж',Quote:'Э',KeyZ:'Я',KeyX:'Ч',KeyC:'С',KeyV:'М',KeyB:'И',KeyN:'Т',KeyM:'Ь',Comma:'Б',Period:'Ю'};
const wdCopy=txt=>{
  const done=()=>toast('Результат скопирован');
  try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(txt).then(done,()=>wdCopyOld(txt,done));return}}catch(e){}
  wdCopyOld(txt,done);
};
function wdCopyOld(txt,done){
  try{const t=document.createElement('textarea');t.value=txt;t.style.cssText='position:fixed;left:-999px;top:0';document.body.appendChild(t);t.select();document.execCommand('copy');t.remove();done()}catch(e){toast('Не получилось скопировать')}
}
GAME_START.word=function(){wordGame('daily')};
function wordGame(mode){
  const g=gameDef('word'),daily=mode==='daily';
  const wd=wordDay();
  let entry=daily?wdEntry(today()):pick(WD_WORDS.filter(w=>w[0]!==wdEntry(today())[0]));
  const ans=entry[0],key=wdNorm(ans),n=key.length,hint=entry[1];
  let rows=daily?wd.rows.slice():[],cur='',win=rows.includes(key),over=win||rows.length>=6,busy=false;
  const ks={};
  const rank={a:1,p:2,c:3};
  rows.forEach(w=>wdEval(w,key).forEach((st,i)=>{if((rank[ks[w[i]]]||0)<rank[st])ks[w[i]]=st}));
  stage().innerHTML=`<div class="card wd-hint" style="--gc:${g.c}"><div class="row between"><b>${daily?'Слово дня':'Тренировка'}</b><span class="chip">${n} ${plural(n,'буква','буквы','букв')}</span></div>
    <p id="wdH"></p></div>
    <div class="wd-board" id="wdB" style="--n:${n}"></div>
    <div class="wd-msg" id="wdM" aria-live="polite"></div>
    <div class="wd-kb" id="wdK"></div><div id="wdE"></div>`;
  if(DBG())stage().dataset.ans=key;
  const hintTxt=()=>`${esc(hint)}${rows.length>=3&&!over?`<span class="wd-h2">Первая буква: <b>${esc(ans[0])}</b></span>`:''}`;
  const paintBoard=rev=>{
    let h='';
    for(let r=0;r<6;r++){
      let cells='';
      if(r<rows.length){
        const ev=wdEval(rows[r],key);
        for(let i=0;i<n;i++)cells+=`<i class="wd-c ${ev[i]}${rev===r?' rev':''}" style="--d:${i*.28}s"><b>${rows[r][i]}</b></i>`;
      }else{
        for(let i=0;i<n;i++){const ch=r===rows.length?cur[i]:'';cells+=`<i class="wd-c${ch?' f':''}"><b>${ch||''}</b></i>`}
      }
      h+=`<div class="wd-r" data-r="${r}">${cells}</div>`;
    }
    $('#wdB').innerHTML=h;
    $('#wdH').innerHTML=hintTxt();
  };
  const paintKb=()=>{
    $('#wdK').innerHTML=WD_KB.map((row,i)=>`<div class="wd-kr">${i===2?`<button class="wd-k wide" data-k="ENTER" aria-label="Ввод">Ввод</button>`:''}${[...row].map(ch=>`<button class="wd-k ${ks[ch]||''}" data-k="${ch}">${ch}</button>`).join('')}${i===2?`<button class="wd-k wide" data-k="BACK" aria-label="Стереть">⌫</button>`:''}</div>`).join('');
  };
  const msg=(t,bad)=>{const m=$('#wdM');m.textContent=t||'';m.className='wd-msg'+(bad?' bad':'')};
  const shakeRow=()=>{const r=$(`.wd-r[data-r="${rows.length}"]`);retrig(r,'shake')};
  const type=ch=>{if(over||busy||cur.length>=n)return;cur+=ch;paintBoard();msg('')};
  const back=()=>{if(over||busy||!cur)return;cur=cur.slice(0,-1);paintBoard()};
  const enter=()=>{
    if(over||busy)return;
    if(cur.length<n){msg(`Нужно ${n} ${plural(n,'буква','буквы','букв')} — пока ${cur.length}`,true);buzz(20);shakeRow();return}
    const w=cur;rows.push(w);cur='';
    const ev=wdEval(w,key);
    ev.forEach((st,i)=>{if((rank[ks[w[i]]]||0)<rank[st])ks[w[i]]=st});
    win=w===key;over=win||rows.length>=6;
    if(daily){wd.rows=rows.slice();if(!over)save()}
    busy=true;paintBoard(rows.length-1);msg('');
    const wait=calm()?60:n*280+380;
    gmLater(()=>{busy=false;paintKb();paintBoard();if(over)finish();else if(rows.length===3)msg('Открыта первая буква — смотри подсказку.')},wait);
  };
  const press=k=>{if(k==='ENTER')enter();else if(k==='BACK')back();else type(k)};
  function shareTxt(){
    const d=today();
    const g=rows.map(w=>wdEval(w,key).map(s=>s==='c'?'🟩':s==='p'?'🟨':'⬛').join('')).join('\n');
    return `1С Квест · Слово дня ${d.slice(8)}.${d.slice(5,7)} · ${win?rows.length:'X'}/6\n${g}`;
  }
  function endPanel(res,fresh){
    const tries=rows.length,e=$('#wdE');
    const wins=GR('word').wins||0,ws=GR('word').ws||0;
    e.innerHTML=`<div class="card edge wd-end ${win?'win':'lose'}" style="--gc:${g.c}">
      <div class="gm-big">${win?['🤯','🚀','🎯','😎','👍','😅'][Math.min(5,tries-1)]:'😵'}</div>
      <h2>${win?(tries===1?'С первой попытки!':`Угадано за ${tries} из 6`):'Не угадано'}</h2>
      <p class="mut">${win?'Слово':'Слово было'}: <b class="wd-ans">${esc(ans)}</b>. ${esc(hint)}</p>
      ${daily?`<div class="gm-lines">${gmStat(wins,'слов угадано')}${gmStat(ws,'подряд')}${gmStat(GR('word').plays,'игр')}</div>${gmXpLine(res)}`:'<div class="mut sm">Тренировка — без опыта и рекордов.</div>'}
      <div class="stack" style="gap:10px"><button class="btn pri block" id="wdCopy">Скопировать результат</button><button class="btn ghost block" id="wdPr">${daily?'Потренироваться на другом слове':'Ещё одно слово'}</button><a class="btn ghost block" href="#/games" style="text-decoration:none">К играм</a></div>
      ${daily?'<div class="mut sm" style="text-align:center;margin-top:10px">Новое слово дня — завтра.</div>':''}</div>`;
    $('#wdCopy').onclick=()=>wdCopy(shareTxt());
    $('#wdPr').onclick=()=>{gameStop();wordGame('practice')};
    if(fresh&&win)confetti(innerWidth/2,innerHeight*.35,50);
    gmLater(()=>{const el=$('#wdE');if(el&&el.scrollIntoView)el.scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'})},120);
  }
  function finish(fresh=true){
    let res=null;
    if(daily&&fresh){
      const r=GR('word'),tries=rows.length,t=today();
      wd.done=true;wd.win=win;
      const extra={wins:(r.wins||0)+(win?1:0)};
      if(win){extra.ws=(r.wl===dayKey(Date.now()-864e5)?(r.ws||0)+1:1);extra.wl=t}else extra.ws=0;
      res=gameFinish('word',win?(7-tries)*100:0,win?[25,22,19,16,13,10][tries-1]:3,extra);
    }
    endPanel(res,fresh);
    $('#wdM').textContent='';
  }
  paintBoard();paintKb();
  gmOn($('#wdK'),'click',e=>{const b=e.target.closest('.wd-k');if(b)press(b.dataset.k)});
  gmKeys(e=>{
    if(e.key==='Enter'){e.preventDefault();enter();return}
    if(e.key==='Backspace'){e.preventDefault();back();return}
    let ch=null;
    if(/^[А-Яа-яЁё]$/.test(e.key))ch=wdNorm(e.key);
    else if(WD_CODE[e.code]&&!e.key.startsWith('Arrow'))ch=WD_CODE[e.code];
    if(ch&&WD_KB.some(r=>r.includes(ch))){e.preventDefault();type(ch)}
  });
  if(over){if(daily&&!wd.done)finish();else endPanel(null,false)}
  else if(rows.length)msg('Продолжай — это сегодняшнее слово.');
}

/* ======================= 3. БОСС-БИТВА ======================= */
const BL_TYPES=[['cat','Справочник'],['doc','Документ'],['reg','Регистр'],['enum','Перечисление'],['rep','Отчёт']];
const BL_WHY={
  cat:'Справочник — постоянный список: кто и что у нас есть.',
  doc:'Документ — событие с датой. Его проводят, и он оставляет след в регистрах.',
  reg:'Регистр — хранилище цифр: остатки и обороты, которые копят документы.',
  enum:'Перечисление — несколько готовых значений, которые не меняются.',
  rep:'Отчёт ничего не хранит: он только показывает данные из регистров и справочников.'
};
const BL_ITEMS=[
  ['Список сотрудников','cat'],['Каталог товаров','cat'],['Список клиентов','cat'],['Перечень складов','cat'],['Список банков','cat'],['Список валют','cat'],['Список поставщиков','cat'],['Единицы измерения: шт, кг, л','cat'],['Список организаций','cat'],['Список статей расходов','cat'],
  ['Накладная на продажу','doc'],['Приходный кассовый ордер','doc'],['Заказ покупателя','doc'],['Поступление товаров','doc'],['Приказ о приёме на работу','doc'],['Счёт на оплату','doc'],['Акт выполненных работ','doc'],['Расходный кассовый ордер','doc'],['Бронь экскурсии на 12 июня','doc'],['Авансовый отчёт сотрудника','doc'],
  ['Остатки товаров на складах','reg'],['История продаж по дням','reg'],['Курсы валют по датам','reg'],['Взаиморасчёты с клиентами','reg'],['Цены товаров на каждую дату','reg'],['Накопленная выручка по месяцам','reg'],['Остатки денег в кассе','reg'],
  ['Способы оплаты: наличные / карта','enum'],['Статусы заказа: новый, оплачен, отгружен','enum'],['Пол: мужской / женский','enum'],['Дни недели','enum'],['Месяцы года','enum'],['Виды скидок: сезонная, накопительная','enum'],
  ['Ведомость по остаткам товаров','rep'],['Отчёт по продажам за месяц','rep'],['Оборотно-сальдовая ведомость','rep'],['Рейтинг лучших менеджеров','rep'],['Анализ прибыли по товарам','rep'],['Отчёт по кассе за день','rep']
];
const BUGS=[
  {c:['Если Сумма > 1000','    Скидка = 10;','Иначе','    Скидка = 0;','КонецЕсли;'],b:0,w:'После условия нужно слово «Тогда»: Если Сумма > 1000 Тогда.'},
  {c:['Цена = 100;','Количество = 3','Сумма = Цена * Количество;','Сообщить(Сумма);'],b:1,w:'В конце каждой команды ставится точка с запятой. Без неё две строки слипаются.'},
  {c:['Если Сумма == 1000 Тогда','    Сообщить("Ровно тысяча");','КонецЕсли;'],b:0,w:'В 1С сравнивают одним знаком «=». Двойное «==» — из других языков.'},
  {c:['Если Статус != "Новый" Тогда','    Сообщить("Заказ уже в работе");','КонецЕсли;'],b:0,w:'«Не равно» в 1С пишется «<>», а не «!=».'},
  {c:['Если Цена > 0 && Количество > 0 Тогда','    Сумма = Цена * Количество;','КонецЕсли;'],b:0,w:'Логическое «и» в 1С — слово И, а не &&.'},
  {c:['Процедура Приветствие()',"    Сообщить('Привет, мир!');",'КонецПроцедуры'],b:1,w:'Строки в 1С пишут в двойных кавычках: "Привет, мир!".'},
  {c:['Для Каждого Стр Из СписокТоваров','    Итого = Итого + Стр.Сумма;','КонецЦикла;'],b:0,w:'Заголовок цикла заканчивается словом «Цикл».'},
  {c:['Функция ПосчитатьСумму(Цена, Количество)','    return Цена * Количество;','КонецФункции'],b:1,w:'Значение из функции возвращает слово «Возврат», а не return.'},
  {c:['Процедура ПередЗаписью(Отказ)','    Если Не ЗначениеЗаполнено(Наименование) Тогда','        Отказ = Да;','    КонецЕсли;','КонецПроцедуры'],b:2,w:'«Да» в 1С не существует. Логические значения — Истина и Ложь.'},
  {c:['Цена = 10;','Количество = 2;','Сообщить Цена * Количество;'],b:2,w:'Сообщить — процедура, значит, аргумент идёт в скобках: Сообщить(Цена * Количество);'},
  {c:['Сумма = 0;','Для Каждого Стр Из Товары Цикл','    Сумма = Сумма + Стр.Цена;','КонецПроцедуры;'],b:3,w:'Цикл закрывается словом «КонецЦикла», а не «КонецПроцедуры».'},
  {c:['Процедура ПоказатьИтог(Сумма)','    Сообщить("Итого: " & Сумма);','КонецПроцедуры'],b:1,w:'Строки склеивают плюсом, а число превращают в строку: "Итого: " + Строка(Сумма).'},
  {c:['Элемент = Справочники.Товары.СоздатьЭлемент();','Элемент.Наименование = "Хлеб";','Элемент.Записать;'],b:2,w:'У метода всегда ставят скобки, даже пустые: Записать().'},
  {c:['Цена = 12,5;','Количество = 4;','Сумма = Цена * Количество;'],b:0,w:'Дробные числа в коде пишут через точку: 12.5.'},
  {c:['&НаСервер','Процедура ПосчитатьНаСервере()','    Сообщить("Считаю на сервере");','КонецПроцедуры'],b:0,w:'Директива называется &НаСервере — с окончанием «е».'},
  {c:['Попытка','    Результат = 10 / Делитель;','Исключение','    Сообщить(ОписаниеОшибки());','КонецПопытка;'],b:4,w:'Блок заканчивается словом «КонецПопытки».'},
  {c:['Для Сч = 1 До 10 Цикл','    Сообщить(Сч);','КонецЦикла;'],b:0,w:'В цикле со счётчиком пишут «По»: Для Сч = 1 По 10 Цикл.'},
  {c:['Цена = 20;','Количество = 3;','Цена * Количество = Сумма;','Сообщить(Сумма);'],b:2,w:'Слева от «=» стоит то, чему присваиваем: Сумма = Цена * Количество;'},
  {c:['Если Сумма > 1000 Тогда','    Скидка = 10;','Иначе Если Сумма > 500 Тогда','    Скидка = 5;','КонецЕсли;'],b:2,w:'Вторая ветка пишется слитно: ИначеЕсли.'},
  {c:['Функция Двойное(Число)','    Возврат Число * 2;','КонецПроцедуры'],b:2,w:'Функция заканчивается словом «КонецФункции».'}
];
const BOSSES=[
  {n:'Баг-монстр',e:'🐛',intro:'Я сломаю весь твой код!',hurt:['Ай! Мой синтаксис!','Откуда ты это знаешь?!','Фу, документация…'],hit:['Хе-хе, опечатка!','Забыл «Тогда»?','Ещё один баг для коллекции!'],die:'Меня… исправили…'},
  {n:'Зациклившийся Цикл',e:'🌀',intro:'Ты не выйдешь отсюда. Никогда. Никогда…',hurt:['Меня остановили?!','КонецЦикла… нет!','Прервать;'],hit:['Крутимся дальше!','Ещё круг!','Бесконечность твоя!'],die:'Цикл завершён.'},
  {n:'Гидра Отказа',e:'🐉',intro:'Отказ! Отказ! Отказ!',hurt:['Одна голова долой!','Проведено… против меня!','Грр, регистр!'],hit:['Запись отменена!','Не пройдёшь проведение!','Отказ = Истина!'],die:'Отказ… снят.'},
  {n:'Призрак Неопределено',e:'👻',intro:'Бууу… а значения-то нет.',hurt:['Я не определён!','Значение нашлось?!','Исчезаю…'],hit:['Пустота!','Где твоё значение?','Бууу!'],die:'Заполнено. Я свободен.'},
  {n:'Кракен Запросов',e:'🐙',intro:'Мои щупальца — в каждой таблице!',hurt:['Ай, индекс!','Выборка пуста!','Отпусти базу!'],hit:['СОЕДИНЕНИЕ!','Вложенный запрос!','Блокировка!'],die:'Запрос завершён.'}
];
function bossPool(){
  const q=[],gb=[];
  LESSONS.forEach(({l})=>l.test.forEach(t=>{
    if(t.o&&t.o.length>=2)q.push({k:'q',q:t.q,o:t.o,a:t.a,e:t.e,w:t.w,code:t.code});
    else if(t.t==='bug'&&t.code)gb.push({k:'g',q:t.q||'Найди строку с ошибкой:',code:t.code.split('\n'),a:t.a,e:t.e,w:t.w});
  }));
  BUGS.forEach(b=>gb.push({k:'g',q:'Найди строку с ошибкой:',code:b.c,a:b.b,e:b.w,w:b.w}));
  const c=BL_ITEMS.map(([txt,k])=>({k:'c',txt,a:k}));
  return {q:shuffle(q),g:shuffle(gb),c:shuffle(c)};
}
GAME_START.boss=function(){
  const g=gameDef('boss');
  gmIntro(g,[
    'Перед тобой босс — Баг-монстр. У него 100 HP, у тебя 3 жизни.',
    'Отвечай на вопросы из уроков, находи строку с ошибкой, определяй объекты 1С.',
    '<b>Верно</b> — ты бьёшь босса (быстрее ответ — сильнее удар). <b>Ошибка или время вышло</b> — босс бьёт тебя.',
    'Победишь — получишь опыт. После каждого ответа я объясню, как правильно. На компьютере: клавиши 1–5 и Enter.'
  ],run);
  function run(){
    const boss=pick(BOSSES),pool=bossPool();
    const PLAN=['q','q','g','q','c','q','g','c','q','g','q','c'];
    let rd=0,hp=100,lives=3,combo=0,hits=0,miss=0,dmgSum=0,speedSum=0,locked=false,t0=0,limit=20000,cur=null,over=false;
    const nextQ=()=>{
      const kind=PLAN[rd%PLAN.length];
      const arr=pool[kind];if(!arr.length)pool[kind]=kind==='q'?bossPool().q:kind==='g'?bossPool().g:bossPool().c;
      return pool[kind].pop();
    };
    stage().innerHTML=`<div class="gm-top"><span class="pill gm-hearts" id="bsH"></span><span class="pill bs-rd" id="bsR"></span><span class="pill">${ic('bolt')}<b id="bsS">0</b></span></div>
    <div class="bs-arena" id="bsA" style="--gc:${g.c}">
      <div class="bs-bn"><b>${esc(boss.n)}</b><span id="bsHpT">100 HP</span></div>
      <div class="bs-hp"><i id="bsHp"></i></div>
      <div class="bs-fig"><div class="bs-em" id="bsE">${boss.e}</div><div class="bs-fl" id="bsFl"></div></div>
      <div class="bs-say" id="bsSay">${esc(boss.intro)}</div>
    </div>
    <div class="gm-bar bs-time" id="bsTb"><i id="bsT"></i></div>
    <div id="bsBody"></div>`;
    const hud=()=>{
      $('#bsH').innerHTML=hearts3(lives);$('#bsR').textContent='Раунд '+(rd+1);
      $('#bsHp').style.width=Math.max(0,hp)+'%';$('#bsHpT').textContent=Math.max(0,hp)+' HP';
      $('#bsS').textContent=dmgSum*2;
    };
    const say=t=>{const e=$('#bsSay');e.textContent=t;retrig(e,'pop')};
    const floatTxt=(t,cls)=>{const f=document.createElement('span');f.className='bs-f '+cls;f.textContent=t;$('#bsFl').appendChild(f);setTimeout(()=>f.remove(),1000)};
    const LIMS={q:22000,g:28000,c:12000};
    function show(){
      cur=nextQ();locked=false;t0=Date.now();limit=LIMS[cur.k];hud();
      let h='';
      if(cur.k==='q'){
        cur.os=shuffle(cur.o.map((t,i)=>({t,i})));
        h=`<div class="card bs-q"><span class="chip">Вопрос</span><h2>${inl(cur.q)}</h2>${cur.code?codeBlock(cur.code):''}
        <div class="bs-opts">${cur.os.map((o,k)=>`<button class="bs-o" data-i="${o.i}"><small>${k+1}</small>${inl(o.t)}</button>`).join('')}</div></div>`;
      }else if(cur.k==='g'){
        h=`<div class="card bs-q"><span class="chip">Найди баг</span><h2>${inl(cur.q)}</h2>
        <div class="code gm-code">${cur.code.map((l,k)=>`<button class="gm-ln" data-i="${k}"><span class="no">${k+1}</span><span class="tx">${hl(l)||'&#8203;'}</span></button>`).join('')}</div></div>`;
      }else{
        h=`<div class="card bs-q"><span class="chip">Объект 1С</span><h2>Чем это станет в 1С?</h2><div class="bs-item">${esc(cur.txt)}</div>
        <div class="bs-opts c5">${BL_TYPES.map((t,k)=>`<button class="bs-o" data-i="${t[0]}"><small>${k+1}</small>${t[1]}</button>`).join('')}</div></div>`;
      }
      $('#bsBody').innerHTML=h+'<div id="bsX"></div>';
      $$('.bs-o',stage()).forEach(b=>b.onclick=()=>pickAns(b.dataset.i,b));
      $$('.gm-ln',stage()).forEach(b=>b.onclick=()=>pickAns(+b.dataset.i,b));
      if(DBG()){const ok=String(cur.a);$$('.bs-o,.gm-ln',stage()).forEach(b=>{if(String(b.dataset.i)===ok)b.dataset.ok='1'})}
    }
    function pickAns(i,btn){
      if(locked||over)return;locked=true;
      const ok=cur.k==='c'?i===cur.a:+i===cur.a;
      const left=Math.max(0,limit-(Date.now()-t0));
      let expl;
      if(cur.k==='q'){
        $$('.bs-o',stage()).forEach(b=>{b.disabled=true;if(+b.dataset.i===cur.a)b.classList.add('good')});
        if(!ok&&btn)btn.classList.add('wrong');
        expl=ok?cur.e:`${cur.w||''} Верно: «${cur.o[cur.a]}». ${cur.e||''}`;
      }else if(cur.k==='g'){
        const lines=$$('.gm-ln',stage());lines.forEach(b=>b.disabled=true);
        lines[cur.a].classList.add('good');if(!ok&&btn)btn.classList.add('wrong');
        expl=ok?cur.e:`Ошибка была в строке ${cur.a+1}. ${cur.w||cur.e||''}`;
      }else{
        $$('.bs-o',stage()).forEach(b=>{b.disabled=true;if(b.dataset.i===cur.a)b.classList.add('good')});
        if(!ok&&btn)btn.classList.add('wrong');
        const nm=BL_TYPES.find(t=>t[0]===cur.a)[1];
        expl=(ok?'Верно. ':`«${cur.txt}» — это ${nm}. `)+BL_WHY[cur.a];
      }
      resolve(ok,left,expl,i===-1);
    }
    function resolve(ok,left,expl,timeout){
      let note;
      if(ok){
        const sp=Math.round(Math.max(0,Math.min(1,(left-limit*.45)/(limit*.55)))*6),dmg=12+sp+Math.min(6,combo*2);
        combo++;hits++;hp-=dmg;dmgSum+=dmg;speedSum+=sp;
        floatTxt('−'+dmg,'dmg');retrig($('#bsE'),'hit');say(pick(boss.hurt));
        note=`<b>Удар −${dmg}!</b>${combo>1?` Серия ${combo}.`:''}`;
      }else{
        lives--;combo=0;miss++;buzz(40);
        retrig($('#bsE'),'atk');retrig($('#bsA'),'hurt');say(timeout?'Время вышло — ха-ха!':pick(boss.hit));
        note=timeout?'<b>Время вышло.</b>':'<b>Мимо.</b>';
      }
      hud();
      const end=hp<=0||lives<=0;
      $('#bsX').innerHTML=`<div class="gm-fb ${ok?'ok':'bad'}" style="margin-top:12px">${note} ${inl(expl||'')}</div>
      <button class="btn pri block" id="bsN" style="margin-top:12px">${end?'К итогам':'Дальше'}</button>`;
      $('#bsN').onclick=()=>next();
      const nb=$('#bsN');if(nb&&nb.scrollIntoView)nb.scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'});
      if(end)over=true;
    }
    function next(){
      if(over){finish();return}
      rd++;show();
    }
    gmTimer(()=>{
      if(locked||over)return;
      const left=Math.max(0,limit-(Date.now()-t0));
      $('#bsT').style.width=left/limit*100+'%';
      $('#bsTb').classList.toggle('low',left<5000);
      if(left<=0){locked=true;
        if(cur.k==='q')$$('.bs-o',stage()).forEach(b=>{b.disabled=true;if(+b.dataset.i===cur.a)b.classList.add('good')});
        else if(cur.k==='g'){const ls=$$('.gm-ln',stage());ls.forEach(b=>b.disabled=true);ls[cur.a].classList.add('good')}
        else $$('.bs-o',stage()).forEach(b=>{b.disabled=true;if(b.dataset.i===cur.a)b.classList.add('good')});
        const ans=cur.k==='q'?`Верно: «${cur.o[cur.a]}». ${cur.e||''}`:cur.k==='g'?`Ошибка была в строке ${cur.a+1}. ${cur.w||''}`:`«${cur.txt}» — это ${BL_TYPES.find(t=>t[0]===cur.a)[1]}. ${BL_WHY[cur.a]}`;
        resolve(false,0,ans,true)}
    },100);
    gmKeys(e=>{
      if(e.key==='Enter'||e.key===' '){const n=$('#bsN');if(n){e.preventDefault();n.click()}return}
      const k=+e.key;if(!(k>=1&&k<=5)||locked)return;
      const b=$$('.bs-o',stage())[k-1];if(b&&!b.disabled){e.preventDefault();b.click()}
    });
    function finish(){
      const won=hp<=0;
      const score=dmgSum*2+(won?lives*50+100:0);
      const r=GR('boss'),extra={};
      if(won){extra.won=(r.won||0)+1;if(miss===0)extra.clean=(r.clean||0)+1}
      const want=won?Math.min(25,14+lives*4):Math.min(8,hits*2);
      const res=gameFinish('boss',score,want,extra);
      gmResult(g,score,res,gmStat(hits,'ударов')+gmStat(miss,'ошибок')+gmStat(lives,'жизней осталось'),
        won?{emoji:boss.e==='🐛'?'🏅':'🏆',title:`«${boss.n}» побеждён!`}:{emoji:'💀',title:`«${boss.n}» оказался сильнее`});
    }
    hud();show();
  }
};

/* ======================= 4. СОБЕРИ КОД ======================= */
/* s — части строки по порядку (через |), x — лишние части-ловушки, e — пояснение */
const BC_OWN=[
  {q:'Выведи сообщение «Привет»:',s:'Сообщить|(|"Привет"|)|;',x:['Вывести','«Привет»'],e:'Сообщить() — процедура вывода. Текст в двойных кавычках, команда заканчивается «;».'},
  {q:'Объяви переменную Итого:',s:'Перем|Итого|;',x:['Var','Итого ='],e:'Переменную объявляют словом «Перем».'},
  {q:'Скидка — это десятая часть суммы (Сумма × 0.1):',s:'Скидка|=|Сумма|*|0.1|;',x:['0,1','&'],e:'Дробные числа пишут через точку: 0.1.'},
  {q:'Условие: статус не равен «Новый»:',s:'Если|Статус|<>|"Новый"|Тогда',x:['!=','Иначе'],e:'«Не равно» в 1С — «<>»; после условия идёт «Тогда».'},
  {q:'Условие: цена больше нуля И количество больше нуля:',s:'Если|Цена|>|0|И|Количество|>|0|Тогда',x:['&&','ИЛИ'],e:'«И» в 1С — слово. Знак «&&» из других языков.'},
  {q:'Цикл со счётчиком от 1 до 10:',s:'Для|Сч|=|1|По|10|Цикл',x:['До','Каждого'],e:'В цикле со счётчиком пишут «По».'},
  {q:'Объяви экспортную функцию Сумма с двумя параметрами:',s:'Функция|Сумма|(|Цена|,|Количество|)|Экспорт',x:['Процедура','Возврат'],e:'Заголовок: слово «Функция», имя, параметры в скобках, затем «Экспорт».'},
  {q:'Создай структуру в переменной Данные:',s:'Данные|=|Новый|Структура|;',x:['Создать','Перем'],e:'Объекты создают словом «Новый».'},
  {q:'Вызови серверную функцию и положи результат в Итог:',s:'Итог|=|ПосчитатьНаСервере|(|Цена|)|;',x:['&НаСервере','Вызвать'],e:'Серверную функцию вызывают как обычную: Имя(параметры).'},
  {q:'Выведи «Итого: » и сумму как строку:',s:'Сообщить|(|"Итого: "|+|Строка(Сумма)|)|;',x:['&','Текст(Сумма)'],e:'Строки склеивают плюсом, а число превращают в строку функцией Строка().'},
  {q:'Выйди из цикла, если сумма строки равна нулю:',s:'Если|Стр.Сумма|=|0|Тогда|Прервать|;|КонецЕсли|;',x:['Выйти','Стоп'],e:'Выйти из цикла можно командой «Прервать».'},
  {q:'Запиши в Дата текущую дату:',s:'Дата|=|ТекущаяДата|(|)|;',x:['Сегодня','Now'],e:'ТекущаяДата() возвращает дату и время компьютера.'},
  {q:'Узнай длину строки Текст:',s:'Длина|=|СтрДлина|(|Текст|)|;',x:['Размер','Длина(Текст)'],e:'Длину строки считает функция СтрДлина().'},
  {q:'Найди товар «Хлеб» по наименованию:',s:'Ссылка|=|Справочники.Товары.НайтиПоНаименованию|(|"Хлеб"|)|;',x:['Найти','Справочник'],e:'У менеджера справочника есть НайтиПоНаименованию().'},
  {q:'Создай новый документ «Продажа»:',s:'Документ|=|Документы.Продажа.СоздатьДокумент|(|)|;',x:['СоздатьЭлемент','Новый'],e:'Документ создают через менеджер: Документы.Имя.СоздатьДокумент().'},
  {q:'Проведи документ при записи:',s:'Документ.Записать|(|РежимЗаписиДокумента.Проведение|)|;',x:['Документ.Провести','РежимЗаписи.Проведение'],e:'Провести документ — записать его в режиме «Проведение».'},
  {q:'Запрос: все поля справочника «Товары»:',s:'ВЫБРАТЬ|*|ИЗ|Справочник.Товары',x:['SELECT','Таблица.Товары'],e:'ВЫБРАТЬ … ИЗ … — основа любого запроса.'},
  {q:'Запрос: наименования товаров под коротким именем Т:',s:'ВЫБРАТЬ|Т.Наименование|ИЗ|Справочник.Товары|КАК|Т',x:['AS','ГДЕ'],e:'«КАК» задаёт короткий псевдоним таблицы.'},
  {q:'Запрос: наименования товаров с ценой больше 100:',s:'ВЫБРАТЬ|Наименование|ИЗ|Справочник.Товары|ГДЕ|Цена|>|100',x:['КОГДА','ПО'],e:'Условие отбора в запросе пишут после слова ГДЕ.'},
  {q:'Запрос: товары по алфавиту:',s:'ВЫБРАТЬ|Наименование|ИЗ|Справочник.Товары|УПОРЯДОЧИТЬ|ПО|Наименование',x:['СОРТИРОВАТЬ','ОТ'],e:'Сортировка в запросе — «УПОРЯДОЧИТЬ ПО».'},
  {q:'Условие запроса: цена больше параметра МинЦена:',s:'ГДЕ|Цена|>|&МинЦена',x:['@МинЦена','$МинЦена'],e:'Параметры запроса начинаются со знака «&».'},
  {q:'Запрос: первые 10 товаров:',s:'ВЫБРАТЬ|ПЕРВЫЕ|10|Наименование|ИЗ|Справочник.Товары',x:['TOP','ЛИМИТ'],e:'Ограничение числа строк — ПЕРВЫЕ N.'},
  {q:'Создай объект запроса:',s:'Запрос|=|Новый|Запрос|;',x:['Создать','Запрос()'],e:'Объект запроса создают словом «Новый».'},
  {q:'Выполни запрос и положи результат в Результат:',s:'Результат|=|Запрос.Выполнить|(|)|;',x:['Запрос.Запустить','Выбрать'],e:'Запрос.Выполнить() возвращает результат запроса.'},
  {q:'Обойди выборку из запроса:',s:'Пока|Выборка.Следующий|(|)|Цикл',x:['Для','Если'],e:'Следующий() двигает выборку и сообщает, есть ли ещё строки.'},
  {q:'Задай текст запроса:',s:'Запрос.Текст|=|"ВЫБРАТЬ 1"|;',x:['\'ВЫБРАТЬ 1\'',':='],e:'Текст запроса — обычная строка в двойных кавычках.'},
  {q:'Если значение не заполнено — отмени запись:',s:'Если|Не|ЗначениеЗаполнено|(|Наименование|)|Тогда|Отказ|=|Истина|;|КонецЕсли|;',x:['Ложь','Пусто'],e:'Отказ = Истина отменяет запись.'}
];
function bcPool(){
  const out=BC_OWN.map(p=>({q:p.q,s:p.s.split('|'),x:p.x,e:p.e,w:p.e}));
  LESSONS.forEach(({l})=>l.test.forEach(t=>{if(t.t==='b')out.push({q:t.q,s:t.s.split('|'),x:t.x||[],e:t.e||'',w:t.w||t.e||''})}));
  return out.filter(p=>p.s.length>=3);
}
GAME_START.build=function(){
  const g=gameDef('build');
  gmIntro(g,[
    'Нужно собрать строку кода 1С или запроса из кусочков.',
    'Нажимай на кусочки внизу — они встанут в строку по порядку. Нажми на кусочек в строке — он вернётся.',
    'Среди кусочков есть лишние — это ловушки.',
    '8 заданий. Две попытки на каждое: после первой ошибки я подсвечу верные места. Чем быстрее и точнее, тем больше очков.'
  ],run);
  function run(){
    const N=8;
    const set=shuffle(bcPool()).slice(0,N).sort((a,b)=>a.s.length-b.s.length);
    let r=0,score=0,firsts=0,seconds=0,fails=0,tries=0,t0=Date.now(),locked=false,placed=[],cur=null,tok=[];
    stage().innerHTML=`<div class="gm-top"><span class="pill bc-no" id="bcN"></span><span class="gm-clock bc-clock" id="bcC">0:00</span><span class="pill">${ic('bolt')}<b id="bcS">0</b></span></div>
    <div id="bcBody"></div>`;
    const clock=()=>{const s=Math.floor((Date.now()-t0)/1000);$('#bcC').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
    gmTimer(clock,500);
    function show(){
      cur=set[r];locked=false;tries=0;placed=[];
      let items=cur.s.concat(cur.x||[]).map((t,i)=>({t,i,used:false}));
      let sh=shuffle(items),guard=0;
      while(guard++<20&&sh.every((it,k)=>it.t===cur.s[k]))sh=shuffle(items);
      tok=sh;
      $('#bcN').textContent=`Задание ${r+1} из ${set.length}`;$('#bcS').textContent=score;
      $('#bcBody').innerHTML=`<div class="card bc-task"><h2>${inl(cur.q)}</h2></div>
      <div class="bc-line gm-hl" id="bcL" aria-label="Собранная строка"></div>
      <div id="bcX"></div>
      <div class="bc-pool gm-hl" id="bcP"></div>
      <div class="bc-acts"><button class="btn pri" id="bcOk" disabled>Проверить</button><button class="btn ghost" id="bcClr">Сбросить</button></div>`;
      $('#bcBody').classList.remove('fin');
      paint();
      $('#bcOk').onclick=check;$('#bcClr').onclick=()=>{if(locked)return;placed.forEach(i=>tok[i].used=false);placed=[];paint()};
      $('#bcP').onclick=e=>{const b=e.target.closest('.bc-t');if(!b||locked)return;const i=+b.dataset.i;if(tok[i].used)return;tok[i].used=true;placed.push(i);paint()};
      $('#bcL').onclick=e=>{const b=e.target.closest('.bc-t');if(!b||locked)return;const k=+b.dataset.k;tok[placed[k]].used=false;placed.splice(k,1);paint()};
      if(DBG())stage().dataset.ans=JSON.stringify(cur.s);
    }
    function paint(mark){
      const L=$('#bcL');
      L.innerHTML=placed.length?placed.map((i,k)=>`<button class="bc-t in${mark?' '+mark[k]:''}" data-k="${k}"><span class="tx">${hl(tok[i].t)||esc(tok[i].t)}</span></button>`).join(''):'<span class="bc-ph">Нажимай на кусочки ниже</span>';
      $('#bcP').innerHTML=tok.map((it,i)=>`<button class="bc-t${it.used?' used':''}" data-i="${i}" ${it.used?'tabindex="-1"':''}><span class="tx">${hl(it.t)||esc(it.t)}</span></button>`).join('');
      $('#bcOk').disabled=locked||!placed.length;
    }
    function check(){
      if(locked||!placed.length)return;
      const got=placed.map(i=>tok[i].t),ok=got.length===cur.s.length&&got.every((t,k)=>t===cur.s[k]);
      tries++;
      if(ok){
        locked=true;const pts=tries===1?100:60;score+=pts;if(tries===1)firsts++;else seconds++;
        paint(got.map(()=>'good'));
        done(true,`<b>Верно!</b> +${pts}. ${inl(cur.e)}`);
      }else if(tries>=2){
        locked=true;fails++;
        paint(got.map((t,k)=>t===cur.s[k]?'good':'bad'));buzz(35);
        done(false,`<b>Не получилось.</b> Правильно так:<div class="code bc-ans">${cur.s.length?`<span class="l">${hl(joinTok(cur.s))}</span>`:''}</div>${inl(cur.w||'')}`);
      }else{
        paint(got.map((t,k)=>t===cur.s[k]?'good':'bad'));buzz(25);retrig($('#bcL'),'shake');
        $('#bcX').innerHTML=`<div class="gm-fb bad" style="margin-top:12px"><b>Пока не то.</b> Зелёные кусочки стоят верно, красные — нет. Верные с начала строки останутся на месте, остальные вернутся вниз. Ещё одна попытка.</div>`;
        locked=true;
        gmLater(()=>{
          const keep=[];placed.forEach((i,k)=>{if(tok[i].t===cur.s[k]&&keep.length===k)keep.push(i);else tok[i].used=false});
          placed=keep;locked=false;paint();$('#bcX').innerHTML='';
        },1100);
      }
      $('#bcS').textContent=score;
    }
    function done(ok,html){
      $('#bcBody').classList.add('fin');
      $('#bcX').innerHTML=`<div class="gm-fb ${ok?'ok':'bad'}" style="margin-top:12px">${html}</div><button class="btn pri block" id="bcNx" style="margin-top:12px">${r>=set.length-1?'Результат':'Дальше'}</button>`;
      $('#bcNx').onclick=nextT;const nb=$('#bcNx');if(nb&&nb.scrollIntoView)nb.scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'});
    }
    const joinTok=a=>{let o='';a.forEach((t,k)=>{const prev=a[k-1];const tight=k===0||/^[,.;)\]]$/.test(t)||/^\($/.test(t)||prev==='('||/^[.]/.test(t)||(prev&&/[.(]$/.test(prev));o+=(tight?'':' ')+t});return o};
    function nextT(){r++;if(r>=set.length)finish();else show()}
    gmKeys(e=>{
      if(e.key==='Enter'){const nx=$('#bcNx');if(nx){e.preventDefault();nx.click()}else if(!locked&&placed.length){e.preventDefault();check()}}
      else if(e.key==='Backspace'&&!locked&&placed.length){e.preventDefault();tok[placed.pop()].used=false;paint()}
    });
    function finish(){
      const secs=Math.round((Date.now()-t0)/1000),bonus=Math.max(0,Math.min(120,150-secs));
      const total=score+(fails===0?bonus:Math.floor(bonus/3));
      const res=gameFinish('build',total,Math.min(25,Math.floor(total/32)),firsts===set.length?{perfect:true}:null);
      gmResult(g,total,res,gmStat(firsts,'с первой попытки')+gmStat(fails,'не собрано')+gmStat(Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0'),'время'),bonus?{sub:`Рекорд: ${res.best} · бонус за скорость +${fails===0?bonus:Math.floor(bonus/3)}`}:null);
    }
    show();
  }
};

/* ======================= 5. МЕМОРИ ======================= */
/* термин — короткое значение (до 28 знаков, чтобы влезло на карточку) */
const MM_PAIRS=[
  ['Справочник','список: товары, люди'],['Документ','событие: продажа, приход'],['Регистр накопления','остатки и обороты'],['Регистр сведений','история по датам'],
  ['Перечисление','фиксированный список'],['Константа','одно значение на базу'],['Реквизит','поле объекта'],['Табличная часть','таблица внутри объекта'],
  ['Отчёт','только показывает данные'],['Конфигуратор','режим разработчика'],['Предприятие','режим пользователя'],['Измерение','«в разрезе чего» считаем'],
  ['Ресурс','«что» считаем: штуки, ₽'],['Проведение','документ пишет движения'],['Регистратор','документ-автор записей'],['Модуль','текст программы'],
  ['Процедура','делает, но не возвращает'],['Функция','возвращает значение'],['Параметр','значение при вызове'],['Переменная','коробка с именем'],
  ['Булево','Истина или Ложь'],['Цикл','повтор кода'],['Условие','Если … Тогда'],['Отказ','Истина — отменить запись'],
  ['Событие','что-то произошло'],['Обработчик','процедура на событие'],['&НаСервере','код на сервере'],['&НаКлиенте','код у пользователя'],
  ['Синоним','красивое имя для людей'],['Журнал документов','общий список документов'],['СКД','конструктор отчётов'],['Ссылка','указатель на элемент'],
  ['Экспорт','виден из других модулей'],['Кластер','группа процессов сервера'],['Движения','записи документа в регистр'],['Нумератор','сквозные номера документов']
];
GAME_START.memo=function(){
  const g=gameDef('memo');
  gmIntro(g,[
    'Перед тобой карточки рубашкой вверх. Среди них пары: <b>термин</b> и его <b>значение</b>.',
    'Открой две карточки. Подходят друг другу — останутся открытыми. Нет — перевернутся обратно.',
    'Три уровня: 4, 6 и 8 пар. Чем меньше ходов, тем больше очков.',
    'Термин — карточка с жирным названием, значение — карточка с короткой подписью.'
  ],run);
  function run(){
    const LV=[4,6,8];
    let lv=0,total=0,movesAll=0,pairsAll=0,locked=false;
    stage().innerHTML=`<div class="gm-top"><span class="pill mm-lv" id="mmL"></span><span class="pill" id="mmM"></span><span class="pill">${ic('bolt')}<b id="mmS">0</b></span></div>
    <div class="gm-bar mm-bar"><i id="mmB"></i></div>
    <div class="mm-grid" id="mmG"></div><div class="mm-say" id="mmY" aria-live="polite"></div><div id="mmX"></div>`;
    function level(){
      const n=LV[lv],picks=shuffle(MM_PAIRS).slice(0,n);
      let cards=[];
      picks.forEach(([t,d],k)=>{cards.push({id:k*2,p:k,kind:'t',txt:t});cards.push({id:k*2+1,p:k,kind:'d',txt:d})});
      cards=shuffle(cards);
      let moves=0,found=0,open=[],lock=false;locked=false;
      $('#mmL').textContent=`Уровень ${lv+1} из ${LV.length}`;$('#mmM').textContent='Ходы: 0';$('#mmB').style.width='0%';$('#mmY').textContent='';$('#mmX').innerHTML='';
      const G=$('#mmG');G.innerHTML=cards.map((c,i)=>`<button class="mm-c ${c.kind}" data-i="${i}" aria-label="Карточка ${i+1}"><span class="mm-in"><span class="mm-bk"><b>1С</b></span><span class="mm-fr"><span>${esc(c.txt)}</span></span></span></button>`).join('');
      if(DBG())G.dataset.map=JSON.stringify(cards.map(c=>c.p));
      G.onclick=e=>{
        const b=e.target.closest('.mm-c');if(!b||lock)return;
        const i=+b.dataset.i;if(b.classList.contains('open')||b.classList.contains('done'))return;
        b.classList.add('open');open.push(i);
        if(open.length<2)return;
        moves++;movesAll++;$('#mmM').textContent='Ходы: '+moves;
        const [a,c]=open.map(k=>cards[k]);
        const ok=a.p===c.p&&a.kind!==c.kind;
        lock=true;
        if(ok){
          gmLater(()=>{
            open.forEach(k=>{const el=G.children[k];el.classList.remove('open');el.classList.add('done')});open=[];lock=false;found++;
            $('#mmB').style.width=found/n*100+'%';
            const t=a.kind==='t'?a:c,d=a.kind==='d'?a:c;
            $('#mmY').innerHTML=`<b>${esc(t.txt)}</b> — ${esc(d.txt)}`;retrig($('#mmY'),'pop');
            if(found===n)levelDone(n,moves);
          },calm()?200:520);
        }else{
          buzz(15);
          gmLater(()=>{open.forEach(k=>G.children[k].classList.remove('open'));open=[];lock=false},calm()?500:950);
        }
      };
    }
    function levelDone(n,moves){
      locked=true;
      const pts=n*10+Math.max(0,n*2+2-moves)*15;total+=pts;pairsAll+=n;
      $('#mmS').textContent=total;
      const last=lv>=LV.length-1;
      $('#mmX').innerHTML=`<div class="gm-fb ok" style="margin-top:12px"><b>Уровень пройден за ${moves} ${plural(moves,'ход','хода','ходов')}!</b> +${pts} очков.</div>
      <button class="btn pri block" id="mmN" style="margin-top:12px">${last?'Результат':'Следующий уровень'}</button>`;
      $('#mmN').onclick=()=>{if(last)finish();else{lv++;level()}};
      const nb=$('#mmN');if(nb&&nb.scrollIntoView)nb.scrollIntoView({block:'nearest',behavior:calm()?'auto':'smooth'});
    }
    gmKeys(e=>{if(e.key==='Enter'){const n=$('#mmN');if(n){e.preventDefault();n.click()}}});
    function finish(){
      const res=gameFinish('memo',total,Math.min(25,Math.floor(total/16)));
      gmResult(g,total,res,gmStat(pairsAll,'пар найдено')+gmStat(movesAll,'ходов')+gmStat(Math.round(pairsAll/Math.max(1,movesAll)*100)+'%','точность'));
    }
    level();
  }
};

/* =====================================================
   Ранги, достижения, квесты дня и учёт игр
   (игры: word, runner, boss, build, memo)
   ===================================================== */
const RANK_EMO=['🌱','📘','🧩','💻','🛠️','👑'];
const GXP_CAP=40;            /* сколько опыта в день можно взять в играх */
const QUEST_BONUS=15;

function rankUp(i){
  const r=RANKS[i];if(!r)return;
  openSheet(`<div class="grab"></div><div style="text-align:center;padding:10px 0 4px"><div class="rk-big">${RANK_EMO[i]||'⭐'}</div>
    <div class="mut sm" style="margin-top:6px">Новый ранг</div><h3 style="font-size:26px;margin:4px 0 8px">${esc(r[1])}</h3>
    <p class="mut">Ты набрал ${r[0]} XP. Так держать!</p></div>
    <button class="btn pri block" data-act="sheet-close">Дальше</button>`);
  confetti(innerWidth/2,innerHeight/2.4,70);
}

/* ---------- достижения ---------- */
const GS=()=>{const s=STAT();return s.g||(s.g={})};
const gameKey=id=>({debug:'boss'}[id]||id);
const GR=id=>{const g=GS(),k=gameKey(id);return g[k]||(g[k]={best:0,plays:0})};
/* чтение рекордов без создания пустых записей */
const GP=id=>GS()[gameKey(id)]||{};
const BADGES=[
  {id:'first',e:'🚀',t:'Первый шаг',d:'Сдай первый тест в курсе',ok:()=>doneCount()>=1},
  {id:'prac',e:'🛠️',t:'Практик',d:'Закрой первое практическое задание',ok:()=>LESSONS.some(x=>getP(x.l.id).task)},
  {id:'s3',e:'🔥',t:'Серия 3',d:'Занимайся 3 дня подряд',ok:()=>streakNow()>=3},
  {id:'s7',e:'⚡',t:'Неделя огня',d:'Занимайся 7 дней подряд',ok:()=>streakNow()>=7},
  {id:'play',e:'🎮',t:'Игрок',d:'Сыграй в любую игру',ok:()=>Object.keys(GS()).some(k=>GS()[k]&&GS()[k].plays>0)},
  {id:'word',e:'🔤',t:'Словоед',d:'Угадай слово дня',ok:()=>(GP('word').wins||0)>=1},
  {id:'runner',e:'🏃',t:'Быстрые пальцы',d:'Набери 1000 очков в «Код-раннере»',ok:()=>(GP('runner').best||0)>=1000},
  {id:'boss',e:'🏅',t:'Победитель багов',d:'Победи босса в «Босс-битве»',ok:()=>(GP('boss').won||0)>=1},
  {id:'build',e:'🧩',t:'Сборщик',d:'Набери 700 очков в «Собери код»',ok:()=>(GP('build').best||0)>=700},
  {id:'arch2',e:'📐',t:'Проектировщик',d:'Набери 350 очков в «Архитекторе базы»',ok:()=>(GP('architect').best||0)>=350},
  {id:'maze',e:'🕹️',t:'Админ серверной',d:'Выйди из «Серверной 3D» с пятью модулями',ok:()=>(GP('maze').won||0)>=1},
  {id:'bugs',e:'🐞',t:'Дезинсектор',d:'Набери 600 очков в «Охоте на баги»',ok:()=>(GP('bugs').best||0)>=600},
  {id:'memo',e:'🃏',t:'Память как у сервера',d:'Набери 400 очков в «Мемори»',ok:()=>(GP('memo').best||0)>=400},
  {id:'allg',e:'🎲',t:'Все игры',d:'Сыграй во все игры',ok:()=>GAMES.every(g=>(GP(g.id).plays||0)>0)},
  {id:'code',e:'💻',t:'Кодер',d:'Сдай тест по урокам про код',ok:()=>LESSONS.some(x=>numOf(x.l.id)>=11&&passed(x.l.id))},
  {id:'xp500',e:'🏆',t:'500 опыта',d:'Набери 500 XP',ok:()=>STAT().xp>=500},
  {id:'arch',e:'👑',t:'Архитектор',d:'Дойди до высшего ранга',ok:()=>rankOf(STAT().xp).i>=RANKS.length-1}
];
let badgeBusy=false;
function checkBadges(){
  if(badgeBusy)return;badgeBusy=true;
  try{
    const s=STAT();s.bg=s.bg||{};
    const fresh=[];
    BADGES.forEach(b=>{if(!s.bg[b.id]&&b.ok()){s.bg[b.id]=Date.now();fresh.push(b)}});
    if(fresh.length){
      save();
      fresh.forEach((b,i)=>setTimeout(()=>{toast(b.e+' Достижение: '+b.t);if(i===0)confetti(innerWidth/2,innerHeight*.35,40)},700+i*2900));
    }
    checkQuests();
  }finally{badgeBusy=false}
}
function badgeProgress(b){const s=STAT(),p=id=>GP(id);const m={first:[doneCount(),1],prac:[LESSONS.filter(x=>getP(x.l.id).task).length,1],s3:[streakNow(),3],s7:[streakNow(),7],play:[Object.keys(GS()).filter(k=>GS()[k]&&GS()[k].plays>0).length,1],word:[p('word').wins||0,1],runner:[p('runner').best||0,1000],boss:[p('boss').won||0,1],build:[p('build').best||0,700],arch2:[p('architect').best||0,350],maze:[p('maze').won||0,1],bugs:[p('bugs').best||0,600],memo:[p('memo').best||0,400],allg:[GAMES.filter(x=>(p(x.id).plays||0)>0).length,GAMES.length],code:[LESSONS.some(x=>numOf(x.l.id)>=11&&passed(x.l.id))?1:0,1],xp500:[s.xp||0,500],arch:[rankOf(s.xp||0).i,RANKS.length-1]};return m[b.id]||[0,1]}
function badgesHTML(){const s=STAT(),have=s.bg||{},n=BADGES.filter(b=>have[b.id]).length;return \`<section class="card badge-center"><div class="row between"><div><span class="eyebrow">КОЛЛЕКЦИЯ НАГРАД</span><h2>Достижения</h2></div><span class="chip done">\${n} / \${BADGES.length}</span></div><div class="badge-total"><i style="width:\${Math.round(n/Math.max(1,BADGES.length)*100)}%"></i></div><div class="bdg-grid">\${BADGES.map(b=>{const on=!!have[b.id],[v,max]=badgeProgress(b),pc=Math.min(100,Math.round(v/Math.max(1,max)*100));return \`<article class="bdg \${on?'on':'locked'}" title="\${esc(b.d)}"><span class="bdg-e">\${b.e}</span><b>\${esc(b.t)}</b><small>\${esc(b.d)}</small>\${on?'<span class="badge-state">Получено</span>':\`<div class="badge-meter"><i style="width:\${pc}%"></i></div><small class="badge-count">\${Math.min(v,max)} / \${max}</small>\`}</article>\`}).join('')}</div></section>\`}
/* ---------- квесты дня ---------- */
const xpToday=()=>((STAT().xd)||{})[today()]||0;
const gamesToday=()=>((STAT().gp)||{})[today()]||0;
function questList(){
  return [
    {t:'Сделай 3 шага в курсе',v:Math.min(stepsToday(),3),n:3,e:'📚'},
    {t:'Сыграй в любую игру',v:Math.min(gamesToday(),1),n:1,e:'🎮'},
    {t:'Набери 20 XP за день',v:Math.min(xpToday(),20),n:20,e:'⚡'}
  ];
}
function checkQuests(){
  const s=STAT();
  if(s.qd===today())return;
  if(questList().every(q=>q.v>=q.n)){
    s.qd=today();save();
    setTimeout(()=>{toast('🎁 Квесты дня выполнены! +'+QUEST_BONUS+' XP');confetti(innerWidth/2,innerHeight*.4,60);addXP(QUEST_BONUS)},300);
  }
}
function questsHTML(){const q=questList(),done=q.filter(x=>x.v>=x.n).length,claimed=STAT().qd===today();return \`<section class="card quests"><div class="row between"><div><span class="eyebrow">ЕЖЕДНЕВНЫЕ ЗАДАЧИ</span><h2>Квесты дня</h2></div><span class="chip \${claimed?'done':''}">\${claimed?'Награда получена':done+' из 3'}</span></div><div class="q-list">\${q.map(x=>\`<div class="q-i \${x.v>=x.n?'ok':''}"><span class="q-e">\${x.v>=x.n?'✓':x.e}</span><span class="q-t">\${esc(x.t)}</span><span class="q-n">\${x.v}/\${x.n}</span></div>\`).join('')}</div><div class="quest-reward"><span>🎁</span><b>Награда за все задачи</b><strong>+\${QUEST_BONUS} XP</strong></div></section>\`}
function weekKey(){const d=new Date(),day=(d.getDay()+6)%7;d.setDate(d.getDate()-day);return dayKey(d.getTime())}
function weeklyQuestData(){const s=STAT(),start=weekKey(),days=Object.keys(s.days||{}).filter(k=>k>=start&&(s.days[k]||0)>0).length,games=Object.entries(s.gp||{}).filter(([k,v])=>k>=start&&v>0).reduce((n,[,v])=>n+v,0),xp=Object.entries(s.xd||{}).filter(([k])=>k>=start).reduce((n,[,v])=>n+(v||0),0);return [{e:'📅',t:'Учись в 4 разных дня',v:Math.min(4,days),n:4},{e:'🎮',t:'Сыграй 5 раундов',v:Math.min(5,games),n:5},{e:'⚡',t:'Получи 150 XP',v:Math.min(150,xp),n:150}]}
function weeklyQuestsHTML(){const q=weeklyQuestData(),done=q.filter(x=>x.v>=x.n).length,s=STAT(),claimed=s.wqd===weekKey();return \`<section class="card weekly-quests"><div class="row between"><div><span class="eyebrow">ДОЛГАЯ ДИСТАНЦИЯ</span><h2>Задачи недели</h2></div><span class="chip \${claimed?'done':''}">\${claimed?'Награда получена':done+'/3 выполнено'}</span></div><div class="weekly-list">\${q.map(x=>\`<div class="weekly-item"><span>\${x.e}</span><div><b>\${x.t}</b><div class="path-progress"><i style="width:\${Math.round(x.v/x.n*100)}%"></i></div></div><small>\${x.v}/\${x.n}</small></div>\`).join('')}</div><div class="quest-reward"><span>🏆</span><b>Недельная награда</b><strong>+100 XP</strong></div></section>\`}
function checkWeeklyQuests(){const s=STAT(),k=weekKey();if(s.wqd===k)return;if(weeklyQuestData().every(x=>x.v>=x.n)){s.wqd=k;save();setTimeout(()=>{toast('Недельные задачи выполнены! +100 XP');confetti(innerWidth/2,innerHeight*.35,80);addXP(100)},350)}}
/* ---------- учёт игр: рекорд, опыт с лимитом ---------- */
function gameXP(want){
  const s=STAT(),t=today();
  if(!s.gx||s.gx.d!==t)s.gx={d:t,n:0};
  const give=Math.max(0,Math.min(want,GXP_CAP-s.gx.n));
  s.gx.n+=give;save();
  return {give,left:GXP_CAP-s.gx.n};
}
function gameFinish(id,score,wantXP,extra){
  const s=STAT(),r=GR(id),t=today();
  const prev=r.best;r.plays++;
  if(score>r.best)r.best=score;
  if(extra)Object.assign(r,extra);
  s.gp=s.gp||{};const first=!s.gp[t];s.gp[t]=(s.gp[t]||0)+1;
  const x=gameXP(wantXP);
  save();
  try{window.R1CTrack&&R1CTrack.ev('game',{id,score,xp:x.give})}catch(e){}
  if(first)step(1);
  if(x.give>0)addXP(x.give);else checkBadges();checkWeeklyQuests();
  return {record:score>prev&&score>0,best:r.best,give:x.give,left:x.left,plays:r.plays};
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
/* подписка изменилась (оплатил, продлили, истекла) — перерисовать то, что от неё зависит */
window.addEventListener('r1c-sub',()=>{
  const n=UI.R&&UI.R.name;
  if(n&&n!=='play'&&n!=='pay'){chrome(UI.R);render({quiet:true})}
});
const GUEST_OK={home:1,lesson:1,dict:1,auth:1,pay:1};
const GATE_WHY={chat:'Чаты и личные сообщения доступны после входа.',friends:'Друзья доступны после входа.',notifications:'Уведомления доступны после входа.',user:'Профили пользователей доступны после входа.',lesson:'Названия и теория доступны без входа.',play:'Тесты и практика открываются после входа.',sim:'Тренажёр открывается после входа.',games:'Игры открываются после входа.',dict:'Словарь доступен бесплатно.',me:'Профиль появится после входа.',pay:'Чтобы оформить подписку, войди или создай профиль.',admin:'Админ-панель — только для администратора.'};
function ghostOut(old,dir,tab){
  try{
    const r=old.getBoundingClientRect(),g=old.cloneNode(true);
    g.removeAttribute('id');g.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
    g.className='vwrap vghost gh-'+dir+(tab?' gh-tab':'')+(old.classList.contains('wide')?' wide':'');
    g.setAttribute('aria-hidden','true');
    g.style.cssText='left:'+r.left+'px;top:'+r.top+'px;width:'+r.width+'px';
    document.body.appendChild(g);setTimeout(()=>g.remove(),460);
  }catch(e){}
}
/* свайп от левого края назад, как в iPhone: нажимает «назад» на странице */
(function(){
  let sx=0,sy=0,on=false;
  document.addEventListener('touchstart',e=>{
    const t=e.touches[0];sx=t.clientX;sy=t.clientY;
    on=sx<24&&!document.body.hasAttribute('data-focus')&&!!$('#view .back')&&!document.querySelector('.sheet.open,.modal.open');
  },{passive:true});
  document.addEventListener('touchend',e=>{
    if(!on)return;on=false;const t=e.changedTouches[0];
    if(t.clientX-sx>70&&Math.abs(t.clientY-sy)<56){const b=$('#view .back');if(b)b.click()}
  },{passive:true});
})();
const TITLES={academy:'Твоя траектория',review:'Разбор ошибок',home:'Главная',lesson:'Урок',play:'Занятие',sim:'Тренажёр',games:'Игры',dict:'Словарь',rating:'Рейтинг',me:'Профиль',user:'Профиль пользователя',chat:'Чаты',friends:'Друзья',notifications:'Уведомления',auth:'Вход',pay:'Подписка',admin:'Админ-панель'};
function render(o={}){
  const R=UI.R=parse();
  if(!o.quiet)gameStop();
  if(R.name==='auth'&&user()){const to=UI.afterAuth;UI.afterAuth=null;location.replace(to&&to!=='#/auth'?to:'#/me');return}
  if(!user()&&R.name==='play'){
    UI.afterAuth='#/play/'+encodeURIComponent(R.a)+'/'+encodeURIComponent(R.b);
    UI.authWhy='Теория, тесты и интерактивные занятия доступны после входа. Прочитать урок можно со страницы курса.';
    UI.authTab='in';
    location.replace('#/auth');return;
  }
  if(!user()&&!GUEST_OK[R.name]){
    /* гость видит только названия курса: всё остальное — после входа */
    UI.afterAuth=(R.name==='sim'||R.name==='games'||R.name==='dict'||R.name==='me'||R.name==='lesson'||R.name==='play'||R.name==='pay')?(location.hash||'#/'):'#/';
    UI.authWhy=GATE_WHY[R.name]||'Чтобы открыть это, войди или создай профиль.';
    UI.authTab=UI.authTab||'in';
    location.replace('#/auth');return;
  }
  if(R.name==='admin'&&!isAdmin()){location.replace(user()?'#/me':'#/auth');return}
  if(R.name==='rating'&&!user()){location.replace('#/auth');return}
  if(R.name!=='play')PL=null;
  if(!o.quiet)closeSheet();
  if(R.name!=='sim'){document.body.style.overflow=''}
  chrome(R);
  document.body.toggleAttribute('data-focus',R.name==='play');
  let html='',wide=false,after=null;
  switch(R.name){
    case 'home':html=homeView();wide=true;break;
    case 'academy':html=academyView();wide=true;break;
    case 'review':html=mistakesView();wide=true;break;
    case 'lesson':html=lessonView(R.a);break;
    case 'play':html=playEntry(R);after=()=>{if(!PL)return;PL.mode==='theory'?paintTheory(false):paintTest(false);bindSwipe()};break;
    case 'sim':html=simView(R.a);wide=true;after=afterSim;break;
    case 'games':if(gamesPaywalled()){html=paywall('Игры открываются по подписке.');break}html=R.a?gameView(R.a):gamesView();if(R.a)after=()=>gameMount(R.a);break;
    case 'pay':html=payView(R);{const o=R.q.get('o');if(o&&/^[0-9a-f]{10,40}$/.test(o)&&window.R1CCloud&&typeof R1CCloud.check==='function'&&user())after=()=>payWatch(o)}break;
    case 'dict':
      if(!o.quiet&&R.q.get('q')!==null){UI.dq=R.q.get('q');UI.dg='all'}
      html=dictView();break;
    case 'rating':html=ratingView();break;
    case 'me':html=meView();break;
    case 'auth':html=authView();break;
    case 'admin':html=adminView();wide=true;break;
    case 'chat':html='<div class="empty-note">Загрузка чатов…</div>';after=()=>{if(window.R1CSocialRoute)window.R1CSocialRoute()};break;
    case 'friends':html='<div class="empty-note">Загрузка друзей…</div>';after=()=>{if(window.R1CSocialRoute)window.R1CSocialRoute()};break;
    case 'notifications':html='<div class="empty-note">Загрузка уведомлений…</div>';after=()=>{if(window.R1CSocialRoute)window.R1CSocialRoute()};break;
    case 'user':html='<div class="empty-note">Загрузка профиля…</div>';after=()=>{if(window.R1CSocialRoute)window.R1CSocialRoute()};break;
    default:html=notFound();
  }
  const v=$('#view');
  /* как на iPhone: старый экран уезжает, новый приезжает; между вкладками — в сторону вкладки */
  let dir=navDir,tab=false;
  const prevIx=TAB_IX[UI.prevName],nowIx=TAB_IX[R.name];
  if(prevIx!==undefined&&nowIx!==undefined&&prevIx!==nowIx){tab=true;dir=nowIx>prevIx?'fwd':'back'}
  const anim=(o.quiet||calm())?'':(' v-'+dir+(tab?' v-tab':''));
  const old=v.firstElementChild;
  if(anim&&old&&!old.classList.contains('vghost')&&!old.querySelector('iframe,canvas,video'))ghostOut(old,dir,tab);
  v.innerHTML=`<div class="vwrap${wide?' wide':''}${anim}">${R.name==='home'&&user()?subBanner():''}${R.name==='home'?boardHTML():''}${html}${LEGAL_ON[R.name]?legalLinks():''}</div>`;
  if(!$('#scroll-top',v))v.insertAdjacentHTML('beforeend',`<button class="scroll-top" data-act="scroll-top" aria-label="Наверх" title="Наверх">${ic('up')}</button>`);
  startTimers();bindNavigationSwipe();
  UI.prevName=R.name;
  if(!o.quiet)window.scrollTo(0,0);
  document.title=(TITLES[R.name]||'1С Квест')+' — 1С Квест';
  if(after)after();
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    tabsInd();
    $$('.bar i[data-w]').forEach(i=>i.style.width=i.dataset.w+'%');
    $$('.ring .fg[data-off]').forEach(c=>c.style.strokeDashoffset=c.dataset.off);
  }));
}

function quickResults(raw){
  const q=String(raw||'').trim().toLocaleLowerCase('ru');
  if(!q)return '<div class="empty-note">Начни вводить запрос.</div>';
  const out=[];
  const nav=[['Главная','#/'],['Тренажёр','#/sim'],['Игры','#/games'],['Словарь','#/dict'],['Профиль','#/me'],['Рейтинг','#/rating'],['Чаты','#/chat'],['Уведомления','#/notifications']];
  nav.forEach(([n,to])=>{if(n.toLocaleLowerCase('ru').includes(q))out.push({n,sub:'Раздел сайта',to})});
  LESSONS.forEach(x=>{const l=x.l||x;const n=l.title||x.title||'';if(n.toLocaleLowerCase('ru').includes(q))out.push({n,sub:'Урок курса',to:'#/lesson/'+(x.id||l.id)})});
  GLOSSARY.forEach((g,i)=>{if((g.t+' '+g.d).toLocaleLowerCase('ru').includes(q))out.push({n:g.t,sub:'Термин словаря',to:'#/dict?q='+encodeURIComponent(g.t),i})});
  return out.length?out.slice(0,12).map(x=>`<button class="quick-result" data-act="quick-open" data-to="${esc(x.to)}"><span><b>${esc(x.n)}</b><small>${esc(x.sub)}</small></span>${ic('right')}</button>`).join(''):'<div class="empty-note">Ничего не найдено. Попробуй другое слово.</div>';
}
let navSwipeBound=false;
function bindNavigationSwipe(){
  const root=$('#view');if(!root||root.__navSwipe)return;root.__navSwipe=1;
  let sx=0,sy=0,started=0,origin=null;
  root.addEventListener('touchstart',e=>{
    if(e.touches.length!==1)return;
    const t=e.touches[0],target=e.target;
    origin=target.closest('.tabs-row');
    if(target.closest('input,textarea,select,iframe,canvas,video,.code,.fillbox,.sim-full')||(!origin&&target.closest('button,a'))){origin=null;return}
    sx=t.clientX;sy=t.clientY;started=Date.now();
  },{passive:true});
  root.addEventListener('touchend',e=>{
    if(origin){
      const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
      if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5){
        const buttons=$('button[data-act]',origin),idx=buttons.findIndex(b=>b.classList.contains('on')),next=buttons[idx+(dx<0?1:-1)];
        if(next&&!next.disabled)next.click();
      }
      origin=null;return;
    }
    const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;
    if(!started||Date.now()-started>850||Math.abs(dx)<85||Math.abs(dx)<Math.abs(dy)*1.55)return;
    if(UI.R&&['play','sim','chat','friends','notifications','user','auth','pay','admin'].includes(UI.R.name))return;
    const available=NAV.filter(x=>(!x.login||!!user())&&(!x.paid||hasSub())).map(x=>x.r);
    const current=UI.R&&UI.R.name==='lesson'?'home':UI.R&&UI.R.name==='play'?'home':UI.R&&UI.R.name;
    const idx=available.indexOf(current);if(idx<0)return;
    const next=available[idx+(dx<0?1:-1)];if(next)go(next==='home'?'#/':'#/'+next);
  },{passive:true});
  window.addEventListener('scroll',()=>{
    const b=$('#scroll-top',root);if(b)b.classList.toggle('show',window.scrollY>520);
  },{passive:true});
}
/* ---------- действия по нажатию ---------- */
const markOn=el=>{[...el.parentElement.children].forEach(c=>c.classList.toggle('on',c===el));tabsInd(el.parentElement.parentElement)};
const segTo=(el)=>{const b=$$('button',el.parentElement);el.parentElement.style.setProperty('--i',b.indexOf(el));markOn(el)};
const lessonHere=()=>{render({quiet:true})};
const ACT={
  go:el=>go(el.dataset.to),
  'mistake-done':el=>{const x=mistakeStore().find(v=>v.id===el.dataset.id);if(x){x.reviews=(x.reviews||0)+1;x.reviewed=true;x.reviewedAt=Date.now();x.dueAt=Date.now()+([1,3,7,14][Math.min(3,x.reviews-1)]*864e5);save();render({quiet:true});toast('Следующее повторение через '+([1,3,7,14][Math.min(3,x.reviews-1)])+' дн.')}},
  'mistake-remove':el=>{const s=STAT();s.mistakes=mistakeStore().filter(v=>v.id!==el.dataset.id);save();render({quiet:true})},
  'announce-save':()=>{if(!isAdmin())return;const title=($('#adm-ann-title')?.value||'').trim(),body=($('#adm-announcement')?.value||'').trim(),category=$('#adm-ann-cat')?.value||'Новости';if(!title||!body)return toast('Добавь заголовок и текст объявления.');DB.config=DB.config||{};DB.config.board=boardItems();const days=+($('#adm-ann-days')?.value||0);DB.config.board.unshift({id:'n'+Date.now().toString(36),title:title.slice(0,90),body:body.slice(0,1200),category,pin:!!$('#adm-ann-pin')?.checked,created:Date.now(),until:days?Date.now()+days*864e5:0});DB.config.board=DB.config.board.slice(0,50);save();render({quiet:true});toast('Объявление опубликовано')},
  'board-filter':el=>{const box=$('#notice-list');if(!box)return;const k=el.dataset.k;$('.notice-filters button').forEach(b=>b.classList.toggle('done',b===el));$('.notice-item',box).forEach(card=>card.hidden=k!=='Все'&&card.dataset.category!==k);const empty=$('#board-empty');if(empty)empty.hidden=!!$('.notice-item:not([hidden])',box).length},
  'board-read':el=>{const k='r1c_board_seen_'+uid(),seen=LS.get(k,[]);if(!seen.includes(el.dataset.id))seen.push(el.dataset.id);LS.set(k,seen);render({quiet:true})},
  'board-pin':el=>{if(!isAdmin())return;const x=boardItems().find(v=>v.id===el.dataset.id);if(!x)return;x.pin=!x.pin;save();$('#admbody').innerHTML=admBody();toast(x.pin?'Объявление закреплено':'Закрепление снято')},
  'board-del':el=>{if(!isAdmin())return;DB.config.board=boardItems().filter(v=>v.id!==el.dataset.id);save();$('#admbody').innerHTML=admBody();toast('Объявление удалено')},
  'admin-export-full':()=>exportDB(),
  'admin-export-progress':()=>exportStats(),
  'lesson-fav':el=>toggleLessonFav(el.dataset.id),
  'lesson-note-save':el=>saveLessonNote(el.dataset.id),
  authgate:el=>{UI.afterAuth=el.dataset.to||'#/';UI.authWhy=el.dataset.tab?'':'Уроки открываются после входа. Названия можно читать и так.';UI.authTab=el.dataset.tab||'in';location.hash='#/auth'},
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
  sound:el=>{
    PREF.sound=PREF.sound===false;savePref();
    el.classList.toggle('on',PREF.sound!==false);el.setAttribute('aria-checked',String(PREF.sound!==false));
    if(PREF.sound!==false){soundPrime();soundIntro()}
  },
  motion:el=>{
    PREF.motion=PREF.motion==='off'?'on':'off';savePref();applyPref();
    el.classList.toggle('on',PREF.motion!=='off');el.setAttribute('aria-checked',String(PREF.motion!=='off'));
  },
  rename:()=>{
    const u=user(),n=($('#nm').value||'').trim();
    if(!u)return;if(!n)return toast('Имя не может быть пустым');
    u.name=n;save();chrome(UI.R);const h=$('.pf-top h1');if(h)h.textContent=n;toast('Готово, имя сохранено');
  },
  'bio-save':()=>{
    const u=user(),bio=($('#bio').value||'').trim();
    if(!u)return;u.bio=bio.slice(0,120);save();toast('Описание профиля сохранено');
  },
  'avatar-clear':()=>{
    const u=user();if(!u)return;delete u.avatar;save();render({quiet:true});toast('Фото профиля удалено');
  },
  'cloud-sync':async el=>{
    const C=window.R1CCloud;if(!C)return;el.disabled=true;
    const ok=await C.sync();el.disabled=false;
    const st=C.status(),t=$('#cloudst');if(t)t.textContent=!st.token?'Сессия истекла — выйди и войди снова':st.dirty?'Есть несохранённое — повторю позже':'Всё сохранено в таблице';
    toast(st.dirty?'Не удалось сохранить: проверь интернет':'Сохранено');
  },
  'pay-buy':async el=>{
    const C=window.R1CCloud;if(!C||!C.on||typeof C.order!=='function')return;
    const t=el.textContent;el.disabled=true;el.textContent='Создаём платёж…';
    const r=await C.order(el.dataset.plan);
    if(r&&r.ok&&/^https:\/\//.test(r.url||'')){el.textContent='Переходим к оплате…';location.href=r.url;return}
    el.disabled=false;el.textContent=t;
    toast(PAY_ERR[r&&r.error]||'Не получилось создать платёж. Попробуй ещё раз.');
  },
  'pay-recheck':el=>{const o=el.dataset.o;if(o)payWatch(o)},
  logout:()=>{try{window.R1CTrack&&R1CTrack.ev('logout')}catch(e){}try{window.R1CCloud&&R1CCloud.logout()}catch(e){}DB.session=null;save();toast('Ты вышел из профиля');go('#/')},
  'reset-me':()=>confirmSheet('Сбросить прогресс?','Уроки, опыт и серия обнулятся. Вернуть их будет нельзя.','Сбросить',()=>{
    delete DB.progress[uid()];delete DB.stats[uid()];save();try{window.R1CCloud&&R1CCloud.reset()}catch(e){}toast('Прогресс сброшен');chrome(UI.R);render({quiet:true});
  },true),

  'auth-tab':el=>{
    UI.authTab=el.dataset.k;segTo(el);
    $('#authform').innerHTML=authForm(UI.authTab);$('#authh').textContent=UI.authTab==='in'?'С возвращением':'Новый профиль';
  },
  'auth-go':el=>authGo(el),

  'adm-tab':el=>{UI.admTab=el.dataset.k;markOn(el);$('#admbody').innerHTML=admBody()},
  'adm-badge-toggle':el=>{
    if(!isAdmin())return;
    const u=DB.users.find(x=>x.id===el.dataset.user),b=BADGES.find(x=>x.id===el.dataset.id);if(!u||!b)return;
    const st=DB.stats[u.id]||(DB.stats[u.id]={});st.bg=st.bg||{};
    if(st.bg[b.id])delete st.bg[b.id];else st.bg[b.id]=Date.now();
    save();$('#admbody').innerHTML=admBody();toast(st.bg[b.id]?'Достижение выдано':'Достижение снято');
  },
  'adm-badge-clear':el=>{
    if(!isAdmin())return;const u=DB.users.find(x=>x.id===el.dataset.user);if(!u)return;
    const st=DB.stats[u.id]||(DB.stats[u.id]={});st.bg={};save();$('#admbody').innerHTML=admBody();toast('Все достижения сняты');
  },
  'game-filter':el=>{UI.gameCat=el.dataset.k;$('#game-filters button').forEach(b=>b.classList.toggle('on',b===el));$('#games-list').innerHTML=gamesCardsHTML()},
  'game-fav':el=>{const a=gameFavs(),id=el.dataset.id,i=a.indexOf(id);if(i>=0)a.splice(i,1);else a.push(id);LS.set('r1c_game_favs_'+uid(),a);$('#games-list').innerHTML=gamesCardsHTML();toast(i>=0?'Убрано из избранного':'Добавлено в избранное')},
  'quick-search':()=>openSheet(`<div class="quick-search"><h3>Быстрый поиск</h3><p class="mut">Найди урок, термин или раздел сайта.</p><input class="inp" id="quick-q" type="search" placeholder="Например: справочник, цикл, регистр" autocomplete="off"><div id="quick-results" class="quick-results"><div class="empty-note">Начни вводить запрос.</div></div></div>`),
  'quick-open':el=>{const to=el.dataset.to;if(to)closeSheet(),go(to)},
  'scroll-top':()=>window.scrollTo({top:0,behavior:calm()?'auto':'smooth'}),
  'ai-upload':()=>{if(!isAdmin())return toast('Загрузка доступна только администратору.');const b=document.getElementById('ai-chat-file');if(b)b.click();else toast('Открой ИИ-помощник и нажми на скрепку.');},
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
  'adm-xp':el=>{
    const u=DB.users.find(x=>x.id===el.dataset.id);if(!u)return;
    openSheet(`<h3>Опыт пользователя</h3><p class="mut">Задай новый баланс XP для «${esc(u.name)}».</p><div class="fld"><label for="adm-xp-value">XP (0–100 000)</label><input class="inp" id="adm-xp-value" type="number" min="0" max="100000" step="1" value="${(DB.stats[u.id]||{}).xp||0}"></div><button class="btn pri block" data-act="adm-xp-save" data-id="${esc(u.id)}">Сохранить XP</button>`);
  },
  'adm-xp-save':el=>{
    const u=DB.users.find(x=>x.id===el.dataset.id),raw=$('#adm-xp-value').value,v=Number(raw);
    if(!u)return;if(raw.trim()===''||!Number.isInteger(v)||v<0||v>100000)return toast('Введи целое число от 0 до 100 000.');
    DB.stats[u.id]=DB.stats[u.id]||{};DB.stats[u.id].xp=v;log('Изменён XP: '+u.login+' — '+v);save();closeSheet();chrome(UI.R);$('#admbody').innerHTML=admBody();toast('Баланс XP обновлён');
  },
  'adm-reset-user':el=>{
    const u=DB.users.find(x=>x.id===el.dataset.id);if(!u)return;
    confirmSheet('Сбросить прогресс?','У пользователя «'+u.name+'» будут сброшены результаты уроков. Опыт и аккаунт останутся.','Сбросить',()=>{
      delete DB.progress[u.id];log('Сброшен прогресс: '+u.login);save();$('#admbody').innerHTML=admBody();toast('Прогресс пользователя сброшен');
    },true);
  },
  'adm-export-stats':()=>exportStats(),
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
  else if(t.id==='adm-q'){UI.admQuery=t.value;$('#admusbody').innerHTML=admUsersHTML()}
  else if(t.id==='game-q'){UI.gameQ=t.value;$('#games-list').innerHTML=gamesCardsHTML()}else if(t.id==='board-search'){const q=t.value.trim().toLocaleLowerCase('ru'),box=$('#notice-list');if(box){$('.notice-item',box).forEach(card=>{card.hidden=!!q&&!card.dataset.search.toLocaleLowerCase('ru').includes(q)});const empty=$('#board-empty');if(empty)empty.hidden=!!$('.notice-item:not([hidden])',box).length}}else if(t.id==='quick-q'){$('#quick-results').innerHTML=quickResults(t.value)}
});
document.addEventListener('change',e=>{
  const t=e.target,k=t.dataset&&t.dataset.chg;
  if(k==='avatar'&&t.files&&t.files[0]){setAvatar(t.files[0]);t.value=''}
  else if(k==='badge-user'){UI.badgeUser=t.value;$('#admbody').innerHTML=admBody()}
  else if(k==='role'){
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
    if(tg.id==='quick-q'){const first=$('#quick-results [data-act="quick-open"]');if(first){e.preventDefault();first.click();return}}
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
const CLOUD_ADAPTER={
  login:()=>{const u=DB&&user();return u&&u.cloud?u.login:''},
  collect:()=>{const u=user();return {obj:{v:1,p:DB.progress[u.id]||{},s:DB.stats[u.id]||{}},meta:{name:u.name,bio:u.bio||''}}},
  /* принять данные из таблицы: «merge» — объединить, «replace» — заменить (после сброса на другом устройстве) */
  ingest:(rem,meta,mode,localDirty)=>{
    const u=user();if(!u)return;const C=window.R1CCloud;
    const P=DB.progress[u.id]||(DB.progress[u.id]={}),S=DB.stats[u.id]||(DB.stats[u.id]={xp:0,streak:0,last:'',days:{}});
    if(mode==='replace'){
      Object.keys(P).forEach(k=>delete P[k]);Object.keys(S).forEach(k=>delete S[k]);
      Object.assign(P,rem.p||{});Object.assign(S,{xp:0,streak:0,last:'',days:{}},rem.s||{});
    }else{C.merge(P,rem.p||{});C.merge(S,rem.s||{})}
    if(meta&&!localDirty){if(meta.name)u.name=meta.name;if(meta.bio!==undefined)u.bio=meta.bio}
    LS.set('r1c_db',DB);                       /* без отметки «изменено», иначе пришлось бы тут же отправлять обратно */
  },
  refresh:()=>{
    try{chrome(UI.R);const n=UI.R&&UI.R.name;if(n==='home'||(n==='games'&&!UI.R.a))render({quiet:true})}catch(e){}
  },
  note:m=>toast(m)
};
async function boot(){
  applyPref();
  hist=[location.hash||'#/'];
  const sp=$('#intro');
  let seen=false;try{seen=!!sessionStorage.getItem('r1c_sp')}catch(e){}
  let playing=false,gateP=null;
  if(sp){
    if(seen||calm())sp.style.display='none';
    else{
      try{sessionStorage.setItem('r1c_sp','1')}catch(e){}
      const cfg=window.R1C_CFG||{};
      try{
        if(window.R1CIntro&&typeof R1CIntro.gate==='function'&&PREF.sound!==false&&cfg.introGate!==false){
          /* звук по правилам браузера нужен после одного касания: если он не разрешён сам, показываем стартовый экран,
             а сайт тем временем спокойно грузится под ним */
          gateP=R1CIntro.gate();
        }else{
          /* сначала запускаем заставку, а тяжёлую работу откладываем на тёмное начало — так нет рывков */
          playing=introPlay({});
          if(playing)await new Promise(r=>setTimeout(r,140));
        }
      }catch(e){console.error('intro',e);gateP=null;playing=false;sp.style.display='none'}   /* заставка не должна ронять сайт */
    }
  }
  await initDB();
  try{window.R1CCloud&&R1CCloud.bind(CLOUD_ADAPTER)}catch(e){console.error('cloud',e)}
  render();
  fileCheck();
  if(gateP){
    const g=await gateP;
    const u=user();
    playing=introPlay({sound:g.sound!==false&&!g.skip,greet:u?'С возвращением, '+u.name.trim().split(/\s+/)[0]+'!':''});
    if(!playing&&sp)sp.style.display='none';
  }else if(playing){const u=user();if(u&&window.R1CIntro)R1CIntro.setGreet('С возвращением, '+u.name.trim().split(/\s+/)[0]+'!')}
}
window.R1C_WHO=function(){const u=user();if(!u)return null;let xp=0;try{xp=STAT().xp}catch(e){}return {login:u.login,name:u.name,xp:xp,done:doneCount()}};
window.R1C_KIT={GAME_START,gameDef,gmIntro,gmResult,gmStat,gmKeys,gmOn,gmTimer,gmLater,stage,$,$$,esc,shuffle,ic,gameFinish,GM,calm,buzz,confetti,inl,hl,retrig,toast,DBG,hearts3,GR,GP};
(window.R1C_GAME_MODS||[]).forEach(f=>{try{f(window.R1C_KIT)}catch(e){console.error('game module',e)}});
/* Перелистывание основных разделов свайпом от боковых краёв.
   Не перехватываем жесты в полях ввода, чатах, прокручиваемых областях и диалогах. */
(function(){
  let sx=0,sy=0,active=false;
  const routes=['home','sim','games','dict','me','chat','notifications'];
  const blocked='input,textarea,select,button,a,[contenteditable="true"],.chat-main,.chat-wrap,#social-msgs,#dm-messages,.sheet,.modal';
  document.addEventListener('touchstart',function(e){
    if(e.touches.length!==1)return;
    const t=e.touches[0],target=e.target;
    sx=t.clientX;sy=t.clientY;
    active=(sx<=26||sx>=window.innerWidth-26)&&!target.closest(blocked)&&!document.querySelector('.sheet.open,.modal.open');
  },{passive:true});
  document.addEventListener('touchend',function(e){
    if(!active)return;active=false;
    const t=e.changedTouches[0],dx=t.clientX-sx,dy=t.clientY-sy;
    if(Math.abs(dx)<75||Math.abs(dx)<Math.abs(dy)*1.5)return;
    const current=parse().name,base=routes.indexOf(({lesson:'home',play:'home',auth:'me',pay:'me',user:'me',friends:'chat'}[current]||current));
    if(base<0)return;
    const next=dx<0?Math.min(routes.length-1,base+1):Math.max(0,base-1);
    if(next!==base)go(routes[next]==='home'?'#/':'#/'+routes[next]);
  },{passive:true});
})();
/* ---------- страховка: сайт не должен молча чернеть ---------- */
const BUILD='1214c';
/* если файлы сайта загружены разных версий (например, обновили не все) — говорим об этом прямо на странице */
function fileCheck(){
  try{
    const V=window.R1C_V||{},bad=[];
    ['intro','skins','cloud','track','maze'].forEach(k=>{if(V[k]!==BUILD)bad.push(k+'.js')});
    const cs=getComputedStyle(document.documentElement);
    if(cs.getPropertyValue('--bv-style').trim()!==BUILD)bad.push('style.css');
    if(cs.getPropertyValue('--bv-skins').trim()!==BUILD)bad.push('skins.css');
    if(!window.R1C_CFG)bad.push('config.js');
    if(!bad.length)return;
    console.warn('Старые или отсутствующие файлы:',bad.join(', '));
    const d=document.createElement('div');d.id='vermsg';d.setAttribute('role','alert');
    d.innerHTML='<b>Сайт загружен не полностью.</b> Не обновлены: '+bad.map(esc).join(', ')+'. Загрузи на GitHub ВСЕ файлы из архива (с заменой), подожди пару минут и обнови страницу.';
    document.body.appendChild(d);
  }catch(e){console.error('fileCheck',e)}
}
function fatal(e){
  console.error('boot',e);
  try{
    const i=document.getElementById('intro');if(i)i.style.display='none';
    const v=document.getElementById('view');
    if(v)v.innerHTML=`<div class="card edge" style="margin:24px 16px"><h2 style="margin:0 0 8px">Сайт не смог запуститься</h2><p class="mut">Обнови страницу. Если не помогает, возможно, файлы сайта загружены не все или разных версий.</p><p class="mut sm" style="word-break:break-word">Ошибка: ${esc(String(e&&e.message||e))}</p></div>`;
    fileCheck();
  }catch(x){}
}
boot().catch(fatal);
})();
