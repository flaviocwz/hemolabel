# Somente dados fictícios e fila simulada. Nunca envia ZPL a uma impressora real.
from support import *
import os
t=load()
t.set_default_timeout(9000)
t.on('dialog',lambda d:d.accept())
def click(n):t.click('#'+n)
def text(n):return t.inner_text('#'+n)
def pane(n):t.click('[data-pane='+n+']')
def val(n):return t.input_value('#'+n)
def visible(n):return t.is_visible('#'+n)
def state():return t.evaluate('Object.fromEntries(Object.entries(localStorage))')
def snap(name,sel=None):
 if os.environ.get('SHOTS47'):
  t.wait_for_timeout(160)
  (t.locator('#'+sel) if sel else t).screenshot(path='shots/'+name+'47.png')
def download(n):
 with t.expect_download() as d:click(n)
 return d.value.path().read_bytes()
def close():t.keyboard.press('Escape')
def mock():
 t.evaluate("""()=>{window.jobs=[];window.qz={websocket:{isActive:()=>true},printers:{find:async()=>['Zebra TESTE']},configs:{create:n=>n},print:async(p,j)=>jobs.push(j[0])}}""")
def switch():
 with t.expect_navigation():click('labStart')
def review():
 click('dsVersions');assert visible('versions'),text('dsNote')
click('dismissTour')
mock()
click('connection');click('findPrinters');click('saveQueue');click('leavePanel')
click('adminBtn');pane('sectors')
click('scSmart');t.fill('#scName','Controle de lotes');click('scApply')
click('dsPublish');click('dsApproved');click('dsRelease')
review()
t.fill('#vNote','Primeira revisão');click('vSave')
assert 'guardada' in text('vMsg')
close()
t.select_option('#dsDpi','300')
t.click('[data-print-angle="90"]')
review()
assert 'Posição' in text('vChanges') and 'Resolução' in text('vChanges')
snap('versions','versions')
click('vUse');assert val('dsDpi')=='203'
click('dsUndo');assert val('dsDpi')=='300'
t.locator('#dsStage').dispatch_event('wheel',{'deltaY':-25,'ctrlKey':True,'clientX':500,'clientY':300})
assert text('dsZoom')=='125%'
click('dsZoom');click('dsSave')
snap('editor','studio')
click('dsExit')
assert t.evaluate("JSON.parse(HemoStore.get(HemoStore.keys.published))[0].dpi")==203
assert t.evaluate("HemoWorkspace.library()[0].dpi===300&&Versions.read().length===1")
pane('hub');click('unitNew');t.fill('#unitName','Estoque')
t.check('#unitMembers input');click('unitSave');click('linksBtn')
assert 'Controle de lotes' in text('linksList') and 'Numeração automática' in text('linksList')
snap('links','linksReview');close()
pane('backup');doc=json.loads(download('backupAll'))
assert len(doc['versions'])==1 and doc['release']=='4.7'
t.evaluate("localStorage.clear()");t.reload()
click('adminBtn');pane('backup')
t.set_input_files('#backupFiles',dict(name='arquivo.json',mimeType='application/json',buffer=json.dumps(doc).encode()))
with t.expect_navigation():click('applyRestore')
assert t.evaluate("Versions.read()[0].note==='Primeira revisão'&&HemoWorkspace.library()[0].dpi===300")
assert not t.evaluate("HemoStore.get(HemoStore.keys.published)")
print('Versão, diferenças, desfazer, zoom, dependências e restauração OK')
# Recriar neste perfil descartável uma publicação com série em curso na origem.
t.evaluate("""doc=>{const S=HemoStore;
 S.put(S.keys.published,JSON.stringify(doc.published));
 const id=Object.values(doc.published[0].rules).find(r=>r.calc==='serial').series;
 S.put(S.keys.serial,JSON.stringify({[id]:104}));S.put(S.keys.names,JSON.stringify(['CADASTRO ORIGINAL']))}""",doc)
t.reload();mock()
click('checkOutput')
assert 'Sem perfil' in text('outState')
click('outProbe');t.wait_for_function("document.getElementById('outResult').textContent.includes('localizada')")
assert not t.evaluate('jobs.length')
close()
t.evaluate("""()=>{const S=HemoStore,p={name:'Bancada 1',queue:'Zebra TESTE',device:'ZT230',dpi:203,w:102,h:85,
 x:0,y:0,media:'gap',method:'direct',speed:0,dark:0,approved:true};S.put(S.keys.profiles,JSON.stringify({list:[p],active:p.name}))}""")
click('checkOutput');assert 'compatíveis' in text('outState')
snap('ready','outCheck');close()
t.select_option('#dpi','300');click('checkOutput');assert 'Ajuste necessário' in text('outState')
snap('conflict','outCheck');close()
print('Mídia, perfil, DPI e fila de teste sem impressão OK')
click('adminBtn');pane('training')
snap('lab','printer')
before=state()
t.check('#labCopy')
switch()
assert t.evaluate('HemoStore.practice') and visible('labBar')
assert t.evaluate('HemoUnits.read().length===1 && HemoWorkspace.library().length===2 && !Versions.read().length')
assert t.evaluate('!HemoStore.get(HemoStore.keys.serial)&&!HemoStore.get(HemoStore.keys.profiles)')
assert 'CADASTRO ORIGINAL' not in text('compat') and 'OPERADOR TESTE' in text('compat')
assert 'Zebra TESTE' not in text('queueSummary')
assert t.evaluate("""async()=>{
 const m=JSON.parse(HemoStore.get(HemoStore.keys.published))[0];
 const rule=Object.values(m.rules).find(r=>r.calc==='serial');
 const session=FieldRules.serialFor(m);
 await session.reserve('treino',()=>true);
 return FieldRules.counters()[rule.series]===rule.start
}""")
t.reload();mock()
assert t.evaluate("""()=>{
 const m=JSON.parse(HemoStore.get(HemoStore.keys.published))[0];
 const rule=Object.values(m.rules).find(r=>r.calc==='serial');
 return FieldRules.counters()[rule.series]===rule.start
}""")
click('labDemo')
assert val('patient')=='EXEMPLO DE TREINAMENTO'
snap('practice')
for model,n in [('standard',1),('modern',1),('dual',2)]:
 t.click('[data-model='+model+']')
 z=download('zpl').decode()
 assert z.count('^FR^FDTREINAMENTO - SEM VALIDADE^FS')==n and z.count('^XZ')==1
click('print');t.wait_for_function('jobs.length===1')
assert t.evaluate("jobs[0].includes('TREINAMENTO - SEM VALIDADE')")
assert t.evaluate("""async()=>{try{await Lab.send({},['^XA^XZ']);return false}catch{return true}}""")
click('adminBtn');click('launchDesigner');click('dsTest')
assert b'TREINAMENTO - SEM VALIDADE' in download('dsDownload')
close();click('dsExit');pane('training')
assert before==state()
switch()
assert state()==before and not t.evaluate('HemoStore.practice') and not visible('labBar')
assert not t.evaluate("Object.keys(sessionStorage).some(k=>k.includes('practice.v1'))")
print('Treino por aba, recarga, isolamento, ZPL nos três originais, Designer e fila simulada OK')
click('adminBtn');pane('training');switch()
assert t.evaluate("HemoWorkspace.library()[0].name.includes('Exemplo') && HemoUnits.read().length===0")
click('labReturn')
assert visible('training')
switch()
assert before==state()
for w in [1366,1024,768,390,320]:
 t.set_viewport_size(dict(width=w,height=768))
 click('adminBtn');pane('training')
 for sel in ['printer','settingsBody','training']:
  assert t.locator('#'+sel).evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(w,sel)
 click('leavePanel');click('checkOutput')
 assert t.locator('#outCheck').evaluate('e=>e.scrollWidth<=e.clientWidth+1'),w
 close();click('themeSwitch')
assert not errors,errors
print('Exemplo isolado, retorno à produção e leiaute responsivo OK')
b.close();p.stop();server.shutdown()
