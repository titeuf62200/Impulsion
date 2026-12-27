'use strict';
// Personal programme. Only unstarted suggestions can be regenerated.
const modes={mixed:'Musculation + cardio',strength:'Musculation',cardio:'Cardio',rest:'Récupération'};
const areas=['Équilibré','Haut du corps','Jambes','Bras','Pectoraux','Dos','Épaules','Biceps','Triceps','Tronc'];
const sports=['Marche rapide','Vélo','Course à pied','Elliptique','Rameur','Natation'];
const tempos=['Endurance douce','Fractionné modéré'];
const options45=(items,current)=>items.map(x=>`<option ${current===x?'selected':''}>${esc(x)}</option>`).join('');
const pref45=()=>p.coach||{sport:sports[0],tempo:tempos[0],mode:'auto',areas:[]};
function recorded(t){
  return !!(t&&(t.done||t.started||t.elapsed||t.interval||t.notes||t.duration||t.fatigue||t.edited||t.distance||t.cardioMin||
    t.exercises?.some(e=>e.sets?.some(s=>['kg','sec','reps'].some(k=>s[k]!=null&&s[k]!=='')))));
}
function weekSignal(d){
  const end=d>today?today:d;
  const avg=i=>{
    const values=p.weights.filter(r=>r.date>=add(end,-6-i)&&r.date<=add(end,-i)&&r.weight>0);
    return values.length>=3?values.reduce((sum,r)=>sum+Number(r.weight),0)/values.length:null;
  };
  const last=avg(0),prior=avg(7);
  const recent=Object.entries(p.training).filter(([date,t])=>date<end&&date>=add(end,-6)&&t.done);
  const sleep=p.activity[end]?.sleep;
  const low=p.journal?.[end]?.feel==='Fatigué'||p.training[end]?.fatigue==='high'||(sleep>0&&sleep<6)||recent.filter(([,t])=>t.fatigue==='high').length>=2;
  const delta=last&&prior?last-prior:null;
  const rapid=delta!=null&&delta<-.01*prior;
  const loss=p.objective==='loss'&&p.goal<p.weight;
  const ready=recent.length>=2&&!low&&!rapid;
  let advice='Conserve ton rythme. Il faut trois pesées par semaine sur deux semaines pour comparer les moyennes.';
  let extra=0;
  if(low)advice='Récupération à privilégier. Remplace les intervalles par une allure facile ou choisis le repos.';
  else if(rapid)advice='Baisse rapide sur la semaine. N’augmente pas la charge. Vérifie ton apport et demande conseil si cela persiste.';
  else if(delta!==null){
    advice='Garde ton programme si ton énergie et tes performances sont stables.';
    if(loss&&ready&&delta>.3){
      extra=5;advice='Si tu te sens bien, essaie 5 min de cardio facile en plus. Vérifie la régularité des repas avant de changer tes apports.';
    }else if(loss&&ready&&delta<-.2){
      extra=-5;advice='Tu peux remplacer 5 min de cardio par du travail technique en musculation. Garde des repas suffisants.';
    }
  }
  return {low:low||rapid,extra,advice,delta,sleep,recent:recent.length};
}
function cardioCap(d,sport){
  const f=p.fitness;
  if(f?.breath!=='ease')return Infinity;
  const sessions=Object.entries(p.training).filter(([date,t])=>date>=f.cardioStart&&date<d&&date<=today&&
    t.done&&t.prescription?.sport===sport&&t.cardioMin>=10&&t.fatigue!=='high');
  const times=sessions.map(([,t])=>Number(t.cardioMin)).sort((a,b)=>b-a);
  return times.length<2?10:Math.min(45,5+5*Math.floor(times[1]/5));
}
function gentleStart(name,d){
  const f=p.fitness;
  if(!(f?.force==='ease'||(f?.past==='new'&&!f.force)||
    (Array.isArray(f?.zones)&&f.zones.includes(groupOf(name)))))return false;
  const dates=new Set(recordRows(name,d).filter(({date,e})=>date>=f.start&&date<=today&&
    p.training[date].fatigue!=='high'&&validSets(e).some(s=>e.kind==='time'?s.sec>=20:s.reps>=8)).map(r=>r.date));
  return dates.size<2;
}
function dayChoice(d){
  const pref=pref45(),code=work(d),slot=offset(d)%7;
  const signal=weekSignal(d);
  const custom=p.dayCoach?.[d];
  const split=code==='B'?'Dos':code==='C'?'Équilibré':'Pectoraux';
  const order=(p.days===2?[0,3]:p.days===4?[0,2,4,6]:[0,2,4]).filter(n=>n<slot).length;
  let mode=code?(pref.mode==='auto'?(p.days>=3&&slot===4&&p.objective==='loss'?'cardio':code==='B'?'strength':'mixed'):pref.mode):'rest';
  if(p.schedule[d]?.work!=null)mode=!code?'rest':code==='B'?'strength':'mixed';
  let area=p.schedule[d]?.work!=null?split:pref.areas.length?pref.areas[order%pref.areas.length]:split;
  if(custom){mode=custom.mode;area=custom.area}
  const kit=dailyKit(d);
  if(kit.skip.includes('Jambes')){
    if(mode==='mixed')mode='strength';
    else if(mode==='cardio')mode='rest';
  }
  if(kit.skip.includes(area)||(area==='Bras'&&['Biceps','Triceps'].every(z=>kit.skip.includes(z))))area='Équilibré';
  const sport=custom?.sport||pref.sport;
  const cap=cardioCap(d,sport),restart=cap===10;
  const interval=cap>=20&&(custom?.tempo||pref.tempo)===tempos[1]&&!signal.low;
  const short=p.duration==='30 min',mixed=mode==='mixed';
  const cycles=restart||signal.low?0:Math.min(Math.floor((cap-10)/2),mixed?short?2:5:short?6:8);
  const minutes=interval?10+cycles*2:signal.low?10:Math.max(10,Math.min(cap,short?(mixed?10:30):45,(mixed?short?10:15:short?25:30)+signal.extra));
  const cardio=mode==='cardio'||mixed;
  const technique=!restart&&mode==='mixed'&&!interval&&!signal.low&&signal.extra<0;
  const title=mode==='rest'?'Récupération':mode==='cardio'?sport+' · '+(interval?'fractionné':'endurance'):area+(mixed?' + '+sport.toLowerCase():'');
  return {restart,mode,area,sport,kit,interval,minutes,cycles,technique,title,cardio,low:signal.low,short,slot,code,custom:!!custom};
}
function goalFor(name,d,light){
  const previous=recordRows(name,d).find(r=>r.e.kind==='strength'&&validSets(r.e).length);
  if(['Pont fessier','Squat sur chaise','Pompes','Fentes arrière','Dead bug'].includes(name))return 'Poids du corps · 0 kg ajouté';
  const gentle=gentleStart(name,d);
  if(gentle&&(!previous||previous.date<p.fitness.start)){
    if(light)return 'Charge très légère ou repos selon ta fatigue';
    return p.fitness.past==='regular'?'Reprise · échauffe-toi léger puis ajuste par petits paliers pour garder 3 répétitions en réserve. Laisse de côté tes anciens records.':'Reprise · teste une charge légère et garde 3 répétitions en réserve';
  }
  if(!previous&&!light&&['some','regular'].includes(p.fitness?.past))return 'Série d’essai · pars léger, ajuste par petits paliers et garde 2 à 3 répétitions en réserve';
  if(!previous)return 'Première séance · commence très léger, garde 2 à 3 répétitions en réserve';
  const rows=validSets(previous.e),kg=Math.min(...rows.map(s=>+s.kg));
  if(!kg)return 'Commence sans charge si possible, puis ajuste selon ta technique';
  if(light||p.training[previous.date]?.fatigue==='high'||rows.some(s=>s.reps<8))return 'Allège sous '+kg+' kg ou repose-toi';
  if(gentle)return 'Reprise · reste à '+kg+' kg ou moins et garde 3 répétitions en réserve';
  return 'Repère '+kg+' kg · '+(rows.every(s=>s.reps>=12)?'si facile, teste le plus petit incrément disponible':'vise une répétition de plus si confortable');
}
function strengthList(c,d,retained=[]){
  if(['cardio','rest'].includes(c.mode))return [];
  const home=p.place==='Maison';
  const choices={
    Pectoraux:home?'Développé couché haltères':'Développé poitrine machine',
    Dos:home?'Rowing haltère':'Tirage horizontal',Épaules:'Élévations latérales',
    Biceps:'Curl haltères',Triceps:home?'Extension triceps haltère':'Extension triceps poulie',
    Jambes:home?'Squat sur chaise':'Presse à cuisses légère',Tronc:'Gainage'
  };
  const sequence={
    'Haut du corps':['Pectoraux','Dos','Épaules','Triceps','Biceps'],
    Bras:['Biceps','Triceps','Dos','Pectoraux'],
    Jambes:['Jambes','Pont fessier','Mollets debout','Tronc'],
    Équilibré:['Dos','Pectoraux','Jambes','Tronc'],
    Pectoraux:['Pectoraux','Triceps','Dos','Épaules'],
    Dos:['Dos','Biceps','Pectoraux','Tronc'],
    Tronc:['Tronc','Dead bug','Pont fessier','Dos']
  };
  const pattern=sequence[c.area]||[c.area,'Dos','Pectoraux','Tronc'];
  const count=c.low?2:c.short&&c.cardio?2:4;
  const groups=pattern.slice(0,count);
  if((c.slot===0||c.slot===4)&&!groups.includes('Jambes')&&!c.kit.skip.includes('Jambes')){
    if(count===2&&c.area==='Bras'&&!c.low)groups.push('Jambes');
    else groups[groups.length-1]='Jambes';
  }
  return matchMoves(groups.map(group=>({
    name:choices[group]||group,
    count:c.low||c.short&&c.cardio&&groups.length>2?1:2
  })),d,c.low,retained);
}
// Old custom routines without scores are still user data.
function keepOldRoutine(d,t){
  if(!t?.exercises||t.planKey||t.prescription||recorded(t))return;
  const previous=suggestedExercises(work(d),d);
  if(t.exercises.length!==previous.length||t.exercises.some((e,i)=>
      e.name!==previous[i].name||e.kind!==previous[i].kind||e.sets?.length!==previous[i].sets.length))t.edited=true;
}
function prescription(d){
  const t=p.training[d];
  keepOldRoutine(d,t);
  if(t?.prescription&&(recorded(t)||t.locked))return t.prescription;
  if(t?.exercises&&recorded(t))return {mode:'legacy',title:workouts[work(d)]?.name||'Séance personnelle',cardio:false};
  return dayChoice(d);
}
function getSession(){
  const t=p.training[selected]??={checked:[],done:false};
  keepOldRoutine(selected,t);
  if(!recorded(t)&&!t.locked){
    const c=dayChoice(selected),key=JSON.stringify([c,p.fitness,p.place,p.duration,Object.keys(p.training).filter(d=>d<selected&&p.training[d].done).length]);
    if(t.planKey!==key||!t.exercises){
      t.prescription=c;t.planKey=key;t.exercises=strengthList(c,selected);
    }
  }
  if(!t.exercises)t.exercises=strengthList(dayChoice(selected),selected);
  return t;
}
function coachSettings(){
  const pref=pref45();
  return `<details class="card sheet" ${p.coach?'':'open'}><summary>Mes préférences sportives</summary>
  <form onsubmit="saveCoach(event)">
  <label for="coachMode">Répartition</label><select id="coachMode"><option value="auto">Selon mon objectif</option>
  ${['mixed','strength','cardio'].map(k=>`<option value="${k}" ${pref.mode===k?'selected':''}>${modes[k]}</option>`).join('')}</select>
  ${cardioChooser('coachSport',pref.sport)}<div>
  <label>Rythme<select id="coachTempo">${options45(tempos,pref.tempo)}</select></label></div>
  <p>Mes priorités · plusieurs choix possibles</p><div class="chipList">${areas.map(x=>`<label><input type="checkbox" name="zone" value="${x}" ${pref.areas.includes(x)?'checked':''}><span>${x}</span></label>`).join('')}</div>
  <p class="muted">Les priorités alternent. Les jambes restent au programme régulièrement, même avec une priorité haut du corps. Modifie la séance du jour si tu préfères autre chose.</p>
  <button class="btn">Actualiser mon programme</button></form></details>`;
}
function saveCoach(event){
  event.preventDefault();
  const old=p.coach;
  p.coach={sport:$('coachSport').value,tempo:$('coachTempo').value,mode:$('coachMode').value,areas:new FormData(event.target).getAll('zone')};
  if(!save()){p.coach=old;return}
  render();
}
function cardioText(c){
  if(c.restart)return 'Reprise · 10 min très faciles, à un rythme qui permet de discuter. Ralentis ou arrête-toi si nécessaire.';
  if(c.interval)return '5 min faciles, puis '+c.cycles+' × (30 s soutenues sans sprinter + 90 s faciles), puis 5 min lentes.';
  return c.minutes+' min à allure '+(c.low?'très facile':'modérée')+'. Commence et termine doucement. Tu dois pouvoir parler.';
}
function openDay(d){selected=d;month=d.slice(0,7);go('sport')}
function programme(){
  const start=weekStart(selected);
  const count=Array.from({length:7},(_,i)=>prescription(add(start,i))).filter(c=>c.mode!=='rest').length;
  return heading('Sport','Ma semaine','Suggestions selon ton objectif et ta disponibilité.')+coachSettings()+picker()+
    `<section class="card sheet"><small>PROGRAMME · ${count} SÉANCE${count===1?'':'S'}</small>
    ${Array.from({length:7},(_,i)=>{
      const d=add(start,i),c=prescription(d);
      return `<button class="planline ${d===selected?'marked':''}" data-date="${esc(d)}" onclick="openDay(this.dataset.date)"><span>${esc(parse(d).toLocaleDateString('fr-FR',{weekday:'short',day:'numeric'}))}</span><b>${esc(c.title)}<small>${c.cardio?c.minutes+' min de cardio · ':''}${p.training[d]?.done?'Terminée':c.mode==='rest'?'Libre':c.mode==='legacy'?'Carnet':esc(modes[c.mode])}</small></b>›</button>`;
    }).join('')}</section>
    <div class="card sheet"><h2>Mon équilibre</h2><p>${esc(weekSignal(selected).advice)}</p><p>Les jours de repos font partie du programme. Une marche tranquille est facultative. Laisse les muscles sollicités récupérer avant une nouvelle séance intense.</p><button class="pill" onclick="go('profil')">Objectif et fréquence</button></div>`;
}
function changePanel(t,c){
  if(t.done)return '';
  return `<details class="sheet swap"><summary>Changer aujourd’hui</summary>
  <form onsubmit="applyToday(event)">
  <label>Format<select id="dayMode">${Object.entries(modes).map(([v,n])=>`<option value="${v}" ${v===c.mode?'selected':''}>${n}</option>`).join('')}</select></label>
  <label>Zone prioritaire<select id="dayArea">${options45(areas,c.area)}</select></label>
  ${cardioChooser('daySport',c.sport)}<div>
  <label>Rythme<select id="dayTempo">${options45(tempos,tempos[+!!c.interval])}</select></label></div>
  <div class="actions"><button class="btn">Appliquer à cette date</button>${p.dayCoach?.[selected]?'<button type="button" class="pill" onclick="applyToday(null)">Plan initial</button>':''}</div></form></details>`;
}
function applyToday(event){
  event?.preventDefault();
  const t=p.training[selected];
  if(recorded(t&&{...t,started:0,elapsed:0,interval:null})){alert('Cette séance contient déjà une activité ou des modifications. Termine-la ou adapte les mouvements directement dans le carnet pour conserver tes saisies.');return}
  if(t?.interval&&!confirm('Changer la séance arrêtera le minuteur de récupération. Continuer ?'))return;
  const old=p.dayCoach;
  p.dayCoach={...old};
  if(event)p.dayCoach[selected]={mode:$('dayMode').value,area:$('dayArea').value,sport:$('daySport').value,tempo:$('dayTempo').value};
  else delete p.dayCoach[selected];
  const empty={checked:[],done:false,started:t?.started,elapsed:t?.elapsed,planKey:"refresh"};
  const c=dayChoice(selected);empty.prescription=c;empty.exercises=strengthList(c,selected);
  p.training[selected]=empty;expandedExercise=0;
  if(!save()){p.dayCoach=old;p.training[selected]=t;return}
  render();
}
function targetsSummary(t){
  if(!t.exercises.length)return '';
  return `<details class="targets"><summary>Objectifs des ${t.exercises.length} mouvements</summary>
  ${t.exercises.map((e,i)=>`<button class="targetRow" onclick="jumpToExercise(${i})"><b>${esc(e.name)}</b><span>${esc(e.goal)}</span></button>`).join('')}
  <small>Poids des haltères par main. N’augmente pas la charge si la technique se dégrade.</small></details>`;
}
function jumpToExercise(i){
  const target=document.querySelectorAll('.trainingbox')[i];
  if(target){target.open=true;target.scrollIntoView({block:'start'})}
}
function sportNote(t){
  const c=prescription(selected);
  return kitPanel(t)+changePanel(t,c)+`<section class="card sheet briefing"><small>AVANT DE COMMENCER</small>
  <h2>${esc(c.title)}</h2>
  ${p.kits?.[selected]?`<p class="kitInfo">${dailyKit(selected).gear.length?esc(dailyKit(selected).gear.join(' · ')):'Sans matériel'}${dailyKit(selected).skip.length?'<br>Au repos · '+esc(dailyKit(selected).skip.join(', ')):''}</p>`:''}
  ${!t.exercises.length&&['mixed','strength'].includes(c.mode)?'<p>Aucun mouvement compatible. Ajuste tes filtres ou choisis le repos.</p>':''}
  ${c.mode==='rest'?'<p>Repos selon ton énergie.</p>':''}
  ${t.exercises.length?'<p>Échauffement doux 5 min · '+t.exercises.length+' mouvements. Garde 2 à 3 répétitions en réserve. Repose-toi plus longtemps si nécessaire.</p>':''}
  ${c.technique?'<p>Option technique · pendant 5 min, répète le premier mouvement sans charge ou à charge légère, avec des pauses.</p>':''}
  ${targetsSummary(t)}
  ${c.low?'<p>Récupération prioritaire · séance allégée.</p>':''}
  ${c.cardio?`<div class="aerobic"><b>${esc(c.sport)} · ${c.minutes} min ${t.exercises.length?'après la musculation':''}</b>
  <p>${cardioText(c)}</p>
  ${c.sport==='Natation'?'<small>Consulte le plan à sec. Garde le téléphone hors de l’eau.</small>':''}
  ${c.interval&&!t.done&&selected===dateStr(new Date())?`<button class="pill" onclick="beginInterval(true,0,session().prescription.cycles)">Après échauffement · lancer ${c.cycles} cycles</button>`:''}
  <div class="fields"><label>Durée cardio (min)<input id="cardioMin" type="number" min="0" max="1440" step="1" value="${esc(t.cardioMin??'')}" onchange="cardioResult(this)"></label>
  <label>Distance (km)<input id="distance" type="number" min="0" step="any" max="500" value="${esc(t.distance??'')}" onchange="cardioResult(this)"></label></div>
  <p id="aeroResult">${cardioDelta(t,c)}</p></div>`:''}</section>`;
}
function cardioDelta(t,c){
  return t.cardioMin?esc(t.cardioMin)+' / '+c.minutes+' min réalisées · '+(t.cardioMin>=c.minutes?'objectif atteint':'suis ton ressenti, sans rattrapage'):'Renseigne ton résultat après l’effort.';
}
function cardioResult(el){
  if(!el.reportValidity())return;
  const t=session();
  t[el.id]=el.value===''?'':Number(el.value);
  save();$('aeroResult').innerHTML=cardioDelta(t,t.prescription);
}

function morning(){
  const s=weekSignal(selected),q=plan(selected),c=prescription(selected);
  const old=Object.entries(p.training).filter(([d,t])=>d<selected&&t.done).sort(([a],[b])=>b.localeCompare(a))[0];
  const last=old?.[1],sets=(last?.exercises||[]).reduce((n,e)=>n+validSets(e).length,0);
  const foods=q?['breakfast','lunch','dinner','snack'].map(k=>R(q[k])).filter(Boolean):[];
  const amount=foods.reduce((n,f)=>n+f.k,0);
  const protein=foods.reduce((n,f)=>n+f.pr,0);
  const top=last?.exercises?.find(e=>validSets(e).length);
  const score=top?exercisePerformance(top):null;
  const status=s.low?'Allège aujourd’hui':s.sleep>0?'Selon ton ressenti':'À renseigner';
  return `<section class="sheet morning">
    <div class="row"><small>MON CARNET</small><button class="pill" onclick="go('programme')">${p.coach?'Ma semaine':'Choisir mes sports'}</button></div>
    <div class="scrapGrid">
    <button onclick="go('journal')" class="note mint"><small>RÉCUPÉRATION</small><b>${status}</b><span>${s.sleep>0?Number(s.sleep).toFixed(1)+' h de sommeil':'Comment ça va ?'}</span></button>
    <button onclick="go('progress')" class="note peach"><small>DERNIÈRE SÉANCE</small><b>${last?(sets+' séries'+(last.cardioMin?' · '+Number(last.cardioMin)+' min':'')):'À venir'}</b><span>${old?esc(fmt(old[0])):'Voir mes progrès'}</span></button></div>
    <details><summary>${s.delta==null?'Conseil du jour':'Tendance · '+(s.delta>0?'+':'')+s.delta.toFixed(1)+' kg en moyenne'}</summary>
    <p>${esc(s.advice)}</p><small>Deux moyennes sur 7 jours · au moins 3 pesées par période. Aucun changement automatique des calories.</small>
    <p>${c.cardio?cardioText(c):'Adapte l’effort à ton énergie du jour.'}</p></details>
    ${top?`<p class="lastMove"><b>${esc(top.name)}</b> · ${top.kind==='time'?score.vol+' s':score.reps+' rép. · '+score.max+' kg max'}</p>`:''}
    <details><summary>Repas et portions · ${foods.length} idées</summary>
    ${foods.map((f,i)=>`<div class="ration"><small>${['Matin','Midi','Soir','Collation'][i]}</small><b>${esc(f.name)}</b>${f.ingredients.map(([name,n,u])=>esc(name)+' '+esc(n)+' '+esc(u)).join(' · ')}</div>`).join('')}
    ${foods.length?`<p>Menu indicatif · ${amount} kcal et ${protein} g de protéines, hors extras. ${hasTargets()?'Repère journalier · '+Number(p.cal)+' kcal et '+Number(p.protein)+' g.':''} Adapte les portions à ta faim et vérifie tes allergies.</p>`:''}
    <details><summary>Ajouter les repas au journal</summary>${dayPlan(selected)}</details>
    <div class="actions"><button class="pill" onclick="go('courses')">Courses de la semaine</button><button class="pill" onclick="go('cuisine')">Mes recettes</button></div></details>
    </section>`;
}
function supplementNote(){
  return `<details class="card sheet"><summary>Protéines et créatine</summary>
  <p>${hasTargets()?'Repère de la journée · '+Number(p.protein)+' g. Journal du jour sélectionné · '+Math.round(totals().pr)+' g. Un journal incomplet ne signifie pas une carence.':'Complète ton bilan pour obtenir un repère de protéines.'}</p>
  <p>Privilégie d’abord les aliments habituels. Un bol de skyr, des œufs ou du tofu peuvent compléter un repas. Si l’alimentation suffit, une poudre protéinée est inutile.</p>
  <p>Pour les adultes en bonne santé qui font régulièrement de la musculation, la créatine monohydrate est facultative. Une dose couramment étudiée est de 3 à 5 g par jour, sans phase de charge. Elle ne brûle pas les graisses. Une rétention d’eau peut faire monter le poids sans prise de graisse.</p>
  <p>En cas de maladie rénale, grossesse, allaitement, traitement ou doute, demande conseil à un professionnel de santé avant toute supplémentation.</p></details>`;
}

function cardioHistory(){
  const records=Object.entries(p.training).filter(([,t])=>t.done&&t.prescription?.cardio&&t.cardioMin>0).sort(([a],[b])=>b.localeCompare(a));
  if(!records.length)return '';
  return `<section class="card sheet"><h2>Mon cardio</h2>${records.map(([day,t],i)=>{
    const c=t.prescription;
    const prev=records.slice(i+1).find(([,x])=>x.prescription.sport===c.sport&&x.prescription.interval===c.interval)?.[1];
    const delta=prev?Number(t.cardioMin)-Number(prev.cardioMin):0;
    return `<div class="entry"><div><b>${esc(c.sport)} · ${esc(fmt(day))}</b><p>${esc(t.cardioMin)} / ${esc(c.minutes)} min ${t.distance?' · '+Number(t.distance)+' km':''}</p>
    <small>${c.interval?'Fractionné':'Endurance'} · ${prev?(delta>0?'+':'')+delta+' min par rapport à la précédente':'Première référence'}</small></div>
    <button class="pill" data-date="${esc(day)}" onclick="openDay(this.dataset.date)">Voir</button></div>`;
  }).join('')}</section>`;
}

const feels=['Non renseigné','En forme','Normal','Fatigué'];
function journalPage(){
  const row=p.journal?.[selected]||{};
  const weight=p.weights.find(r=>r.date===selected)?.weight;
  const photos=Object.entries(p.journal||{}).filter(([,x])=>/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x.image)).sort(([a],[b])=>a.localeCompare(b));
  const history=Object.entries(p.journal||{}).sort(([a],[b])=>b.localeCompare(a));
  return heading('Suivi','Mon carnet','Une note, une pesée ou une photo, à ton rythme.')+picker()+`
  <section class="card sheet">
  <form onsubmit="saveDayEntry(event)">
  <div class="fields"><label>Mon ressenti<select id="feeling">${options45(feels,row.feel)}</select></label>
  <label>Poids (kg)<input id="journalKg" type="number" step="any" min="30" max="350" value="${esc(weight)}"></label></div>
  <label>Ce que je retiens<textarea maxlength="500" id="dayNote" placeholder="Énergie, progrès, sommeil…">${esc(row.text)}</textarea></label>
  <label>Photo facultative · silhouette ou balance<input type="file" id="entryPhoto" accept="image/*"></label>
  <p class="muted">Une photo par date, compressée sur cet appareil. Elle remplace la précédente de cette date. Aucun envoi. Les photos sont visibles par les utilisateurs de ce navigateur et incluses dans les sauvegardes JSON non chiffrées.</p>
  <div class="actions"><button class="btn" id="keepEntry">Enregistrer ma journée</button>
  ${row.image?'<button type="button" class="pill" onclick="erasePhoto()">Supprimer la photo</button>':''}</div>
  <p id="entryStatus" role="status"></p></form></section>
  ${photos.length?`<section class="card sheet"><h2>Avant / après</h2><div class="comparePhotos">${[0,photos.length-1].slice(0,Math.min(2,photos.length)).map((pos,i)=>`
    <div><label>${i?'Après':'Avant'}<select onchange="pickPortrait(this)">${photos.map(([d],j)=>`<option value="${esc(d)}" ${j===pos?'selected':''}>${esc(d.split('-').reverse().join('/'))}</option>`).join('')}</select></label>
    <figure>${photoCard(photos[pos][0])}</figure></div>`).join('')}</div>
    ${photos.length===1?'<small>Ajoute une photo à une autre date pour comparer.</small>':''}</section>`:''}
  <section class="card sheet"><h2>Au fil des jours</h2>${history.map(([date,x])=>`<button class="planline" data-date="${esc(date)}" onclick="setDate(this.dataset.date);window.scrollTo(0,0)"><span>${esc(date.slice(8)+'/'+date.slice(5,7))}</span><b>${esc(x.feel)}${x.image?' · photo':''}<small>${esc(x.text)}</small></b>›</button>`).join('')||'<p>Ton premier souvenir apparaîtra ici.</p>'}</section>`;
}
function photoCard(day){
  const entry=p.journal[day],kg=p.weights.find(x=>x.date===day)?.weight;
  return `<img alt="Photo du ${esc(day)}" src="${esc(entry.image)}"><figcaption>${kg!=null?esc(kg)+' kg · ':''}${esc(entry.feel)}</figcaption>`;
}
function pickPortrait(el){el.closest('div').querySelector('figure').innerHTML=photoCard(el.value)}
function erasePhoto(){
  if(!confirm('Supprimer cette photo de cet appareil ?'))return;
  const item=p.journal[selected],old=item.image;
  delete item.image;if(!save())item.image=old;render();
}
async function saveDayEntry(event){
  event.preventDefault();
  const target=p,date=selected,btn=$('keepEntry'),file=$('entryPhoto').files[0];
  const entry={...p.journal?.[date],text:$('dayNote').value.trim(),feel:$('feeling').value};
  const kg=$('journalKg').value;
  if(date>dateStr(new Date())){alert('Choisis une date passée ou le jour même.');return}
  btn.disabled=true;
  try{
    if(file){
      if(entry.image&&!confirm('Remplacer la photo de cette journée ?'))return;
      const image=await createImageBitmap(file);
      const canvas=document.createElement('canvas'),ratio=Math.min(1,768/Math.max(image.width,image.height));
      canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
      canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);image.close();
      entry.image=canvas.toDataURL('image/jpeg',.72);
    }
    if(!btn.isConnected||target!==p||date!==selected)return;
    const old={weights:p.weights,journal:p.journal};
    p.journal={...p.journal,[date]:entry};
    if(kg)p.weights=[...p.weights.filter(x=>x.date!==date),{...p.weights.find(x=>x.date===date),date,weight:Number(kg)}];
    if(!save()){Object.assign(p,old);return}
    render();$('entryStatus').textContent='Journée enregistrée.';
  }catch{alert('Impossible d’importer cette photo. Essaie une image JPEG ou PNG.')}
  finally{btn.disabled=false}
}

// Equipment and exclusions are specific to one profile and one date.
const kitLabels=['Haltères','Banc','Machines','Poulie','Élastique','Barre','Barre de traction','Chaise','Barres parallèles'];
const muscleLabels=['Jambes','Pectoraux','Dos','Épaules','Biceps','Triceps','Tronc'];
const gearMap={
  'Développé couché barre':['Barre','Banc'],'Développé couché haltères':['Haltères','Banc'],
  'Développé incliné haltères':['Haltères','Banc'],'Développé poitrine machine':['Machines'],
  'Écartés haltères':['Haltères','Banc'],'Pec deck':['Machines'],'Dips':['Barres parallèles'],
  'Dips assistés':['Machines'],'Extension triceps poulie':['Poulie'],'Barre au front':['Barre','Banc'],
  'Développé épaules machine':['Machines'],'Élévations latérales':['Haltères'],'Face pull':['Poulie'],
  'Tractions':['Barre de traction'],'Tractions assistées':['Machines'],'Tirage vertical':['Poulie'],
  'Tirage horizontal':['Poulie'],'Rowing assis':['Machines'],'Rowing barre':['Barre'],
  'Curl marteau':['Haltères'],'Curl barre':['Barre'],'Curl pupitre':['Machines'],'Curl poulie':['Poulie'],
  'Presse à cuisses légère':['Machines'],'Squat sur chaise':['Chaise'],'Goblet squat':['Haltères'],
  'Leg curl':['Machines'],'Leg extension':['Machines']
};
const extraMoves=[
  ['Squat au poids du corps','Jambes'],['Fente statique','Jambes'],['Squat avec élastique','Jambes'],
  ['Pompes au mur','Pectoraux'],['Pompes sur les genoux','Pectoraux'],['Développé au sol avec haltères','Pectoraux'],
  ['Pompes serrées au mur','Triceps'],['Extension triceps avec élastique','Triceps'],
  ['Curl avec élastique','Biceps'],['Curl en résistance manuelle','Biceps'],['Curl concentration haltère','Biceps'],
  ['Tirage avec élastique','Dos'],['Tirage en W au sol','Dos'],['Anges inversés au sol','Dos'],
  ['Élévations latérales avec élastique','Épaules'],['Cercles de bras','Épaules'],['Glissés de bras au mur','Épaules'],
  ['Gainage latéral','Tronc','time'],['Gainage sur les genoux','Tronc','time']
];
for(const [name,group,kind] of extraMoves)catalog.push([name,group,'deux',kind]);
const gearOf=name=>gearMap[name]||(/haltère/i.test(name)?['Haltères']:/élastique/.test(name)?['Élastique']:[]);
const groupOf=name=>catalog.find(r=>r[0]===name)?.[1];
function dailyKit(d){
  return p.kits?.[d]||{gear:p.place==='Maison'?['Haltères','Chaise']:kitLabels,skip:[]};
}
function allowedMove(name,kit){
  const group=groupOf(name);
  if(!group||group==='Cardio'||kit.skip.includes(group)||!gearOf(name).every(k=>kit.gear.includes(k)))return false;
  const also=[];
  if(/Pompes|Dips|Développé/.test(name))also.push('Épaules','Triceps');
  if(/Pompes|Dips/.test(name))also.push('Pectoraux');
  if(/Tirage|Tractions|Rowing/.test(name))also.push('Biceps','Dos');
  if(/Gainage/.test(name))also.push('Épaules');
  return !also.some(zone=>kit.skip.includes(zone));
}
function availableMoves(kit,used){
  return catalog.map(x=>x[0]).filter(name=>allowedMove(name,kit)&&!used.has(name));
}
function plannedMove(name,n,d,low){
  const gentle=gentleStart(name,d);
  if(gentle)n=1;
  const time=catalog.find(c=>c[0]===name)?.[3]==='time';
  const load=gearOf(name).length===0||['Squat sur chaise','Dips','Tractions'].includes(name)
    ?'Poids du corps · 0 kg ajouté':gearOf(name).includes('Élastique')?'Résistance légère · 0 kg ajouté':goalFor(name,d,low);
  return {id:uid(),name,kind:time?'time':'strength',goal:(gentle?'Départ doux · ':'')+(time?n+' × 20 s · respiration régulière':n+' × 8–12 · '+load),
    sets:Array.from({length:n},()=>({kg:'',reps:'',sec:''}))};
}
function matchMoves(list,d,light,retained=[]){
  const kit=dailyKit(d),used=new Set(retained.map(e=>e.name));
  const result=[];
  for(const entry of list){
    if(used.has(entry.name))continue;
    const group=groupOf(entry.name);
    if(kit.skip.includes(group))continue;
    const compatible=availableMoves(kit,used).filter(n=>groupOf(n)===group);
    const firstChoice=group==='Jambes'&&compatible.includes('Squat au poids du corps')?'Squat au poids du corps':compatible[0];
    const name=compatible.includes(entry.name)?entry.name:firstChoice;
    if(!name)continue;
    result.push(plannedMove(name,entry.count,d,light));used.add(name);
  }
  return result;
}
function hasInput(e){
  return e.sets?.some(s=>['kg','sec','reps'].some(k=>s[k]!=null&&s[k]!==''));
}
function kitPanel(t){
  if(t.done)return '';
  const kit=dailyKit(selected);
  const chips=(items,key)=>items.map(n=>`<label><input name="${key}" type="checkbox" value="${n}" ${kit[key].includes(n)?'checked':''}><span>${n}</span></label>`).join('');
  return `<details class="sheet swap" id="dayKit"><summary>Matériel et zones du jour</summary>
  <form onsubmit="applyKit(event)">
  <b>Matériel disponible</b>
  <div class="actions"><button type="button" class="pill" onclick="selectGear(false)">Sans matériel</button>
  <button type="button" class="pill" onclick="selectGear(true)">Tout cocher</button></div>
  <div class="chipList">${chips(kitLabels,'gear')}</div>
  <p><b>Zones à laisser au repos</b></p>
  <div class="chipList">${chips(muscleLabels,'skip')}</div>
  <p class="muted">Pour le ${esc(fmt(selected))} uniquement. Les séries saisies restent visibles. Si tu coches les jambes, le cardio proposé est aussi mis en pause. Certains mouvements sollicitent aussi des muscles secondaires. En cas de douleur, arrête.</p>
  <div class="actions"><button class="btn">Adapter la séance</button>
  ${p.kits?.[selected]?'<button type="button" class="pill" onclick="applyKit(null)">Effacer les filtres</button>':''}</div></form></details>`;
}
function selectGear(checked){
  document.querySelectorAll('#dayKit [name=gear]').forEach(el=>el.checked=checked);
}
function applyKit(event){
  event?.preventDefault();
  const t=session(),old=p.kits;
  if(t.done)return;
  if(t.interval&&!t.interval.finished){alert('Arrête le minuteur de série avant de modifier les filtres.');return}
  const keep=t.exercises.filter(e=>hasInput(e)||!groupOf(e.name));
  if(t.edited&&!confirm('Recalculer les exercices non renseignés ? Les saisies et mouvements personnalisés seront conservés.'))return;
  p.kits={...old};
  if(event){
    const data=new FormData(event.target);
    p.kits[selected]={gear:data.getAll('gear'),skip:data.getAll('skip')};
  }else delete p.kits[selected];
  const c=dayChoice(selected);
  const exercises=keep.concat(strengthList(c,selected,keep));
  const next={...t,prescription:c,exercises,edited:keep.length>0,planKey:"refresh"};
  if(t.cardioMin||t.distance)next.prescription={...c,sport:t.prescription?.sport,minutes:t.prescription?.minutes,interval:t.prescription?.interval,cardio:true};
  p.training[selected]=next;
  if(!save()){p.kits=old;p.training[selected]=t;return}
  expandedExercise=keep.length<exercises.length?keep.length:0;
  render();
}
function alternativePanel(e,i,t){
  if(t.done||!groupOf(e.name)||groupOf(e.name)==='Cardio')return '';
  const kit=dailyKit(selected),used=new Set(t.exercises.map(v=>v.name));
  const alternatives=availableMoves(kit,used).filter(name=>groupOf(name)===groupOf(e.name));
  alternatives.sort((a,b)=>Number(gearOf(a).length>0)-Number(gearOf(b).length>0));
  return `<details class="alternatives"><summary>Alternatives · ${groupOf(e.name)}</summary>
    <p class="muted">${hasInput(e)?'Les séries déjà saisies sont conservées. Le choix ajoute un mouvement.':'Choisis un mouvement pour remplacer celui-ci.'}</p>
    ${alternatives.length?alternatives.map(name=>`<button class="targetRow" data-move="${esc(name)}" onclick="swapMove(${i},this.dataset.move)"><b>${esc(name)}</b><span>${gearOf(name).join(' + ')||'Sans matériel'}</span></button>`).join(''):'<p>Aucune autre proposition avec ces filtres. Modifie le matériel ou choisis une autre zone.</p>'}
    <button class="pill" onclick="editDayKit()">Revoir mes filtres</button></details>`;
}
function editDayKit(){
  $('dayKit').open=true;$('dayKit').scrollIntoView({block:'start'});
}
function swapMove(i,name){
  const t=session(),prev=t.exercises[i];
  if(t.done||!prev||!allowedMove(name,dailyKit(selected))||groupOf(prev.name)!==groupOf(name))return;
  const exercises=[...t.exercises],append=hasInput(prev);
  const move=plannedMove(name,Math.max(1,prev.sets.length),selected,t.prescription?.low);
  expandedExercise=append?i+1:i;
  exercises.splice(expandedExercise,append?0:1,move);
  p.training[selected]={...t,exercises,edited:true};
  if(!save()){p.training[selected]=t;return}
  render();jumpToExercise(expandedExercise);
}
