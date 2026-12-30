"""Teste isolado do piloto 5.0. QZ simulado, sem acesso à fila do PC."""
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import Popen, PIPE
from playwright.sync_api import sync_playwright
import os,shutil,sys
app=Path(os.environ.get('HL_SOURCE',Path(__file__).resolve().parents[1])).resolve()
shots=os.environ.get('HL_SHOTS')
with TemporaryDirectory() as tmp, sync_playwright() as p:
 cmd=['node','-e',"""const {server,setup}=require('./posto/server').create(process.argv[1]);
 server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/#'+setup));""",tmp]
 server=Popen(cmd,cwd=app,stdout=PIPE,text=True)
 b=p.chromium.launch(executable_path=shutil.which('chromium'))
 t=b.new_page(viewport=dict(width=1440,height=940),locale='pt-BR')
 t.set_default_timeout(3600)
 errors=[]
 t.on('pageerror',lambda e: (errors.append(str(e)),print('PageError',str(e))))
 def txt(s): t.get_by_text(s,exact=False).first.wait_for(state='visible')
 def click(n): t.locator('#'+n).click()
 def submit(id='modalForm'): t.locator('#'+id+' button[type=submit]').click()
 def setval(n,v): t.locator('[name='+n+']').fill(v)
 def chk(n):t.locator('[name="'+n+'"]').check()
 def snap(n):
  if shots:
   t.evaluate("document.getElementById('toast').hidden=true")
   t.wait_for_timeout(180)
   t.screenshot(path=Path(shots)/(n+'50.png'),full_page=True)
 def modal(n):
  if shots:
   t.evaluate("document.getElementById('toast').hidden=true")
   t.wait_for_timeout(180)
   t.locator('#dialog').screenshot(path=Path(shots)/(n+'50.png'))
 admin='Exemplo-Admin-9345'
 temp='Inicial-Treino-001'
 secret='Senha-Treino-517'
 def login(u,pw=secret):
  setval('login',u);setval('password',pw);submit('enter')
 def newuser(login,name,grants):
  click('newPerson');setval('login',login);setval('name',name);setval('next',temp)
  for g in grants:chk('1-'+g)
  if login=='joana':modal('account')
  setval('password',admin);submit();t.locator('#dialog').wait_for(state='hidden')
 def first(u):
  login(u,temp);txt('Trocar a senha');setval('password',temp);setval('next',secret);setval('repeat',secret);submit('enter')
  txt('Entrar no HemoLabel');login(u);txt('Fila de etiquetas')
 def finish(password=secret):
  setval('password',password);submit();t.locator('#dialog').wait_for(state='hidden')
 def mock():
  t.evaluate("""()=>{window.jobs=[];window.qz={websocket:{isActive:()=>true},printers:{find:async()=>['Zebra TESTE']},configs:{create:(q,o)=>({q,o})},print:async(p,j)=>jobs.push(j[0])}}""")
 try:
  t.goto(server.stdout.readline().strip());mock()
  txt('Configurar o posto');snap('setup')
  setval('name','Gestora de Teste');setval('login','gestora');setval('password',admin);setval('repeat',admin);submit('enter')
  txt('Contas individuais')
  click('t1');click('lookup');txt('1 fila(s)');finish(admin)
  newuser('joana','Joana Exemplo',['prepare'])
  newuser('junio','Júnio Exemplo',['release','print','reprint','audit'])
  newuser('carla','Carla Exemplo',['prepare','release','print','reprint','audit','cancel'])
  snap('admin');click('backup');finish(admin);txt('Cópia verificada •')
  click('lock');t.wait_for_timeout(100);t.evaluate("document.getElementById('toast').hidden=true");snap('login')
  first('joana');click('add');click('example');setval('ref','FICHA-0001');setval('institution','Hospital de Teste • Unidade A')
  t.locator("#paper").filter(has_text="RECEPTOR FICTÍCIO").wait_for()
  click('plus');assert t.inner_text('#zoom')=='125%'
  click('zoom');snap('form');submit('create');finish();txt('Registro salvo.')
  assert not t.is_visible('#release') and not t.is_visible('#print')
  click('lock');assert 'FICHA-0001' not in t.inner_text('body')
  first('junio');click('view1');txt('Confirmar liberação');snap('pending')
  click('release');modal('release');finish();txt('Pronta para imprimir')
  click('print');chk('confirmed');modal('print');finish()
  txt('Conferir vias')
  z=t.evaluate('jobs[0]')
  for n in ['Joana Exemplo','Júnio Exemplo']:
   assert ''.join('_%02X'%j for j in n.encode()) in z
  assert z.count('PILOTO - SEM VALIDADE')==1
  assert not t.is_visible('#print')
  click('count');setval('count','1');chk('done');modal('count');finish()
  txt('Pedir outra via');click('reprint');setval('reason','Exercício de reimpressão');chk('confirmed');finish()
  txt('Conferir vias');assert t.evaluate('jobs.length')==2
  click('count');setval('count','1');chk('done');finish();txt('Pedir outra via')
  click('lock');first('carla');click('view1');click('correct');setval('reason','Exemplo de correção');setval('bed','B-02')
  submit('create');finish();txt('Confirmar liberação')
  assert not t.is_visible('#print')
  click('release');finish();txt('Pronta para imprimir')
  t.select_option('#revision','1');txt('Versão anterior');assert not t.is_visible('#print')
  click('return')
  for n in range(2,6):
   click('add');click('example');setval('ref','FICHA-000'+str(n));t.select_option('#model','dual' if n==3 else 'modern')
   submit('create');finish();txt('Confirmar liberação')
   if n in [2,3]:
    click('release');finish();click('print');chk('confirmed');finish();txt('Conferir vias')
    if n==2:
     click('count');setval('count','1');chk('done');finish();txt('Pedir outra via')
    else:assert t.evaluate("jobs[3].split('PILOTO - SEM VALIDADE').length===3")
   click('return')
  txt('Fila de etiquetas');t.wait_for_timeout(200);t.evaluate("document.getElementById('toast').hidden=true");snap('queue')
  click('audit');txt('Histórico de ações');snap('audit')
  click('queue');click('theme');snap('dark');click('theme')
  for w in [1366,1024,768,390,320]:
   t.set_viewport_size(dict(width=w,height=768))
   for n in ['queue','details']:
    if n=='details':click('view5');txt('Confirmar liberação')
    t.wait_for_timeout(120)
    if t.evaluate("document.body.scrollWidth>window.innerWidth+1"): print(t.evaluate("Array.from(document.querySelectorAll('*')).filter(e=>e.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(e=>[e.tagName,e.id,e.className,e.getBoundingClientRect().right])"))
    assert t.evaluate('document.body.scrollWidth<=window.innerWidth+1'),(w,n,t.evaluate('document.body.scrollWidth'))
    if n=='details':click('return');txt('Fila de etiquetas')
  t.evaluate('last=Date.now()-301000;enforce()');txt('Sessão encerrada por inatividade')
  assert 'FICHA-0005' not in t.inner_text('body')
  assert not errors,errors
  print('Sessões, permissões, plantões, autoria, QZ simulado, revisão, auditoria, temas e telas 320–1366 OK')
 except Exception:
  print(t.inner_text('body')[-550:])
  if shots:t.screenshot(path=Path(shots)/'error50.png')
  raise
 finally:
  b.close();server.terminate();server.wait()
