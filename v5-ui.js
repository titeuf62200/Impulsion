'use strict';
// Visual layer: existing data, coaching and storage remain the source of truth.
const zoneVisual5={
 'Pectoraux':['Développé couché','chest'],'Dos':['Tractions','back'],'Épaules':['Développé épaules','shoulders'],
 'Bras':['Curl haltères','arms'],'Biceps':['Curl haltères','biceps'],'Triceps':['Extension triceps','triceps'],
 'Tronc':['Gainage','core'],'Jambes':['Squat','legs'],'Haut du corps':['Développé couché','upper'],'Équilibré':['Squat','all']
};
function muscleMap5(zone){
 const rear=['back','triceps'].includes(zone),active=(...keys)=>keys.includes(zone)||zone==='all'||zone==='upper'&&keys.some(k=>['chest','back','shoulders','arms','biceps','triceps'].includes(k))?'#ec5425':'#e5e7eb';
 return '<svg class="muscle-map5" viewBox="0 0 84 120" aria-hidden="true"><g stroke="#747b83" stroke-width="1.25" stroke-linejoin="round"><ellipse cx="42" cy="12" rx="9" ry="11" fill="#f3f4f6"/><path d="M37 22 L36 26 25 29 18 42 21 68 16 84 22 87 30 65 32 51 31 72 26 91 29 116 38 116 42 83 46 116 55 116 58 91 53 72 52 51 54 65 62 87 68 84 63 68 66 42 59 29 48 26 47 22Z" fill="#f3f4f6"/><path d="M25 29 Q17 32 18 42 L27 45 32 33Z M59 29 Q67 32 66 42 L57 45 52 33Z" fill="'+active('shoulders')+'"/><path d="M31 33 Q36 29 41 34 L41 49 Q34 51 28 44Z M53 33 Q48 29 43 34 L43 49 Q50 51 56 44Z" fill="'+active(rear?'back':'chest')+'"/><path d="M20 44 L27 47 29 58 24 68 21 65Z M64 44 L57 47 55 58 60 68 63 65Z" fill="'+active('arms',rear?'triceps':'biceps')+'"/><path d="M33 51 L41 52 41 71 32 68Z M51 51 L43 52 43 71 52 68Z" fill="'+active(rear?'back':'core')+'"/><path d="M31 74 L41 78 37 97 28 94Z M53 74 L43 78 47 97 56 94Z M29 98 L36 100 37 114 30 114Z M55 98 L48 100 47 114 54 114Z" fill="'+active('legs')+'"/></g></svg>';
}
function zoneTile5(name,pref){
 const [move,zone]=zoneVisual5[name];
 return '<label class="zone-tile5"><input type="checkbox" name="zone" value="'+esc(name)+'" '+(pref.areas.includes(name)?'checked':'')+'><span class="zone-inner5"><span class="zone-art5">'+sprite(move)+muscleMap5(zone)+'</span><b>'+esc(name==='Tronc'?'Abdos / tronc':name)+'</b><i aria-hidden="true">✓</i></span></label>';
}
coachSettings=function(){
 const pref=pref45();
 return '<details class="card sheet preferences5" '+(p.coach?'':'open')+'><summary>Mes préférences sportives</summary><form onsubmit="saveCoach(event)"><p class="muted">Personnalise tes prochaines séances. Tes performances restent enregistrées.</p><label for="coachMode">Type d’entraînement</label><select id="coachMode"><option value="auto" '+(pref.mode==='auto'?'selected':'')+'>Selon mon objectif</option>'+['mixed','strength','cardio'].map(k=>'<option value="'+k+'" '+(pref.mode===k?'selected':'')+'>'+modes[k]+'</option>').join('')+'</select><div class="section5">'+cardioChooser('coachSport',pref.sport)+'<label>Rythme<select id="coachTempo">'+options45(tempos,pref.tempo)+'</select></label></div><div class="section5"><h3>Mes zones de musculation</h3><p class="muted">Sélectionne les muscles que tu souhaites privilégier. Plusieurs choix possibles.</p><div class="zone-grid5">'+['Pectoraux','Dos','Épaules','Bras','Biceps','Triceps','Tronc','Jambes'].map(n=>zoneTile5(n,pref)).join('')+'</div><h3>Vue d’ensemble</h3><div class="zone-grid5">'+['Haut du corps','Équilibré'].map(n=>zoneTile5(n,pref)).join('')+'</div><small>Les silhouettes indiquent les zones principales, pas la technique ni une mesure médicale de récupération.</small></div><button class="btn">Enregistrer mes préférences</button></form></details>';
};
const links5={
 home:[['sport','Ma séance','Démarrer ou reprendre'],['nutrition','Mon journal','Ajouter un repas'],['calendar','Ma semaine','Horaires et disponibilités'],['connect','Ma santé','Montre et balance']],
 programme:[['calendar','Mon emploi du temps','Planifier autour du travail'],['sport','Ma séance','Voir le carnet'],['progress','Mes performances','Suivre mes progrès']],
 nutrition:[['cuisine','Mes recettes','Idées et frigo'],['courses','Mes courses','Liste et drives']],
 weight:[['connect','Appareils connectés','Importer mes données'],['journal','Mon carnet','Ressenti et photos']],
 profil:[['bilan','Mes objectifs','Bilan personnalisé'],['avatar','Mon avatar','Personnaliser mon profil']]
};
function shortcutPanel5(){
 return '<div class="shortcuts5" aria-label="Accès rapides">'+(links5[page]||[]).map(([id,title,desc])=>'<button type="button" onclick="go(\''+id+'\')"><b>'+title+'</b><small>'+desc+'</small><span aria-hidden="true">›</span></button>').join('')+'</div>';
}
const organize5Base=organize;
organize=function(app){
 organize5Base(app);
 app.classList.add('ui5');
 if(links5[page]){const anchor=app.querySelector('.subnav');if(anchor)anchor.insertAdjacentHTML('afterend',shortcutPanel5());else app.insertAdjacentHTML('afterbegin',shortcutPanel5());}
 // Keep the new settings and choices discoverable; do not hide active workout controls.
 if(page==='home'||page==='sport'){
 const choice=[...app.querySelectorAll('section.card')].find(x=>x.querySelector('h2')?.textContent==='Trois choix pour aujourd’hui');
 const anchor=app.querySelector('.row.section');
 if(choice&&anchor)anchor.after(choice);
 }
 if(page==='programme'){
 const pref=app.querySelector('.preferences5'),plan=app.querySelector('section.card.sheet');
 if(pref&&plan)plan.before(pref);
 }
 if(page==='sport'){
 app.querySelectorAll('details.trainingbox').forEach((el,i)=>{
 const e=session().exercises[i];if(!e)return;const group=groupOf(e.name);
 const mapping=zoneVisual5[group];if(mapping)el.querySelector('summary')?.insertAdjacentHTML('beforeend',muscleMap5(mapping[1]));
 });
 }
};
