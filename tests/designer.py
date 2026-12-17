# Teste de desenvolvimento. A impressão é simulada e nenhuma fila real é usada.
import threading,http.server,shutil,functools
from pathlib import Path
directory = Path(__file__).resolve().parents[1]
handler = functools.partial(http.server.SimpleHTTPRequestHandler,directory=str(directory))
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
from playwright.sync_api import sync_playwright
from pathlib import Path
p=sync_playwright().start()
b=p.chromium.launch(executable_path=shutil.which('chromium'))
errors=[]
def load():
 t=b.new_page(locale='pt-BR',viewport={'width':1440,'height':960})
 t.on("pageerror",lambda e:errors.append(str(e)))
 t.on("console",lambda e: print(e.text[:150]) if e.type=='error' else None)
 t.goto(f'http://127.0.0.1:{server.server_port}/index.html')
 t.evaluate("""()=>{localStorage.setItem('hemose_compat_responsaveis_v1','["TESTE LOCAL"]')}""")
 t.reload()
 return t
data=dict(patient='EXEMPLO DE TESTE',institution='HOSPITAL FICTÍCIO',bed='A-01',recabo='A+',record='REG-019',bag='000123456',bagabo='A+',pai='Negativa',cross='Compatível',sent='2026-09-01',compat='TESTE LOCAL',release='TESTE LOCAL',start='10:00',end='11:00')
def fill(t,d):
 t.evaluate("""d=>{for (const [k,v] of Object.entries(d)){const el=document.getElementById(k);el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))}document.getElementById('valueFont').dispatchEvent(new Event('input'))}""",d)
import json,re,base64
from io import BytesIO
from PIL import Image,ImageChops
t=load()
t.set_default_timeout(3400)
def click(sel): t.click('#'+sel)
def model():return t.evaluate("JSON.parse(localStorage.getItem('hemolabel.designer.v1'))")
def export():
 with t.expect_download() as d:click('dsExport')
 return json.loads(d.value.path().read_text())
def proof():
 buf=base64.b64decode(t.evaluate("document.querySelector('#dsProof').toDataURL().split(',')[1]"))
 return Image.open(BytesIO(buf)).convert('L')
def reconstruct(z):
 w,h=map(int,re.search(r'\^PW(\d+)\s+\^LL(\d+)',z).groups())
 result=Image.new('1',(w,h))
 k=0
 for y,n,repeat,cols,body in re.findall(r'\^FO0,(\d+)\^GFA,(\d+),(\d+),(\d+),([A-F0-9]+)\^FS',z):
  assert int(n)==int(repeat)==len(body)//2 and int(y)==k and int(n)<=16000
  rows=int(n)//int(cols)
  result.paste(Image.frombytes('1',(w,rows),bytes.fromhex(body)),(0,k));k+=rows
 assert k==h and z.count('^XA')==1 and '^PQ1,' in z
 return ImageChops.invert(result.convert('L'))
def check_proof():
 click('dsTest')
 print('TEST',t.inner_text('#dsSpec'),t.inner_text('#dsMsg'))
 with t.expect_download() as zpl: click('dsDownload')
 z=zpl.value.path().read_text()
 a=proof();b=reconstruct(z)
 assert a.size==b.size and ImageChops.difference(a,b).getbbox()==None
 return z
t.on('dialog',lambda d:d.accept())
def simulate():
 t.evaluate("""()=>{window.queues=['Zebra TESTE 1','Zebra TESTE 2'];window.sentJobs=[];window.qz={websocket:{isActive:()=>true},printers:{find:async()=>queues},configs:{create:n=>n},print:async(p,j)=>sentJobs.push([p,j[0]])}}""")
simulate()
click('connection');click('findPrinters')
t.select_option('#printerName','Zebra TESTE 2');click('saveQueue');click('leavePanel')
fill(t,dict(data,patient='FICTICIO SECRET',institution='HOSPITAL SIMULADO'))
click('adminBtn');click('launchDesigner')
assert len(t.locator('#dsField option').all())==14
for dpi in [203,300]:
 t.select_option('#dsDpi',str(dpi))
 z=check_proof()
 click('dsPrint')
 assert t.evaluate('sentJobs.at(-1)')==['Zebra TESTE 2',z]
 t.keyboard.press('Escape')
t.evaluate("queues=['Zebra TESTE 1']")
click('dsTest');click('dsPrint')
assert t.evaluate('sentJobs.length')==2 and 'indisponível' in t.inner_text('#dsMsg')
t.keyboard.press('Escape')
click('dsLibrary');click('dsNew')
t.fill('#dsName','Etiqueta de teste')
t.fill('#dsW','85');t.press('#dsW','Tab')
t.fill('#dsH','65');t.press('#dsH','Tab')
t.click('[data-insert=field]')
t.select_option('#dsField','institution')
t.select_option('#dsSource','form')
click('dsSave')
assert model()[0]['items'][0]['field']=='institution'
assert 'HOSPITAL SIMULADO' not in json.dumps(model())
t.select_option('#dsSource','demo')
click('dsTest');demo=proof();t.keyboard.press('Escape')
t.select_option('#dsSource','form')
z=check_proof()
assert ImageChops.difference(proof(),demo).getbbox()!=None
t.keyboard.press('Escape')
before=t.locator('#dsFrame').bounding_box()
x=before['x']+12;y=before['y']+14
t.mouse.move(x,y);t.mouse.down();t.mouse.move(x+23,y-64,steps=6);t.mouse.up()
after=t.locator('#dsFrame').bounding_box()
assert after['y']<before['y']-50
handle=t.locator('#dsFrame [data-handle=se]').bounding_box()
t.mouse.move(handle['x']+5,handle['y']+5);t.mouse.down();t.mouse.move(handle['x']+33,handle['y']+13,steps=6);t.mouse.up()
assert t.locator('#dsFrame').bounding_box()['width']>before['width']+15
click('dsCopy');assert t.inner_text('#dsCount')=='2'
click('dsUndo');assert t.inner_text('#dsCount')=='1'
click('dsRedo');assert t.inner_text('#dsCount')=='2'
click('dsDelete')
for typ in ['icon','line','circle','box','text']:
 t.click('[data-insert='+typ+']')
 if typ=='icon':t.select_option('#dsIcon','Calendário')
t.fill('#dsText','^XA TESTE ^XZ')
click('dsRotate');click('dsLock');assert not t.is_visible('#dsEditables')
click('dsLock')
click('dsSave');click('dsLibrary')
saved=export()
assert model()[0]==saved
t.reload();click('adminBtn');click('launchDesigner');click('dsLibrary')
t.click('#dsList button:first-child')
assert t.inner_text('#dsCount')=='6'
click('dsLibrary')
assert export()==saved
t.set_input_files('#dsFile',{'name':'bad.json','mimeType':'application/json','buffer':b'{"format":"HemoLabel-layout","items":[{}]}'})
t.wait_for_timeout(100);assert t.is_visible('#dsShelf')
t.set_input_files('#dsFile',{'name':'demo.json','mimeType':'application/json','buffer':json.dumps(saved).encode()})
t.wait_for_selector('#dsShelf',state='hidden')
assert not errors,errors
print('DESIGNER OK')
b.close()

server.shutdown()
p.stop()
