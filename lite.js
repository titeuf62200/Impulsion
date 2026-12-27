'use strict';
// A single daily overview replaces redundant navigation panels.
// Existing forms, workout records and local storage remain unchanged.
const liteIcons={sport:'💪',nutrition:'🍽️',calendar:'📅',connect:'♡',programme:'⚡',progress:'↗',cuisine:'🥣',courses:'🛒',journal:'✎',weight:'⚖️',profil:'☺',bilan:'◎'};
function liteAction(id,label,sub){return '<button type="button" class="lite-action" onclick="go(\''+id+'\')"><span aria-hidden="true">'+liteIcons[id]+'</span><b>'+esc(label)+'</b><small>'+esc(sub)+'</small></button>'}
function liteFold(el,label){if(!el||el.tagName==='DETAILS')return;const d=document.createElement('details'),s=document.createElement('summary');d.className='card fold lite-fold';s.textContent=label;el.replaceWith(d);el.classList.remove('card');d.append(s,el)}
function liteSection(app,title){return [...app.querySelectorAll(':scope > section,:scope > div.card')].find(x=>x.querySelector('h2')?.textContent.trim()===title)}
const liteHomeBase=home;
home=function(){
 const d=selected,t=p.training[d],q=prescription(d),meals=p.meals.filter(m=>m.date===d),a=p.activity[d]||{};
 const first=liteHomeBase();
 return first+'<section class="card lite-hub"><h2>À toi de jouer !</h2><p class="muted">Tes essentiels, au même endroit.</p><div class="lite-actions">'+liteAction('sport','Bouger',t?.done?'Séance terminée':q.title)+liteAction('nutrition','Manger',meals.length+' repas notés')+liteAction('calendar','M’organiser','Ma semaine')+liteAction('connect','Ma santé',a.steps==null?'Montre et balance':a.steps+' pas')+'</div></section>';
};
const liteFoodBase=foodSettings46;
foodSettings46=function(){
 const n=new Set([...Object.values(families).flat(),...Object.keys(p.tastes46||{})]).size;
 return '<section class="card"><h2>Mes goûts détaillés</h2><p>Explore '+n+' aliments à ton rythme.</p><button class="btn secondary" type="button" onclick="openTasteLite(this)">Ouvrir mon catalogue</button><div class="lite-tastes" hidden></div></section>';
};
function openTasteLite(btn){
 const target=btn.nextElementSibling;
 if(!target.children.length){target.innerHTML=liteFoodBase();}
 target.hidden=!target.hidden;btn.textContent=target.hidden?'Ouvrir mon catalogue':'Replier mon catalogue';
}
const liteOrganize=organize;
organize=function(app){
 liteOrganize(app);
 app.classList.add('lite');
 // Raccourcis déjà présents dans les onglets : éviter les répétitions.
 app.querySelectorAll(':scope > .shortcuts5').forEach(x=>x.remove());
 if(page==='home'){
  const hub=app.querySelector('.lite-hub'),hero=app.querySelector('.hero');
  if(hub&&hero)hero.after(hub);
  const old=app.querySelector('.hub5');if(old)liteFold(old,'Mon calendrier et mes progrès');
  const morningCard=app.querySelector('.morning');if(morningCard)liteFold(morningCard,'Mon bilan du jour');
  liteFold(liteSection(app,'Trois choix pour aujourd’hui'),'Changer ma séance');
  const metrics=[...app.querySelectorAll(':scope > .two')].find(x=>x.querySelector('.metric'));
  if(metrics)liteFold(metrics,'Mes chiffres du jour');
 }
 if(page==='sport')liteFold(liteSection(app,'Trois choix pour aujourd’hui'),'Autres choix d’entraînement');
 if(page==='programme'){
  const pref=app.querySelector('.preferences5');if(pref&&p.coach)pref.open=false;
  liteFold(app.querySelector('.muscle-week5'),'Mes muscles cette semaine');
 }
 if(page==='progress')liteFold(app.querySelector('.muscle-week5'),'Répartition musculaire');
 if(page==='calendar'){
  const weekly=app.querySelector('form[onsubmit="saveWeek46(event)"]')?.closest('.card');
  if(weekly)liteFold(weekly,'Modifier mes horaires de la semaine');
 }
 // Avoid double-wrapping the existing detailed settings.
 if(page==='profil'){
  const food=app.querySelector('#foodSearch46');
  if(food){const groups=[];let node=food.nextElementSibling;while(node?.matches('details.foods')){groups.push(node);node=node.nextElementSibling}if(groups.length){const d=document.createElement('details'),s=document.createElement('summary');s.textContent='Choisir mes aliments préférés';d.className='lite-food-fold';food.before(d);const label=food.previousElementSibling?.previousElementSibling;if(label?.matches('label[for="foodSearch46"]'))d.append(label);d.prepend(s);d.append(food,...groups);}}
 }
};
