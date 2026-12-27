"""Alternatives, matériel et exceptions par profil et date."""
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
        js("p.coach={areas:['Haut du corps'],mode:'mixed',sport:'Vélo',tempo:'Endurance douce'};go('sport')")
        assert js("session().exercises.some(e=>groupOf(e.name)==='Jambes')")
        page.locator('#dayKit summary').click()
        page.get_by_text('Sans matériel',exact=True).first.click()
        page.get_by_text('Adapter la séance',exact=True).click()
        assert js("session().exercises.every(e=>!gearOf(e.name).length)")
        assert js("session().exercises.some(e=>groupOf(e.name)==='Jambes')")
        js("jumpToExercise(session().exercises.findIndex(e=>groupOf(e.name)==='Jambes'))")
        panel=page.locator('.trainingbox[open] .alternatives')
        panel.locator('summary').click()
        assert panel.locator('.targetRow').count()>=2
        assert js("document.body.scrollWidth <= innerWidth")
        if width==360 and os.getenv('CAPTURE'):
            js("document.querySelector('.trainingbox[open]').scrollIntoView()")
            page.screenshot(path='/tmp/options45.png')
        picked=panel.locator('.targetRow').first.get_attribute('data-move')
        panel.locator('.targetRow').first.click()
        assert js('name=>session().exercises.some(e=>e.name===name)',picked)
        page.reload()
        js("go('sport')")
        assert js('name=>session().exercises.some(e=>e.name===name)',picked)
        js("setCell(0,0,'kg','0');setCell(0,0,'reps','10')")
        page.locator('#dayKit summary').click()
        page.locator('#dayKit input[name=skip][value=Jambes]').check(force=True)
        page.get_by_text('Adapter la séance',exact=True).click()
        assert js("!session().prescription.cardio && !session().exercises.some(e=>groupOf(e.name)==='Jambes')")
        assert js("session().exercises[0].sets[0].reps===10")
        js("setDate(add(today,7))")
        assert js("session().prescription.cardio && session().exercises.some(e=>groupOf(e.name)==='Jambes')")
        js("setDate(today);db.profiles.push(initial());switchProfile(1)")
        assert js("!dailyKit(today).skip.length")
        assert not errors,errors
        print("OK",width)
    browser.close()
