const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { spawn } = require('child_process');
const ffmpegPath = require('@ffmpeg-installer/ffmpeg').path;

GlobalFonts.registerFromPath('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 'DV');
GlobalFonts.registerFromPath('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 'DVB');

const W = 1280, H = 720, FPS = 30;

const THEMES = {
  hero:    {accent:'#ffd34d', bg1:'#16224e', bg2:'#04060e'},
  origin:  {accent:'#ff9a3d', bg1:'#38220e', bg2:'#0a0502'},
  wars:    {accent:'#ff3b46', bg1:'#3a0d14', bg2:'#0a0204'},
  falls:   {accent:'#9b7bff', bg1:'#1d123e', bg2:'#06030f'},
  comeback:{accent:'#37e08b', bg1:'#0e2e1c', bg2:'#030a06'},
  topuria: {accent:'#ffd34d', bg1:'#12245c', bg2:'#04060e'},
  legacy:  {accent:'#ffd34d', bg1:'#1a2348', bg2:'#04060e'}
};

const SCENES = [
  { theme:'hero', dur:8, type:'belt',
    kicker:'UFC · ЛЁГКИЙ ВЕС · 155 ФУНТОВ', title:'Джастин Гейджи',
    lead:'Мальчик из медного шахтёрского городка Сэффорд, который 15 лет шёл через войны к титулу — и 14 июня 2026-го на лужайке у Белого дома победил непобеждённого Илию Топурию.',
    tags:['28–5','Бесспорный чемпион 2026','The Highlight'],
    subs:['Джастин Гейджи — боец по прозвищу The Highlight, то есть «самое зрелищное».','14 июня 2026 года он победил непобеждённого Илию Топурию и стал чемпионом в лёгком весе.'] },
  { theme:'origin', dur:7, type:'medal',
    kicker:'1988 — СЭФФОРД, АРИЗОНА', title:'Сын шахтёра, чемпион по борьбе',
    lead:'Джастин родился 14 ноября 1988-го в семье шахтёров. Дважды выигрывал штат по борьбе, в университете стал All-American, а дебют в ММА в 2011-м выиграл броском — так появилось прозвище The Highlight.',
    tags:['1988 · Сэффорд','2× чемпион штата по борьбе','All-American в NCAA'],
    subs:['Джастин вырос в шахтёрском Сэффорде и с детства шёл в борьбу.','Первый бой в ММА он выиграл броском — так родилось прозвище The Highlight.'] },
  { theme:'wars', dur:8, type:'timeline',
    kicker:'2013 — 2020 · WSOF И ДЕБЮТ В UFC', title:'Король WSOF и хаос в UFC',
    lead:'В WSOF Гейджи стал первым и единственным чемпионом и защитил пояс пять раз — все нокаутами. В UFC он сразу устроил войну с Майклом Джонсоном, а в 2020-м за 5 раундов сломал Тони Фергюсона и взял временный титул.',
    tags:['5 защит пояса WSOF','Все защиты — нокауты','25 минут против Фергюсона'],
    timeline:[['2014','Чемпион WSOF'],['2017','Дебют: нокаут Джонсона'],['2020','Временный титул UFC'],['2023','Пояс BMF: нокаут Порье']],
    subs:['В WSOF Гейджи стал чемпионом и пять раз защитил пояс — все досрочно.','В 2020-м он сломал Тони Фергюсона и взял временный титул UFC.'] },
  { theme:'falls', dur:9, type:'timeline',
    kicker:'2020 — 2024 · ПОРАЖЕНИЯ, КОТОРЫЕ НЕ СЛОМАЛИ', title:'Падал — но всегда вставал',
    lead:'Дважды Гейджи проигрывал в боях за бесспорный титул — Хабибу в 2020-м и Оливейре в 2022-м. Но в 2023-м он нокаутировал Порье хайкиком и взял BMF, а в 2024-м уступил Холлоуэю за секунду до финального гонга.',
    tags:['BMF: хайкик против Порье','Холлоуэй: удар за 1 сек до конца','Никогда не сдавался'],
    timeline:[['2020','Хабиб: поражение'],['2022','Оливейра: поражение'],['2023','BMF: хайкик Порье'],['2024','Холлоуэй: −1 секунда']],
    subs:['Хабиб и Оливейра остановили его в титульных боях.','Но в 2023-м Гейджи нокаутировал Порье хайкиком и взял пояс BMF.','А с Холлоуэем он рубился до самой последней секунды.'] },
  { theme:'comeback', dur:8, type:'vs', names:['GAETHJE','PIMBLETT'], belt:true,
    kicker:'2025 — 2026 · ВТОРОЙ ШАНС', title:'Второй временный — и цель Топурия',
    lead:'В марте 2025-го Гейджи снова победил Рафаэля Физиева, а 24 января 2026-го в Лас-Вегасе перебил Пэдди Пимблетта и во второй раз стал временным чемпионом. Впервые в истории UFC. Дальше — непобеждённый Топурия.',
    tags:['Март 2025: победа над Физиевым','24.01.2026: Пимблетт — UD','1-й двукратный временный чемпион'],
    subs:['В 2025–2026 годах Гейджи во второй раз выиграл временный титул — первым в истории UFC.','Следующий шаг — бой с непобеждённым Илией Топурией за бесспорный пояс.'] },
  { theme:'topuria', dur:10, type:'rounds', banner:{text:'FREEDOM 250', side:'right'},
    kicker:'14.06.2026 · UFC FREEDOM 250 · БЕЛЫЙ ДОМ', title:'Победа над Топурией: бой по раундам',
    lead:'Топурия шёл 17–0 и был фаворитом 6 к 1. Гейджи выиграл первый раунд, пережил второй, нокдауном взял третий (10–8), а в четвёртом после колена в корпус угол Топурии остановил бой.',
    tags:['Андердог +650','ТКО · конец 4-го раунда','Первое поражение Топурии: 17–1'],
    rounds:[['R1','Джеб и лоукики: лицо Топурии в крови','#ffd34d'],['R2','Топурия роняет Гейджи ударами в корпус','#e8ecf6'],['R3','Гейджи роняет Топурию. Раунд 10–8','#ffd34d'],['R4','Колено в корпус. Угол сдаётся','#ffd34d']],
    subs:['14 июня 2026 года, лужайка у Белого дома. Топурия — 17 побед, ни одного поражения.','Гейджи пережил нокдаун во втором раунде и отправил чемпиона в нокдаун в третьем.','В четвёртом, после колена в корпус, угол Топурии выбросил полотенце. Гейджи — чемпион!'] },
  { theme:'legacy', dur:8, type:'belt', banner:{text:'UNDISPUTED!', side:'left'}, beltBig:true,
    kicker:'НАСЛЕДИЕ', title:'В 37 лет — бесспорный чемпион',
    lead:'Гейджи стал самым возрастным бесспорным чемпионом в лёгком весе. Бой с Топурией на лужайке Белого дома назвали лучшим боем 2026 года — а непобеждённый «Матадор» потерпел первое поражение в карьере.',
    tags:['28–5','Самый возрастной чемпион 155 фунтов','Бой года 2026 по версии CBS Sports'],
    subs:['В 37 лет Гейджи впервые стал бесспорным чемпионом UFC.','Топурия потерпел первое поражение в карьере — а этот бой назвали лучшим в 2026 году.'] }
];
const CONFETTI_SCENES = [0,6];
const DURATIONS = SCENES.map(s=>s.dur);
const TOTAL = DURATIONS.reduce((a,b)=>a+b,0);
const TOTALFRAMES = Math.round(TOTAL*FPS);
const N = SCENES.length;

function hexToRgb(h){h=h.replace('#','');return {r:parseInt(h.substr(0,2),16),g:parseInt(h.substr(2,2),16),b:parseInt(h.substr(4,2),16)};}
function rgba(hex,a){const c=hexToRgb(hex);return `rgba(${c.r},${c.g},${c.b},${a})`;}
function rr(ctx,x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function lerp(a,b,t){return a+(b-a)*t;}
function ease(p){return p<0.5?2*p*p:1-Math.pow(-2*p+2,2)/2;}
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
function wrap(ctx,text,maxW){const words=text.split(' ');const lines=[];let cur='';for(const w of words){const test=cur?cur+' '+w:w;if(ctx.measureText(test).width>maxW&&cur){lines.push(cur);cur=w;}else cur=test;}if(cur)lines.push(cur);return lines;}

const canvas = createCanvas(W,H);
const ctx = canvas.getContext('2d');

// ---- championship belt ----
function octPath(ctx,cx,cy,r){
  ctx.beginPath();
  for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?ctx.lineTo(x,y):ctx.moveTo(x,y);}
  ctx.closePath();
}
function drawBelt(ctx,cx,cy,w,t){
  const s=w/520, bob=Math.sin(t*2)*4;
  ctx.save();ctx.translate(cx,cy+bob);ctx.scale(s,s);
  // strap
  const g=ctx.createLinearGradient(0,-46,0,46);g.addColorStop(0,'#4a2b12');g.addColorStop(1,'#241204');
  ctx.fillStyle=g;rr(ctx,-260,-42,520,84,40);ctx.fill();
  ctx.strokeStyle='rgba(255,211,77,0.55)';ctx.lineWidth=3;rr(ctx,-252,-34,504,68,34);ctx.stroke();
  // side plates
  [-195,195].forEach(x=>{
    ctx.fillStyle='#d99a1c';ctx.beginPath();ctx.arc(x,0,30,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#f7d774';ctx.beginPath();ctx.arc(x,0,22,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#7a5a12';ctx.font='800 17px DVB';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('★',x,1);
  });
  // center octagon plate
  const cg=ctx.createLinearGradient(0,-70,0,70);cg.addColorStop(0,'#fff2c0');cg.addColorStop(0.55,'#f2c14e');cg.addColorStop(1,'#c8891a');
  ctx.fillStyle=cg;octPath(ctx,0,0,72);ctx.fill();
  ctx.strokeStyle='#8a6414';ctx.lineWidth=3;octPath(ctx,0,0,62);ctx.stroke();
  ctx.fillStyle='#6e4e0e';ctx.font='900 21px DVB';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText('CHAMPION',0,-13);
  ctx.font='800 15px DVB';ctx.fillText('155 LB',0,14);
  ctx.font='20px DVB';ctx.fillText('★ ★ ★',0,36);
  ctx.restore();
}

// ---- glove ----
function drawGlove(ctx,cx,cy,s,flip,color,t){
  ctx.save();ctx.translate(cx,cy+Math.sin(t*3+cx)*4);ctx.scale(flip*s,s);
  ctx.rotate(-0.35);
  // main mitt
  ctx.fillStyle=color;
  ctx.beginPath();ctx.ellipse(0,-18,34,44,0,0,Math.PI*2);ctx.fill();
  // thumb
  ctx.beginPath();ctx.ellipse(32,-6,15,24,0.5,0,Math.PI*2);ctx.fill();
  // cuff
  ctx.fillStyle='#17171c';rr(ctx,-26,22,52,30,8);ctx.fill();
  ctx.fillStyle='rgba(255,255,255,0.75)';ctx.fillRect(-26,30,52,5);ctx.fillRect(-26,41,52,5);
  // highlight
  ctx.fillStyle='rgba(255,255,255,0.20)';ctx.beginPath();ctx.ellipse(-12,-32,12,20,-0.4,0,Math.PI*2);ctx.fill();
  ctx.restore();
}

// ---- medal on mat ----
function drawMedalMat(ctx,a,t,accent){
  const cx=a.x+a.w/2, cy=a.y+a.h*0.58;
  // mat rings
  ctx.strokeStyle=rgba(accent,0.5);ctx.lineWidth=3;
  ctx.beginPath();ctx.ellipse(cx,cy,a.w*0.30,a.h*0.34,0,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='rgba(255,255,255,0.18)';
  ctx.beginPath();ctx.ellipse(cx,cy,a.w*0.20,a.h*0.22,0,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.moveTo(cx-a.w*0.30,cy);ctx.lineTo(cx+a.w*0.30,cy);ctx.stroke();
  // medal
  const mx=cx,my=cy-6+Math.sin(t*2)*5;
  ctx.lineWidth=10;
  ctx.strokeStyle='#c81e3a';ctx.beginPath();ctx.moveTo(mx-26,my-52);ctx.lineTo(mx,my-8);ctx.stroke();
  ctx.strokeStyle='#2456c8';ctx.beginPath();ctx.moveTo(mx+26,my-52);ctx.lineTo(mx,my-8);ctx.stroke();
  const g=ctx.createLinearGradient(0,my-30,0,my+40);g.addColorStop(0,'#fff2c0');g.addColorStop(1,'#d99a1c');
  ctx.fillStyle=g;ctx.beginPath();ctx.arc(mx,my+12,34,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#8a6414';ctx.lineWidth=3;ctx.beginPath();ctx.arc(mx,my+12,27,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='#7a5a12';ctx.font='900 30px DVB';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('1',mx,my+13);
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

// ---- background ----
function drawBackground(theme){
  const th=THEMES[theme];
  const g=ctx.createRadialGradient(W*0.5,-H*0.1,50,W*0.5,H*0.4,H*0.9);
  g.addColorStop(0,th.bg1);g.addColorStop(0.55,'#05070f');g.addColorStop(1,th.bg2);
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
  // crowd dots bottom
  ctx.fillStyle='rgba(0,0,0,0.55)';
  for(let x=14;x<W;x+=26){ctx.beginPath();ctx.arc(x,H*0.865,9,0,Math.PI*2);ctx.fill();}
}
function drawVignette(){
  const g=ctx.createRadialGradient(W/2,H*0.42,H*0.3,W/2,H*0.5,H*0.85);
  g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,0.62)');
  ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
}
function drawLetterbox(){ctx.fillStyle='#000';ctx.fillRect(0,0,W,H*0.07);ctx.fillRect(0,H*0.93,W,H*0.07);}

function arenaRect(){return {x:W*0.06,y:H*0.55,w:W*0.88,h:H*0.24};}

function drawMiddle(s,p){
  const dur=s.dur||8;
  const pn=Math.max(0,Math.min(1,p/dur));
  const rawT=p;
  const a=arenaRect();
  const accent=THEMES[s.theme].accent;
  ctx.save();
  rr(ctx,a.x,a.y,a.w,a.h,16);ctx.clip();
  const g=ctx.createLinearGradient(0,a.y,0,a.y+a.h);g.addColorStop(0,'#0c1428');g.addColorStop(1,'#070b18');ctx.fillStyle=g;ctx.fillRect(a.x,a.y,a.w,a.h);
  // octagon fence hints
  ctx.strokeStyle='rgba(255,255,255,0.07)';ctx.lineWidth=2;
  for(let i=0;i<6;i++){const x=a.x+a.w*(i/5);ctx.beginPath();ctx.moveTo(x,a.y);ctx.lineTo(x,a.y+a.h);ctx.stroke();}

  if(s.type==='belt'){
    const wdt = s.beltBig? 560 : 470;
    drawBelt(ctx,W*0.5,a.y+a.h*0.52,wdt,rawT);
  } else if(s.type==='medal'){
    drawMedalMat(ctx,a,rawT,accent);
  } else if(s.type==='timeline'){
    const items=s.timeline;const n=items.length;const gap=a.w/n;const cy=a.y+a.h*0.5;
    items.forEach((it,i)=>{
      const cx=a.x+gap*(i+0.5);
      ctx.fillStyle='rgba(255,255,255,0.05)';ctx.strokeStyle='rgba(255,255,255,0.15)';ctx.lineWidth=1.5;
      rr(ctx,cx-gap*0.42,cy-a.h*0.32,gap*0.84,a.h*0.64,12);ctx.fill();ctx.stroke();
      ctx.fillStyle=accent;ctx.font='800 30px DVB';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it[0],cx,cy-a.h*0.10);
      ctx.fillStyle='#cfd7ea';ctx.font='18px DV';const ll=wrap(ctx,it[1],gap*0.78);ll.forEach((ln,k)=>ctx.fillText(ln,cx,cy+6+k*22));
    });
  } else if(s.type==='rounds'){
    const items=s.rounds;const n=items.length;const gap=a.w/n;const cy=a.y+a.h*0.5;
    items.forEach((it,i)=>{
      const cx=a.x+gap*(i+0.5);
      const win = it[2]==='#ffd34d';
      ctx.fillStyle='rgba(255,255,255,0.05)';ctx.strokeStyle=it[2];ctx.lineWidth=win?2.5:1.2;
      rr(ctx,cx-gap*0.42,cy-a.h*0.34,gap*0.84,a.h*0.68,12);ctx.fill();ctx.stroke();
      ctx.fillStyle=it[2];ctx.font='900 32px DVB';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(it[0],cx,cy-a.h*0.16);
      ctx.fillStyle='#dbe3f5';ctx.font='17px DV';const ll=wrap(ctx,it[1],gap*0.78);ll.forEach((ln,k)=>ctx.fillText(ln,cx,cy+2+k*21));
    });
  } else if(s.type==='vs'){
    const gy=a.y+a.h*0.42;
    const lerpE=ease(Math.min(1,pn*1.4));
    const lx=lerp(a.x+a.w*0.16,a.x+a.w*0.38,lerpE);
    const rx=lerp(a.x+a.w*0.84,a.x+a.w*0.62,lerpE);
    drawGlove(ctx,lx,gy,1.05,1,'#ffd34d',rawT);
    drawGlove(ctx,rx,gy,1.05,-1, s.names[1]==='TOPURIA' ? '#e8ecf6' : '#e10600', rawT+2);
    // impact sparks
    if(pn>0.55){
      ctx.strokeStyle='rgba(255,255,255,0.85)';ctx.lineWidth=3;
      const cxp=(lx+rx)/2;
      for(let i=0;i<6;i++){const ang2=i*Math.PI/3+0.4;ctx.beginPath();ctx.moveTo(cxp+Math.cos(ang2)*10,gy+Math.sin(ang2)*10);ctx.lineTo(cxp+Math.cos(ang2)*30,gy+Math.sin(ang2)*30);ctx.stroke();}
    }
    // names
    ctx.font='900 26px DVB';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='#ffd34d';ctx.fillText(s.names[0],a.x+a.w*0.25,a.y+a.h*0.86);
    ctx.fillStyle= s.names[1]==='TOPURIA' ? '#e8ecf6' : '#ff5a52';ctx.fillText(s.names[1],a.x+a.w*0.75,a.y+a.h*0.86);
    if(s.belt) drawBelt(ctx,W*0.5,a.y+a.h*0.88,300,rawT);
  }
  ctx.restore();
}

function drawBanner(text,side,t,gold){
  ctx.save();
  ctx.font='900 46px DVB';
  const w=ctx.measureText(text).width+36;
  const h=64;
  const yb=H*0.095+Math.sin(t*3)*4;
  const xb = side==='right' ? W-30-w : 30;
  ctx.translate(xb+w/2, yb+h/2);
  ctx.rotate((side==='right'?-6:5)*Math.PI/180);
  ctx.fillStyle='rgba(0,0,0,0.42)';ctx.strokeStyle='rgba(255,255,255,0.25)';ctx.lineWidth=2;
  rr(ctx,-w/2,-h/2,w,h,14);ctx.fill();ctx.stroke();
  ctx.fillStyle = gold ? '#ffd34d' : '#fff';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,0,2);
  ctx.restore();
}
function drawSubtitle(line){
  ctx.save();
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

function drawContent(s,t){
  const x0=W*0.09;const cw=W*0.82;
  const accent=THEMES[s.theme].accent;
  ctx.fillStyle=accent;ctx.font='800 16px DVB';ctx.textAlign='left';ctx.textBaseline='alphabetic';
  ctx.save();ctx.shadowColor=rgba(accent,0.6);ctx.shadowBlur=14;ctx.fillText(s.kicker,x0,H*0.23);ctx.restore();
  let tsize=52;ctx.font=`900 ${tsize}px DVB`;
  while(ctx.measureText(s.title).width>cw && tsize>34){tsize-=2;ctx.font=`900 ${tsize}px DVB`;}
  ctx.fillStyle='#fff';ctx.save();ctx.shadowColor='rgba(0,0,0,0.6)';ctx.shadowBlur=18;
  ctx.fillText(s.title,x0,H*0.31);ctx.restore();
  ctx.fillStyle='#d7deef';ctx.font='24px DV';
  const ll=wrap(ctx,s.lead,cw);ll.slice(0,3).forEach((ln,k)=>ctx.fillText(ln,x0,H*0.375+k*32));
  if(s.tags&&s.tags.length){
    let tx=x0;const ty=H*0.50;
    ctx.font='15px DVB';
    s.tags.forEach(tag=>{
      const tw=ctx.measureText(tag).width+28;
      ctx.fillStyle='rgba(255,255,255,0.06)';ctx.strokeStyle='rgba(255,255,255,0.16)';ctx.lineWidth=1;
      rr(ctx,tx,ty,tw,30,15);ctx.fill();ctx.stroke();
      ctx.fillStyle=accent;ctx.textBaseline='middle';ctx.fillText(tag,tx+14,ty+16);
      tx+=tw+10;
    });
  }
}

function drawScene(idx,p,alpha){
  const s=SCENES[idx];
  ctx.save();ctx.globalAlpha=alpha;
  drawBackground(s.theme);
  drawContent(s,p);
  drawMiddle(s,p);
  if(s.banner) drawBanner(s.banner.text,s.banner.side,p,true);
  if(CONFETTI_SCENES.includes(idx)) drawConfetti(ctx,p);
  const li=Math.floor(p/3.4)%s.subs.length;
  drawSubtitle(s.subs[li]);
  ctx.restore();
}

function drawFrame(t){
  ctx.clearRect(0,0,W,H);
  let acc=0,gi2=N-1;
  for(let i=0;i<N;i++){ if(t<acc+DURATIONS[i]){gi2=i;break;} acc+=DURATIONS[i]; gi2=N-1; }
  const localT=t-acc;
  const T=0.5;
  let next=null,alpha=1;
  if(localT>DURATIONS[gi2]-T && gi2<N-1){ next=gi2+1; alpha=(localT-(DURATIONS[gi2]-T))/T; }
  drawScene(gi2,localT,1.0);
  if(next!==null) drawScene(next,0,alpha);
  drawVignette();
  drawLetterbox();
  let ef=1;
  if(t<T) ef=t/T;
  if(t>TOTAL-T) ef=(TOTAL-t)/T;
  if(ef<1){ctx.globalAlpha=1-ef;ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.globalAlpha=1;}
}

const out='/home/user/awesome-astra-prompts/gaethje-story.mp4';
const ff=spawn(ffmpegPath,['-y','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-framerate',String(FPS),'-i','-','-an','-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart',out]);
ff.stderr.on('data',d=>{});
ff.on('exit',code=>{console.log('FFMPEG_EXIT',code);});
function writeFrame(buf){return new Promise(res=>{const ok=ff.stdin.write(buf);if(ok)return res();ff.stdin.once('drain',res);});}

(async()=>{
  console.log('Rendering',TOTALFRAMES,'frames...');
  for(let f=0;f<TOTALFRAMES;f++){
    drawFrame(f/FPS);
    const data=ctx.getImageData(0,0,W,H).data;
    await writeFrame(Buffer.from(data));
    if(f%200===0) console.log('frame',f,'/',TOTALFRAMES,Math.round(f/TOTALFRAMES*100)+'%');
  }
  ff.stdin.end();
  console.log('Frames written. Waiting for ffmpeg...');
})();
