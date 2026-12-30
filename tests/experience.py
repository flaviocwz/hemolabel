# Navegação, aparência e migração. Não há impressão física nem dados reais.
from support import *
t=load()
t.set_default_timeout(8500)
t.on('dialog',lambda d:d.accept())
def click(n): t.click('#'+n)
def visible(n): return t.locator('#'+n).is_visible()
def pane(n):t.click('[data-pane='+n+']')
def esc():t.keyboard.press('Escape');t.wait_for_timeout(100)
def files(doc):
 t.set_input_files('#backupFiles',dict(name='modelo.json',mimeType='application/json',buffer=json.dumps(doc).encode()))
def backup():
 pane('backup')
 with t.expect_download() as a:click('backupAll')
 return json.loads(a.value.path().read_text())
def restore(doc):
 files(doc)
 t.wait_for_selector('#restoreReview[open]')
 with t.expect_navigation():click('applyRestore')
 t.wait_for_load_state()
def station():return t.text_content('#stationName')
def width():
 return t.evaluate("([document.documentElement,...document.querySelectorAll('dialog[open],#settingsBody')].filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+1).map(e=>[e.id,e.clientWidth,e.scrollWidth]))")
assert visible('welcome')
t.fill('#institution','HOSPITAL LIVRE')
click('startTour')
assert visible('walk') and t.locator('.spot').count()==1
click('walkNext');click('walkBack')
for i in range(4):
 assert t.text_content('#walkStep')=='Passo '+str(i+1)+' de 4'
 click('walkNext')
t.wait_for_selector('#welcome',state='hidden')
assert t.input_value('#institution')=='HOSPITAL LIVRE'
t.reload();assert not visible('welcome')
t.click('[data-open=help]');click('replay');esc()
assert not visible('walk') and not t.locator('.spot').count()
click('institution');t.keyboard.press('F1')
assert 'livremente' in t.inner_text('#tipText')
click('tipDone')
assert t.evaluate("document.activeElement.id==='institution'")
click('generate');assert 'receptor' in t.inner_text('#status').lower()
assert t.get_attribute('#patient','aria-invalid')=='true'
t.fill('#patient','TREINO')
assert t.get_attribute('#patient','aria-invalid')==None
assert '1 de 8' in t.inner_text('#countFields')
click('focusMode')
t.wait_for_selector('body.focusView')
assert visible('patient') and visible('print')
click('focusMode');t.wait_for_selector('body.focusView',state='detached')
t.evaluate("()=>{document.documentElement.requestFullscreen=()=>Promise.reject()}")
click('focusMode');assert not visible('adminBtn')
esc();assert visible('adminBtn')
click('full');assert 'expanded' in t.get_attribute('#viewer','class')
esc();assert 'expanded' not in t.get_attribute('#viewer','class')
print('Tutorial sem alterar os dados, F1, validação e tela cheia OK')
t.reload()
click('adminBtn');pane('sectors');click('scExample')
t.fill('#scName','Estoque')
click('scApply');click('dsPublish');click('dsApproved');click('dsRelease');click('dsExit')
pane('appearance');click('adminTip');assert 'Aparência' in t.inner_text('#tipTitle');esc()
t.fill('#brandName','Unidade A')
t.click('#swatches button[title=Verde]');click('saveBrand')
assert station()=='Unidade A'
t.select_option('#brandSector','Estoque')
t.fill('#brandName','Materiais')
t.click('#swatches button[title=Violeta]')
t.set_input_files('#brandFile',dict(name='doc.png',mimeType='image/png',buffer=b'<svg></svg>'))
t.wait_for_selector('#brandMsg.bad');assert not visible('brandPreview')
buf=BytesIO();Image.new('RGB',(470,280),'purple').save(buf,format='PNG')
t.set_input_files('#brandFile',dict(name='icone.png',mimeType='image/png',buffer=buf.getvalue()))
t.wait_for_selector('#brandPreview:not([hidden])')
click('saveBrand');assert 'salva' in t.inner_text('#brandMsg')
doc=backup()
assert len(doc['identities'])==2 and 'TREINO' not in json.dumps(doc)
click('leavePanel')
t.select_option('#publishedModel','Estoque')
assert station()=='Materiais' and visible('stationLogo')
assert t.evaluate("document.getElementById('stationLogo').naturalHeight")<=108
assert t.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--day')")=='#6441ac'
t.click('[data-model=standard]');assert station()=='Unidade A' and not visible('stationLogo')
t.reload();assert station()=='Unidade A'
print('Identidade independente por setor e logotipo local OK')
click('adminBtn');pane('backup')
bad={**doc,'identities':[{**doc['identities'][0],'logo':'https://example.invalid/logo'}]}
files(bad);t.wait_for_selector('#backupMsg:not(:empty)');assert not visible('restoreReview')
assert 'inválida' in t.inner_text('#backupMsg')
click('leavePanel')
t.evaluate('localStorage.clear()');t.reload()
click('adminBtn');pane('backup');restore(doc)
assert station()=='Unidade A'
click('adminBtn');pane('appearance');t.select_option('#brandSector','Estoque')
assert t.input_value('#brandName')=='Materiais' and visible('brandPreview')
click('resetBrand');click('saveBrand');click('leavePanel')
# Restaurar sobre um rascunho diferente de mesmo nome.
t.evaluate("""()=>{const k='hemolabel.designer.v2',a=JSON.parse(localStorage.getItem(k));a[0].tabs[0].title='Outra aba';localStorage.setItem(k,JSON.stringify(a))}""")
t.reload();click('adminBtn');pane('backup');restore(doc)
result=t.evaluate('SectorIdentity.read()')
assert [i['sector'] for i in result if i['name']=='Materiais']==['Estoque (2)'],result
old={**{k:v for k,v in doc.items() if k not in ('identities','integrity','release')},'version':1}
click('adminBtn');pane('backup');restore(old)
assert t.evaluate('SectorIdentity.read()')==result
print('Backup, restauração de identidade, conflito de nome e formato anterior OK')
for w,h in [(1440,900),(1024,768),(768,920),(390,844),(320,600)]:
 t.set_viewport_size(dict(width=w,height=h))
 assert not width(),(w,width())
 click('adminBtn')
 for page in ['fields','queues','sectors','appearance','backup','access','prefs']:
  pane(page)
  assert not width(),(w,page,width())
 click('leavePanel');click('themeSwitch')
assert not errors,errors
print('Administração em tela estreita e nos dois temas OK')
t.set_viewport_size(dict(width=390,height=800))
t.click('[data-open=help]');click('replay')
for i in range(3):click('walkNext')
target=t.locator('.spot').bounding_box()
box=t.locator('#walk').bounding_box()
assert target['y']>box['y']+box['height'] and target['y']+target['height']<=801
click('walkNext')
assert not errors,errors
b.close();p.stop();server.shutdown()
