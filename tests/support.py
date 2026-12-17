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


def reconstruct(z):
 w,h=map(int,re.search(r'\^PW(\d+)\s+\^LL(\d+)',z).groups())
 result=Image.new('1',(w,h))
 k=0
 for y,n,repeat,cols,body in re.findall(r'\^FO0,(\d+)\^GFA,(\d+),(\d+),(\d+),([A-F0-9]+)\^FS',z):
  assert int(n)==int(repeat)==len(body)//2 and int(y)==k and int(n)<=16000
  rows=int(n)//int(cols)
  result.paste(Image.frombytes('1',(w,rows),bytes.fromhex(body)),(0,k));k+=rows
 assert k==h and z.count('^XA')==1 and '^PQ' in z
 return ImageChops.invert(result.convert('L'))
