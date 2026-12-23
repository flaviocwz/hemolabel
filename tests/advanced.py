# Novas funções do Designer, com os serviços de impressão desligados.
from support import *
t=load()
t.set_default_timeout(5500)
t.on('dialog',lambda d:d.accept())
def click(id): t.click('#'+id)
def layer(n): t.click('#dsLayers [data-index="'+str(n)+'"]')
def drafts():return t.evaluate("JSON.parse(localStorage.getItem('hemolabel.designer.v2')||'[]')")
def save():
 click('dsSave')
 assert t.inner_text('#dsState')=='Salvo',(t.inner_text('#dsNote'),errors)
 return drafts()[-1]
def insert(name): t.click('[data-insert='+name+']')
click('adminBtn');click('launchDesigner')
click('dsLibrary');click('dsNew')
click('pageOpen');t.select_option('#pagePreset',label='80 × 50');t.fill('#pageMargin','2');click('pageApply')
insert('table');t.fill('[data-prop=rows]','2');t.click('#cellOpen');t.fill('#cellText','PRODUTO');click('cellApply')
t.check('[data-prop=wrap]');t.check('[data-prop=italic]');t.check('[data-prop=underline]')
t.select_option('#typeface','serif')
click('dsAll');t.keyboard.press('Control+g')
assert t.is_disabled('#doGroup') and not t.is_disabled('#unGroup')
t.fill('#groupScale','80');click('scaleApply')
m=save()
assert m['version']==5 and m['safe']==2 and m['items'][0]['rows']==2 and m['items'][0]['w']==52
assert m['items'][1]['fit'] and m['items'][1]['italic'] and m['items'][1]['font']=='serif'
assert len(set(o['group'] for o in m['items']))==1
layer(0);assert t.is_visible('#dsMany')
t.keyboard.press('Control+c');t.keyboard.press('Control+v')
m=save()
assert len(m['items'])==4 and m['items'][0]['group']!=m['items'][2]['group']
t.keyboard.press('Control+Shift+g')
assert t.is_disabled('#unGroup')
click('dsUndo');assert not t.is_disabled('#unGroup')
click('dsUndo');layer(0)
sheet=t.locator('#dsSheet').bounding_box()
x,y=sheet['x']+sheet['width']/2,sheet['y']+sheet['height']/2
t.mouse.click(x,y,button='right');t.click('[data-command=center]')
m=save()
assert m['items'][0]['x']==14
ruler=t.locator('#dsRulerX').bounding_box()
t.mouse.move(x,ruler['y']+5);t.mouse.down();t.mouse.move(x,y,steps=6);t.mouse.up()
assert t.locator('#customGuides b').count()==1,errors
m=save();assert m['guides'][0]['axis']=='y'
click('dsView');assert t.locator('#customGuides b').count()==0
click('dsEdit')
guide=t.locator('#customGuides b').bounding_box()
t.mouse.move(x,guide['y']+3);t.mouse.down();t.mouse.move(x,sheet['y']-6,steps=6);t.mouse.up()
assert t.locator('#customGuides b').count()==0
click('dsUndo');assert t.locator('#customGuides b').count()==1
click('dsClear');insert('icon');t.select_option('#dsIcon',label='Caixa')
t.check('#ratioLock');t.fill('[data-prop=w]','12');t.press('[data-prop=w]','Tab')
assert t.input_value('[data-prop=h]')=='12'
print('Grupos, escala, guias, estilos, tabela e contexto OK')
click('zplOpen');click('zplExample')
assert not t.is_disabled('#zplAccept'),t.inner_text('#zplReport')
t.fill('#zplInput','^XA^FO0,0^XX^FS^XZ');click('zplReview')
assert '^XX' in t.inner_text('#zplReport') and t.is_disabled('#zplAccept')
click('zplExample');click('zplAccept');m=save()
assert m['name']=='Importação ZPL' and len(m['items'])==5 and m['items'][-1]['type']=='barcode'
assert not t.inner_text('#dsIssue'),t.inner_text('#dsIssue')
assert t.evaluate("""()=>{const E=LabelEngine,m=JSON.parse(localStorage.getItem('hemolabel.designer.v2'))[0];
 for(const d of [203,300])for(const r of [0,90,180,270]){
 m.dpi=d;E.setRotation(m,r);const copy=E.parse(JSON.stringify(m));
 if(copy.version!==5||copy.safe!==2||copy.guides.length!==1||!copy.items[0].group)return false;
 const c=document.createElement('canvas');E.render(c,copy,{},false);
 if(E.blank(c)||!E.zpl(c).includes('^GFA'))return false;
 }return true}""")
assert not errors,errors
print('ZPL filtrado e formato 5 nas quatro posições e resoluções OK')
b.close();p.stop();server.shutdown()
