'use strict';
let formDraft=null, portraitDraft=null;
function clearPersonalDrafts(){formDraft=null;portraitDraft=null}
function hasTargets(){return !!(p.assessed && p.cal>0 && p.protein>0)}
function pendingCard(t){
  return `<div class="card"><small>BILAN À COMPLÉTER</small><p>Ajoute tes informations pour calculer tes repères.</p><button class="pill" onclick="go('profil')">Mon profil →</button></div>`;
}
function personValue(k,v){
  if(p.fresh&&(['age','height'].includes(k)&&!p.dimensions||['weight','goal'].includes(k)&&!p.imported))return '';
  return v;
}
function rememberForm(){
  const form=$('personalForm');
  if(!form)return;
  formDraft={owner:p,dirty:form.dataset.dirty==="yes",zones:gentleZones(),fields:[...form.querySelectorAll('[id]')].map(e=>[e.id,e.value]),foods:chosenFoods()};
}
function restoreForm(){
  const form=$('personalForm');
  if(!form)return;
  if(formDraft?.owner===p){
    for(const [id,value] of formDraft.fields)if($(id))$(id).value=value;
    for(const cb of form.querySelectorAll("[data-gentle]"))cb.checked=formDraft.zones.includes(cb.value);
    for(const cb of form.querySelectorAll('[data-food]'))cb.checked=formDraft.foods.includes(cb.value);
    for(const group of form.querySelectorAll('details.foods')){
      const label=group.querySelector('summary');
      label.textContent=label.textContent.split(' · ')[0]+' · '+group.querySelectorAll(':checked').length;
    }
  }
  if(formDraft?.owner===p&&formDraft.dirty)form.dataset.dirty='yes';
  form.oninput=()=>{form.dataset.dirty='yes'};
  for(const label of form.querySelectorAll('label')){
    const next=label.nextElementSibling;
    if(next?.id)label.htmlFor=next.id;
  }
}
function estimate(o){
  const basal=10*o.weight+6.25*o.height-5*o.age+(o.sex==='f'?-161:5);
  const energy=basal*o.factor;
  const loss=o.objective==='loss';
  const adjustment=loss?-Math.min(400,energy*.15):o.objective==='gain'?200:0;
  const cal=Math.round((energy+adjustment)/50)*50;
  const reference=loss?Math.min(o.goal,o.weight):o.weight;
  const coefficient=o.days>=3?1.6:1.4;
  const protein=Math.round(reference*coefficient/5)*5;
  const bmi=o.weight/(o.height/100)**2;
  const goalBmi=o.goal/(o.height/100)**2;
  const safe=cal>=1600&&cal<=5000&&protein>=40&&protein<=250&&protein*4<=cal*.35&&bmi>=18.5&&goalBmi>=18.5&&(!loss||bmi>=20);
  return {basal:Math.round(basal),energy:Math.round(energy),cal,protein,reference,coefficient,safe};
}
function saveProfile(event){
  event.preventDefault();
  const next={...p,fitness:readFitness(),...coachInputs(),name:$('pf_name').value.trim(),email:$('pf_email').value.trim(),foods:chosenFoods(),budget:+$('pf_budget').value};
  for(const k of ['start','prefs','place','duration','lunch'])next[k]=$('pf_'+k).value;
  if(!next.name){$('pf_name').focus();return}
  if((next.objective==='loss'&&next.goal>=next.weight)||(next.objective==='gain'&&next.goal<=next.weight)){
    alert('Vérifie la cohérence entre ton objectif et les deux poids.');$('pf_objective').focus();return;
  }
  const estimateNow=estimate(next);
  if(!p.assessed&&!p.fresh&&!p.previousTargets)next.previousTargets={cal:p.cal,protein:p.protein};
  Object.assign(next,{fresh:false,assessed:true,autoTargets:true,cal:estimateNow.safe?estimateNow.cal:0,protein:estimateNow.safe?estimateNow.protein:0});
  db.profiles[db.current]=next;
  if(!save()){db.profiles[db.current]=p;return}
  p=next;formDraft=null;portraitDraft=null;
  page='bilan';render();window.scrollTo(0,0);
}
function setReference(event){
  event.preventDefault();
  const cal=+$('manualEnergy').value,protein=+$('manualProtein').value;
  if(cal<=4*protein+9*Math.round(cal*.29/45)*5){alert('Vérifie ces repères avec ton professionnel de santé.');return}
  const prev={cal:p.cal,protein:p.protein,autoTargets:p.autoTargets};
  Object.assign(p,{cal,protein,autoTargets:false});
  if(!save())Object.assign(p,prev);
  render();
}
function plate(){
  const groups=Object.values(families);
  const get=(indices,fallback)=>indices.flatMap(i=>groups[i]).filter(x=>p.foods.includes(x)).slice(0,3).join(' ou ')||fallback;
  return `<div class="card advice"><h2>Mon assiette type</h2>
  <p>${p.foods.length?'Une idée selon tes choix, complétée par des familles d’aliments.':'Exemple général à personnaliser en cochant tes aliments préférés.'}</p>
  <div class="plateRow"><strong>½</strong><span>Légumes<b>${esc(get([5],'Légumes de saison'))}</b></span></div>
  <div class="plateRow"><strong>¼</strong><span>Protéines<b>${esc(get([0,1,2,3,4],'Poisson, œufs ou légumineuses'))}</b></span></div>
  <div class="plateRow"><strong>¼</strong><span>Féculents<b>${esc(get([6],'Riz ou pâtes complètes'))}</b></span></div>
  <p>Ajoute un peu d’huile d’olive ou de colza. Selon ta faim, complète avec un fruit (${esc(get([7],'au choix'))}) ou un laitage (${esc(get([8],'au choix'))}). Bois de l’eau.</p>
  <small>Proportions visuelles, sans pesée. Vérifie les allergies et contraintes indiquées en texte libre, qui ne sont pas filtrées automatiquement.</small>
  <div class="actions"><button class="btn secondary" onclick="go('cuisine')">Voir mes recettes</button></div></div>`;
}
function reportPage(){
  const title=heading('Profil','Mon bilan alimentaire','Repères quotidiens estimés pour un adulte, sans valeur de diagnostic médical.');
  if(!p.assessed)return title+'<div class="card"><h2>Faisons le point</h2><p>Renseigne ton profil, choisis ton activité et ton objectif, puis touche « Enregistrer et voir mon bilan ».</p><button class="btn" onclick="go(\'profil\')">Compléter mon profil</button></div>';
  if(!hasTargets())return title+'<div class="card"><p>Ces données sortent des limites de cette estimation. Vérifie tes mesures et demande conseil à un diététicien avant de fixer un objectif chiffré.</p><button class="pill" onclick="go(\'profil\')">Vérifier mon profil</button></div>';
  const t=estimate(p),m=macros(),fmtN=n=>Number(n).toLocaleString('fr-FR');
  const adjustment={loss:'Réduction de 15 % avec un maximum de 400 kcal',gain:'Ajout de 200 kcal',maintain:'Maintien de la dépense estimée'}[p.objective];
  const aim={loss:'Perte de graisse',maintain:'Maintien',gain:'Prise musculaire'}[p.objective];
  const legacy=p.previousTargets;
  return title+`${formDraft?.owner===p&&formDraft.dirty?'<p class="notice">Bilan du dernier profil enregistré. Enregistre tes modifications pour le mettre à jour.</p>':''}
  <section class="hero report"><div class="eyebrow">${esc(aim)} · ${esc(p.days)} séances / semaine</div>
  <h1>≈ ${fmtN(p.cal)} kcal <small>/ jour</small></h1>
  <div class="nutrients">${[['Protéines',p.protein],['Glucides',m.c],['Lipides',m.f]].map(([k,v])=>`<div><b>${fmtN(v)} g</b>${k}</div>`).join('')}</div>
  <p>${p.autoTargets?'Calcul basé sur le poids de départ':'Repères manuels'} · ${fmtN(p.weight)} kg → ${fmtN(p.goal)} kg</p></section>
  <div class="card advice"><h2>Au quotidien</h2>
  <p>${p.objective==='loss'?'Garde des repas réguliers avec des légumes et une source de protéines. Évite de sauter un repas pour compenser un écart.':p.objective==='gain'?'Ajoute une collation ou augmente légèrement les féculents autour des entraînements.':'Conserve des portions régulières et ajuste-les selon ta faim et ton activité.'}</p>
  <p>Répartis les protéines sur la journée. Par exemple, environ ${Math.round(p.protein/4)} g sur quatre prises. C’est la quantité de protéines, pas le poids des aliments.</p>
  <p>Observe ta faim, ta récupération et l’évolution moyenne de ton poids sur 2 à 3 semaines. Une pesée isolée ne change pas ton bilan.</p></div>
  ${plate()}
  <details class="card advice"><summary>Comment est-ce calculé ?</summary>
  <p>Repos estimé · ${fmtN(t.basal)} kcal. Mifflin–St Jeor utilise 10 × poids (kg) + 6,25 × taille (cm) − 5 × âge ${p.sex==='f'?'− 161':'+ 5'}.</p>
  <p>Maintien · ${fmtN(t.energy)} kcal. Le repos est multiplié par ${fmtN(p.factor)} pour tenir compte de toute ton activité, sport compris. Les calories de la montre ne sont pas ajoutées.</p>
  <p>${adjustment}. Résultat arrondi à 50 kcal près, soit ${fmtN(t.cal)} kcal.</p>
  <p>Protéines · ${fmtN(t.coefficient)} g/kg pour ${esc(p.days)} séances prévues, sur ${fmtN(t.reference)} kg (${p.objective==='loss'?'objectif':'départ'}), arrondi à 5 g près, soit ${t.protein} g. Lipides · environ 29 % de l’énergie. Glucides · énergie restante. Les répartitions sont des choix indicatifs de l’application.</p>
  <p>En cas de grossesse, allaitement, maladie rénale, trouble alimentaire ou régime médical, fais valider les objectifs par un professionnel.</p></details>
  <details class="card"><summary>Repères manuels facultatifs</summary>
  <p>Si un professionnel t’a donné des valeurs, tu peux les appliquer ici. Réenregistre le profil pour revenir au calcul automatique.</p>
  ${legacy?`<small>Anciens réglages avant calcul · ${fmtN(legacy.cal)} kcal et ${fmtN(legacy.protein)} g.</small>`:''}
  <form onsubmit="setReference(event)"><label>Énergie (kcal)<input required type="number" id="manualEnergy" min="1600" max="5000" value="${Number(p.cal)}"></label><label>Protéines (g)<input required type="number" id="manualProtein" min="40" max="250" value="${Number(p.protein)}"></label><button class="btn">Appliquer</button></form></details>
  <button class="pill" onclick="go('profil')">Modifier mon profil</button>`;
}

const portraitParts={
  head:['Visage','Ovale','Rond','Carré','Fin'],
  skin:['Peau','#f9d4b8','#efb38b','#d99060','#b66c45','#884a33','#593126'],
  eyes:['Yeux','Amande','Ronds','Détendus','Souriants'],
  iris:['Iris','#5e3827','#397683','#708547','#39435e','#1b2028'],
  brow:['Sourcils','Droits','Courbés','Épais'],
  nose:['Nez','Discret','Droit','Large'],
  mouth:['Expression','Sourire','Calme','Grand sourire'],
  hair:['Coiffure','Courte','Bouclée','Longue','Crête','Chauve','Carré'],
  tint:['Cheveux','#25202b','#603a2d','#ad5633','#d7a759','#909098','#714486'],
  beard:['Barbe','Sans','Courte','Bouc','Moustache'],
  glasses:['Lunettes','Sans','Rondes','Rectangulaires'],
  shirt:['Tenue','#da4825','#243449','#297675','#614698','#1972a2','#f8f6ea'],
  back:['Fond','#ffe4cd','#cfeae5','#dce6fc','#eee1fa','#f6d5dc']
};
function avatarThumb(){
  return p.avatar?`<img class="avatar" alt="" src="${esc(p.avatar)}">`:`<span class="avatar">${esc(p.name.slice(0,2).toUpperCase())}</span>`;
}
function portraitSvg(state){
  const {head,eyes,brow,nose,mouth,hair,beard,glasses}=state;
  const color=k=>portraitParts[k][1+state[k]];
  const skin=color('skin'),ink=color('tint'),iris=color('iris');
  const face=[
    'M49 89Q47 27 100 27T151 89L148 118Q140 160 100 165Q60 160 52 118Z',
    'M43 94Q43 30 100 30T157 94Q159 158 100 159Q41 158 43 94',
    'M48 87Q42 29 100 29T152 87L151 132Q148 146 119 160H81Q52 146 49 132Z',
    'M55 92Q48 25 100 25T145 92L141 122Q135 151 100 169Q65 151 59 122Z'
  ][head];
  const fringe=[
    'M46 98Q31 42 57 34Q70 10 101 19Q141 11 149 45Q164 60 152 98L142 84L139 60Q102 75 69 57L57 69L55 91Z',
    'M48 95Q25 84 39 63Q22 43 47 36Q43 14 67 19Q81 0 98 15Q121 0 132 22Q158 15 155 43Q178 55 154 92L145 81Q129 85 130 63Q111 79 98 57Q83 77 69 61Q60 84 53 75Z',
    'M42 111Q26 20 100 16Q171 12 159 111Q152 70 111 49Q100 43 96 37Q83 72 49 81L45 120Z',
    'M48 94L36 42L54 48L52 19L77 32L95 6L108 29L138 12L135 39L157 30L153 91L137 65L86 52L57 75Z',
    '',
    'M39 110V70Q39 14 101 16Q161 15 161 70L155 108L141 71L112 70L107 55L104 70L60 71L49 107Z'
  ][hair];
  function eye(x,sign){
    const ry=[8,11,5,0][eyes];
    return `<g transform="translate(${x} 99) scale(${sign} 1)">
      <path d="${brow===1?'M-15 -15Q-7 -26 11 -18':'M-14 -18L11 -16'}" stroke="${ink}" stroke-width="${brow===2?7:4}" stroke-linecap="round" fill="none"/>
      ${eyes===3?'<path d="M-12 2Q0 -11 11 2" fill="none" stroke="#382832" stroke-width="4" stroke-linecap="round"/>':`
      <ellipse rx="12" ry="${ry}" fill="#fffafa"/><ellipse rx="7" ry="${Math.min(ry,8)}" fill="${iris}"/>
      <circle r="4" fill="#221d28"/><circle cx="-2" cy="-2" r="1.8" fill="white"/>
      <path d="M-13 0Q-2 ${-ry*1.9} 12 0" fill="none" stroke="#35242a" stroke-width="2.4" stroke-linecap="round"/>`}
      <ellipse cy="18" cx="-7" rx="11" ry="5" fill="#de695c" opacity=".23"/>
      ${glasses?`<rect x="-20" y="-15" width="40" height="32" rx="${glasses===1?16:6}" fill="#a2cde7" fill-opacity=".12" stroke="#202937" stroke-width="3"/>`:''}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 200 200" role="img" aria-label="Aperçu de mon portrait">
  <defs><clipPath id="faceCut"><path d="${face}"/></clipPath></defs>
  <rect width="200" height="200" fill="${color('back')}"/>
  <circle cx="100" cy="112" r="85" fill="white" opacity=".38"/>
  ${hair===2||hair===5?`<path fill="${ink}" d="M40 68Q30 133 24 ${hair===2?188:148}Q100 170 176 ${hair===2?188:148}Q166 109 160 67Z"/>`:''}
  <path d="M15 210Q22 174 76 164H124Q178 174 185 210" fill="${color('shirt')}"/>
  <path d="M50 206L61 170M59 205L70 167M150 206L139 170M141 205L130 167" stroke="white" stroke-width="4" opacity=".6"/>
  <path fill="${skin}" d="M79 140V166Q100 193 121 166V140Z"/><path d="M79 153Q100 180 121 160V145H79Z" fill="#723428" opacity=".22"/>
  <g fill="${skin}"><ellipse cx="50" cy="106" rx="12" ry="16"/><ellipse cx="150" cy="106" rx="12" ry="16"/><path d="${face}"/></g>
  <g clip-path="url(#faceCut)"><path d="M60 56Q38 153 126 165L45 181L31 55Z" fill="#722826" opacity=".13"/>
  ${beard===1||beard===2?`<path d="${beard===1?'M45 95Q61 143 80 132Q100 120 120 132Q139 143 155 95L155 177H45Z':'M82 141Q100 151 118 141L112 174H88Z'}" fill="${ink}" opacity=".72"/>`:''}</g>
  <path d="${fringe}" fill="${ink}"/>
  ${eye(76,1)}${eye(124,-1)}
  ${glasses?'<path d="M96 98Q100 95 104 98" fill="none" stroke="#202937" stroke-width="3"/>':''}
  <path d="${['M98 113Q94 118 103 118','M100 104L95 117L103 119','M90 116Q100 124 110 116'][nose]}" stroke="#743327" stroke-opacity=".55" fill="none" stroke-width="3" stroke-linecap="round"/>
  <path d="${['M87 134Q100 144 113 134','M91 136H109','M84 132Q100 139 116 132Q102 157 84 132Z'][mouth]}" stroke="#642e30" stroke-width="3" stroke-linecap="round" fill="${mouth===2?'white':'none'}"/>
  ${beard===3?'<path d="M79 134Q88 122 100 126Q112 122 121 134Q111 135 100 130Q89 135 79 134" fill="'+ink+'"/>':''}</svg>`;
}
function avatarPage(){
  const model={};
  for(const [k,items] of Object.entries(p.portrait||{})){
    if(Object.hasOwn(portraitParts,k)&&Number.isInteger(items)&&items>=0&&items<portraitParts[k].length-1)model[k]=items;
  }
  for(const k of Object.keys(portraitParts))model[k]??=k==='skin'?1:0;
  portraitDraft={model,photo:p.photoMode?p.avatar:''};
  return heading('Profil','Mon avatar','Un portrait par profil, enregistré sur cet appareil.')+`
  <div class="atelier"><section class="card mirror">
  <div id="previewFace">${portraitDraft.photo?`<img alt="Ma photo" src="${esc(portraitDraft.photo)}">`:portraitSvg(model)}</div>
  <div class="mirrorTools"><button class="btn" onclick="commitPortrait()">Enregistrer</button>
  <label class="pill">Importer une photo<input hidden type="file" id="portraitFile" accept="image/*" onchange="readPortrait(this)"></label>
  <button class="pill" onclick="drawPortrait()">Avatar 2D</button></div></section>
  <div class="card choices">${Object.entries(portraitParts).map(([k,[title,...list]])=>`
  <fieldset><legend>${title}</legend><div class="palette">${list.map((choice,i)=>`<button data-part="${k}" type="button" aria-pressed="${model[k]===i}" onclick="chooseTrait('${k}',${i})" ${choice[0]==='#'?`aria-label="${title} · teinte ${i+1}" class="swatch" style="--sw:${choice}"`:''}>${choice[0]==='#'?'':choice}</button>`).join('')}</div></fieldset>`).join('')}</div></div>`;
}
function drawPortrait(){
  portraitDraft.photo='';
  $('previewFace').innerHTML=portraitSvg(portraitDraft.model);
}
function chooseTrait(k,i){
  portraitDraft.model[k]=i;
  document.querySelectorAll('[data-part="'+k+'"]').forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));
  drawPortrait();
}
async function readPortrait(input){
  const file=input.files[0],draft=portraitDraft;
  if(!file)return;
  try{
    const img=await createImageBitmap(file);
    if(!input.isConnected||draft!==portraitDraft){img.close();return}
    const canvas=document.createElement('canvas'),side=Math.min(img.width,img.height);
    canvas.width=canvas.height=400;
    canvas.getContext('2d').drawImage(img,(img.width-side)/2,(img.height-side)/2,side,side,0,0,400,400);
    img.close();
    draft.photo=canvas.toDataURL('image/jpeg',.84);
    $('previewFace').innerHTML='<img alt="Aperçu de ma photo" src="'+draft.photo+'">';
  }catch{alert('Photo illisible. Essaie une image JPEG ou PNG.')}
  finally{input.value=''}
}
function commitPortrait(){
  const {model,photo}=portraitDraft;
  const previous={avatar:p.avatar,portrait:p.portrait,photoMode:p.photoMode};
  p.portrait=model;p.photoMode=!!photo;p.avatar=photo||'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(portraitSvg(model));
  if(!save()){Object.assign(p,previous);return}
  go('profil');
}

const gentleZones=()=>[...document.querySelectorAll('[data-gentle]:checked')].map(el=>el.value);
function fitnessPanel(){
  const f=p.fitness||{};
  function choice(key,label,items){
    return `<label for="fit_${key}">${label}</label><select id="fit_${key}">
      <option value="">Je ne sais pas encore</option>
      ${Object.entries(items).map(([v,text])=>`<option value="${v}" ${f[key]===v?'selected':''}>${text}</option>`).join('')}</select>`;
  }
  return `<details class="fitPanel"><summary>Mon point de départ · facultatif</summary>
    <p>Ton ressenti suffit. Tu peux changer ces réponses à tout moment.</p>
    ${choice('past','Mon parcours sportif',{new:'Je découvre',some:'J’ai déjà pratiqué',regular:'J’ai pratiqué régulièrement'})}
    ${choice('force','Ma force aujourd’hui',{ease:'Je reprends doucement',steady:'Je me sens à l’aise'})}
    ${choice('breath','Mon souffle aujourd’hui',{ease:'Je reprends doucement',steady:'Je me sens à l’aise'})}
    <fieldset><legend>Où aller plus doucement ?</legend><div>
    ${muscleLabels.map(z=>`<label><input type="checkbox" data-gentle value="${z}" ${Array.isArray(f.zones)&&f.zones.includes(z)?'checked':''}><span>${z}</span></label>`).join('')}
    </div></fieldset>
    <p>Les zones cochées restent au programme avec une série par exercice pour commencer. Pour le souffle en reprise, on commence par 10 min faciles. Le coach réévalue après deux séances réussies.</p>
  </details>`;
}
function readFitness(){
  const f={zones:gentleZones()};
  for(const k of ['past','force','breath'])f[k]=$('fit_'+k).value;
  const old=p.fitness||{};
  f.cardioStart=f.breath===old.breath&&old.cardioStart||today;
  f.start=f.force===old.force&&f.past===old.past&&JSON.stringify(f.zones)===JSON.stringify(old.zones)&&old.start||today;
  return f;
}
