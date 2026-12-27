'use strict';
// Local vector puppets. All joints are in a 120 × 100 drawing space.
const motionKind=name=>{
  const n=String(name).toLowerCase();
  const match=[
    [/course à pied/,'run'],[/marche/,'walk'],[/vélo/,'bike'],[/elliptique/,'ellipse'],
    [/rameur/,'row'],[/natation/,'swim'],[/développé (couché|incliné|au sol)|barre au front|écartés/,'bench'],
    [/presse à cuisses/,'press'],[/fente/,'lunge'],[/pont fessier/,'bridge'],
    [/soulevé de terre/,'hinge'],[/mollets/,'calf'],[/leg curl/,'legcurl'],[/leg extension/,'legext'],
    [/squat/,'squat'],[/pompes.*mur/,'wall'],[/pompes/,'push'],[/gainage/,'plank'],[/dead bug/,'bug'],[/crunch/,'crunch'],
    [/tractions/,'pull'],[/tirage vertical/,'pulldown'],[/rowing|tirage horizontal|tirage avec|face pull/,'cable'],
    [/inversés|en w/,'back'],[/curl/,'curl'],[/dips/,'dip'],[/extension triceps/,'triceps'],
    [/élévations|oiseau|cercles/,'raise'],[/épaules|glissés/,'overhead'],[/pec deck|poitrine/,'chest']
  ];
  return match.find(([pattern])=>pattern.test(n))?.[1]||'ready';
};
function sprite(name){
  return `<canvas aria-hidden="true" class="bean" width="300" height="250" data-pose="${motionKind(name)}"></canvas>`;
}
function drawBean(canvas,cycle){
  const g=canvas.getContext('2d'),kind=canvas.dataset.pose;
  const ink='#101114',far='#46464b',accent='#ec5425',metal='#72777c';
  const a=cycle*Math.PI*2,s=Math.sin(a),c=Math.cos(a),q=(1-c)/2;
  g.setTransform(2.5,0,0,2.5,0,0);g.clearRect(0,0,120,100);
  g.translate(5,9);g.scale(.91,.91);
  g.lineJoin=g.lineCap='round';
  function line(points,w=6,color=ink){
    g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.strokeStyle=color;g.lineWidth=w;g.stroke();
  }
  function disk(x,y,r,color=ink,h=r){
    g.fillStyle=color;g.beginPath();g.ellipse(x,y,r,h,0,0,7);g.fill();
  }
  function ring(x,y,r,w,color){
    g.beginPath();g.arc(x,y,r,0,7);g.lineWidth=w;g.strokeStyle=color;g.stroke();
  }
  function weight([x,y],r=6){
    disk(x,y,r,accent);ring(x,y,r,1.8,ink);disk(x,y,r*.33,ink);
  }
  function body(hip,shoulder,head){
    line([hip,shoulder],14);disk(...shoulder,8);
    disk(...head,10);line([[head[0]-5,head[1]-5],[head[0]-3,head[1]-6]],1.8,'#ffffff70');
  }
  // Solve the bend from the two endpoints, keeping the limb lengths constant.
  function bend([x,y],[u,v],len,side){
    const dx=u-x,dy=v-y,d=Math.hypot(dx,dy)||1;
    const k=side*Math.sqrt(Math.max(0,len*len-d*d/4))/d;
    return [(x+u)/2-k*dy,(y+v)/2+k*dx];
  }
  function limb(from,to,len,side,w=6,color=ink){
    line([from,bend(from,to,len,side),to],w,color);
  }
  const foot=(p,color=ink)=>line([p,[p[0]+7,p[1]+1]],6,color);
  const bench=(x,y,end)=>{
    line([[x+7,89],[x+7,y],[end-7,y],[end-7,89]],4,metal);
    line([[x,y],[end,y]],6,ink);
  };
  if(kind!=='swim')disk(60,92,44,'#15192114',3);
  if(kind==='run'||kind==='walk'){
    const run=kind==='run',lift=run?6:2,y=52-Math.abs(s)*lift;
    const hip=[55,y],sh=[run?65:58,y-24];
    function stride(sign,color){
      const swing=sign*s,up=Math.max(0,c*sign);
      const ankle=[54+swing*(run?23:19)-up*(run?25:6),87-up*(run?25:10)-Math.abs(s)*(run?3:2)];
      limb(hip,ankle,22,-1,7,color);foot(ankle,color);
      const elbow=[sh[0]-4-swing*17,sh[1]+16-Math.abs(s)*4];
      line([sh,elbow,[elbow[0]+(run?14:7),elbow[1]+(run?-5:12)-swing*10]],5.8,color);
    }
    stride(1,far);body(hip,sh,[sh[0]+4,sh[1]-17]);stride(-1,ink);
    line([[12,y],[25,y]],3,accent);line([[20,y-8],[30,y-8]],2,accent);return;
  }
  if(kind==='bike'){
    for(const x of [25,95]){
      ring(x,71,19,4,ink);disk(x,71,3);
      for(let j=0;j<3;j++){const v=a+j*Math.PI/3;line([[x-17*Math.cos(v),71-17*Math.sin(v)],[x+17*Math.cos(v),71+17*Math.sin(v)]],1,'#1113')}
    }
    const hip=[45,40],sh=[70,28];
    line([[25,71],[48,48],[58,71],[25,71],[79,47],[95,71]],3,accent);
    line([[48,48],[79,47],[58,71]],3,accent);line([[80,49],[85,39],[78,39]],4);
    line([[34,45],[51,45]],4);
    for(const dir of [-1,1]){
      const pedal=[57+dir*11*s,70+dir*11*c];
      line([[57,70],pedal],3,metal);
      limb(hip,pedal,21,-1,6,dir===1?ink:far);foot(pedal);
    }
    body(hip,sh,[80,14]);line([sh,[74,40],[85,39]],5);return;
  }
  if(kind==='ellipse'){
    line([[14,91],[105,91],[92,57],[91,35]],4,metal);ring(25,75,13,4,accent);
    for(const dir of [-1,1]){
      const end=[57+dir*17*s,76+dir*6*c],hand=[85-dir*12*s,34];
      line([[25,75],end,[92,55],hand,[hand[0],22]],3,metal);
      const color=dir===1?ink:far;
      limb([55,48],end,20,-1,7,color);foot(end,color);
      limb([58,28],hand,20,1,5,color);
    }
    body([55,48],[58,28],[60,11]);return;
  }
  if(kind==='swim'){
    const sh=[74,53+3*c];
    line([[18,53+6*s],[43,55],sh],11);
    for(const dir of [-1,1]){
      const angle=a+dir*Math.PI/2;
      const elbow=[74+19*Math.cos(angle),sh[1]+20*Math.sin(angle)];
      line([sh,elbow,[elbow[0]+18*Math.cos(angle+.5),elbow[1]+18*Math.sin(angle+.5)]],6,dir===1?ink:far);
    }
    disk(92,45+3*c,10);
    for(const y of [62,75]){
      const wave=Array.from({length:51},(_,i)=>[9+i*2,y+2.7*Math.sin(i*.48-a)]);
      line(wave,9,'white');line(wave,3,y===62?ink:accent);
    }return;
  }
  if(kind==='row'||kind==='cable'||kind==='chest'){
    const rowing=kind==='row',chest=kind==='chest';
    const hip=[rowing?57-27*q:35,65],sh=[hip[0]+(rowing?14-24*q:1),38];
    const hand=[sh[0]+(chest?10+27*q:37-25*q),44+6*q];
    line([[9,86],[110,86]],5,metal);line([[hip[0]-10,71],[hip[0]+10,71]],5);
    if(rowing){disk(100,70,15,far);ring(100,70,10,3,accent)}
    else line([[103,86],[103,22],[96,22]],5,metal);
    line([[100,53],hand],2,accent);
    limb(hip,[76,79],25,-1,7);foot([76,79]);
    body(hip,sh,[sh[0]+3,21]);limb(sh,hand,19,1);disk(...hand,4,accent);return;
  }
  if(kind==='wall'){
    const sh=[64+16*q,36],hip=[47+8*q,60];
    line([[100,12],[100,91]],5,metal);
    line([[31,86],hip],8);foot([31,86]);
    body(hip,sh,[sh[0]+7,20]);limb(sh,[96,36],17,1);disk(96,36,4,accent);return;
  }
  if(kind==='bench'){
    bench(12,65,82);
    line([[72,58],[91,61],[94,86]],8);foot([94,86]);
    body([71,56],[39,55],[20,53]);
    const hand=[40,17+24*q];
    limb([41,56],hand,20,1,7);
    line([[hand[0]-17,hand[1]-4],[hand[0]+17,hand[1]+4]],4);
    for(const i of [-1,1])weight([hand[0]+14*i,hand[1]+3*i],7);
    return;
  }
  if(['push','plank','crunch','bug','bridge','back'].includes(kind)){
    line([[8,91],[112,91]],4,accent);
    if(kind==='push'||kind==='plank'||kind==='back'){
      const h=kind==='back'?78-11*q:kind==='push'?48+21*q:63;
      const sh=[80,h],hip=[48,(h+84)/2];
      line([[12,87],hip],8);body(hip,sh,[98,h-3]);
      if(kind==='back')line([sh,[72,h-12],[88,h-17]],5);
      else if(kind==='plank')line([sh,[80,86],[102,86]],6);
      else limb(sh,[85,86],20,1);
    }else{
      const hip=[59,80-(kind==='bridge'?19*q:0)],sh=[33,79-(kind==='crunch'?16*q:0)];
      body(hip,sh,[16,sh[1]-5]);limb(hip,kind==='bug'?[85,43+18*q]:[96,85],26,-1,8);
      line([sh,kind==='bridge'?[59,85]:[44+15*q,sh[1]-30]],6);
    }return;
  }
  if(kind==='press'){
    line([[11,48],[34,80],[110,46]],5,metal);
    body([38,71],[25,49],[19,32]);
    const ankle=[78+13*q,48-14*q];limb([38,71],ankle,33,-1,8);
    line([[ankle[0]-6,ankle[1]-12],[ankle[0]+10,ankle[1]+12]],6,accent);return;
  }
  if(['squat','lunge','calf','hinge','legcurl','legext'].includes(kind)){
    const squatting=kind==='squat'||kind==='lunge',seated=kind==='legext';
    const y=seated?60:squatting?49+16*q:kind==='calf'?50-7*q:49;
    const hip=[squatting?55-11*q:seated?34:52,y];
    const sh=[hip[0]+(kind==='hinge'?24*q:squatting?3+12*q:0),y-23+(kind==='hinge'?15*q:0)];
    if(seated)bench(18,68,58);
    if(kind==='lunge')limb(hip,[21,86],25,-1,7,far);
    if(seated||kind==='legcurl'){
      const knee=[seated?62:55,seated?60:68],r=(seated?1:-1)*q*1.5;
      const end=[knee[0]+21*Math.sin(r),knee[1]+21*Math.cos(r)];
      if(!seated)line([hip,[44,87]],7,far);
      line([hip,knee,end],8);foot(end);disk(...end,4,accent);
    }else{
      const ankle=[kind==='lunge'?80:60,kind==='calf'?87-q*7:87];
      limb(hip,ankle,20,-1,8);foot(ankle);
    }
    body(hip,sh,[sh[0]+4,sh[1]-16]);
    if(kind==='hinge'){line([sh,[sh[0],sh[1]+32]],6);weight([sh[0],sh[1]+32])}
    else line([sh,[sh[0]+14,sh[1]+13],[sh[0]+23,sh[1]+3]],6);
    return;
  }
  const pulling=kind==='pull'||kind==='pulldown',dip=kind==='dip';
  const y=pulling?46-16*q:dip?29+14*q:kind==='overhead'?40:30;
  if(pulling)line([[24,11],[96,11]],5,accent);
  if(dip)line([[19,63],[101,63]],5,accent);
  body([60,y+23],[60,y],[60,y-17]);
  for(const sign of [-1,1]){
    const x=60+sign*10,sh=[x,y+2];
    line([[60,y+22],[x,y+36],[x,Math.min(87,y+56)]],7);
    line([[x,Math.min(87,y+56)],[x+sign*6,Math.min(88,y+57)]],6);
    const hand=[60+sign*25,11];
    if(pulling||dip){hand[1]=dip?63:11;limb(sh,hand,21,sign,6);continue}
    const elbow=[x+sign*5,y+18];
    if(kind==='curl'){
      const r=q*2.7;hand[0]=elbow[0]+sign*15*Math.sin(r);hand[1]=elbow[1]+15*Math.cos(r);
    }else if(kind==='raise'){
      hand[0]=x+sign*(5+26*Math.sin(q*1.57));hand[1]=y+31*Math.cos(q*1.57);
      elbow[0]=(hand[0]+x)/2;elbow[1]=(hand[1]+y)/2+4;
    }else if(kind==='overhead'){
      hand[0]=x+sign*13;hand[1]=y-6-22*q;elbow[0]=x+sign*20;elbow[1]=y+6-19*q;
    }else if(kind==='triceps'){
      hand[0]=x+sign*(16-12*q);hand[1]=y+5+28*q;
    }else{hand[0]=x;hand[1]=y+26;elbow[0]=x+sign*8}
    line([sh,elbow,hand],6);
    if(kind!=='ready')weight(hand,5);
  }
}

const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
const visibleBeans=new Set();
let beanFrame=0,lastPaint=0;
function movingBeans(){return !reducedMotion.matches&&p.motionOff!==true}
function animateBeans(now){
  beanFrame=0;
  if(!movingBeans()||document.hidden||!visibleBeans.size)return;
  if(now-lastPaint>=50){
    for(const canvas of visibleBeans){
      if(!canvas.isConnected){visibleBeans.delete(canvas);continue}
      const ms=({run:880,walk:1250,bike:1100,ellipse:1550,swim:1600,row:2000})[canvas.dataset.pose]||2400;
      drawBean(canvas,(now%ms)/ms);
    }
    lastPaint=now;
  }
  beanFrame=requestAnimationFrame(animateBeans);
}
function startBeans(){
  if(!beanFrame&&movingBeans()&&!document.hidden&&visibleBeans.size)beanFrame=requestAnimationFrame(animateBeans);
}
const beanObserver=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.isIntersecting&&entry.target.isConnected)visibleBeans.add(entry.target);
    else visibleBeans.delete(entry.target);
  }
  startBeans();
});
function refreshBeans(){
  beanObserver.disconnect();visibleBeans.clear();
  document.querySelectorAll('canvas.bean').forEach(canvas=>{
    drawBean(canvas,.16);beanObserver.observe(canvas);
  });
  document.querySelectorAll('.motionSwitch').forEach(btn=>{
    btn.textContent=reducedMotion.matches?'Animations réduites par l’appareil':movingBeans()?'Mettre en pause':'Animer les personnages';
    btn.disabled=reducedMotion.matches;
    btn.setAttribute('aria-pressed',String(movingBeans()));
  });
}
function toggleBeans(){p.motionOff=!p.motionOff;save();refreshBeans()}
reducedMotion.addEventListener('change',refreshBeans);
document.addEventListener('visibilitychange',startBeans);
function motionButton(){return '<button type="button" class="pill motionSwitch" onclick="toggleBeans()"></button>'}
function cardioChooser(id,current){
  return `<fieldset class="sportPick"><legend>Mon cardio</legend>
    <input type="hidden" id="${id}" value="${esc(current)}">
    <div class="sportTiles">${sports.map(name=>`<button type="button" aria-pressed="${name===current}" data-sport="${name}" onclick="chooseCardio(this)">${sprite(name)}${name}</button>`).join('')}</div>
    ${motionButton()}</fieldset>`;
}
function chooseCardio(button){
  const field=button.closest('.sportPick');
  field.querySelector('input').value=button.dataset.sport;
  field.querySelectorAll('[data-sport]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
}
function mountSports(app){
  if(page==='sport'){
    const t=session();
    app.querySelectorAll('details.trainingbox').forEach((box,i)=>{
      box.querySelector('summary').insertAdjacentHTML('afterbegin',sprite(t.exercises[i].name));
    });
    app.querySelectorAll('button[data-move]').forEach(btn=>btn.insertAdjacentHTML('afterbegin',sprite(btn.dataset.move)));
    const briefing=app.querySelector('.briefing');
    if(briefing){
      if(t.prescription?.cardio)briefing.querySelector('.aerobic')?.insertAdjacentHTML('afterbegin',sprite(t.prescription.sport));
      briefing.insertAdjacentHTML('beforeend',motionButton());
    }
    const select=$('exerciseChoice');
    select?.insertAdjacentHTML('afterend','<div id="movePreview"></div>');
    select?.addEventListener('change',()=>{
      $('movePreview').innerHTML=select.value&&select.value!=='custom'?sprite(select.value):'';
      refreshBeans();
    });
  }
  refreshBeans();
}
