'use strict';
function dailyHub5(){
 const d=selected,t=p.training[d],q=prescription(d),meals=p.meals.filter(m=>m.date===d),a=p.activity[d]||{},start=monday46(d);
 const days=Array.from({length:7},(_,i)=>add(start,i));
 const completed=days.filter(x=>p.training[x]?.done).length;
 const planned=days.filter(x=>work(x)||p.training[x]?.done).length;
 const dayNames=['L','M','M','J','V','S','D'];
 return '<section class="card hub5"><small>MON TABLEAU DE BORD</small><h2>'+esc(fmt(d))+'</h2><div class="week5">'+days.map((x,i)=>'<button type="button" class="'+(x===d?'selected5 ':'')+(p.training[x]?.done?'done5':'')+'" aria-label="'+esc(fmt(x))+'" aria-pressed="'+(x===d)+'" onclick="setDate(\''+x+'\')"><small>'+dayNames[i]+'</small><b>'+Number(x.slice(8))+'</b><span>'+ (p.training[x]?.done?'✓':work(x)?'●':'–')+'</span></button>').join('')+'</div><p class="muted">'+completed+' séance(s) terminée(s) sur '+planned+' prévue(s) cette semaine · le repos compte aussi.</p><div class="daily-rows5"><button onclick="go(\'sport\')"><span class="hub-icon5">↗</span><span><b>Mon entraînement</b><small>'+esc(t?.done?'Séance terminée':q.title)+'</small></span><i>›</i></button><button onclick="go(\'nutrition\')"><span class="hub-icon5 green5">＋</span><span><b>Mon alimentation</b><small>'+meals.length+' repas ou collations enregistrés</small></span><i>›</i></button><button onclick="go(\'connect\')"><span class="hub-icon5 blue5">♡</span><span><b>Ma santé</b><small>'+esc(a.steps==null?'Activité à renseigner':a.steps+' pas')+'</small></span><i>›</i></button></div></section>';
}
function muscleWeek5(){
 const start=monday46(selected),counts={};
 for(let i=0;i<7;i++){const t=p.training[add(start,i)];if(!t?.done)continue;for(const e of t.exercises||[]){const group=groupOf(e.name);const n=validSets(e).length;if(n)counts[group]=(counts[group]||0)+n;}}
 return '<section class="card muscle-week5"><h2>Mes muscles cette semaine</h2><p class="muted">Séries renseignées lors des séances terminées. Ce relevé ne mesure pas la récupération.</p><div class="muscle-stats5">'+['Pectoraux','Dos','Épaules','Biceps','Triceps','Tronc','Jambes'].map(n=>'<div>'+muscleMap5(zoneVisual5[n][1])+'<b>'+esc(n)+'</b><small>'+(counts[n]||0)+' séries</small></div>').join('')+'</div></section>';
}
const organizeDashboard5=organize;
organize=function(app){
 organizeDashboard5(app);
 if(page==='home'){
  const anchor=app.querySelector('.row.section');
  if(anchor)anchor.insertAdjacentHTML('afterend',dailyHub5());
 }
 if(page==='programme'||page==='progress')app.insertAdjacentHTML('beforeend',muscleWeek5());
 if(page==='programme'){
  const prefs=app.querySelector('.preferences5'),plan=app.querySelector('section.card.sheet');
  if(prefs&&plan)plan.after(prefs);
 }
 // Fold only positively identified sections, never by position.
 if(page==='courses'){
  for(const s of app.querySelectorAll(':scope > section.card')){
   if(s.querySelector('h2')?.textContent==='Comparer les drives')foldSection5(s,'Comparer les prix des trois drives');
  }
 }
 if(page==='profil'){
  const s=[...app.querySelectorAll(':scope > section.card')].find(x=>x.querySelector('h2')?.textContent==='Mes goûts détaillés');
  if(s)foldSection5(s,'Mes goûts alimentaires détaillés');
 }
 if(page==='calendar'){
  const first=app.querySelector(':scope > .card');
  const title=app.querySelector('h1');
  if(first&&title&&first.compareDocumentPosition(title)&Node.DOCUMENT_POSITION_FOLLOWING)title.after(first);
 }
};
function foldSection5(el,label){
 const d=document.createElement('details'),s=document.createElement('summary');d.className='card fold';s.textContent=label;el.replaceWith(d);el.classList.remove('card');d.append(s,el);
}
