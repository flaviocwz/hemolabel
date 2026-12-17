from support import *
import zxingcpp as zx
t=load()
t.set_default_timeout(3400)
def click(sel): t.click('#'+sel)
def model():return t.evaluate("JSON.parse(localStorage.getItem('hemolabel.designer.v2'))")
def export():
 with t.expect_download() as d:click('dsExport')
 return json.loads(d.value.path().read_text())
def proof():
 buf=base64.b64decode(t.evaluate("document.querySelector('#dsProof').toDataURL().split(',')[1]"))
 return Image.open(BytesIO(buf)).convert('L')
t.on('dialog',lambda d:d.accept())
def simulate():
 t.evaluate("""()=>{window.queues=['Zebra TESTE 1','Zebra TESTE 2'];window.sentJobs=[];window.qz={websocket:{isActive:()=>true},printers:{find:async()=>queues},configs:{create:n=>n},print:async(p,j)=>sentJobs.push([p,j[0]])}}""")
def close():t.keyboard.press('Escape')
def publish():
 click('dsPublish')
 assert t.is_visible('#dsReview'),(t.inner_text('#dsNote'),errors)
 assert t.is_disabled('#dsRelease')
 t.check('#dsApproved');click('dsRelease')
 assert not t.is_visible('#dsReview')
def check_codes(im,expected,value):
 items=zx.read_barcodes(im)
 assert sorted([x.format.name for x in items])==sorted(expected),items
 assert all(x.text==value for x in items),items
def get_zpl():
 with t.expect_download() as event:click('zpl')
 return event.value.path().read_text()
def pos(k,v):
 ctrl=t.locator('[data-prop="'+k+'"]')
 ctrl.fill(str(v));ctrl.press('Tab')
def shot(name):
 import os
 if os.getenv('SAVE_SCREENSHOTS'):
  t.wait_for_timeout(200)
  t.screenshot(path=name+'35.png')
simulate()
click('connection');click('findPrinters')
t.select_option('#printerName','Zebra TESTE 2');click('saveQueue');click('leavePanel')
# Biblioteca e importação da versão anterior.
old=t.evaluate("""()=>{const doc=LabelEngine.example();delete doc.fields;doc.version=1;
localStorage.setItem('hemolabel.designer.v1',JSON.stringify([doc]));return doc}""")
click('adminBtn');click('launchDesigner');click('dsLibrary')
t.click('#dsList .lib-open')
click('dsLibrary')
assert export()['items']==old['items']
t.set_input_files('#dsFile',{'name':'v31.json','mimeType':'application/json','buffer':json.dumps(old).encode()})
t.wait_for_selector('#dsShelf',state='hidden')
click('dsSave')
assert model()[0]['version']==2 and model()[0]['items']==old['items']
click('dsLibrary');click('libExamples');click('dsCodes')
t.fill('#dsName','Rastreio de teste')
assert not t.inner_text('#dsIssue'),(t.inner_text('#dsIssue'),errors)
shot('designer')
for dpi in ['203','300']:
 t.select_option('#dsDpi',dpi);click('dsTest')
 check_codes(proof(),['Code128','QRCode'],'000123456')
 close()
click('dsSave');publish()
click('dsExit');click('leavePanel')
t.reload();simulate()
t.select_option('#publishedModel','Rastreio de teste')
assert t.is_visible('#bag') and not t.is_visible('#patient')
assert t.is_disabled('#dpi') and t.input_value('#dpi')=='300'
t.fill('#bag','000765432');t.fill('#qty','3')
assert not t.inner_text('#warning'),(errors,t.inner_text('#warning'))
shot('operator')
z=get_zpl()
assert '^PQ3,' in z
im=reconstruct(z)
check_codes(im,['Code128','QRCode'],'000765432')
url=t.locator('#paper image').get_attribute('href')
assert ImageChops.difference(im,Image.open(BytesIO(base64.b64decode(url.split(',')[1]))).convert('L')).getbbox() is None
click('print');t.wait_for_timeout(120)
assert t.evaluate('sentJobs.at(-1)')==['Zebra TESTE 2',z],(t.inner_text('#status'),errors)
t.fill('#bag','AÇÚCAR')
assert 'acentos' in t.inner_text('#warning')
click('print');assert t.evaluate('sentJobs.length')==1
t.fill('#bag','000765432')
click('adminBtn');click('launchDesigner');click('dsLibrary')
t.click('#dsList .lib-card:nth-child(2) .lib-open')
t.select_option('#dsDpi','203');click('dsSave')
click('dsExit');click('leavePanel')
assert get_zpl()==z
click('adminBtn');click('launchDesigner');click('dsLibrary')
t.click('#dsList .lib-card:nth-child(2) .lib-link');click('libWithdraw')
close();click('dsExit');click('leavePanel')
assert 'retirado' in t.inner_text('#warning')
click('print');assert t.evaluate('sentJobs.length')==1
t.click('[data-model=standard]')
assert t.is_visible('#patient') and t.is_enabled('#dpi') and not t.input_value('#bag')
click('themeSwitch');click('adminBtn');click('launchDesigner');click('dsLibrary');click('dsNew')
t.fill('#dsName','Controle local')
for i,(name,kind,required) in enumerate([('Lote','text',True),('Unidade','list',False),('Validade','date',True)]):
 click('dsExtras')
 t.fill('#exName',name);t.select_option('#exKind',kind)
 if kind=='list':
  t.fill('#exOptions','Sul | Norte');t.fill('#exDefault','Norte')
 if required:t.check('#exReq')
 click('exApply')
 t.click('[data-insert=field]')
 t.select_option('#dsField',label=name)
 pos('x',5);pos('y',8+i*12)
t.click('[data-insert=matrix]')
t.select_option('#dsField',label='Lote')
assert 'camada' in t.inner_text('#dsIssue')
click('dsTest');assert t.is_disabled('#dsDownload');close()
pos('x',72);pos('y',6)
t.set_input_files('#dsImage',{'name':'demo.svg','mimeType':'image/svg+xml','buffer':b'<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><path d="M0 0 L80 0 L80 80Z"/></svg>'})
t.wait_for_function("document.getElementById('dsType').textContent==='Imagem'")
pos('y',51)
click('dsSave');click('dsLibrary')
saved=export();assert len(saved['fields'])==3 and saved['items'][-1]['image']['data']
close()
t.set_viewport_size({'width':1100,'height':720});shot('dark')
for dpi in ['300','203']:
 t.select_option('#dsDpi',dpi);click('dsTest')
 check_codes(proof(),['DataMatrix'],'TESTE');close()
click('dsSave');publish();click('dsExit');click('leavePanel')
t.select_option('#publishedModel','Controle local')
ids=['#'+f['id'] for f in saved['fields']]
assert t.input_value(ids[1])=='Norte'
assert not t.is_visible('#bag')
click('print');assert t.evaluate('sentJobs.length')==1
t.fill(ids[0],'001245');t.fill(ids[2],'2026-11-26')
assert not t.inner_text('#warning')
shot('fields')
check_codes(reconstruct(get_zpl()),['DataMatrix'],'001245')
t.select_option(ids[1],'Sul')
t.click('[data-open=files]');t.fill('#savepass','example.123456');click('save')
t.wait_for_function("!!localStorage.getItem('hemose_label_encrypted_v1')")
close();click('clear');t.wait_for_timeout(100)
assert t.input_value(ids[0])=='' and t.input_value(ids[1])=='Norte'
t.click('[data-open=files]');t.fill('#savepass','example.123456');click('load')
t.wait_for_function("id=>document.querySelector(id).value==='001245'",arg=ids[0])
close();assert t.input_value(ids[1])=='Sul' and t.input_value(ids[2])=='2026-11-26'
assert '001245' not in t.evaluate("JSON.stringify(localStorage)")
assert not errors,errors
print('PUBLICATION OK')
b.close();server.shutdown();p.stop()
