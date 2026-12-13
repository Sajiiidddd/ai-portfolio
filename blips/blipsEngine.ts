// @ts-nocheck
/* eslint-disable */
// Blips engine — ported from outputs/blips-hero.html. Drives a full-viewport canvas crew
// that boots, lives, builds the tech stack, Sudo's magic, then crossfades a card into the real DOM Developer Pass.
export function createBlips(cv, opts){

  if(typeof window!=='undefined'&&window.__blipsDestroy){try{window.__blipsDestroy();}catch(e){}}
  const ctx=cv.getContext('2d');
  const getPassRect=(opts&&opts.getPassRect)||(()=>null);
  const setPassReveal=(opts&&opts.setPassReveal)||(()=>{});
  // film:false = boot the crew, then go straight to ambient free-play (the pass is never hidden).
  const film=!(opts&&opts.film===false);
  // getSize lets the host confine the crew to a region; defaults to the full viewport.
  const getSize=(opts&&opts.getSize)||(()=>({w:innerWidth,h:innerHeight}));
  let paused=false;
  let morph=0,stageC={x:0,y:0,w:165,h:260},stopped=false,raf=0,lastReveal=-1,rectT=-1;
  function passCenter(){const r=getPassRect();if(r&&r.width>4){return {x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,h:r.height};}return {x:W*0.74,y:H*0.46,w:165,h:260};}
  const rand=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,pick=a=>a[Math.floor(Math.random()*a.length)];
  let W=0,H=0,dpr=Math.min(devicePixelRatio||1,1.25),t=0,_dt=0;
  function resize(){const s=getSize();W=s.w;H=s.h;cv.width=W*dpr;cv.height=H*dpr;cv.style.width=W+'px';cv.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0);SPAWN.x=70;SPAWN.y=H-70;}
  function rr(x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
  function poly(p){ctx.beginPath();ctx.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1]);ctx.closePath();}
  function angDiff(a,b){return ((a-b+Math.PI)%(Math.PI*2)-Math.PI);}

  const ROSTER=[
    {name:'Pyo',acc:'#9ec8ff',sig:'stack'},{name:'Torch',acc:'#ff9e6e',sig:'pushups'},
    {name:'Tensor',acc:'#5dcaa5',sig:'curl'},{name:'Faiss',acc:'#85b7eb',sig:'skate'},
    {name:'Docky',acc:'#b4b2a9',sig:'sweep'},{name:'Nimbus',acc:'#afa9ec',sig:'balloon'},
    {name:'Emcee',acc:'#f0997b',sig:'mic'},{name:'Rooty',acc:'#97c459',sig:'paint'},
    {name:'Hugo',acc:'#ed93b1',sig:'seekhug'},{name:'Visio',acc:'#ef9f27',sig:'photo'},
    {name:'Kube',acc:'#ffe08a',sig:'whistle'},{name:'Snooze',acc:'#c9a9ff',sig:'nap'},
    {name:'Grub',acc:'#b6f09c',sig:'eat'}
  ];
  let blips=[],B={},peels=[],paints=[],hearts=[],pops=[],flash=0,flashX=0,flashY=0;
  function mk(c,i){return {name:c.name,acc:c.acc,sig:c.sig,i,x:rand(W*0.12,W*0.88),y:rand(H*0.28,H*0.78),vx:0,vy:0,wtx:0,wty:0,
    yaw:0,blink:0,nextBlink:rand(2,5),exp:'neutral',crouch:0,armRaise:0,armWave:0,swing:0,hop:0,sweat:0,lean:0,bubble:'',
    item:null,chomp:0,bump:0,stars:0,sparkle:0,fallen:0,fallSide:1,squash:0,foreman:c.name==='Kube',
    act:'wander',actT:rand(0.5,2.5),iact:null,cool:0,held:false,rescued:false,dizzy:0,notice:0,tripCD:0,_hit:false,sk:0,rel:{},paintMarks:[],needBalloon:false,rampX:null,kf:0,kfSpin:0,born:1,htx:0,hty:0,tileIdx:null,wizard:false,sootFace:false,spinning:false,spinAcc:0,nextSpin:rand(2.5,6)};}
  function init(){blips=[];B={};ROSTER.forEach((c,i)=>{const b=mk(c,i);blips.push(b);B[c.name]=b;});startFilm();}

  function eyes(b,kind,cx,eyTop,sx){const acc=b.acc;ctx.lineCap='round';
    if(kind==='blink'){ctx.strokeStyle='#eef4f6';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(cx-12*sx,eyTop+8);ctx.quadraticCurveTo(cx-7*sx,eyTop+11,cx-2*sx,eyTop+8);ctx.moveTo(cx+2*sx,eyTop+8);ctx.quadraticCurveTo(cx+7*sx,eyTop+11,cx+12*sx,eyTop+8);ctx.stroke();return;}
    if(kind==='sleepy'){ctx.strokeStyle=acc;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(cx-12*sx,eyTop+7);ctx.quadraticCurveTo(cx-7*sx,eyTop+11,cx-2*sx,eyTop+7);ctx.moveTo(cx+2*sx,eyTop+7);ctx.quadraticCurveTo(cx+7*sx,eyTop+11,cx+12*sx,eyTop+7);ctx.stroke();return;}
    if(kind==='happy'||kind==='proud'){ctx.strokeStyle=acc;ctx.lineWidth=3.2;ctx.beginPath();ctx.moveTo(cx-13*sx,eyTop+9);ctx.quadraticCurveTo(cx-7*sx,eyTop-1,cx-1*sx,eyTop+9);ctx.moveTo(cx+1*sx,eyTop+9);ctx.quadraticCurveTo(cx+7*sx,eyTop-1,cx+13*sx,eyTop+9);ctx.stroke();ctx.beginPath();ctx.moveTo(cx-5*sx,eyTop+17);ctx.quadraticCurveTo(cx,eyTop+21,cx+5*sx,eyTop+17);ctx.stroke();return;}
    if(kind==='sad'){ctx.strokeStyle='#eef4f6';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(cx-13*sx,eyTop+5);ctx.quadraticCurveTo(cx-7*sx,eyTop+13,cx-1*sx,eyTop+9);ctx.moveTo(cx+1*sx,eyTop+9);ctx.quadraticCurveTo(cx+7*sx,eyTop+13,cx+13*sx,eyTop+5);ctx.stroke();return;}
    if(kind==='cry'){ctx.strokeStyle='#eef4f6';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(cx-13*sx,eyTop+4);ctx.quadraticCurveTo(cx-7*sx,eyTop+12,cx-1*sx,eyTop+4);ctx.moveTo(cx+1*sx,eyTop+4);ctx.quadraticCurveTo(cx+7*sx,eyTop+12,cx+13*sx,eyTop+4);ctx.stroke();ctx.fillStyle='#9ec8ff';[-9,9].forEach(o=>{ctx.beginPath();ctx.arc(cx+o*sx,eyTop+12+(t*40+o)%14,2.4,0,7);ctx.fill();});ctx.fillStyle='#13161b';ctx.beginPath();ctx.ellipse(cx,eyTop+22,5*sx,4,0,0,7);ctx.fill();return;}
    if(kind==='dizzy'){ctx.strokeStyle=acc;ctx.lineWidth=2.4;[-7,7].forEach(o=>{ctx.beginPath();ctx.arc(cx+o*sx,eyTop+10,4,t*9,t*9+5);ctx.stroke();});return;}
    ctx.fillStyle='#eef4f6';
    if(kind==='scared'||kind==='surprise'){const q=kind==='scared'?Math.sin(t*30)*0.7:0;rr(cx-13*sx+q,eyTop+2,11*sx,15,5);ctx.fill();rr(cx+2*sx+q,eyTop+2,11*sx,15,5);ctx.fill();return;}
    if(kind==='angry'||kind==='jealous'){const sg=kind==='jealous'?3*sx:0;rr(cx-13*sx+sg,eyTop+8,11*sx,7,3);ctx.fill();rr(cx+2*sx+sg,eyTop+8,11*sx,7,3);ctx.fill();ctx.strokeStyle=acc;ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(cx-14*sx,eyTop+3);ctx.lineTo(cx-3*sx,eyTop+8);ctx.moveTo(cx+14*sx,eyTop+3);ctx.lineTo(cx+3*sx,eyTop+8);ctx.stroke();return;}
    rr(cx-12*sx,eyTop+4,10*sx,16,5);ctx.fill();rr(cx+2*sx,eyTop+4,10*sx,16,5);ctx.fill();
  }
  function peelFx(x,y){ctx.save();ctx.translate(x,y);ctx.fillStyle='#e6c34a';ctx.strokeStyle='#b89a2e';ctx.lineWidth=1.4;for(let i=0;i<4;i++){ctx.save();ctx.rotate(i*1.57+0.4);ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(9,-3,14,2);ctx.quadraticCurveTo(7,2,0,0);ctx.fill();ctx.stroke();ctx.restore();}ctx.restore();}
  function paintFx(p){ctx.save();ctx.translate(p.x,p.y);ctx.fillStyle=p.c;ctx.globalAlpha=.7;ctx.beginPath();ctx.ellipse(0,0,11,5,0,0,7);ctx.fill();ctx.beginPath();ctx.arc(9,-2,3,0,7);ctx.fill();ctx.beginPath();ctx.arc(-8,2,2.5,0,7);ctx.fill();ctx.restore();}
  function heartP(x,y,s,a){ctx.save();ctx.globalAlpha=a;ctx.translate(x,y);ctx.scale(s,s);ctx.fillStyle='#ed93b1';ctx.beginPath();ctx.arc(-4,-3,4,Math.PI,0);ctx.arc(4,-3,4,Math.PI,0);ctx.lineTo(0,7);ctx.closePath();ctx.fill();ctx.restore();}
  function bubble(x,y,kind,acc){if(!kind)return;ctx.save();ctx.translate(x,y);ctx.fillStyle='#16181d';ctx.strokeStyle='#2e323b';ctx.lineWidth=1;rr(-15,-15,30,24,8);ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-4,8);ctx.lineTo(2,8);ctx.lineTo(-2,15);ctx.closePath();ctx.fill();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#cfe0ff';
    const f={dots:['…','bold 16px monospace','#cfe0ff'],q:['?','bold 17px "JetBrains Mono",monospace',acc],excl:['!','bold 17px "JetBrains Mono",monospace',acc],music:['♪','14px monospace',acc],star:['★','14px monospace',acc],sob:['TT','bold 13px "JetBrains Mono",monospace','#9ec8ff']}[kind];
    if(kind==='heart'){ctx.fillStyle='#ed93b1';ctx.beginPath();ctx.arc(-3,-5,3,Math.PI,0);ctx.arc(3,-5,3,Math.PI,0);ctx.lineTo(0,2);ctx.closePath();ctx.fill();}
    else if(f){ctx.fillStyle=f[2];ctx.font=f[1];ctx.fillText(f[0],0,-2);}ctx.restore();}
  function starsFx(x,y){ctx.save();ctx.translate(x,y);ctx.strokeStyle='#ffe08a';ctx.lineWidth=2.2;ctx.lineCap='round';for(let i=0;i<4;i++){const a=t*5+i*1.57,sx=Math.cos(a)*15,sy=Math.sin(a)*7;for(let k=0;k<4;k++){const aa=k*1.57;ctx.beginPath();ctx.moveTo(sx,sy);ctx.lineTo(sx+Math.cos(aa)*3,sy+Math.sin(aa)*3);ctx.stroke();}}ctx.restore();}
  function sparkleFx(x,y,acc){ctx.save();ctx.translate(x,y);ctx.strokeStyle=acc;ctx.lineWidth=2;ctx.lineCap='round';for(let k=0;k<4;k++){const a=k*1.57+t*2;ctx.beginPath();ctx.moveTo(Math.cos(a)*2,Math.sin(a)*2);ctx.lineTo(Math.cos(a)*7,Math.sin(a)*7);ctx.stroke();}ctx.restore();}

  function drawItem(type,x,y,acc){ctx.save();ctx.translate(x,y);
    if(type==='banana'){ctx.fillStyle='#e6c34a';ctx.strokeStyle='#b89a2e';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(-8,4);ctx.quadraticCurveTo(0,-10,9,-3);ctx.quadraticCurveTo(2,0,-8,4);ctx.fill();ctx.stroke();}
    else if(type==='flower'){ctx.strokeStyle='#6fae4a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,8);ctx.lineTo(0,-2);ctx.stroke();ctx.fillStyle='#ed93b1';for(let i=0;i<5;i++){const a=i*1.256;ctx.beginPath();ctx.ellipse(Math.cos(a)*4,-6+Math.sin(a)*4,3,2,a,0,7);ctx.fill();}ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.arc(0,-6,2.2,0,7);ctx.fill();}
    else if(type==='tool'){const g=ctx.createLinearGradient(0,-13,0,13);g.addColorStop(0,'#222834');g.addColorStop(1,'#171b23');ctx.fillStyle=g;rr(-13,-13,26,26,6);ctx.fill();ctx.strokeStyle='#3a4150';ctx.lineWidth=1.4;rr(-13,-13,26,26,6);ctx.stroke();ctx.fillStyle=acc;ctx.beginPath();ctx.arc(-8,-8,2,0,7);ctx.fill();}
    else if(type==='dumbbell'){ctx.strokeStyle='#8a8a82';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(10,0);ctx.stroke();ctx.fillStyle='#5f5e5a';ctx.beginPath();ctx.arc(-11,0,5,0,7);ctx.arc(11,0,5,0,7);ctx.fill();}
    else if(type==='broom'){ctx.strokeStyle='#a06a3a';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(2,8);ctx.stroke();ctx.strokeStyle='#d8c27a';ctx.lineWidth=1.4;for(let i=-4;i<=4;i+=2){ctx.beginPath();ctx.moveTo(2,8);ctx.lineTo(2+i,16);ctx.stroke();}}
    else if(type==='mic'){ctx.strokeStyle='#5f5e5a';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(0,12);ctx.lineTo(0,-4);ctx.stroke();ctx.fillStyle='#888780';ctx.beginPath();ctx.arc(0,-7,6,0,7);ctx.fill();}
    else if(type==='camera'){ctx.fillStyle='#2a2e38';rr(-11,-8,22,16,3);ctx.fill();ctx.fillStyle='#13161b';ctx.beginPath();ctx.arc(0,0,5,0,7);ctx.fill();ctx.fillStyle=acc;ctx.beginPath();ctx.arc(0,0,2.4,0,7);ctx.fill();ctx.fillStyle='#cfe0ff';rr(6,-11,5,3,1);ctx.fill();}
    else if(type==='whistle'){ctx.fillStyle='#ffe08a';rr(-7,-4,12,8,3);ctx.fill();ctx.beginPath();ctx.arc(5,0,4,0,7);ctx.fill();}
    else if(type==='brush'){ctx.strokeStyle='#a06a3a';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(0,12);ctx.lineTo(0,-6);ctx.stroke();ctx.fillStyle='#97c459';rr(-3,-12,6,7,2);ctx.fill();}
    ctx.restore();}

  function drawBot(b){
    const baseY=b.y,fallRot=b.fallen*1.45*b.fallSide;
    ctx.save();ctx.translate(b.x,baseY);ctx.rotate(b.lean+fallRot);ctx.scale(b.born||1,(b.born||1)*(1-b.squash*0.25));ctx.translate(-b.x,-baseY);
    const x=b.x,y=b.y-b.hop,c=Math.cos(b.yaw),s=Math.sin(b.yaw);
    const HW=23,HH=46,D=10,DT=8,ac=Math.max(0.05,Math.abs(c));
    const fl=x-HW*ac,fr=x+HW*ac,top=y-HH,bot=y;
    const moving=Math.hypot(b.vx,b.vy)>0.05;
    // skateboard under feet
    if(b.item==='skateboard'){ctx.save();ctx.translate(x,b.y+9);ctx.rotate(b.kfSpin||0);ctx.fillStyle='#3a4150';rr(-18,-3,36,5,2.5);ctx.fill();ctx.fillStyle=b.acc;rr(-18,-3,36,1.6,1);ctx.fill();ctx.fillStyle='#888780';ctx.beginPath();ctx.arc(-11,5,3.2,0,7);ctx.arc(11,5,3.2,0,7);ctx.fill();ctx.restore();}
    const legSep=9;
    [-1,1].map(sg=>({sg,lx:x+sg*legSep*c,depth:sg*legSep*s})).sort((a,bb)=>a.depth-bb.depth).forEach(L=>{
      const hipx=L.lx,hy=bot-2-L.depth*0.12,step=(moving&&b.item!=='skateboard'?Math.max(0,Math.sin(t*7+b.i+(L.sg>0?0:Math.PI)))*5:0)+(b.held?Math.sin(t*15+(L.sg>0?0:2))*5:0)+(b.act==='trip'?Math.sin(t*18+L.sg)*7:0),len=13-b.crouch*6;
      ctx.fillStyle='#cbc8be';rr(hipx-4,hy-step,8,len,4);ctx.fill();ctx.fillStyle='#b3b0a6';ctx.beginPath();ctx.ellipse(hipx+1,hy+len-step,8,4.5,0,0,7);ctx.fill();});
    let handPos=null;
    function arm(sg){const ax=x+sg*(HW+4)*c,shY=top+22;
      let raise=b.armRaise*-14+(sg>0?b.armWave*Math.sin(t*12)*-12:0)+(b.held?-12:0)+(b.smack>0&&sg>0?b.smack*-18:0);
      if(b.swing>0&&sg>0)raise=-28+b.swing*56;
      ctx.strokeStyle='#cbc8be';ctx.lineWidth=4;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(ax,shY);ctx.quadraticCurveTo(ax+sg*6,shY+9,ax+sg*2,shY+17+raise);ctx.stroke();
      ctx.fillStyle='#cbc8be';ctx.beginPath();ctx.arc(ax+sg*2,shY+19+raise,4,0,7);ctx.fill();
      if(sg>0)handPos={x:ax+2,y:shY+19+raise};
      if(b.item==='bat'&&sg>0){ctx.save();ctx.translate(ax+2,shY+19+raise);ctx.rotate(b.swing>0?(-1+b.swing*2):-0.8);ctx.fillStyle='#a06a3a';ctx.strokeStyle='#6e4421';ctx.lineWidth=1.4;rr(-3,-26,6,28,3);ctx.fill();ctx.stroke();ctx.restore();}}
    [-1,1].forEach(sg=>{if(sg*s<0)arm(sg);});
    const edgeX=s>0?fr:fl,backX=edgeX+D*s;
    ctx.fillStyle='#a6a399';poly([[edgeX,top],[backX,top-DT],[backX,bot-DT],[edgeX,bot]]);ctx.fill();
    ctx.fillStyle='#ece9df';poly([[fl,top],[fr,top],[fr+D*s,top-DT],[fl+D*s,top-DT]]);ctx.fill();
    const fw=fr-fl;ctx.fillStyle=(c>=0)?'#d2cfc5':'#928f86';rr(fl,top,fw,HH,Math.min(8,fw*0.4));ctx.fill();ctx.strokeStyle='#26261f';ctx.lineWidth=1.1;rr(fl,top,fw,HH,Math.min(8,fw*0.4));ctx.stroke();
    if(b.foreman){ctx.fillStyle=b.acc;rr(fl-3,top-4,fw+6,4,2);ctx.fill();rr(x-9,top-8,18,5,2);ctx.fill();}
    if(b.wizard){ctx.fillStyle=b.acc;poly([[x-14,top+1],[x+14,top+1],[x,top-34]]);ctx.fill();ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.arc(x,top-34,3.4,0,7);ctx.fill();ctx.strokeStyle='#cfccc2';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x+18,top+18);ctx.lineTo(x+36,top-4-b.armRaise*18);ctx.stroke();ctx.fillStyle='#ffe08a';ctx.beginPath();ctx.arc(x+36,top-4-b.armRaise*18,3.2,0,7);ctx.fill();if(b.sootFace){ctx.fillStyle='rgba(40,40,40,.55)';rr(x-16*ac,top+8,32*ac,22,6);ctx.fill();}}
    if(b.bump>0){const bw=10*b.bump;ctx.fillStyle='#d2cfc5';ctx.strokeStyle='#9a978d';ctx.lineWidth=1.2;ctx.beginPath();ctx.ellipse(fl+fw*0.3,top,bw,bw*0.8,0,Math.PI,0);ctx.fill();ctx.stroke();}
    if(c>=0){ctx.fillStyle=b.acc;rr(x-16*ac,top+5,32*ac,3,1.5);ctx.fill();ctx.fillStyle='#13161b';rr(x-16*ac,top+11,32*ac,24,6);ctx.fill();
      b.blink-=0.016;if(b.blink<=0&&t>b.nextBlink&&b.exp==='neutral'){b.blink=0.12;b.nextBlink=t+rand(2,5);}
      eyes(b,b.blink>0?'blink':b.exp,x,top+13,ac);
      if(b.chomp>0){ctx.fillStyle='#13161b';ctx.beginPath();ctx.ellipse(x,top+33,5*ac,2+2*Math.abs(Math.sin(t*14)),0,0,7);ctx.fill();}
    }else{ctx.fillStyle='#6f6c64';for(let k=0;k<3;k++){rr(x-12*ac,top+9+k*6,24*ac,2.6,1.3);ctx.fill();}ctx.fillStyle=b.acc;ctx.beginPath();ctx.arc(x+11*ac,top+7,2.2,0,7);ctx.fill();}
    if(b.sweat>0){ctx.fillStyle=b.acc;ctx.beginPath();ctx.arc(fr-4,top+6+((t*30)%9),2.4,0,7);ctx.fill();}
    [-1,1].forEach(sg=>{if(sg*s>=0)arm(sg);});
    if(b.paintMarks.length&&c>=0){b.paintMarks.forEach(m=>{ctx.globalAlpha=.85;ctx.fillStyle=m.c;ctx.beginPath();ctx.arc(x+m.x,top+22+m.y,m.r,0,7);ctx.fill();});ctx.globalAlpha=1;}
    if(b.item&&!['bat','skateboard'].includes(b.item))drawItem(b.item,x+(c>=0?17:0),top+34,b.acc);
    ctx.restore();
    // balloon above
    if(b.item==='balloon'){ctx.strokeStyle='rgba(207,204,194,.6)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(b.x,b.y-HH-b.hop);ctx.lineTo(b.x+4,b.y-HH-34-b.hop);ctx.stroke();ctx.fillStyle=b.acc;ctx.beginPath();ctx.ellipse(b.x+4,b.y-HH-44-b.hop,12,15,0,0,7);ctx.fill();ctx.fillStyle='rgba(255,255,255,.3)';ctx.beginPath();ctx.ellipse(b.x,b.y-HH-48-b.hop,3,5,0,0,7);ctx.fill();}
    if(b.stars>0)starsFx(b.x,b.y-HH-12-b.hop);
    if(b.sparkle>0)sparkleFx(b.x+fw/2,b.y-HH-10-b.hop,b.acc);
    if(b.bubble)bubble(b.x+22,b.y-HH-16-b.hop,b.bubble,b.acc);
    ctx.fillStyle='rgba(180,180,172,0.4)';ctx.font='9px "JetBrains Mono",monospace';ctx.textAlign='center';ctx.fillText(b.name,b.x,b.y+22);
  }

  function approach(b,tx,ty,spd){const dx=tx-b.x,dy=ty-b.y,d=Math.hypot(dx,dy)||1;if(d>5){b.vx+=(dx/d)*(spd||16)*0.032;b.vy+=(dy/d)*(spd||16)*0.032;}b.vx*=0.85;b.vy*=0.85;const v=Math.hypot(b.vx,b.vy),VMAX=1.9;if(v>VMAX){b.vx=b.vx/v*VMAX;b.vy=b.vy/v*VMAX;}b.x+=b.vx;b.y+=b.vy;b.x=clamp(b.x,40,W-40);b.y=clamp(b.y,86,H-40);return d;}
  // heading-locked turning: the box turns to face wherever it is walking.
  // moving toward the viewer (down) = front; away (up) = back; turning sweeps through the thin edge + side face.
  function face(b){if(b.held||b.fallen||b.dizzy>0)return;const sp=Math.hypot(b.vx,b.vy);if(sp>0.2){let h=Math.atan2(b.vx,b.vy);const m=Math.abs(h)/Math.PI;const tgt=Math.sign(h)*Math.PI*Math.pow(m,1.6)*0.8;b.yaw+=angDiff(tgt,b.yaw)*0.12;}else{const cinem=(typeof ACT!=='undefined'&&ACT!=='life'&&ACT!=='idle');if(!cinem&&!['look','think','dance','mic','photo'].includes(b.act))b.yaw+=angDiff(0,b.yaw)*0.07;}}
  function resetPose(b){b.crouch=lerp(b.crouch,0,0.2);b.armRaise=lerp(b.armRaise,0,0.2);b.armWave=0;b.sweat=lerp(b.sweat,0,0.2);b.lean=lerp(b.lean,0,0.2);b.hop=lerp(b.hop,0,0.2);b.bubble='';b.smack=0;b.swing=lerp(b.swing,0,0.25);b.chomp=lerp(b.chomp,0,0.2);b.sparkle=Math.max(0,b.sparkle-0.016);if(b.exp!=='cry'&&b.exp!=='sad')b.exp='neutral';}
  function spawnHeart(x,y,tx,ty){hearts.push({x,y,tx,ty,life:1.2});}
  function popfx(x,y,c){pops.push({x,y,c,life:0.45});}

  function newSolo(b){b.act=Math.random()<0.7?b.sig:pick(['wander','look','think','dance']);if(b.name==='Snooze'&&Math.random()<0.3)b.act='scared';
    b.actT=({wander:rand(1.6,3),look:rand(1.5,2.5),think:rand(2,3),dance:rand(2,3.5),stack:rand(2.5,4),pushups:rand(2.5,4),curl:rand(2.5,4),skate:rand(2,3.5),sweep:rand(3,5),balloon:rand(3,5),mic:rand(2.5,4),paint:rand(2.5,4),seekhug:rand(2,3),photo:rand(2.5,4),whistle:rand(2,3.5),nap:rand(3,6),eat:rand(2.5,4),scared:rand(2,3.5)})[b.act]||2.5;
    if(['wander','skate','sweep','seekhug','whistle','photo'].includes(b.act)){b.wtx=rand(W*0.1,W*0.9);b.wty=rand(H*0.18,H*0.82);}b.rampX=null;}
  function endSolo(b){if(b.item==='tool'||b.item==='balloon')b.item=null;}
  function solo(b,dt){
    switch(b.act){
      case 'wander':approach(b,b.wtx,b.wty);break;
      case 'look':b.yaw=Math.sin(t*1.5+b.i)*0.6;if(Math.random()<0.01)b.bubble='q';break;
      case 'think':b.bubble=Math.sin(t*0.7+b.i)>0?'dots':'';b.yaw=-0.2;break;
      case 'dance':b.hop=Math.abs(Math.sin(t*7+b.i))*8;b.yaw=Math.sin(t*4)*0.5;b.exp='happy';b.bubble='music';b.armRaise=0.6+0.4*Math.sin(t*8);break;
      case 'stack':b.item='tool';b.exp=b.actT<1?'surprise':'proud';b.sparkle=b.actT>1?1:0;b.hop=b.actT<1?Math.sin(t*20)*3:0;b.bubble=b.actT>1?'star':'excl';break;
      case 'pushups':b.crouch=0.5+0.4*Math.sin(t*6+b.i);b.sweat=1;b.exp='angry';break;
      case 'curl':b.item='dumbbell';b.armRaise=0.5+0.5*Math.sin(t*4);b.exp='proud';b.sweat=1;b.sparkle=Math.sin(t*4)>0.8?1:0;break;
      case 'skate':{b.item='skateboard';
        if(b.kf>0){b.kf-=dt;const k=1-b.kf/0.6;b.hop=Math.sin(k*Math.PI)*30;b.kfSpin=k*6.28;b.exp=k<0.6?'happy':'surprise';b.bubble=(k>0.2&&k<0.7)?'star':'';b.vx*=0.9;b.vy*=0.9;}
        else{b.kfSpin=lerp(b.kfSpin||0,0,0.3);approach(b,b.wtx,b.wty,48);b.lean=clamp(b.vx*0.018,-0.22,0.22);b.exp='happy';
          if(Math.hypot(b.x-b.wtx,b.y-b.wty)<42){b.wtx=clamp(b.x+rand(-220,220),70,W-70);b.wty=clamp(b.y+rand(-130,130),110,H-60);}
          if(Math.random()<0.012)b.kf=0.6;}
        break;}

      case 'sweep':{b.item='broom';const target=peels[0]||paints[0];if(target){const d=approach(b,target.x,target.y);if(d<22){if(peels[0]===target)peels.shift();else paints.shift();b.exp='happy';b.bubble='star';}}else{approach(b,b.wtx||b.x,b.wty||b.y);b.armRaise=0.3+0.2*Math.sin(t*5);}break;}
      case 'balloon':{b.item='balloon';b.hop=lerp(b.hop,40,0.02);b.exp='happy';b.bubble=Math.sin(t)>0?'music':'';if(b.hop>34&&Math.random()<0.02){b.item=null;b.hop=0;b.act='sad';b.actT=7;b.needBalloon=true;b.bubble='sob';}break;}
      case 'mic':b.item='mic';b.armRaise=0.7;b.exp='happy';b.bubble='music';b.yaw=Math.sin(t*3)*0.3;break;
      case 'paint':{b.item='brush';b.armRaise=0.4+0.3*Math.sin(t*5);b.exp='proud';if(Math.random()<0.03&&paints.length<8)paints.push({x:b.x+rand(-14,14),y:b.y+10,c:b.acc});break;}
      case 'seekhug':approach(b,b.wtx,b.wty);b.bubble='heart';break;
      case 'photo':b.item='camera';b.armRaise=0.6;b.exp='happy';if(mx>0)b.yaw=lerp(b.yaw,clamp((mx-b.x)*0.01,-0.7,0.7),0.2);if(Math.random()<0.012){flash=0.3;flashX=b.x+ (b.yaw>0?40:-40);flashY=b.y-30;b.bubble='star';}break;
      case 'whistle':b.item='whistle';approach(b,b.wtx,b.wty);b.bubble=Math.sin(t*4)>0?'excl':'';break;
      case 'nap':b.exp='sleepy';b.bubble=Math.sin(t*1.5)>0?'dots':'';b.crouch=0.3;break;
      case 'scared':{b.exp='scared';b.lean=Math.sin(t*22)*0.05;b.bubble='excl';const nb=blips.find(o=>o!==b&&!o.held);if(nb)approach(b,nb.x+24,nb.y,30);if(b.actT<0.6)b.exp='surprise';break;}
      case 'sad':b.exp='sad';b.crouch=0.2;b.bubble=Math.sin(t*0.8)>0?'sob':'';break;
      case 'eat':{if(!b.item){b.item='banana';b.eatT=2.2;}if(b.item==='banana'){b.chomp=1;b.eatT-=dt;b.exp='happy';if(b.eatT<=0){b.item=null;b.chomp=0;peels.push({x:b.x+rand(-10,10),y:b.y+8,life:9});}}break;}
    }
  }

  const INTERS=['handoff','highfive','hug','argue','gossip','helpup','fight','seesaw','tugofwar','leapfrog'];
  function startInter(){
    const sadOne=blips.find(b=>(b.act==='cry'||b.act==='sad')&&!b.iact&&!b.held);
    if(sadOne){const c=blips.find(b=>b!==sadOne&&!b.iact&&!b.held&&b.cool<=0&&!['nap','cry','sad'].includes(b.act));if(c){setInter('console',c,sadOne);return;}}
    if(!B.Torch.iact&&!B.Tensor.iact&&!B.Torch.held&&!B.Tensor.held&&B.Torch.cool<=0&&B.Tensor.cool<=0&&Math.random()<0.4){setInter('armwrestle',B.Torch,B.Tensor);return;}
    if(!B.Visio.iact&&!B.Visio.held&&B.Visio.cool<=0&&Math.random()<0.35){const o=blips.find(b=>b!==B.Visio&&!b.iact&&!b.held&&b.cool<=0);if(o){setInter('photo',B.Visio,o);return;}}
    if(B.Snooze.act==='nap'&&!B.Kube.iact&&!B.Kube.held&&B.Kube.cool<=0&&Math.random()<0.5){setInter('smack',B.Kube,B.Snooze);return;}
    const carrier=blips.find(b=>b.item==='tool'&&b!==B.Grub&&!b.iact&&!b.held);
    if(carrier&&!B.Grub.iact&&!B.Grub.held&&B.Grub.cool<=0&&Math.random()<0.4){setInter('theft',B.Grub,carrier);return;}
    const np=blips.find(b=>b.needBalloon&&!b.iact&&!b.held);
    if(np){const fr=blips.find(b=>b!==np&&!b.iact&&!b.held&&!b.group&&b.cool<=0&&!['nap','sad','cry','balloon'].includes(b.act));if(fr){setInter('balloonfix',fr,np);return;}}
    if(!gscene&&Math.random()<0.24){startGroup(pick(['rocket','dance','conga']));return;}
    const free=blips.filter(b=>!b.iact&&!b.held&&!b.group&&b.cool<=0&&!['nap','pushups','cry','trip','eat','sweep','balloon','scared','ramptrick'].includes(b.act)&&b.fallen<0.1);
    if(free.length>=2){const a=pick(free),b2=pick(free.filter(x=>x!==a&&Math.hypot(x.x-a.x,x.y-a.y)<W*0.5));if(b2){const r=(a.rel[b2.name]||0);let T=r<=-2?pick(['argue','fight']):r>=2?pick(['hug','highfive','gossip']):pick(INTERS);if(a.name==='Hugo'||b2.name==='Hugo')T='hug';if((a.name==='Rooty'||b2.name==='Rooty')&&Math.random()<0.4)T='paintfight';setInter(T,a,b2);}}
  }
  function setInter(T,a,b){a.iact={T,role:'a',pt:b};b.iact={T,role:'b',pt:a};a.it=b.it=0;endSolo(a);endSolo(b);a.act=b.act='inter';a._hit=b._hit=false;}
  function runInter(b,dt){const I=b.iact;if(!I)return;b.it+=dt;const o=I.pt,et=b.it,mid={x:(b.x+o.x)/2,y:(b.y+o.y)/2};
    if(b.it<dt+0.001){I.cx=(b.x+o.x)/2;I.cy=(b.y+o.y)/2;if(I.role==='a'){const pp=['hug','highfive','gossip','helpup','console','balloonfix'].includes(I.T)?1:(['fight','theft','argue'].includes(I.T)?-1:0);if(pp)bond(b,o,pp);}}
    const done=()=>{b.iact=null;b.cool=rand(2,4);b.act='wander';newSolo(b);};
    if(I.T==='handoff'){const g=I.role==='a';if(g)b.item=et<2.4?'tool':null;if(et<2.2)approach(b,o.x+(g?-30:30),o.y);else{b.exp='happy';if(!g)b.item='tool';if(g)b.armWave=1;}if(et>3.2){if(I.role==='b')b.item=null;done();}}
    else if(I.T==='highfive'){if(et<1.6)approach(b,mid.x+(I.role==='a'?-32:32),mid.y);else if(et<2.1){b.armRaise=1;b.exp='happy';if(et>1.9)b.bubble='excl';}else{b.exp='happy';b.hop=Math.abs(Math.sin(et*9))*5;}if(et>3)done();}
    else if(I.T==='hug'){if(et<1.8)approach(b,o.x+(I.role==='a'?-26:26),o.y);else{b.armRaise=1;b.exp='happy';if(I.role==='a')b.bubble='heart';b.hop=Math.abs(Math.sin(et*4))*3;}if(et>3.6)done();}
    else if(I.T==='argue'){if(et<1.4)approach(b,mid.x+(I.role==='a'?-26:26),mid.y);else{b.exp='angry';b.bubble=Math.sin(et*6+b.i)>0?'excl':'';b.lean=(I.role==='a'?1:-1)*0.12;}if(et>3.2)done();}
    else if(I.T==='gossip'){if(et<1.4)approach(b,mid.x+(I.role==='a'?-24:24),mid.y);else{b.yaw=(I.role==='a'?0.3:-0.3);b.bubble='dots';b.exp='happy';}if(et>3.4)done();}
    else if(I.T==='helpup'){if(I.role==='b'){b.fallen=clamp(2-et,0,1);b.exp=et<1.8?'dizzy':'happy';}else{if(et<1.8)approach(b,o.x+24,o.y);else{b.armRaise=1;b.exp='happy';}}if(et>3.2)done();}
    else if(I.T==='smack'){if(I.role==='a'){if(et<1.8){b.exp='angry';approach(b,o.x+40,o.y);}else if(et<2.3){b.smack=Math.sin((et-1.8)/0.5*Math.PI);b.exp='angry';}else b.exp='neutral';if(et>3.2)done();}else{if(et<1.8){b.exp='sleepy';b.bubble='dots';b.crouch=0.4;}else if(et<2.6){b.exp='surprise';b.bubble='excl';b.hop=Math.abs(Math.sin((et-1.8)*16))*14;b.crouch=0;}else b.exp='surprise';if(et>3.6)done();}}
    else if(I.T==='theft'){if(I.role==='a'){if(et<1.6){b.crouch=0.4;b.exp='jealous';approach(b,o.x-50,o.y,16);}else if(et<2){b.item='tool';b.exp='happy';}else{b.exp='happy';b.lean=0.12;approach(b,b.x+120,b.y,34);}if(et>3.2){b.item=null;done();}}else{if(et<1.8)b.exp='neutral';else if(et<2.2){b.item=null;b.exp='surprise';b.bubble='excl';}else{b.exp='angry';approach(b,o.x,o.y,28);}if(et>3.2)done();}}
    else if(I.T==='fight'){if(I.role==='a'){b.item=et<3?'bat':null;if(et<1.8){b.exp='angry';approach(b,o.x+50,o.y);}else if(et<2.2){b.exp='angry';b.swing=clamp((et-1.8)/0.4,0,1);}else if(et<3.4){b.swing=0;b.exp='surprise';b.bubble='excl';}else b.exp='sad';if(et>4.2)done();}
      else{if(et<2.0)b.exp='neutral';else if(et<2.12&&!b._hit){b._hit=true;b.bump=1;b.stars=2.6;b.exp='dizzy';b.vx=(b.x-o.x>0?1:-1)*8;b.fallSide=b.x-o.x>0?1:-1;b.fallen=1;}else if(et<3.6){b.exp='dizzy';b.fallen=clamp(b.fallen,0.6,1);}else{b.fallen=lerp(b.fallen,0,0.1);b.exp='cry';}if(et>4.2){b._hit=false;b.act='cry';b.actT=rand(2.5,5);b.iact=null;b.cool=1;b.fallen=0;}}}
    else if(I.T==='console'){if(I.role==='b'){b.exp=et<2.2?'cry':'happy';b.crouch=et<2.2?0.4:0;b.bubble=et<2.2?'sob':'heart';b.bump=lerp(b.bump,0,0.05);if(et>3.6){b.act='wander';b.exp='happy';newSolo(b);done();}}else{b.item=et<2?'flower':null;if(et<1.8)approach(b,o.x+28,o.y);else{b.armRaise=1;b.exp='happy';b.bubble='heart';}if(et>3.8){b.item=null;done();}}}
    else if(I.T==='armwrestle'){const win=b.name==='Torch';if(et<1.6)approach(b,mid.x+(I.role==='a'?-28:28),mid.y);
      else if(et<3.4){b.armRaise=0.8;b.exp='angry';b.sweat=1;b.lean=(I.role==='a'?1:-1)*(0.06+0.06*Math.sin(et*5));b.bubble=Math.sin(et*4+b.i)>0.6?'excl':'';}
      else{if(win){b.exp='proud';b.armRaise=1;b.sparkle=1;b.bubble='star';b.hop=Math.abs(Math.sin(et*7))*5;}else{b.exp='jealous';b.crouch=0.2;b.bubble='sob';}}
      if(et>4.4)done();}
    else if(I.T==='photo'){if(I.role==='a'){b.item='camera';if(et<1.6)approach(b,o.x-90,o.y);else{b.armRaise=0.7;b.exp='happy';if(et>2.4&&et<2.55){flash=0.4;flashX=o.x;flashY=o.y-30;}if(et>2.55)b.bubble='star';}if(et>3.8){b.item=null;done();}}
      else{if(et<2.4){b.exp='happy';b.armRaise=Math.sin(et*3)>0?1:0.3;b.bubble='music';}else{b.exp='proud';b.sparkle=1;}if(et>3.8)done();}}
    else if(I.T==='balloonfix'){if(I.role==='a'){if(et<1.6)approach(b,o.x+28,o.y);else{b.armRaise=0.5+0.3*Math.sin(t*10);b.crouch=0.1+0.1*Math.sin(t*10);b.exp='happy';b.bubble='music';}if(et>3.4){o.item='balloon';o.needBalloon=false;done();}}
      else{b.needBalloon=true;if(et<2.6){b.exp='sad';b.bubble='sob';}else{b.exp='happy';b.item='balloon';b.hop=lerp(b.hop,18,0.06);b.bubble='heart';b.needBalloon=false;}if(et>3.6){b.needBalloon=false;done();}}}
    else if(I.T==='paintfight'){if(et<1.2)approach(b,mid.x+(I.role==='a'?-40:40),mid.y);
      else{b.exp=Math.sin(et*5+b.i)>0?'angry':'happy';b.armRaise=Math.abs(Math.sin(et*8))*0.8;b.bubble=Math.sin(et*6)>0?'excl':'';b.lean=(I.role==='a'?1:-1)*0.06;
        if(Math.random()<0.13){o.paintMarks.push({x:rand(-12,12),y:rand(-2,16),r:rand(3,6),c:b.acc});if(paints.length<12)paints.push({x:mid.x+rand(-24,24),y:mid.y+12,c:b.acc});}}
      if(et>3.6){b.exp='happy';done();}}
    else if(I.T==='seesaw'){const seat=I.role==='a'?-36:36;if(et<1.4)approach(b,I.cx+seat,I.cy,30);else{b.x=lerp(b.x,I.cx+seat,0.2);b.y=lerp(b.y,I.cy,0.2);const up=Math.sin(et*3)*(I.role==='a'?1:-1);b.hop=Math.max(0,up)*32;b.exp='happy';b.armRaise=up>0?0.8:0.2;b.bubble=up>0.6?'music':'';}if(et>4.8){if(I.role==='b'){b.hop=Math.abs(Math.sin(et*3))>0.5?40:0;b.exp='surprise';}done();}}
    else if(I.T==='tugofwar'){const dir=I.role==='a'?1:-1,seat=dir*-52;if(et<1.5){approach(b,I.cx+seat,I.cy);b.yaw=lerp(b.yaw,dir*0.6,0.2);}
      else if(et<3.8){const pull=Math.sin(et*3.2);b.lean=dir*(0.2+0.12*Math.sin(et*5));b.exp='angry';b.sweat=1;b.armRaise=0.7;b.crouch=0.22;b.x=lerp(b.x,I.cx+seat+dir*pull*16,0.25);b.bubble=Math.sin(et*6+b.i)>0.55?'excl':'';b.hop=Math.abs(Math.sin(et*11))*1.5;}
      else{const win=(I.role==='a');if(win){b.exp='proud';b.sparkle=1;b.lean=0;b.bubble='star';b.armRaise=1;b.hop=Math.abs(Math.sin(et*7))*5;}else{b.exp='surprise';b.fallen=clamp((et-3.8)*1.9,0,1);b.fallSide=-1;b.x=lerp(b.x,o.x+34,0.18);b.bubble='excl';}}
      if(et>5){b.fallen=0;done();}}
    else if(I.T==='leapfrog'){if(I.role==='b'){b.crouch=0.6;b.exp='neutral';b.bubble=(et>1.4&&et<2.5)?'excl':'';}
      else{if(et<1.5)approach(b,o.x-46,o.y);else if(et<2.5){const k=(et-1.5)/1.0;b.hop=Math.sin(k*Math.PI)*66;b.x=lerp(b.x,o.x+46,0.16);b.exp='happy';b.bubble='excl';}else{b.exp='happy';b.bubble='star';b.sparkle=1;}}
      if(et>3.4)done();}
  }

  function bond(a,b,d){a.rel[b.name]=clamp((a.rel[b.name]||0)+d,-4,4);b.rel[a.name]=clamp((b.rel[a.name]||0)+d,-4,4);}
  let gscene=null;
  function startGroup(type){const avail=blips.filter(b=>!b.iact&&!b.held&&!b.group&&b.cool<=0&&!['nap','cry','sad','trip','balloon'].includes(b.act)&&b.fallen<0.1);
    const n=type==='rocket'?3:Math.min(5,avail.length);if(avail.length<n||n<2)return;
    const parts=[];for(let k=0;k<n;k++){const p=avail.splice(Math.floor(Math.random()*avail.length),1)[0];p.group=true;p.groupSlot=k;p.act='group';p.iact=null;parts.push(p);}
    gscene={type,parts,t:0,dur:type==='rocket'?6:type==='conga'?8:7,x:rand(W*0.32,W*0.68),y:rand(H*0.42,H*0.62)};}
  function runGroup(b,dt){const G=gscene;if(!G){b.group=false;return;}
    if(G.type==='dance'){const ang=b.groupSlot/G.parts.length*6.28,tx=G.x+Math.cos(ang)*72,ty=G.y+Math.sin(ang)*46;const d=approach(b,tx,ty);if(d<34){b.hop=Math.abs(Math.sin(t*8+b.i))*9;b.yaw=Math.sin(t*5+b.i)*0.5;b.exp='happy';b.bubble='music';b.armRaise=0.5+0.5*Math.sin(t*7+b.i);}}
    else if(G.type==='rocket'){const tx=G.x+(b.groupSlot-1)*42,ty=G.y;approach(b,tx,ty);if(G.t<3){b.exp='neutral';if(b.groupSlot===1){b.armRaise=0.6;b.bubble='dots';}}else if(G.t<4.4){b.exp='surprise';b.bubble='excl';b.lean=Math.sin(t*20)*0.04;}else{b.exp='happy';b.bubble='music';b.hop=Math.abs(Math.sin(t*6))*4;}}
    else if(G.type==='conga'){if(b.groupSlot===0){if(G.leadX==null){G.leadX=G.x;G.leadY=G.y;}approach(b,G.leadX,G.leadY,40);if(Math.hypot(b.x-G.leadX,b.y-G.leadY)<46){G.leadX=rand(W*0.2,W*0.8);G.leadY=rand(H*0.28,H*0.72);}}else{const prev=G.parts[b.groupSlot-1],pa=Math.atan2(prev.vy,prev.vx);approach(b,prev.x-Math.cos(pa)*30,prev.y-Math.sin(pa)*30,44);}b.exp='happy';b.bubble=Math.sin(t*4+b.i)>0?'music':'';b.hop=Math.abs(Math.sin(t*7+b.i))*5;}}
  function drawScene(){const G=gscene;if(!G)return;
    if(G.type==='dance'){ctx.fillStyle='#2a2e38';rr(G.x-15,G.y-22,30,46,5);ctx.fill();ctx.fillStyle='#13161b';ctx.beginPath();ctx.arc(G.x,G.y-7,9,0,7);ctx.arc(G.x,G.y+11,6,0,7);ctx.fill();ctx.fillStyle='#9ec8ff';ctx.beginPath();ctx.arc(G.x,G.y-7,3,0,7);ctx.fill();
      ctx.fillStyle='#cfe0ff';ctx.font='16px monospace';ctx.textAlign='center';for(let k=0;k<6;k++){const a=t*2+k;ctx.globalAlpha=.4+0.5*Math.abs(Math.sin(a));ctx.fillText('♪',G.x+Math.cos(a)*64,G.y-26-((t*30+k*18)%56));}ctx.globalAlpha=1;}
    else{const rise=G.t>3?Math.min(1,(G.t-3)/1.4):0,ry=G.y-22-rise*120;
      if(G.t<4.5){ctx.save();ctx.translate(G.x,ry);ctx.fillStyle='#c8c5bb';rr(-7,-18,14,28,5);ctx.fill();ctx.fillStyle='#ff9e6e';ctx.beginPath();ctx.moveTo(-7,10);ctx.lineTo(-13,18);ctx.lineTo(-7,15);ctx.moveTo(7,10);ctx.lineTo(13,18);ctx.lineTo(7,15);ctx.fill();ctx.fillStyle='#9ec8ff';ctx.beginPath();ctx.arc(0,-6,4,0,7);ctx.fill();
        if(rise>0){ctx.fillStyle='#ffcf9e';for(let k=0;k<5;k++){ctx.globalAlpha=.6*Math.random();ctx.beginPath();ctx.arc(rand(-5,5),18+rand(0,16),rand(2,5),0,7);ctx.fill();}ctx.globalAlpha=1;}ctx.restore();}
      else{ctx.fillStyle='rgba(70,70,70,'+clamp(1-(G.t-4.5)*0.8,0,1)+')';for(let k=0;k<12;k++){ctx.beginPath();ctx.arc(G.x+rand(-44,44),G.y-70+rand(-30,30),rand(4,11),0,7);ctx.fill();}}}}
  function drawProps(){
    blips.forEach(a=>{if(a.iact&&a.iact.T==='seesaw'&&a.iact.role==='a'&&a.it>1.4){const o=a.iact.pt,I=a.iact;ctx.strokeStyle='#8a8a82';ctx.lineWidth=6;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y+6-a.hop);ctx.lineTo(o.x,o.y+6-o.hop);ctx.stroke();const fx=I.cx;ctx.fillStyle='#5f5e5a';ctx.beginPath();ctx.moveTo(fx-13,I.cy+20);ctx.lineTo(fx+13,I.cy+20);ctx.lineTo(fx,I.cy+2);ctx.closePath();ctx.fill();}});
    blips.forEach(a=>{if(a.iact&&a.iact.T==='tugofwar'&&a.iact.role==='a'&&a.it>1.5){const o=a.iact.pt,mx2=(a.x+o.x)/2,my2=(a.y+o.y)/2-22;ctx.strokeStyle='#a8763e';ctx.lineWidth=3.5;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x+13,a.y-22);ctx.quadraticCurveTo(mx2,my2+10,o.x-13,o.y-22);ctx.stroke();ctx.fillStyle='#c0392b';ctx.beginPath();ctx.arc(mx2,my2+5,3.2,0,7);ctx.fill();}});

  }
  let mx=-999,my=-999,pmx=0,pmy=0,mvx=0,mvy=0,grabbed=null,down=false,downX=0,downY=0,downT=0,moved=false;
  function ptr(e){const r=cv.getBoundingClientRect();const p=e.touches?e.touches[0]:e;mx=p.clientX-r.left;my=p.clientY-r.top;}
  function nearestBlip(R){let best=null,bd=R;blips.forEach(b=>{const d=Math.hypot(mx-b.x,my-(b.y-24));if(d<bd){bd=d;best=b;}});return best;}
  const onMove=e=>{ptr(e);if(down&&Math.hypot(mx-downX,my-downY)>6)moved=true;};addEventListener('pointermove',onMove,{passive:true});
  const onBlur=()=>{if(!down)mx=my=-999;};addEventListener('blur',onBlur);
  const blocked=el=>el&&el.closest&&el.closest('a,button,input,textarea,select,label,[role=\"button\"],.ab-exprow,.ab-btn,.hpa-card');
  const onDown=e=>{if(ACT!=='life'&&ACT!=='idle')return;const el=document.elementFromPoint(e.clientX,e.clientY);if(blocked(el))return;ptr(e);
    const bal=blips.find(b=>b.item==='balloon'&&Math.hypot(mx-(b.x+4),my-(b.y-90-b.hop))<24);
    if(bal){down=true;downX=mx;downY=my;downT=t;moved=false;bal.item=null;bal.act='sad';bal.actT=7;bal.needBalloon=true;bal.bubble='sob';bal.iact=null;bal.exp='surprise';popfx(bal.x+4,bal.y-90-bal.hop,bal.acc);return;}
    const b=nearestBlip(38);if(b){down=true;downX=mx;downY=my;downT=t;moved=false;grabbed=b;b.held=true;b.rescued=(b.act==='cry'||b.act==='trip'||b.fallen>0.3);b.iact=null;b.fallen=0;b.item=b.item==='balloon'?null:b.item;if(e.preventDefault)e.preventDefault();}};
  addEventListener('pointerdown',onDown);
  const onUp=()=>{if(grabbed){grabbed.held=false;const gentle=Math.hypot(mvx,mvy)<7;
    if(!moved&&t-downT<0.3){if(grabbed.paintMarks.length){grabbed.paintMarks=[];grabbed.act='thanks';grabbed.actT=1.6;spawnHeart(grabbed.x,grabbed.y-50,mx,my);}else{grabbed.act='tapped';grabbed.actT=1.4;}}
    else if(gentle||grabbed.rescued){grabbed.act='thanks';grabbed.actT=1.6;spawnHeart(grabbed.x,grabbed.y-50,mx,my);}
    else{grabbed.act='dropped';grabbed.actT=1.8;grabbed.dizzy=1.4;grabbed.squash=1;}
    grabbed.cool=2;grabbed.rescued=false;grabbed=null;}down=false;};
  addEventListener('pointerup',onUp);

  let last=performance.now(),directorT=0,props=[];
  function initProps(){props=[];for(let i=0;i<3;i++)props.push({type:'tool',x:rand(W*0.15,W*0.85),y:rand(H*0.2,H*0.8),taken:false});}
  let ACT='idle',actT=0,SPAWN={x:70,y:600},rocket=null,sudo=null,soot=0,badge={s:0,d:0};
  const capEl=null;
  const CAP={spawn:'booting the crew',life:'a day in the life',build:'assembling the stack',magic:'\u2026and then, a wizard',reveal:'ship what\u2019s next',awe:'\u2026woah.',idle:''};
  function startFilm(){ACT='spawn';actT=0;rocket=null;sudo=null;soot=0;badge.s=0;badge.d=0;
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){ACT='idle';badge.s=1;badge.d=1;blips.forEach(b=>{b.born=1;b.x=rand(W*0.15,W*0.85);b.y=rand(H*0.3,H*0.78);});return;}
    blips.forEach((b,i)=>{b.x=SPAWN.x;b.y=SPAWN.y;b.born=0;b.spawnDelay=i*0.3;b.htx=rand(W*0.15,W*0.9);b.hty=rand(H*0.28,H*0.82);b.iact=null;b.group=false;b.item=null;b.fallen=0;b.tileIdx=null;b.act='wander';b.spinning=false;b.spinAcc=0;b.nextSpin=rand(2.5,6);});}
  const TOOLS=['Python','PyTorch','TF','FAISS','Docker','AWS','Postgres','MCP','Graph'];
  function startBuild(){ACT='build';actT=0;const cx=stageC.x,cy=stageC.y;const ss=[[0,-86],[0,-58],[0,-30],[0,-2],[-26,-2],[26,-2],[-22,26],[22,26],[0,26]];
    rocket={cx,cy,gone:false,tiles:ss.map((s,k)=>({x:rand(W*0.18,W*0.82),y:rand(H*0.22,H*0.8),sx:cx+s[0],sy:cy+s[1],placed:false,carried:false,label:TOOLS[k%TOOLS.length],fumble:0}))};
    blips.forEach((b,i)=>{b.iact=null;b.group=false;b.item=null;b.fallen=0;b.tileIdx=i<rocket.tiles.length?i:null;});}
  function startMagic(){ACT='magic';actT=0;soot=0;sudo=mk({name:'Sudo',acc:'#c9a9ff',sig:'none'},99);sudo.wizard=true;sudo.born=1;sudo.x=-40;sudo.y=rocket.cy+30;sudo.exp='happy';}
  function runMagic(dt){const cx=rocket.cx,cy=rocket.cy;
    if(actT<3.2){approach(sudo,cx-72,cy+18,24);sudo.exp='happy';sudo.bubble=actT>1.8?'star':'';}
    else if(actT<4.7){sudo.armRaise=lerp(sudo.armRaise,1,0.09);sudo.exp='happy';sudo.bubble='star';}
    else if(actT<5.0){if(soot<0.1){soot=1;flash=0.7;flashX=cx;flashY=cy;for(let k=0;k<18;k++)pops.push({x:cx+rand(-34,34),y:cy+rand(-44,30),c:'#c9a9ff',life:0.6});}rocket.gone=true;sudo.exp='surprise';sudo.sootFace=true;}
    else{sudo.armRaise=lerp(sudo.armRaise,0,0.1);sudo.exp='sad';sudo.bubble='';approach(sudo,cx-100,cy+34,12);}
    if(actT>7.4)startReveal();}
  function startReveal(){ACT='reveal';actT=0;rocket=null;}
  function runFilm(dt){actT+=dt;
    if(ACT==='spawn'){if(actT>5.5&&blips.every(b=>b.born>=0.99)){ACT=film?'life':'idle';actT=0;}}
    else if(ACT==='life'){if(actT>13)startBuild();}
    else if(ACT==='build'){if((rocket&&rocket.tiles.every(tl=>tl.placed))||actT>26)startMagic();}
    else if(ACT==='magic'){if(sudo)runMagic(dt);else startReveal();}
    else if(ACT==='reveal'){badge.s=lerp(badge.s,1.0,0.045);if(badge.s>0.5)badge.d=lerp(badge.d,1,0.05);if(actT>6.5){ACT='awe';actT=0;}}
    else if(ACT==='awe'){badge.s=lerp(badge.s,1,0.06);if(actT>1.8)morph=lerp(morph,1,0.07);if(actT>4){ACT='idle';actT=0;morph=1;blips.forEach(b=>{b.tileIdx=null;b.act='wander';newSolo(b);});}}
    else if(ACT==='idle'){morph=1;}
    if(soot>0)soot=Math.max(0,soot-dt*0.4);
    if(capEl)capEl.textContent=CAP[ACT]||'';}
  function cineUpdate(b,dt){
    if(ACT==='spawn'){if(actT>b.spawnDelay){b.born=Math.min(1,b.born+dt*0.9);approach(b,b.htx,b.hty,26);b.exp='happy';}return;}
    b.born=1;
    if(ACT==='build'&&rocket){if(b.tileIdx!=null){const tl=rocket.tiles[b.tileIdx];
        if(tl.placed){b.exp='happy';b.bubble=Math.random()<0.01?'star':'';approach(b,rocket.cx+(b.i%2?-1:1)*100,rocket.cy+86,22);}
        else if(!tl.carried){if(tl.fumble>0)tl.fumble-=dt;const d=approach(b,tl.x,tl.y,30);b.exp=tl.fumble>0?'surprise':'neutral';if(d<22&&tl.fumble<=0)tl.carried=true;}
        else{tl.x=lerp(tl.x,b.x,0.35);tl.y=lerp(tl.y,b.y-38,0.35);const d=approach(b,tl.sx,tl.sy+50,22);b.exp='strain';b.armRaise=0.85;b.sweat=1;b.crouch=0.25;
          if(Math.random()<0.0045){tl.carried=false;tl.fumble=2.0;tl.x=b.x+rand(-30,30);tl.y=b.y+20;b.exp='surprise';b.bubble='excl';b.armRaise=0;b.sweat=0;}
          if(d<26){tl.placed=true;tl.x=tl.sx;tl.y=tl.sy;b.exp='happy';b.bubble='star';b.sweat=0;b.crouch=0;}}
      }else{approach(b,rocket.cx+(b.i%2?-1:1)*120,rocket.cy+86,20);b.exp='happy';}return;}
    if(ACT==='magic'&&rocket){const a=(b.i/blips.length)*6.28;approach(b,rocket.cx+Math.cos(a)*215,rocket.cy+50+Math.sin(a)*72,34);b.yaw=lerp(b.yaw,clamp((rocket.cx-b.x)*0.01,-0.7,0.7),0.15);b.exp=soot>0.3?'surprise':'neutral';b.bubble=soot>0.4?'excl':'';return;}
    if(ACT==='reveal'){const bx=stageC.x,by=stageC.y;approach(b,bx+(b.i-blips.length/2)*40,by+158,22);b.exp='surprise';b.yaw=lerp(b.yaw,0,0.12);b.bubble=Math.random()<0.02?'excl':'';return;}
    if(ACT==='awe'){const bx=stageC.x,by=stageC.y;b.vx*=0.5;b.vy*=0.5;b.x+=b.vx;b.y+=b.vy;b.yaw=lerp(b.yaw,0,0.14);
      if(actT<1.9){b.exp='surprise';b.bubble='excl';b.hop=0;}
      else{b.exp='happy';b.hop=Math.abs(Math.sin(t*4.5+b.i))*5;b.armRaise=0.4+0.4*Math.sin(t*6+b.i);b.bubble=(b.i%2?'star':'heart');if(Math.random()<0.025)spawnHeart(b.x,b.y-40,bx,by);}
      return;}
  }
  // simplified, recognizable tech-stack logos rendered on a uniform tile
  function drawLogo(label,x,y){ctx.save();ctx.translate(x,y);
    const g=ctx.createLinearGradient(0,-17,0,17);g.addColorStop(0,'#20242e');g.addColorStop(1,'#15181f');ctx.fillStyle=g;rr(-17,-17,34,34,7);ctx.fill();
    ctx.strokeStyle='#363d4a';ctx.lineWidth=1.3;rr(-17,-17,34,34,7);ctx.stroke();ctx.lineCap='round';ctx.lineJoin='round';
    if(label==='Python'){ctx.fillStyle='#4B8BBE';rr(-9,-10,18,10,5);ctx.fill();ctx.fillStyle='#15181f';rr(-9,-10,9,10,5);ctx.fill();ctx.fillStyle='#FFD43B';rr(-9,0,18,10,5);ctx.fill();ctx.fillStyle='#15181f';rr(0,0,9,10,5);ctx.fill();ctx.fillStyle='#FFD43B';ctx.beginPath();ctx.arc(-5,-6,1.3,0,7);ctx.fill();ctx.fillStyle='#4B8BBE';ctx.beginPath();ctx.arc(5,6,1.3,0,7);ctx.fill();}
    else if(label==='PyTorch'){ctx.strokeStyle='#EE4C2C';ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(0,2,7.5,0.6,Math.PI*2.2);ctx.stroke();ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(4,-6);ctx.stroke();ctx.fillStyle='#EE4C2C';ctx.beginPath();ctx.arc(3.5,-4.5,1.7,0,7);ctx.fill();}
    else if(label==='TF'){ctx.fillStyle='#FF6F00';ctx.font='900 15px "JetBrains Mono",monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('TF',0,1);}
    else if(label==='FAISS'){ctx.fillStyle='#4267B2';ctx.beginPath();ctx.arc(0,0,10,0,7);ctx.fill();ctx.fillStyle='#ece9e1';ctx.font='900 11px "JetBrains Mono",monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('Fa',0,1);}
    else if(label==='Docker'){ctx.fillStyle='#2496ED';[[-7,-2],[-2,-2],[3,-2],[-2,-7]].forEach(p=>{rr(p[0]-2,p[1]-2,4,3.6,0.6);ctx.fill();});ctx.beginPath();ctx.moveTo(-12,3);ctx.lineTo(11,3);ctx.quadraticCurveTo(13,4,11.5,7.5);ctx.quadraticCurveTo(8,11,1,11);ctx.lineTo(-7,11);ctx.quadraticCurveTo(-12,10,-12,3);ctx.closePath();ctx.fill();ctx.fillStyle='#bfe3ff';ctx.beginPath();ctx.moveTo(11,1.5);ctx.quadraticCurveTo(15,0,16,3);ctx.quadraticCurveTo(13,3.5,11,3);ctx.closePath();ctx.fill();}
    else if(label==='AWS'){ctx.fillStyle='#ece9e1';ctx.font='900 9px "JetBrains Mono",monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('aws',0,-2);ctx.strokeStyle='#FF9900';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(-8,7);ctx.quadraticCurveTo(0,12,8,7);ctx.stroke();ctx.beginPath();ctx.moveTo(6,5.5);ctx.lineTo(8.5,7);ctx.lineTo(6.5,9);ctx.stroke();}
    else if(label==='Postgres'){ctx.fillStyle='#336791';ctx.beginPath();ctx.arc(0,0,10,0,7);ctx.fill();ctx.fillStyle='#ece9e1';ctx.font='900 8px "JetBrains Mono",monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('Pg',0,1);}
    else if(label==='MCP'){ctx.fillStyle='#c9a9ff';ctx.font='900 9px "JetBrains Mono",monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('MCP',0,1);}
    else if(label==='Graph'){ctx.strokeStyle='#5dcaa5';ctx.fillStyle='#5dcaa5';ctx.lineWidth=1.6;const ns=[[-7,-6],[7,-5],[-2,7],[7,6]];ctx.beginPath();ctx.moveTo(ns[0][0],ns[0][1]);ctx.lineTo(ns[2][0],ns[2][1]);ctx.lineTo(ns[1][0],ns[1][1]);ctx.lineTo(ns[3][0],ns[3][1]);ctx.stroke();ns.forEach(n=>{ctx.beginPath();ctx.arc(n[0],n[1],2.4,0,7);ctx.fill();});}
    else{ctx.fillStyle='#cfe0ff';ctx.font='7px "JetBrains Mono",monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,0,1);}
    ctx.restore();}

  // minimal card that rises from the puff, then crossfades into the real DOM Developer Pass (alpha = 1-morph)
  function drawBadge(cx,cy,s){if(s<=0.01)return;const e=clamp(s,0,1.06);const cw=stageC.w*0.98,ch=stageC.h*0.98,L=-cw/2,T=-ch/2;
    ctx.save();ctx.globalAlpha=clamp(1-morph,0,1);ctx.translate(cx,cy+Math.sin(t*1.1)*3);ctx.scale(e,e);
    ctx.shadowColor='rgba(0,0,0,0.85)';ctx.shadowBlur=46;ctx.shadowOffsetY=28;
    const g=ctx.createLinearGradient(0,T,0,T+ch);g.addColorStop(0,'#1a1a1e');g.addColorStop(.55,'#0e0e11');g.addColorStop(1,'#08080a');ctx.fillStyle=g;rr(L,T,cw,ch,16);ctx.fill();
    ctx.shadowColor='transparent';ctx.shadowBlur=0;ctx.shadowOffsetY=0;
    ctx.strokeStyle='rgba(236,233,225,.18)';ctx.lineWidth=1.4;rr(L,T,cw,ch,16);ctx.stroke();
    const fg=ctx.createLinearGradient(L,0,L+cw,0);['#7d7d75','#ece9e1','#9aa0a6','#ece9e1','#7d7d75'].forEach((c,i)=>fg.addColorStop(i/4,c));ctx.fillStyle=fg;ctx.globalAlpha*=0.8;rr(L,T,cw,5,2.5);ctx.fill();ctx.globalAlpha=clamp(1-morph,0,1);
    const gxp=L+cw*(0.3+0.4*Math.sin(t*0.5)),gl=ctx.createRadialGradient(gxp,T+cw*0.3,0,gxp,T+cw*0.3,cw*1.5);gl.addColorStop(0,'rgba(255,255,255,.12)');gl.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gl;rr(L,T,cw,ch,16);ctx.fill();
    ctx.restore();}
  function drawFilmBack(){
    if(ACT==='spawn'){ctx.fillStyle=(Math.floor(t*2)%2)?'#2a2a26':'#ece9e1';ctx.fillRect(SPAWN.x-3,SPAWN.y-18,12,18);}
    if(rocket&&!rocket.gone){rocket.tiles.forEach(tl=>drawLogo(tl.label,tl.x,tl.y));const placed=rocket.tiles.filter(tl=>tl.placed).length;
      if(placed>=6){const cx=rocket.cx,cy=rocket.cy;ctx.fillStyle='#c8c5bb';ctx.beginPath();ctx.moveTo(cx-16,cy-92);ctx.lineTo(cx+16,cy-92);ctx.lineTo(cx,cy-120);ctx.closePath();ctx.fill();ctx.fillStyle='#ff9e6e';ctx.beginPath();ctx.moveTo(cx-26,cy+36);ctx.lineTo(cx-42,cy+52);ctx.lineTo(cx-26,cy+50);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(cx+26,cy+36);ctx.lineTo(cx+42,cy+52);ctx.lineTo(cx+26,cy+50);ctx.closePath();ctx.fill();}}
    if(soot>0){const cx=W/2,cy=H*0.5;ctx.fillStyle='rgba(80,80,80,'+(soot*0.55)+')';for(let k=0;k<12;k++){ctx.beginPath();ctx.arc(cx+rand(-52,52),cy+rand(-52,30),rand(6,16),0,7);ctx.fill();}}
    if(ACT==='reveal'||ACT==='awe')drawBadge(stageC.x,stageC.y,badge.s);}

  function loop(now){if(stopped)return;raf=requestAnimationFrame(loop);if(document.hidden||paused){last=now;return;}if(now-last<22)return;const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;_dt=dt;
    mvx=mx-pmx;mvy=my-pmy;pmx=mx;pmy=my;flash=Math.max(0,flash-dt);if(ACT!=='idle'&&t-rectT>0.18){stageC=passCenter();rectT=t;}runFilm(dt);if(morph!==lastReveal){setPassReveal(morph);lastReveal=morph;}
    ctx.clearRect(0,0,W,H);
    paints.forEach(paintFx);
    peels=peels.filter(p=>(p.life-=dt)>0);peels.forEach(p=>peelFx(p.x,p.y));
    pops=pops.filter(p=>(p.life-=dt)>0);pops.forEach(p=>{const k=(0.45-p.life)/0.45,r=8+k*20;ctx.globalAlpha=1-k;ctx.strokeStyle=p.c;ctx.lineWidth=2.5;ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.stroke();for(let q=0;q<6;q++){const a=q*1.05;ctx.beginPath();ctx.moveTo(p.x+Math.cos(a)*r,p.y+Math.sin(a)*r);ctx.lineTo(p.x+Math.cos(a)*(r+5),p.y+Math.sin(a)*(r+5));ctx.stroke();}ctx.globalAlpha=1;});
    directorT-=dt;if(directorT<=0){directorT=rand(2.2,4.2);if((ACT==='life'||ACT==='idle')&&Math.random()<0.7)startInter();}
    if(gscene){gscene.t+=dt;if(gscene.t>gscene.dur){gscene.parts.forEach(pp=>{pp.group=false;pp.cool=rand(2,4);pp.act='wander';newSolo(pp);});gscene=null;}}
    const hovered=nearestBlip(70);
    blips.forEach(b=>{
      if(ACT!=='life'&&ACT!=='idle'){cineUpdate(b,dt);b.x=clamp(b.x,30,W-30);b.y=clamp(b.y,82,H-36);face(b);return;}
      b.cool-=dt;b.tripCD-=dt;b.notice=lerp(b.notice,(b===hovered&&!b.held)?1:0,0.2);if(b.paintMarks.length&&Math.random()<0.003)b.paintMarks.shift();
      resetPose(b);b.stars=Math.max(0,b.stars-dt);if(!['cry','console','trip'].includes(b.act)&&!b.iact)b.bump=lerp(b.bump,0,0.02);
      if(b.group){runGroup(b,dt);}
      else if(b.held){b.x=lerp(b.x,mx,0.5);b.y=lerp(b.y,my+30,0.5);b.exp=b.rescued?'surprise':'scared';b.bubble='excl';b.armRaise=1;b.yaw=lerp(b.yaw,0,0.2);}
      else if(b.act==='dropped'){b.actT-=dt;b.squash=lerp(b.squash,0,0.18);b.dizzy-=dt;b.exp=b.dizzy>0?'dizzy':'surprise';b.yaw=Math.sin(t*8)*0.2;b.bubble=b.dizzy>0.6?'q':'';if(b.actT<=0)newSolo(b);}
      else if(b.act==='tapped'){b.actT-=dt;b.exp='happy';b.hop=Math.abs(Math.sin(t*10))*7;b.armWave=1;b.bubble='music';if(b.actT<=0)newSolo(b);}
      else if(b.act==='thanks'){b.actT-=dt;b.exp='happy';b.armRaise=0.7;b.bubble='heart';b.hop=Math.abs(Math.sin(t*5))*4;if(b.actT<=0)newSolo(b);}
      else if(b.act==='trip'){b.actT-=dt;b.fallen=b.actT>1.0?1:lerp(b.fallen,0,0.18);b.exp=b.actT>0.6?'dizzy':'surprise';b.bubble=b.actT>1.2?'excl':'';b.bump=Math.max(b.bump,0.45);if(b.actT<=0){b.fallen=0;newSolo(b);}}
      else if(b.act==='cry'||b.act==='scared'||b.act==='sad'){b.actT-=dt;solo(b,dt);if(b.actT<=0)newSolo(b);}
      else if(b.iact){runInter(b,dt);}
      else{
        if(b.tripCD<=0&&Math.hypot(b.vx,b.vy)>0.2){const bp=peels.find(p=>Math.hypot(b.x-p.x,b.y-p.y)<20);if(bp){b.act='trip';b.actT=1.8;b.fallen=1;b.fallSide=b.vx>0?1:-1;b.vx*=2;b.tripCD=6;b.bubble='excl';peels.splice(peels.indexOf(bp),1);}}
        if(b.notice>0.5&&Math.hypot(b.vx,b.vy)<0.3){b.yaw=lerp(b.yaw,clamp((mx-b.x)*0.01,-0.7,0.7),0.2);if(Math.random()<0.012){b.armWave=1;b.exp='happy';b.bubble='excl';}}
        b.actT-=dt;if(b.actT<=0){endSolo(b);newSolo(b);}
        solo(b,dt);
      }
      if(grabbed&&b!==grabbed&&!b.held&&!b.iact&&!['nap','cry'].includes(b.act)){const d=Math.hypot(b.x-grabbed.x,b.y-grabbed.y);if(d<240){b.yaw=lerp(b.yaw,clamp((grabbed.x-b.x)*0.01,-0.7,0.7),0.15);if(Math.random()<0.02)b.bubble='q';}}
      face(b);
    });
    for(let i=0;i<blips.length;i++)for(let j=i+1;j<blips.length;j++){const a=blips[i],b=blips[j];if(a.held||b.held)continue;if(a.iact&&a.iact.pt===b)continue;const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<56&&d>0.1){const f=(56-d)*0.04;a.x-=dx/d*f;a.y-=dy/d*f;b.x+=dx/d*f;b.y+=dy/d*f;}}
    hearts=hearts.filter(h=>h.life>0);hearts.forEach(h=>{h.life-=dt;h.x=lerp(h.x,h.tx,0.04);h.y=lerp(h.y,h.ty,0.04)-dt*10;heartP(h.x,h.y,clamp(h.life,0,1)*1.4,clamp(h.life,0,1));});
    blips.forEach(b=>{b.x=clamp(b.x,30,W-30);b.y=clamp(b.y,82,H-36);});drawProps();if(gscene)drawScene();drawFilmBack();blips.slice().sort((a,bb)=>a.y-bb.y).forEach(drawBot);if(sudo&&(ACT==='magic'||ACT==='reveal'))drawBot(sudo);
    if(flash>0){const g=ctx.createRadialGradient(flashX,flashY,0,flashX,flashY,70);g.addColorStop(0,'rgba(255,255,255,'+(flash*1.4)+')');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(flashX,flashY,70,0,7);ctx.fill();}
    requestAnimationFrame;
  }
  const onResize=()=>{resize();};
  resize();init();initProps();addEventListener('resize',onResize);raf=requestAnimationFrame(loop);
  const api={setPaused(v){paused=!!v;},destroy(){stopped=true;cancelAnimationFrame(raf);removeEventListener('resize',onResize);removeEventListener('pointermove',onMove);removeEventListener('pointerdown',onDown);removeEventListener('pointerup',onUp);removeEventListener('blur',onBlur);setPassReveal(1);if(typeof window!=='undefined'&&window.__blipsDestroy===api.destroy)window.__blipsDestroy=null;}};
  if(typeof window!=='undefined')window.__blipsDestroy=api.destroy;
  return api;

}
