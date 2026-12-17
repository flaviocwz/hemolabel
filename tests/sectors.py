# Formulários de setor. Todas as impressões e dados de validação são fictícios.
from support import *
t=load()
t.set_default_timeout(5200)
t.on('dialog',lambda d:d.accept())
def click(id): t.click('#'+id)
def fillin(id,value):t.fill('#'+id,value)
def setto(id,value):t.select_option('#'+id,value)
def admin():
 click('adminBtn');t.click('[data-pane=sectors]')
def drafts():return t.evaluate("JSON.parse(localStorage.getItem('hemolabel.designer.v2')||'[]')")
def add(title,kind='text',required=False,default='',opts=''):
 click('scAddField');fillin('scTitle',title)
 if kind!='text':setto('scType',kind)
 if required:setto('scMode','required')
 if opts:fillin('scOpts',opts)
 if default:
  if kind in ('list','date'):setto('scInitial',default)
  else:fillin('scInitial',default)
def publish():
 click('dsPublish');assert t.is_visible('#dsReview'),t.inner_text('#dsNote')
 click('dsApproved');click('dsRelease')
def active():return t.evaluate('document.activeElement.id')
admin();click('scNew');fillin('scName','Expedição');fillin('scTabName','Origem')
click('scApply');assert t.is_visible('#scMsg') and not drafts()
add('Hospital','text',False,'Livre')
add('Código','text',True)
click('scUp');click('scAddTab');fillin('scTabName','Destino')
add('Volumes','number',True,'1')
add('Prioridade','list',False,'Rotina','Rotina | Urgente')
add('Chegada','date',False,'today')
add('Horário','time',False,'11:05')
click('scAddTab');fillin('scTabName','Destino')
add('Outro')
click('scApply');assert 'diferente' in t.inner_text('#scMsg')
setto('scMove','0');click('scDrop')
t.locator('#scTabs button').last.click();click('scDropTab')
click('scTabUp');click('scTabDown');click('scSee')
assert t.locator('#scPreviewTabs button').count()==2
t.locator('#scPreviewTabs button').first.click()
assert t.locator('#scPreviewFields input').count()==2
click('scSee');click('scApply')
assert t.is_visible('#studio'),t.inner_text('#scMsg')
m=drafts()[0];assert m['version']==3 and len(m['tabs'])==2 and len(m['fields'])==6
ids={f['title']:f['id'] for f in m['fields']}
assert m['tabs'][0]['ids']==[ids['Código'],ids['Hospital']]
assert t.locator('#dsField option').count()==6
click('dsExtras');assert t.is_checked('#scAuto');click('scClose')
publish();click('dsExit');setto('pStartup','Expedição');click('savePrefs')
t.reload()
assert t.inner_text('#formHeading')=='Expedição'
assert t.input_value('#'+ids['Hospital'])=='Livre' and not t.is_visible('#patient')
click('opNext');assert t.input_value('#'+ids['Horário'])=='11:05'
assert t.input_value('#'+ids['Chegada']) and t.input_value('#'+ids['Prioridade'])=='Rotina'
fillin(ids['Volumes'],'');click('zpl')
assert active()==ids['Código']
fillin(ids['Código'],'000001');fillin(ids['Hospital'],'Clínica do Sul')
click('generate');assert active()==ids['Volumes']
fillin(ids['Volumes'],'3');setto(ids['Prioridade'],'Urgente')
click('opBack');assert t.input_value('#'+ids['Código'])=='000001'
with t.expect_download() as d:click('zpl')
assert d.value.path().read_text().startswith('^XA')
click('clear');t.wait_for_timeout(150)
assert t.input_value('#'+ids['Hospital'])=='Livre' and not t.input_value('#'+ids['Código'])
assert t.input_value('#'+ids['Volumes'])=='1'
admin();t.locator('#scList button').first.click()
setto('scMode','optional');fillin('scTitle','Referência')
click('scApply');click('dsExit');click('leavePanel')
t.reload()
assert 'Código' in t.inner_text('#extraFields') and 'Referência' not in t.inner_text('#extraFields')
admin();t.locator('#scList button').first.click();click('scApply');publish();click('dsExit');click('leavePanel')
t.reload();assert not t.is_visible('#patient') and 'Referência' in t.inner_text('#extraFields')
assert not t.locator('#'+ids['Código']).evaluate('e=>e.required')
assert t.evaluate("""()=>{
 const L=LabelLibrary,docs=JSON.parse(localStorage.getItem('hemolabel.designer.v2')),raw=L.backup(docs,[]);
 const restored=L.restore([raw],[]).merged;
 if(!L.same(restored[0],docs[0]))return false;
 for(const mutate of [m=>m.tabs[0].ids.push(m.tabs[0].ids[0]),m=>m.tabs[1].ids.pop(),m=>m.tabs[0].title='',
  m=>m.tabs[0].title=m.tabs[1].title,m=>m.items[3].field='patient',m=>m.fields[0].type='fake']){
  const bad=structuredClone(docs[0]);mutate(bad);
  try{L.clean(bad);return false}catch{}
 }
 return true;
}""")
admin();click('scOriginal');assert t.locator('#scTabs button').count()==4
setto('scMode','optional');click('scApply')
assert len(drafts()[1]['fields'])==14 and not drafts()[1]['fields'][0]['required']
assert t.is_visible('#studio')
click('dsPublish');assert t.is_visible('#dsReview'),t.inner_text('#dsNote')
t.keyboard.press('Escape');click('dsExit');click('leavePanel')
t.click('[data-model=standard]');assert t.is_visible('#patient') and t.locator('#patient').evaluate('e=>e.required')
assert not errors,errors
print('SECTORS OK')
b.close();server.shutdown();p.stop()
