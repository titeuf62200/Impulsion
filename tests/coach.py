"""Programme, objectifs, historique cardio et carnet avec données fictives."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
assets = {'index.html','daily.js','pictos.js','coach.js','personal.js','studio.js','studio.css','alerts.js','embleme-impulsion.webp','logo-impulsion.webp'}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width in (360,1280):
        page = browser.new_page(viewport=dict(width=width,height=790),locale="fr-FR")
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('dialog', lambda d: d.accept())
        if not os.getenv('LIVE'):
            page.route('**/*',lambda r: r.fulfill(path=root/r.request.url.split('/')[-1]) if r.request.url.split('/')[-1] in assets else r.abort())
        page.set_default_timeout(3000)
        page.goto(os.getenv('LIVE','https://localhost/impulsion/index.html'))
        js = page.evaluate
        def screen(k):
            assert js("document.body.scrollWidth <= innerWidth"),k
            if width==360 and os.getenv('CAPTURE'):
                page.screenshot(path='/tmp/coach-'+k+'.png')
        screen('home')
        page.get_by_text('Choisir mes sports').click()
        screen('choices')
        page.locator('[data-sport="Vélo"]').click()
        page.select_option('#coachTempo','Fractionné modéré')
        page.get_by_text('Bras',exact=True).click()
        page.get_by_text('Actualiser mon programme').click()
        screen('week')
        assert js("p.coach.areas.includes('Bras')")
        page.locator('.planline.marked').click()
        screen('session')
        assert js("session().exercises.some(e=>e.name==='Curl haltères') && session().prescription.interval")
        page.get_by_text('Changer aujourd’hui').click()
        page.select_option('#dayMode','cardio')
        page.locator('[data-sport="Rameur"]').click()
        page.get_by_text('Appliquer à cette date').click()
        assert js("!session().exercises.length && session().prescription.sport==='Rameur'")
        page.locator('.aerobic button').click()
        assert js("session().interval.work===30 && session().interval.rest===90")
        page.fill('#cardioMin','22')
        page.fill('#distance','4.5')
        page.locator('#distance').blur()
        page.get_by_text('Terminer et enregistrer').click()
        page.get_by_role('button',name='Performances',exact=True).click()
        assert '4.5 km' in page.inner_text('#app')
        js("go('journal')")
        page.fill('#journalKg','78')
        page.fill('#dayNote','Test')
        page.select_option('#feeling','Fatigué')
        page.locator('#entryPhoto').set_input_files(str(root/'embleme-impulsion.webp'))
        page.click('#keepEntry')
        assert not errors,errors
        page.wait_for_selector('.comparePhotos img')
        screen('journal')
        js("setDate(add(today,-7))")
        page.locator('#entryPhoto').set_input_files(str(root/'logo-impulsion.webp'))
        page.click('#keepEntry')
        page.wait_for_function("document.querySelectorAll('.comparePhotos img').length===2")
        page.reload()
        assert js("weekSignal(today).low && !dayChoice(today).interval && currentWeight()===78")
        assert js("prescription(today).sport==='Rameur' && prescription(today).interval")
        js("go('journal')")
        page.get_by_text('Supprimer la photo').click()
        assert js("!p.journal[today].image && p.journal[today].text==='Test'")
        js("db.profiles.push(initial());switchProfile(1)")
        assert not page.locator('.comparePhotos img').count()
        js("""()=>{
            p.goal=70;p.objective='loss';
            for(let i=1;i<=14;i++)p.weights.push({date:add(today,-i),weight:i<7?81:80});
            for(let i of [1,3])p.training[add(today,-i)]={done:true,exercises:[{name:'Curl haltères',kind:'strength',sets:[{kg:8,reps:10}]}]};
        }""")
        assert js("weekSignal(today).extra===5 && goalFor('Curl haltères',today,false).includes('8 kg')")
        js("p.training[today]={exercises:[{name:'Personnalisé',kind:'strength',sets:[]}]};selected=today;go('sport')")
        assert js("session().exercises[0].name==='Personnalisé'")
        assert not errors,errors
        print('OK',width)
    browser.close()
