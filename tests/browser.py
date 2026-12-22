"""Run the actual standalone HTML with networking disabled, at desktop and mobile widths."""
from pathlib import Path
import json, os
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('BYS_CHROMIUM'),headless=True)
    for width in (1366,360):
        ctx=browser.new_context(viewport={'width':width,'height':860},offline=True)
        page=ctx.new_page()
        errors=[]
        requests=[]
        page.on('pageerror',lambda exc: errors.append(str(exc)))
        page.on('request',lambda req:requests.append(req.url) if req.url.startswith('http') else None)
        page.set_default_timeout(3000)
        page.goto((ROOT/'ButYouSaid.html').as_uri())
        def fit():
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        def run():
            page.click('#compare')
            page.wait_for_selector('#results:visible')
            fit()
            return page.inner_text('#results')
        def click(s):
            page.get_by_role('button',name=s,exact=True).first.click()
        fit()
        assert '2 hours' in run()
        click('Payment')
        assert page.evaluate("document.activeElement.querySelector('h3').innerText")=='Payment'
        click('↑ Edit documents')
        page.fill('#d0','Custom text for A')
        click('Swap documents')
        assert page.input_value('#d1')=='Custom text for A'
        click('Team size')
        click('Restore previous text')
        assert page.input_value('#d1')=='Custom text for A'
        click('Reset')
        assert not page.get_by_text('Restore previous text').count()
        click('Privacy')
        assert page.is_visible('#privacyDialog')
        click('Close')
        click('Larpathon')
        assert '12:01 PM IST' in run()
        click('Try shared value')
        assert '2/2 pass' in page.locator('.sim').first.inner_text()
        page.locator('input[type=range]').first.press('ArrowLeft')
        assert '12:00 PM IST · 1/2 pass' in page.locator('.sim').first.inner_text()
        click('Team size')
        assert 'No shared value' in run()
        click('B · ≤ 3 → 5')
        assert 'Hypothetical shared range' in page.inner_text('#results')
        click('Undo')
        assert 'Hypothetical shared range' not in page.inner_text('#results')
        click('Add document')
        page.fill('#d2','Team size at most 4.')
        assert 'B · ≤ 3 → 5' not in run()
        click('Remove')
        page.fill('#d1','Teams must have at most 6 members.')
        assert not page.is_visible('#results')
        assert '5 members – 6 members' in run()
        with page.expect_download() as awaited:
            click('Export analysis · JSON')
        assert json.loads(awaited.value.path().read_text())['groups'][0]['range']==[5,6]
        click('Service agreement')
        assert '2 hours' in run()
        click('Reset')
        assert page.is_disabled('#compare')
        for i,file in enumerate(('invoice.txt','fees.md')):
            page.locator('input[type=file]').nth(i).set_input_files({'name':file,'mimeType':'text/plain','buffer':f'Pay invoice within {15+30*i} days.'.encode()})
            page.wait_for_function("i=>!!document.getElementById('d'+i).value",arg=i)
        assert '15 days' in run()
        page.fill('#d1','<img src=x onerror="alert(1)"> Pay invoice within 9 days.')
        run()
        assert page.locator('#results img').count()==0
        assert not errors,errors
        assert not requests,requests
        print(width,'PASS offline, time, repair, undo, third source, stale results, custom edit, export, SLA, reset, file import, text safety. HTTP requests:',len(requests))
        ctx.close()

    browser.close()
