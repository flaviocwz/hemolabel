# Fluxos de uso local. Exemplos fictícios, falhas de armazenamento e QZ Tray simulado.
from support import *

t=load()
t.set_default_timeout(6000)
t.on('dialog',lambda d:d.accept())
def click(id):t.click('#'+id)
def pane(name):t.click('[data-pane='+name+']')
def files(*docs):
 t.set_input_files('#backupFiles',[dict(name=f'{n}.json',mimeType='application/json',buffer=json.dumps(data).encode()) for n,data in enumerate(docs)])
def raw(k):return t.evaluate('(key)=>localStorage.getItem(key)',k)
def entries(k):return json.loads(raw('hemolabel.'+k) or '[]')
def counts():
 return t.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('hemolabel.recovery.')).length")
def restore():
 with t.expect_navigation():click('applyRestore')
def gate(password='teste local'):
 t.fill('#unlockPass',password);click('unlockGo')
def qz():
 t.evaluate("""window.jobs=[];window.qz={websocket:{isActive:()=>true},printers:{find:async()=>['Zebra A','Zebra B']},print:async(...args)=>jobs.push(args)}""")

t.fill('#patient','DADO DO FORMULARIO')
click('adminBtn');click('launchDesigner')
t.fill('#dsName','Primeira cópia')
t.wait_for_function("document.getElementById('dsState').textContent==='Cópia automática'")
assert counts()==1
t.fill('#dsName','Interrompido')
t.evaluate('window.dispatchEvent(new Event("pagehide"))')
t.reload()
assert counts()==1 and 'edições interrompidas' in t.inner_text('#status')
click('adminBtn');click('recoverNotice')
assert 'Interrompido' in t.inner_text('#recoveryList')
t.locator('#recoveryList button').first.click()
assert entries('designer.v2')[0]['name']=='Interrompido · cópia' and not entries('published.v1')
click('recoverDone');click('launchDesigner')
t.fill('#dsName','Exemplo local')
click('dsSave');click('dsPublish');t.check('#dsApproved');click('dsRelease')
public=entries('published.v1')
t.select_option('#dsDpi','300');click('dsSave')
assert entries('history.v1')[0]['model']['dpi']==203 and counts()==1
assert entries('published.v1')==public
click('dsLibrary');t.click('[data-lib=all]');t.fill('#libSearch','Interrompido')
t.locator('.lib-card .lib-link').first.click();click('libDelete')
assert entries('history.v1')[0]['kind']=='deleted'
t.keyboard.press('Escape');click('dsExit');pane('backup');click('showRecovery')
assert all(k in t.inner_text('#recoveryList') for k in ['Versão anterior','Excluído','Edição interrompida'])
t.locator('#recoveryList button').first.click();click('recoverDone')
assert len(entries('designer.v2'))==2 and entries('published.v1')==public
print('Cópia automática, recuperação, histórico e publicações OK')
pane('access');click('simpleMode')
t.fill('#nextPass','teste local');t.fill('#repeatPass','teste local');click('savePass')
t.wait_for_selector('#clearPass')
assert 'teste local' not in raw('hemolabel.admin.v1')
click('leavePanel');t.reload()
assert t.is_hidden('#zpl') and t.is_hidden('[data-open=files]') and t.is_visible('#print')
for id in ['adminBtn','connection','queueSummary']:
 click(id);assert t.is_visible('#unlock') and t.is_hidden('#printer')
 click('unlockCancel')
t.click('button[title="Gerenciar responsáveis"]')
assert t.is_hidden('#names') and t.is_visible('#unlock')
click('unlockCancel')
t.fill('#patient','DADO DO FORMULARIO')
click('adminBtn');gate('falha')
t.wait_for_selector('#unlockMsg:not(:empty)');assert t.is_hidden('#printer')
gate();pane('queues');qz();click('findPrinters');t.select_option('#printerName','Zebra A')
click('saveQueue');click('checkPrinter')
assert 'localizada' in t.inner_text('#diagnosis') and not t.evaluate('jobs.length')
t.evaluate("qz.printers.find=async()=>['Zebra B']")
click('checkPrinter');assert 'não foi encontrada' in t.inner_text('#diagnosis')
assert not t.evaluate('jobs.length')
print('Acesso, modo simplificado e diagnóstico sem impressão OK')
pane('backup')
with t.expect_download() as d:click('backupAll')
blob=d.value.path().read_text()
assert all(s not in blob for s in ['teste local','DADO DO FORMULARIO','hemolabel.admin','hemose_label_encrypted'])
full=json.loads(blob)
assert full['operator'] and len(full['history'])==2 and len(full['interrupted'])==1 and full['published']==public
assert full['preferences']['printer']=='Zebra A'
old=t.evaluate("JSON.stringify(localStorage)")
files(full['preferences'],{'app':'HEMOSE','type':'compatibility-responsibles','version':1,'names':['Teste B']},{'format':'HemoLabel-library','version':1,'models':[{}],'published':[]})
t.wait_for_selector('#backupMsg:not(:empty)')
assert t.is_hidden('#restoreReview') and old==t.evaluate("JSON.stringify(localStorage)")
files(full);t.wait_for_selector('#restoreReview');click('cancelRestore')
assert old==t.evaluate("JSON.stringify(localStorage)")
files(full);t.wait_for_selector('#restoreReview');t.evaluate("localStorage.setItem('hemolabel.operator.v1','0')")
click('applyRestore')
assert 'mudaram' in t.inner_text('#restoreMsg')
click('cancelRestore')
# Injetar falha pontual após a primeira gravação.
prior=t.evaluate("Object.fromEntries(Object.entries(localStorage))")
# Formato 1 da 4.5 para simular uma cópia anterior com outro valor.
full={**{k:v for k,v in full.items() if k not in ('integrity','release')},'version':1}
full['preferences']['hospital']='Hospital de teste'
t.evaluate("""()=>{const fn=Storage.prototype.setItem;let once=true;Storage.prototype.setItem=function(k,v){
 if(k==='hemolabel.operator.v1'&&once){once=false;throw new DOMException('cheio','QuotaExceededError')}
 return fn.call(this,k,v)}}""")
files(full);click('applyRestore')
t.wait_for_selector('#restoreMsg:not(:empty)')
assert prior==t.evaluate("Object.fromEntries(Object.entries(localStorage))")
click('cancelRestore')
files(full);restore()
assert t.input_value('#institution')=='Hospital de teste' and raw('hemolabel.admin.v1')==prior['hemolabel.admin.v1']
assert public==entries('published.v1')
click('adminBtn');gate();pane('access')
t.fill('#currentPass','teste local');click('clearPass');t.wait_for_selector('#clearPass',state='hidden')
assert raw('hemolabel.admin.v1') is None
# Simular interrupção de uma restauração antes de remover o registro.
t.evaluate("""()=>{const key='hemolabel.preferences.v1';localStorage.setItem('hemolabel.restore.v1',JSON.stringify([[key,localStorage.getItem(key)]]));localStorage.removeItem(key)}""")
t.reload()
assert t.input_value('#institution')=='Hospital de teste' and raw('hemolabel.restore.v1') is None
print('Backup único, privacidade, cancelamento, inconsistência e recuperação de falha OK')
t.evaluate('localStorage.clear()');t.reload()
click('adminBtn');pane('backup')
files(full);restore()
assert len(entries('designer.v2'))==3 and not entries('published.v1') and len(entries('history.v1'))==2 and len(entries('interrupted.v1'))==1
assert raw('hemolabel.admin.v1') is None and t.is_hidden('#zpl')
click('adminBtn');pane('backup')
prefs=full['preferences'];prefs['hospital']='Hospital digitado livremente'
files(prefs,{'type':'compatibility-responsibles','app':'HEMOSE','version':1,'names':['NOVO TESTE']},
 {'format':'HemoLabel-library','version':1,'models':full['drafts'],'published':[]})
restore()
assert len(entries('designer.v2'))==3 and 'NOVO TESTE' in raw('hemose_compat_responsaveis_v1')
assert t.input_value('#institution')=='Hospital digitado livremente'
t.set_viewport_size({'width':390,'height':800});click('adminBtn')
for tab in ['access','backup','queues']:
 pane(tab)
 assert t.locator('#printer').evaluate('el=>el.scrollWidth<=el.clientWidth'),tab
print('Migração 3.9, restauração em instalação vazia e telas estreitas OK')
# Limite global da galeria, falha ao tentar guardar uma versão e controle entre abas.
t.set_viewport_size(dict(width=1366,height=840))
pane('prefs');click('launchDesigner')
t.fill('#dsName','Edição em outra janela')
with t.expect_popup() as opening:t.evaluate('()=>{window.open(location.href)}')
other=opening.value
other.set_default_timeout(5000)
other.click('#adminBtn');other.click('[data-pane=access]')
other.fill('#nextPass','teste entre abas');other.fill('#repeatPass','teste entre abas');other.click('#savePass')
other.wait_for_selector('#clearPass')
t.wait_for_selector('#printer',state='hidden')
assert t.is_hidden('#studio') and counts()==1
click('adminBtn');gate('teste entre abas')
click('launchDesigner')
t.fill('#dsName','Teste de limite')
click('dsSave')
t.evaluate("""()=>{const key='hemolabel.designer.v2';
 for(let n=0;n<18;n++){
 const raw=localStorage.getItem(key),list=JSON.parse(raw);
 list.at(-1).dpi=list.at(-1).dpi===203?300:203;
 HemoWorkspace.saveDrafts(list,raw);
 }}""")
assert len(entries('history.v1'))==15 and counts()==1
t.evaluate("""()=>{const fn=Storage.prototype.setItem;
 Storage.prototype.setItem=function(k,v){
 if(k==='hemolabel.designer.v2'||k.startsWith('hemolabel.recovery.v1.'))throw new DOMException('cheio','QuotaExceededError');
 return fn.call(this,k,v)}}""")
baseline=t.evaluate("Object.fromEntries(Object.entries(localStorage))")
failed=t.evaluate("""()=>{const raw=localStorage.getItem('hemolabel.designer.v2');
 try{HemoWorkspace.saveDrafts([],raw);return false}catch{return true}}""")
assert failed and baseline==t.evaluate("Object.fromEntries(Object.entries(localStorage))")
t.fill('#dsName','Teste sem espaço')
t.wait_for_function("document.getElementById('dsState').textContent==='Falha na cópia'")
assert counts()==1
click('dsExit')
other.close()
print('Limite, falta de espaço e acesso entre abas OK')
assert not errors,errors
b.close();p.stop();server.shutdown()
