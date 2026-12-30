# Cenários de treinamento. Usa somente o perfil descartável e impressão simulada.
from support import *
import os,copy
t=load()
t.set_default_timeout(9400)
accept=[True]
t.on('dialog',lambda d:d.accept() if accept[0] else d.dismiss())
def click(n):t.click('#'+n)
def pane(n):t.click('[data-pane='+n+']')
def get(n):return t.locator('#'+n)
def visible(n):return get(n).is_visible()
def snap(n,sel=None):
 if os.environ.get('UNIT_SHOTS'):
  t.wait_for_timeout(160)
  (t.locator(sel) if sel else t).screenshot(path='shots/'+n+'45.png')
def store():return t.evaluate('HemoUnits.read()')
def drafts():return t.evaluate('HemoWorkspace.library()')
def datafile(n,value):
 t.set_input_files('#'+n,dict(name='setor.json',mimeType='application/json',buffer=json.dumps(value).encode()))
def download(sel):
 with t.expect_download() as d:t.locator(sel).first.click()
 return json.loads(d.value.path().read_text())
def edit():
 t.locator('.unitOpen').first.click()
def sample(title,source):
 click(source);t.fill('#scName',title);click('scApply')
 click('dsPublish');assert visible('dsReview'),t.inner_text('#dsNote')
 click('dsApproved');click('dsRelease');click('dsExit')
def openAdmin():click('adminBtn');assert visible('hub')
click('dismissTour');openAdmin();snap('start','#printer')
pane('sectors')
sample('Entrada de materiais','scExample')
sample('Controle de lotes','scSmart')
sample('Reposição','scExample')
pane('hub');assert get('hubLive').inner_text()=='3'
click('unitNew');t.fill('#unitName','Almoxarifado')
for n in ['Entrada de materiais','Controle de lotes']:t.check('#unitMembers input[value="'+n+'"]')
t.select_option('#unitFirst','Entrada de materiais')
t.fill('#unitNote','Confira o lote e a validade antes de imprimir.')
t.fill('#unitQty','2');click('unitBatch');click('unitZpl')
snap('setup','#unitEdit')
click('unitSave')
assert len(store())==1 and not visible('unitEdit'),(errors,t.inner_text('#unitError'))
unit=store()[0];click('unitNew');t.fill('#unitName','Expedição')
assert t.is_disabled('#unitMembers input[value="Controle de lotes"]')
t.check('#unitMembers input[value="Reposição"]');click('unitSave')
assert len(store())==2 and store()[0]['models']==['Controle de lotes','Entrada de materiais']
pane('prefs');pane('hub')
t.wait_for_timeout(140);t.evaluate("document.getElementById('settingsBody').scrollTop=0")
snap('hub','#printer')
t.locator('.unitDetail summary').first.click();snap('models','#printer')
t.locator('.openUnitModel').first.click()
assert t.input_value('#dsName')=='Controle de lotes'
click('dsExit')
pane('appearance');t.select_option('#brandSector',label='Setor · Almoxarifado')
t.click('#swatches button[title=Petróleo]');snap('brand','#printer');click('saveBrand')
assert store()[0]['brand']['color']==1,t.inner_text('#brandMsg')
click('leavePanel')
t.select_option('#activeUnit',unit['id'])
assert t.input_value('#publishedModel')=='Entrada de materiais'
assert t.inner_text('#stationName')=='Almoxarifado'
assert t.input_value('#qty')=='2' and not visible('zpl') and not visible('batchOpen') and visible('singleProof')
assert get('publishedModel').locator('option').count()==3
t.locator('#extraFields input').first.fill('Material de treino')
t.locator('#extraFields input').nth(1).fill('LT-001')
snap('operator')
click('openGallery');assert t.locator('#dsList .lib-art').count()==2
t.keyboard.press('Escape')
accept[0]=False
t.select_option('#activeUnit',store()[1]['id'])
assert t.input_value('#activeUnit')==unit['id'] and t.locator('#extraFields input').first.input_value()=='Material de treino'
accept[0]=True
t.select_option('#publishedModel','Controle de lotes')
assert visible('operatorNote') and t.input_value('#qty')=='2'
t.select_option('#activeUnit','')
assert visible('zpl') and visible('batchOpen') and t.input_value('#qty')=='1'
print('Painel, modelos publicados, filtragem de galeria, troca cancelada e opções OK')
# Sem preferência de abertura, o primeiro modelo vem da ordem alfabética.
openAdmin();edit();t.select_option('#unitFirst','');click('unitSave');click('leavePanel')
t.select_option('#activeUnit',unit['id'])
assert t.input_value('#publishedModel')=='Controle de lotes'
t.select_option('#activeUnit','')
openAdmin();edit();t.select_option('#unitFirst','Entrada de materiais');click('unitSave')
pane('sectors');t.select_option('#pStartup','Entrada de materiais');click('savePrefs')
t.reload()
assert t.input_value('#activeUnit')==unit['id'] and t.input_value('#qty')=='2'
assert t.inner_text('#stationName')=='Almoxarifado' and not visible('batchOpen')
t.fill('#qty','9');click('clear')
assert t.input_value('#qty')=='2'
t.select_option('#activeUnit','')
openAdmin();pane('sectors');t.select_option('#pStartup','');click('savePrefs')
openAdmin()
print('Abertura automática, aparência e cópias iniciais após recarregar e limpar OK')
bfr=t.evaluate("JSON.stringify(localStorage)")
pack=download('.unitExport')
assert pack['format']=='HemoLabel-sector' and len(pack['models'])==2
assert all(x not in json.dumps(pack) for x in ['Material de treino','TESTE LOCAL','LT-001','hemolabel.admin','hemolabel.batch'])
assert 'names' not in pack and 'profiles' not in pack
t.locator('.unitDuplicate').first.click()
t.fill('#transferName','Reserva')
click('transferSave');assert visible('unitTransfer') and 'prefixo' in t.inner_text('#transferError')
t.fill('#unitSequences input','RES-');assert not t.inner_text('#transferError');snap('copy','#unitTransfer')
click('transferCancel')
assert t.evaluate("JSON.stringify(localStorage)")==bfr
t.locator('.unitDuplicate').first.click()
t.fill('#transferName','Reserva');t.fill('#unitSequences input','RES-');click('transferSave')
assert len(store())==3 and len(drafts())==5 and get('hubLive').inner_text()=='3'
assert store()[2]['first']=='Reserva · Entrada de materiais'
seq=t.evaluate("HemoWorkspace.library().flatMap(m=>Object.values(m.rules||{}).filter(r=>r.calc==='serial'))")
assert len(seq)==2 and seq[0]['series']!=seq[1]['series'] and seq[1]['prefix']=='RES-'
print('Duplicação cria rascunhos e séries independentes OK')
bad=copy.deepcopy(pack);bad['unit']['brand']['logo']='https://example.invalid/x'
datafile('unitFile',bad)
t.wait_for_selector('#hubMsg.unitBad')
assert len(store())==3
datafile('unitFile',pack);t.wait_for_selector('#unitTransfer')
t.fill('#transferName','Outro posto');t.fill('#unitSequences input','EXT-')
click('transferSave')
assert len(store())==4 and len(drafts())==7
assert store()[3]['first']!='Entrada de materiais' and store()[3]['brand']['color']==1
assert t.evaluate("JSON.parse(localStorage['hemolabel.published.v1']).length")==3
# Mudanças concorrentes invalidam a revisão.
edit()
t.evaluate("localStorage.setItem('hemolabel.operator.v1','0')")
click('unitSave');assert 'mudaram' in t.inner_text('#unitError')
click('unitCancel');pane('prefs');pane('hub')
# Falha após a gravação de um setor. O diário deve reverter as duas chaves.
before=t.evaluate('Object.fromEntries(Object.entries(localStorage))')
t.evaluate("""()=>{const put=Storage.prototype.setItem;let once=true;Storage.prototype.setItem=function(k,v){
 if(once&&k==='hemolabel.designer.v2'){once=false;throw new DOMException('cheio','QuotaExceededError')}
 return put.call(this,k,v)}}""")
datafile('unitFile',pack);t.wait_for_selector('#unitTransfer')
t.fill('#unitSequences input','FAIL-');click('transferSave')
assert visible('unitTransfer') and t.inner_text('#transferError')
assert before==t.evaluate('Object.fromEntries(Object.entries(localStorage))')
click('transferCancel')
print('Importação isolada, validação, conflitos e reversão por falta de espaço OK')
pane('backup');snap('backup','#printer');full=download('#backupAll')
assert len(full['units']['list'])==4
t.evaluate("localStorage.clear()");t.reload()
openAdmin();pane('backup');datafile('backupFiles',full)
with t.expect_navigation():click('applyRestore')
assert len(store())==4 and len(drafts())==7 and not visible('activeUnit')
assert store()[0]['first']=='Entrada de materiais'
openAdmin();edit();click('unitDelete')
assert len(store())==3 and len(drafts())==7
click('leavePanel');click('themeSwitch')
for w in [1024,390,320]:
 t.set_viewport_size(dict(width=w,height=800));openAdmin()
 for q in ['#printer','#settingsBody','#unitEdit','#unitTransfer']:
  if q=='#unitEdit':edit()
  if q=='#unitTransfer':click('unitCancel');t.locator('.unitDuplicate').first.click()
  assert t.locator(q).evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(q,w)
 click('transferCancel');click('leavePanel')
assert not errors,errors
print('Backup completo de setores, desagrupar sem excluir desenhos e tema escuro OK')
b.close();p.stop();server.shutdown()
