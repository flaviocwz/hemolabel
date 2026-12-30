# Verificação de migração em perfil temporário. Não interage com uma fila real.
from support import *
import os,copy
t=load()
t.set_default_timeout(14000)
t.on('dialog',lambda d:d.accept())
def click(n):t.click('#'+n)
def pane(n):t.click('[data-pane='+n+']')
def text(n):return t.inner_text('#'+n)
def shown(n):return t.is_visible('#'+n)
def snap(name,sel='printer'):
 if os.environ.get('PC_SHOTS'):
  t.wait_for_timeout(150)
  t.locator('#'+sel).screenshot(path='shots/'+name+'46.png')
def state():return t.evaluate('Object.fromEntries(Object.entries(localStorage))')
def download(name):
 with t.expect_download() as d:click(name)
 return d.value.path().read_bytes()
def send(data,target='pcFile'):
 t.set_input_files('#'+target,dict(name='copia.json',mimeType='application/json',
  buffer=data if isinstance(data,bytes) else json.dumps(data,ensure_ascii=False).encode()))
def check(data):
 send(data)
 t.wait_for_selector('#inspection')
def review(data):
 send(data,'backupFiles');t.wait_for_selector('#restoreReview')
click('dismissTour')
t.fill('#patient','IDENTIDADE DE TREINAMENTO')
click('adminBtn')
pane('sectors')
for title,src in [('Entrada de materiais','scExample'),('Controle de lotes','scSmart')]:
 click(src);t.fill('#scName',title);click('scApply')
 click('dsPublish');click('dsApproved');click('dsRelease');click('dsExit')
pane('hub');click('unitNew');t.fill('#unitName','Almoxarifado')
for box in t.locator('#unitMembers input').all():box.check()
click('unitSave')
pane('maintenance')
assert 'Sem pendências' in text('pcState')
snap('pc')
before=state()
report=download('pcReport').decode('utf-8-sig')
backup=download('pcDownload');doc=json.loads(backup)
assert doc['format']=='HemoLabel-workspace' and doc['version']==2 and doc['release']=='4.6'
assert len(doc['integrity']['value'])==64
assert all(n not in report for n in ['TESTE LOCAL','Almoxarifado','Entrada de materiais','IDENTIDADE DE TREINAMENTO','MAT-'])
assert 'IDENTIDADE DE TREINAMENTO' not in backup.decode() and 'TESTE LOCAL' in doc['names']
assert '1' in report and 'Setores' in report
check(dict(reversed(list(doc.items()))))
assert 'Integridade e estrutura' in text('inspectionState') and 'coincidem' in text('inspectionNote')
assert not shown('applyRestore')
snap('verified','inspection')
click('inspectionClose')
assert before==state()
print('Backup versionado, relatório sem nomes e conferência em modo de leitura OK')
bad=copy.deepcopy(doc);bad['preferences']['hospital']='Mudança posterior'
legacy={**{k:v for k,v in doc.items() if k not in ('integrity','release')},'version':1}
for obj,reason in [(bad,'Integridade'),({**doc,'version':99},'Versão'),
 ({**doc,'integrity':None},'Integridade'),(doc['preferences'],'parcial'),(b'{','JSON')]:
 send(obj)
 t.wait_for_function("s=>document.getElementById('checkMsg').textContent.includes(s)",arg=reason)
 assert not shown('inspection') and before==state()
check(legacy)
assert 'sem verificação' in text('inspectionState')
snap('oldbackup','inspection')
click('inspectionClose')
pane('backup');snap('destination')
send(bad,'backupFiles')
t.wait_for_function("document.getElementById('backupMsg').textContent.includes('Integridade')")
assert not shown('restoreReview') and before==state()
review(doc)
snap('plan','restoreReview')
t.evaluate("""m=>HemoStore.put(HemoStore.keys.auto+'1',JSON.stringify({time:10000,kind:'auto',model:m}))""",doc['drafts'][0])
click('applyRestore')
t.wait_for_function("document.getElementById('restoreMsg').textContent.includes('mudaram')")
click('cancelRestore')
pane('maintenance')
assert 'Revise' in text('pcState') and '1 cópia' in text('pcRows')
snap('pcwarn')
check(doc)
assert 'diferem' in text('inspectionNote')
click('inspectionClose')
print('Integridade, formatos antigos, atualização de outra aba e divergência do destino OK')
t.evaluate("HemoStore.put(HemoStore.keys.batch,'{}')")
click('pcRefresh');assert t.is_disabled('#pcDownload')
assert 'lote local' in text('pcRows')
snap('pcstop')
check(doc);assert shown('inspectionBatch')
click('inspectionClose')
pane('backup');send(doc,'backupFiles')
t.wait_for_function("document.getElementById('backupMsg').textContent.includes('lote pendente')")
assert not shown('restoreReview')
t.evaluate("HemoStore.put(HemoStore.keys.batch,null)")
click('goMaintenance')
for w in [1366,768,390,320]:
 t.set_viewport_size(dict(width=w,height=768))
 click('pcRefresh')
 check(doc)
 t.locator('#inspectionDetails summary').click()
 for element in ['printer','settingsBody','inspection']:
  assert t.locator('#'+element).evaluate('e=>e.scrollWidth<=e.clientWidth+1'),(w,element)
 click('inspectionClose')
 click('leavePanel');click('themeSwitch');click('adminBtn');pane('maintenance')
print('Lote pendente, temas e telas estreitas OK')
t.set_viewport_size(dict(width=1366,height=800))
t.evaluate('localStorage.clear()');t.reload()
click('adminBtn');pane('backup');review(doc)
with t.expect_navigation():click('applyRestore')
assert t.evaluate('HemoUnits.read()[0].models')==doc['units']['list'][0]['models']
assert t.evaluate('HemoWorkspace.library()')==doc['drafts']
assert not t.evaluate('HemoStore.get(HemoStore.keys.published)')
# Injetar falha entre histórico e gravação. O diário precisa restaurar as duas chaves.
prior=state()
assert t.evaluate("""()=>{
 const put=Storage.prototype.setItem;let once=true;
 Storage.prototype.setItem=function(k,v){
  if(once&&k===HemoStore.keys.drafts){once=false;throw new DOMException('cheio','QuotaExceededError')}
  return put.call(this,k,v)};
 try{HemoWorkspace.saveDrafts([],HemoStore.get(HemoStore.keys.drafts));return false}
 catch(e){return e.name==='QuotaExceededError'}
 finally{Storage.prototype.setItem=put}
}""")
assert state()==prior
t.evaluate("""()=>{const k=HemoStore.keys;localStorage.setItem(k.journal,JSON.stringify([[k.theme,'dark'],[k.drafts,localStorage.getItem(k.drafts)]]));
 localStorage.setItem(k.theme,'light');localStorage.removeItem(k.drafts)}""")
t.reload()
assert t.evaluate('HemoWorkspace.library()')==doc['drafts']
assert t.evaluate("document.documentElement.dataset.theme==='dark'&&HemoStore.get(HemoStore.keys.journal)===null")
click('adminBtn');pane('maintenance');assert 'setor sem modelo publicado' in text('pcRows')
snap('pcdark')
click('leavePanel')
t.evaluate('''()=>{const key=HemoStore.keys.preferences,data=JSON.parse(HemoStore.get(key));
 data.printer="FILA RESTRITA";data.hospital="ENTIDADE DE EXEMPLO";HemoStore.put(key,JSON.stringify(data))}''')
t.reload();click('adminBtn');pane('maintenance')
report=download('pcReport').decode('utf-8-sig')
assert 'FILA RESTRITA' not in report and 'ENTIDADE DE EXEMPLO' not in report
print('Relatório sem a fila ou o hospital do posto OK')
assert not errors,errors
print('Restauração, falha durante a edição e recuperação antes da leitura do tema OK')
b.close();p.stop();server.shutdown()
