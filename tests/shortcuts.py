# Atalhos do Designer. Dados de teste e armazenamento de uma sessão temporária.
from support import *
t=load()
t.set_default_timeout(5200)
t.on('dialog',lambda d:d.accept())
def click(id):t.click('#'+id)
def key(combo):t.keyboard.press(combo)
def ctrl(k):key('Control+'+k)
def add(typ):t.click('[data-insert='+typ+']')
def layer(i,more=False):
 t.locator(f'#dsLayers [data-index="{i}"]').click(modifiers=['Shift'] if more else [])
def count():return int(t.inner_text('#dsCount'))
def ids():return t.locator('#dsLayers [aria-pressed=true]').evaluate_all("xs=>xs.map(x=>+x.dataset.index)")
def model():
 ctrl('s')
 return t.evaluate("""()=>JSON.parse(localStorage.getItem('hemolabel.designer.v2')).find(m=>m.name===document.querySelector('#dsName').value)""")
def new(name):
 click('dsLibrary');click('dsNew')
 t.fill('#dsName',name);key('Enter')
def notice():return t.inner_text('#dsNote')
def at(selector):return t.evaluate('sel=>document.activeElement.matches(sel)',selector)
click('adminBtn');click('launchDesigner')
new('Atalhos')
ctrl('v');assert 'Ctrl+C' in notice() and count()==0
add('field');ctrl('c');ctrl('v');assert count()==2
key('Delete');ctrl('a');key('Delete');assert count()==0
add('text')
t.fill('#dsText','ABCDE')
key('Home');key('Delete');assert count()==1 and t.input_value('#dsText')=='BCDE'
ctrl('a');ctrl('c');key('End');ctrl('v')
assert t.input_value('#dsText')=='BCDEBCDE' and count()==1
ctrl('a');ctrl('x');assert not t.input_value('#dsText')
ctrl('v');assert t.input_value('#dsText')=='BCDEBCDE'
assert model()['items'][0]['text']=='BCDEBCDE' and at('#dsText')
key('Enter')
ctrl('c');key('F2');assert at('#dsText')
t.fill('#dsText','TEXTO ALTERADO');key('Enter')
ctrl('v')
a=model()['items']
assert len(a)==2 and a[1]['text']=='BCDEBCDE' and a[0]['text']=='TEXTO ALTERADO'
assert a[1]['x']==a[0]['x']+2 and a[1]['y']==a[0]['y']+2
ctrl('v');assert model()['items'][2]['x']==a[0]['x']+4
ctrl('Shift+v');assert model()['items'][3]['x']==a[0]['x']
key('Delete');assert count()==3
key('Backspace');assert count()==3
ctrl('z');assert ids()==[3]
ctrl('Shift+z');assert count()==3
layer(2);ctrl('d');assert count()==4 and ids()==[3]
key('Delete');assert count()==3
# O clique no desenho transfere o foco, inclusive após digitar em uma caixa.
layer(1);key('F2');assert at('#dsText')
box=t.locator('#dsFrame').bounding_box();t.mouse.click(box['x']+12,box['y']+11)
assert ids()==[1] and not at('#dsText')
key('Escape');assert t.is_visible('#studio') and ids()==[]
layer(0);click('dsLock');before=model()
ctrl('c');assert 'bloqueada' in notice()
ctrl('x');key('Delete');assert model()==before
ctrl('a');assert ids()==[2,1]
key('Backspace');assert count()==1
ctrl('z');assert model()==before
layer(2);layer(1,True);ctrl('x');assert count()==1
ctrl('v');assert model()==before and ids()==[2,1]
assert t.locator('#dsLayers [aria-current=true]').get_attribute('data-index')=='1'
ctrl('z');assert count()==1
ctrl('z');assert model()==before
ctrl('y');assert count()==1
ctrl('y');assert model()==before
click('dsClipCopy');click('dsPaste');assert count()==5
click('dsCut');assert count()==3
click('dsPaste');assert count()==5
ctrl('/');assert t.is_visible('#dsKeys')
key('Delete');ctrl('v');assert count()==5
key('Escape');assert not t.is_visible('#dsKeys')
click('dsView');key('Delete');ctrl('x');ctrl('v');assert count()==5
click('dsEdit')
click('dsLibrary');key('Delete');ctrl('v');assert count()==5
t.click('#dsShelf [data-dismiss]')
# Copiar de um modelo a outro durante a mesma sessão. Configurações distintas
# não podem alterar a semântica do campo.
new('Origem');click('dsExtras');t.fill('#exName','Unidade')
t.select_option('#exKind','list');t.fill('#exOptions','Sul | Norte')
t.fill('#exDefault','Norte');t.check('#exReq');click('exApply')
add('field');t.select_option('#dsField',label='Unidade')
add('qr');t.select_option('#dsField',label='Unidade');click('dsEdit')
ctrl('a');ctrl('c');src=model()
new('Destino');ctrl('v');dst=model()
assert src['fields']==dst['fields'] and dst['items'][0]['field']==dst['items'][1]['field']==src['fields'][0]['id']
assert len(dst['items'])==2 and len(dst['fields'])==1
ctrl('z');empty=model();assert not empty['fields'] and not empty['items']
ctrl('y');assert model()==dst
ctrl('v');dst=model();assert len(dst['fields'])==1 and len(dst['items'])==4
new('Conflito');click('dsExtras');t.fill('#exName','Unidade');click('exApply')
other=model();ctrl('v');assert 'configuração' in notice() and model()==other
new('Pequena');t.fill('#dsW','30');key('Enter');ctrl('v')
assert 'não cabe' in notice() and count()==0 and not model()['fields']
# Limites por lote e preservação das vinculações em modelos que usam IDs locais.
assert t.evaluate("""()=>{
 const E=LabelEngine,C=LabelClipboard,m=E.empty(),item=E.item('text',1,2,12,8);
 m.items=[item];const clip=C.capture(m,[0]);item.text='Modificação';m.items=Array(120).fill(item);
 try{C.prepare(m,clip,false,0);return false}catch(e){if(!e.message.includes('120'))throw e}
 m.items=[{...item,x:88,y:70}];
 const edge=C.capture(m,[0]);
 for(let i=0;i<6;i++){
   const result=C.prepare(m,edge,false,i);
   if(result.used||result.items[0].x>90||result.items[0].y>72)return false;
   m.items.push(...result.items);
 }
 m.items=[{...item,type:'image',image:{w:1,h:1,data:'AA=='}}];
 const img=C.capture(m,[0]);m.items=Array(12).fill(m.items[0]);
 try{C.prepare(m,img,false,0);return false}catch(e){if(!e.message.includes('12'))throw e}
 m.fields=[{id:'extra_ab',title:'Setor',type:'text',required:true,initial:'',options:[]}];
 m.items=[{...item,field:'extra_ab',type:'field'}];const field=C.capture(m,[0]);
 m.fields[0].id='extra_cd';const r=C.prepare(m,field,false,0);
 return r.items[0].field==='extra_cd'&&r.fields.length===1;
}""")
click('dsExit');click('launchDesigner');n=count();ctrl('v')
assert count()==n and 'Ctrl+C' in notice() and t.is_disabled('#dsPaste')
click('dsExit');click('leavePanel')
t.fill('#patient','EXEMPLO');ctrl('a');key('Delete')
assert not t.input_value('#patient') and not t.is_visible('#studio')
assert not errors,errors
print('SHORTCUTS OK')
b.close();server.shutdown();p.stop()
