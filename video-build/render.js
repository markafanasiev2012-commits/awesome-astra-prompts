const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { spawn } = require('child_process');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;

// ---- fonts (DejaVu has Cyrillic) ----
GlobalFonts.registerFromPath('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 'DV');
GlobalFonts.registerFromPath('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 'DVB');

// ---- video params ----
const W = 1280, H = 720, FPS = 60;
const CW = 1920, CH = 1080;

// ---- themes ----
const THEMES = {
  hero:   {accent:'#ffd34d', bg1:'#1a2348', bg2:'#04060e'},
  child:  {accent:'#ffb347', bg1:'#3a2410', bg2:'#0a0602'},
  y2005:  {accent:'#ffe14d', bg1:'#13265e', bg2:'#04060e'},
  y2006:  {accent:'#ff3b30', bg1:'#3a0d0d', bg2:'#0a0202'},
  y2007:  {accent:'#5fd0ff', bg1:'#102030', bg2:'#02060c'},
  attempts:{accent:'#ff4538', bg1:'#2a0a0a', bg2:'#080202'},
  legacy: {accent:'#ffd34d', bg1:'#1a2348', bg2:'#04060e'}
};

// ---- scene data ----
const SCENES = [
  { theme:'hero', dur:8, type:'trophies', kicker:'ИСТОРИЯ ЧЕМПИОНА', title:'Фернандо Алонсо',
    sub:'Двукратный чемпион мира Формулы-1',
    lead:'Как парень из Овьедо обошёл Михаэля Шумахера, отобрал титул у Кими Райкконена — и до сих пор гонится за третьим.',
    tags:['Чемпион 2005','Чемпион 2006','Самый молодой на тот момент'],
    subs:['Фернандо Алонсо — двукратный чемпион мира 2005 и 2006 годов.','Парень из маленького Овьедо, который обошёл величайших.'] },
  { theme:'child', dur:7, type:'kart', kicker:'1981 — ОВЬЕДО, ИСПАНИЯ', title:'Мальчик, который родился в шлеме',
    lead:'Фернандо родился 29 июля 1981-го. Отец собрал первый карт, когда сыну было 3 года. К 1996-му — чемпион мира по картингу, в 2001-м — дебют в Ф1.',
    tags:['3 года — первый карт','1996 — чемпион kart','2001 — дебют в Ф1','22 — первая победа'],
    subs:['Всё началось в гараже: отец собрал карт, когда Фернандо было три года.','К 1996-му — чемпион мира по картингу, в 2001-м — дебют в Формуле-1.'] },
  { theme:'y2005', dur:8, type:'race', banner:'toma',
    kicker:'2005 — RENAULT', title:'Как он победил Шумахера',
    lead:'Михаэль Шумахер шёл за восьмым титулом и доминировал десятилетие. Алонсо в жёлто-чёрном Renault стал самым молодым чемпионом (24 года 58 дней) и прервал гегемонию Ferrari. Титул — досрочно в Бразилии, финиш 3-м.',
    tags:['Досрочно в Бразилии','+21 очко до Шумахера','24 г. 58 дн.'],
    carEras:['renault05','ferrari2005'], carLabels:['5','1'],
    subs:['2005-й. Шумахер шёл за восьмым титулом, но Алонсо его опередил.','Самый молодой чемпион в истории — титул взят досрочно в Бразилии.'] },
  { theme:'y2006', dur:8, type:'race2', banner:'campeon',
    kicker:'2006 — RENAULT', title:'Защита титула и конец эпохи',
    lead:'Шумахер не сдавался, но Алонсо был стабильнее. В Судзуке он досрочно взял второй титул подряд, когда у Шумахера взорвался мотор. Это был последний год Михаэля в той «первой» карьере.',
    tags:['2-й титул подряд','Победа в Судзуке','Финиш эры Шумахера'],
    carEras:['renault06','ferrari2006'], carLabels:['1','5'],
    subs:['2006-й. Алонсо защитил титул, обойдя Шумахера уже во второй раз.','В Судзуке мотор Ferrari взорвался — великая эра Шумахера закрыта.'] },
  { theme:'y2007', dur:9, type:'race3',
    kicker:'2007 — MCLAREN', title:'Кими Райкконен: тот, кто украл титул',
    lead:'Алонсо ушёл в McLaren, но сезон превратился в хаос с Хэмилтоном и шпионаж-скандал. В финале в Бразилии Кими выиграл, Алонсо остался третьим. Райкконен стал чемпионом на 1 очко.',
    tags:['Финал в Бразилии','Райкконен +1 очко','Алонсо — 3-е место'],
    carEras:['mclaren07','mclaren07h','ferrari2007'], carLabels:['1','2','6'],
    subs:['2007-й. Переход в McLaren превратился в хаос с напарником Хэмилтоном.','В финале в Бразилии Кими Райкконен украл титул — всего на одно очко.'] },
  { theme:'attempts', dur:9, type:'eras',
    kicker:'2010 — 2023', title:'Охота за третьим титулом',
    lead:'В Ferrari (2010–2014) Алонсо был близок как никогда: в 2010 и 2012 уступил Феттелю лишь в последних гонках (в 2012 — на 3 очка!). Машины уступали, но он выжимал максимум. Вернулся в Ф1 за Aston Martin.',
    tags:['2 титула','100+ подиумов','Не сдался'],
    carEras:['ferrari2012','redbull','aston'], carLabels:['5','1','14'],
    subs:['Почему не вышло в третий раз? В Ferrari машина уступала Red Bull.','2010 и 2012 — Алонсо уступил Феттелю лишь в последних гонках: на 4 и на 3 очка.','Но он не сдался — вернулся в Ф1 и гоняется за Aston Martin.'] },
  { theme:'legacy', dur:8, type:'trophies', kicker:'НАСЛЕДИЕ', title:'Два титула — и нескончаемая гонка',
    lead:'Алонсо вошёл в историю как гонщик, остановивший Шумахера и переживший Райкконена. Третий титул ещё не взят — но пока он в кокпите, гонка продолжается.',
    tags:[],
    subs:['Два титула уже в истории. Третий ещё не взят — но гонка продолжается.','Фернандо Алонсо: гонщик, который остановил Шумахера.'] }
];
const CONFETTI_SCENES = [0,2,3,6];
const DURATIONS = SCENES.map(s=>s.dur);
const TOTAL = DURATIONS.reduce((a,b)=>a+b,0);
const TOTALFRAMES = Math.round(TOTAL*FPS);
const N = SCENES.length;

// ---- helpers ----
function hexToRgb(h){h=h.replace('#','');return {r:parseInt(h.substr(0,2),16),g:parseInt(h.substr(2,2),16),b:parseInt(h.substr(4,2),16)};}
function shade(hex,amt){const c=hexToRgb(hex);const f=amt<0?0:255;const p=Math.abs(amt);const m=v=>Math.round(v+(f-v)*p);return `rgb(${m(c.r)},${m(c.g)},${m(c.b)})`;}
function rgba(hex,a){const c=hexToRgb(hex);return `rgba(${c.r},${c.g},${c.b},${a})`;}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function lerp(a,b,t){return a+(b-a)*t;}
function ease(p){return p<0.5?2*p*p:1-Math.pow(-2*p+2,2)/2;}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function wrap(ctx,text,maxW){const words=text.split(' ');const lines=[];let cur='';for(const w of words){const test=cur?cur+' '+w:w;if(ctx.measureText(test).width>maxW&&cur){lines.push(cur);cur=w;}else cur=test;}if(cur)lines.push(cur);return lines;}

// ---- canvas ----
const canvas = createCanvas(CW,CH);
const ctx = canvas.getContext('2d');

// ---- car drawing (viewBox 0..200 x 0..70) ----
function drawWheel(ctx,cx,cy,r,angle,grooves){
  ctx.fillStyle='#0a0a0a';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#2c2c2c';ctx.lineWidth=2.5;ctx.stroke();
  if(grooves){ // канавки на шинах до 2017 года
    ctx.strokeStyle='rgba(255,255,255,0.22)';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.arc(cx,cy,r*0.78,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.arc(cx,cy,r*0.62,0,Math.PI*2);ctx.stroke();
  }
  ctx.fillStyle='#5b6068';ctx.beginPath();ctx.arc(cx,cy,r*0.52,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#c8ccd4';ctx.lineWidth=Math.max(1.4,r*0.16);
  for(let k=0;k<5;k++){const a=angle+k*Math.PI*2/5;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(a)*r*0.5,cy+Math.sin(a)*r*0.5);ctx.stroke();}
  ctx.fillStyle='#222';ctx.beginPath();ctx.arc(cx,cy,r*0.20,0,Math.PI*2);ctx.fill();
}

const ERAS = {
  kart:       {kart:true},
  renault05:  {body:'#ffd34d',light:'#ffe98a',dark2:'#c89b1e',fin:'#16266b',dark:'#101a44',accent:'#16266b',helmet:'#16266b',wingH:17,grooves:true,barge:true,numColor:'#16266b'},
  renault06:  {body:'#f7c948',light:'#ffdf7e',dark2:'#b8860b',fin:'#0d1b4c',dark:'#0a1440',accent:'#2e6bff',helmet:'#ffd34d',wingH:15,grooves:true,barge:true,numColor:'#101a44'},
  ferrari2005:{body:'#d90429',light:'#ff4d4d',dark2:'#8f021c',fin:'#7a000d',dark:'#2b0006',accent:'#ffffff',helmet:'#e10600',wingH:18,grooves:true,barge:true,numColor:'#ffffff'},
  ferrari2006:{body:'#d90429',light:'#ff4d4d',dark2:'#8f021c',fin:'#7a000d',dark:'#2b0006',accent:'#ffffff',helmet:'#e10600',wingH:16,grooves:true,barge:true,numColor:'#ffffff'},
  ferrari2007:{body:'#d90429',light:'#ff4d4d',dark2:'#8f021c',fin:'#7a000d',dark:'#2b0006',accent:'#ffffff',helmet:'#e10600',wingH:17,grooves:true,barge:true,numColor:'#ffffff'},
  mclaren07:  {body:'#cfd3da',light:'#f4f6f9',dark2:'#8b93a1',fin:'#596273',dark:'#2b3038',accent:'#e10600',helmet:'#e10600',wingH:16,grooves:true,horns:true,bridge:true,numColor:'#23272f'},
  mclaren07h: {body:'#cfd3da',light:'#f4f6f9',dark2:'#8b93a1',fin:'#596273',dark:'#2b3038',accent:'#e10600',helmet:'#ffd34d',wingH:16,grooves:true,horns:true,bridge:true,numColor:'#23272f'},
  ferrari2012:{body:'#e10600',light:'#ff5a3c',dark2:'#8f0000',fin:'#5e0000',dark:'#1c1c22',accent:'#ffffff',helmet:'#e10600',wingH:19,step:true,grooves:true,numColor:'#ffffff'},
  redbull:    {body:'#24306e',light:'#3b4a9e',dark2:'#121a40',fin:'#121a40',dark:'#0a0f2c',accent:'#e10600',noseTip:'#ffd34d',helmet:'#ffd34d',wingH:18,grooves:true,numColor:'#ffffff'},
  aston:      {body:'#00665a',light:'#0a8a7a',dark2:'#003f38',fin:'#00473f',dark:'#06231f',accent:'#cedc00',helmet:'#00665a',wingH:20,halo:true,wide:true,numColor:'#cedc00'}
};

function drawKart(ctx,label,angle){
  // тень
  ctx.fillStyle='rgba(0,0,0,0.35)';ctx.beginPath();ctx.ellipse(100,60,88,10,0,0,Math.PI*2);ctx.fill();
  // рама и пол
  ctx.fillStyle='#191919';rr(ctx,16,46,168,5,2);ctx.fill();
  // движок за сиденьем
  ctx.fillStyle='#333';rr(ctx,34,30,22,16,3);ctx.fill();
  ctx.fillStyle='#555';rr(ctx,40,22,11,10,2);ctx.fill();
  ctx.strokeStyle='#9aa0a8';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(40,42);ctx.quadraticCurveTo(22,46,14,38);ctx.stroke();
  // сиденье
  ctx.fillStyle='#1d2f6e';ctx.beginPath();ctx.moveTo(58,18);ctx.lineTo(74,22);ctx.lineTo(72,46);ctx.lineTo(56,46);ctx.closePath();ctx.fill();
  // пилот: торс и шлем
  ctx.fillStyle='#2456c8';ctx.beginPath();ctx.moveTo(76,26);ctx.quadraticCurveTo(94,26,99,36);ctx.lineTo(98,46);ctx.lineTo(80,46);ctx.closePath();ctx.fill();
  ctx.fillStyle='#f2f4f8';ctx.beginPath();ctx.arc(88,18,10,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#d90429';ctx.beginPath();ctx.arc(88,18,10,Math.PI*1.05,Math.PI*1.45);ctx.lineTo(88,18);ctx.fill();
  ctx.fillStyle='#111';rr(ctx,92,16,7,3.5,1.5);ctx.fill();
  // руки и руль
  ctx.strokeStyle='#2456c8';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(94,32);ctx.lineTo(114,38);ctx.stroke();
  ctx.strokeStyle='#111';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(120,37,3,8,0.5,0,Math.PI*2);ctx.stroke();
  // бензобак и носовой обтекатель
  ctx.fillStyle='#d90429';rr(ctx,104,36,28,10,4);ctx.fill();
  ctx.beginPath();ctx.moveTo(146,46);ctx.lineTo(194,46);ctx.lineTo(186,33);ctx.quadraticCurveTo(160,33,148,40);ctx.closePath();ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.35)';ctx.beginPath();ctx.moveTo(152,42);ctx.lineTo(190,42);ctx.lineTo(184,35);ctx.lineTo(158,36);ctx.closePath();ctx.fill();
  // колёса: задние шире
  drawWheel(ctx,46,51,11,angle,false);
  drawWheel(ctx,162,53,8,angle,false);
}

function drawEraCar(ctx, x, cy, w, eraName, label, angle){
  const cfg = ERAS[eraName] || ERAS.renault05;
  const h = w*70/200;
  ctx.save();
  ctx.translate(x, cy-h/2);
  ctx.scale(w/200, h/70);
  if(cfg.kart){ drawKart(ctx,label,angle||0); ctx.restore(); return; }
  // тень
  ctx.fillStyle='rgba(0,0,0,0.38)';ctx.beginPath();ctx.ellipse(100,62,90,11,0,0,Math.PI*2);ctx.fill();
  const wingTop = 30-cfg.wingH;
  // заднее крыло
  ctx.fillStyle=cfg.dark;rr(ctx,3,wingTop,30,5,2);ctx.fill();
  ctx.fillRect(5,wingTop+4,6,26);
  ctx.fillStyle=cfg.accent;rr(ctx,26,wingTop+1,6,12,2);ctx.fill();
  ctx.fillStyle=cfg.dark;ctx.fillRect(15,wingTop+5,5,20);
  // плавник двигателя («акулий» у Renault 05, ниже у остальных)
  ctx.fillStyle=cfg.fin;
  ctx.beginPath();ctx.moveTo(90,14);ctx.lineTo(30,wingTop+6);ctx.lineTo(38,36);ctx.lineTo(94,27);ctx.closePath();ctx.globalAlpha=0.95;ctx.fill();ctx.globalAlpha=1;
  // воздушный короб
  ctx.fillStyle=cfg.dark;ctx.beginPath();ctx.ellipse(91,20,13,7,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#050507';ctx.beginPath();ctx.ellipse(96,20,7,4,0,0,Math.PI*2);ctx.fill();
  // T-cam на коробе
  ctx.fillStyle=cfg.accent;rr(ctx,83,10,13,4,2);ctx.fill();
  // основной корпус
  const bg=ctx.createLinearGradient(0,14,0,46);
  bg.addColorStop(0,cfg.light);bg.addColorStop(0.55,cfg.body);bg.addColorStop(1,cfg.dark2);
  ctx.fillStyle=bg;
  ctx.beginPath();ctx.moveTo(28,36);ctx.quadraticCurveTo(55,20,104,20);ctx.quadraticCurveTo(140,21,164,30);ctx.lineTo(180,37);ctx.quadraticCurveTo(172,45,130,45);ctx.lineTo(66,45);ctx.quadraticCurveTo(38,44,28,36);ctx.closePath();ctx.fill();
  // ступенчатый нос (Ferrari 2012)
  if(cfg.step){
    ctx.fillStyle=cfg.body;
    ctx.beginPath();ctx.moveTo(148,26);ctx.lineTo(198,35);ctx.lineTo(198,42);ctx.lineTo(156,39);ctx.closePath();ctx.fill();
    ctx.fillStyle='rgba(0,0,0,0.35)';ctx.fillRect(150,36,44,2);
  }
  if(cfg.noseTip){ ctx.fillStyle=cfg.noseTip;ctx.beginPath();ctx.moveTo(176,35);ctx.lineTo(198,39);ctx.lineTo(198,45);ctx.lineTo(172,45);ctx.closePath();ctx.fill(); }
  // пол
  ctx.fillStyle='#101014';ctx.fillRect(28,44,152,4);
  // вход в понтон
  ctx.fillStyle='rgba(5,5,8,0.92)';
  ctx.beginPath();ctx.moveTo(116,34);ctx.lineTo(148,35);ctx.lineTo(146,44);ctx.lineTo(118,44);ctx.closePath();ctx.fill();
  // ливрейная полоса
  ctx.fillStyle=cfg.accent;
  ctx.beginPath();ctx.moveTo(40,38);ctx.quadraticCurveTo(90,30,148,32);ctx.lineTo(148,36);ctx.quadraticCurveTo(90,37,44,42);ctx.closePath();ctx.globalAlpha=0.9;ctx.fill();ctx.globalAlpha=1;
  // дефлекторы (до 2009 на некоторых машинах выделены подкосом)
  if(cfg.barge){ ctx.fillStyle=cfg.dark;ctx.beginPath();ctx.moveTo(148,37);ctx.lineTo(158,45);ctx.lineTo(148,45);ctx.closePath();ctx.fill(); }
  // «рога» McLaren 2007
  if(cfg.horns){
    ctx.strokeStyle=cfg.dark;ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(140,27);ctx.lineTo(138,14);ctx.stroke();
    ctx.beginPath();ctx.moveTo(150,27);ctx.lineTo(150,13);ctx.stroke();
    ctx.fillStyle=cfg.accent;ctx.beginPath();ctx.arc(138,13,2.4,0,Math.PI*2);ctx.arc(150,12,2.4,0,Math.PI*2);ctx.fill();
  }
  // мостик между стойками переднего крыла (2007)
  if(cfg.bridge){ ctx.fillStyle=cfg.dark;rr(ctx,162,33,28,3,1.5);ctx.fill(); }
  // переднее крыло
  ctx.fillStyle=cfg.dark;rr(ctx,164,47,34,4,2);ctx.fill();
  ctx.fillStyle=cfg.accent;rr(ctx,190,35,6,16,2);ctx.fill();
  ctx.fillStyle=cfg.dark;rr(ctx,170,42,24,3,1.5);ctx.fill();
  // зеркало
  ctx.fillStyle=cfg.dark;rr(ctx,111,24,7,4,1.5);ctx.fill();
  // кокпит и пилот
  ctx.fillStyle='#0b0b0d';ctx.beginPath();ctx.ellipse(94,23,15,6,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle=cfg.helmet;ctx.beginPath();ctx.arc(94,20,6.5,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#111';rr(ctx,97,18,6,3,1.5);ctx.fill();
  // halo (с 2018 года)
  if(cfg.halo){
    ctx.strokeStyle=cfg.dark;ctx.lineWidth=5;ctx.lineCap='round';
    ctx.beginPath();ctx.moveTo(76,29);ctx.quadraticCurveTo(94,3,114,29);ctx.stroke();
    ctx.beginPath();ctx.moveTo(95,11);ctx.lineTo(97,24);ctx.stroke();
  }
  // выхлоп
  ctx.fillStyle='#8a8f98';rr(ctx,22,35,9,4,2);ctx.fill();
  // номер / ливрея
  ctx.fillStyle=cfg.numColor;ctx.font='900 13px DVB';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(label||'',132,40);
  // колёса (широкие с 2017)
  const rw = cfg.wide?15.5:14;
  drawWheel(ctx,48,50,rw,angle||0,cfg.grooves);
  drawWheel(ctx,cfg.wide?160:158,50,rw,angle||0,cfg.grooves);
  ctx.restore();
}
function drawCar(ctx, x, cy, w, body, num){ drawEraCar(ctx,x,cy,w,'renault05',num,0); }
function drawStreaks(ctx, x, cy, w){
  ctx.save();ctx.globalAlpha=0.8;
  for(let i=0;i<3;i++){
    const yy=cy-14+i*7;const len=60+i*30;
    const g=ctx.createLinearGradient(x-len,yy,x,yy);
    g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,rgba('#ffffff',0.5));
    ctx.strokeStyle=g;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-len,yy);ctx.lineTo(x,yy);ctx.stroke();
  }
  ctx.restore();
}

// ---- trophy ----
function drawTrophy(ctx, cx, baseY, s, t, bob){
  const y=baseY+Math.sin(t*2+bob)*8;
  ctx.save();ctx.translate(cx,y);ctx.scale(s,s);
  const g=ctx.createLinearGradient(0,-70,0,60);g.addColorStop(0,'#fff2c0');g.addColorStop(1,'#d99a1c');
  ctx.fillStyle=g;
  // handles
  ctx.strokeStyle=g;ctx.lineWidth=7;
  ctx.beginPath();ctx.arc(-34,-38,14,Math.PI*0.5,Math.PI*1.5);ctx.stroke();
  ctx.beginPath();ctx.arc(34,-38,14,Math.PI*1.5,Math.PI*0.5);ctx.stroke();
  // cup body: wide top, narrower curved bottom
  ctx.beginPath();
  ctx.moveTo(-32,-62);ctx.lineTo(32,-62);
  ctx.quadraticCurveTo(32,-22,14,-8);
  ctx.lineTo(-14,-8);
  ctx.quadraticCurveTo(-32,-22,-32,-62);
  ctx.closePath();ctx.fill();
  // rim
  ctx.fillStyle='#f7d774';rr(ctx,-36,-68,72,10,4);ctx.fill();
  // stem + base
  ctx.fillStyle=g;
  ctx.fillRect(-8,-8,16,26);
  rr(ctx,-30,18,60,10,3);ctx.fill();
  rr(ctx,-36,28,72,12,3);ctx.fill();
  ctx.fillStyle='#7a5a12';ctx.font='800 24px DVB';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('1',0,-36);
  ctx.restore();
}

// ---- confetti ----
const confSeeds=[];
for(let i=0;i<70;i++){const r=mulberry32(i*97+13);confSeeds.push({x:r(),c:['#ffd34d','#ff1a14','#5fd0ff','#ffffff','#ffb347'][i%5],sp:0.15+r()*0.35,ph:r(),sz:6+r()*8,rot:r()*6.28});}
function drawConfetti(ctx,t){
  for(const p of confSeeds){
    const y=((t*p.sp+p.ph)%1)*(H+40)-20;
    ctx.save();ctx.translate(p.x*W,y);ctx.rotate(p.rot+t);ctx.fillStyle=p.c;ctx.fillRect(-p.sz/2,-p.sz*0.7,p.sz,p.sz*1.4);ctx.restore();
  }
}

// ---- background / track / crowd / vignette ----
function drawBackground(theme){
  const th=THEMES[theme];
  const g=ctx.createRadialGradient(W*0.5,-H*0.1,50,W*0.5,H*0.4,H*0.9);
  g.addColorStop(0,th.bg1);g.addColorStop(0.55,'#05070f');g.addColorStop(1,th.bg2);
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function drawTrack(t){
  const ty=H*0.72, th=H*0.28;
  ctx.fillStyle='#151515';ctx.fillRect(0,ty,W,th);
  ctx.save();
  const off=(t*120)%92;
  ctx.beginPath();ctx.rect(0,ty,W,th);ctx.clip();
  ctx.fillStyle='#1c1c1c';
  for(let x=-92;x<W+92;x+=92){ctx.fillRect(x-off,ty,46,th);}
  // checker top line
  for(let x=-52;x<W+52;x+=52){ctx.fillStyle=((x/52)|0)%2?'#ffd34d':'#000';ctx.fillRect(x-off,ty,26,6);}
  ctx.restore();
  // crowd
  ctx.fillStyle='rgba(0,0,0,0.85)';
  for(let x=10;x<W;x+=24){ctx.beginPath();ctx.arc(x,ty-4,9,0,Math.PI*2);ctx.fill();}
}
function drawVignette(){
  const g=ctx.createRadialGradient(W/2,H*0.42,H*0.3,W/2,H*0.5,H*0.85);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,0.62)');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function drawLetterbox(){
  ctx.fillStyle='#000';ctx.fillRect(0,0,W,H*0.07);ctx.fillRect(0,H*0.93,W,H*0.07);
}

// ---- middle visuals ----
function arenaRect(){return {x:W*0.06,y:H*0.55,w:W*0.88,h:H*0.24};}
function laneY(a,i){return a.y+a.h*[0.34,0.60,0.84][i];}

function carMotion(type,p){
  const sm=p*p*(3-2*p); // плавный участок скорости без остановки в конце
  if(type==='race')  return [lerp(-0.22,0.80,0.72*p+0.28*sm), lerp(-0.28,0.63,p)];
  if(type==='race2') return [lerp(-0.22,0.76,0.72*p+0.28*sm), lerp(-0.28,0.59,p)];
  if(type==='race3') return [lerp(-0.22,0.56,p), lerp(-0.28,0.50,p), lerp(-0.32,0.67,Math.pow(p,1.25))];
  if(type==='eras'){
    const ast = p<0.42 ? -0.34 : lerp(-0.34,0.74,(p-0.42)/0.58);
    return [lerp(-0.20,0.72,p), lerp(-0.30,0.83,p), ast];
  }
  return [];
}
function drawMiddle(s,pIn){
  const rawT = pIn; // секунды внутри сцены
  const pn = Math.max(0, Math.min(1, pIn / (s.dur || 8)));
  const a=arenaRect();
  ctx.save();
  rr(ctx,a.x,a.y,a.w,a.h,16);ctx.clip();
  const g=ctx.createLinearGradient(0,a.y,0,a.y+a.h);g.addColorStop(0,'#0c1428');g.addColorStop(1,'#070b18');ctx.fillStyle=g;ctx.fillRect(a.x,a.y,a.w,a.h);
  // дорожные полосы (статичные разделители)
  ctx.strokeStyle='rgba(255,255,255,0.08)';ctx.lineWidth=1;
  [0.34,0.60,0.84].forEach(f=>{ctx.beginPath();ctx.moveTo(a.x,a.y+a.h*f);ctx.lineTo(a.x+a.w,a.y+a.h*f);ctx.stroke();});
  if(s.type==='trophies'){
    drawTrophy(ctx, W*0.42, a.y+a.h*0.62, a.h/150, rawT, 0);
    drawTrophy(ctx, W*0.58, a.y+a.h*0.62, a.h/150, rawT, 1.5);
  } else if(s.type==='kart'){
    const pos = -0.20 + 1.02*pn; // постоянная скорость — плавно
    const x = a.x+pos*a.w, cy = laneY(a,0)+Math.sin(rawT*26)*0.7;
    drawStreaks(ctx, x, cy, 200);
    drawEraCar(ctx, x, cy, 205, 'kart', '', (pos*a.w)/9);
  } else if(s.type==='timeline'){
    const items=s.timeline;const n=items.length;const gap=a.w/n;const cy=a.y+a.h*0.5;
    items.forEach((it,i)=>{
      const cx=a.x+gap*(i+0.5);
      ctx.fillStyle='rgba(255,255,255,0.05)';ctx.strokeStyle='rgba(255,255,255,0.15)';ctx.lineWidth=1.5;
      rr(ctx,cx-gap*0.42,cy-a.h*0.32,gap*0.84,a.h*0.64,12);ctx.fill();ctx.stroke();
      ctx.fillStyle=THEMES[s.theme].accent;ctx.font='800 30px DVB';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it[0],cx,cy-a.h*0.10);
      ctx.fillStyle='#cfd7ea';ctx.font='18px DV';const ll=wrap(ctx,it[1],gap*0.78);ll.forEach((ln,k)=>ctx.fillText(ln,cx,cy+6+k*22));
    });
  } else {
    const pos=carMotion(s.type,pn);
    const eras=s.carEras||[], labels=s.carLabels||[];
    // бегущая разметка — ощущение скорости
    const dashOff=(rawT*280)%96;
    ctx.fillStyle='rgba(255,255,255,0.15)';
    pos.forEach((pp,i)=>{
      const dy=laneY(a,i)+17;
      for(let x=a.x-96;x<a.x+a.w;x+=96) ctx.fillRect(x-dashOff,dy,44,3);
    });
    pos.forEach((pp,i)=>{
      const x=a.x+pp*a.w;
      const cy=laneY(a,i)+Math.sin(rawT*30+i*2)*0.8; // лёгкая вибрация мотора
      drawStreaks(ctx,x,cy,230);
      drawEraCar(ctx,x,cy,230,eras[i],labels[i]||String(i+1),(pp*a.w)/11);
    });
  }
  ctx.restore();
}

// ---- banners / subtitle ----
function drawBanner(text,side,t){
  ctx.save();
  ctx.font='900 54px DVB';
  const w=ctx.measureText(text).width+36;
  const h=70;
  const yb=H*0.10+Math.sin(t*3)*4;
  const xb = side==='right' ? W-30-w : 30;
  ctx.translate(xb+w/2, yb+h/2);
  ctx.rotate((side==='right'?-7:5)*Math.PI/180);
  ctx.fillStyle='rgba(0,0,0,0.42)';ctx.strokeStyle='rgba(255,255,255,0.25)';ctx.lineWidth=2;
  rr(ctx,-w/2,-h/2,w,h,14);ctx.fill();ctx.stroke();
  ctx.fillStyle = side==='right' ? THEMES.y2005.accent : '#fff';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,0,2);
  ctx.restore();
}
function drawSubtitle(line,t){
  ctx.save();
  // плавное проявление/угасание каждой строки субтитра (цикл 3.2с)
  const cyc=((t%3.2)+3.2)%3.2;
  let aC=1;
  if(cyc<0.35) aC=cyc/0.35;
  else if(cyc>2.9) aC=Math.max(0.25,1-(cyc-2.9)/0.3*0.75);
  ctx.globalAlpha=aC;
  ctx.font='30px DV';
  const maxW=W*0.86;const ll=wrap(ctx,line,maxW);
  const bw=W*0.96;const bh=ll.length*40+24;
  const yb=H*0.93-bh;
  const g=ctx.createLinearGradient(0,yb-20,0,yb+bh+20);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(0.5,'rgba(0,0,0,0.7)');g.addColorStop(1,'rgba(0,0,0,0)');
  ctx.fillStyle=g;ctx.fillRect((W-bw)/2,yb-10,bw,bh+20);
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='rgba(0,0,0,0.9)';ctx.shadowBlur=6;
  ll.forEach((ln,k)=>ctx.fillText(ln,W/2,yb+24+k*40));
  ctx.restore();
}

// ---- card content ----
function drawContent(s,t){
  const x0=W*0.09;const cw=W*0.82;
  const accent=THEMES[s.theme].accent;
  const ent=(d)=>{const e=Math.max(0,Math.min(1,(t-d)/0.55));return e*e*(3-2*e);};
  const put=(delay,fn)=>{const e=ent(delay);ctx.save();ctx.globalAlpha=e;ctx.translate(-(1-e)*36,0);fn();ctx.restore();};
  // kicker
  put(0.05,()=>{
    ctx.fillStyle=accent;ctx.font='800 16px DVB';ctx.textAlign='left';ctx.textBaseline='alphabetic';
    ctx.shadowColor=rgba(accent,0.6);ctx.shadowBlur=14;ctx.fillText(s.kicker,x0,H*0.23);
  });
  // title (автоподгонка под ширину)
  put(0.20,()=>{
    let tsize=52;ctx.font=`900 ${tsize}px DVB`;
    while(ctx.measureText(s.title).width>cw && tsize>34){tsize-=2;ctx.font=`900 ${tsize}px DVB`;}
    ctx.fillStyle='#fff';ctx.shadowColor='rgba(0,0,0,0.6)';ctx.shadowBlur=18;
    ctx.fillText(s.title,x0,H*0.31);
  });
  // lead
  ctx.font='24px DV';
  const ll=wrap(ctx,s.lead,cw);
  put(0.42,()=>{
    ctx.fillStyle='#d7deef';ctx.font='24px DV';ctx.textAlign='left';ctx.textBaseline='alphabetic';
    ll.slice(0,3).forEach((ln,k)=>ctx.fillText(ln,x0,H*0.375+k*32));
  });
  // tags (по очереди)
  if(s.tags&&s.tags.length){
    ctx.font='15px DVB';
    let tx=x0;const ty=H*0.50;
    s.tags.forEach((tag,i)=>{
      const tw=ctx.measureText(tag).width+28;
      const gx=tx;
      put(0.60+i*0.14,()=>{
        ctx.font='15px DVB';ctx.textAlign='left';
        ctx.fillStyle='rgba(255,255,255,0.06)';ctx.strokeStyle='rgba(255,255,255,0.16)';ctx.lineWidth=1;
        rr(ctx,gx,ty,tw,30,15);ctx.fill();ctx.stroke();
        ctx.fillStyle=accent;ctx.textBaseline='middle';ctx.fillText(tag,gx+14,ty+16);
      });
      tx+=tw+10;
    });
  }
}

// ---- scene draw ----
function drawScene(idx,p,alpha){
  const s=SCENES[idx];const th=THEMES[s.theme];
  ctx.save();ctx.globalAlpha=alpha;
  drawBackground(s.theme);
  drawTrack(p);
  drawContent(s,p);
  drawMiddle(s,p);
  if(s.banner==='toma') drawBanner('¡TOMA!','right',p);
  if(s.banner==='campeon') drawBanner('¡Campeón!','left',p);
  if(CONFETTI_SCENES.includes(idx)) drawConfetti(ctx,p);
  // subtitle
  const li=Math.floor(p/3.2)%s.subs.length;
  drawSubtitle(s.subs[li],p);
  ctx.restore();
}

// ---- main frame ----
function drawFrame(t){
  ctx.setTransform(CW/W,0,0,CH/H,0,0); // весь дизайн в 1280x720 -> картинка 1920x1080
  ctx.clearRect(0,0,W,H);
  let gi=Math.floor(t/TOTAL*N); // approximate; use durations
  // exact scene by durations
  let acc=0,gi2=0;
  for(let i=0;i<N;i++){ if(t<acc+DURATIONS[i]){gi2=i;break;} acc+=DURATIONS[i]; gi2=N-1; }
  const localT = t-acc;
  const T=0.7; // более длинный плавный переход между сценами
  let next=null,alpha=1;
  if(localT>DURATIONS[gi2]-T && gi2<N-1){ next=gi2+1; alpha=(localT-(DURATIONS[gi2]-T))/T; }
  drawScene(gi2,localT,1.0);
  if(next!==null) drawScene(next,0,alpha);
  // global overlays
  drawVignette();
  drawLetterbox();
  // fade in/out ends
  let ef=1;
  if(t<T) ef=t/T;
  if(t>TOTAL-T) ef=(TOTAL-t)/T;
  if(ef<1){ctx.globalAlpha=1-ef;ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}
}

// ---- pipeline ----
const out='/home/user/awesome-astra-prompts/video-build/alonso-silent-1080.mp4';
const ff=spawn(ffmpegPath,['-y','-f','rawvideo','-pix_fmt','rgba','-s',`${CW}x${CH}`,'-framerate',String(FPS),'-i','-','-an','-c:v','libx264','-preset','medium','-crf','12','-pix_fmt','yuv420p','-movflags','+faststart',out]);
ff.stderr.on('data',d=>{ /* silence */ });
ff.on('exit',code=>{ console.log('FFMPEG_EXIT',code); });
function writeFrame(buf){return new Promise(res=>{const ok=ff.stdin.write(buf);if(ok)return res();ff.stdin.once('drain',res);});}

(async()=>{
  console.log('Rendering',TOTALFRAMES,'frames...');
  for(let f=0;f<TOTALFRAMES;f++){
    const t=f/FPS;
    drawFrame(t);
    const data=ctx.getImageData(0,0,CW,CH).data;
    await writeFrame(Buffer.from(data));
    if(f%300===0) console.log('frame',f,'/',TOTALFRAMES, Math.round(f/TOTALFRAMES*100)+'%');
  }
  ff.stdin.end();
  console.log('Frames written. Waiting for ffmpeg...');
})();
