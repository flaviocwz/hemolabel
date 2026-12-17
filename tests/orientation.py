# Confere a geometria do ZPL sem usar uma impressora ou preencher dados reais.
from support import *
import zxingcpp as zx
t=load()
t.set_default_timeout(6500)
messages=[]
def accept(d):
 messages.append(d.message);d.accept()
t.on('dialog',accept)
def click(id): t.click('#'+id)
def turn(n): t.click(f'[data-print-angle="{n}"]')
def close(): t.keyboard.press('Escape')
def loadImage(encoded):
 return Image.open(BytesIO(base64.b64decode(encoded.split(',')[1]))).convert('L')
def image(id):
 return loadImage(t.evaluate("id=>document.getElementById(id).toDataURL()",id))
def same(a,b):
 assert a.size==b.size,(a.size,b.size)
 assert not ImageChops.difference(a,b).getbbox()
def download(id):
 with t.expect_download() as d:click(id)
 return d.value.path().read_text()
def mock():
 t.evaluate("""()=>{window.jobs=[];window.qz={websocket:{isActive:()=>true},printers:{find:async()=>['Zebra DEMO']},configs:{create:n=>n},print:async(p,j)=>jobs.push([p,j[0]])}}""")
def codes(im,expected):
 found=zx.read_barcodes(im)
 assert sorted(x.format.name for x in found)==['Code128','QRCode'],found
 assert all(x.text==expected for x in found),found
mock();click('connection');click('findPrinters');t.select_option('#printerName','Zebra DEMO');click('saveQueue');click('leavePanel')
click('adminBtn');click('launchDesigner');click('dsLibrary');click('dsPortrait')
assert t.inner_text('#dsShape')=='Deitada' and t.inner_text('#dsMedia')=='100 × 60 mm'
turn(180);click('dsUndo');assert t.get_attribute('[data-print-angle="90"]','aria-pressed')=='true'
click('dsRedo');assert t.inner_text('#dsShape')=='Em pé'
# PIL gira em sentido anti-horário. As imagens são comparadas ponto a ponto.
for dpi in [203,300]:
 t.select_option('#dsDpi',str(dpi));turn(0)
 design=image('dsCanvas')
 click('dsView');clean=image('dsCanvas');click('dsEdit')
 for a in [0,90,180,270]:
  turn(a)
  same(image('dsCanvas'),design)
  click('dsLook')
  output=clean.rotate(-a,expand=True)
  same(image('dsCanvas'),output)
  assert t.is_hidden('#dsGuides') and t.is_hidden('#dsRulerX')
  click('dsTest')
  assert not t.is_disabled('#dsDownload')
  proof=design.rotate(-a,expand=True)
  same(image('dsProof'),proof)
  job=download('dsDownload')
  label=reconstruct(job)
  same(label,proof);codes(label,'000123456')
  if a==90:
   click('dsPrint')
   t.wait_for_function('n=>jobs.length===n',arg=1)
   assert t.evaluate('jobs.at(-1)')==['Zebra DEMO',job]
  close();click('dsEdit')
  click('dsSave')
  click('dsPublish');assert t.is_visible('#dsReview'),t.inner_text('#dsNote')
  same(image('dsFinal'),output)
  click('dsApproved');click('dsRelease')
  click('dsExit');click('leavePanel')
  t.select_option('#publishedModel',label='Rastreio vertical')
  t.fill('#bag','000123456');t.fill('#institution','HOSPITAL DE TESTE');t.fill('#sent','2026-03-03')
  t.fill('#qty','3')
  zpl=download('zpl')
  assert '^PQ3,' in zpl
  physical=reconstruct(zpl);same(physical,output);codes(physical,'000123456')
  same(loadImage(t.get_attribute('#paper image','href')),physical)
  assert t.is_visible('#switchView')==bool(a)
  if a:
   click('switchView')
   assert t.locator('#paper svg').get_attribute('viewBox')=='0 0 %s %s'%clean.size
   assert download('zpl')==zpl
   click('turn');assert download('zpl')==zpl
  if a==270:
   click('print');t.wait_for_function('()=>jobs.length===2')
   assert t.evaluate('jobs.at(-1)')==['Zebra DEMO',zpl]
   assert '90° à esquerda' in messages[-1],messages[-1]
   t.reload();mock()
  click('adminBtn');click('launchDesigner');click('dsLibrary')
  data=json.loads(download('libBackup'))
  m=data['models'][0]
  assert m.get('printRotation',0)==a and m['version']==(4 if a else 2)
  assert data['published']==[]
  assert t.evaluate('m=>LabelLibrary.same(m,LabelLibrary.restore([JSON.stringify(m)],[]).merged[0])',m)
  t.click('#dsList .lib-open')
  assert t.get_attribute(f'[data-print-angle="{a}"]','aria-pressed')=='true'
  assert t.input_value('#dsW')=='60' and t.input_value('#dsH')=='100'
  print(dpi,a,physical.size)
# Largura maior que a faixa habitual da aplicação. Avisar sem redimensionar.
t.fill('#dsH','120');t.press('#dsH','Tab')
assert t.is_visible('#dsWide') and '120 mm' in t.inner_text('#dsWide')
turn(0);assert t.is_hidden('#dsWide')
# Colunas não múltiplas de oito, código Data Matrix, telas quadradas e dados inválidos.
for dpi in [203,300]:
 for h in [80,50.3]:
  allz=t.evaluate("""([dpi,h])=>{
   const E=LabelEngine,m=LabelLibrary.examples(dpi)[0],c=document.createElement('canvas');
   m.h=h;
   return [0,90,180,270].map(angle=>{
     E.setRotation(m,angle);
     E.render(c,m,LabelMedia.demoData(m),false);
     return E.zpl(c);
   });
  }""",[dpi,h])
  for i,z in enumerate(allz):
   im=reconstruct(z);same(im,reconstruct(allz[0]).rotate(-90*i,expand=True))
   assert [r.text for r in zx.read_barcodes(im)]==['TESTE']
assert t.evaluate("""()=>{
 const E=LabelEngine,L=LabelLibrary,m=L.examples(203)[2];
 for(const bad of [0,1,360,45,-90,'90',null,undefined]){
  try{L.clean({...m,printRotation:bad});return false}catch{}
 }
 const s=L.examples(203)[0];s.tabs=[{title:'Estoque',ids:s.fields.map(f=>f.id)}];s.version=3;
 const orig=L.clean(s);
 E.setRotation(s,270);
 const restored=L.restore([L.backup([s],[])],[]).merged[0];
 if(restored.printRotation!==270||!restored.tabs||L.same(orig,restored))return false;
 E.setRotation(restored,0);
 return restored.version===3&&L.same(orig,restored);
}""")
assert not errors,errors
print('ORIENTATION OK')
b.close();server.shutdown();p.stop()
