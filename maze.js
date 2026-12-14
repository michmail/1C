(window.R1C_V=window.R1C_V||{}).maze='1214c';
/* =====================================================
   1С Квест — «Серверная 3D»: настоящий 3D-лабиринт (рейкастинг на canvas).
   Ты — администратор в тёмной серверной. Найди 5 модулей конфигурации,
   отбивайся патчами от багов и дойди до выхода, пока не кончилось время.
   Управление: W/S — вперёд/назад, ← → — поворот, A/D — шаг в сторону, пробел — патч.
   На телефоне: левый «джойстик» — движение, правая часть экрана — поворот, кнопка «Патч».
   ===================================================== */
(window.R1C_GAME_MODS=window.R1C_GAME_MODS||[]).push(function(K){
'use strict';
var GAME_START=K.GAME_START,gameDef=K.gameDef,gmIntro=K.gmIntro,gmResult=K.gmResult,gmStat=K.gmStat,gmKeys=K.gmKeys,gmOn=K.gmOn,gmLater=K.gmLater,
    stage=K.stage,$=K.$,esc=K.esc,shuffle=K.shuffle,gameFinish=K.gameFinish,buzz=K.buzz,ic=K.ic,GM=K.GM,hearts3=K.hearts3,GP=K.GP,DBG=K.DBG;

var MODS=[
  ['Справочник','список объектов: товары, клиенты','С','#FFD84A'],
  ['Документ','событие с датой и номером','Д','#7CE0FF'],
  ['Регистр','копит остатки и обороты','Р','#9CF0B4'],
  ['Отчёт','показывает данные, не меняет их','О','#FF9CCB'],
  ['Форма','окно, где пользователь работает','Ф','#C79CFF']
];
var TEX=64;

function hash(x,y,s){var h=(x*374761393+y*668265263+s*1274126177)|0;h=(h^(h>>>13))*1274126177|0;return((h^(h>>>16))>>>0)/4294967295}
function mkTex(kind){
  var c=document.createElement('canvas');c.width=c.height=TEX;var x=c.getContext('2d');
  if(kind===0){ /* стойка с серверами */
    x.fillStyle='#1B2233';x.fillRect(0,0,TEX,TEX);
    for(var r=0;r<5;r++){
      var y=3+r*12.4;x.fillStyle='#2A3248';x.fillRect(3,y,TEX-6,10);x.fillStyle='#0E121C';x.fillRect(5,y+2,34,6);
      for(var v=0;v<8;v++){x.fillStyle='#3A445E';x.fillRect(7+v*4,y+3,2,4)}
      for(var l=0;l<4;l++){var h=hash(l,r,7);x.fillStyle=h<.5?'#38E08A':h<.8?'#FFB84A':'#5AB0FF';x.fillRect(43+l*5,y+3,3,3)}
    }
    x.fillStyle='#0A0D14';x.fillRect(0,0,2,TEX);x.fillRect(TEX-2,0,2,TEX);
  }else if(kind===1){ /* панель с кабелями */
    x.fillStyle='#232B3F';x.fillRect(0,0,TEX,TEX);
    x.strokeStyle='#0F1320';x.lineWidth=2;x.strokeRect(1,1,TEX-2,TEX-2);x.beginPath();x.moveTo(TEX/2,0);x.lineTo(TEX/2,TEX);x.moveTo(0,TEX/2);x.lineTo(TEX,TEX/2);x.stroke();
    for(var p=0;p<4;p++){var px=(p%2)*32+14,py=Math.floor(p/2)*32+14;x.fillStyle='#3A4560';x.fillRect(px,py,8,8);x.fillStyle='#0A0D14';x.fillRect(px+2,py+2,4,4)}
    x.strokeStyle='#FFB84A';x.lineWidth=2;x.beginPath();x.moveTo(4,TEX/2-4);x.lineTo(TEX-4,TEX/2-4);x.stroke();
    x.strokeStyle='#5AB0FF';x.beginPath();x.moveTo(4,TEX/2+4);x.lineTo(TEX-4,TEX/2+4);x.stroke();
  }else{ /* стена с бегущим «кодом» */
    x.fillStyle='#161C2C';x.fillRect(0,0,TEX,TEX);
    x.font='bold 8px monospace';x.textBaseline='top';
    for(var ry=0;ry<8;ry++){var s='';for(var cx=0;cx<7;cx++)s+=hash(cx,ry,3)<.5?'1':'0';x.fillStyle=hash(ry,2,9)<.25?'#38E08A':'#2C5E58';x.fillText(s,3,ry*8)}
    x.strokeStyle='#0A0D14';x.lineWidth=2;x.strokeRect(1,1,TEX-2,TEX-2);
  }
  var d=x.getImageData(0,0,TEX,TEX),a=new Uint32Array(d.data.buffer.slice(0));
  return a;
}
function spr(w,h,fn){var c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);return c}
function mkModule(m){
  return spr(64,64,function(x){
    var gl=x.createRadialGradient(32,34,2,32,34,30);gl.addColorStop(0,m[3]+'cc');gl.addColorStop(1,m[3]+'00');x.fillStyle=gl;x.fillRect(0,0,64,64);
    x.fillStyle='#10131C';x.beginPath();x.moveTo(16,14);x.lineTo(48,14);x.lineTo(54,20);x.lineTo(54,52);x.lineTo(10,52);x.lineTo(10,20);x.closePath();x.fill();
    x.strokeStyle=m[3];x.lineWidth=3;x.stroke();
    x.fillStyle=m[3];x.font='800 26px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(m[2],32,35);
    for(var i=0;i<5;i++){x.fillStyle=m[3];x.fillRect(16+i*7,52,4,6)}
  });
}
function mkBug(){
  return spr(64,64,function(x){
    x.strokeStyle='#C0392B';x.lineWidth=3;
    for(var l=0;l<3;l++){var y=30+l*8;x.beginPath();x.moveTo(20,y);x.lineTo(6,y+6-l*2);x.moveTo(44,y);x.lineTo(58,y+6-l*2);x.stroke()}
    var g=x.createRadialGradient(32,30,4,32,34,26);g.addColorStop(0,'#FF6A5A');g.addColorStop(1,'#5A0F0F');
    x.fillStyle=g;x.beginPath();x.ellipse(32,36,17,20,0,0,7);x.fill();
    x.fillStyle='#10131C';x.fillRect(22,22,8,8);x.fillRect(34,22,8,8);
    x.fillStyle='#FFF';x.fillRect(24,24,4,4);x.fillRect(36,24,4,4);
    x.fillStyle='rgba(255,255,255,.35)';x.fillRect(18,40,28,2);x.fillRect(24,46,18,2);
    x.fillStyle='rgba(255,90,70,.9)';x.fillRect(14,52,12,2);x.fillRect(38,56,14,2);
  });
}
function mkExit(open){
  return spr(64,96,function(x){
    var c=open?'124,240,160':'255,100,90';
    var g=x.createLinearGradient(0,0,0,96);g.addColorStop(0,'rgba('+c+',0)');g.addColorStop(.5,'rgba('+c+',.55)');g.addColorStop(1,'rgba('+c+',.15)');
    x.fillStyle=g;x.fillRect(14,0,36,96);
    x.strokeStyle='rgba('+c+',1)';x.lineWidth=3;x.strokeRect(14,18,36,72);
    x.fillStyle='rgba('+c+',1)';x.font='800 10px system-ui,sans-serif';x.textAlign='center';x.fillText(open?'ВЫХОД':'ЗАКРЫТО',32,12);
  });
}

GAME_START.maze=function(){
  var g=gameDef('maze');
  gmIntro(g,[
    'Ты в тёмной серверной. Найди <b>5 модулей</b> конфигурации: Справочник, Документ, Регистр, Отчёт, Форму.',
    'Бродят баги. Коснулись — минус жизнь. Нажми «Патч» (пробел) — баг в центре экрана исчезнет.',
    'Когда все модули собраны, зелёный выход откроется. Время — 3 минуты. Карта запоминает только то, что ты уже видел.',
    'ПК: W/S — вперёд/назад, ← → — поворот, A/D — шаг в сторону. Телефон: левый круг — ходьба, правая часть — поворот.'
  ],run);
  function run(){
    stage().innerHTML='<div class="gm-top"><span class="pill gm-hearts" id="mzH"></span><span class="pill" id="mzM">Модули: 0/5</span><span class="pill gm-clock" id="mzT">3:00</span><button class="btn sm ghost rn-pause" id="mzP" aria-label="Пауза">Ⅱ</button></div>'+
      '<div class="mz-wrap" id="mzW"><canvas id="mzC"></canvas><canvas id="mzMap" class="mz-map" width="108" height="108"></canvas><div class="mz-cross"></div><div class="mz-flash" id="mzFl"></div><div class="mz-msg" id="mzMsg"></div>'+
      '<div class="mz-stick" id="mzSt"><i id="mzKn"></i></div><button class="mz-fire" id="mzF" aria-label="Патч">Патч</button><div class="rn-ov" id="mzO" hidden>Пауза<small>Нажми, чтобы продолжить</small></div></div>'+
      '<p class="mut sm mz-help">Собери модули, не дай багам до себя дотронуться и найди выход.</p>';
    var wrap=$('#mzW'),cv=$('#mzC'),ctx=cv.getContext('2d',{alpha:false}),mm=$('#mzMap'),mx=mm.getContext('2d'),OV=$('#mzO'),MSG=$('#mzMsg');
    /* ---- карта: лабиринт 8×8 клеток (17×17 тайлов), потом несколько проходов для петель ---- */
    var CW=8,MW=CW*2+1,map=[],y,x,i;
    for(y=0;y<MW;y++){map.push([]);for(x=0;x<MW;x++)map[y].push(1)}
    (function carve(){
      var st=[[1,1]];map[1][1]=0;
      while(st.length){
        var c=st[st.length-1],ds=shuffle([[2,0],[-2,0],[0,2],[0,-2]]).filter(function(d){var nx=c[0]+d[0],ny=c[1]+d[1];return nx>0&&ny>0&&nx<MW-1&&ny<MW-1&&map[ny][nx]===1});
        if(!ds.length){st.pop();continue}
        var d=ds[0];map[c[1]+d[1]/2][c[0]+d[0]/2]=0;map[c[1]+d[1]][c[0]+d[0]]=0;st.push([c[0]+d[0],c[1]+d[1]]);
      }
      var tries=0,holes=0;
      while(holes<9&&tries++<300){
        var wx=1+((Math.random()*(MW-2))|0),wy=1+((Math.random()*(MW-2))|0);
        if(map[wy][wx]===1&&((map[wy][wx-1]===0&&map[wy][wx+1]===0&&map[wy-1][wx]===1&&map[wy+1][wx]===1)||(map[wy-1][wx]===0&&map[wy+1][wx]===0&&map[wy][wx-1]===1&&map[wy][wx+1]===1))){map[wy][wx]=0;holes++}
      }
    })();
    /* расстояния от старта (BFS) — чтобы поставить выход далеко, а модули разнести */
    var dist=[];for(y=0;y<MW;y++)dist.push(new Array(MW).fill(-1));
    (function(){var q=[[1,1]];dist[1][1]=0;while(q.length){var c=q.shift();[[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){var nx=c[0]+d[0],ny=c[1]+d[1];if(map[ny][nx]===0&&dist[ny][nx]<0){dist[ny][nx]=dist[c[1]][c[0]]+1;q.push([nx,ny])}})}})();
    var cells=[];for(y=0;y<MW;y++)for(x=0;x<MW;x++)if(map[y][x]===0)cells.push({x:x,y:y,d:dist[y][x]});
    var far=cells.slice().sort(function(a,b){return b.d-a.d})[0];
    var exit={x:far.x+.5,y:far.y+.5};
    var items=[],pool=shuffle(cells.filter(function(c){return c.d>=6&&!(c.x===far.x&&c.y===far.y)}));
    for(i=0;i<pool.length&&items.length<5;i++){
      var c0=pool[i];if(items.every(function(it){return Math.abs(it.x-c0.x-.5)+Math.abs(it.y-c0.y-.5)>=6}))items.push({x:c0.x+.5,y:c0.y+.5,got:false,m:items.length})
    }
    for(i=0;i<pool.length&&items.length<5;i++){var c1=pool[i];if(items.every(function(it){return it.x!==c1.x+.5||it.y!==c1.y+.5}))items.push({x:c1.x+.5,y:c1.y+.5,got:false,m:items.length})}
    /* игрок смотрит в сторону свободного прохода */
    var P={x:1.5,y:1.5,a:0,lives:3,inv:0,mods:0,kills:0,time:180,fire:0};
    if(map[1][2]!==0)P.a=Math.PI/2;
    var bugs=[];
    function spawnBug(far0){
      var cs=cells.filter(function(c){return Math.hypot(c.x+.5-P.x,c.y+.5-P.y)>(far0||9)});
      if(!cs.length)cs=cells;var c=cs[(Math.random()*cs.length)|0];
      bugs.push({x:c.x+.5,y:c.y+.5,dir:Math.random()*6.28,t:0,alive:true,respawn:0,turn:0});
    }
    for(i=0;i<3;i++)spawnBug(10);
    /* ---- видимость карты (туман войны) ---- */
    var seen=[];for(y=0;y<MW;y++)seen.push(new Array(MW).fill(false));
    function reveal(){var px=P.x|0,py=P.y|0;for(var yy=-2;yy<=2;yy++)for(var xx=-2;xx<=2;xx++){var nx=px+xx,ny=py+yy;if(nx>=0&&ny>=0&&nx<MW&&ny<MW)seen[ny][nx]=true}}
    /* ---- текстуры и спрайты ---- */
    var tx=[mkTex(0),mkTex(1),mkTex(2)],sMod=MODS.map(mkModule),sBug=mkBug(),sExitC=mkExit(false),sExitO=mkExit(true);
    /* ---- экран ---- */
    var RW=320,RH=200,img=null,buf=null,zb=null,floorC=null;
    function fit(){
      var cssW=Math.max(260,Math.min(720,wrap.clientWidth||360)),cssH=Math.round(Math.max(260,Math.min(cssW*.95,innerHeight-250)));
      RW=Math.max(180,Math.min(300,Math.round(cssW/1.7)));RH=Math.round(RW*cssH/cssW);
      cv.width=RW;cv.height=RH;cv.style.width='100%';cv.style.height=cssH+'px';
      img=ctx.createImageData(RW,RH);buf=new Uint32Array(img.data.buffer);zb=new Float32Array(RW);
      floorC=new Uint32Array(RH);
      for(var yy=0;yy<RH;yy++){
        var half=RH/2,t=Math.abs(yy-half)/half,r,gg,b;
        if(yy<half){r=10+14*(1-t);gg=14+18*(1-t);b=26+34*(1-t)}else{r=14+22*(1-t)*.6+4;gg=20+26*(1-t)*.6+4;b=34+40*(1-t)*.6+4}
        floorC[yy]=(255<<24)|(b<<16)|(gg<<8)|r;
      }
    }
    fit();gmOn(window,'resize',fit);
    var PLANE=.66;
    function ray(px,py,dx,dy){
      var mxx=px|0,myy=py|0,ddx=Math.abs(1/(dx||1e-9)),ddy=Math.abs(1/(dy||1e-9)),sx,sy,sdx,sdy,side=0,n=0;
      if(dx<0){sx=-1;sdx=(px-mxx)*ddx}else{sx=1;sdx=(mxx+1-px)*ddx}
      if(dy<0){sy=-1;sdy=(py-myy)*ddy}else{sy=1;sdy=(myy+1-py)*ddy}
      while(n++<64){
        if(sdx<sdy){sdx+=ddx;mxx+=sx;side=0}else{sdy+=ddy;myy+=sy;side=1}
        if(mxx<0||myy<0||mxx>=MW||myy>=MW)break;
        if(map[myy][mxx]===1){
          var pd=side===0?sdx-ddx:sdy-ddy,wx=side===0?py+pd*dy:px+pd*dx;wx-=Math.floor(wx);
          return {d:pd,side:side,mx:mxx,my:myy,wx:wx,dx:dx,dy:dy};
        }
      }
      return {d:64,side:0,mx:0,my:0,wx:0,dx:dx,dy:dy};
    }
    var shotT=0;
    function render(){
      var dirX=Math.cos(P.a),dirY=Math.sin(P.a),plX=-dirY*PLANE,plY=dirX*PLANE;
      var xx,yy,half=RH>>1;
      /* потолок и пол */
      for(yy=0;yy<RH;yy++){var c=floorC[yy],o=yy*RW;for(xx=0;xx<RW;xx++)buf[o+xx]=c}
      for(xx=0;xx<RW;xx++){
        var cam=2*xx/RW-1,rdx=dirX+plX*cam,rdy=dirY+plY*cam,h=ray(P.x,P.y,rdx,rdy);
        var pd=Math.max(.05,h.d);zb[xx]=pd;
        var lh=Math.min(RH*3,RW/(2*PLANE*pd)),y0=Math.floor(half-lh/2),y1=Math.floor(half+lh/2),ts=lh/TEX;
        var tex=tx[(h.mx*7+h.my*3)%3<1?0:((h.mx+h.my)&1)?1:2],tX=Math.min(TEX-1,(h.wx*TEX)|0);
        if((h.side===0&&rdx>0)||(h.side===1&&rdy<0))tX=TEX-1-tX;
        var f=Math.min(1,1.25/(1+pd*.34))*(h.side?.7:1);
        var ys=Math.max(0,y0),ye=Math.min(RH-1,y1),ty=(ys-y0)/ts;
        for(yy=ys;yy<=ye;yy++){
          var col=tex[((ty|0)&(TEX-1))*TEX+tX];ty+=1/ts;
          var r=(col&255)*f,gg2=((col>>8)&255)*f,b2=((col>>16)&255)*f;
          buf[yy*RW+xx]=(255<<24)|((b2>255?255:b2)<<16)|((gg2>255?255:gg2)<<8)|(r>255?255:r);
        }
      }
      ctx.putImageData(img,0,0);
      /* спрайты: модули, баги, выход — от дальних к ближним */
      var list=[];
      items.forEach(function(it){if(!it.got)list.push({x:it.x,y:it.y,c:sMod[it.m],sc:.55,lift:.16+Math.sin(performance.now()/380+it.m)*.04,glow:1})});
      bugs.forEach(function(b){if(b.alive)list.push({x:b.x,y:b.y,c:sBug,sc:.62,lift:0,bug:b})});
      list.push({x:exit.x,y:exit.y,c:P.mods>=5?sExitO:sExitC,sc:1.15,lift:0,ex:1});
      list.forEach(function(s){var dx=s.x-P.x,dy=s.y-P.y;s.d=dx*dx+dy*dy});
      list.sort(function(a,b){return b.d-a.d});
      ctx.imageSmoothingEnabled=false;
      var inv=1/(plX*dirY-dirX*plY);
      list.forEach(function(s){
        var sx=s.x-P.x,sy=s.y-P.y,tX2=inv*(dirY*sx-dirX*sy),tY2=inv*(-plY*sx+plX*sy);
        s.tx=tX2;s.ty=tY2;
        if(tY2<=.15)return;
        var scrX=(RW/2)*(1+tX2/tY2),sh=Math.abs(RW/(2*PLANE*tY2))*s.sc,sw=sh*(s.c.width/s.c.height),
            top=half-sh/2+RW/(2*PLANE*tY2)*(.5-s.sc/2)+(-s.lift)*RW/(2*PLANE*tY2)*.6+((s.sc>1)?-sh*.06:0);
        var f=Math.min(1,1.3/(1+tY2*.38)),x0=Math.floor(scrX-sw/2),x1=Math.floor(scrX+sw/2);
        ctx.globalAlpha=f;
        for(var st=Math.max(0,x0);st<Math.min(RW,x1);st++){
          if(tY2<zb[st]){var sxp=Math.floor((st-x0)/(x1-x0)*s.c.width);ctx.drawImage(s.c,sxp,0,1,s.c.height,st,top,1,sh)}
        }
        ctx.globalAlpha=1;
      });
      /* «луч» патча */
      if(shotT>0){ctx.globalAlpha=Math.min(1,shotT*6);ctx.fillStyle='#FFF3A0';ctx.fillRect(RW/2-1,half-1,2,2);ctx.strokeStyle='rgba(255,240,160,.9)';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(RW*.5,RH);ctx.lineTo(RW/2,half);ctx.stroke();ctx.globalAlpha=1}
      return list;
    }
    /* ---- движение ---- */
    function walkable(x,y){return map[y|0][x|0]===0}
    function tryMove(nx,ny){
      var r=.2;
      if(walkable(nx+(nx>P.x?r:-r),P.y)&&walkable(nx+(nx>P.x?r:-r),P.y+r)&&walkable(nx+(nx>P.x?r:-r),P.y-r))P.x=nx;
      if(walkable(P.x,ny+(ny>P.y?r:-r))&&walkable(P.x+r,ny+(ny>P.y?r:-r))&&walkable(P.x-r,ny+(ny>P.y?r:-r)))P.y=ny;
    }
    var K_={},joy={x:0,y:0},turn=0;
    function say(t,ms){MSG.textContent=t;MSG.classList.add('on');clearTimeout(say.t);say.t=setTimeout(function(){MSG.classList.remove('on')},ms||2600)}
    function hud(){$('#mzH').innerHTML=hearts3(P.lives);$('#mzM').textContent='Модули: '+P.mods+'/5';var s=Math.max(0,Math.ceil(P.time));$('#mzT').textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');$('#mzT').classList.toggle('low',s<=30)}
    var over=false,paused=false;
    function lineClear(x0,y0,x1,y1){
      var d=Math.hypot(x1-x0,y1-y0),n=Math.ceil(d*6);
      for(var k=1;k<n;k++){var t=k/n;if(map[(y0+(y1-y0)*t)|0][(x0+(x1-x0)*t)|0]===1)return false}
      return true;
    }
    function fire(list){
      if(P.fire>0||over||paused)return;P.fire=.45;shotT=.12;
      var fl=$('#mzFl');fl.classList.remove('on');void fl.offsetWidth;fl.classList.add('on');
      var best=null;
      (list||[]).forEach(function(s){
        if(!s.bug||s.ty<=.2||s.ty>7)return;
        var sw=Math.abs(RW/(2*PLANE*s.ty))*s.sc*.5,scr=(RW/2)*(1+s.tx/s.ty);
        if(Math.abs(scr-RW/2)<sw*.9&&lineClear(P.x,P.y,s.x,s.y)){if(!best||s.ty<best.ty)best=s}
      });
      if(best){best.bug.alive=false;best.bug.respawn=7;P.kills++;buzz(15);say('Патч применён: баг исправлен',1400)}
    }
    var last=0,lastList=[],mmT=0;
    function update(dt){
      P.time-=dt;if(P.time<=0){P.time=0;end(false,'Время вышло');return}
      if(P.inv>0)P.inv-=dt;if(P.fire>0)P.fire-=dt;if(shotT>0)shotT-=dt;
      var tr=(K_.ArrowRight?1:0)-(K_.ArrowLeft?1:0);P.a+=tr*2.3*dt+turn;turn=0;
      var fw=(K_.KeyW||K_.ArrowUp?1:0)-(K_.KeyS||K_.ArrowDown?1:0)+joy.y,st=(K_.KeyD?1:0)-(K_.KeyA?1:0)+joy.x;
      var mag=Math.hypot(fw,st);if(mag>1){fw/=mag;st/=mag}
      var sp=2.35*dt,dx=Math.cos(P.a)*fw*sp-Math.sin(P.a)*st*sp,dy=Math.sin(P.a)*fw*sp+Math.cos(P.a)*st*sp;
      if(dx||dy)tryMove(P.x+dx,P.y+dy);
      reveal();
      /* модули */
      items.forEach(function(it){
        if(!it.got&&Math.hypot(it.x-P.x,it.y-P.y)<.45){
          it.got=true;P.mods++;buzz(25);var m=MODS[it.m];
          say('Модуль «'+m[0]+'» найден: '+m[1],3200);
          if(P.mods===5)say('Все модули собраны! Беги к зелёному выходу',3600);
        }
      });
      /* баги */
      bugs.forEach(function(b){
        if(!b.alive){b.respawn-=dt;if(b.respawn<=0){var cs=cells.filter(function(c){return Math.hypot(c.x+.5-P.x,c.y+.5-P.y)>9});var c=(cs.length?cs:cells)[(Math.random()*(cs.length||cells.length))|0];b.x=c.x+.5;b.y=c.y+.5;b.alive=true}return}
        var dxp=P.x-b.x,dyp=P.y-b.y,dp=Math.hypot(dxp,dyp),chase=dp<6&&lineClear(b.x,b.y,P.x,P.y),spd=chase?1.25:.8;
        if(chase)b.dir=Math.atan2(dyp,dxp);
        else{b.turn-=dt;if(b.turn<=0){b.dir+= (Math.random()-.5)*2.4;b.turn=.6+Math.random()*1.2}}
        var nx=b.x+Math.cos(b.dir)*spd*dt,ny=b.y+Math.sin(b.dir)*spd*dt,r=.22;
        if(map[(b.y)|0][(nx+(nx>b.x?r:-r))|0]===0)b.x=nx;else b.dir=Math.random()*6.28;
        if(map[(ny+(ny>b.y?r:-r))|0][(b.x)|0]===0)b.y=ny;else b.dir=Math.random()*6.28;
        if(dp<.45&&P.inv<=0){
          P.lives--;P.inv=1.6;buzz(60);hud();var f=$('#mzW');f.classList.remove('hurt');void f.offsetWidth;f.classList.add('hurt');
          /* баг «отпрыгивает» подальше */
          b.alive=false;b.respawn=3;
          if(P.lives<=0){end(false,'Баги победили');return}
          say('Баг задел тебя! Жизней: '+P.lives,1800);
        }
      });
      /* выход */
      if(Math.hypot(exit.x-P.x,exit.y-P.y)<.6){
        if(P.mods>=5){end(true,'Выход найден!');return}
        else if(!update.warn||performance.now()-update.warn>2500){update.warn=performance.now();say('Выход закрыт: найдено '+P.mods+' из 5 модулей',2400)}
      }
      mmT-=dt;if(mmT<=0){mmT=.1;drawMap()}
      hud();
    }
    function drawMap(){
      var s=108/MW;mx.clearRect(0,0,108,108);mx.fillStyle='rgba(8,12,24,.72)';mx.fillRect(0,0,108,108);
      for(var yy=0;yy<MW;yy++)for(var xx=0;xx<MW;xx++){
        if(!seen[yy][xx])continue;mx.fillStyle=map[yy][xx]===1?'#3A4A70':'#141C30';mx.fillRect(xx*s,yy*s,s+.5,s+.5);
      }
      if(seen[exit.y|0][exit.x|0]){mx.fillStyle=P.mods>=5?'#7CF0A0':'#FF6A5A';mx.fillRect((exit.x-.35)*s,(exit.y-.35)*s,s*.7,s*.7)}
      items.forEach(function(it){if(!it.got&&seen[it.y|0][it.x|0]){mx.fillStyle=MODS[it.m][3];mx.beginPath();mx.arc(it.x*s,it.y*s,s*.28,0,7);mx.fill()}});
      bugs.forEach(function(b){if(b.alive&&seen[b.y|0][b.x|0]&&Math.hypot(b.x-P.x,b.y-P.y)<4.5){mx.fillStyle='#FF3B30';mx.beginPath();mx.arc(b.x*s,b.y*s,s*.26,0,7);mx.fill()}});
      mx.save();mx.translate(P.x*s,P.y*s);mx.rotate(P.a);mx.fillStyle='#FFE45C';mx.beginPath();mx.moveTo(s*.55,0);mx.lineTo(-s*.35,s*.35);mx.lineTo(-s*.35,-s*.35);mx.closePath();mx.fill();mx.restore();
    }
    function end(win,title){
      if(over)return;over=true;
      var timeLeft=Math.floor(P.time),score=P.mods*120+P.kills*60+(win?300+timeLeft*4:0);
      gmLater(function(){
        var prev=GP('maze').won||0,res=gameFinish('maze',score,Math.min(25,Math.floor(score/60)),win?{won:prev+1}:null);
        gmResult(g,score,res,gmStat(P.mods+'/5','модулей')+gmStat(P.kills,'багов исправлено')+gmStat(win?Math.floor((180-timeLeft)/60)+':'+String((180-timeLeft)%60).padStart(2,'0'):'—','время'),
          {emoji:win?'🏆':'💀',title:title});
      },win?300:700);
    }
    function loop(ts){
      if(!stage())return;
      if(!last)last=ts;var dt=Math.min(.05,(ts-last)/1000);last=ts;
      if(!paused&&!over)update(dt);
      lastList=render()||lastList;
      GM.raf=requestAnimationFrame(loop);
    }
    function pause(on){if(over)return;paused=on===undefined?!paused:on;OV.hidden=!paused;last=0}
    /* ---- ввод ---- */
    var keyMap={ф:'KeyA',в:'KeyD',ц:'KeyW',ы:'KeyS'};
    gmKeys(function(e){
      var k=e.code||'';
      if(e.key===' '||k==='Space'){e.preventDefault();if(paused)pause(false);else fire(lastList);return}
      if(e.key==='Escape'||e.key==='p'){e.preventDefault();pause();return}
      var kk=(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'].indexOf(k)>=0)?k:keyMap[(e.key||'').toLowerCase()];
      if(kk){e.preventDefault();K_[kk]=true}
    });
    gmOn(document,'keyup',function(e){var k=e.code;if(k)K_[k]=false;var m=keyMap[(e.key||'').toLowerCase()];if(m)K_[m]=false});
    gmOn(window,'blur',function(){K_={}});
    gmOn(document,'visibilitychange',function(){if(document.hidden)pause(true)});
    /* поворот перетаскиванием по картинке (мышь и палец) */
    var lookId=null,lastX=0;
    gmOn(cv,'pointerdown',function(e){
      if(paused){pause(false);return}
      var r=cv.getBoundingClientRect();
      if(e.pointerType==='touch'&&e.clientX-r.left<r.width*.42)return;   /* левая часть — джойстик */
      lookId=e.pointerId;lastX=e.clientX;try{cv.setPointerCapture(e.pointerId)}catch(_){}
    });
    gmOn(cv,'pointermove',function(e){if(e.pointerId!==lookId)return;turn+=(e.clientX-lastX)*.0075;lastX=e.clientX});
    gmOn(cv,'pointerup',function(e){if(e.pointerId===lookId)lookId=null});gmOn(cv,'pointercancel',function(e){if(e.pointerId===lookId)lookId=null});
    /* джойстик */
    var st=$('#mzSt'),kn=$('#mzKn'),sid=null,sc0=null;
    function stickAt(e){
      var r=st.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,R=r.width/2,l=Math.hypot(dx,dy)||1,k=Math.min(1,l/R);
      joy.x=dx/l*k;joy.y=-dy/l*k;kn.style.transform='translate('+(dx/l*k*R*.6)+'px,'+(dy/l*k*R*.6)+'px)';
    }
    gmOn(st,'pointerdown',function(e){if(paused)return;sid=e.pointerId;try{st.setPointerCapture(e.pointerId)}catch(_){}stickAt(e)});
    gmOn(st,'pointermove',function(e){if(e.pointerId===sid)stickAt(e)});
    function stickEnd(e){if(e.pointerId!==sid)return;sid=null;joy.x=joy.y=0;kn.style.transform=''}
    gmOn(st,'pointerup',stickEnd);gmOn(st,'pointercancel',stickEnd);
    $('#mzF').onpointerdown=function(e){e.preventDefault();fire(lastList)};
    $('#mzP').onclick=function(){pause()};OV.onclick=function(){pause(false)};
    if(DBG())window.__MAZE={P:P,map:map,items:items,exit:exit,bugs:bugs};
    reveal();hud();drawMap();
    say('Найди 5 модулей и выход',3000);
    GM.raf=requestAnimationFrame(loop);
  }
};
});
