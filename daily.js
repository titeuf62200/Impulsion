'use strict';
tabs.push(['profil','<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 7 0 0 1 16 0v2"/></svg>','Profil']);

async function importPerson(input){
  try{
    const file=input.files[0];
    if(!file)return;
    if(file.size>4096)throw Error();
    const {schema,name,email,weight,goal,age,height}=JSON.parse(await file.text());
    if(schema!=='impulsion-profile-v1'||typeof name!=='string'||!name.trim()||name.length>60||
      typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||email.length>254||
      ![weight,goal].every(n=>Number.isFinite(n)&&n>=30&&n<=350))throw Error();
    if(!input.isConnected)return;
    const match=db.profiles.findIndex(q=>q.email?.toLowerCase()===email.toLowerCase());
    const dimensions=Number.isInteger(age)&&age>=18&&age<=100&&Number.isInteger(height)&&height>=120&&height<=230;
    if(match>=0){
      if(confirm('Cette adresse existe déjà. Préremplir son formulaire avec les informations du fichier ? L’historique est conservé. Vérifie les champs avant d’enregistrer.')){
        switchProfile(match);
        $('pf_name').value=name;$('pf_weight').value=weight;$('pf_goal').value=goal;
        if(dimensions){$('pf_age').value=age;$('pf_height').value=height}
        $('personalForm').dataset.dirty='yes';rememberForm();
      }
      return;
    }
    if(!confirm('Ajouter '+name+' sur cet appareil ? Les autres profils resteront accessibles.'))return;
    const q=normalize4({...initial(),name,email,weight,goal,dimensions,imported:true,...(dimensions?{age,height}:{}),objective:goal<weight?'loss':goal>weight?'gain':'maintain'});
    const old=db.current;
    db.current=db.profiles.push(q)-1;
    if(!save()){db.profiles.pop();db.current=old;return}
    switchProfile(db.current,false);
  }catch{alert('Choisis un fichier de profil IMPULSION valide.')}
  finally{input.value=''}
}

function activeDay(){
  return Object.keys(p.training).find(d=>p.training[d]?.started);
}
function quickStart(){
  const day=activeDay()||timerDay()||dateStr(new Date());
  return `
  <button class="btn" onclick="openWorkout()">${(activeDay()||timerDay())?'Séance en cours →':p.training[day]?.done?'Voir ma séance':'Commencer ma séance'}</button>`;
}
function openWorkout(){
  selected=activeDay()||timerDay()||dateStr(new Date());
  month=selected.slice(0,7);
  const t=session();
  if(!t.done&&!t.started&&!t.elapsed&&!t.interval)t.started=Date.now();
  save();go('sport');
}
function elapsedMs(t){return (Number(t.elapsed)||0)+(t.started?Math.max(0,Date.now()-t.started):0)}
function clockText(t){
  const n=Math.floor(elapsedMs(t)/1000);
  return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':');
}
function pauseClock(t){
  t.elapsed=elapsedMs(t);delete t.started;
  t.duration=Math.max(1,Math.round(t.elapsed/60000));
}
function toggleClock(){
  const t=session();
  if(t.started){freezeInterval(t);pauseClock(t);}
  else if(!t.done&&!activeDay()&&(selected===dateStr(new Date())||t.elapsed)){t.started=Date.now();resumeInterval(t);}
  save();render();
}
function timerPanel(){
  const t=session();
  if((activeDay()||timerDay())&&(activeDay()||timerDay())!==selected)return '<button class="btn" onclick="openWorkout()">Retrouver ma séance en cours</button>';
  if(!t.started&&!t.elapsed&&(t.done||selected!==dateStr(new Date())))return '';
  return `<div class="card clockCard"><div class="row"><span id="elapsed">${clockText(t)}</span>
  ${t.done?'Terminée':`<button class="btn" onclick="toggleClock()">${t.started?'Pause':t.elapsed?'Reprendre':'Démarrer'}</button>`}</div>
  ${!t.done&&(t.started||t.elapsed)?'<button class="pill" onclick="finish4(true)">Terminer et enregistrer</button>':''}${t.done?'':intervalPanel(t)}</div>`;
}
setInterval(()=>{if($('elapsed')&&p.training[selected]?.started)$('elapsed').textContent=clockText(session())},1000);

const families={
  'Poissons blancs':['Cabillaud','Colin','Merlu','Sole'],
  'Poissons gras':['Saumon','Truite','Sardines','Maquereau','Thon'],
  'Fruits de mer':['Crevettes','Moules','Calamars'],
  'Viandes et œufs':['Poulet','Dinde','Bœuf','Porc','Agneau','Œufs'],
  'Protéines végétales':['Lentilles','Pois chiches','Tofu','Haricots rouges'],
  'Légumes':['Carotte','Brocoli','Tomate','Courgette','Épinards','Poivron','Concombre','Champignons','Salade','Oignon','Aubergine'],
  'Féculents':['Pommes de terre','Riz','Pâtes','Quinoa','Semoule','Pain'],
  'Fruits':['Pomme','Poire','Orange','Banane','Fraise','Kiwi','Mangue','Ananas'],
  'Laitages':['Yaourt','Skyr','Fromage blanc','Fromage'],
  'Familles pour le calendrier':foodsPref.filter(x=>!['Bœuf','Poulet','Dinde','Porc','Œufs','Pommes de terre','Riz','Pâtes'].includes(x))
};
function foodGroupsUI(){
  return Object.entries(families).map(([title,items])=>`<details class="foods"><summary>${title} · ${items.filter(f=>p.foods.includes(f)).length}</summary><div class="two">${items.map(f=>`<label class="foodcheck"><input type="checkbox" data-food value="${f}" ${p.foods.includes(f)?'checked':''} onchange="const d=this.closest('details');d.querySelector('summary').textContent='${title} · '+d.querySelectorAll('input:checked').length"> ${f}</label>`).join('')}</div></details>`).join('');
}
function kitchen(){
  return `<details class="card"><summary>Dans mon frigo · créer une recette</summary>
  <label for="pantry">Frigo et placards · sépare les aliments par une virgule</label>
  <textarea id="pantry" placeholder="Saumon, brocoli, riz" onchange="p.pantry=this.value;save()">${esc(p.pantry)}</textarea>
  <details><summary>Ajouter depuis une photo</summary>
  <p>Détection expérimentale de quelques fruits et légumes. Premier téléchargement du modèle gratuit par Internet. Photo traitée localement, sans sauvegarde. Vérifie les suggestions.</p>
  <input type="file" accept="image/*" onchange="fridgePhoto(this)"><img hidden id="fridgePreview" alt="Contenu du frigo"><div id="found" role="status"></div></details>
  <div class="actions"><button class="btn" onclick="suggestDish(false)">Avec mon stock</button><button class="btn secondary" onclick="suggestDish(true)">Selon mes goûts</button></div>
  <div id="dish" aria-live="polite"></div><small>Vérifie les allergies, les dates et la cuisson. Les contraintes en texte libre ne sont pas filtrées.</small></details>`;
}
let dishIndex=0;
function suggestDish(tastes){
  const normalize=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/s$/,'');
  const groups=Object.values(families);
  const inventory=[...new Set((tastes?p.foods:$('pantry').value.split(/[,;\n]/)).map(normalize).filter(Boolean))];
  const choices=groups.map(list=>list.filter(f=>inventory.includes(normalize(f))));
  const pick=list=>list.length?list[dishIndex%list.length]:null;
  const protein=pick(choices.slice(0,5).flat()),veg=pick(choices[5]),base=pick(choices[6]),fruit=pick(choices[7]),dairy=pick(choices[8]);
  const main=[protein,veg,base].filter(Boolean);
  const parts=[...main,fruit,dairy].filter(Boolean);
  const unknown=inventory.filter(x=>!groups.slice(0,9).flat().some(f=>normalize(f)===x));
  const note=unknown.length?'Sans correspondance précise : '+unknown.map(esc).join(', ')+'.':'';
  if(!parts.length){$('dish').innerHTML='<p>Indique des aliments précis comme poulet, carotte ou pomme. '+note+'</p>';return}
  const steps=[];
  if(base)steps.push(base==='Pain'?'Grille le pain.':'Prépare une portion de '+base.toLowerCase()+' selon les indications du paquet ou jusqu’à cuisson complète.');
  if(veg)steps.push(['Concombre','Tomate','Salade'].includes(veg)?'Lave et émince : '+veg+'. Réserve au frais.':'Lave et coupe en petits morceaux : '+veg+'. Fais cuire à la vapeur jusqu’à tendreté.');
  if(protein)steps.push(protein==='Œufs'?'Bats les œufs et fais cuire en omelette jusqu’à ce qu’ils soient bien pris.':choices[4].includes(protein)?'Prépare les protéines végétales selon le paquet, en respectant le trempage et la cuisson nécessaires.':'Prépare séparément la portion de '+protein.toLowerCase()+'. Utilise un produit déjà cuit ou cuis-le à cœur selon les consignes du produit.');
  if(main.length>1)steps.push('Réunis les éléments dans un bol juste avant de servir.');
  if(fruit)steps.push('Lave, épluche si nécessaire et découpe le fruit en dés.'+(dairy?' Sers avec le laitage.':''));
  else if(dairy)steps.push('Sers le laitage à côté.');
  $('dish').innerHTML=`<h3>${main.length>1?'Bol maison':main.length?'Assiette simple':'Dessert'} · 1 personne</h3><b>${parts.join(' · ')}</b><ol>${steps.map(s=>'<li>'+s+'</li>').join('')}</ol><small>${note}</small>`;
  dishIndex++;
}
let detector;
async function fridgePhoto(input){
  const file=input.files[0],box=$('found'),img=$('fridgePreview');
  if(!file)return;
  const url=URL.createObjectURL(file);
  input.disabled=true;img.src=url;img.hidden=false;
  box.textContent='Analyse locale en cours…';
  try{
    const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1');
    env.allowLocalModels=false;
    detector??=await pipeline('object-detection','Xenova/detr-resnet-50',{device:'wasm',dtype:'q8'});
    const results=await detector(url,{threshold:0.65});
    if(!box.isConnected)return;
    const labels={banana:'Banane',apple:'Pomme',orange:'Orange',broccoli:'Brocoli',carrot:'Carotte'};
    const items=new Set(results.map(r=>labels[r.label]).filter(Boolean));
    box.textContent=items.size?'Ajouter au stock : ':'Aucun aliment reconnu. Saisis les ingrédients visibles.';
    for(const item of items){
      const btn=document.createElement('button');btn.className='pill';btn.textContent='+ '+item;
      btn.onclick=()=>{const el=$('pantry');el.value=[el.value.trim(),item].filter(Boolean).join(', ');p.pantry=el.value;save();btn.remove()};
      box.append(btn);
    }
  }catch(err){console.warn(err.name);box.textContent='Modèle indisponible sur cet appareil. Recopie les aliments visibles.'}
  finally{input.disabled=false;URL.revokeObjectURL(url)}
}

function scalePanel(){
  const a=p.activity[selected]||{};
  const weight=p.weights.find(w=>w.date===selected)?.weight;
  return `<details class="card"><summary>Ma balance · ${weight==null?'ajouter une mesure':esc(weight)+' kg'}</summary>
  <p>Dans l’application de ta balance, active l’écriture vers Health Connect si elle est proposée. L’indice viscéral dépend du fabricant et se saisit ici manuellement.</p>
  <form onsubmit="saveScale(event)" class="fields">
  ${[['weight','Poids (kg)',350],...healthFields.filter(([k])=>['bodyFat','leanMass','waterMass','boneMass','visceralIndex'].includes(k))].map(([key,label,max])=>
  `<div><label for="sc_${key}">${label}</label><input id="sc_${key}" name="${key}" type="number" step="any" min="${key==='weight'?30:0}" max="${max}" value="${esc(key==='weight'?weight:a[key])}"></div>`).join('')}
  <button class="btn">Enregistrer les mesures</button></form></details>
  <div class="card"><h2>Montre et balance</h2>
  <p>${weight!=null?'Poids du jour sélectionné · '+esc(weight)+' kg':'Aucune pesée à cette date'}</p>
  <p class="muted">Dernier transfert Santé · ${p.lastSync?esc(new Date(p.lastSync).toLocaleString('fr-FR')):'aucun'}</p>
  <p>Dans le navigateur, importe le fichier du compagnon Android. Les séances détectées par la montre alimentent le total des minutes après transfert.</p>
  ${a.minutes>0?`<button class="pill" onclick="useMinutes()">Reporter ${Math.round(a.minutes)} min dans Sport</button>`:''}</div>`;
}
function useMinutes(){
  const t=session();
  if(t.started||t.done){alert('Séance en cours ou déjà terminée.');return}
  if(confirm('Cette durée inclut tous les exercices de la journée. Remplacer la durée du carnet ?')){
    t.duration=Math.round(p.activity[selected].minutes);save();go('sport');
  }
}
function saveScale(event){
  event.preventDefault();
  const values=Object.fromEntries([...new FormData(event.target)].filter(([,v])=>v!=='').map(([k,v])=>[k,Number(v)]));
  if(!Object.keys(values).length)return;
  const {weight,...metrics}=values;
  const prev=p.activity[selected],rows=p.weights;
  if(weight!=null)p.weights=[...rows.filter(x=>x.date!==selected),{...rows.find(x=>x.date===selected),date:selected,weight}];
  if(Object.keys(metrics).length)p.activity[selected]={...prev,...metrics,source:'Balance · saisie manuelle'};
  if(!save()){p.weights=rows;p.activity[selected]=prev;return}
  render();
}

// The Android companion loads only the packaged client on this origin.
function isCompanion(){return location.origin==='https://appassets.androidplatform.net'}
function syncKey(){
  return isCompanion()&&p.deviceKey&&localStorage.getItem('linked-profile')===p.deviceKey?p.deviceKey:null;
}
function toggleSync(){
  if(!isCompanion())return;
  if(syncKey())localStorage.removeItem('linked-profile');
  else{
    if(!confirm('Relier ce téléphone uniquement à '+p.name+' ? À chaque ouverture ou retour, les mesures autorisées des 7 derniers jours remplaceront celles des mêmes dates. Les autres profils seront déconnectés.'))return;
    p.deviceKey=uid();
    if(!save())return;
    localStorage.setItem('linked-profile',p.deviceKey);
  }
  render();
}
async function receiveWeek(binding,data){
  if(!binding||syncKey()!==binding||data?.schema!=='impulsion-health-v1')return false;
  if(!data.days?.length){alert('Aucune mesure disponible sur les 7 derniers jours. Vérifie les autorisations Health Connect.');return false}
  const ok=await importHealth({auto:true,binding,files:[new Blob([JSON.stringify(data)])]});
  if(ok&&['home','connect','weight'].includes(page)&&!document.activeElement?.matches('input,textarea,select'))render();
  return !!ok;
}
function syncPanel(){
  if(!isCompanion())return '';
  return `<div class="card"><h2>Health Connect · ${syncKey()?'relié':'non relié'}</h2>
  <p>Lecture à l’ouverture et au retour dans cet espace Android. Après activation, reviens ici après un passage à l’accueil du téléphone.</p>
  <button class="btn" onclick="toggleSync()">${syncKey()?'Déconnecter':'Relier ce profil'}</button></div>`;
}
function likesCategory(category){
  const groups=Object.values(families);
  const related={'Poisson':[...groups[0],...groups[1]],'Légumes chauds':groups[5],'Fruits':groups[7],'Légumineuses':groups[4],'Produits laitiers':groups[8]};
  return p.foods.includes(category)||related[category]?.some(x=>p.foods.includes(x));
}
