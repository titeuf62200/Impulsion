"""Sélection visuelle et réduction des animations."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path.cwd()
assets = {'index.html','daily.js','pictos.js','coach.js','personal.js','studio.js','studio.css','alerts.js','embleme-impulsion.webp','logo-impulsion.webp'}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for width in (360,):
        page = browser.new_page(viewport=dict(width=width,height=790),locale="fr-FR")
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('dialog', lambda d: d.accept())
        if not os.getenv('LIVE'):
            page.route('**/*',lambda r: r.fulfill(path=root/r.request.url.split('/')[-1]) if r.request.url.split('/')[-1] in assets else r.abort())
        page.set_default_timeout(3000)
        page.goto(os.getenv('LIVE','https://localhost/impulsion/index.html'))
        js=page.evaluate
        page.emulate_media(reduced_motion="no-preference")
        page.get_by_text('Choisir mes sports').click()
        assert page.locator('[data-sport] canvas').count()==6
        page.locator('[data-sport="Vélo"]').click()
        tile=page.locator('[data-sport="Vélo"] canvas')
        frame="c=>c.toDataURL()"
        first=tile.evaluate(frame)
        page.wait_for_timeout(350)
        assert tile.evaluate(frame)!=first
        page.locator('.motionSwitch').click()
        first=tile.evaluate(frame)
        page.wait_for_timeout(350)
        assert tile.evaluate(frame)==first
        page.get_by_text('Actualiser mon programme').click()
        page.reload()
        assert js("p.motionOff && p.coach.sport==='Vélo'")
        page.emulate_media(reduced_motion="reduce")
        js("go('programme')")
        assert page.locator('.motionSwitch').first.is_disabled()
        assert js("motionKind('Développé couché')==='bench' && document.body.scrollWidth<=innerWidth")
        assert not errors,errors
        print("OK pictos")
