# Fluxos offline. Nenhum documento é enviado a uma impressora real.
from support import *
import openpyxl,fitz,os,datetime
t=load()
t.set_default_timeout(4200)
t.on('dialog',lambda d:d.accept())
def click(n):
 t.click('#'+n)
 t.wait_for_function("!document.getElementById('batch').classList.contains('busy')")
def mock():
 t.evaluate("""()=>{window.jobs=[];window.qz={websocket:{isActive:()=>true},printers:{find:async()=>['Zebra TESTE']},configs:{create:(n,c)=>({n,c})},print:async(p,j)=>{jobs.push([p,j[0]]);if(window.fail)throw Error('Falha simulada')}}}""")
def snap(name,selector='#batch'):
 if os.environ.get('SHOTS'):
  t.wait_for_timeout(180)
  t.locator(selector).screenshot(path='shots/'+name+'43.png')
def log():return t.inner_text('#btMsg'),errors
def download(id):
 with t.expect_download() as a:click(id)
 return a.value.path().read_bytes()
def upload(content,name='lote.csv'):
 t.set_input_files('#btFile',dict(name=name,mimeType='application/octet-stream',buffer=content))
 t.wait_for_function("!document.getElementById('batch').classList.contains('busy')")
 assert not t.is_disabled('#btValidate'),log()
def csv(text):
 upload(text.encode());click('btValidate')
def journal():return t.evaluate("JSON.parse(localStorage.getItem('hemolabel.batch.v1'))")
def counter():return t.evaluate("FieldRules.counters()")
def checkPDF(f,pages):
 pdf=fitz.open(stream=f,filetype='pdf')
 assert len(pdf)==pages and abs(pdf[0].rect.width*25.4/72-102)<.01 and abs(pdf[0].rect.height*25.4/72-85)<.01
def key():t.keyboard.press('Escape');t.wait_for_timeout(80)
def count(n):t.fill('#btCount',str(n));click('btConfirm')
mock()
click('connection');click('findPrinters');t.select_option('#printerName','Zebra TESTE');click('saveQueue')
click('editProfiles');t.fill('#pr_name','Bancada 1');t.fill('#pr_x','0.5');click('prShow')
assert t.locator('#prChart canvas').count(),(t.inner_text('#pressMsg'),errors)
click('prTest')
assert t.evaluate('jobs.length')==1
click('prApproved');click('prUse');assert t.evaluate("Press.current()?.name")=='Bancada 1',t.inner_text('#pressMsg')
snap('profiles','#pressProfiles')
key();click('leavePanel')
fill(t,data);click('singleProof');checkPDF(download('prPdf'),1)
assert Image.open(BytesIO(download('prPng'))).size==(815,679)
snap('proof','#proofDlg');key()
click('batchOpen')
file=download('btTemplate')
wb=openpyxl.load_workbook(BytesIO(file));ws=wb.active
ids=t.evaluate("""()=>[...document.querySelectorAll('#form .field :is(input,select):not(:disabled)')].map(e=>e.id)""")
header=[c.value for c in ws[1]]
assert len(ids)+1==len(header),(ids,header)
for k,id in enumerate(ids,1):ws.cell(2,k).value=data[id]
ws.cell(2,len(header)).value=2
out=BytesIO();wb.save(out)
upload(out.getvalue(),'modelo.xlsx');click('btValidate')
assert t.is_visible('#btReview') and not t.is_disabled('#btStart'),(log(),t.inner_text('#btRows'))
checkPDF(download('btPdf'),1);key()
print('Perfis, calibração, provas e planilha modelo com campos da instituição OK')
t.evaluate("""()=>{
 const E=LabelEngine,m=E.empty();m.version=5;m.name='Controle de materiais';
 m.fields=['Material','Destino','Recebimento','Número'].map((title,i)=>({id:'extra_'+i,title,type:i===2?'date':'text',initial:'',options:[],required:true}));
 m.tabs=[{title:'Cadastro',ids:m.fields.map(f=>f.id)}];m.rules={extra_3:{calc:'serial',series:'777',prefix:'MAT-',width:4,start:10}};
 m.items=[E.item('box',3,3,96,12,{fill:true}),E.item('text',5,4,91,9,{text:'CONTROLE DE MATERIAIS',white:true,size:4.2})];
 m.fields.forEach((f,i)=>{m.items.push(E.item('text',5,19+i*12,33,9,{text:f.title.toUpperCase(),size:3.1}),
 E.item('field',40,19+i*12,55,9,{field:f.id,size:4}))});
 localStorage.setItem('hemolabel.published.v1',JSON.stringify([E.parse(JSON.stringify(m))]));
}""")
def reopen():
 t.reload();mock();t.select_option('#publishedModel','Controle de materiais');click('batchOpen')
reopen()
src='Material;Destino;Recebimento;Cópias\n00041;Almoxarifado;01/11/2026;2\n00042;Laboratório central;02/11/2026;1\n00043;Estoque central;03/11/2026;1'
csv(src.replace(';2\n',';0\n'))
assert t.is_disabled('#btStart') and '100' in t.inner_text('#btRows'),log()
snap('fault');click('btBack')
upload(src.encode())
click('btRemember');assert 'salvos' in t.inner_text('#btMsg'),log()
snap('mapping');click('btValidate')
assert t.is_visible('#btReview') and not t.is_disabled('#btStart'),(log(),t.inner_text('#btRows'))
assert not counter()
snap('review')
checkPDF(download('btSample'),3);assert not counter()
click('btChecked');click('btStart');assert journal()['status']=='ready' and not counter(),log()
t.evaluate('window.fail=true');click('btSend')
assert journal()['status']=='pending' and counter()=={'777':10},log()
assert '^PQ2,' in t.evaluate('jobs[0][1]')
assert 'Almoxarifado' not in json.dumps(journal())
checkpoint=json.loads(download('btCheckpoint'));assert checkpoint['journal']==journal()
snap('pause')
reopen();csv(src.replace('00041','00051'))
assert 'diferem' in t.inner_text('#btMsg'),log()
csv(src);assert t.is_visible('#btCount') and not t.evaluate('jobs.length'),(log(),t.inner_text('#btRows'))
count(1);assert journal()['status']=='partial'
click('btSend')
assert '^PQ1,' in t.evaluate('jobs[0][1]') and counter()=={'777':10}
count(2);assert journal()['index']==1
click('btSend');count(1)
assert counter()=={'777':11} and journal()['index']==2
click('btSend');count(1)
assert not journal() and counter()=={'777':12}
assert '4 etiquetas' in t.inner_text('#btMsg'),log()
print('CSV, erro, série, pausa, perda de conexão, parcial, reenvio e arquivo divergente OK')
for flag in ('ok','formula','hidden','numeric'):
 wb=openpyxl.Workbook();ws=wb.active
 ws.append(['Material','Destino','Recebimento','Cópias'])
 ws.append([12 if flag=='numeric' else '00012','Teste',datetime.date(2026,11,5),'=1+1' if flag=='formula' else 1])
 if flag=='hidden':ws.row_dimensions[2].hidden=True
 out=BytesIO();wb.save(out);upload(out.getvalue(),'teste.xlsx');click('btValidate')
 assert t.is_disabled('#btStart')==(flag!='ok'),(flag,log(),t.inner_text('#btRows'))
 click('btBack')
assert not errors,errors
print('Datas Excel, fórmulas, linhas ocultas e identificadores numéricos OK')
csv(src)
click('btChecked');click('btStart')
t.evaluate('''()=>Object.assign(qz.printers,{setPrinterCallbacks:cb=>window.cb=cb,
startListening:async(q,opts)=>{if(opts.jobData)throw Error('Não coletar conteúdo')},getStatus:async()=>{},stopListening:async()=>{}})''')
click('btMonitor')
t.evaluate("cb({printerName:'Zebra TESTE',eventType:'PRINTER',statusText:'PAPER_OUT',severity:'WARN'})")
click('btSend');assert counter()=={'777':12} and 'aviso' in t.inner_text('#btMsg'),log()
click('btMonitor');t.select_option('#btBlock','3')
snap('block')
t.evaluate("()=>{const b=document.getElementById('btSend');b.click();b.click()}")
t.wait_for_function("!document.getElementById('batch').classList.contains('busy')")
assert journal()['status']=='sent' and counter()=={'777':15},log()
assert t.evaluate("jobs.at(-1)[1]").count('^XA')==3
reopen();csv(src);count(2)
assert journal()['status']=='sent' and journal()['index']==1
count(0);assert journal()['status']=='partial'
click('btSend');count(1);count(1)
assert not journal() and counter()=={'777':15} and t.evaluate('jobs.length')==1
assert not errors,errors
print('Bloqueio por falta de papel, envio agrupado, duplo clique e retomada de bloco OK')
key()
click('adminBtn');t.click('[data-pane=backup]')
backup=json.loads(download('backupAll'))
assert len(backup['links'])==1 and backup['profiles']['active']=='Bancada 1'
assert 'Almoxarifado' not in json.dumps(backup)
with t.expect_navigation():
 t.set_input_files('#backupFiles',dict(name='backup.json',mimeType='application/json',buffer=json.dumps(backup).encode()))
 click('applyRestore')
assert t.evaluate("Press.current()===null && Press.read().list.length===1 && Press.getLinks().length===1")
print('Backup dos perfis e vínculos e revalidação da impressora OK')
b.close();p.stop();server.shutdown()
