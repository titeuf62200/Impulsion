from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, shutil
root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'))
 for width in (360,1280):
  page=b.new_page(viewport=dict(width=width,height=820))
  errors=[]; msgs=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('dialog',lambda d:(msgs.append(d.message),d.accept()))
  if not os.getenv('LIVE'): page.route('**/*',lambda r: r.fulfill(path=root/r.request.url.split('/')[-1]) if r.request.url.split('/')[-1] in ('index.html','daily.js','pictos.js','coach.js','personal.js','studio.js','studio.css','alerts.js','embleme-impulsion.webp','logo-impulsion.webp') else r.abort())
  page.goto(os.getenv('LIVE','https://localhost/impulsion/index.html'))
  page.set_default_timeout(2500)
  assert page.evaluate('selected===today && document.querySelector(".brand-mark").naturalWidth>0')
  for btn in page.locator('#nav button').all():
   btn.click()
   assert page.evaluate('document.body.scrollWidth<=innerWidth && document.querySelector("#app").innerText.length>40')
  assert page.locator('#nav button').count()==5
  page.click('#av')
  file=dict(name='profile.json',mimeType='application/json',buffer=json.dumps(dict(schema='impulsion-profile-v1',name='Test',email='test@example.org',weight=81,goal=80)).encode())
  page.locator('#profileFile').set_input_files(file)
  page.wait_for_function("p.name==='Test'")
  assert page.evaluate('db.profiles.length===2 && p.weight===81 && p.goal===80')
  assert not page.locator('#pf_cal,#pf_protein').count()
  page.fill('#pf_height','180')
  page.fill('#pf_age','35')
  page.select_option('#pf_sex','m')
  page.select_option('#pf_factor','1.4')
  page.select_option('#pf_objective','loss')
  page.click('.fitPanel summary')
  page.select_option('#fit_past','regular')
  page.select_option('#fit_force','steady')
  page.select_option('#fit_breath','ease')
  page.check('[data-gentle][value=Jambes]')
  assert page.evaluate('document.body.scrollWidth<=innerWidth')
  page.get_by_role('button',name='Avatar',exact=True).click()
  page.get_by_role('button',name='Ronds',exact=True).click()
  page.get_by_role('button',name='Enregistrer',exact=True).click()
  assert page.input_value('#pf_age')=='35'
  assert page.evaluate('p.portrait.eyes===1')
  page.locator('details.foods summary').first.click()
  page.locator('[data-food]').first.check()
  page.locator('form[onsubmit^=saveProfile] button.btn:not([type])').last.click()
  assert page.evaluate("p.foods.includes('Cabillaud') && page==='bilan' && p.cal===2100 && p.protein===130"),errors
  assert 'Cabillaud' in page.inner_text('#app')
  page.reload()
  assert page.evaluate('p.assessed && p.portrait.eyes===1')
  assert page.evaluate('''()=>{
    if(p.fitness.zones[0]!=='Jambes'||p.fitness.past!=='regular'||cardioCap(today,'Vélo')!==10)return false;
    const move=(name)=>plannedMove(name,2,today,false);
    if(move('Squat sur chaise').sets.length!==1||move('Curl haltères').sets.length!==2)return false;
    const saved=p.training,fit=p.fitness;
    p.training={};p.fitness={...fit,start:add(today,-4),cardioStart:add(today,-4),force:'ease'};
    const curl=()=>move('Curl haltères');
    const trial=curl().goal.includes('paliers')&&curl().sets.length===1;
    for(const i of [1,2])p.training[add(today,-i)]={done:true,cardioMin:10,prescription:{sport:'Vélo'},
      exercises:[{name:'Curl haltères',kind:'strength',sets:[{kg:9,reps:10}]}]};
    const ok=trial&&curl().sets.length===2&&curl().goal.includes('9 kg')&&move('Squat sur chaise').sets.length===1&&
      cardioCap(today,'Vélo')===15&&cardioCap(today,'Natation')===10;
    p.training=saved;p.fitness=fit;
    return ok;
  }''')
  assert page.locator('#av img').evaluate('el=>el.naturalWidth>0')
  page.evaluate("go('nutrition')")
  page.get_by_role('button',name='Recettes',exact=True).click()
  page.fill('#pantry','poulet, brocoli, riz')
  page.get_by_text('Avec mon stock').click()
  assert 'Poulet' in page.inner_text('#dish')
  page.get_by_text('Selon mes goûts').click()
  assert 'Cabillaud' in page.inner_text('#dish')
  page.evaluate("go('home')")
  page.get_by_text('Commencer ma séance').click()
  page.reload()
  page.get_by_text('Séance en cours').click()
  page.get_by_text('Pause',exact=True).click()
  page.get_by_text('Reprendre',exact=True).click()
  page.get_by_text('Terminer et enregistrer').click()
  assert page.evaluate('session().done && session().duration>=1')
  page.evaluate("go('connect')")
  page.locator('summary').first.click()
  page.fill('#sc_weight','80.4')
  page.fill('#sc_visceralIndex','7')
  page.get_by_text('Enregistrer les mesures').click()
  assert page.evaluate('currentWeight()===80.4 && p.activity[selected].visceralIndex===7')
  page.evaluate('switchProfile(0)')
  assert page.evaluate("!p.pantry && !p.email")
  page.click('#av')
  assert page.locator('#pf_name').count()==1
  page.evaluate("go('nutrition')")
  for k,v in dict(mn='Test',mk='300',mp='15',mc='30',mf='10').items():page.fill('#'+k,v)
  page.locator('#mn').press('Enter')
  page.reload()
  assert page.evaluate('totals().k===300'),errors
  page.evaluate("go('connect')")
  def health(n):
   page.locator('input[type=file]').first.set_input_files(dict(name='test.json',mimeType='application/json',buffer=json.dumps(dict(schema='impulsion-health-v1',days=[dict(date='2025-01-01',steps=n)])).encode()))
   page.wait_for_timeout(150)
  health(100)
  assert page.evaluate("p.activity['2025-01-01'].steps===100"),msgs
  health(-1)
  assert 'invalide' in msgs[-1]
  page.click('#av')
  backup=page.evaluate("JSON.stringify(db)")
  def restore(name):
   data=json.loads(backup)
   data['profiles'][0]['name']=name
   page.locator('input[onchange*="restore"]').set_input_files(dict(name='test.json',mimeType='application/json',buffer=json.dumps(data).encode()))
   page.wait_for_timeout(150)
  restore('Test A')
  page.reload()
  assert page.evaluate("p.name==='Test A'")
  page.click('#av')
  page.evaluate("Storage.prototype.setItem=()=>{throw Error()};true")
  restore('Test B')
  assert page.evaluate("p.name==='Test A'")
  page.evaluate("go('connect')")
  health(200)
  assert page.evaluate("p.activity['2025-01-01'].steps===100") and 'Stockage' in msgs[-1]
  assert not errors,errors
  if not os.getenv('LIVE'):
   page.goto('https://appassets.androidplatform.net/assets/index.html')
   page.evaluate("go('connect');toggleSync()")
   key=page.evaluate("syncKey()")
   assert key
   data=dict(schema='impulsion-health-v1',days=[dict(date='2025-01-02',weight=74,bodyFat=22,leanMass=57,boneMass=3,waterMass=38)])
   assert page.evaluate("data=>receiveWeek(syncKey(),data)",data)
   assert page.evaluate("data=>receiveWeek(syncKey(),data)",data)
   assert page.evaluate("p.weights.length===1 && p.activity['2025-01-02'].boneMass===3")
   page.evaluate('db.profiles.push(initial());switchProfile(1)')
   assert not page.evaluate('args=>receiveWeek(...args)',[key,data])
   assert page.evaluate('p.weights.length===0')
   assert not errors,errors
  print('OK',width)
 b.close()
