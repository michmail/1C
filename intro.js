(window.R1C_V=window.R1C_V||{}).intro='1214c';
/* =====================================================
   1С Квест — кинематографичная заставка и звук «та-дам».
   • Картинка: canvas 2D, всё считается от времени (а не от числа кадров),
     спрайты рисуются один раз заранее — поэтому не тормозит.
   • Звук: собирается заранее в OfflineAudioContext (низкий удар «та», нарастание,
     глубокий удар «дам» с хвостом) и проигрывается с нужного места.
     Браузеры не дают включить звук без касания — поэтому, если звук не разрешён сам,
     сначала показывается стартовый экран «Войти» (gate): одно касание — и заставка идёт со звуком с первой секунды.
     Если стартовый экран отключён, остаётся подсказка «Коснись экрана», и звук подхватывается
     ровно с того момента заставки, где она сейчас.
   Публичный API: window.R1CIntro = { play, gate, setGreet, prime, soundTest, skip }
   ===================================================== */
(function(){
'use strict';
var T=4.9;               /* длительность заставки, секунд */
var T_AUDIO=5.6;         /* длина звука */
var HIT1=.72,HIT2=1.86;  /* моменты ударов «та» и «дам» (общие для звука и картинки) */
var PAL=['#FFD800','#FFA81F','#F0523A','#E0457B','#8A5CFF','#2F6BFF'];

function prefOn(){try{var p=JSON.parse(localStorage.getItem('r1c_prefs')||'{}');return p.sound!==false}catch(e){return true}}
function calmOn(){try{var p=JSON.parse(localStorage.getItem('r1c_prefs')||'{}');if(p.motion==='off')return true}catch(e){}
  return !!(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)}
var clamp=function(x,a,b){return x<(a||0)?(a||0):x>(b===undefined?1:b)?(b===undefined?1:b):x};
var sstep=function(a,b,x){x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
var eoc=function(x){x=clamp(x);return 1-Math.pow(1-x,3)};
var eoq=function(x){x=clamp(x);return 1-Math.pow(1-x,5)};
var eob=function(x){x=clamp(x);var c1=1.9,c3=c1+1;return 1+c3*Math.pow(x-1,3)+c1*Math.pow(x-1,2)};

/* =====================================================
   ЗВУК
   ===================================================== */
var AU=null,BUF=null,bufP=null,src=null,srcGain=null,playing=false,silentEl=null,justUnlocked=0,muted=false;
var run={active:false,t0:0,el:null,hint:null};

function noiseBuf(oc,sec,seed){
  var n=Math.floor(oc.sampleRate*sec),b=oc.createBuffer(2,n,oc.sampleRate),s=seed||1;
  for(var ch=0;ch<2;ch++){var d=b.getChannelData(ch);for(var i=0;i<n;i++){s=(s*1664525+1013904223)>>>0;d[i]=(s/4294967296)*2-1}}
  return b;
}
function reverbIR(oc,sec,decay){
  var n=Math.floor(oc.sampleRate*sec),b=oc.createBuffer(2,n,oc.sampleRate),s=7;
  for(var ch=0;ch<2;ch++){var d=b.getChannelData(ch);for(var i=0;i<n;i++){s=(s*1664525+1013904223)>>>0;var r=(s/4294967296)*2-1;d[i]=r*Math.pow(1-i/n,decay)*(i<oc.sampleRate*.012?i/(oc.sampleRate*.012):1)}}
  return b;
}
function buildSound(){
  var OAC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
  if(!OAC)return Promise.resolve(null);
  var sr=44100,oc;
  try{oc=new OAC(2,Math.ceil(sr*T_AUDIO),sr)}catch(e){return Promise.resolve(null)}
  var master=oc.createGain();master.gain.value=.9;
  var comp=oc.createDynamicsCompressor();
  comp.threshold.value=-16;comp.knee.value=14;comp.ratio.value=5;comp.attack.value=.004;comp.release.value=.25;
  master.connect(comp);comp.connect(oc.destination);
  var verb=oc.createConvolver();verb.buffer=reverbIR(oc,2.6,2.4);
  var wet=oc.createGain();wet.gain.value=.5;verb.connect(wet);wet.connect(comp);
  var N=noiseBuf(oc,3.2,11);

  function env(g,t,a,peak,d){
    g.gain.setValueAtTime(.0001,t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak,.0002),t+a);
    g.gain.exponentialRampToValueAtTime(.0001,t+a+d);
  }
  function osc(type,f,t,dur,peak,a,toReverb,f2,fT){
    var o=oc.createOscillator(),g=oc.createGain();
    o.type=type;o.frequency.setValueAtTime(f,t);
    if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+(fT||.2));
    env(g,t,a,peak,dur);o.connect(g);g.connect(master);if(toReverb){var s=oc.createGain();s.gain.value=toReverb;g.connect(s);s.connect(verb)}
    o.start(t);o.stop(t+dur+a+.1);return g;
  }
  function noise(t,dur,peak,a,type,f0,f1,q,toReverb){
    var s=oc.createBufferSource();s.buffer=N;s.loop=true;
    var flt=oc.createBiquadFilter();flt.type=type;flt.Q.value=q||.7;
    flt.frequency.setValueAtTime(f0,t);if(f1)flt.frequency.exponentialRampToValueAtTime(f1,t+dur);
    var g=oc.createGain();env(g,t,a,peak,dur);
    s.connect(flt);flt.connect(g);g.connect(master);
    if(toReverb){var r=oc.createGain();r.gain.value=toReverb;g.connect(r);r.connect(verb)}
    s.start(t,0,dur+a+.2);s.stop(t+dur+a+.2);
  }
  /* 1. нарастание перед ударами: шум с растущей частотой + низкий «пад» */
  (function(){
    var t=.05,dur=HIT2-.12;
    var s=oc.createBufferSource();s.buffer=N;s.loop=true;
    var f=oc.createBiquadFilter();f.type='bandpass';f.Q.value=1.1;
    f.frequency.setValueAtTime(260,t);f.frequency.exponentialRampToValueAtTime(5200,t+dur);
    var g=oc.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.2,t+dur*.92);g.gain.linearRampToValueAtTime(.0001,t+dur+.06);
    s.connect(f);f.connect(g);g.connect(master);var r=oc.createGain();r.gain.value=.5;g.connect(r);r.connect(verb);
    s.start(t);s.stop(t+dur+.1);
    [98,98.9,146.8,147.9].forEach(function(fr,i){
      var o=oc.createOscillator(),lp=oc.createBiquadFilter(),gg=oc.createGain();
      o.type='sawtooth';o.frequency.value=fr;lp.type='lowpass';lp.Q.value=2;
      lp.frequency.setValueAtTime(180,t);lp.frequency.exponentialRampToValueAtTime(1500,t+dur);
      gg.gain.setValueAtTime(.0001,t);gg.gain.exponentialRampToValueAtTime(.05,t+dur*.9);gg.gain.linearRampToValueAtTime(.0001,t+dur+.05);
      o.connect(lp);lp.connect(gg);gg.connect(master);o.start(t);o.stop(t+dur+.1);
    });
  })();
  /* 2. «та»: плотный средне-низкий удар */
  osc('sine',150,HIT1,.7,.75,.006,.15,92,.14);
  osc('triangle',196,HIT1,.5,.22,.006,.2,98,.12);
  osc('sine',46,HIT1,.55,.5,.01,0,40,.3);
  noise(HIT1,.09,.28,.002,'highpass',1800,0,.7,.2);
  noise(HIT1,.35,.16,.004,'lowpass',900,180,.7,.25);
  /* 3. «дам»: глубокий удар, аккорд, взрывной шум, блеск и длинный хвост */
  osc('sine',92,HIT2,3.4,.95,.012,.1,46,.32);
  osc('sine',98,HIT2,2.8,.5,.012,.2,98);
  osc('sine',196,HIT2,1.6,.16,.012,.3);
  noise(HIT2,.8,.5,.004,'lowpass',2600,120,.6,.5);
  noise(HIT2,.12,.3,.001,'highpass',1400,0,.7,.3);
  [[98,0],[146.83,0],[196,0],[233.08,0],[293.66,0]].forEach(function(n,i){
    [-7,7].forEach(function(det){
      var o=oc.createOscillator(),lp=oc.createBiquadFilter(),g=oc.createGain();
      o.type='sawtooth';o.frequency.value=n[0];o.detune.value=det+(i%2?3:-3);
      lp.type='lowpass';lp.Q.value=.9;lp.frequency.setValueAtTime(500,HIT2);lp.frequency.exponentialRampToValueAtTime(2300,HIT2+.22);lp.frequency.exponentialRampToValueAtTime(420,HIT2+3);
      env(g,HIT2,.03,.062-i*.006,3.2);
      o.connect(lp);lp.connect(g);g.connect(master);var r=oc.createGain();r.gain.value=.55;g.connect(r);r.connect(verb);
      o.start(HIT2);o.stop(HIT2+3.4);
    });
  });
  [1568,2349.3,3136,4698.6,6272].forEach(function(fr,i){osc('sine',fr,HIT2+.03+i*.05,2.2-i*.2,.03/(1+i*.4),.01,.9)});
  /* 4. тихий воздух под хвостом */
  noise(HIT2+.3,2.6,.05,.5,'bandpass',900,300,.5,.6);

  return new Promise(function(ok){
    var done=false;function fin(buf){if(done)return;done=true;
      if(buf){ /* нормализация пика до ~0.92 */
        var pk=0,c,i,d;for(c=0;c<buf.numberOfChannels;c++){d=buf.getChannelData(c);for(i=0;i<d.length;i+=2){var v=Math.abs(d[i]);if(v>pk)pk=v}}
        if(pk>.0001){var k=.92/pk;for(c=0;c<buf.numberOfChannels;c++){d=buf.getChannelData(c);for(i=0;i<d.length;i++)d[i]*=k}}
        var tail=Math.floor(sr*.25);for(c=0;c<buf.numberOfChannels;c++){d=buf.getChannelData(c);for(i=0;i<tail;i++)d[d.length-1-i]*=i/tail}
      }
      ok(buf||null)}
    try{var p=oc.startRendering();if(p&&p.then)p.then(fin,function(){fin(null)});else oc.oncomplete=function(e){fin(e.renderedBuffer)}}catch(e){fin(null)}
    setTimeout(function(){fin(null)},9000);
  });
}
function ensureBuf(){if(!bufP)bufP=buildSound().then(function(b){BUF=b;maybeStart();return b});return bufP}

/* На iPhone звук Web Audio глушится переключателем «без звука», если не включить звуковую сессию «воспроизведение». */
function silentSession(){
  try{if(navigator.audioSession&&navigator.audioSession.type!=='playback')navigator.audioSession.type='playback'}catch(e){}
  try{
    if(!silentEl){
      var a=document.createElement('audio');a.setAttribute('playsinline','');a.loop=true;a.preload='auto';a.volume=.001;
      a.src='data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQAAAAA=';
      silentEl=a;
    }
    var p=silentEl.play();if(p&&p.catch)p.catch(function(){});
  }catch(e){}
}
function getCtx(){
  if(AU)return AU;
  try{var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;AU=new C({latencyHint:'interactive'});AU.onstatechange=function(){if(AU.state==='running'){hideHint();maybeStart()}}}catch(e){try{AU=new (window.AudioContext||window.webkitAudioContext)()}catch(e2){AU=null}}
  return AU;
}
/* вызывается из нажатия пальцем: именно так браузер разрешает звук */
function prime(){
  if(!prefOn())return;
  var c=getCtx();if(!c)return;
  justUnlocked=Date.now();
  silentSession();
  try{var p=c.resume();if(p&&p.then)p.then(function(){maybeStart()},function(){})}catch(e){}
  ensureBuf();
}
function stopSound(){
  if(!src)return;
  try{var t=AU.currentTime;srcGain.gain.cancelScheduledValues(t);srcGain.gain.setValueAtTime(srcGain.gain.value,t);srcGain.gain.linearRampToValueAtTime(0,t+.15);src.stop(t+.2)}catch(e){}
  src=null;playing=false;
}
/* играет с того места, где сейчас заставка (если пользователь коснулся экрана не сразу) */
function maybeStart(){
  if(playing||muted||!run.active||!BUF||!AU||AU.state!=='running'||!prefOn())return;
  var off=Math.max(0,(performance.now()-run.t0)/1000);
  if(off>T_AUDIO-.4)return;
  startBuf(off);
}
function startBuf(off){
  try{
    src=AU.createBufferSource();src.buffer=BUF;srcGain=AU.createGain();srcGain.gain.value=1;
    src.connect(srcGain);srcGain.connect(AU.destination);
    src.onended=function(){playing=false};
    src.start(0,off||0);playing=true;
  }catch(e){playing=false}
}
/* проверка звука из «Профиля» */
function soundTest(){
  if(!prefOn())return;
  prime();
  var go=function(){
    if(!BUF||!AU||AU.state!=='running')return false;
    stopSound();startBuf(0);return true;
  };
  ensureBuf().then(function(){if(!go()){var n=0,iv=setInterval(function(){if(go()||++n>20)clearInterval(iv)},100)}});
}
/* первое касание/клавиша в любом месте страницы разблокирует звук */
['pointerdown','touchend','keydown','click'].forEach(function(ev){
  window.addEventListener(ev,function(){if(prefOn()&&(!AU||AU.state!=='running'))prime()},{capture:true,passive:true});
});

/* =====================================================
   КАРТИНКА
   ===================================================== */
function sprite(w,h,fn){var c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
function radial(size,stops){return sprite(size,size,function(x,w){var g=x.createRadialGradient(w/2,w/2,0,w/2,w/2,w/2);stops.forEach(function(s){g.addColorStop(s[0],s[1])});x.fillStyle=g;x.fillRect(0,0,w,w)})}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
var FONT="'Geologica','Golos Text',system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif";

function makeSprites(L){
  var S={L:L},P=Math.round(L);
  /* значок: золотая плитка со стеклянным бликом и «1С» */
  S.logo=sprite(P,P,function(x,w){
    var pad=w*.04,s=w-pad*2,r=s*.235;
    rr(x,pad,pad,s,s,r);
    var g=x.createLinearGradient(0,pad,0,pad+s);g.addColorStop(0,'#FFF08A');g.addColorStop(.35,'#FFD800');g.addColorStop(1,'#E69500');
    x.fillStyle=g;x.fill();
    x.save();rr(x,pad,pad,s,s,r);x.clip();
    var h=x.createLinearGradient(0,pad,0,pad+s*.55);h.addColorStop(0,'rgba(255,255,255,.55)');h.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=h;x.fillRect(pad,pad,s,s*.55);
    var sh=x.createRadialGradient(w*.5,w*1.05,w*.2,w*.5,w*1.05,w*.8);sh.addColorStop(0,'rgba(120,50,0,0)');sh.addColorStop(1,'rgba(120,50,0,.28)');
    x.fillStyle=sh;x.fillRect(0,0,w,w);
    x.restore();
    rr(x,pad+1.5,pad+1.5,s-3,s-3,r-1.5);x.lineWidth=Math.max(2,w*.012);x.strokeStyle='rgba(255,255,255,.55)';x.stroke();
    x.font='800 '+Math.round(w*.5)+'px '+FONT;x.textAlign='center';x.textBaseline='alphabetic';
    var tx=w/2-w*.015,ty=w*.655;
    x.fillStyle='rgba(255,255,255,.55)';x.fillText('1С',tx,ty+w*.012);
    x.fillStyle='#10131C';x.fillText('1С',tx,ty);
  });
  /* отражение «на полу»: перевёрнутый значок с затуханием */
  S.refl=sprite(P,Math.round(P*.5),function(x,w,h){
    x.save();x.translate(0,P);x.scale(1,-1);x.drawImage(S.logo,0,0);x.restore();
    x.globalCompositeOperation='destination-in';
    var g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'rgba(0,0,0,.36)');g.addColorStop(1,'rgba(0,0,0,0)');
    x.fillStyle=g;x.fillRect(0,0,w,h);
  });
  S.glow=radial(256,[[0,'rgba(255,236,170,1)'],[.18,'rgba(255,200,70,.7)'],[.5,'rgba(255,140,30,.2)'],[1,'rgba(255,120,0,0)']]);
  S.white=radial(128,[[0,'rgba(255,255,255,1)'],[.3,'rgba(255,255,255,.5)'],[1,'rgba(255,255,255,0)']]);
  S.dot=radial(32,[[0,'rgba(255,240,200,1)'],[.4,'rgba(255,220,150,.45)'],[1,'rgba(255,200,120,0)']]);
  S.bokeh=sprite(96,96,function(x,w){x.beginPath();x.arc(w/2,w/2,w/2-2,0,7);var g=x.createRadialGradient(w/2,w/2,w*.15,w/2,w/2,w/2);g.addColorStop(0,'rgba(255,255,255,.1)');g.addColorStop(.85,'rgba(255,255,255,.22)');g.addColorStop(1,'rgba(255,255,255,.55)');x.fillStyle=g;x.fill()});
  /* анаморфотный блик: горизонтальная полоса с цветной каймой */
  S.streak=sprite(1024,32,function(x,w,h){
    var g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(255,140,40,0)');g.addColorStop(.22,'rgba(255,160,60,.3)');g.addColorStop(.5,'rgba(255,250,235,1)');g.addColorStop(.78,'rgba(90,170,255,.3)');g.addColorStop(1,'rgba(60,140,255,0)');
    x.fillStyle=g;x.fillRect(0,h*.36,w,h*.28);
    var v=x.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(0,0,0,1)');v.addColorStop(.5,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,1)');
    x.globalCompositeOperation='destination-out';x.fillStyle=v;x.fillRect(0,0,w,h);
  });
  /* лучи света */
  S.rays=sprite(768,768,function(x,w){
    x.translate(w/2,w/2);
    for(var i=0;i<18;i++){
      var a=i/18*Math.PI*2+((i*37)%7)*.05,wd=.05+((i*53)%5)*.018,len=w*.5;
      var g=x.createLinearGradient(0,0,Math.cos(a)*len,Math.sin(a)*len);g.addColorStop(0,'rgba(255,225,150,.55)');g.addColorStop(1,'rgba(255,190,90,0)');
      x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.lineTo(Math.cos(a-wd)*len,Math.sin(a-wd)*len);x.lineTo(Math.cos(a+wd)*len,Math.sin(a+wd)*len);x.closePath();x.fill();
    }
  });
  /* ленты света (как у кино-логотипов): по цвету палитры */
  S.rib=PAL.map(function(c){return sprite(48,8,function(x,w,h){var g=x.createLinearGradient(0,0,w,0);g.addColorStop(0,c+'00');g.addColorStop(.5,c);g.addColorStop(1,c+'00');x.fillStyle=g;x.fillRect(0,0,w,h)})});
  S.grain=sprite(160,160,function(x,w,h){var d=x.createImageData(w,h),s=3;for(var i=0;i<d.data.length;i+=4){s=(s*1664525+1013904223)>>>0;var v=(s>>>24);d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0)});
  /* пылинки */
  S.dust=[];for(var i=0;i<56;i++){var s=(i*9301+49297)%233280;S.dust.push({x:(s%1000)/1000,y:((s*7)%1000)/1000,z:.3+((s*3)%700)/1000,vx:(((s*5)%100)/100-.5)*.03,vy:-.01-((s*11)%100)/100*.03,ph:(s%628)/100})}
  S.bk=[];for(var j=0;j<9;j++){var q=(j*7919+104729)%99991;S.bk.push({x:(q%1000)/1000,y:((q*13)%1000)/1000,r:.03+((q*3)%100)/100*.05,vx:(((q*5)%100)/100-.5)*.01,ph:(q%628)/100,a:.4+((q*7)%60)/100})}
  return S;
}
function makeVignette(W,H){
  return sprite(256,256,function(x,w){var g=x.createRadialGradient(w/2,w/2,w*.18,w/2,w/2,w*.72);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(.6,'rgba(0,0,0,.35)');g.addColorStop(1,'rgba(0,0,0,.92)');x.fillStyle=g;x.fillRect(0,0,w,w)});
}

function draw(ctx,W,H,t,S,V,pat){
  var L=S.L,cx=W/2,cy=H*.47,i,k;
  ctx.setTransform(1,0,0,1,0,0);ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);

  /* камера: медленный наезд + удар на «дам» */
  var punch=t>HIT2?Math.exp(-(t-HIT2)*5.2):0,punch1=t>HIT1?Math.exp(-(t-HIT1)*9):0;
  var zoom=1+.075*sstep(0,4.4,t)+.05*punch+.014*punch1;
  var shake=t>HIT2?Math.exp(-(t-HIT2)*8)*L*.011:0;
  var sx=Math.sin(t*71)*shake,sy=Math.cos(t*63)*shake;
  var out=sstep(2.9,4.1,t);                  /* значок уходит в свет */
  ctx.save();
  ctx.translate(cx+sx,cy+sy);ctx.scale(zoom*(1+out*.5),zoom*(1+out*.5));ctx.translate(-cx,-cy);

  /* тёплое свечение за значком после «дам» */
  var bg=sstep(HIT2-.05,HIT2+.9,t)*(1-sstep(3.6,4.5,t));
  ctx.globalCompositeOperation='lighter';
  if(bg>0){var gs=L*(3.1+punch*.8);ctx.globalAlpha=.55*bg;ctx.drawImage(S.glow,cx-gs/2,cy-gs/2,gs,gs)}
  /* лучи */
  var rayA=sstep(HIT2,HIT2+.5,t)*(1-sstep(3.2,4.2,t));
  if(rayA>0){var rs=L*5.2*(.9+punch*.15);ctx.save();ctx.translate(cx,cy);ctx.rotate(t*.1);ctx.globalAlpha=.34*rayA;ctx.drawImage(S.rays,-rs/2,-rs/2,rs,rs);ctx.restore()}
  /* боке и пылинки */
  var dA=sstep(0,.9,t)*(1-sstep(3.7,4.6,t));
  for(i=0;i<S.bk.length;i++){var b=S.bk[i],bx=((b.x+b.vx*t)%1+1)%1*W,by=b.y*H,br=b.r*Math.min(W,H)*(1+.1*Math.sin(t*.8+b.ph));
    ctx.globalAlpha=dA*b.a*.22*(.6+.4*Math.sin(t*.9+b.ph))*(.4+bg*.9);ctx.drawImage(S.bokeh,bx-br,by-br,br*2,br*2)}
  for(i=0;i<S.dust.length;i++){var d=S.dust[i],dx=((d.x+d.vx*t)%1+1)%1*W,dy=((d.y+d.vy*t)%1+1)%1*H,ds=L*.035*d.z;
    ctx.globalAlpha=dA*.55*d.z*(.5+.5*Math.sin(t*2.3+d.ph));ctx.drawImage(S.dot,dx-ds,dy-ds,ds*2,ds*2)}

  /* анаморфотный блик-полоса: растёт во время нарастания, вспыхивает на ударах */
  var stW=(.12+.5*eoc(t/HIT2))*W*(1+.8*punch)*(1+out*.8);
  var stA=clamp(sstep(.05,.5,t)*.55+.45*punch+.25*punch1)*(1-sstep(3.8,4.5,t));
  if(stA>0){
    ctx.globalAlpha=stA;ctx.drawImage(S.streak,cx-stW,cy-L*.05,stW*2,L*.1);
    ctx.globalAlpha=stA*.5;ctx.drawImage(S.streak,cx-stW*.6,cy-L*.012,stW*1.2,L*.024);
    ctx.globalAlpha=stA*.35;var wg=L*.7*(.4+sstep(0,HIT2,t));ctx.drawImage(S.white,cx-wg,cy-wg*.35,wg*2,wg*.7);
  }

  /* отражение на «полу» и сам значок: появляется световой волной слева направо */
  var rev=eoq((t-HIT1)/.95);
  if(rev>0){
    var pop=.9+.1*eob((t-HIT1)/.55),Ls=L*pop,lx=cx-Ls/2,ly=cy-Ls/2;
    var edge=lx-Ls*.12+rev*(Ls*1.24);                  /* положение светящегося края */
    ctx.globalCompositeOperation='source-over';
    ctx.save();ctx.beginPath();ctx.rect(lx-4,ly-Ls*.1,Math.max(0,edge-lx+4),Ls*1.9);ctx.clip();
    ctx.globalAlpha=1-out*.9;
    ctx.drawImage(S.refl,lx,ly+Ls*1.015,Ls,Ls*.5);
    ctx.drawImage(S.logo,lx,ly,Ls,Ls);
    ctx.restore();
    if(rev<1){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.9*(1-rev*.4);var ew=Ls*.5;ctx.drawImage(S.white,edge-ew/2,ly-Ls*.1,ew,Ls*1.2)}
    /* блик по значку после «дам» */
    var gl=sstep(HIT2+.05,HIT2+.85,t)*(1-sstep(HIT2+.7,HIT2+1.2,t));
    if(gl>0){ctx.save();ctx.beginPath();rr(ctx,lx+Ls*.04,ly+Ls*.04,Ls*.92,Ls*.92,Ls*.22);ctx.clip();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=.8*gl;
      var gx=lx-Ls*.4+(t-HIT2-.05)/.8*Ls*1.8,gw=Ls*.3;ctx.drawImage(S.white,gx-gw/2,ly-Ls*.2,gw,Ls*1.4);ctx.restore()}
    /* свечение, когда значок рассыпается */
    if(out>0){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=out*.85*(1-sstep(3.9,4.5,t));var og=L*3.4;ctx.drawImage(S.glow,cx-og/2,cy-og/2,og,og)}
  }

  /* ударные волны (кольца) */
  ctx.globalCompositeOperation='lighter';
  var rg=[[HIT1,.9,.5,1.5],[HIT2,1.4,.9,3.2]];
  for(k=0;k<rg.length;k++){
    var a=t-rg[k][0];if(a>0&&a<rg[k][1]){var p=a/rg[k][1],rad=L*(.35+rg[k][3]*eoc(p));
      ctx.globalAlpha=rg[k][2]*(1-p)*(1-p);ctx.lineWidth=Math.max(1,L*.05*(1-p)+1);ctx.strokeStyle='rgba(255,226,150,1)';
      ctx.beginPath();ctx.arc(cx,cy,rad,0,6.2832);ctx.stroke();
    }
  }

  /* название: буквы сближаются, как в титрах фильма */
  var ta=sstep(HIT2+.12,HIT2+.95,t)*(1-sstep(3.5,4.2,t));
  if(ta>0){
    var fs=Math.round(L*.19),word='КВЕСТ',sp=fs*(.62-.3*eoc((t-HIT2-.1)/1.5));
    ctx.globalCompositeOperation='source-over';
    ctx.font='700 '+fs+'px '+FONT;ctx.textBaseline='middle';ctx.textAlign='left';
    var widths=[],tot=0;for(i=0;i<word.length;i++){var w=ctx.measureText(word[i]).width;widths.push(w);tot+=w+(i<word.length-1?sp:0)}
    var x0=cx-tot/2,ty=cy+L*.78,cur=x0;
    for(i=0;i<word.length;i++){
      var la=clamp(ta*1.6-i*.09);
      ctx.globalAlpha=la*.28;ctx.fillStyle='#FFC845';ctx.fillText(word[i],cur-fs*.015,ty+fs*.02);
      ctx.globalAlpha=la;var gr=ctx.createLinearGradient(0,ty-fs*.5,0,ty+fs*.5);gr.addColorStop(0,'#FFFFFF');gr.addColorStop(1,'#FFE08A');ctx.fillStyle=gr;ctx.fillText(word[i],cur,ty);
      cur+=widths[i]+sp;
    }
  }

  /* ленты света: расходятся веером и гаснут */
  var rb=sstep(2.55,3.2,t)*(1-sstep(3.9,4.6,t));
  if(rb>0){
    ctx.globalCompositeOperation='lighter';
    var n=15,spread=L*(.12+1.55*eoc((t-2.55)/1.5));
    for(i=0;i<n;i++){
      var u=(i-(n-1)/2)/((n-1)/2),sp2=S.rib[i%S.rib.length];
      var bw=L*(.2+.5*(1-Math.abs(u)))*(.6+.4*Math.sin(i*1.7+t*2.2)),bx2=cx+u*spread*2.2;
      ctx.globalAlpha=rb*(.3+.35*(1-Math.abs(u)));
      ctx.drawImage(sp2,bx2-bw/2,-H*.1,bw,H*1.2);
    }
  }
  ctx.restore();

  /* вспышки */
  var fl=(t>HIT2?.5*Math.exp(-(t-HIT2)*8):0)+(t>HIT1?.16*Math.exp(-(t-HIT1)*12):0);
  if(fl>.004){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=clamp(fl,0,.8);ctx.fillStyle='#fff3d6';ctx.fillRect(0,0,W,H)}

  /* виньетка, плёночное зерно, кинематографические полосы */
  ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
  ctx.drawImage(V,0,0,W,H);
  ctx.globalAlpha=.055;ctx.save();ctx.translate((Math.floor(t*24)*53)%160,(Math.floor(t*24)*97)%160);ctx.fillStyle=pat;ctx.fillRect(-160,-160,W+320,H+320);ctx.restore();
  ctx.globalAlpha=1;
  var bar=H*.085*eoc(t/.75);ctx.fillStyle='#000';ctx.fillRect(0,0,W,bar);ctx.fillRect(0,H-bar,W,bar);
}

/* =====================================================
   Запуск
   ===================================================== */
function hideHint(){if(run.hint){run.hint.classList.remove('on')}}
function setGreet(text){
  if(!run.active||!run.el)return;
  var h=run.el.querySelector('.in-hi');
  if(!text){if(h)h.remove();return}
  if(!h){h=document.createElement('div');h.className='in-hi';run.el.appendChild(h)}
  h.textContent=text;
  /* текст появляется во второй половине заставки */
  var late=Math.max(0,2.35-(performance.now()-run.t0)/1000);
  h.style.animationDelay=late+'s';
}
function skip(){if(run.finish)run.finish()}

/* =====================================================
   Стартовый экран «Нажми, чтобы войти».
   Браузеры (особенно iPhone) не включают звук, пока человек ни разу не коснулся страницы, —
   это правило самого браузера, обойти его нельзя. Поэтому сначала проверяем, разрешён ли звук
   сразу (так бывает на компьютере у тех, кто уже заходил). Если нет — показываем чёрный
   стартовый экран: одно касание — и заставка идёт уже со звуком, с самого начала.
   Возвращает обещание: {sound:true|false} после касания, либо {sound:true,auto:true}, если экран не понадобился.
   ===================================================== */
function probe(){
  return new Promise(function(res){
    var c=getCtx();if(!c){res(false);return}
    if(c.state==='running'){res(true);return}
    var done=false,fin=function(){if(!done){done=true;res(c.state==='running')}};
    try{var p=c.resume();if(p&&p.then)p.then(fin,fin)}catch(e){}
    setTimeout(fin,350);
  });
}
function gate(){
  var el=document.getElementById('intro');
  if(!el||calmOn()||!prefOn())return Promise.resolve({sound:false,skip:true});
  ensureBuf();                                   /* звук собирается, пока человек не нажал */
  el.className='intro go';el.style.opacity='';el.style.display='block';el.innerHTML='';
  return probe().then(function(ok){
    if(ok)return {sound:true,auto:true};
    return new Promise(function(res){
      el.className='intro gate';
      el.innerHTML='<div class="gt"><div class="gt-logo" aria-hidden="true">1С</div><div class="gt-t">1С Квест</div>'+
        '<button type="button" class="gt-btn" data-snd="1"><span class="gt-pl" aria-hidden="true"></span>Войти</button>'+
        '<button type="button" class="gt-mute" data-snd="0">без звука</button></div>';
      /* страховка: если кнопка почему-то не видна (старый стиль, скрытая заставка) — не держим человека на чёрном экране */
      var bt=el.querySelector('.gt-btn');
      if(!bt||!bt.offsetHeight||getComputedStyle(el).display==='none'){res({sound:false,skip:true});return}
      var done=false;
      function go(snd){
        if(done)return;done=true;
        el.onclick=null;window.removeEventListener('keydown',key,true);
        try{window.R1CSkins&&R1CSkins.gyroAsk&&R1CSkins.gyroAsk()}catch(e){}   /* iPhone спросит доступ к наклону — тоже только по касанию */
        if(snd)prime();                              /* внутри самого касания — иначе браузер не разрешит */
        res({sound:snd});
      }
      function key(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();go(true)}}
      el.onclick=function(e){var b=e.target&&e.target.closest&&e.target.closest('[data-snd]');go(!b||b.getAttribute('data-snd')!=='0')};
      window.addEventListener('keydown',key,true);
    });
  });
}
function play(o){
  o=o||{};
  if(calmOn())return false;
  var el=document.getElementById('intro');if(!el)return false;
  if(run.active&&run.finish)run.finish(true);
  var wantSound=o.sound!==false&&prefOn();muted=!wantSound;
  var W0=window.innerWidth,H0=window.innerHeight;
  var dprBase=Math.min(window.devicePixelRatio||1,1.5),px=Math.sqrt(1500000/(W0*H0));
  var dpr=Math.max(.6,Math.min(dprBase,px,1.25));
  var W=Math.round(W0*dpr),H=Math.round(H0*dpr);
  el.className='intro go';el.style.opacity='';el.style.display='block';
  el.innerHTML='<canvas class="in-cv"></canvas>'+(o.greet?'<div class="in-hi" style="animation-delay:2.35s">'+String(o.greet).replace(/[&<>]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;'}[c]})+'</div>':'')+'<div class="in-snd" role="note">Коснись экрана — включится звук</div>';
  var cv=el.querySelector('canvas'),ctx=cv.getContext('2d',{alpha:false});
  cv.width=W;cv.height=H;
  var L=Math.round(Math.min(W*.5,H*.34,420*dpr));
  var S=makeSprites(L),V=makeVignette(W,H),pat=ctx.createPattern(S.grain,'repeat');
  run={active:true,t0:performance.now(),el:el,hint:el.querySelector('.in-snd'),finish:null};
  var raf=0,fin=false,gesture=0;
  if(typeof o.at==='number'){draw(ctx,W,H,o.at,S,V,pat);run.finish=function(){};return true}   /* кадр для проверки внешнего вида */
  if(wantSound){
    ensureBuf();
    /* если звук уже разрешён (например, после нажатия «Войти») — играем сразу */
    if(AU&&AU.state==='running')maybeStart();
    else if(AU&&AU.state==='suspended'){try{AU.resume().then(maybeStart,function(){})}catch(e){}}
    setTimeout(function(){if(run.active&&(!AU||AU.state!=='running')&&wantSound)run.hint.classList.add('on')},650);
  }
  function finish(quick){
    if(fin)return;fin=true;
    cancelAnimationFrame(raf);stopSound();run.active=false;
    var done=function(){el.className='intro';el.innerHTML='';el.style.display='none';el.style.opacity='';el.onclick=null;if(o.after)try{o.after()}catch(e){}};
    if(quick===true){done();return}
    el.style.transition='opacity .35s ease';el.style.opacity='0';setTimeout(function(){el.style.transition='';done()},370);
  }
  run.finish=finish;
  function frame(){
    if(fin)return;
    var t=(performance.now()-run.t0)/1000;
    if(t>=T){finish(true);return}
    if(!document.hidden)draw(ctx,W,H,t,S,V,pat);
    /* к концу сайт проявляется из-под заставки */
    if(t>T-.55)el.style.opacity=String(clamp(1-(t-(T-.55))/.55));
    raf=requestAnimationFrame(frame);
  }
  raf=requestAnimationFrame(frame);
  el.onclick=function(){
    /* касание, которое только что включило звук, заставку не пропускает */
    if(Date.now()-justUnlocked<450&&wantSound&&AU&&AU.state!=='running'||Date.now()-justUnlocked<220){return}
    finish();
  };
  setTimeout(function(){finish(true)},T*1000+1500);
  return true;
}

window.R1CIntro={play:play,gate:gate,setGreet:setGreet,prime:prime,soundTest:soundTest,skip:skip,duration:T,_buf:function(){return ensureBuf()}};
/* звук собираем заранее, пока страница грузится: рендер идёт вне основного потока */
if(prefOn()&&!calmOn()){try{if(!sessionStorage.getItem('r1c_sp'))setTimeout(ensureBuf,0)}catch(e){}}
})();
