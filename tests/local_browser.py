"""End-to-end from the browser with only the local app origin allowed."""
import os,subprocess,sys,time,urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from test_semantic import pdf
base='http://127.0.0.1:8765'
proc=subprocess.Popen([sys.executable,'main.py'])
try:
    for n in range(80):
        if proc.poll() is not None:raise RuntimeError('Local server failed')
        try:
            urllib.request.urlopen(base+'/api/health').close()
            break
        except OSError:time.sleep(.2)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.getenv('BYS_CHROMIUM'),headless=True)
        for width in [1366,360]:
            errors=[]
            page=browser.new_page(viewport={'width':width,'height':880})
            page.on('pageerror',lambda e:errors.append(str(e)))
            def intercept(route):
                if route.request.url.startswith(base+'/'):route.continue_()
                else:
                    errors.append(route.request.url)
                    route.abort()
            page.route('**/*',intercept)
            page.goto(base)
            page.wait_for_selector('#semantic:checked')
            page.fill('#d0','Equipos de hasta 4 personas.')
            page.fill('#d1','Team size at most 6.')
            page.click('#compare')
            page.wait_for_selector('#results:visible')
            output=page.inner_text('#results')
            assert 'MiniLM matched' in output and '4 members' in output,output
            for i in range(2):
                page.locator('input[type=file]').nth(i).set_input_files(dict(name='test.pdf',mimeType='application/pdf',buffer=pdf(i)))
                page.wait_for_function("i=>document.getElementById('d'+i).value.includes('members')",arg=i)
            assert 'OCR' in page.inner_text('#message')
            page.click('#compare')
            page.wait_for_selector('#results:visible')
            assert 'No shared value' in page.inner_text('#results')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
            assert not errors,errors
            print(width,'PASS local model, PDF, scanned PDF, contradiction, no external browser requests')
            page.close()
        browser.close()
finally:
    proc.terminate()
    proc.wait()
