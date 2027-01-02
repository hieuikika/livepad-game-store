'use strict';
function createArena(canvas) {
 const T=THREE, PI=Math.PI, {sin,cos}=Math, renderer=new T.WebGLRenderer({canvas,alpha:false,antialias:true,powerPreference:"high-performance"});
 renderer.outputColorSpace=T.SRGBColorSpace;
 const camera=new T.PerspectiveCamera(52,1,.1,52), scene=new T.Scene();
 const world=new T.Group();scene.add(world);
 const hemi=new T.HemisphereLight(0xfff4ed,0xb494ba,1.5);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffe5bc,2.05);sun.position.set(-4,6,3);scene.add(sun);
 const rim=new T.DirectionalLight(0xff7744,3.6);rim.position.set(2,2,-3);scene.add(rim);
 const boxGeo=new T.BoxGeometry(),ballGeo=new T.SphereGeometry(1,16,10),planeGeo=new T.PlaneGeometry();
 const materials=new Map();
 function mat(c){
  if(typeof c==='object')return c;
  if(!materials.has(c))materials.set(c,c[0]==='!'?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshPhongMaterial({color:c,shininess:19,specular:0x151019}));
  return materials.get(c)
 }
 function add(p,o,x,y,z){p.add(o);o.position.set(x,y,z);return o}
 function group(p,x=0,y=0,z=0){return add(p,new T.Group(),x,y,z)}
 function mesh(p,geo,c,x,y,z,w=1,h=1,d=1){
  let o=add(p,new T.Mesh(geo,mat(c)),x,y,z);o.scale.set(w,h,d);return o
 }
 function box(p,c,x,y,z,w,h,d,r=0){let o=mesh(p,boxGeo,c,x,y,z,w,h,d);o.rotation.z=r;return o}
 function ball(p,c,x,y,z,w,h,d){return mesh(p,ballGeo,c,x,y,z,w,h,d)}
 const cylinders=new Map();
 function cyl(p,c,x,y,z,a,b,h,n=16){
  const key=[a,b,h,n].join();
  if(!cylinders.has(key))cylinders.set(key,new T.CylinderGeometry(a,b,h,n));
  return mesh(p,cylinders.get(key),c,x,y,z)
 }
 function ring(p,c,x,y,z,r,t){return mesh(p,new T.TorusGeometry(r,t,6,40),c,x,y,z)}
 function beam(p,c,a,b,r,t=r){const dir=new T.Vector3(...b).sub(new T.Vector3(...a)),o=cyl(p,c,...a,t,r,dir.length(),9);o.position.addScaledVector(dir,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return o}
 function tex(w,h,draw){let a=document.createElement('canvas');a.width=w;a.height=h;draw(a.getContext('2d'),w,h);let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t}
 function flat(t,alpha=false){return new T.MeshBasicMaterial({map:t,transparent:alpha,depthWrite:!alpha})}
 function plane(p,m,x,y,z,w,h){return mesh(p,planeGeo,m,x,y,z,w,h)}
 function floor(p,m,x,y,z,w,h){let q=plane(p,m,x,y,z,w,h);q.rotation.x=-PI/2;return q}
 // Batch rigid costume parts in pivot space. Leave animated joints independent.
 const lit=new T.MeshPhongMaterial({vertexColors:true,shininess:15,specular:0x151219}),bright=new T.MeshBasicMaterial({vertexColors:true});
 function bake(p){
  for(const glow of [false,true]){
   const pos=[],nor=[],col=[],idx=[];
   for(let o of [...p.children]){
    if(!o.isMesh||!!o.material.isMeshBasicMaterial!==glow||o.material.map||o.material.transparent)continue;
    o.updateMatrix();const g=o.geometry,offset=pos.length/3,normal=new T.Matrix3().getNormalMatrix(o.matrix),v=new T.Vector3();
    for(let j=0;j<g.attributes.position.count;j++){
     v.fromBufferAttribute(g.attributes.position,j).applyMatrix4(o.matrix);pos.push(v.x,v.y,v.z);
     v.fromBufferAttribute(g.attributes.normal,j).applyNormalMatrix(normal);nor.push(v.x,v.y,v.z);col.push(...o.material.color.toArray())
    }
    if(g.index)for(let i of g.index.array)idx.push(i+offset);else for(let j=0;j<g.attributes.position.count;j++)idx.push(j+offset);
    p.remove(o)
   }
   if(!pos.length)continue;
   const g=new T.BufferGeometry();
   for(let [k,a] of [['position',pos],['normal',nor],['color',col]])g.setAttribute(k,new T.Float32BufferAttribute(a,3));
   g.setIndex(idx);mesh(p,g,glow?bright:lit,0,0,0).userData.batched=true
  }
 }
 const haloMap=tex(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'white');g.addColorStop(.32,'#ffffff77');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)});
 const shadow=flat(haloMap,true);shadow.color.set(0x10081c);
 function glow(p,color,x,y,z,w){
  const m=new T.SpriteMaterial({map:haloMap,color,opacity:.65,transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  const s=add(p,new T.Sprite(m),x,y,z);s.scale.setScalar(w);return s
 }
 const ink='#17152a',red='#b72231',gold='#ed9e38',white='#f7e8ce',steel='#aac2d6',black='#0d0c18';
 let seed=311;
 function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function grain(n){
  let t=tex(512,1024,(c,w,h)=>{
   c.fillStyle=['#bf7946','#934029','#24314b','#241e3d'][n];c.fillRect(0,0,w,h);
   for(let i=0;i<2000;i++){
    let x=rand()*w,y=rand()*h;c.fillStyle=rand()<.48?'#ffe8be10':'#15082616';
    if(n<2){c.beginPath();c.ellipse(x,y,rand()*2,30+rand()*200,rand()*.04,0,2*PI);c.fill()}
    else c.fillRect(x,y,1,rand()*14)
   }
   for(let i=0;i<6;i++){
    c.fillStyle='#160e2540';c.fillRect(i*102,0,2,h);c.fillStyle='#ffffff29';c.fillRect(i*102+2,0,1,h)
   }
   for(let y=0;y<h;y+=256){
    if(n>=2){c.fillStyle='#08051e';c.fillRect(0,y,w,4)}
    for(let s of [0,1]){c.save();c.translate(s?490:22,y+30);c.rotate(PI/4);c.strokeStyle=n<2?'#fff1bdab':'#5ce7ffbf';c.lineWidth=3;c.strokeRect(-8,-8,16,16);c.restore()}
   }
   const g=c.createLinearGradient(0,0,w,0);g.addColorStop(0,'#110a215f');g.addColorStop(.4,'#ffb7730a');g.addColorStop(1,'#110a215f');c.fillStyle=g;c.fillRect(0,0,w,h)
  });t.wrapT=T.RepeatWrapping;t.repeat.y=1.6;return t
 }
 const roadMaps=[0,1,2,3].map(grain);
 function scenery(n){
  let env=group(world),city=n===3,cool=n>=2,tone=['#ffb14f','#f94c33','#76deff','#ff356e'][n],lamp='!'+tone;
  scene.background=new T.Color(['#401e2a','#36131e','#132247','#190f39'][n]);scene.fog=new T.FogExp2(scene.background,cool?.036:.028);
  rim.color.set(tone);sun.color.set(cool?'#d6ebff':'#ffe0ba');
  box(env,ink,0,-.49,1,13,.32,16);
  box(env,cool?'#191629':'#4a2330',0,-.15,2.2,3.7,.28,8.8);
  let road=floor(env,new T.MeshPhongMaterial({map:roadMaps[n],specular:0x534235,shininess:13}),0,0,2.2,3.6,8.8);
  for(let s of [-1,1]){
   box(env,gold,s*1.814,0,2.2,.055,.045,8.8);
   box(env,lamp,s*1.85,-.05,2.2,.025,.03,8.8);
   box(env,'#381f2c',s*3.12,-.24,1,2.45,.18,13);
   for(let j=0;j<8;j++){
    let z=-4.8+j*1.4;
    box(env,ink,s*3.65,2.8,z,.19,6,.15);
    box(env,lamp,s*3.62,2.8,z,.028,5,.05);
    if(j%2===0&&!city){
     let x=s*3.29;beam(env,black,[x,4,z],[x,6.2,z],.021);
     ball(env,lamp,x,3.54,z,.36,.58,.36);
     for(let q of [-1,1]){cyl(env,ink,x,3.54+q*.52,z,.22,.22,.11);for(let k=1;k<5;k++)cyl(env,'#953e2a',x,3.54+q*k*.099,z,Math.sqrt(1-(k*.099/.58)**2)*.365,Math.sqrt(1-(k*.099/.58)**2)*.365,.014)}
     glow(env,tone,x,3.54,z+.27,2.2)
    }
    if(!cool){
     let x=s*(2.25+rand()*.63),h=.3+rand()*.62;
     cyl(env,j%2?'#343249':'#713326',x,h/2-.15,z,.17,.24,h);
     cyl(env,gold,x,h-.16,z,.19,.19,.055);
     cyl(env,ink,x,h-.04,z,.085,.09,.2);cyl(env,red,x,h+.05,z,.10,.10,.065);
     ball(env,white,s*2.22,-.04,z+.6,.26,.17,.26);cyl(env,'#55231d',s*2.22,.055,z+.6,.234,.18,.04)
    }else{
     box(env,ink,2.18*s,.37,z,.19,1.1,.19);box(env,lamp,2.18*s,.95,z,.21,.09,.21)
    }
   }
   if(cool)box(env,red,2.18*s,.69,1,.13,.12,13);
  }
  if(!cool){
   for(let side of [-1,1]){
    for(let j=0;j<3;j++) {
     let x=side*(1.79+j*.38),z=-4.96;
     beam(env,ink,[x,4,z],[x,3.33+j*.07,z],.014);
     if(j===1){box(env,steel,x,3.19,z,.13,.55,.028);box(env,ink,x,3.55,z,.067,.29,.05)}
     else{ring(env,gold,x,3.22,z,.117,.018);beam(env,gold,[x,3.33,z],[x,3.67,z],.015)}
    }
    const x=side*2.74;
    ball(env,lamp,x,3.6,-1.83,.31,.52,.31);
    for(let j=-4;j<=4;j++){let r=.317*Math.sqrt(1-(j*.1/.52)**2);cyl(env,'#793628',x,3.6+j*.1,-1.83,r,r,.018)}
    for(let j of [1,-1])cyl(env,ink,x,3.6+j*.465,-1.83,.166,.166,.105);
    glow(env,tone,x,3.6,-1.57,1.65)
   }
   box(env,'#58252a',0,2.4,-5.7,12,6,.3);
   for(let s of [-1,1]){
    box(env,n?'!#dc452b':'!#ffbd6b',s*2.33,2.95,-5.42,2.82,4.7,.1);
    for(let j=0;j<=8;j++)box(env,ink,s*(.9+j*.355),3,-5.3,j%4?.035:.13,5,.12);
    for(let j=0;j<=8;j++)box(env,ink,s*2.33,.6+j*.55,-5.29,3,.046,.09);
    for(let k=0;k<4;k++){
     let x=s*(1.5+.64*k);cyl(env,ink,x,.19,-3.5,.27,.23,.47);cyl(env,gold,x,.43,-3.5,.29,.29,.045);
     cyl(env,'!#ff6633',x,-.077,-3.5,.23,.32,.1);glow(env,tone,x,.1,-3.15,1.3)
    }
   }
   for(let j=-4;j<=4;j++)box(env,'#271623',j,5.3,-3,.12,.3,9);
   for(let j=0;j<8;j++){box(env,n?'#611020':'#1c263c',-3.5+j,4.64,-4.3,.97,1.14,.08);box(env,gold,-3.5+j,4.22,-4.253,.96,.03,.02);ring(env,gold,-3.5+j,4.61,-4.23,.22,.021)}
  }else{
   ball(env,city?'!#ff5270':'!#c1edff',.15,4.78,-9,2.02,2.02,.26);glow(env,tone,.15,4.78,-8.6,8);
   for(let j=0;j<28;j++){
    let x=rand()*18-9,z=-7-rand()*6,h=1+rand()*(city?9:4);
    if(Math.abs(x)<2.4)h=2;
    if(city){
     box(env,ink,x,h/2-1,z,1,h,1);
     for(let k=0;k<h*2-3;k++)box(env,rand()<.5?lamp:'!#416dcc',x,1+k*.44,z+.51,.69,.045,.02)
    }else cyl(env,'#142244',x,0,z,0,2.5,h*2,6)
   }
   if(!city){
    for(let s of [-1,1])cyl(env,red,s*2.6,2.4,-4.3,.17,.24,5.5);
    box(env,red,0,4.38,-4.3,7,.21,.3);box(env,ink,0,5.05,-4.3,7.6,.39,.51)
   }
  }
  bake(env);return road
 }
 function boss(n){
  const body=group(world,0,0,-2.44),head=group(body,0,2.94,0),arms=[];
  const skin=['#de8856','#a85840','#d39265','#762041'][n],cloth=[white,'#242039','#213978','#23112f'][n],trim=[red,gold,'#49c7db','#ff2843'][n],flare='!'+trim;
  const robe=cyl(body,cloth,0,1.67,0,.96,.61,1.56);robe.scale.z=.61;
  cyl(body,black,0,.55,0,.62,.86,1.05).scale.z=.65;
  cyl(body,trim,0,1.04,0,.691,.633,.32).scale.z=.67;
  cyl(body,skin,0,2.52,0,.3,.29,.47);
  for(let s of [-1,1]){
   beam(body,n===0?'#e1c69d':trim,[.05*s,1.76,.48],[.55*s,2.48,.34],.087);
   box(body,cloth,s*.68,1.84,.24,.47,1.18,.39,-s*.15);
   box(body,n?gold:ink,s*.555,2.17,.476,.26,.032,.035,s*.39);
   ring(body,trim,s*.56,2.09,.49,.101,.024);
   box(body,trim,s*.23,.86,.48,.15,.53,.075,.56*s);
   let arm=group(body,s*.87,2.13,0);
   ball(arm,cloth,0,0,0,.36,.34,.37);
   beam(arm,cloth,[0,0,0],[.31*s,-.56,.52],.354,.274);
   beam(arm,trim,[.21*s,-.4,.37],[.28*s,-.51,.49],.337,.313);
   beam(arm,skin,[.28*s,-.54,.51],[.22*s,-.41,1.36],.227,.164);
   beam(arm,ink,[.23*s,-.43,1.16],[.22*s,-.41,1.29],.208,.198);
   const hand=group(arm,.21*s,-.396,1.42);
   ball(hand,skin,0,0,0,.233,.24,.23);
   for(let j=-1;j<3;j++)ball(hand,skin,s*.07,j*.085-.05,.137,.137,.06,.098);
   if(n===3){
    for(let k=0;k<3;k++)beam(hand,flare,[s*(k-1)*.11,.02,.1],[s*(k-1)*.38,.86+(k%2)*.27,.35],.069,0);
    ring(hand,flare,0,0,.24,.34,.02);glow(hand,'#ff0739',0,.21,.22,1.6);
    for(let j=0;j<3;j++)cyl(arm,trim,0,.14+j*.09,0,.29,.39,.15,7)
   }else if(s===1||n===1){
    const katana=n===2,h=katana?2.36:n===1?1.65:1.32,w=katana?.138:n===1?.245:.43;
    cyl(hand,ink,0,.01,0,.073,.085,.92);
    for(let j=-2;j<3;j++)cyl(hand,gold,0,j*.2,0,.083,.083,.038);
    cyl(hand,gold,0,.46,0,katana?.24:.16,katana?.24:.16,.063);
    let blade=group(hand,0,.49,0);blade.rotation.y=.38*s;
    box(blade,steel,.048-w/2,h*.44,0,w,.88*h,.066);
    box(blade,'!#f7ffff',.042-w,h*.44,0,.04,h*.88,.08);
    box(blade,'#67758e',.04,h*.44,0,.042,.88*h,.073);
    const point=new T.Shape();
    point.moveTo(.04-w,.875*h);point.lineTo(.04,.875*h);point.lineTo(.04,h);point.closePath();
    let tip=new T.ExtrudeGeometry(point,{depth:.066,bevelEnabled:false});tip.translate(0,0,-.033);
    mesh(blade,tip,steel,0,0,0);
    beam(blade,'!#fff7d7',[.032-w,.87*h,0],[.052,h,0],.04,.018);
    for(let q=1;q<4;q++)box(blade,'#334055',-.018,.16+q*.09,.041,.049,.027,.008,.35);
    if(!katana)ball(blade,ink,-w*.48,h*.77,.04,.041,.041,.015)
   }else{
    box(hand,trim,0,0,.175,.23,.067,.14);
    if(n===2)beam(hand,ink,[.24,-.7,0],[-.69,.6,0],.08)
   }
   bake(hand);bake(arm);arms.push({arm,hand,s});
  }
  ball(head,skin,0,.03,0,.534,.601,.48);
  cyl(head,skin,0,-.19,0,.499,.31,.572,10).scale.z=.93;
  for(let s of [-1,1]){
   ball(head,skin,.508*s,-.05,0,.12,.18,.1);
   ball(head,ink,s*.19,.002,.436,.197,.107,.054).rotation.z=s*.21;
   ball(head,n===3?'!#ffe39a':'!#fff7dd',s*.19,0,.471,.16,.064,.034).rotation.z=s*.21;
   ball(head,n===3?red:ink,s*.155,-.001,.5,.057,.072,.018);
   ball(head,'!#ffffff',s*.155-.014,.027,.519,.016,.017,.005);
   box(head,ink,s*.198,.112,.479,.388,.095,.079,s*.31);
   box(head,'#883e36',s*.28,-.14,.407,.144,.022,.037,s*.24);
   if(n===0)ball(head,ink,s*.098,-.25,.438,.146,.045,.04).rotation.z=-s*.25;
   if(n===1||n===3){
    beam(head,n===1?ink:gold,[s*.358,.3,.11],[s*.65,.8,.015],.173,.015);
    box(head,flare,s*.304,-.178,.405,.057,.26,.055,-s*.36)
   }
   if(n===3){
    beam(head,white,[s*.19,-.355,.398],[s*.255,-.166,.534],.063,.002);
    for(let j=0;j<7;j++)beam(head,ink,[s*.31,.14,-.12],[s*(.55+.28*sin(j)),.38+j*.1,-.52+j*.11],.17,.012)
   }
  }
  ball(head,skin,0,-.126,.451,.096,.11,.122);
  box(head,ink,0,-.324,.411,.249,.034,.028,-.03);
  if(n===0){
   cyl(head,white,0,.527,0,.62,.53,.46);
   for(let i=0;i<10;i++)ball(head,white,.436*sin(i*.628),.795,.43*cos(i*.628),.266,.263,.236);
   cyl(head,red,0,.357,0,.58,.55,.138);box(head,gold,0,.36,.574,.134,.133,.035,.786)
  }else if(n===1){
   cyl(head,red,0,.28,0,.583,.57,.19);ball(head,ink,0,.498,-.08,.55,.334,.53);ball(head,ink,0,.81,-.149,.24,.25,.24);
   cyl(head,ink,0,-.315,0,.483,.333,.474,10);
   for(let i=-2;i<=2;i++)box(head,gold,i*.097,-.317,.479-Math.abs(i)*.024,.045,.18,.04);
  }else if(n===2){
   cyl(head,'#bd742b',0,.585,0,.13,1.061,.54,24);
   cyl(head,gold,0,.314,0,1.07,1.07,.042,24);
   for(let j=0;j<18;j++)beam(head,'#754523',[0,.91,0],[1.06*sin(j*.349),.323,1.06*cos(j*.349)],.013);
   cyl(head,ink,0,-.347,0,.46,.37,.42);
   cyl(body,trim,0,2.464,0,.55,.714,.211)
  }else{
   box(head,gold,0,.32,.43,.19,.19,.08,.785);
   for(let j=0;j<3;j++)ring(body,flare,0,2.69,-.52,1.25+j*.17,.018);
   for(let j=0;j<8;j++)box(body,gold,sin(j*.785)*1.48,2.69+cos(j*.785)*1.48,-.5,.15,.15,.05,.785)
  }
  bake(head);bake(body);
  return {body,head,arms}
 }
 function mage(p){
  const g=group(p,0,-.44,0);
  cyl(g,'#264276',0,.37,0,.16,.316,.46,9);
  cyl(g,'!#70ffff',0,.172,0,.306,.318,.036,9);
  ball(g,'#332452',0,.77,0,.31,.315,.302);
  for(let s of [-1,1]){
   ball(g,'#63dce9',s*.22,.985,0,.119,.119,.119);
   beam(g,ink,[.13*s,.22,0],[.17*s,.029,.043],.066);
   beam(g,'#3d65a0',[s*.115,.54,0],[s*.341,.284,0],.098,.071);
   ball(g,'!#b6fffe',s*.36,.29,0,.07,.072,.076);
   beam(g,'#64e7ef',[.08*s,.62,.228],[s*.317,.18,.392],.08,.01)
  }
  ring(g,'!#60fffe',0,.81,.125,.419,.018);
  box(g,'!#7effff',0,.706,.315,.147,.15,.044,PI/4);bake(g)
 }
 const ico=new T.IcosahedronGeometry(.837,1);
 let road,foe,player,hero,shield,marker,slash,face,mode,wind,t0=0;
 const particles=[],chips=[];
 const warning=new T.MeshBasicMaterial({color:0xff271c,transparent:true,opacity:.38,depthWrite:false});
 const spark=new T.MeshBasicMaterial({color:0xffad52,transparent:true,opacity:.9,depthWrite:false,blending:T.AdditiveBlending});
 const whiteM=new T.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false});
 const orb=new T.MeshBasicMaterial({color:0x4effff,wireframe:true,transparent:true,opacity:.28,depthWrite:false});
 function clearDebris(){for(const v of chips){world.remove(v.o);if(v.geom)v.o.geometry.dispose()}chips.length=0}
 function reset(n){
  clearDebris();
  world.traverse(o=>{if(o.userData.batched||o===hero||o.geometry?.type==='TorusGeometry')o.geometry?.dispose();if(o.isSprite||road===o)o.material.dispose()});
  world.clear();particles.length=0;mode=n;seed=311;
  road=scenery(n);foe=boss(n);player=group(world,0,.48,3.17);hero=null;face=null;
  if(n===3)mage(player);
  const shade=floor(player,shadow,0,-.466,0,2.35,2.35);shade.material.opacity=.94;
  floor(player,shadow,.08,-.461,.046,1.54,1.5);
  floor(world,shadow,0,.005,-1.94,4,3.15);
  for(const s of [-1,1])for(let j=0;j<6;j++)floor(world,shadow,2.31*s,-.14,-2+j*1.4,1.34,1.24);
  shield=mesh(player,ico,orb,0,0,0);
  marker=group(world);slash=group(world);
  box(marker,warning,0,0,0,5.3,.103,.01);box(marker,'!#fff4bc',0,0,.014,4.8,.023,.019);
  for(let s of [-1,1]){
   box(marker,'!#ff452c',0,s*.084,.016,5.6,.016,.02);
   box(marker,'!#ff3546',0,s*.51,.013,.071,.071,.01,.785);
   box(marker,'!#fffcd5',0,s*.51,.026,.039,.039,.01,.785);
  }
  box(slash,spark,0,0,0,6,.284,.05);box(slash,whiteM,0,0,.042,6,.078,.032);
  for(let i=0;i<48;i++){
   const m=box(world,i%3?'!#ffbd69':'!#fff3ce',rand()*6-3,rand()*6,-rand()*6,.016,.059,.02);
   particles.push(m)
  }
  wind=group(world);for(let s of [-1,1])for(let j=0;j<5;j++)box(wind,'!#ff3452',s*(1.72+.16*rand()),.07,j*1.8-3,.035,.052,1.1);
  bake(wind)
 }
 function shape(poly){
  const s=new T.Shape(poly.map(([x,y])=>new T.Vector2(x,y)));
  const g=new T.ExtrudeGeometry(s,{depth:.79,bevelEnabled:true,bevelSize:.009,bevelThickness:.013,bevelSegments:1});
  g.translate(0,0,-.395);return g
 }
 function tofu(poly){
  if(mode===3)return;
  if(hero){player.remove(hero);hero.geometry.dispose()}
  hero=mesh(player,shape(poly),'#fff1ce',0,0,0);
  if(face)player.remove(face);
  face=group(player);let x=0,y=0;
  for(const p of poly){x+=p[0];y+=p[1]}
  face.position.set(x/poly.length,y/poly.length,.416);
  for(let s of [-1,1]){
   ball(face,ink,s*.142,.024,0,.044,.061,.029);
   ball(face,red,s*.206,-.052,.001,.057,.024,.01)
  }
  box(face,ink,0,-.046,0,.074,.019,.02);
  let rad=1;
  poly.forEach(([a,b],j)=>{let [c,d]=poly[(j+1)%poly.length];rad=Math.min(rad,Math.abs((c-a)*(face.position.y-b)-(d-b)*(face.position.x-a))/Math.hypot(c-a,d-b))});
  face.scale.setScalar(Math.min(1,rad*3.5))
 }
 function hit(poly,x,dir,guard){
  if(poly&&poly.length>=3&&mode!==3&&!guard){
   const o=mesh(world,shape(poly),'#ffdfa8',x,.52,3.19);
   chips.push({o,geom:true,v:dir*3,y:2.9,t:1})
  }
  for(let j=0;j<13&&chips.length<90;j++){
   const o=box(world,guard?'!#aaffff':j%2?'!#ffce72':'!#fff7eb',x,.65,3.4,.031,.122,.03);
   chips.push({o,v:rand()*9-4.5,y:rand()*5,t:.35+rand()*.26})
  }
 }
 function resize(low){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  camera.aspect=w/h;camera.fov=Math.max(52,2*Math.atan(.247/camera.aspect)*180/PI);camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,low?1:1.75,Math.sqrt((low?365000:1050000)/(w*h))));renderer.setSize(w,h,false)
 }
 function draw(a,dt){
  t0+=dt;const t=t0,home=a.home,impact=a.flash,atk=a.attack;
  const {body,head,arms}=foe;
  body.position.y=sin(t*2.8)*.036;
  body.rotation.y=(a.x*.13+sin(t*1.74)*.055)+(atk?.side||1)*(.5*impact-.28*a.windup);
  head.rotation.x=.095+.065*sin(t*2.9)+impact*.18;head.rotation.y=sin(t)*.082;
  for(let {arm,hand,s} of arms){
   const active=mode===1||mode===3?s===(atk?.side||1):s===1;
   const lift=active?a.windup:0,fall=active?impact:0;
   arm.rotation.x=-.08+.052*sin(t*2.7+s)-lift*1.14+fall*.32;
   arm.rotation.y=s*(-.165+cos(t*1.3)*.07+lift*.29-fall*.76);
   hand.rotation.z=s*(mode===3?-.25:(mode===0?.067:.2)+.049*sin(t*2)+lift*.33-fall*1.91);
  }
  road.material.map.offset.y=a.travel*.31;
  player.position.x=a.x;player.rotation.y=mode===3?-a.x*.13:0;
  shield.visible=a.shield>0;shield.rotation.y=t;shield.rotation.z=t*.43;
  wind.visible=a.rage>0;wind.position.z=(t*8)%1.8;
  marker.visible=!!atk;slash.visible=impact>0;
  if(atk){
   marker.position.set(atk.x,.48,3.65);marker.rotation.z=atk.angle;
   marker.scale.y=1.38-.68*a.windup;
   warning.opacity=.32+.24*sin(t*19)+.26*a.windup
  }
  if(impact){slash.position.set(a.last.x,.48,3.69);slash.rotation.z=a.last.angle;whiteM.opacity=impact;spark.opacity=impact*.64;slash.scale.y=impact+.32}
  for(let j=chips.length-1;j>=0;j--){
   let c=chips[j];c.t-=dt;c.o.position.x+=dt*c.v;c.y-=dt*10;c.o.position.y+=dt*c.y;c.o.position.z+=dt*.8;c.o.rotation.z+=dt*c.v*1.6;
   if(c.t<0||c.o.position.y<-.4){world.remove(c.o);if(c.geom)c.o.geometry.dispose();chips.splice(j,1)}
  }
  for(let [j,m] of particles.entries()){
   m.position.y=(m.position.y+dt*(.34+j%5*.14))%6;m.position.x+=sin(j+t*.9)*dt*.135;m.rotation.z=t+j
  }
  camera.position.set((home?sin(t*.43)*.17:0)+a.shake*sin(106*t),home?3.8:4.25,home?6.45:9.4);
  camera.rotation.set(home?-.258:-.31+a.shake*.1,home?camera.position.x*.115:0,0);
  renderer.render(scene,camera)
 }
 return {reset,tofu,hit,draw,resize,clearDebris}
}
