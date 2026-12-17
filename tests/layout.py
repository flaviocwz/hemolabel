# Testes do Designer 3.7 em Chromium com modelos fictícios.
from support import *
t=load()
t.set_default_timeout(3900)
t.on('dialog',lambda d:d.accept())
def click(name): t.click('#'+name)
def layer(i,shift=False):
 t.locator('#dsLayers button[data-index="'+str(i)+'"]').click(modifiers=['Shift'] if shift else [])
def pos(x,y):
 box=t.locator('#dsSheet').bounding_box()
 return box['x']+box['width']*x/100,box['y']+box['height']*y/80
def drag(a,b,key=None,finish=True):
 if key:t.keyboard.down(key)
 t.mouse.move(*pos(*a));t.mouse.down();t.mouse.move(*pos(*b),steps=4)
 if finish:t.mouse.up()
 if key:t.keyboard.up(key)
def save():
 click('dsSave')
 return t.evaluate("JSON.parse(localStorage.getItem('hemolabel.designer.v2'))[0]")['items']
def proof():
 click('dsTest')
 with t.expect_download() as d:click('dsDownload')
 t.keyboard.press('Escape')
 return d.value.path().read_text()
def coords(items):return [(x['x'],x['y']) for x in items]
def nsel():return t.locator('#dsLayers [aria-pressed=true]').count()
def align(which):t.click('[data-align="'+which+'"]')
t.evaluate("""()=>{
 const E=LabelEngine,d=E.empty(),a=E.item;
 Object.assign(d,{name:'Posições',w:100,h:80,items:[
   a('box',8,7,10,8,{fill:true}),a('circle',30,23,15,10),a('box',72,55,16,14),
   a('icon',70,7,9,9,{locked:true})
 ]});
 localStorage.setItem('hemolabel.designer.v2',JSON.stringify([d]));
}""")
click('adminBtn');click('launchDesigner');click('dsLibrary');t.click('#dsList .lib-open')
baseline=proof()
start=save()
assert t.is_visible('#dsRulerX') and t.is_visible('#dsRulerY')
t.mouse.click(*pos(10,9));t.keyboard.down('Shift');t.mouse.click(*pos(35,28));t.keyboard.up('Shift')
assert nsel()==2 and t.is_disabled('[data-distribute=x]')
layer(2,True)
assert nsel()==3
assert proof()==baseline
click('dsView')
assert all(not t.is_visible('#'+el) for el in ['dsRulerX','dsRulerY','dsFrame','dsGuides','dsMany','dsArrange'])
assert not t.locator('#dsMarks span').count()
assert proof()==baseline
click('dsEdit')
# Alinhar ao contorno da seleção. A camada bloqueada não participa.
for code,axis,expected in [('x0',0,[8]*3),('x1',0,[43,40.5,40]),('x2',0,[78,73,72]),('y0',1,[7]*3),('y1',1,[34,33,31]),('y2',1,[61,59,55])]:
 align(code);items=save()
 assert [xy[axis] for xy in coords(items[:3])]==expected,(code,coords(items))
 assert items[3]==start[3]
 click('dsUndo');assert nsel()==3
t.select_option('#dsRef','last');align('x0')
assert coords(save())[:3]==[(72,7),(72,23),(72,55)]
assert t.is_visible('#dsMarks .ds-anchor')
click('dsUndo')
t.select_option('#dsRef','page');align('y2')
assert coords(save())[:3]==[(8,13),(30,29),(72,61)]
click('dsUndo')
t.select_option('#dsRef','selection')
for axis,expected in [('x',(37.5,23)),('y',(30,30))]:
 t.click('[data-distribute='+axis+']');items=save()
 assert coords(items)[1]==expected,(axis,coords(items))
 assert items[0]==start[0] and items[2:]==start[2:]
 click('dsUndo')
assert save()==start
# Mover sem deformar, limitar no rodapé e restaurar posições e seleção.
drag((12,10),(17,14),'Alt')
assert coords(save())[:3]==[(13,11),(35,27),(77,59)]
click('dsUndo');click('dsRedo');assert nsel()==3
t.keyboard.press('Shift+ArrowDown');assert coords(save())[2]==(77,60)
t.keyboard.press('ArrowDown');assert coords(save())[2]==(77,60.1)
t.fill('#dsGY','13');t.press('#dsGY','Tab')
assert coords(save())[2]==(77,61)
t.keyboard.press('Shift+ArrowDown');assert coords(save())[2]==(77,61)
t.keyboard.press('Control+d')
assert len(save())==7 and nsel()==3
t.keyboard.press('Delete');assert len(save())==4
click('dsUndo');assert nsel()==3
click('dsUndo');assert len(save())==4
t.keyboard.press('Escape');assert not nsel() and t.is_visible('#studio')
click('dsMulti');layer(0);layer(1);layer(2);layer(1)
assert nsel()==2
layer(3);assert nsel()==2
click('dsMulti');t.keyboard.press('Control+a');assert nsel()==3
click('dsClear')
# A moldura inclui somente itens inteiros e desbloqueados.
drag((1,1),(75,42));assert nsel()==2,nsel()
drag((99,74),(1,1));assert nsel()==2
drag((99,77),(1,1));assert nsel()==3
layer(0);assert nsel()==1
# Arrastar até perto de uma referência bloqueada. O escape cancela o gesto.
before=save()
x,y=coords(before)[0]
drag((x+3,y+3),(32.7,10.4),finish=False)
assert t.is_visible('#dsGuideY')
t.keyboard.press('Escape');t.mouse.up()
assert save()==before and not t.is_visible('#dsGuideY')
# Com altura 8, o centro do item chega a 0,1 mm do centro da referência de altura 9.
drag((x+3,y+3),(32.7,10.4));assert coords(save())[0][1]==7.5
click('dsUndo')
drag((x+3,y+3),(32.7,10.1));assert coords(save())[0][1]==7
click('dsUndo')
drag((x+3,y+3),(32.7,10.4),'Alt');assert coords(save())[0]==(29.7,7.4)
click('dsUndo')
click('dsGrid');click('dsSnap')
drag((x+3,y+3),(32.7,10.4),finish=False)
assert not t.is_visible('#dsGuideY')
t.mouse.up();assert coords(save())[0]==(29.7,7.4)
click('dsUndo')
zpl_before=proof();click('dsRulers');click('dsPlus')
assert not t.is_visible('#dsRulerX')
click('dsRulers')
assert t.is_visible('#dsRulerY') and zpl_before==proof()
# Com zoom diferente, as mesmas distâncias em mm produzem as mesmas posições.
click('dsGrid');click('dsSnap')
for zoom in [125, 75, 150]:
 click('dsZoom')
 for _ in range(abs(zoom-100)//25):click('dsPlus' if zoom>100 else 'dsMinus')
 t.wait_for_timeout(70)
 assert t.inner_text('#dsZoom')==str(zoom)+'%'
 drag((x+3,y+3),(32.7,10.1),finish=False)
 assert t.is_visible('#dsGuideY'),zoom
 t.mouse.up()
 assert coords(save())[0][1]==7,zoom
 click('dsUndo')
 assert save()==before
assert not errors,errors
print('LAYOUT OK')
b.close();server.shutdown();p.stop()
