# Integração da biblioteca. Somente exemplos fictícios, sem acesso a impressoras.
from support import *
import os
t=load()
t.set_default_timeout(4200)
dialogs=[]
def accept(d):
 dialogs.append(d.message);d.accept()
t.on('dialog',accept)
def click(id): t.click('#'+id)
def close(): t.keyboard.press('Escape')
def open_gallery():
 click('adminBtn');click('launchDesigner');click('dsLibrary')
def shot(name):
 if os.getenv('SAVE_SCREENSHOTS'):
  t.wait_for_timeout(160)
  t.locator('#dsShelf').screenshot(path=name+'39.png')
def drafts():
 return t.evaluate("JSON.parse(localStorage.getItem('hemolabel.designer.v2')||'[]')")
def live():
 return t.evaluate("JSON.parse(localStorage.getItem('hemolabel.published.v1')||'[]')")
def restore(content):
 t.set_input_files('#libFile',{'name':'galeria.json','mimeType':'application/json','buffer':content})
def publish():
 click('dsPublish')
 assert t.is_visible('#dsReview'),(t.inner_text('#dsNote'),errors)
 t.check('#dsApproved');click('dsRelease')
def backup():
 with t.expect_download() as event:click('libBackup')
 return event.value.path().read_bytes()
def card(i=0):return t.locator('.lib-card').nth(i)
t.fill('#patient','PRIVADO-NUNCA-EXPORTAR')
open_gallery()
assert t.locator('.lib-card').count()==5 and t.is_disabled('#libBackup')
shot('examples')
# Os cinco exemplos iniciais devem aceitar 203 e 300 dpi sem alertas.
for dpi in ['203','300']:
 for i in range(5):
  click('libExamples');card(i).locator('.lib-open').click()
  t.select_option('#dsDpi',dpi)
  assert not t.inner_text('#dsIssue'),(dpi,i,t.inner_text('#dsIssue'))
  if dpi=='203' and i<4:
   click('dsSave')
   if i in (0,2,3):publish()
  click('dsLibrary')
t.click('[data-lib=all]')
assert len(drafts())==4 and len(live())==3
for i,cat in enumerate(['Rastreio','Identificação','Estoque','Expedição']):
 card(i).locator('.lib-link').click()
 t.fill('#libTag',cat);click('libApply')
 if i in [0,2]:card(i).locator('.lib-star').click()
assert drafts()[0]['catalog']=={'category':'Rastreio','favorite':True}
t.click('[data-lib=stars]');assert t.locator('.lib-card').count()==2
t.click('[data-lib=all]');t.fill('#libSearch','expedicao')
assert t.locator('.lib-card').count()==1 and 'Destino' in card().inner_text()
t.fill('#libSearch','')
t.select_option('#libCategory',label='Estoque')
assert t.locator('.lib-card').count()==1
card().locator('.lib-link').click()
t.fill('#libNewName','Cópia para revisão');click('libDuplicate')
assert len(drafts())==5 and len(live())==3 and not drafts()[-1]['catalog']['favorite']
card().locator('.lib-link').click();click('libDelete')
assert len(drafts())==4
t.click('[data-lib=all]')
card().locator('.lib-open').click();t.select_option('#dsDpi','300');click('dsSave')
click('dsLibrary');assert 'Rascunho alterado' in card().inner_text()
assert drafts()[0]['catalog']['favorite'] and live()[0]['dpi']==203
shot('gallery')
raw=backup()
data=json.loads(raw)
assert len(data['models'])==4 and len(data['published'])==1
assert b'PRIVADO-NUNCA-EXPORTAR' not in raw and b'hemose_compat' not in raw
close();click('dsExit');click('leavePanel')
t.set_viewport_size({'width':1050,'height':720});click('themeSwitch');click('openGallery')
assert not t.is_visible('#libFiles') and not t.is_visible('#dsNew')
assert t.locator('.lib-card').count()==3 and t.locator('.lib-card .lib-live').count()==3
assert '203 DPI' in card().inner_text()
shot('operator')
card().locator('.lib-open').click()
assert t.input_value('#publishedModel')==data['published'][0]['name'] and t.input_value('#dpi')=='203'
assert not t.input_value('#patient')
t.fill('#bag','00123');click('openGallery');card().locator('.lib-open').click()
assert t.input_value('#bag')=='00123'
# Simula um destino que já tem o mesmo nome com outro desenho.
t.evaluate("""name=>{localStorage.removeItem('hemolabel.published.v1');
 const x=LabelEngine.example(); x.name=name; localStorage.setItem('hemolabel.designer.v2', JSON.stringify([x]))}""",data['models'][0]['name'])
t.reload();open_gallery()
before=drafts()
restore(raw);t.wait_for_selector('#libReview[open]')
assert before==drafts() and '(2)' in t.inner_text('#libNames')
click('libConfirm')
assert len(drafts())==6 and not live() and drafts()[0]==before[0]
assert drafts()[1]['catalog']['favorite'] and drafts()[-1]['name'].endswith('em uso na origem')
restore(raw);t.wait_for_selector('#libReview[open]')
assert t.is_disabled('#libConfirm') and len(drafts())==6
close()
corrupt=json.loads(raw);corrupt['models'][-1]['items'][0]['w']=-1
restore(json.dumps(corrupt).encode())
t.wait_for_selector('#libStatus.lib-error')
assert len(drafts())==6 and not t.is_visible('#libReview')
# Uma alteração concorrente deve invalidar o plano antes da gravação.
data['models'][1]['name']='Novo exemplo'
restore(json.dumps(data).encode());t.wait_for_selector('#libReview[open]')
t.evaluate("""()=>{const key='hemolabel.designer.v2',list=JSON.parse(localStorage[key]);
 const doc=LabelEngine.example();doc.name='Outra aba';list.push(doc);localStorage[key]=JSON.stringify(list)}""")
click('libConfirm')
assert 'outra aba' in dialogs[-1] and drafts()[-1]['name']=='Outra aba'
close();close();click('dsLibrary')
assert t.is_visible('#libNext');click('libNext');assert 'Outra aba' in card().inner_text()
# Migração em lote de arquivos individuais das versões 3.1 e 3.4.
a=data['models'][1].copy();a.update(name='Importado A',version=1);a.pop('fields')
bmodel=data['models'][2].copy();bmodel['name']='Importado B'
t.set_input_files('#libFile',[dict(name=str(i)+'.json',mimeType='application/json',buffer=json.dumps(m).encode()) for i,m in enumerate([a,bmodel])])
t.wait_for_selector('#libReview[open]');click('libConfirm')
assert len(drafts())==9 and drafts()[-2]['version']==2 and not live()
assert not errors,errors
print('GALLERY OK')
b.close();server.shutdown();p.stop()
