'use strict';
let expandedExercise=0;
const sections={
  home:{home:'Aujourd’hui',calendar:'Planning'},
  nutrition:{nutrition:'Journal',cuisine:'Recettes',courses:'Courses'},
  sport:{sport:'Séance',programme:'Plan',progress:'Performances'},
  weight:{weight:'Mesures',connect:'Santé',journal:'Carnet'},
  profil:{profil:'Profil',avatar:'Avatar',bilan:'Bilan'}
};
const mainTabs=Object.keys(sections).map(id=>{
  const [,icon,label]=tabs.find(t=>t[0]===id);
  return [id,icon,id==='weight'?'Suivi':label];
});
function parentTab(id){return Object.keys(sections).find(k=>sections[k][id])}
function fold(card,title){
  if(!card||card.tagName==='DETAILS')return;
  const details=document.createElement('details');
  const summary=document.createElement('summary');
  summary.textContent=title;
  details.className='card fold';
  card.replaceWith(details);
  card.classList.remove('card');
  details.append(summary,card);
}
function organize(app){
  const cards=[...app.querySelectorAll(':scope > div.card')];
  const menu=sections[parentTab(page)];
  if(Object.keys(menu).length>1){
    const row=document.createElement('div');
    row.className='subnav';
    for(const [id,title] of Object.entries(menu)){
      const button=document.createElement('button');
      button.textContent=title;
      button.setAttribute('aria-pressed',String(id===page));
      button.onclick=()=>go(id);
      row.append(button);
    }
    app.prepend(row);
  }
  if(page==='home'){
    ['Programme du jour','Évolution de mon poids','Mes trophées'].forEach((label,i)=>fold(cards[i],label));
    const hero=app.querySelector('.hero');app.querySelector('.row.section').insertAdjacentHTML('afterend',morning());
    if(selected!==dateStr(new Date())){
      hero.querySelector('.actions').firstElementChild.outerHTML='<button class="btn" onclick="go(\'sport\')">Voir cette séance</button>';
    }
  }
  if(page==='progress')app.querySelector('h1').nextElementSibling.insertAdjacentHTML('afterend',cardioHistory());
  if(page==='nutrition'||page==='bilan')app.insertAdjacentHTML('beforeend',supplementNote());
  if(page==='cuisine')app.querySelector('details').open=true;
  if(page==='nutrition'){
    for(const card of cards){
      const title=card.querySelector('h2')?.textContent;
      if(['Mes repères nutritionnels','Balance hebdomadaire · journal'].includes(title))fold(card,title);
    }
  }
  if(page==='sport'){
    fold(cards.at(-2),'Séances terminées');
    fold(cards.at(-1),'Mes trophées');
    if(!app.querySelector('details.trainingbox[open]'))app.querySelector('.trainingbox')?.setAttribute('open','');
  }
  if(page==='courses')fold(cards.at(-1),'Comparer les prix');
  if(page==='weight')fold(cards.at(-1),'Historique des pesées');
  if(page==='connect')for(const card of cards.slice(-3))fold(card,card.querySelector('h2').textContent);
  if(page==='profil')fold(cards.at(-1),'Sauvegardes et confidentialité');
  tickInterval();
}

function drivePanel(list,checked){
  const pending=list.filter(([id])=>!checked[id]);
  if(!pending.length)return '<p class="notice">Aucun article restant à acheter.</p>';
  return `<details class="drive"><summary>Carrefour · ${pending.length} à acheter</summary>
  <div class="actions"><button class="btn" onclick="copyText(remainingList())">Copier les manquants</button>
  ${navigator.share?'<button class="pill" onclick="shareList()">Partager</button>':''}</div>
  <p class="muted">Ouvre chaque recherche pour choisir le format et ajouter le produit toi-même. Le partage transmet uniquement la liste à l’application choisie.</p>
  ${pending.map(([,x])=>`<a class="entry link" target="_blank" rel="noopener noreferrer" href="https://www.carrefour.fr/s?q=${encodeURIComponent(x.name)}">${esc(x.name)} · ${esc(x.n)} ${esc(x.u)} ↗</a>`).join('')}</details>`;
}
function remainingList(){
  const checked=p.shopping[weekStart(selected)]||{};
  return shoppingList().filter(([id])=>!checked[id]).map(([,x])=>x.name+' · '+x.n+' '+x.u).join('\n');
}
async function shareList(){
  const text=remainingList();
  try{await navigator.share({title:'Courses',text})}
  catch(e){if(e.name!=='AbortError')copyText(text)}
}

// Exercise names and units must both match. Group duplicate movements by day.
let chosenMovement='',chartMetric='max';
function showExercise(index){
  const e=session().exercises[index];
  chosenMovement=JSON.stringify([e.name,e.kind==='time']);
  chartMetric='max';go('progress');
}
function progressPage(){
  const history=new Map();
  for(const [date,t] of Object.entries(p.training).sort(([a],[b])=>a.localeCompare(b))){
    for(const e of t.exercises||[]){
      const key=JSON.stringify([e.name,e.kind==='time']);
      if(!history.has(key))history.set(key,new Map());
      if(!t.done||!validSets(e).length)continue;
      const days=history.get(key);
      if(!days.has(date))days.set(date,{...e,sets:[]});
      days.get(date).sets.push(...validSets(e));
    }
  }
  const keys=[...history.keys()].sort((a,b)=>history.get(b).size-history.get(a).size);
  let html=heading('SPORT','Performances','Évolution par exercice · séances terminées uniquement.');
  if(!keys.length)return html+'<div class="card">Enregistre une série dans Sport, puis termine ta séance pour voir ta progression.</div>';
  if(!history.has(chosenMovement))chosenMovement=keys[0];
  const [,time]=JSON.parse(chosenMovement);
  const metrics=time?{max:'Meilleur temps',vol:'Temps cumulé'}:{max:'Charge max.',vol:'Volume',reps:'Répétitions'};
  if(!metrics[chartMetric])chartMetric='max';
  const unit=time?'s':chartMetric==='reps'?'rép.':'kg';
  const rows=[...history.get(chosenMovement)].map(([date,e])=>({date,e,...exercisePerformance(e)}));
  html+=`<div class="card"><label for="movement">Exercice</label><select id="movement" onchange="chosenMovement=this.value;chartMetric='max';render()">
  ${keys.map(k=>`<option value="${esc(k)}" ${chosenMovement===k?'selected':''}>${esc(JSON.parse(k)[0])} · ${JSON.parse(k)[1]?'temps':'séries'}</option>`).join('')}</select>
  <div class="actions">${Object.entries(metrics).map(([m,title])=>`<button class="pill ${chartMetric===m?'active':''}" onclick="chartMetric='${m}';render()">${title}</button>`).join('')}</div>`;
  if(!rows.length)return html+'<p>Termine une séance avec au moins une série complète pour cet exercice.</p></div>';
  const last=rows.at(-1)[chartMetric],best=Math.max(...rows.map(r=>r[chartMetric]));
  const delta=last-rows.at(-2)?.[chartMetric];
  const num=n=>n.toLocaleString('fr-FR',{maximumFractionDigits:2});
  const short=d=>d.slice(8)+'/'+d.slice(5,7);
  const recent=rows.slice(-12);
  html+=`<div class="stats"><div>Dernière séance<strong>${num(last)} ${unit}</strong></div><div>Record<strong>${num(best)} ${unit}</strong></div></div>
  <p>${rows.length>1?(delta>0?'+':'')+num(delta)+' '+unit+' depuis la précédente':'Première référence enregistrée'}</p>
  <div class="bars">${recent.map(r=>`<div title="${esc(r.date)} · ${num(r[chartMetric])} ${unit}"><i style="height:${Math.max(2,100*r[chartMetric]/(best||1))}%"></i></div>`).join('')}</div>
  <div class="row"><small>${esc(short(recent[0].date))}</small><small>${recent.length} séance(s)</small><small>${esc(short(recent.at(-1).date))}</small></div>
  ${chartMetric==='vol'&&!time?'<p class="muted">Volume = somme des charges × répétitions par série. Pour le poids du corps, privilégie les répétitions.</p>':''}</div>`;
  return html+'<div class="card"><h2>Détail des séries</h2>'+rows.reverse().map(r=>
    `<div class="entry"><div><b>${esc(fmt(r.date))} ${esc(r.date.slice(0,4))}</b><p class="muted">${r.e.sets.map(s=>time?num(+s.sec)+' s':num(+s.kg)+' kg × '+num(+s.reps)).join(' · ')}</p></div>
    <button class="pill" data-day="${esc(r.date)}" onclick="selected=this.dataset.day;month=selected.slice(0,7);go('sport')">Voir</button></div>`).join('')+'</div>';
}

// Store deadlines instead of counting ticks, including across reloads.
const mmss=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
function priorButton(e,i){
  const old=recordRows(e.name).find(row=>row.e.kind===e.kind&&validSets(row.e).length);
  if(!old||e.kind==='time'||session().done||validSets(e).length||!e.sets.some(row=>row.kg===''))return '';
  return `<button class="pill prior" onclick="reuseLoads(${i})">Reprendre les charges du ${esc(fmt(old.date))}</button>`;
}
function reuseLoads(i){
  const e=session().exercises[i];
  const old=recordRows(e.name).find(row=>row.e.kind===e.kind&&validSets(row.e).length);
  if(!old)return;
  const sets=validSets(old.e);
  const field='kg';
  for(const [j,row] of e.sets.entries()){
    if(row[field]===''&&sets[j])row[field]=sets[j][field];
  }
  save();render();
}
function timerDay(){return Object.keys(p.training).find(d=>p.training[d]?.interval)}
function intervalPanel(t){
  const options=(k,values)=>values.map(v=>`<option value="${v}" ${(p[k]||90)===v?'selected':''}>${mmss(v)}</option>`).join('');
  return `<div class="interval">
  <button class="btn dark" onclick="beginInterval(false)">Repos · ${mmss(p.restSec||90)}</button>
  <details><summary>Cycles et alertes</summary>
  <div class="fields">
  <label>Effort<select onchange="p.workSec=+this.value;save()">${options('workSec',[20,30,45,60,90,120,180])}</select></label>
  <label>Repos<select onchange="p.restSec=+this.value;save();this.closest('.interval').querySelector('button').textContent='Repos · '+mmss(p.restSec)">${options('restSec',[15,30,45,60,75,90,120,150,180,240,300])}</select></label>
  <label>Séries<select onchange="p.rounds=+this.value;save()">${Array.from({length:12},(_,i)=>`<option ${i+1===(p.rounds||3)?'selected':''}>${i+1}</option>`).join('')}</select></label></div>
  <button class="btn" onclick="beginInterval(true)">Lancer les cycles</button>
  <p>Chaque série comprend un effort et un repos. Les cycles ne remplissent pas ton carnet automatiquement.</p>
  <label class="foodcheck"><input type="checkbox" ${p.buzz!==false?'checked':''} onchange="p.buzz=this.checked;save()">Vibrer si possible</label>
  <button class="pill" onclick="testAlert(this)">${p.alerts?'Désactiver les notifications':'Activer et tester les notifications'}</button>
  <p class="muted">Garde la page visible. L’écran reste allumé si le navigateur le permet. Pour la montre, autorise le relais des notifications du navigateur sur ton téléphone. Aucune liaison directe.</p></details></div>`;
}
let screenLock;
async function keepAwake(){
  if(!navigator.wakeLock)return;
  const t=p.training[timerDay()];
  if(!t?.interval?.end||document.hidden){await screenLock?.release().catch(()=>{});screenLock=null;return}
  if(!screenLock||screenLock.released){
    try{screenLock=await navigator.wakeLock.request('screen')}catch{}
  }
}
async function notifyCue(text){
  if(p.buzz!==false)navigator.vibrate?.([180,80,220]);
  if(!p.alerts||!window.Notification||Notification.permission!=='granted')return false;
  try{
    const registration=await navigator.serviceWorker.getRegistration('./');
    if(!registration?.active||registration.scope!==new URL('./',location.href).href)return false;
    await registration.showNotification('IMPULSION',{body:text,tag:'impulsion-interval',renotify:true,silent:p.buzz===false,...(p.buzz===false?{}:{vibrate:[160,80,200]})});
    return true;
  }catch{return false}
}
async function testAlert(btn){
  const profile=p;
  if(p.alerts){p.alerts=false;save();btn.textContent='Activer et tester les notifications';return}
  try{
    if(!window.Notification||!navigator.serviceWorker||await Notification.requestPermission()!=='granted')throw Error();
    await navigator.serviceWorker.register('./alerts.js');
    await navigator.serviceWorker.ready;
    if(p!==profile)return;
    p.alerts=true;
    if(!await notifyCue('Test · alerte de récupération'))throw Error();
    save();btn.textContent='Désactiver les notifications';
  }catch{profile.alerts=false;alert('Notifications indisponibles. Le signal visuel reste actif.')}
}
function freezeInterval(t){
  if(t.interval?.end){t.interval.left=Math.max(0,t.interval.end-Date.now());delete t.interval.end}
}
function resumeInterval(t){
  if(t.interval?.left!=null){t.interval.end=Date.now()+t.interval.left;delete t.interval.left}
}
function restAfter(i,j){
  const e=session().exercises[i];
  if(!validSets(e).includes(e.sets[j])){
    alert(e.kind==='time'?'Indique les secondes de cette série.':'Indique la charge (0 au poids du corps) et les répétitions.');return;
  }
  beginInterval(false,j+1);
}
function beginInterval(cycles,after=0,cardioRounds=0){
  const other=timerDay()||activeDay();
  if(other&&other!==selected){alert('Termine la séance précédente avant de continuer.');return}
  const t=session();
  if(t.done)return;
  if(t.interval&&!t.interval.finished&&!confirm('Remplacer le minuteur en cours ?'))return;
  const work=cardioRounds?30:p.workSec||90,rest=cardioRounds?90:p.restSec||90;
  t.started ||= Date.now();
  t.interval={work,rest,after,round:1,total:cardioRounds||(cycles?p.rounds||3:1),phase:cycles?'effort':'repos',end:Date.now()+1000*(cycles?work:rest)};
  save();render();keepAwake();
}
function cancelCue(){
  const t=p.training[timerDay()];
  if(t){delete t.interval;save()}
  $('cue').hidden=true;document.body.classList.remove('timing');keepAwake();
}
function pauseCue(){
  const t=p.training[timerDay()];
  if(!t?.interval)return;
  if(t.interval.end)freezeInterval(t);
  else if(t.started)resumeInterval(t);
  else {openWorkout();toggleClock();return}
  save();tickInterval();
}
function extendCue(){
  const c=p.training[timerDay()]?.interval;
  if(c?.end){c.end+=15000;save();tickInterval()}
}
function tickInterval(){
  const box=$('cue'),c=p.training[timerDay()]?.interval;
  if(!c){
    if(!box.hidden){box.hidden=true;document.body.classList.remove('timing');keepAwake()}
    return;
  }
  const now=Date.now();
  let changed=false;
  while(c.end&&c.end<=now){
    changed=true;
    if(c.phase==='effort'){c.phase='repos';c.end+=c.rest*1000}
    else if(c.round<c.total&&c.round<12){c.phase='effort';c.round++;c.end+=c.work*1000}
    else{delete c.end;c.finished=true}
  }
  const title=c.finished?(c.total>1?'Cycles terminés':'Repos terminé · à toi !'):
    (c.phase==='effort'?'Effort':'Repos')+(c.after?' · après série '+c.after:c.total>1?' · série '+c.round+'/'+c.total:'')+(c.left!=null?' · pause':'');
  if(changed){save();notifyCue(title);keepAwake()}
  const state=title+!!c.finished;
  if(box.hidden||box.dataset.state!==state){
    box.hidden=false;box.dataset.state=state;
    document.body.classList.add('timing');
    box.className=c.finished?'ready':c.phase;
    box.innerHTML=`<div><span role="status">${esc(title)}</span><strong id="remaining"></strong></div>
      ${!c.finished?`<button onclick="pauseCue()" aria-label="${c.end?'Suspendre le minuteur':'Relancer le minuteur'}"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor"><path d="${c.end?'M3 2h4v12H3zM10 2h4v12h-4z':'M3 1L15 8L3 15Z'}"/></svg></button>`:''}
      ${c.end?'<button onclick="extendCue()">+15 s</button>':''}<button onclick="cancelCue()">${c.finished?'OK':'Arrêter'}</button>`;
    keepAwake();
  }
  $('remaining').textContent=c.finished?'':mmss(Math.max(0,Math.ceil((c.left??(c.end-now))/1000)));
}
setInterval(tickInterval,250);
document.addEventListener('visibilitychange',()=>{tickInterval();keepAwake()});
