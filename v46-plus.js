'use strict';
function choices46(){
 const t=p.training[selected], blocked=recorded(t)||t?.locked||selected<today||p.schedule[selected]?.unavailable;
 const low=weekSignal(selected).low;
 return '<section class="card"><h2>Trois choix pour aujourd’hui</h2><p>Choisis une seule option. Le repos est une option à part entière.</p>'+
 [['strength','Musculation','Exercices adaptés au matériel et à ton niveau'],['cardio','Cardio doux','Endurance à allure confortable'],['rest','Récupération','Repos ou mobilité douce facultative']].map(([mode,label,desc])=>'<div class="entry"><div><b>'+label+'</b><p>'+desc+'</p></div><button class="pill" '+(blocked||low&&mode!=='rest'?'disabled':'')+' onclick="choose46(\''+mode+'\')">Choisir</button></div>').join('')+
 (blocked?'<p class="muted">Date passée, indisponibilité ou séance déjà renseignée : historique préservé.</p>':low?'<p>Récupération recommandée aujourd’hui.</p>':'')+'</section>';
}
function choose46(mode){
 const t=p.training[selected];
 if(!['strength','cardio','rest'].includes(mode)||recorded(t)||t?.locked||selected<today||p.schedule[selected]?.unavailable||weekSignal(selected).low&&mode!=='rest')return;
 const prev=p.dayCoach,old=p.training[selected],pref=pref45();
 if(mode!=='rest'&&!work(selected)&&!confirm('Ce jour était prévu au repos. Modifier le programme ?'))return;
 p.dayCoach={...prev,[selected]:{mode,area:prescription(selected).area||'Équilibré',sport:pref.sport,tempo:tempos[0]}};
 delete p.training[selected];
 if(!save()){p.dayCoach=prev;if(old)p.training[selected]=old;return}
 go('sport');
}
const homePlus46=home,sportPlus46=sport;
home=function(){return homePlus46()+choices46()};
sport=function(){return sportPlus46()+choices46()};
const tasteLevels46=[['','Non renseigné'],['love','J’adore'],['like','J’aime'],['neutral','Indifférent'],['sometimes','Occasionnellement'],['dislike','Je n’aime pas']];
function foodSettings46(){
 const names=[...new Set([...Object.values(families).flat(),...Object.keys(p.tastes46||{})])].sort((a,b)=>a.localeCompare(b,'fr'));
 return '<section class="card"><h2>Mes goûts détaillés</h2><p>Les goûts sont enregistrés séparément. Les recettes restent des suggestions à vérifier.</p><label>Rechercher un aliment<input id="tasteQuery46" type="search" oninput="tasteFilter46(this.value)"></label><label>Ajouter un aliment absent<input id="tasteNew46" maxlength="100"></label><button class="pill" onclick="addTaste46()">Ajouter</button><div id="tasteList46">'+names.map(n=>tasteRow46(n)).join('')+'</div><label>Allergies et intolérances (note personnelle)<textarea maxlength="1000" onchange="saveAllergy46(this.value)">'+esc(p.allergies46||'')+'</textarea></label><p class="notice">Cette note ne constitue pas un filtre de sécurité : vérifie la composition des recettes et produits.</p></section>';
}
function tasteRow46(n){const current=p.tastes46?.[n]||(p.foods.includes(n)?'like':'');return '<div class="entry" data-taste46="'+esc(n)+'"><label style="flex:1">'+esc(n)+'<select data-name="'+esc(n)+'" onchange="saveTaste46(this)">'+tasteLevels46.map(([v,l])=>'<option value="'+v+'" '+(current===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label></div>'}
function tasteFilter46(q){const norm=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');document.querySelectorAll('[data-taste46]').forEach(e=>e.hidden=!norm(e.dataset.taste46).includes(norm(q)))}
function saveTaste46(el){const n=el.dataset.name,v=el.value;if(!tasteLevels46.some(x=>x[0]===v))return;const old=p.tastes46,foods=p.foods;p.tastes46={...old,[n]:v};p.foods=foods.filter(x=>x!==n);if(['love','like'].includes(v))p.foods.push(n);if(!save()){p.tastes46=old;p.foods=foods;render();return}document.querySelectorAll('[data-food]').forEach(e=>{if(e.value===n)e.checked=p.foods.includes(n)});}
function addTaste46(){const n=$('tasteNew46').value.trim();if(!n||n.length>100||['__proto__','constructor','prototype'].includes(n))return;const old=p.tastes46;p.tastes46={...old,[n]:p.tastes46?.[n]||''};if(!save()){p.tastes46=old;return}rememberForm();render()}
function saveAllergy46(v){const old=p.allergies46;p.allergies46=v.slice(0,1000);if(!save())p.allergies46=old}
const profilePlus46=profile;
profile=function(){return profilePlus46()+foodSettings46()};
const shops46=[['auchan','Auchan','https://www.auchan.fr/'],['carrefour','Carrefour','https://www.carrefour.fr/'],['inter','Intermarché','https://www.intermarche.com/']];
function driveCompare46(){
 const start=weekStart(selected),checked=p.shopping[start]||{},pending=shoppingList().filter(([id])=>!checked[id]), prices=p.drivePrices46?.[start]||{};
 const stats=shops46.map(([key,label])=>{let values=pending.map(([id])=>prices[id]?.[key]).filter(x=>typeof x==='number'&&Number.isFinite(x));return {label,total:values.reduce((a,b)=>a+b,0),count:values.length}});
 const complete=stats.filter(x=>x.count===pending.length&&pending.length>0).sort((a,b)=>a.total-b.total);
 return '<section class="card"><h2>Comparer les drives</h2><p>Articles manquants uniquement. Entre le prix de la quantité demandée, pas le prix au kilo. Aucune récupération automatique de prix.</p>'+shops46.map(([k,n,url])=>'<a class="pill" href="'+url+'" target="_blank" rel="noopener noreferrer">'+n+' ↗</a>').join(' ') +'<p>'+ (complete.length?'Panier complet le moins cher parmi les prix saisis : '+esc(complete[0].label)+' · '+complete[0].total.toFixed(2)+' €':'Renseigne tous les articles pour comparer un panier complet.')+'</p>'+stats.map(x=>'<p>'+x.label+' : '+x.total.toFixed(2)+' € ('+x.count+'/'+pending.length+')</p>').join('')+pending.map(([id,x])=>'<fieldset><legend>'+esc(x.name)+' · '+esc(x.n)+' '+esc(x.u)+'</legend>'+shops46.map(([k,n])=>'<label>'+n+' (€)<input type="number" min="0" max="10000" step="0.01" data-item="'+esc(id)+'" data-shop="'+k+'" value="'+esc(prices[id]?.[k]??'')+'" onchange="drivePrice46(this)"></label>').join('')+'</fieldset>').join('')+'</section>';
}
function drivePrice46(el){const k=el.dataset.shop,id=el.dataset.item,start=weekStart(selected),v=el.value===''?null:Number(el.value);if(!shops46.some(x=>x[0]===k)||v!==null&&(!Number.isFinite(v)||v<0||v>10000))return;const old=p.drivePrices46;const week={...old?.[start]},row={...week[id]};row[k]=v;week[id]=row;p.drivePrices46={...old,[start]:week};if(!save())p.drivePrices46=old;render()}
const coursesPlus46=courses;
courses=function(){return coursesPlus46()+driveCompare46()};
function mealTimes46(d){const s=p.schedule[d]||{},early=s.start&&s.start<'08:00',late=s.end&&s.end>'19:00';return '<section class="card"><h2>Horaires indicatifs des repas</h2><p>Petit déjeuner : '+(early?'avant le travail':'07:30–09:00')+' · Déjeuner : selon ta pause · Collation : selon la faim · Dîner : '+(late?'pendant une pause ou après le travail':'19:00–20:30')+'</p><p>Décale librement les repas selon tes horaires, ta faim et ta séance. Pas de restriction automatique.</p></section>'}
const calendarPlus46=calendar;
calendar=function(){return calendarPlus46()+mealTimes46(selected)};
