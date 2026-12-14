(window.R1C_V=window.R1C_V||{}).skins='1214c';
/* =====================================================
   1С Квест — стили оформления, свой фон, «Вода» (WebGL) и ограничитель FPS.
   Подключается в <head> ДО остальных скриптов: ограничитель кадров должен
   успеть обернуть requestAnimationFrame раньше заставки, игр и воды.
   Хранилище: localStorage['r1c_skin'] (настройки) + IndexedDB 'r1c_skin' (фото фона).
   ===================================================== */
(function(){
'use strict';
var KEY='r1c_skin',DOC=document.documentElement;
var D={skin:'note',fps:0,fpsMeter:false,bgBlur:0,bgDim:30,emu:'site',hasBg:false,gyro:true};
var S=(function(){try{return Object.assign({},D,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){return Object.assign({},D)}})();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}
var SKINS=['note','tg','vk','aqua'];
if(SKINS.indexOf(S.skin)<0)S.skin='note';

/* ---------- ограничитель кадров (тестовый режим) ----------
   Оборачиваем requestAnimationFrame: всё, что рисуется кадрами (заставка, вода, игры),
   получает не чаще заданной частоты. 90 и 120 — «до»: больше, чем может экран, не бывает. */
var nRAF=window.requestAnimationFrame.bind(window),nCAF=window.cancelAnimationFrame.bind(window);
var gate=-1e9,seq=1,pend={},passed=0;
function minGap(){return (S.fps>0&&S.fps<=60)?1000/S.fps-2.2:0}
window.requestAnimationFrame=function(cb){
  var id=seq++;
  function tick(ts){
    var m=minGap();
    if(m&&ts!==gate&&ts-gate<m){pend[id]=nRAF(tick);return}
    if(ts!==gate){gate=ts;passed++}
    delete pend[id];cb(ts);
  }
  pend[id]=nRAF(tick);return id;
};
window.cancelAnimationFrame=function(id){if(pend[id]!==undefined){nCAF(pend[id]);delete pend[id]}};

/* ---------- маленький счётчик FPS ----------
   «Кадры» считаются через тот же ограниченный requestAnimationFrame, что и заставка, вода и игры,
   поэтому цифра показывает реальный эффект лимита; «экран» — сколько кадров даёт сам дисплей. */
var meter=null,mLast=0,mEff=0,mNat=0;
function meterNat(ts){
  mNat++;
  if(!mLast)mLast=ts;
  if(ts-mLast>=500){
    var sec=(ts-mLast)/1000;
    if(meter)meter.textContent=Math.round(mEff/sec)+' FPS'+(S.fps?' · лимит '+S.fps:'')+' · экран '+Math.round(mNat/sec);
    mEff=0;mNat=0;mLast=ts;
  }
  if(S.fpsMeter)nRAF(meterNat);else{if(meter){meter.remove();meter=null}}
}
function meterEff(){mEff++;if(S.fpsMeter&&meter)window.requestAnimationFrame(meterEff)}
function applyMeter(){
  if(S.fpsMeter&&!meter&&document.body){
    meter=document.createElement('div');meter.id='fpsm';meter.setAttribute('aria-hidden','true');document.body.appendChild(meter);
    mLast=0;mEff=0;mNat=0;nRAF(meterNat);window.requestAnimationFrame(meterEff);
  }else if(!S.fpsMeter&&meter){meter.remove();meter=null}
}

/* ---------- состояние на <html> ---------- */
function applyAttrs(){
  DOC.dataset.skin=S.skin;
  if(S.hasBg)DOC.dataset.bg='1';else delete DOC.dataset.bg;
  DOC.style.setProperty('--bgblur',S.bgBlur+'px');
  DOC.style.setProperty('--bgdim',(S.bgDim/100).toFixed(2));
}
applyAttrs();

/* ---------- IndexedDB для фото ---------- */
function idb(){return new Promise(function(ok,no){
  try{var r=indexedDB.open('r1c_skin',1);r.onupgradeneeded=function(){r.result.createObjectStore('f')};r.onsuccess=function(){ok(r.result)};r.onerror=function(){no(r.error)}}catch(e){no(e)}
})}
function idbGet(k){return idb().then(function(db){return new Promise(function(ok,no){var q=db.transaction('f').objectStore('f').get(k);q.onsuccess=function(){ok(q.result)};q.onerror=function(){no(q.error)}})})}
function idbPut(k,v){return idb().then(function(db){return new Promise(function(ok,no){var t=db.transaction('f','readwrite');t.objectStore('f').put(v,k);t.oncomplete=ok;t.onerror=function(){no(t.error)}})})}
function idbDel(k){return idb().then(function(db){return new Promise(function(ok,no){var t=db.transaction('f','readwrite');t.objectStore('f').delete(k);t.oncomplete=ok;t.onerror=function(){no(t.error)}})})}

/* ---------- слои фона ---------- */
var fx=null,bgImg=null,cv=null,bgURL='',bgImage=null;
function ensureFx(){
  if(fx||!document.body)return;
  fx=document.createElement('div');fx.id='bgfx';fx.setAttribute('aria-hidden','true');
  fx.innerHTML='<div class="bgimg"></div><canvas class="bgwater"></canvas><div class="bgdim"></div>';
  document.body.insertBefore(fx,document.body.firstChild);
  bgImg=fx.querySelector('.bgimg');cv=fx.querySelector('canvas');
}
function loadBgBlob(){
  if(!S.hasBg)return Promise.resolve(null);
  return idbGet('bg').catch(function(){return null}).then(function(b){
    if(b)return b;
    try{var d=localStorage.getItem('r1c_bg_data');if(d)return dataURLtoBlob(d)}catch(e){}
    return null;
  });
}
function dataURLtoBlob(u){var p=u.split(','),m=/:(.*?);/.exec(p[0])[1],bin=atob(p[1]),n=bin.length,a=new Uint8Array(n);while(n--)a[n]=bin.charCodeAt(n);return new Blob([a],{type:m})}
function applyBg(){
  ensureFx();
  return loadBgBlob().then(function(b){
    if(bgURL){try{URL.revokeObjectURL(bgURL)}catch(e){}bgURL=''}
    if(!b){S.hasBg=false;bgImage=null;if(bgImg)bgImg.style.backgroundImage='';applyAttrs();water.setTexture(null);return}
    bgURL=URL.createObjectURL(b);
    bgImg.style.backgroundImage='url("'+bgURL+'")';
    var im=new Image();im.onload=function(){bgImage=im;water.setTexture(im)};im.src=bgURL;
    applyAttrs();
  });
}
function downscale(file,max,q){
  return new Promise(function(ok,no){
    var im=new Image(),u=URL.createObjectURL(file);
    im.onload=function(){
      var k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),w=Math.max(1,Math.round(im.naturalWidth*k)),h=Math.max(1,Math.round(im.naturalHeight*k));
      var c=document.createElement('canvas');c.width=w;c.height=h;var x=c.getContext('2d');
      x.fillStyle='#000';x.fillRect(0,0,w,h);x.drawImage(im,0,0,w,h);URL.revokeObjectURL(u);
      c.toBlob(function(b){b?ok(b):no(new Error('Не удалось обработать фото.'))},'image/jpeg',q);
    };
    im.onerror=function(){URL.revokeObjectURL(u);no(new Error('Этот формат фото не открывается в браузере. Выбери JPG, PNG или WebP.'))};
    im.src=u;
  });
}
function say(m){var t=document.getElementById('toast');if(!t)return;t.textContent=m;t.classList.add('show');clearTimeout(say.t);say.t=setTimeout(function(){t.classList.remove('show')},3200)}
function setBgFile(file){
  if(!file)return;
  if(!/^image\//.test(file.type)){say('Выбери картинку: JPG, PNG или WebP.');return}
  if(file.size>25*1024*1024){say('Фото слишком большое (больше 25 МБ).');return}
  say('Обрабатываю фото…');
  downscale(file,1920,.86).then(function(blob){
    return idbPut('bg',blob).then(function(){try{localStorage.removeItem('r1c_bg_data')}catch(e){}return blob},function(){
      /* запасной путь: IndexedDB недоступен (приватный режим) */
      return downscale(file,1100,.7).then(function(small){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){try{localStorage.setItem('r1c_bg_data',r.result);ok(small)}catch(e){no(new Error('Не хватило места в браузере для фото.'))}};r.readAsDataURL(small)})});
    });
  }).then(function(){S.hasBg=true;save();return applyBg()}).then(function(){refresh();say('Фон обновлён')}).catch(function(e){say(e&&e.message||'Не удалось загрузить фото.')});
}
function clearBg(){
  idbDel('bg').catch(function(){});try{localStorage.removeItem('r1c_bg_data')}catch(e){}
  S.hasBg=false;save();applyBg().then(function(){refresh();say('Фон убран')});
}

/* =====================================================
   ВОДА: WebGL-шейдер (рябь по касанию, блики, каустика).
   Если на фоне свое фото — оно «лежит под водой» и преломляется.
   ===================================================== */
var water=(function(){
  var gl=null,prog=null,loc={},tex=null,hasTex=0,texAsp=[1,1],running=false,t0=0,scale=.5,rips=[],ripI=0,lastRip=0,fr=[],failed=false,still=false,rain=0,tilt=[0,0];
  var VS='attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var FS=[
  '#ifdef GL_FRAGMENT_PRECISION_HIGH','precision highp float;','#else','precision mediump float;','#endif',
  'varying vec2 v;uniform vec2 uRes;uniform float uT;uniform float uDark;uniform vec4 uRip[6];uniform sampler2D uTex;uniform float uHas;uniform vec2 uAsp;uniform vec2 uTilt;',
  'float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}',
  'float nz(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}',
  'float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<3;i++){s+=a*nz(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return s;}',
  /* поверхность = сумма бегущих волн; считаем наклон g и кривизну H аналитически.
     Преломление фото берётся из g, а каустика — из определителя якобиана (там, где лучи сходятся, свет ярче) */
  'void waves(vec2 p,float t,out vec2 g,out vec3 H){',
  ' g=vec2(0.);H=vec3(0.);',
  ' p+=.035*vec2(sin(p.y*3.1+t*.21),cos(p.x*2.7-t*.17));',
  ' for(int i=0;i<12;i++){float fi=float(i);float a=fi*2.39996+.7*sin(fi*1.3)+.25*sin(t*.05+fi*2.3);vec2 d=vec2(cos(a),sin(a));float sw=step(fi,1.5);float k=mix(22.+58.*fract(fi*.7548776+.2),4.+fi*3.2,sw);',
  '  float w=.46*sqrt(k)*(1.+.12*sin(fi*2.1));float c=mix(.50,.07,sw);float ph=dot(d,p)*k+t*w+fi*1.9;float sn=sin(ph),cs=cos(ph);',
  '  g+=d*(c/k*cs);H+=vec3(d.x*d.x,d.x*d.y,d.y*d.y)*(-c*sn);}}',
  'vec3 smp(vec2 q){vec2 tu=(q-.5)*uAsp*.95+.5;return texture2D(uTex,clamp(tu,.002,.998)).rgb;}',
  'void main(){',
  ' float asp=uRes.x/uRes.y;vec2 p=vec2((v.x-.5)*asp,v.y-.5);float t=uT;',
  ' vec2 g;vec3 H;waves(p+uTilt*.12,t,g,H);float rim=0.;',
  ' for(int i=0;i<6;i++){vec4 r=uRip[i];if(r.w>0.){float age=t-r.z;if(age>0.&&age<4.5){vec2 c=vec2((r.x-.5)*asp,r.y-.5);vec2 d=p-c;float dist=length(d);float fr=age*.30;float env=exp(-age*1.15)*exp(-abs(dist-fr)*7.)*r.w;float k=sin((dist-fr)*38.)*env;g+=d/(dist+1e-3)*k*.022;rim+=max(k,0.)*max(k,0.);}}}',
  ' vec2 duv=vec2(g.x/asp,g.y)*.8;vec3 col;',
  ' if(uHas>.5){vec2 vt=v-uTilt*.025;col=vec3(smp(vt+duv*1.05).r,smp(vt+duv).g,smp(vt+duv*.95).b);col*=mix(.94,.64,uDark);col=mix(col,col*vec3(.82,.97,1.03)+vec3(0.,.025,.05),.2);}',
  ' else{vec3 shal=mix(vec3(.10,.55,.66),vec3(.03,.34,.46),uDark);vec3 deep=mix(vec3(.01,.22,.44),vec3(.0,.06,.17),uDark);',
  '  float dp=clamp(1.-v.y*.9+(fbm((p+duv-uTilt*.06)*1.4)-.5)*.35,0.,1.);col=mix(shal,deep,smoothstep(.0,1.,dp));',
  '  float sand=fbm((p+duv*.8-uTilt*.06)*5.5+vec2(0.,t*.0));col*=.86+.3*sand;',
  '  float ray=pow(max(0.,sin((p.x*2.4+p.y*.9+.5*sin(t*.13+p.y*2.))*4.2)),5.);col+=ray*(1.-dp*.6)*vec3(.35,.7,.8)*mix(.09,.05,uDark);}',
  ' float det=(1.+H.x)*(1.+H.z)-H.y*H.y;float foc=1./(abs(det)+.07);',
  ' float caus=smoothstep(3.,11.,foc);float glow=clamp(foc*.22,0.,1.);',
  ' col*=.90+.16*glow;col+=caus*vec3(.50,.86,.98)*mix(.38,.27,uDark);',
  ' vec3 N=normalize(vec3(-g*7.,1.));vec3 L=normalize(vec3(-.35+uTilt.x*.3,.5+uTilt.y*.3,.8));float sp=pow(max(dot(reflect(-L,N),vec3(0.,0.,1.)),0.),70.);col+=sp*vec3(.95,.99,1.)*.22+rim*vec3(.5,.7,.8)*.22;',
  ' float vg=dot(v-.5,v-.5);col*=1.-.5*vg;',
  ' gl_FragColor=vec4(col,1.);}'
  ].join('\n');
  function sh(type,src){var s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){console.warn(gl.getShaderInfoLog(s));return null}return s}
  function init(){
    if(gl||failed)return !!gl;
    ensureFx();if(!cv)return false;
    try{gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:false})||cv.getContext('experimental-webgl')}catch(e){gl=null}
    if(!gl){failed=true;return false}
    var vs=sh(gl.VERTEX_SHADER,VS),fs=sh(gl.FRAGMENT_SHADER,FS);
    if(!vs||!fs){failed=true;gl=null;return false}
    prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);
    if(!gl.getProgramParameter(prog,gl.LINK_STATUS)){failed=true;gl=null;return false}
    gl.useProgram(prog);
    var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    var pl=gl.getAttribLocation(prog,'p');gl.enableVertexAttribArray(pl);gl.vertexAttribPointer(pl,2,gl.FLOAT,false,0,0);
    ['uRes','uT','uDark','uTex','uHas','uAsp','uTilt'].forEach(function(n){loc[n]=gl.getUniformLocation(prog,n)});
    loc.uRip=gl.getUniformLocation(prog,'uRip[0]')||gl.getUniformLocation(prog,'uRip');
    tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([0,0,0,255]));
    gl.uniform1i(loc.uTex,0);
    cv.addEventListener('webglcontextlost',function(e){e.preventDefault();stop();failed=true;gl=null;DOC.classList.add('nogl')});
    for(var i=0;i<6;i++)rips.push(0,0,-99,0);
    resize();if(pend)upload(pend);return true;
  }
  function pot(n){return n&(n-1)===0}
  var pend=null;
  function setTexture(im){
    pend=im;
    if(!gl){if(S.skin==='aqua')init();return}   /* init() сам загрузит pend */
    upload(im);
  }
  function upload(im){
    if(!gl)return;
    gl.useProgram(prog);gl.bindTexture(gl.TEXTURE_2D,tex);
    if(!im){hasTex=0;return}
    try{
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
      var w=im.naturalWidth,h=im.naturalHeight,c=document.createElement('canvas'),m=1024,k=Math.min(1,m/Math.max(w,h));
      /* NPOT-текстуры в WebGL1 работают только с CLAMP и без mipmap — этого достаточно */
      c.width=Math.max(2,Math.round(w*k));c.height=Math.max(2,Math.round(h*k));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      hasTex=1;texAsp=[1,1];coverAsp();
    }catch(e){hasTex=0}
  }
  function coverAsp(){
    if(!bgImage)return;var a=innerWidth/innerHeight,b=bgImage.naturalWidth/bgImage.naturalHeight;
    texAsp=a>b?[1,b/a]:[a/b,1];
  }
  function resize(){
    if(!cv)return;
    var W=Math.max(1,innerWidth),H=Math.max(1,innerHeight),max=380000,k=Math.min(1,Math.sqrt(max/(W*H)))*scale*2;
    k=Math.min(k,Math.min(1,devicePixelRatio||1));
    cv.width=Math.max(64,Math.round(W*k));cv.height=Math.max(64,Math.round(H*k));
    if(gl)gl.viewport(0,0,cv.width,cv.height);
    coverAsp();
  }
  function ripple(x,y,s){
    if(!gl||!running)return;
    var now=performance.now();if(now-lastRip<70&&s<1)return;lastRip=now;
    var t=(now-t0)/1000;
    rips[ripI*4]=x/innerWidth;rips[ripI*4+1]=1-y/innerHeight;rips[ripI*4+2]=t;rips[ripI*4+3]=s||.8;ripI=(ripI+1)%6;
    if(still)start();
  }
  function frame(ts){
    if(!running)return;
    var t=(performance.now()-t0)/1000,t1=performance.now();
    if(DOC.dataset.skin!=='aqua'||document.hidden){running=false;return}
    gl.useProgram(prog);
    gl.uniform2f(loc.uRes,cv.width,cv.height);gl.uniform1f(loc.uT,t);
    gl.uniform1f(loc.uDark,DOC.dataset.mode==='dark'?1:0);gl.uniform1f(loc.uHas,hasTex);gl.uniform2f(loc.uAsp,texAsp[0],texAsp[1]);gl.uniform2f(loc.uTilt,tilt[0],tilt[1]);
    gl.uniform4fv(loc.uRip,new Float32Array(rips));
    gl.drawArrays(gl.TRIANGLES,0,3);
    /* дождик: редкие капли сами по себе */
    if(t>rain){rain=t+1.6+Math.random()*2.6;ripple(innerWidth*(.1+Math.random()*.8),innerHeight*(.1+Math.random()*.8),.55)}
    /* подстройка качества: если кадры тяжёлые — снижаем разрешение воды */
    var dt=performance.now()-t1;fr.push(dt);
    if(fr.length>45){var a=fr.reduce(function(x,y){return x+y},0)/fr.length;fr=[];if(a>9&&scale>.28){scale*=.82;resize()}}
    if(calmMode()){running=false;still=true;return}
    nRAF(function(ts){requestAnimationFrame(frame)});
  }
  function calmMode(){return DOC.dataset.motion==='off'||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)}
  function start(){
    if(S.skin!=='aqua')return;
    if(!init()){DOC.classList.add('nogl');return}
    DOC.classList.remove('nogl');
    if(running)return;running=true;still=false;if(!t0)t0=performance.now()-3000;
    requestAnimationFrame(frame);
  }
  function stop(){running=false}
  window.addEventListener('resize',function(){if(gl){resize()}});
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&S.skin==='aqua')start()});
  window.addEventListener('pointerdown',function(e){if(S.skin==='aqua')ripple(e.clientX,e.clientY,1.1)},{passive:true});
  window.addEventListener('pointermove',function(e){if(S.skin==='aqua'&&e.pointerType==='mouse')ripple(e.clientX,e.clientY,.45)},{passive:true});
  return {start:start,stop:stop,setTexture:setTexture,ripple:ripple,resize:resize,tilt:function(x,y){tilt[0]=x;tilt[1]=y}};
})();


/* =====================================================
   ГИРОСКОП: фон «плывёт» вслед за наклоном телефона.
   • фото-фон сдвигается, в «Воде» фото и волны с бликами сдвигаются с разной глубиной,
     бумажная клетка/линейка/точки тоже чуть едут;
   • «нуль» наклона сам подстраивается (около 6 секунд), поэтому не нужно держать телефон ровно;
   • на iPhone браузер спрашивает разрешение на датчик — запрос идёт по первому касанию;
   • при «Меньше анимации» отключено.
   ===================================================== */
var gyro=(function(){
  var st='idle',listening=false,asked=false,granted=false,seen=false,tx=0,ty=0,x=0,y=0,bx=null,by=null,lt=0,raf=0,ang=0;
  var RANGE=22,PHOTO=30,PAPER=14;
  function cl(v){return v<-1?-1:v>1?1:v}
  function api(){return typeof window.DeviceOrientationEvent!=='undefined'}
  function needPerm(){return api()&&typeof DeviceOrientationEvent.requestPermission==='function'}
  function avail(){return api()&&((navigator.maxTouchPoints||0)>0||seen)}
  function calmNow(){return DOC.dataset.motion==='off'||(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)}
  function scrAngle(){var a=(window.screen&&screen.orientation&&typeof screen.orientation.angle==='number')?screen.orientation.angle:(typeof window.orientation==='number'?window.orientation:0);return ((a%360)+360)%360}
  function notify(){try{refresh()}catch(e){}}
  function onOri(e){
    if(!S.gyro)return;
    var g=e.gamma,b=e.beta;
    if(g==null||b==null||isNaN(g)||isNaN(b))return;
    if(!seen){seen=true;st='on';notify()}
    if(calmNow()){if(tx||ty||x||y){tx=ty=0;if(!raf)raf=requestAnimationFrame(tick)}return}
    var a=scrAngle();if(a!==ang){ang=a;bx=null}
    var rx,ry;
    if(a===90){rx=b;ry=-g}else if(a===270){rx=-b;ry=g}else if(a===180){rx=-g;ry=-b}else{rx=g;ry=b}
    var now=performance.now();
    if(bx===null){bx=rx;by=ry;lt=now}
    var k=1-Math.exp(-Math.min(1000,now-lt)/6000);lt=now;
    bx+=(rx-bx)*k;by+=(ry-by)*k;
    tx=cl((rx-bx)/RANGE);ty=cl((ry-by)/RANGE);
    if(!raf)raf=requestAnimationFrame(tick);
  }
  function tick(){
    raf=0;
    x+=(tx-x)*.16;y+=(ty-y)*.16;
    paint();
    if(Math.abs(tx-x)>.002||Math.abs(ty-y)>.002)raf=requestAnimationFrame(tick);
    else if(!tx&&!ty){x=y=0;paint()}
  }
  function paint(){
    var gl=S.skin==='aqua'&&!DOC.classList.contains('nogl');
    if(bgImg)bgImg.style.transform=(S.hasBg&&!gl&&(x||y))?'translate3d('+(-x*PHOTO).toFixed(1)+'px,'+(-y*PHOTO).toFixed(1)+'px,0)':'';
    water.tilt(x,y);
    var b=document.body,pp=DOC.dataset.paper;
    if(b){
      if(!S.hasBg&&S.skin!=='aqua'&&(pp==='grid'||pp==='ruled'||pp==='dots')&&(x||y)){
        var o=pp==='grid'?-1:0;
        b.style.backgroundPosition=(o-Math.round(x*PAPER*2)/2)+'px '+(o-Math.round(y*PAPER*2)/2)+'px';
      }else if(b.style.backgroundPosition)b.style.backgroundPosition='';
    }
  }
  function listen(){
    if(listening)return;listening=true;
    window.addEventListener('deviceorientation',onOri,true);
    setTimeout(function(){if(S.gyro&&!seen&&st!=='denied'&&(!needPerm()||granted)){st='nosensor';notify()}},2500);
  }
  function unlisten(){
    if(listening){window.removeEventListener('deviceorientation',onOri,true);listening=false}
    tx=ty=0;bx=null;if(!raf)raf=requestAnimationFrame(tick);
  }
  /* вызывать из касания: на iPhone только так можно спросить разрешение */
  function ask(){
    if(!S.gyro||!api())return;
    if(needPerm()){
      if(asked)return;asked=true;
      try{DeviceOrientationEvent.requestPermission().then(function(r){if(r==='granted'){granted=true;st=seen?'on':'idle';listen();setTimeout(function(){if(S.gyro&&!seen&&st==='idle'){st='nosensor';notify()}},2500)}else{st='denied';notify()}},function(){st='denied';notify()})}catch(e){}
    }else listen();
  }
  function toggle(){
    S.gyro=!S.gyro;save();
    if(S.gyro){asked=false;if(st==='denied'||st==='nosensor')st='idle';ask()}else unlisten();
    refresh();
  }
  function text(){
    if(!S.gyro)return 'Выключено.';
    if(st==='denied')return 'Доступ к датчику не разрешён. Закрой вкладку, открой сайт заново и нажми «Разрешить».';
    if(st==='nosensor')return 'Датчик наклона на этом устройстве не найден.';
    if(calmNow())return 'Отключено, потому что включён режим «Меньше анимации».';
    if(st==='on')return 'Работает: наклоняй телефон — фон двигается.';
    return needPerm()&&!granted?'Нажми «Разрешить», когда телефон спросит доступ к движению.':'Ждём данные от датчика…';
  }
  function boot(){if(S.gyro&&api())listen()}   /* слушаем сразу: на iPhone событий не будет, пока не нажато «Разрешить» */
  /* первое касание: на iPhone именно оно открывает запрос на разрешение */
  ['click','touchend'].forEach(function(ev){window.addEventListener(ev,function(){if(S.gyro&&needPerm()&&!asked)ask()},{capture:true,passive:true})});
  return {boot:boot,ask:ask,toggle:toggle,avail:avail,text:text,state:function(){return {st:st,seen:seen,x:x,y:y,listening:listening}}};
})();

/* ---------- смена стиля ---------- */
function setSkin(id){
  if(SKINS.indexOf(id)<0)return;
  S.skin=id;save();applyAttrs();
  if(id==='aqua')water.start();else water.stop();
  window.dispatchEvent(new CustomEvent('r1c-skin',{detail:{skin:id}}));
  refresh();
}
function set(patch){Object.assign(S,patch);save();applyAttrs();applyMeter();refresh()}

/* =====================================================
   Панель настроек (вставляется в «Профиль»)
   ===================================================== */
var SK=[
  {id:'note',t:'Тетрадь',d:'Родной стиль сайта'},
  {id:'tg',t:'Telegram',d:'Как на iPhone'},
  {id:'vk',t:'ВКонтакте',d:'Как в приложении ВК'},
  {id:'aqua',t:'Вода',d:'Всё прозрачное',beta:1}
];
var FPS=[[0,'Авто'],[30,'30'],[60,'60'],[90,'90'],[120,'120']];
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function seg(attr,items,cur){
  var i=Math.max(0,items.findIndex(function(x){return String(x[0])===String(cur)}));
  return '<div class="seg2" style="--n:'+items.length+';--i:'+i+'"><i class="thumb"></i>'+items.map(function(x){return '<button data-sk="'+attr+'" data-v="'+x[0]+'" class="'+(String(x[0])===String(cur)?'on':'')+'">'+x[1]+'</button>'}).join('')+'</div>';
}
function panel(){
  var tiles=SK.map(function(k){
    return '<button class="sk-tile'+(S.skin===k.id?' on':'')+'" data-sk="skin" data-v="'+k.id+'" aria-pressed="'+(S.skin===k.id)+'"><span class="skp skp-'+k.id+'"><i></i><i></i><i></i><u></u></span><b>'+k.t+(k.beta?' <em class="sk-beta">тест</em>':'')+'</b><small>'+k.d+'</small></button>';
  }).join('');
  var hint=S.skin==='aqua'?'<div class="msg sk-note"><b>Пробный режим.</b> «Вода» тяжёлая для видеокарты и на разных устройствах работает по-разному: на слабых телефонах возможны задержки — тогда включи другой стиль или ограничь FPS ниже.</div>':'';
  return '<div id="skpanel" class="stack" style="gap:14px">'+
   '<h2 class="sec-t" style="margin:8px 0 0">Стиль приложения</h2>'+
   '<div class="card"><div class="sk-tiles">'+tiles+'</div>'+hint+'</div>'+
   '<div class="card"><div class="lbl">Свой фон</div>'+
     '<div class="sk-bg"><span class="sk-prev'+(S.hasBg?' has':'')+'" id="skprev"></span><div class="stack" style="gap:8px;flex:1;min-width:0">'+
       '<label class="btn sm pri" for="sk-file" style="align-self:flex-start">'+(S.hasBg?'Заменить фото':'Выбрать фото')+'</label>'+
       (S.hasBg?'<button class="btn sm ghost" data-sk="bg-clear" style="align-self:flex-start">Убрать фон</button>':'')+
       '<input id="sk-file" type="file" accept="image/*" hidden></div></div>'+
     '<p class="mut sm" style="margin-top:10px">Фото ставится фоном в любом стиле. В стиле «Вода» оно лежит под водой и колышется от касаний. Файл хранится только в этом браузере.</p>'+
     (S.hasBg?'<div class="sk-sl"><label for="sk-blur">Размытие</label><input type="range" id="sk-blur" min="0" max="24" step="1" value="'+S.bgBlur+'" data-sk="blur"><b id="sk-blur-v">'+S.bgBlur+'</b></div>'+
       '<div class="sk-sl"><label for="sk-dim">Затемнение</label><input type="range" id="sk-dim" min="0" max="80" step="5" value="'+S.bgDim+'" data-sk="dim"><b id="sk-dim-v">'+S.bgDim+'%</b></div>':'')+
   '</div>'+
   (gyro.avail()?'<div class="card"><div class="opt-row"><div><b>Фон двигается от наклона</b><div class="mut sm">Гироскоп телефона</div></div><button class="sw '+(S.gyro?'on':'')+'" data-sk="gyro" role="switch" aria-checked="'+S.gyro+'" aria-label="Фон двигается от наклона"></button></div><p class="mut sm" style="margin:10px 0 0">'+gyro.text()+'</p></div>':'')+
   '<div class="card"><div class="row between"><b>Плавность (FPS)</b><span class="sk-beta big">тест</span></div>'+
     seg('fps',FPS,S.fps)+
     '<p class="mut sm" style="margin:10px 0 0">Ограничивает всё, что рисуется кадрами: заставку, воду и игры. 90 и 120 работают, только если экран устройства так умеет — выше частоты экрана не бывает.</p>'+
     '<div class="opt-row" style="margin-top:12px"><div><b>Показывать FPS</b><div class="mut sm">Счётчик в углу экрана</div></div><button class="sw '+(S.fpsMeter?'on':'')+'" data-sk="meter" role="switch" aria-checked="'+S.fpsMeter+'" aria-label="Показывать FPS"></button></div>'+
   '</div>'+
   '<div class="card"><div class="lbl">Оформление эмулятора 1С</div>'+seg('emu',[['site','Как на сайте'],['classic','Классика 1С']],S.emu)+
     '<p class="mut sm" style="margin:10px 0 0">«Как на сайте» красит эмулятор в цвета выбранной темы. «Классика» — привычные синие цвета платформы.</p></div>'+
  '</div>';
}
function refresh(){
  var p=document.getElementById('skpanel');
  if(!p)return;
  var olds=[].map.call(p.querySelectorAll('.seg2'),function(e){return e.style.getPropertyValue('--i')});
  var tmp=document.createElement('div');tmp.innerHTML=panel();var n=tmp.firstChild;
  var segs=n.querySelectorAll('.seg2'),tos=[].map.call(segs,function(e){return e.style.getPropertyValue('--i')});
  [].forEach.call(segs,function(e,k){if(olds[k]!==undefined)e.style.setProperty('--i',olds[k])});
  p.replaceWith(n);paintPrev();
  void n.offsetWidth;
  [].forEach.call(n.querySelectorAll('.seg2'),function(e,k){e.style.setProperty('--i',tos[k])});
}
function paintPrev(){var el=document.getElementById('skprev');if(el&&bgURL)el.style.backgroundImage='url("'+bgURL+'")'}

document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-sk]');if(!b||b.tagName==='INPUT')return;
  var a=b.dataset.sk,v=b.dataset.v;
  if(a==='skin')setSkin(v);
  else if(a==='fps')set({fps:+v});
  else if(a==='meter')set({fpsMeter:!S.fpsMeter});
  else if(a==='gyro')gyro.toggle();
  else if(a==='emu'){set({emu:v});window.dispatchEvent(new CustomEvent('r1c-skin',{detail:{emu:v}}))}
  else if(a==='bg-clear')clearBg();
});
document.addEventListener('input',function(e){
  var t=e.target;if(!t||!t.dataset||!t.dataset.sk)return;
  if(t.dataset.sk==='blur'){S.bgBlur=+t.value;var o=document.getElementById('sk-blur-v');if(o)o.textContent=t.value;DOC.style.setProperty('--bgblur',S.bgBlur+'px');save()}
  else if(t.dataset.sk==='dim'){S.bgDim=+t.value;var o2=document.getElementById('sk-dim-v');if(o2)o2.textContent=t.value+'%';DOC.style.setProperty('--bgdim',(S.bgDim/100).toFixed(2));save()}
});
document.addEventListener('change',function(e){
  var t=e.target;if(t&&t.id==='sk-file'&&t.files&&t.files[0]){setBgFile(t.files[0]);t.value=''}
});

function boot(){
  ensureFx();applyAttrs();applyMeter();
  applyBg().then(function(){paintPrev()});
  if(S.skin==='aqua')water.start();
  gyro.boot();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();

window.R1CSkins={
  get:function(){return Object.assign({},S)},
  set:set,setSkin:setSkin,panel:panel,refresh:refresh,paintPrev:paintPrev,
  emu:function(){return S.emu},
  fps:function(){return S.fps},
  water:water,setBgFile:setBgFile,clearBg:clearBg,gyro:gyro,gyroAsk:gyro.ask
};
})();
