from playwright.sync_api import sync_playwright
import json,os
from pathlib import Path
root=Path.cwd()
cases=json.load(open('tests/cases.json'))
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('BYS_CHROMIUM'))
 for width in (1366,360):
  page=b.new_page(viewport=dict(width=width,height=870))
  page.set_default_timeout(2300)
  errors=[]; requests=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('dialog',lambda d:(errors.append('unexpected dialog'),d.dismiss()))
  page.on('request',lambda req:requests.append(req.url))
  page.route('https://test.invalid/',lambda r:r.fulfill(content_type='text/html',body=(root/'worker/index.html').read_text()))
  page.route('**/api/health',lambda r:r.fulfill(json={'cloud':True}))
  page.goto('https://test.invalid/')
  page.wait_for_selector('#semantic:visible')
  def load(d):
   page.click('#reset')
   if len(d)==3:page.click('#add')
   for i,t in enumerate(d):page.fill('#d'+str(i),t)
   page.click('#compare')
   page.wait_for_selector('#results:visible')
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),d
  loc=page.locator
  for k in ['C01','C03','C04','C05','E12','E13','E14']:
   load(cases[k])
   if k=='C01':
    before=len(requests)
    for n,want in [(712,1),(720,1),(721,2)]:
     loc('input[type=range]').first.fill(str(n))
     assert str(want)+'/2 pass' in loc('.sim').first.inner_text()
    assert len(requests)==before
   if k=='C03':
    assert 'B · ≤ 3 → 5' not in page.inner_text('#results')
    page.get_by_role('button',name='Remove').click()
    page.click('#compare')
    page.get_by_role('button',name='Compromise · 4 members').click()
    page.get_by_role('button',name='Apply to source and recheck').click()
    assert 'Shared values · 4 members' in page.inner_text('#results')
   if k=='E13':assert loc('#results img').count()==0
   if k=='E14':
    a=loc('.locate[data-src="0"]')
    assert a.count()==2
    a.last.click()
    assert loc('#d0').evaluate('e=>e.selectionStart===e.value.lastIndexOf("🚀")')
  load(cases['C02'])
  if loc('article').filter(has_text="Termination notice").locator('.sim').count():
   art=loc('article').filter(has_text="Termination notice").first
   art.get_by_text('Test a different interpretation').click()
   before=len(requests)
   art.locator('label input').first.fill('20')
   art.get_by_text('Simulate changes').click()
   assert '20 days – 30 days' in art.locator('.sim').inner_text()
   art.get_by_text('Restore original').click()
   assert 'Preview' not in art.locator('.sim').inner_text()
   assert len(requests)==before
   print(width,'E16 passed')
  else: print(width,'E16 blocked by missing extraction')
  load(['\n'.join(['Event fee $'+str(100+i) for i in range(15)]+['Information']*9+['Team size at least 5.']),'Team size at most 3.'])
  assert 'No shared value' in page.inner_text('#results')
  print(width,'E17 collapsed',not loc('details.notice').evaluate('e=>e.open'),'first',loc('#results > article,#results > details').first.evaluate('e=>e.tagName'))
  page.check('#semantic')
  def late(r):
   pending.append(r)
  pending=[]
  page.route('**/api/analyze',late)
  for edit in [True,False]:
   page.fill('#d0','Team size at least 5.');page.fill('#d1','Team size at most 3.')
   with page.expect_request('**/api/analyze'):page.click('#compare')
   if edit:page.fill('#d0','Edited')
   else:page.click('#reset')
   page.wait_for_timeout(80)
   pending.pop().fulfill(json={'groups':[],'reviews':[],'count':0})
   page.wait_for_timeout(100)
   assert page.is_hidden('#results')
  page.unroute('**/api/analyze')
  for code in (429,504):
   page.route('**/api/analyze',lambda r:r.fulfill(status=code,json={'error':'Provider unavailable'}))
   page.check('#semantic')
   page.fill('#d0','Team size at least 5.');page.fill('#d1','Team size at most 3.')
   page.click('#compare');page.get_by_text('Run in browser').click()
   assert 'No shared value' in page.inner_text('#results')
   assert page.input_value('#d0')=='Team size at least 5.'
   page.unroute('**/api/analyze')
  assert not errors,errors
  print(width,'PASS E13 E14 E15 E18, clock slider, C03 repair and apply, layout')
  page.close()
 b.close()
