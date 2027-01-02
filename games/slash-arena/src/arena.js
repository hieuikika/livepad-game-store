'use strict';
(()=>{
 const $=id=>document.getElementById(id), clamp=(v,l,h)=>Math.max(l,Math.min(h,v));
 const read=(k,d=0)=>{try{return Number(localStorage.getItem('sa.'+k)??d)}catch{return d}};
 const save=(k,v)=>{try{localStorage.setItem('sa.'+k,v)}catch{}};
 const levels=[
  ['Bếp trưởng Gin','Bếp lửa','Đậu phụ  •  Né dao phay trong bếp gỗ','#ff7549','M5 24 23 6 28 11 16 23 10 22 7 26Z M21 12h.1'],
  ['Song đao Kuro','Song đao','Đậu phụ  •  Hai tay chém luân phiên','#ffb849','M5 4 10 6 26 26 M5 4 6 10 25 25 M18 24 24 18 M27 4 22 6 6 26 M27 4 26 10 7 25 M8 18 14 24'],
  ['Kiếm sư Tsuki','Kiếm sư','Đậu phụ  •  Né kiếm dưới trăng lạnh','#6bdeff','M5 27 12 20 Q24 13 27 4 Q26 15 14 23 M8 17 17 26 M3 25 7 29'],
  ['Ma vương Enra','Ma vương','Pháp sư không gian  •  Tránh huyết trảo','#ff608e','M4 5 9 10 16 7 23 10 28 5 26 19 16 28 6 19Z M9 14 14 17 9 17 M23 14 18 17 23 17 M12 23 16 20 20 23']
 ];
 let view;
 try{view=createArena($('scene'))}catch(e){$('fail').hidden=false;console.error(e);return}
 let mode=clamp(read('mode'),0,3),infinite=!!read('endless'),low=!!read('low'),sound=!!read('sound',1),state='home',a,poly,cuts,keys={},pointer=null,ac,noise;
 const unit=.44, full=4*unit*unit,PI=Math.PI;
 function initAudio(){
  if(!sound||!window.AudioContext)return;
  try{if(!ac){
   ac=new AudioContext();noise=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);
   let d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1
  }ac.resume().catch(()=>{})}catch{}
 }
 function fx(type){
  if(!sound||!ac||ac.state!=='running')return;
  const t=ac.currentTime;
  function play(freq,end,span,amp,hiss=false){
   const src=hiss?ac.createBufferSource():ac.createOscillator(),gain=ac.createGain(),filter=ac.createBiquadFilter();
   if(hiss){src.buffer=noise;filter.type='bandpass';filter.Q.value=.72}else src.type='sine';
   const p=hiss?filter.frequency:src.frequency;p.setValueAtTime(freq,t);p.exponentialRampToValueAtTime(end,t+span);
   gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(amp,t+.012);gain.gain.exponentialRampToValueAtTime(.0001,t+span);
   if(hiss)src.connect(filter).connect(gain);else src.connect(gain);
   gain.connect(ac.destination);src.start(t);src.stop(t+span)
  }
  if(type==='warning')play(500,2300,.17,.12,true);
  if(type==='swing')play(5200,280,.34,.52,true);
  if(type==='ouch'||type==='lose'){play(240,39,type==='lose'?.72:.23,.28);play(830,100,.44,.59,true)}
  if(type==='gift'||type==='win')play(350,1250,.28,.12);
  if(type==='click')play(620,260,.1,.11)
 }
 function area(p){return Math.abs(p.reduce((s,[x,y],j)=>{const [u,v]=p[(j+1)%p.length];return s+x*v-y*u},0))*.5}
 // Slice a convex cross-section against a moving half-plane.
 function clip(p,nx,ny,h){
  let result=[];
  p.forEach(([x,y],j)=>{
   const [u,v]=p[(j+1)%p.length],d=x*nx+y*ny-h,e=u*nx+v*ny-h;
   if(d<=0)result.push([x,y]);
   if((d<0&&e>0)||(e<0&&d>0)){const f=d/(d-e);result.push([x+(u-x)*f,y+(v-y)*f])}
  });return result
 }
 function hull(expand=0){
  let p=[[-unit,-unit],[unit,-unit],[unit,unit],[-unit,unit]];
  for(const [nx,ny,h] of cuts)p=clip(p,nx,ny,h+expand);
  return p
 }
 function restore(n){
  const target=Math.min(100,a.hp+n);
  if(mode!==3&&target>a.hp){
   if(target===100)cuts=[];
   else{
    let l=0,r=1;
    for(let j=0;j<18;j++){const mid=(l+r)*.5;if(area(hull(mid))*100/full<target)l=mid;else r=mid}
    for(let c of cuts)c[2]+=r;
    cuts=cuts.filter(([x,y,h])=>h<unit*(Math.abs(x)+Math.abs(y)))
   }
   poly=hull();view.tofu(poly)
  }
  a.hp=target
 }
 function initial(){
  a={home:true,x:0,target:0,travel:0,hp:100,shield:0,score:0,combo:0,bestCombo:0,gap:1.36,attack:null,step:0,flash:0,shake:0,windup:0,frost:0,mirror:0,mist:0,rage:0,queue:0,burst:0,time:0,msg:0};
  cuts=[];poly=hull();pointer=null;keys={};view.clearDebris();view.tofu(poly);
  $('fog').style.opacity=0;$('toast').textContent='';$('edge').style.background='none'
 }
 function bestKey(){return 'score.'+mode+'.'+Number(infinite)}
 function ranks(){
  return Array.from({length:5},(_,i)=>read(i?bestKey()+'.'+i:bestKey())).filter(v=>v>0)
 }
 function saveScore(){
  const board=[...ranks(),score()].sort((x,y)=>y-x).slice(0,5);
  board.forEach((v,i)=>save(i?bestKey()+'.'+i:bestKey(),v))
 }
 function score(){return Math.floor(a.travel*10)+a.score}
 function select(i){
  mode=i;save('mode',mode);view.reset(i);initial();
  const [title,,sub,accent]=levels[i];$('stage').style.setProperty('--accent',accent);
  $('name').textContent=title;$('sub').textContent=sub;$('number').textContent='ĐỐI THỦ  0'+(i+1)+'   /   '+['DỄ','VỪA','KHÓ','ÁC MỘNG'][i];
  Array.from($('rivals').children).forEach((b,j)=>b.classList.toggle('on',j===i));
  format()
 }
 function format(){
  $('classic').classList.toggle('on',!infinite);$('endless').classList.toggle('on',infinite);$('best').textContent='Kỷ lục  ·  '+read(bestKey())+' đ  ›'
 }
 function button(id,fn){$(id).onclick=()=>{initAudio();fx('click');fn()}}
 levels.forEach((l,i)=>{
  const b=document.createElement('button');b.innerHTML='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.1"><path d="'+l[4]+'"/></svg>'+l[1];
  b.onclick=()=>{initAudio();fx('click');select(i)};$('rivals').append(b)
 });
 button('classic',()=>{infinite=false;save('endless',0);format()});
 button('endless',()=>{infinite=true;save('endless',1);format()});
 function show(){
  $('overlay').hidden=true;$('home').hidden=state!=='home';$('hud').hidden=state!=='play';a.home=state==='home'
 }
 function play(){initial();state='play';show();hud()}
 function home(){state='home';initial();show();format()}
 function options(){$('quality').textContent=low?'Đồ họa nhẹ':'Đồ họa cao';$('sound').textContent=sound?'Âm thanh bật':'Âm thanh tắt'}
 function panel(k){
  if(state==='play')hud();
  state=k;pointer=null;keys={};$('overlay').hidden=false;
  const board=k==='board',info=k==='guide'||board,pause=k==='pause',record=read(bestKey());
  if(!info&&!pause)saveScore();
  $('kind').textContent=info?'SLASH ARENA   /   3D':levels[mode][0].toUpperCase();
  $('head').textContent=info?'Cách chơi':pause?'Tạm dừng':k==='win'?'Vượt ải!':mode===3?'Lá chắn đã vỡ':'Đậu vỡ rồi!';
  $('detail').textContent=info?'':a.travel.toFixed(1)+' m  ·  '+score()+' điểm  ·  Chuỗi né '+a.bestCombo+(!pause&&score()>record?'  •  Kỷ lục mới!':'');
  $('again').textContent=info?'ĐÃ HIỂU':pause?'TIẾP TỤC':'CHƠI LẠI';
  $('help').hidden=k!=='guide';$('ranks').hidden=!board;
  if(board){
   $('head').textContent='Top 5 trên máy';
   $('detail').textContent=levels[mode][0]+'  ·  '+(infinite?'Vô tận':'Vượt ải');
   const rows=ranks();
   $('ranks').innerHTML=rows.map((v,i)=>'<div>Hạng '+(i+1)+'<b>'+v+' điểm</b></div>').join('')||'<p>Hoàn thành một trận để lưu điểm.</p>';
   $('again').textContent='QUAY LẠI'
  }
  $('back').hidden=info;options();$('fog').style.opacity=0;
 }
 button('best',()=>panel('board'));button('start',play);button('back',home);button('pause',()=>panel('pause'));button('guide',()=>panel('guide'));
 button('again',()=>{if(state==='guide'||state==='board')home();else if(state==='pause'){state='play';show();hud()}else play()});
 button('sound',()=>{sound=!sound;save('sound',+sound);initAudio();options()});
 button('quality',()=>{low=!low;save('low',+low);view.resize(low);options()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&state==='play')panel('pause')});
 addEventListener('resize',()=>view.resize(low));
 $('scene').addEventListener('webglcontextlost',e=>{e.preventDefault();if(state==='play')panel('pause')});
 $('scene').addEventListener('webglcontextrestored',()=>view.resize(low));
 $('hud').onpointerdown=e=>{
  if(e.target.closest('button')||state!=='play'||pointer)return;
  $('hud').setPointerCapture(e.pointerId);pointer={id:e.pointerId,x:e.clientX}
 };
 $('hud').onpointermove=e=>{
  if(pointer?.id!==e.pointerId||state!=='play')return;
  a.target=clamp(a.target+(a.mirror?-1:1)*(e.clientX-pointer.x)*4.7/$('hud').clientWidth,-1.31,1.31);pointer.x=e.clientX
 };
 $('hud').onlostpointercapture=e=>{if(pointer?.id===e.pointerId)pointer=null};
 addEventListener('keydown',e=>{keys[e.key]=true;if(e.key==='Escape'&&state==='play')panel('pause')});
 addEventListener('keyup',e=>keys[e.key]=false);
 const gifts={
  slash:['Hoa hồng','Thêm nhát chém'],frost:['Kem','Làm chậm 5 giây'],shield:['Finger Heart','Đỡ một đòn'],storm:['Donut','Liên hoàn 10 nhát'],mirror:['Mũ','Đảo tay 5 giây'],mist:['Kính','Màn sương 3 giây'],rage:['Sư tử','Cuồng nộ 15 giây'],like_heal:['100 tim','Hồi 5%'],follow_heal:['Follow','Hồi 10%']
 };
 $('list').innerHTML=Object.values(gifts).map(([g,t])=>'<b>'+g+'</b> · '+t).join('<br>');
 function toast(s){$('toast').textContent=s;a.msg=1.18}
 const seen=new Set();
 function receive({action:k,count=1,eventId:id}){
  if(state!=='play')return {ok:false,reason:'Chỉ nhận khi đang chơi'};
  if(id&&seen.has(id))return {ok:false,reason:'Trùng sự kiện'};
  if(!Number.isSafeInteger(count)||count<1)return {ok:false,reason:'Số lượng không hợp lệ'};
  if(id){seen.add(id);if(seen.size>512)seen.delete(seen.values().next().value)}
  const n=Math.min(60,count);let msg=gifts[k][1],ok=true;
  if(k==='slash'||k==='storm'){
   const amount=k==='slash'?n:n*10,added=Math.min(60-a.queue,amount);
   a.queue+=added;ok=added>0;msg='+'+added+' nhát  ·  Chờ '+a.queue+(added<amount||count>60?' (đầy)':'');
   a.gap=Math.min(a.gap,.24)
  }else if(k==='shield'){a.shield=Math.min(6,a.shield+n);msg='Khiên ×'+a.shield}
  else if(k.endsWith('heal')){const hp=a.hp;restore(n*(k==='like_heal'?5:10));msg=hp===100?'Máu đã đầy':'Hồi '+Math.round(a.hp-hp)+'%'}
  else {const sec={frost:5,mirror:5,mist:3,rage:15}[k];a[k]=Math.min(k==='rage'?45:15,a[k]+sec*n)}
  toast(msg);fx('gift');hud();return {ok,reason:msg}
 }
 Object.keys(gifts).forEach(k=>LivePadGame.register(k,receive));
 function prepare(){
  const speed=Math.min(.27,.073*mode+a.travel*.0024),extra=a.queue>0;
  if(extra)a.queue--;
  const chain=extra||a.rage>0||a.burst>0;
  if(a.burst>0)a.burst--;else if(!extra&&mode>=1&&a.step%(7-mode)===3)a.burst=mode===3?2:1;
  let side=a.step%2?1:-1,angle=[PI/2,1.09,2.24,1.35,2.05,.93,PI/2][(a.step+mode*3)%7];
  if(mode===3&&a.step%4===2)angle=.73;
  // Aim through the surviving piece, including when the previous cut left a narrow strip.
  const center=poly.reduce((v,[x,y])=>v+x-y/Math.tan(angle),0)/poly.length;
  const x=clamp(a.x+center+(Math.random()-.5)*.24*Math.sqrt(a.hp/100),-1.67,1.67);
  a.attack={x,angle,side,duration:Math.max(.44,(chain?.79:1.09)-speed),elapsed:0,chain,extra};
  a.step++;fx('warning')
 }
 function strike(){
  const atk=a.attack;a.last=atk;a.attack=null;a.flash=1;a.windup=0;
  a.gap=(a.queue||a.rage||a.burst)?.15:[.65,.47,.31,.24][mode];fx('swing');
  const nx=Math.sin(atk.angle),ny=-Math.cos(atk.angle),h=(atk.x-a.x)*nx;
  const left=clip(poly,nx,ny,h),right=clip(poly,-nx,-ny,-h);
  const sign=area(left)>=area(right)?1:-1,smaller=sign===1?right:left;
  const hit=mode===3?Math.abs(h)<.34:area(smaller)>.0008;
  if(hit&&a.shield){
   a.shield--;view.hit(null,a.x,1,true);toast('Khiên đỡ đòn');a.score+=8
  }else if(hit){
   if(mode===3)a.hp=Math.max(0,a.hp-(a.rage?30:21));
   else{
    cuts.push([nx*sign,ny*sign,h*sign]);poly=sign===1?left:right;
    a.hp=area(poly)*100/full;view.tofu(poly)
   }
   a.combo=0;a.shake=.1;view.hit(smaller,a.x,sign,false);fx('ouch');
   if(a.hp<10){fx('lose');panel('lose')}
  }else{
   a.combo++;a.score+=10+2*Math.min(30,a.combo);a.bestCombo=Math.max(a.bestCombo,a.combo);
   if(a.combo%5===0)toast('Né liên tiếp ×'+a.combo)
  }
 }
 function update(dt){
  a.time+=dt;
  for(const k of ['mirror','mist','frost','rage','msg'])a[k]=Math.max(0,a[k]-dt);
  if(!a.msg&&$('toast').textContent)$('toast').textContent='';
  const dir=Number(!!(keys.ArrowRight||keys.d))-Number(!!(keys.ArrowLeft||keys.a));
  a.target=clamp(a.target+dir*dt*4*(a.mirror?-1:1),-1.31,1.31);
  a.x+=clamp(a.target-a.x,-dt*8,dt*8);
  a.flash=Math.max(0,a.flash-dt*4.8);a.shake=Math.max(0,a.shake-dt*.48);
  const sim=dt*(a.frost?.49:1);
  a.travel+=sim*.72;
  if(!infinite&&a.travel>=30){
   a.travel=30;a.score+=Math.round(a.hp)*5;fx('win');panel('win');return
  }
  if(!a.attack){a.gap-=sim;if(a.gap<=0)prepare()}
  if(a.attack){
   a.attack.elapsed+=sim;a.windup=Math.min(1,a.attack.elapsed/a.attack.duration);
   if(a.windup>=1)strike()
  }
 }
 function hud(){
  $('rival').textContent=levels[mode][0].toUpperCase();$('hp').textContent=Math.min(100,Math.ceil(a.hp))+'%';$('fill').style.width=a.hp+'%';
  $('fill').style.background=a.hp>45?'#84ffd2':a.hp>22?'#ffc34d':'#ff5258';
  $('bar').style.width=(infinite?a.travel%30:a.travel)/.3+'%';
  $('dist').textContent=(infinite?'∞  ':'')+a.travel.toFixed(1)+(infinite?' m':' / 30 m');
  $('points').textContent=score()+' đ   ×'+a.combo;
  $('hint').hidden=a.time>4.8;$('fog').style.opacity=state==='play'&&a.mist?.79:0;
  $('edge').style.background=a.shake?'#ff351d2e':a.rage?'radial-gradient(transparent 50%,#ff053466)':'none';
  let list=[];
  for(let [k,l] of [['frost','Chậm'],['rage','Cuồng nộ'],['mirror','Đảo tay'],['mist','Sương']])if(a[k])list.push(l+' '+Math.ceil(a[k])+'s');
  if(a.shield)list.push('Khiên ×'+a.shield);if(a.queue)list.push('Chờ '+a.queue);
  const html=list.map(v=>'<span>'+v+'</span>').join('<br>');if($('buffs').innerHTML!==html)$('buffs').innerHTML=html
 }
 view.resize(low);select(mode);show();
 let prev=0,redraw=0;
 function tick(now){
  requestAnimationFrame(tick);
  const delta=now-prev;
  if(delta<(state==='play'?(low?31:15):state==='home'?32:180))return;
  prev=now;const dt=Math.min(delta/1000,.1);
  if(state==='play'){update(dt);redraw-=dt;if(redraw<=0||state!=='play'){hud();redraw=.06}}
  view.draw(a,state==='home'||state==='play'?dt:0)
 }
 requestAnimationFrame(tick)
})();
