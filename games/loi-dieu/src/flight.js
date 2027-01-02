'use strict';
(()=>{
const $=id=>document.getElementById(id),screen=$('space'),shell=$('shell'),pi=Math.PI,tau=pi*2,W=400;
let g=screen.getContext('2d',{alpha:false}),H=800,ratio=1,last=0,clock=0;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),rnd=(a,b)=>a+(b-a)*Math.random(),pick=a=>a[Math.floor(rnd(0,a.length))],dist=(x,y,u,v)=>(x-u)**2+(y-v)**2;
const read=(k,d=0)=>{try{let v=localStorage.getItem('ld1.'+k);return v===null?d:Number(v)||0}catch{return d}},save=(k,v)=>{try{localStorage.setItem('ld1.'+k,v)}catch{}};
let quiet=!!read('mute'),eco=!!read('eco',matchMedia('(prefers-reduced-motion:reduce)').matches?1:0),loop=false,phase='home',audio,noise;
function powerAudio(){
 if(quiet)return;
 try{
  if(!audio){audio=new(window.AudioContext||window.webkitAudioContext)();noise=audio.createBuffer(1,audio.sampleRate*.7,audio.sampleRate);const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=rnd(-1,1)}
  if(audio.state==='suspended')audio.resume().catch(()=>{});
 }catch{}
}
// Non-musical synthesized engine, cannon, impact and electrical noises.
function sfx(id){
 if(!audio||quiet||audio.state!=='running')return;
 const [from,to,len,vol,type]=({shot:[1100,170,.075,.023,'triangle'],boom:[1500,80,.32,.21],hurt:[540,34,.34,.29],shield:[100,1380,.24,.055,'sine'],bolt:[9000,280,.46,.24],nova:[540,36,.66,.09,'sawtooth'],jet:[230,4100,.65,.09],pick:[460,1640,.12,.04,'sine']})[id];
 const t=audio.currentTime,amp=audio.createGain(),src=type?audio.createOscillator():audio.createBufferSource(),node=type?src:audio.createBiquadFilter();
 if(type)src.type=type;else{src.buffer=noise;src.connect(node);node.type='lowpass'}
 node.frequency.setValueAtTime(from,t);node.frequency.exponentialRampToValueAtTime(to,t+len);
 amp.gain.setValueAtTime(.0001,t);amp.gain.linearRampToValueAtTime(vol,t+.008);amp.gain.exponentialRampToValueAtTime(.0001,t+len);
 node.connect(amp);amp.connect(audio.destination);src.start(t);src.stop(t+len+.01);
}
function sprite(w,h,draw,d=2){
 const c=document.createElement('canvas');c.width=w*d;c.height=h*d;const old=g;g=c.getContext('2d');g.scale(d,d);g.translate(w/2,h/2);draw();g=old;c.w=w;c.h=h;return c
}
function stamp(c,x,y,s=1){g.drawImage(c,x-s*c.w/2,y-s*c.h/2,c.w*s,c.h*s)}
function shade(x1,y1,x2,y2,colors){let a=g.createLinearGradient(x1,y1,x2,y2);colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a}
function disc(x,y,r,fill,stroke,l=1){g.beginPath();g.arc(x,y,r,0,tau);if(fill){g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=l;g.stroke()}}
function path(arr,fill,stroke,l=1){g.beginPath();g.moveTo(arr[0],arr[1]);for(let i=2;i<arr.length;i+=2)g.lineTo(arr[i],arr[i+1]);if(fill){g.closePath();g.fillStyle=fill;g.fill()}if(stroke){g.strokeStyle=stroke;g.lineWidth=l;g.stroke()}}
function glow(x,y,r,colors){const f=g.createRadialGradient(x,y,0,x,y,r);colors.forEach(([pos,c])=>f.addColorStop(pos,c));disc(x,y,r,f)}
const cyan='#52edff',red='#ff3d64',amber='#ffad43',lilac='#c170ff',aqua='#66ffbe',lights={};
for(let c of [cyan,red,amber,lilac,aqua,'#fff2bd','#6380ff']){
 lights[c]=sprite(96,96,()=>glow(0,0,47,[[0,'#fff'],[.085,c],[.24,c+'88'],[.56,c+'27'],[1,c+'00']]),1);
}
function light(x,y,r,c){stamp(lights[c]||lights[cyan],x,y,r/48)}
const ship=sprite(86,105,()=>{
 const rim='#112050',steel=shade(0,-20,10,33,['#fbfdff','#9dc0f2','#395dae','#122052']);
 for(let side of [-1,1]){
  g.save();g.scale(side,1);
  path([3,-18,14,-8,38,17,39,23,23,21,10,17,3,24],steel,rim,1.4);
  path([7,-11,19,3,35,17,28,16,12,10],'#152d78');path([10,-9,32,15,26,11,14,0],cyan);
  path([22,8,36,16,39,22,34,19],amber);path([14,4,23,13,14,11],'#ecfbff');
  path([17,4,18,-10,20,-7,20,14,17,15],'#244f98','#10214e',.8);path([18,-8,19,-9,19,9,18,10],'#fff');
  path([5,5,14,10,18,32,10,26,5,22],steel,rim);path([11,14,16,28,10,23],'#2e6ff7');
  path([2,-11,10,-16,13,-2,10,26,4,29,1,17],shade(3,0,13,0,['#0c153b','#badaff','#28447a']),rim);
  path([4,1,10,-8,11,6,7,12],'#e5eeff');path([4,24,11,23,10,29,4,29],'#15264b');
  path([4,28,10,28],null,cyan,2.8);path([7,-17,11,-6,11,-1],'#ff7210');g.restore();
 }
 path([0,-44,6,-17,6,10,0,23,-6,10,-6,-17],shade(-6,0,6,0,['#4561a6','#ddefff','#fff','#7893bd','#274681']),rim,1.2);
 path([0,-41,1,-21,-1,-21],'#ffcc74');path([0,-20,4,-10,4,0,0,5,-4,0,-4,-10],shade(0,-20,0,3,['#fff58c','#ff9c19','#c8430b','#2c1734']),rim,1.4);
 path([-2,-8,-.5,-16,0,-13,0,-4],'#fff7c8');disc(0,10,3,'#2c63a1',cyan);disc(0,10,1.8,'white');
},3);
function makeFoe(type){
 const tank=type===2,elite=type===3,col=[red,lilac,amber,cyan][type],dark=['#8d1238','#6619a1','#a03916','#1c4584'][type];
 return sprite(88,86,()=>{
  const metal=shade(-4,-25,6,21,['#364166','#16233d','#68829d','#333251','#11162f']),paint=shade(0,-20,12,14,[dark,'#fffeeb',col,dark]);
  for(let side of [-1,1]){
   g.save();g.scale(side,1);
   if(tank){
    path([0,-25,23,-23,34,-8,32,12,14,24,2,17],metal,col,1.5);
    path([4,-21,21,-17,31,-7,25,-3,5,-12],paint);
    for(let z=0;z<3;z++)path([19,-3+z*5,29,-5+z*5,28,-2+z*5,17,z*5],dark);
    g.fillStyle='#8ea2b2';g.fillRect(18,8,6,19);g.fillStyle=col;g.fillRect(19,23,4,4);
   }else{
    path([3,-8,18,-14,34,-29,25,-1,14,8,7,14],paint,'#320f3a',1.4);
    path([9,-4,22,-12,31,-23,20,-2,8,8],dark);
    path([5,0,15,-4,26,-14,19,4,7,11],metal);
    path([14,-2,25,-13,21,-3,12,4],col);path([16,-2,21,-7],null,'#fff2d2',1.6);
    if(type===1||elite){path([15,-5,23,-12,25,7,18,26,18,8,10,4],paint,'#161338');path([19,3,22,-5,21,10,19,16],dark)}
   }
   path([2,-16,8,-23,11,-8,10,8,5,14],metal,'#170e30',1);
   path([5,-17,8,-22,9,-15],col);g.restore()
  }
  path([0,-23,9,-7,7,11,0,25,-7,11,-9,-7],metal,'#20152d');
  path([0,-11,6,1,0,18,-6,1],paint);disc(0,2,5,'#29092b',col,2);light(0,2,19,col);disc(0,2,2.5,'#fff');
 },2)
}
const foes=[0,1,2,3].map(makeFoe);
function wing(col){
 return sprite(142,156,()=>{
  g.translate(-66,0);
  const steel=shade(0,-63,0,44,['#abc6e8','#14305d','#293960','#919fbd','#27315b','#101831']);
  const plate=shade(25,-50,60,54,[col,'#542245','#1e2e51','#501739',col]);
  path([0,-33,43,-42,72,-34,123,-70,113,-31,84,14,59,33,5,22],steel,'#0d1127',2);
  path([30,-21,79,-26,121,-63,94,-10,61,14,35,13],plate);
  path([37,-12,91,-27,117,-57,99,-23,53,-1],col);
  path([63,-12,112,-45,103,-30], '#fff6cc');
  for(let j=0;j<3;j++){
   g.save();g.translate(24+j*25,-j*10);g.rotate(.05+j*.08);
   path([0,-23,23,-16,22,20,9,64,4,22,-6,6],steel,'#14172e',2);
   path([1,3,18,-10,15,22,9,50],plate);
   path([6,14,14,6,10,40],col);
   path([1,-20,18,-15,21,-4,1,-10],col);path([2,-18,17,-13],null,'#fff',1.4);
   g.restore()
  }
  disc(28,-16,16,'#10162b','#7b8caf',3);disc(28,-16,11,'#030928',col,2);
  for(let j=0;j<6;j++){let a=j*pi/3;disc(28+13*Math.cos(a),-16+13*Math.sin(a),1,'#fff')}
  light(28,-16,26,col);disc(28,-16,4,'#fff');
 })
}
const wings=[wing(red),wing(lilac),wing(amber)];
const rock=sprite(82,84,()=>{
 const pts=[];for(let i=0;i<11;i++){let a=tau*i/11,r=rnd(27,37);pts.push(r*Math.sin(a),r*Math.cos(a))}
 path(pts,shade(0,-35,0,35,['#ffe172','#be3614','#472136','#fa5417']),'#ffb159',2);
 for(let i=0;i<11;i++){let j=i*2;path([pts[j]*.91,pts[j+1]*.91,pts[(j+2)%22]*.91,pts[(j+3)%22]*.91,2,0],pick(['#351935','#4e283b','#241835','#9d3833','#492039']))}
 path([-28,-1,-7,-9,-2,0,11,5,16,24,8,7,-9,4,-10,-5],'#ff6221');light(-6,1,14,amber);
});
const drops=[cyan,amber,aqua].map((c,k)=>sprite(44,44,()=>{
 light(0,0,23,c);g.rotate(pi/4);g.fillStyle='#091632';g.strokeStyle=c;g.lineWidth=1.5;g.fillRect(-10,-10,20,20);g.strokeRect(-10,-10,20,20);g.rotate(-pi/4);
 g.fillStyle=c;g.font='900 16px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(['S','↑','+'][k],0,.5)
}));
// Generate star clouds once, then scroll independent depth layers.
function galaxy(){
 const n=128,grid=Float32Array.from({length:n*n},()=>Math.random());
 function noise(x,y){
  let i=x|0,j=y|0,u=x-i,v=y-j;u*=u*(3-2*u);v*=v*(3-2*v);
  const z=(x,y)=>grid[(x&127)+((y&127)<<7)];
  return (z(i,j)*(1-u)+z(i+1,j)*u)*(1-v)+(z(i,j+1)*(1-u)+z(i+1,j+1)*u)*v
 }
 return sprite(320,720,()=>{
  const im=g.createImageData(320,720);
  for(let y=0;y<720;y++)for(let x=0;x<320;x++){
   let u=x/320,v=y/720,k=(y*320+x)*4,z=noise(u*3,v*7),a=.25+v*.47-u*.7+z*.27,b=u*3+z,c=v*6+z*2;
   let m=0,amp=.54;for(let o=0;o<6;o++){m+=noise(b,c)*amp;amp*=.53;b*=2.1;c*=2.1}
   let f=clamp(1.13-3.2*Math.abs(a-.27)),t=clamp(.5+.65*Math.cos(8*v-2*u)),q=f*f*Math.pow(m,3)*1.95;
   im.data[k]=5+q*(20+114*t)+7*z;im.data[k+1]=9+q*(56-24*t)+9*m;im.data[k+2]=27+q*140+26*m;im.data[k+3]=255
  }
  g.putImageData(im,0,0)
 },1)
}
const nebula=galaxy();
function planet(){
 return sprite(520,410,()=>{
  g.rotate(-.34);
  const bands=(a,b)=>{for(let j=0;j<78;j++){let t=rnd(148,258);g.lineWidth=rnd(.3,2);g.strokeStyle=pick(['#bee5ff42','#a1aeff32','#ff9a773a','#987fed55']);g.beginPath();g.ellipse(0,0,t,t*.20,0,a,b);g.stroke()}};
  glow(0,0,196,[[0,'#ff7748'],[.55,'#f6434666'],[1,'#7721ff00']]);bands(pi,tau);
  glow(0,0,132,[[0,'#490c37'],[.84,'#f86a39'],[.885,'#ff8a4d99'],[1,'#ffbb5100']]);
  const grad=g.createRadialGradient(25,32,32,7,7,119);grad.addColorStop(0,'#090c21');grad.addColorStop(.65,'#1b1232');grad.addColorStop(.9,'#492043');grad.addColorStop(1,'#ff8641');
  disc(0,0,116,grad,'#ffb977',1.3);
  g.save();g.clip();for(let i=0;i<570;i++){let x=rnd(-125,125),y=rnd(-120,110);if(x*x+y*y<11700)continue;g.fillStyle='#ffc88840';g.fillRect(x,y,rnd(.6,3),.5)}g.restore();
  bands(0,pi);light(-72,-91,55,amber)
 },1)
}
const orb=planet();
const stars=Array.from({length:172},()=>({x:Math.random(),y:Math.random(),s:Math.random(),d:rnd(.1,1)}));
function field(dt){
 g.fillStyle='#070a1d';g.fillRect(-6,-6,W+12,H+12);
 g.drawImage(nebula,-5,-6,W+10,H+12);
 let theme=(sector-1)%3;
 g.save();g.translate(316+Math.sin(clock*.043)*33,H*.265+Math.sin(clock*.09)*39);g.rotate(.04*Math.sin(clock*.06));g.globalAlpha=theme===0?.62:.41;stamp(orb,0,0,1.0+theme*.18);g.restore();
 g.fillStyle=['#060c2833','#45148055','#21133d42'][theme];g.fillRect(-5,-5,W+10,H+10);
 for(let i=0;i<(eco?100:stars.length);i++){
  const a=stars[i];a.y=(a.y+dt*(.009+a.s**3*(warp>0?.8:.18))*(1+(boost>0?.9:0)))%1;
  let x=a.x*W+(200-p.x)*.034*a.s,y=a.y*H;
  g.globalAlpha=clamp(a.d+.23*Math.sin(clock*2+i),.14,.93);
  if(i%19===0&&!eco)light(x,y,4+a.s*4,i%2?lilac:cyan);
  g.fillStyle=i%3===0?'#f3bbff':'#c5eaff';g.fillRect(x,y,.5+a.s,1+a.s**6*(warp>0?96:boost>0?17:3))
 }
 g.globalAlpha=1
}
let p={},sector=1,age=0,score=0,streak=0,chain=0,boost=0,shield=0,charge=0,wave=0,spawnIn=0,boss=null,
 bonus=0,shake=0,flare=0,redEdge=0,delay=0,warp=0,kills=0,drag=null,key={},showTime=0,noteTime=0,ending=0,sparkClock=0;
const enemies=[],bullets=[],shots=[],sparks=[],rings=[],bolts=[],loot=[],texts=[],trails=[],attacks=[],seen=new Set();
const names=['HẮC ƯNG','TỬ TINH','NHẬT THỰC'],zones=['VÀNH ĐAI BỤI','TINH VÂN TÍM','TÂM BÃO'];
const foeCap=23;
const storeText=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
function banner(a,b,t=1.75){$('banner').firstChild.textContent=a;$('banner').lastChild.textContent=b;$('banner').style.opacity=1;showTime=t}
function note(txt,c=cyan){storeText('notice',txt);$('notice').style.color=c;$('notice').style.opacity=1;noteTime=1.65}
function label(x,y,txt,c){texts.push({x,y,txt,c,t:.8})}
function ring(x,y,r,c,life=.48){rings.push({x,y,r,c,t:life,life})}
function burst(x,y,c,n,v=148){
 for(let i=0;i<(eco?n*.42:n)&&sparks.length<(eco?95:280);i++){
  let a=rnd(0,tau),s=rnd(v*.15,v),life=rnd(.18,.6);
  sparks.push({x,y,c:i%5===0?'#fff2bd':c,dx:s*Math.cos(a),dy:s*Math.sin(a),life,t:life,size:rnd(.75,2.4)})
 }
}
function arc(x,y,X,Y,w=15){
 const arr=[x,y];for(let i=1;i<16;i++){let f=i/16;arr.push(x+(X-x)*f+rnd(-w,w),y+(Y-y)*f+rnd(-w,w))}arr.push(X,Y);return arr
}
function zap(x,y,X,Y){
 let a=arc(x,y,X,Y,12);bolts.push({a,t:.32,main:true});
 if(!eco)for(let j of [6,14,20])bolts.push({a:arc(a[j],a[j+1],a[j]+rnd(-43,43),a[j+1]+rnd(-61,61),5),t:.22});
 burst(X,Y,cyan,22);ring(X,Y,45,cyan,.28)
}
function nearest(x,y,skip){
 let aim=null,best=Infinity;
 for(let e of enemies){if(e.hp<=0||e.y<22||e.y>y||e.warn>0||e===skip)continue;let d=dist(x,y,e.x,e.y)*.1+(e.x-x)**2;if(d<best){aim=e;best=d}}
 return aim
}
function pop(e){
 if(e.dead)return;e.dead=true;e.hp=0;
 const c=e.boss?lilac:e.meteor?amber:red;
 burst(e.x,e.y,amber,e.boss?105:22,e.boss?335:172);burst(e.x,e.y,c,e.boss?70:15);
 ring(e.x,e.y,e.boss?225:53,c);ring(e.x,e.y,e.boss?150:39,amber,.29);sfx('boom');
 streak=chain>0?streak+1:1;chain=3;kills++;const gain=(e.boss?1800:e.meteor?85:100+e.type*30)*Math.min(5,1+Math.floor(streak/5));score+=gain;
 label(e.x,e.y-8,'+'+gain,streak>4?amber:'#fff');charge=Math.min(100,charge+(e.boss?45:7));
 if(!e.gift&&!e.boss&&kills%5===0&&loot.length<6)loot.push({x:e.x,y:e.y,k:kills%15===0?2:kills%10===0?0:1});
 if(e.boss){
  shake=12;flare=.28;bullets.length=0;warp=2.3;boss=null;charge=100;banner('ĐÃ HẠ '+e.name,'+'+gain+' điểm  •  +1 giáp',1.7);
  p.hp=Math.min(6,p.hp+1);p.inv=2.6;shield=Math.max(2.6,shield);
  for(let e2 of enemies)if(e2.hp>0&&!e2.gift){burst(e2.x,e2.y,red,12);e2.hp=0}
 }
}
function hit(e,dmg){
 if(e.hp<=0)return;
 e.hp-=dmg;e.hit=.073;
 if(e.hp<=0)pop(e)
}
function hurt(){
 if(phase!=='play'||p.inv>0||shield>0||warp>0)return;
 p.hp--;p.inv=1.55;streak=chain=0;redEdge=.37;shake=8;burst(p.x,p.y,amber,30);ring(p.x,p.y,66,red);sfx('hurt');
 if(p.hp<=0){p.hp=0;burst(p.x,p.y,cyan,54,285);sfx('boom');ending=.76;phase='lost';drag=null}
}
function create(type,x,y,gift=false){
 const life=[3,4,9,5][type]+Math.min(4,Math.floor((sector-1)*.6)), speed=Math.min(1.6,1+sector*.048);
 enemies.push({x,y,type,gift,r:type===2?21:16,hp:life,max:life,base:x,vel:([77,58,43,88][type]+rnd(-6,6))*speed,freq:rnd(1,2.1),amp:Math.min(x-21,W-21-x,type===1?64:23),time:0,fire:rnd(1.7,3.6),hit:0})
}
function meteor(gift){
 const x=rnd(35,W-35);
 enemies.push({x,y:-25,meteor:true,gift,warn:.85,hp:5,max:5,r:22,type:0,vel:rnd(165,245),time:0,hit:0})
}
function createBoss(){
 const t=(sector-1)%3,hp=108+sector*35;
 boss={boss:true,x:W/2,y:-61,t,r:44,time:0,hp,max:hp,hit:0,fire:2,laser:5.8,beam:0,beamX:0,round:0,name:names[t]};
 enemies.push(boss);banner(boss.name,'CẢNH BÁO  /  CHIẾN HẠM',1.45);sfx('jet')
}
function fireEnemy(x,y,angle,speed,color=red){
 if(bullets.length<110)bullets.push({x,y,vx:speed*Math.cos(angle),vy:speed*Math.sin(angle),c:color})
}
function bossBrain(e,dt){
 e.y+=dt*(Math.min(198,H*.23)-e.y)*2.35;e.x=200+Math.sin(e.time*(.65+.06*e.t))*79;
 if(e.y<90)return;
 if(e.time>5&&e.time>(e.nextRaid||0)&&enemies.length<foeCap-3){
  e.nextRaid=e.time+Math.max(5,9-sector*.7);
  for(let side of [-1,1])create(e.t?1:0,200+side*154,-18);
  if(e.t===2)meteor(false)
 }
 e.laser-=dt;
 if(e.beam>0){
  e.beam=Math.max(0,e.beam-dt);
  if(e.beam>0&&e.beam<.59&&Math.abs(p.x-e.beamX)<16&&p.y>e.y)hurt();
  return
 }
 if(e.laser<=0){e.beam=1.86;e.beamX=p.x;e.laser=6.7;return}
 e.fire-=dt;
 if(e.fire<0){
  let speed=Math.min(238,118+sector*15),aim=Math.atan2(p.y-e.y,p.x-e.x);
  if(e.round++%2===0){
   for(let i=-3-e.t;i<=3+e.t;i++)fireEnemy(e.x,e.y+32,Math.PI/2+i*.275+Math.sin(e.time)*.21,speed* .86,e.t===1?lilac:red)
  }else for(let s of [-1,1])for(let i=-1;i<=1;i++)fireEnemy(e.x+s*54,e.y+19,aim+i*.21,speed,amber);
  e.fire=clamp(1.45-sector*.095-(e.hp/e.max<.38?.21:0),.65,1.5)
 }
}
function level(dt){
 if(warp>0){
  warp-=dt;
  if(warp<=0){
   if(sector>=3&&!loop){finish(true);return}
   sector++;wave=0;spawnIn=1.4;banner('KHU '+String(sector).padStart(2,'0'),zones[(sector-1)%3]);sfx('jet');
  }return
 }
 if(!boss&&(spawnIn-=dt)<=0){
  if(wave>=6+Math.min(3,sector-1)){createBoss();return}
  const n=3+(wave+sector)%3;let shape=wave%3;
  if(enemies.length<=foeCap-n){
   for(let i=0;i<n;i++){
    let k=wave===0?0:(i===Math.floor(n/2)&&wave%2===1?2:shape===1?1:(i+wave)%2);
    create(k,47+(W-94)*i/(n-1),-24-(shape===0?Math.abs(i-(n-1)/2)*34:shape===1?i*36:(i%2)*52))
   }
   if(sector>1&&wave%3===2&&enemies.length<foeCap)meteor(false);
   wave++;spawnIn=clamp(3.6-sector*.14,2.35,3.45)
  }
 }
}
function lightning(){
 let e=nearest(p.x,H+15),x=p.x,y=p.y-16;sfx('bolt');flare=.11;
 if(!e){zap(x,y,W/2,6);ring(p.x,p.y,128,cyan);bullets.length=0;shield=Math.max(shield,1.5);return}
 const struck=new Set();for(let i=0;e&&i<4&&!struck.has(e);i++){struck.add(e);
  zap(x,y,e.x,e.y);x=e.x;y=e.y;hit(e,e.boss?19:12);let last=e;e=nearest(x,H+10,last);if(e&&dist(x,y,e.x,e.y)>300*300)break;
 }
}
function pulse(){
 if(phase!=='play')return;
 if(charge<100){note('Năng lượng '+Math.floor(charge)+'%  ·  Hạ thêm địch');return}
 charge=0;shake=6;flare=.2;shield=Math.max(2,shield);sfx('nova');sfx('bolt');
 for(let a of bullets)burst(a.x,a.y,cyan,3);
 bullets.length=0;for(let r of [185,385,H*.88])ring(p.x,p.y,r,cyan,.66);
 for(let e of enemies)if(e.y>12&&e.hp>0){zap(p.x,p.y,e.x,e.y);hit(e,e.boss?38:18)}
 note('Xung điện  •  Đã quét đạn')
}
const actionMap={strike:'sét',spawn_raider:'tiêm kích',meteor:'thiên thạch',shield:'khiên',overdrive:'pháo plasma'};
function interact(ev){
 const {action,eventId}=ev;
 const reply=(ok,reason,n=0)=>({ok,eventId,reason,applied:n,sector});
 if(!eventId||seen.has(eventId))return reply(false,'Trùng lệnh');
 seen.add(eventId);if(seen.size>768)seen.delete(seen.values().next().value);
 if(phase!=='play'||document.hidden||!document.hasFocus())return reply(false,'Hãy vào trận');
 let qty=clamp(Math.floor(Number(ev.count))||1,1,1000000);
 if(action==='shield'||action==='overdrive'){
  let def=action==='shield',old=def?shield:boost,secs=def?5:6,t=Math.min(24,old+qty*secs);
  if(def)shield=t;else boost=t;
  let m=Math.min(qty,Math.ceil((t-old)/secs));
  ring(p.x,p.y,90,def?cyan:amber);burst(p.x,p.y,def?cyan:amber,23);sfx('shield');
  const name=def?'Khiên':'Pháo plasma';
  let msg=name+' '+Math.ceil(t)+' giây'+(m<qty?' · đã đầy':'');note(msg,def?cyan:amber);return reply(m>0,msg,m)
 }
 const accepted=Math.min(60-attacks.length,qty);
 for(let i=0;i<accepted;i++)attacks.push(action);
 if(accepted>0)pump(true);
 const txt='+'+accepted+' '+actionMap[action]+(accepted<qty?' · quá tải '+(qty-accepted):'');
 note(txt,action==='strike'?cyan:amber);
 return {ok:accepted>0,eventId,reason:txt,applied:accepted,accepted,rejected:qty-accepted,waiting:attacks.length,sector}
}
Object.keys(actionMap).forEach(k=>LivePadGame.register(k,interact));
function pump(immediate=false){
 if(!attacks.length||(!immediate&&delay>0))return;
 const index=attacks.findIndex(k=>k==='strike'||enemies.length<foeCap-1);if(index===-1)return;
 let k=attacks.splice(index,1)[0];delay=k==='strike'?.24:.34;
 if(k==='strike')lightning();else if(k==='meteor')meteor(true);else create(3,rnd(46,354),-23,true)
}
function advance(dt){
 age+=dt;delay-=dt;sparkClock-=dt;boost=Math.max(0,boost-dt);shield=Math.max(0,shield-dt);
 chain=Math.max(0,chain-dt);if(!chain)streak=0;
 level(dt);if(phase!=='play')return;
 pump();
 const dx=Number(!!key.ArrowRight||!!key.KeyD)-Number(!!key.ArrowLeft||!!key.KeyA),dy=Number(!!key.ArrowDown||!!key.KeyS)-Number(!!key.ArrowUp||!!key.KeyW);
 p.tx=clamp(p.tx+dx*dt*310,24,W-24);p.ty=clamp(p.ty+dy*dt*310,H*.35,H-63);
 const k=1-Math.exp(-dt*22);p.bank+=(clamp((p.tx-p.x)*.008,-.38,.38)-p.bank)*k;
 p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k;p.inv=Math.max(0,p.inv-dt);
 if(!eco&&sparkClock<=0){trails.push({x:p.x,y:p.y+21,t:.135});sparkClock=.015}
 p.cd-=dt;
 if(p.cd<=0){
  const target=nearest(p.x,p.y-16),a=target?clamp(Math.atan2(target.x-p.x,p.y-target.y),-.165,.165):0;
  let spread=boost>0?[-.19,-.045,.045,.19]:[-.022,.022];
  for(let j of spread)shots.push({x:p.x+Math.sign(j)*9,y:p.y-10,vx:680*Math.sin(a+j),vy:-680*Math.cos(a+j),hot:boost>0});
  p.cd=boost>0?.093:.154;sfx('shot')
 }
 for(let e of enemies){
  if(e.hp<=0)continue;e.time+=dt;e.hit=Math.max(0,e.hit-dt);
  if(e.boss)bossBrain(e,dt);
  else if(e.meteor){if(e.warn>0){e.warn-=dt;continue}e.y+=dt*e.vel}
  else{
   e.x=e.base+Math.sin(e.time*e.freq)*e.amp;e.y+=e.vel*dt;
   e.fire-=dt;
   if(e.fire<0&&e.y>64&&e.y<p.y-96){
    let a=Math.atan2(p.y-e.y,p.x-e.x);
    for(let i=e.type===2?-1:0;i<=(e.type===2?1:0);i++)fireEnemy(e.x,e.y+10,a+i*.24,Math.min(250,134+sector*12+e.type*5),e.type===1?lilac:red);
    e.fire=rnd(1.85,3.35)
   }
  }
  if(e.y>H+43){e.hp=0;continue}
  if(dist(e.x,e.y,p.x,p.y)<(e.r+8)**2){
   if(!e.boss)hit(e,99);hurt()
  }
 }
 for(let b of bullets){
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  if(dist(b.x,b.y,p.x,p.y)<(shield>0?38:12)**2){b.gone=true;burst(b.x,b.y,shield>0?cyan:amber,7);hurt()}
 }
 for(let b of shots){
  b.x+=b.vx*dt;b.y+=b.vy*dt;
  for(let e of enemies){
   if(e.hp<=0||e.y<52||e.warn>0)continue;
   if(dist(b.x,b.y,e.x,e.y)<(e.r+5)**2||(e.boss&&Math.abs(e.x-b.x)<94&&Math.abs(e.y-b.y)<24)){
    b.gone=true;burst(b.x,b.y,b.hot?amber:cyan,3,65);hit(e,b.hot?1.2:1);break
   }
  }
 }
 for(let d of loot){
  d.y+=dt*112;
  if(dist(d.x,d.y,p.x,p.y)<105**2){d.x+=(p.x-d.x)*dt*6;d.y+=(p.y-d.y)*dt*6}
  if(dist(d.x,d.y,p.x,p.y)<35**2){
   d.gone=true;sfx('pick');ring(p.x,p.y,65,aqua);
   if(d.k===2){if(p.hp===6)charge=Math.min(100,charge+28);else p.hp++}
   else if(d.k===1)boost=Math.min(24,boost+5);else shield=Math.min(24,shield+4)
  }
 }
 for(let a of [loot,bullets,shots,enemies]){
  for(let i=a.length-1;i>=0;i--){let e=a[i];if(e.gone||e.hp<=0||e.y>H+70||e.y< -310||e.x< -66||e.x>W+66)a.splice(i,1)}
 }
}
function particles(dt){
 for(let a of [trails,texts,rings,sparks,bolts])for(let i=a.length-1;i>=0;i--){
  let e=a[i];e.t-=dt;if(e.t<=0){a.splice(i,1);continue}
  if(a===sparks){e.x+=e.dx*dt;e.y+=e.dy*dt;e.dx*=1-dt*1.9;e.dy*=1-dt*1.9}
  if(a===texts)e.y-=dt*41
 }
 shake=Math.max(0,shake-dt*32);flare=Math.max(0,flare-dt*.97);redEdge=Math.max(0,redEdge-dt);
 showTime-=dt;noteTime-=dt
}
function beam(x,y,X,Y,c,size=1){
 g.globalAlpha=.18;path([x,y,X,Y],null,c,17*size);g.globalAlpha=.52;path([x,y,X,Y],null,c,8*size);g.globalAlpha=1;path([x,y,X,Y],null,'#fff',size*2.3)
}
function bossDraw(e){
 let col=[red,lilac,amber][e.t];
 if(e.beam>0){
  let x=e.beamX;
  if(e.beam>.59){
   g.fillStyle='#ff354d2b';g.fillRect(x-17,e.y,34,H);
   g.setLineDash([6,9]);path([x,e.y,x,H],null,red,2);g.setLineDash([]);
   g.fillStyle='#ffe4d4';g.textAlign='center';g.font='900 20px sans-serif';g.fillText('!',x,H*.69)
  }else{beam(e.x,e.y,x,e.y+20,red,2.3);beam(x,e.y+20,x,H+8,red,4);light(x,e.y+20,55,red)}
 }
 g.save();g.translate(e.x,e.y);
 if(e.t===2){
  g.save();g.rotate(e.time*.6);disc(0,0,69,null,'#ed8048',1.25);g.setLineDash([12,9]);disc(0,0,75,null,'#ffc473',2);g.setLineDash([]);
  for(let i=0;i<12;i++){g.rotate(pi/6);light(0,69,11,amber);path([-3,72,0,82,3,72],'#ffb956')}
  g.restore()
 }
 for(let s of [1,-1]){
  if(e.t>0){
   g.save();g.scale(s,1);g.rotate(-.92+.09*Math.sin(e.time*4));stamp(wings[e.t],45,0,.59);g.restore()
  }
  g.save();g.scale(s,1);g.rotate(.065*Math.sin(e.time*3)-e.t*.056);stamp(wings[e.t],60,0,.90);
  light(28,-15,24,col);g.restore()
 }
 path([0,-66,32,-27,26,14,0,74,-26,14,-32,-27],shade(-31,0,31,0,['#141632','#c3d5ec','#1c2345','#627294','#171936']),'#120f2e',2);
 for(let s of [1,-1]){g.save();g.scale(s,1);path([0,-57,20,-22,6,-11,0,-20],col);path([29,-25,20,24,0,64,9,18],'#1e2544');path([21,14,0,60,9,30],col);g.restore()}
 disc(0,0,25,'#131633','#899ebb',2);g.rotate(e.time*1.8);
 for(let i=0;i<8;i++){g.rotate(pi/4);path([18,-2,23,-5,23,6,18,2],col)}
 disc(0,0,14,'#330d31',col,2);light(0,0,49+7*Math.sin(e.time*5),col);disc(0,0,6,'white');g.restore()
}
function drawEnemy(e){
 if(e.boss)bossDraw(e);
 else if(e.meteor){
  if(e.warn>0){
   let y=H*.14;g.fillStyle='#ff76211c';g.fillRect(e.x-15,y,30,H);
   disc(e.x,y,12,'#4b1226',amber,2);disc(e.x,y,12+18*e.warn,null,'#ffc64e99');
   g.fillStyle='white';g.font='bold 16px sans-serif';g.textAlign='center';g.fillText('!',e.x,y+5);return
  }
  path([e.x-19,e.y,e.x,e.y-112,e.x+19,e.y],shade(e.x,e.y,e.x,e.y-112,['#ffbc52','#ff571886','#ff420000']));
  light(e.x,e.y,51,amber);g.save();g.translate(e.x,e.y);g.rotate(e.time*2.2);stamp(rock,0,0,.65);g.restore()
 }else{
  g.save();g.translate(e.x,e.y);g.rotate(Math.cos(e.time*e.freq)*.12);
  light(0,-12,21,e.type===1?lilac:red);stamp(foes[e.type],0,0,e.type===2?.92:.76);
  if(e.gift){g.strokeStyle=red;g.lineWidth=1.5;g.setLineDash([5,9]);disc(0,0,25,null,red,1.3)}
  g.restore()
 }
 if(e.hit>0){g.globalAlpha=e.hit*10;light(e.x,e.y,42,'#fff2bd');g.globalAlpha=1}
}
function drawPlayer(){
 if(p.hp<=0)return;
 if(shield>0){
  let r=39+Math.sin(clock*5)*1.4;
  g.save();g.translate(p.x,p.y);g.rotate(clock*.6);
  disc(0,0,r,'#4feaff20',cyan,1.15);g.setLineDash([13,8]);disc(0,0,r-4,null,'#b2faff',1.5);
  for(let i=0;i<3;i++){g.rotate(tau/3);light(r,0,15,cyan)}
  g.restore()
 }
 for(let e of trails){g.globalAlpha=e.t*4;light(e.x,e.y+230*(.135-e.t),17,cyan)}
 g.globalAlpha=1;g.save();g.translate(p.x,p.y);g.rotate(p.bank);
 g.scale(1-Math.abs(p.bank)*.28,1);
 let core=boost>0?amber:cyan;
 for(let q of [-1,1]){
  let x=q*6.55,l=rnd(49,62);
  path([x-3.8,21,x,l,x+3.8,21],shade(0,22,0,l,['white',core,'#3288ff00']));light(x,24,19,core)
 }
 if(p.inv>.02&&Math.sin(clock*26)>.2)g.globalAlpha=.53;
 stamp(ship,0,0,.86);
 light(0,8,9,cyan);
 g.restore()
}
function render(dt){
 g.setTransform(ratio,0,0,ratio,0,0);
 g.save();if(shake>0&&!eco){const m=shake*.35;g.translate(rnd(-m,m),rnd(-m,m))}
 field(dt);
 for(let e of loot){light(e.x,e.y,20,[cyan,amber,aqua][e.k]);stamp(drops[e.k],e.x,e.y)}
 for(let b of shots)if(b.y>-20){
  const c=b.hot?amber:cyan;g.save();g.translate(b.x,b.y);g.rotate(Math.atan2(b.vx,-b.vy));
  light(0,1,b.hot?21:15,c);path([0,-9,0,6],null,c,b.hot?5:3.3);path([0,-10,0,4],null,'#fff',1.6);g.restore()
 }
 for(let e of enemies)drawEnemy(e);
 drawPlayer();
 for(let b of bullets){
  light(b.x,b.y,18,b.c);disc(b.x,b.y,5.1,b.c,'#2d0025',.85);disc(b.x,b.y,3.35,'#fffce5')
 }
 g.globalCompositeOperation='lighter';
 for(let e of rings){
  let t=e.t/e.life;
  g.globalAlpha=t*.7;disc(e.x,e.y,e.r*(1-t*t),null,e.c,t*4+.8);
  if(t>.47){g.globalAlpha=t*.72;light(e.x,e.y,Math.min(91,e.r*1.65)*t,e.c)}
 }
 for(let a of sparks){
  g.globalAlpha=clamp(a.t/a.life*1.7);path([a.x,a.y,a.x-a.dx*.042,a.y-a.dy*.042],null,a.c,a.size);
  if(a.size>1.9&&!eco)light(a.x,a.y,7,a.c)
 }
 for(let e of bolts){
  g.globalAlpha=e.t*.57;path(e.a,null,'#145bff',e.main?18:6);
  g.globalAlpha=e.t*1.7;path(e.a,null,cyan,e.main?6:2);
  g.globalAlpha=clamp(e.t*4);path(e.a,null,'#f8ffff',e.main?2:1)
 }
 g.globalAlpha=1;g.globalCompositeOperation='source-over';g.restore();
 g.font='italic 900 15px sans-serif';g.textAlign='center';
 for(let a of texts){g.globalAlpha=clamp(a.t*2.5);g.strokeStyle='#070a23';g.lineWidth=3;g.strokeText(a.txt,a.x,a.y);g.fillStyle=a.c;g.fillText(a.txt,a.x,a.y)}
 if(flare>0&&!eco){g.globalAlpha=flare;g.fillStyle='#8deaff';g.fillRect(0,0,W,H)}
 if(redEdge>0){g.globalAlpha=redEdge*2;g.fillStyle=shade(0,0,W,0,['#ff0034aa','#ff003400','#ff003400','#ff003400','#ff0034aa']);g.fillRect(0,0,W,H)}
 g.globalAlpha=1
}
let oldHp=-1,oldCharge=-1;
function hud(){
 if(oldHp!==p.hp){oldHp=p.hp;$('pips').innerHTML=Array.from({length:6},(_,i)=>'<i class="'+(i<p.hp?(p.hp<=2?'on low':'on'):'')+'"></i>').join('')}
 if(charge!==oldCharge){oldCharge=charge;$('nova').style.setProperty('--fill',charge+'%');$('nova').classList.toggle('ready',charge>=100);storeText('charge',charge>=100?'XUNG ĐIỆN':charge+'%')}
 storeText('score',String(score).padStart(6,'0'));storeText('stage','KHU '+String(sector).padStart(2,'0')+(loop?'  ∞':' / 03'));
 $('bossBar').hidden=!boss;if(boss){$('bossHp').style.transform='scaleX('+Math.max(0,boss.hp/boss.max)+')';storeText('bossName',boss.name)}
 const status=[];if(shield>0)status.push('KHIÊN  '+Math.ceil(shield)+'s');if(boost>0)status.push('PLASMA  '+Math.ceil(boost)+'s');if(attacks.length)status.push('CHỜ  '+attacks.length);
 storeText('buff',status.join('\n'));$('buff').style.opacity=status.length?1:0;
 $('combo').style.opacity=streak>=5?1:0;storeText('combo','×'+Math.min(5,1+Math.floor(streak/5)));
 if(showTime<=0)$('banner').style.opacity=0;
 if(noteTime<=0)$('notice').style.opacity=0
}
function resize(){
 const h=H;H=Math.round(W*shell.clientHeight/shell.clientWidth);
 ratio=Math.min(eco?1.22:2,shell.clientWidth*devicePixelRatio/W);screen.width=Math.round(W*ratio);screen.height=Math.round(H*ratio);
 if(p.y){p.ty=p.y=clamp(p.y*H/h,H*.35,H-63);if(phase!=='home')render(0)}
}
function frame(now){
 if(eco&&now-last<30){requestAnimationFrame(frame);return}let dt=clamp((now-last)/1000,0,.074);last=now;
 if(phase==='play'||phase==='lost'){
  clock+=dt;
  if(phase==='play'){let n=Math.ceil(dt*90);for(let i=0;i<n&&phase==='play';i++)advance(dt/n)}
  else if((ending-=dt)<=0)finish(false);
  particles(dt);render(dt);hud()
 }
 requestAnimationFrame(frame)
}
function mode(endless){
 loop=endless;
 $('story').classList.toggle('selected',!loop);$('endless').classList.toggle('selected',loop);
 storeText('tagline',loop?'Sống sót lâu nhất và phá kỷ lục của bạn.':'Vượt 3 khu vực, hạ 3 chiến hạm.');
 storeText('best','KỶ LỤC   ·   '+String(read(loop?'infinite':'campaign')).padStart(6,'0'))
}
function play(){
 powerAudio();sfx('jet');key={};drag=null;
 for(let a of [enemies,loot,bullets,shots,sparks,rings,bolts,texts,trails,attacks])a.length=0;
 age=score=streak=chain=boost=shake=flare=redEdge=wave=delay=kills=warp=noteTime=ending=0;
 sector=1;boss=null;shield=2.4;charge=55;spawnIn=.55;oldHp=-1;
 p={x:200,y:H*.785,tx:200,ty:H*.785,hp:6,inv:0,cd:.1,bank:0};phase='play';
 $('landing').hidden=$('sheet').hidden=$('demoPane').hidden=true;$('hud').hidden=false;
 banner('KHU 01','Kéo để né đạn  •  Tàu tự bắn',2.45);hud();render(0)
}
function sheet(tag,title,info,ok,fn,home=true){
 $('sheet').hidden=false;$('demoPane').hidden=true;storeText('sheetTag',tag);storeText('sheetTitle',title);
 $('info').innerHTML=info;storeText('affirm',ok);$('affirm').onclick=fn;$('return').hidden=!home
}
function finish(win){
 phase='done';drag=null;let k=loop?'infinite':'campaign',old=read(k);
 if(score>old)save(k,score);
 if(win)sfx('jet');
 sheet(win?'HOÀN THÀNH':'KHU '+String(sector).padStart(2,'0'),win?'CHIẾN THẮNG':'HẠ CÁNH KHẨN', '<b>'+score+' điểm</b>  ·  Đã hạ '+kills+' mục tiêu<p>'+(score>old?'Kỷ lục mới!':'Kỷ lục  '+old)+'</p>','CHƠI LẠI',play)
}
function home(){
 mode(loop);phase='home';drag=null;key={};$('landing').hidden=false;$('sheet').hidden=$('hud').hidden=true
}
function pause(){
 if(phase!=='play')return;phase='pause';drag=null;key={};
 sheet('KHU '+String(sector).padStart(2,'0'),'TẠM DỪNG','<b>'+score+' điểm</b>  ·  Đã hạ '+kills+' mục tiêu<p>Kéo để né đạn. Chạm nút sét khi đầy năng lượng để quét đạn và đánh toàn màn hình.</p>','TIẾP TỤC',resume)
}
function resume(){powerAudio();$('sheet').hidden=true;phase='play';last=performance.now()}
function switches(){
 document.querySelectorAll('.sound').forEach(b=>{b.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3Z"/><path d="'+(quiet?'M16 9l6 6m0-6-6 6':'M16 9q3 3 0 6m3-9q6 6 0 12')+'"/></svg>';b.setAttribute('aria-label',quiet?'Bật tiếng':'Tắt tiếng')});
 storeText('quality',eco?'Hiệu ứng nhẹ':'Hiệu ứng đầy đủ')
}
$('start').onclick=play;$('return').onclick=home;$('pause').onclick=pause;$('nova').onclick=pulse;
$('story').onclick=()=>mode(false);$('endless').onclick=()=>mode(true);
$('help').onclick=()=>sheet('HƯỚNG DẪN','CÁCH CHƠI','<b>Giữ và kéo</b> ở bất kỳ vùng trống nào. Tàu tự bắn. Né đạn và vệt đỏ báo nguy.<p>Nhặt <b>+</b> để sửa giáp, <b>S</b> để tạo khiên, <b>↑</b> để tăng hỏa lực. Khi đủ 100%, chạm nút sét để tung xung điện.</p><p>Trong trận, nhấn <b>LP</b> để thử hiệu ứng. Vào Kho game để gán quà.</p>','ĐÃ HIỂU',home,false);
document.querySelectorAll('.sound').forEach(b=>b.onclick=()=>{quiet=!quiet;save('mute',+quiet);switches();powerAudio();sfx('pick')});
$('quality').onclick=()=>{eco=!eco;save('eco',+eco);switches();resize()};
screen.addEventListener('pointerdown',e=>{
 if(phase!=='play'||drag)return;
 $('demoPane').hidden=true;screen.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY}
});
screen.addEventListener('pointermove',e=>{
 if(phase!=='play'||!drag||drag.id!==e.pointerId)return;
 let k=W/shell.clientWidth*1.28;
 p.tx=clamp(p.tx+(e.clientX-drag.x)*k,24,W-24);p.ty=clamp(p.ty+(e.clientY-drag.y)*k,H*.35,H-63);drag.x=e.clientX;drag.y=e.clientY
});
for(let k of ['pointerup','pointercancel','lostpointercapture'])screen.addEventListener(k,e=>{if(drag?.id===e.pointerId)drag=null});
window.addEventListener('keydown',e=>{
 key[e.code]=true;if(e.repeat)return;
 if(e.code==='Space'&&phase==='play'){e.preventDefault();pulse()}
 if(e.code==='Escape'||e.code==='KeyP'){if(phase==='play')pause();else if(phase==='pause')resume();else if(phase==='home')home()}
});
window.addEventListener('keyup',e=>key[e.code]=false);
window.addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
window.addEventListener('blur',pause);
if(!location.hostname.endsWith('.livepad.invalid')){
 $('demo').hidden=false;$('demo').onclick=()=>$('demoPane').hidden=!$('demoPane').hidden;
 let i=0;
 for(let [k,v,n] of [['strike','3 tia sét',3],['meteor','4 thiên thạch',4],['spawn_raider','3 tiêm kích',3],['shield','Khiên 5 giây',1],['overdrive','Pháo plasma 6 giây',1]]){
  const b=document.createElement('button');b.textContent=v;b.onclick=()=>{$('demoPane').hidden=true;LivePadGame.dispatch({action:k,count:n,eventId:'local-'+(++i)})};$('demoPane').appendChild(b)
 }
}
switches();resize();home();requestAnimationFrame(frame)
})();
