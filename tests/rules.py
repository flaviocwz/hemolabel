# Fluxo real no navegador, sem filas físicas ou serviços remotos.
from support import *
t=load()
t.set_default_timeout(5500)
answers=[]
def answer(d):
 if answers and not answers.pop(0): d.dismiss()
 else:d.accept()
t.on('dialog',answer)
def click(id):t.click('#'+id)
def edit(id,v):t.fill('#'+id,v)
def select(id,label):t.select_option('#'+id,label=label)
def add(title,kind='text',default=''):
 click('scAddField');edit('scTitle',title);t.select_option('#scType',kind)
 if default:edit('scInitial',default)
def calc(kind,a=None,b=None):
 click('openRule');t.select_option('#calcType',kind)
 if a:select('calcA',a)
 if b:select('calcB',b)
def apply():
 click('applyRule')
 assert t.is_hidden('#ruleEditor'),(t.inner_text('#ruleMsg'),errors)
def counter():return t.evaluate('FieldRules.counters()')
def current():return t.evaluate("JSON.parse(localStorage.getItem('hemolabel.designer.v2'))[0]")
click('adminBtn');t.click('[data-pane=sectors]');click('scNew');edit('scName','Controle de materiais')
add('Destino','list');edit('scOpts','Interno | Externo')
add('Hospital')
click('openRule');select('ruleIf','Destino');edit('ruleValue','Externo')
click('onlyWhen');click('mustWhen');click('markWhen');apply()
add('Código');click('openRule');edit('ruleMask','AA-####');apply()
add('Recebimento','date')
add('Validade','date');calc('expiry','Recebimento');edit('addDays','2');apply()
add('Caixas','number','2')
add('Por caixa','number','5')
add('Unidades','number');calc('product','Caixas','Por caixa');apply()
add('Resumo');calc('join','Código','Unidades');edit('joinSep',' / ');apply()
add('Hora','time');calc('now');apply()
add('Número');calc('serial');edit('prefixSeq','MAT-');edit('startSeq','30');apply()
add('Cópia','list');click('copyOptions');click('useList')
assert t.input_value('#scOpts')=='Interno | Externo'
click('scDrop');click('scSee')
assert t.is_visible('#scPreview'),(t.inner_text('#scMsg'),errors)
assert not counter()
click('scSee');click('scApply')
assert t.is_visible('#studio'),(t.inner_text('#scMsg'),errors)
m=current();assert m['version']==5 and len(m['rules'])==7
ids={f['title']:f['id'] for f in m['fields']}
def val(k):return t.input_value('#'+ids[k])
click('dsPublish')
assert t.is_visible('#dsReview'),(t.inner_text('#dsNote'),errors)
click('dsApproved');click('dsRelease');click('dsExit');click('leavePanel')
select('publishedModel',m['name'])
assert t.is_hidden('#'+ids['Hospital']) and val('Unidades')=='10'
assert val('Número')=='MAT-00030' and val('Hora') and not counter()
required=t.locator('#form :is(input,select):required:enabled').count()
select(ids['Destino'],'Externo')
assert t.locator('#fieldMeter').evaluate('el=>el.max')==required+1
assert t.is_visible('#'+ids['Hospital']) and t.locator('#'+ids['Hospital']).evaluate('e=>e.required')
edit(ids['Hospital'],'NOME LIVRE')
assert t.locator('#'+ids['Hospital']).evaluate('e=>e.closest(".field").classList.contains("dynamic-mark")')
select(ids['Destino'],'Interno');assert val('Hospital')==''
assert t.locator('#fieldMeter').evaluate('el=>el.max')==max(1,required)
edit(ids['Código'],'AB12')
assert not t.locator('#'+ids['Código']).evaluate('e=>e.validity.valid')
edit(ids['Código'],'AB0123');assert val('Código')=='AB-0123' and val('Resumo')=='AB-0123 / 10'
edit(ids['Recebimento'],'2028-02-28')
assert val('Validade')=='2028-03-01'
edit(ids['Caixas'],'3');assert val('Unidades')=='15'
print('Regras condicionais, máscara, cálculos, listas, data e hora OK')
answers.append(False);click('zpl');assert not counter()
with t.expect_download() as d:click('zpl')
first=d.value.path().read_bytes()
assert list(counter().values())==[30]
with t.expect_download() as d:click('zpl')
assert d.value.path().read_bytes()==first and list(counter().values())==[30]
edit(ids['Caixas'],'4');click('zpl')
t.wait_for_function("document.getElementById('status').textContent.includes('alterados')")
click('clear');t.wait_for_function("id=>document.getElementById(id).value==='MAT-00031'",arg=ids['Número'])
t.evaluate("""()=>{window.qz={websocket:{isActive:()=>true},printers:{find:async()=>['Zebra X']},configs:{create:n=>n},
 print:async()=>{throw Error('falha simulada')}}}""")
click('print')
t.wait_for_function("document.getElementById('status').textContent.includes('falha simulada')")
assert list(counter().values())==[31]
click('adminBtn');t.click('[data-pane=backup]')
with t.expect_download() as d:click('backupAll')
doc=json.loads(d.value.path().read_bytes());assert doc['counters']==counter()
t.reload();select('publishedModel',m['name'])
assert val('Número')=='MAT-00032'
assert t.evaluate("""async()=>{const model=JSON.parse(localStorage.getItem('hemolabel.designer.v2'))[0];
 const a=FieldRules.serialFor(model),b=FieldRules.serialFor(model);
 const results=await Promise.allSettled([a.reserve('a',()=>true),b.reserve('b',()=>true)]);
 return results.filter(r=>r.status==='fulfilled').length===1}""")
assert list(counter().values())==[32]
click('adminBtn');t.click('[data-pane=backup]')
t.set_input_files('#backupFiles',{'name':'backup.json','mimeType':'application/json','buffer':json.dumps(doc).encode()})
with t.expect_navigation():click('applyRestore')
assert list(counter().values())==[32]
print('Cancelamento, reimpressão, falha de envio, concorrência e importação da série OK')
assert t.evaluate("""()=>{const m=JSON.parse(localStorage.getItem('hemolabel.designer.v2'))[0],r=m.rules,ids=m.fields.map(f=>f.id);
 r[ids[5]]={calc:'sum',a:ids[7],b:ids[6]};
 try{LabelEngine.parse(JSON.stringify(m));return false}catch(e){return e.message.includes('ciclo')}
 }""")
assert not errors,errors
print('Rejeição de dependência circular OK')
b.close();p.stop();server.shutdown()
