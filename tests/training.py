"""Chrono, journal, historique et courses avec des données éphémères."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
assets = {'index.html','daily.js','pictos.js','coach.js','personal.js','studio.js','studio.css','alerts.js','embleme-impulsion.webp','logo-impulsion.webp'}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width in (360,1280):
        page = browser.new_page(viewport=dict(width=width,height=790))
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('dialog', lambda d: d.accept())
        if not os.getenv('LIVE'):
            page.route('**/*',lambda r: r.fulfill(path=root/r.request.url.split('/')[-1]) if r.request.url.split('/')[-1] in assets else r.abort())
        page.set_default_timeout(3000)
        page.add_init_script('''window.pulses=[];navigator.vibrate=(v)=>pulses.push(v)''')
        page.goto(os.getenv('LIVE','https://localhost/impulsion/index.html'))
        js = page.evaluate
        page.get_by_text('Commencer ma séance').click()
        js("""()=>{session().exercises=[{name:'Test',kind:'strength',sets:[{kg:'',reps:''}]}];save();render()}""")
        page.fill('[aria-label="Charge en kg"]','25')
        page.fill('[aria-label="Répétitions"]','12')
        page.locator('.restSet').click()
        assert page.inner_text('#remaining') in ('01:30','01:29')
        assert js('document.body.scrollWidth <= innerWidth')
        page.reload()
        assert page.locator('#cue').is_visible()
        page.get_by_text('+15 s').click()
        assert js('p.training[today].interval.end-Date.now()>95000')
        page.get_by_label('Suspendre le minuteur').click()
        assert js('!!p.training[today].interval.left')
        page.get_by_label('Relancer le minuteur').click()
        js("p.training[today].interval.end=Date.now()-1;tickInterval();tickInterval()")
        assert 'Repos terminé' in page.inner_text('#cue') and js('pulses.length')==1
        page.locator('#cue button').click()
        page.get_by_text('Séance en cours').click()
        page.get_by_text('Cycles et alertes').click()
        page.get_by_text('Lancer les cycles').click()
        assert 'Effort' in page.inner_text('#cue')
        page.get_by_text('Pause',exact=True).click()
        assert js('!session().started && session().interval.left>0')
        page.get_by_text('Reprendre',exact=True).click()
        for phase in ['Repos','Effort','Repos','Effort','Repos','Cycles terminés']:
            js("session().interval.end=Date.now()-1;tickInterval()")
            assert phase in page.inner_text('#cue')
        page.get_by_text('Terminer et enregistrer').click()
        assert js('!session().interval && session().done')
        js("""p.training[add(today,-1)]={done:true,exercises:[{name:'Test',kind:'strength',sets:[{kg:20,reps:10}]}]};save()""")
        page.get_by_text('Performances',exact=True).click()
        assert '25 kg' in page.inner_text('.stats')
        page.get_by_text('Volume',exact=True).click()
        assert '300 kg' in page.inner_text('.stats')
        assert '+100 kg' in page.inner_text('#app')
        page.get_by_text('Répétitions',exact=True).click()
        assert '12 rép.' in page.inner_text('.stats')
        assert page.locator('.bars i').count()==2
        page.get_by_role('button',name='Nutrition',exact=True).click()
        page.get_by_text('Courses',exact=True).click()
        n=js("remainingList().split('\\n').length")
        page.locator('.checkline input').first.check()
        assert js("remainingList().split('\\n').length")==n-1
        assert page.locator('.drive a').count()==n-1
        assert page.locator('.drive a').first.get_attribute('href').startswith('https://www.carrefour.fr/s?q=')
        assert not errors,errors
        print('OK',width)
    browser.close()
