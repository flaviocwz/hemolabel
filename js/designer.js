// Designer offline. O documento contém vínculos por identificador, nunca valores do formulário.
window.mountDesigner = function mountDesigner(app) {
  'use strict';
  const L=window.LabelLibrary, E=window.LabelEngine, M=window.LabelMedia, {clamp,round}=E;
  const $=id=>document.getElementById(id), all=q=>document.querySelectorAll(q);
  const root=$('studio'), sheet=$('dsSheet'), stage=$('dsStage'), frame=$('dsFrame');
  const G=window.LabelLayout,rulers=window.mountRulers(sheet,stage);
  const key='hemolabel.designer.v2';
  const draftRaw=()=>localStorage.getItem(key)??localStorage.getItem('hemolabel.designer.v1');
  const live=name=>app.pub.list().find(m=>m.name.toLowerCase()===name.toLowerCase());
  function dataFor(sample){
    if(sample)return M.demoData(doc);
    return {...Object.fromEntries(doc.fields.map(f=>[f.id,f.initial])),...app.values()};
  }
  const serialize=()=>JSON.stringify(doc);
  let doc, titles, pick=-1, undo=[], redo=[], drag, lastSaved, storedRaw;
  let zoom=100, grid=true, preview=false, interrupted=false, timer;
  let selected=[],multi=false,guides=true,showRulers=true;
  const current=()=>doc.items[pick];
  const members=()=>selected.map(i=>doc.items[i]);
  const capture=()=>({data:serialize(),ids:[...selected]});
  function choose(ids){
    selected=[...new Set(ids)].filter(i=>doc.items[i]);
    if(selected.length>1)selected=selected.filter(i=>!doc.items[i].locked);
    pick=selected.at(-1)??-1;
  }
  function toggle(i){
    if(doc.items[i].locked)return message('Essa camada está bloqueada. Desative Vários e abra a camada para desbloquear.');
    choose(selected.includes(i)?selected.filter(k=>k!==i):[...selected,i]);
  }
  const additive=e=>multi||e.shiftKey||e.ctrlKey||e.metaKey;
  function restore(record){
    doc=JSON.parse(record.data);choose(record.ids);
  }
  const dirty=()=>doc && lastSaved!==serialize();
  const editable=()=>current()&&!current().locked&&!preview;
  const height=()=>doc.h-E.margin;
  const modalOpen=()=>document.querySelector('.ds-modal[open]');
  const nameOf=el=>M.isCode(el)?E.names[el.type]+' · '+(el.fixed?'Fixo':titles[el.field]):el.type==='text'?el.text||'Texto vazio':el.type==='field'?titles[el.field]:el.type==='icon'?el.icon:E.names[el.type];
  function message(msg){
    clearTimeout(timer);
    $('dsNote').hidden=false;$('dsNote').textContent=msg;
    timer=setTimeout(()=>$('dsNote').hidden=true,4000);
  }
  function remember(before){
    if(before.data===serialize())return;
    undo.push(before);
    if(undo.length>70)undo.shift();
    redo=[];
  }
  function change(fn){
    const before=capture();
    fn();remember(before);paint();
  }
  function history(from,to){
    if(!from.length||drag)return;
    to.push(capture());restore(from.pop());
    preview=false;paint();
  }
  function updateStatus(){
    $('dsUndo').disabled=!undo.length;
    $('dsRedo').disabled=!redo.length;
    $('dsState').textContent=dirty()?'Não salvo':interrupted?'Exemplo':'Salvo';
  }
  function fit(){
    if(!root.open||!doc)return;
    rulers.update(doc,showRulers&&!preview);
    const scale=Math.max(.1,Math.min((stage.clientWidth-56)/doc.w,(stage.clientHeight-70)/doc.h))*zoom/100;
    sheet.style.width=doc.w*scale+'px';sheet.style.height=doc.h*scale+'px';
    $('dsGuides').style.backgroundSize=(scale*5)+'px '+(scale*5)+'px';
    $('dsSize').textContent=doc.w+' × '+doc.h+' mm  ·  '+doc.dpi+' DPI';
    $('dsZoom').textContent=zoom+'%';
    $('dsMinus').disabled=zoom<=50;$('dsPlus').disabled=zoom>=300;
  }
  new ResizeObserver(fit).observe(stage);
  for(const [side,x,y] of [['nw',0,0],['n',50,0],['ne',100,0],['e',100,50],['se',100,100],['s',50,100],['sw',0,100],['w',0,50]]){
    const handle=document.createElement('span');
    handle.dataset.handle=side;
    handle.style.cssText='left:'+x+'%;top:'+y+'%;cursor:'+side+'-resize';
    frame.append(handle);
  }
  function rectangle(node,r){
    Object.assign(node.style,{left:r.x/doc.w*100+'%',top:r.y/doc.h*100+'%',width:r.w/doc.w*100+'%',height:r.h/doc.h*100+'%'});
  }
  function marks(){
    const area=$('dsMarks');
    area.replaceChildren();
    if(preview||selected.length<2)return;
    function mark(r,cls){
      const n=document.createElement('span');
      n.className=cls;rectangle(n,r);area.append(n);
    }
    mark(G.bounds(members()),'ds-outer');
    for(const i of selected)mark(doc.items[i],i===pick&&$('dsRef').value==='last'?'ds-anchor':'');
  }
  function draw(){
    const issues=E.render($('dsCanvas'),doc,dataFor($('dsSource').value!=='form'));
    const issue=$('dsIssue');
    if(!drag)issue.hidden=!issues.length;
    if(!drag)issue.textContent=issues.length?issues.length+' aviso(s) · '+issues.slice(0,2).map(it=>nameOf(doc.items[it.i]).slice(0,35)+' ('+it.msg+')').join(' · '):'';
    const el=current();
    marks();frame.hidden=preview||!el||selected.length>1;
    if(el){
      Object.assign(frame.style,{left:el.x/doc.w*100+'%',top:el.y/doc.h*100+'%',width:el.w/doc.w*100+'%',height:el.h/doc.h*100+'%',
        outlineColor:el.locked?'#8d99a7':issues.some(it=>it.i===pick)?'#cf6415':'#1468ed',
        pointerEvents:el.locked?'none':'auto'});
      frame.querySelectorAll('span').forEach(h=>h.hidden=el.locked);
    }
    $('dsGuides').hidden=preview||!grid;
    fit();updateStatus();
  }
  function inspector(){
    const el=current();
    $('dsName').value=doc.name;
    $('dsW').value=doc.w;$('dsH').value=doc.h;$('dsDpi').value=doc.dpi;
    const many=selected.length>1;
    $('dsMany').hidden=$('dsBatch').hidden=!many||preview;
    $('dsProps').hidden=!el||preview||many;
    $('dsArrange').hidden=!editable();
    if($('dsArrange').dataset.many!==String(many)){
      $('dsArrange').open=many;
      $('dsArrange').dataset.many=String(many);
    }
    $('dsReference').hidden=$('dsSpace').hidden=!many;
    $('dsArrange').querySelector('summary').textContent=many?'Alinhar e distribuir':'Posicionar na etiqueta';
    const mode=many?$('dsRef').value:'page';
    $('dsRefHelp').textContent=mode==='page'?(many?'Move o conjunto sem alterar a distância entre os itens. ':'')+'Os últimos 5 mm ficam livres.':
      mode==='last'?'Referência em verde · '+nameOf(current()):'Usa os limites dos itens selecionados.';
    if(many){
      const box=G.bounds(members());
      $('dsN').textContent=selected.length+' selecionados';
      $('dsBounds').textContent='Tamanho do conjunto · '+box.w+' × '+box.h+' mm';
      $('dsGX').value=box.x;$('dsGY').value=box.y;
      $('dsGX').max=round(doc.w-box.w);$('dsGY').max=round(height()-box.h);
      $('dsGapHelp').textContent=selected.length<3?'Escolha pelo menos três itens.':'Os dois itens das extremidades ficam parados.';
      all('[data-distribute]').forEach(btn=>btn.disabled=selected.length<3);
    }
    $('dsEmpty').hidden=!!el&&!preview;
    $('dsEmpty').textContent=preview?'Confira a amostra. Clique em Desenho para continuar editando.':'Selecione uma camada ou insira um elemento.';
    if(!el||many)return;
    $('dsType').textContent=E.names[el.type];
    $('dsLock').textContent=el.locked?'Desbloquear':'Bloquear';
    $('dsLocked').hidden=!el.locked;$('dsEditables').hidden=el.locked;
    $('dsFront').disabled=pick===doc.items.length-1;
    $('dsBack').disabled=pick===0;
    all('#studio [data-for]').forEach(n=>n.hidden=!n.dataset.for.split(' ').includes(el.type));
    if(M.isCode(el)){
      $('dsField').parentElement.hidden=el.fixed;
      $('dsText').parentElement.hidden=!el.fixed;
    }
    all('#studio [data-prop]').forEach(input=>{
      const v=el[input.dataset.prop];
      if(input.type==='checkbox')input.checked=v;
      else if(input.value!==String(v))input.value=v;
    });
  }
  function layers(){
    const list=$('dsLayers');
    const scroll=list.scrollTop;
    list.replaceChildren();$('dsCount').textContent=doc.items.length;
    doc.items.forEach((el,i)=>{
      const btn=document.createElement('button');
      btn.append(document.querySelector('[data-insert="'+el.type+'"] svg').cloneNode(true),document.createTextNode((el.locked?'🔒 ':'')+nameOf(el)));
      btn.title=nameOf(el);btn.dataset.index=i;
      btn.setAttribute('aria-current',pick===i&&!preview);
      btn.setAttribute('aria-pressed',selected.includes(i)&&!preview);
      btn.classList.toggle('ds-key',i===pick&&selected.length>1&&$('dsRef').value==='last'&&!preview);
      btn.onclick=e=>{
        if(drag)return;
        if(!preview&&additive(e))toggle(i);else choose([i]);
        preview=false;paint();
        if(e.detail===0)list.querySelector('[data-index="'+i+'"]')?.focus();
      };
      list.prepend(btn);
    });
    list.scrollTop=scroll;
  }
  function paint(scroll=false){
    if(!doc)return;
    const next={...app.fields(),...Object.fromEntries(doc.fields.map(f=>[f.id,f.title]))};
    if(JSON.stringify(titles)!==JSON.stringify(next)){
      titles=next;
      $('dsField').replaceChildren(...Object.entries(titles).map(([id,name])=>new Option(name,id)));
    }
    $('dsEdit').setAttribute('aria-pressed',!preview);
    $('dsView').setAttribute('aria-pressed',preview);
    $('dsGrid').setAttribute('aria-pressed',grid&&!preview);
    $('dsSnap').setAttribute('aria-pressed',guides&&!preview);
    $('dsRulers').setAttribute('aria-pressed',showRulers&&!preview);
    $('dsMulti').setAttribute('aria-pressed',multi&&!preview);
    for(const id of ['dsGrid','dsSnap','dsRulers','dsMulti','dsAll'])$(id).disabled=preview;
    sheet.style.cursor=preview?'default':'crosshair';
    draw();inspector();layers();
    if(scroll)$('dsLayers').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
  }
  function position(el,x,y){
    el.x=round(clamp(x,0,doc.w-el.w));
    el.y=round(clamp(y,0,height()-el.h));
  }
  function insert(type,copy,image){
    if(type==='image'&&doc.items.filter(i=>i.type==='image').length>=12)return message('Limite de 12 imagens por modelo.');
    if(doc.items.length>=120)return message('Limite de 120 elementos por modelo.');
    const [w,h]={text:[36,7],field:[58,8],icon:[9,9],circle:[14,14],box:[32,14],line:[38,.5],barcode:[54,12],qr:[21,21],matrix:[21,21],image:[28,18]}[type];
    const el=copy?{...copy}:E.item(type,0,0,Math.min(w,doc.w-2),Math.min(h,height()-2));
    if(!copy&&M.isCode(el))Object.assign(el,{fixed:false,field:'bag',text:'000123456'});
    if(!copy&&type==='image')el.image=image;
    if(!copy&&type==='field')el.field=$('dsField').options[0].value;
    position(el,copy?el.x+2:(doc.w-el.w)/2,copy?el.y+2:(height()-el.h)/2);
    preview=false;
    change(()=>choose([doc.items.push(el)-1]));
    $('dsLayers').scrollTop=0;
    if(type==='text')$('dsText').select();
    else if(type==='field')$('dsField').focus();
  }
  all('[data-insert]').forEach(btn=>btn.onclick=()=>btn.dataset.insert==='image'?$('dsImage').click():insert(btn.dataset.insert));
  $('dsImage').onchange=async e=>{
    const file=e.target.files[0],target=doc;e.target.value='';if(!file)return;
    try{
      const image=await M.loadImage(file);
      if(doc===target&&doc)insert('image',null,image);
    }catch(e){message(e.name==='Error'?e.message:'Imagem ilegível. Tente um arquivo PNG.')}
  };
  function fieldType(){
    $('exOptions').parentElement.hidden=$('exKind').value!=='list';
    $('exDefault').parentElement.hidden=$('exKind').value==='date';
  }
  function editField(){
    const f=doc.fields.find(f=>f.id===$('exPick').value);
    $('exName').value=f?.title||'';$('exKind').value=f?.type||'text';
    $('exDefault').value=f?.initial||'';$('exReq').checked=!!f?.required;
    $('exOptions').value=f?.options.join(' | ')||'';
    $('exRemove').hidden=!f;fieldType();
  }
  $('dsExtras').onclick=()=>{
    $('exPick').replaceChildren(new Option('+ Novo campo',''),...doc.fields.map(f=>new Option(f.title,f.id)));
    editField();$('dsManage').showModal();$('exName').focus();
  };
  $('exPick').onchange=editField;$('exKind').onchange=fieldType;
  $('exRemove').onclick=()=>{
    const id=$('exPick').value;
    if(doc.items.some(el=>M.binding(el)&&el.field===id))return alert('Primeiro remova os vínculos deste campo nas camadas.');
    if(!confirm('Excluir este campo do modelo?'))return;
    change(()=>{
      doc.fields=doc.fields.filter(f=>f.id!==id);
      for(const el of doc.items)if(el.field===id)el.field='bag';
    });
    $('dsManage').close();
  };
  $('exApply').onclick=()=>{
    const id=$('exPick').value||'extra_'+Date.now().toString(36);
    const type=$('exKind').value,title=$('exName').value.trim();
    const initial=type==='date'?'':$('exDefault').value.trim();
    const options=type==='list'?[...new Set($('exOptions').value.split('|').map(s=>s.trim()).filter(Boolean))]:[];
    if(!title)return alert('Informe o nome do campo.');
    if(Object.values(app.fields()).some(t=>t.toLowerCase()===title.toLowerCase()))return alert('Já existe um campo com esse nome no formulário.');
    if(type==='list'&&(!options.length||initial&&!options.includes(initial)))return alert('Informe as opções. O valor inicial deve estar na lista ou ficar em branco.');
    try{
      const items=doc.fields.slice(),idx=items.findIndex(f=>f.id===id);
      items[idx<0?items.length:idx]={id,title,type,required:$('exReq').checked,initial,options};
      const fields=M.sanitizeFields(items);
      change(()=>doc.fields=fields);
      $('dsManage').close();
      message('Campo salvo. Clique em Campo ou em um código e vincule a “'+title+'”.');
    }catch(e){alert(e.message)}
  };
  $('dsEdit').onclick=()=>{preview=false;paint()};
  $('dsView').onclick=()=>{preview=true;paint()};
  $('dsSource').onchange=draw;
  $('dsGrid').onclick=()=>{grid=!grid;paint()};
  $('dsSnap').onclick=()=>{guides=!guides;paint()};
  $('dsRulers').onclick=()=>{showRulers=!showRulers;paint()};
  $('dsMulti').onclick=()=>{multi=!multi;paint()};
  $('dsAll').onclick=()=>{
    choose(doc.items.flatMap((el,i)=>el.locked?[]:[i]));
    if(!selected.length)message('Não há itens desbloqueados.');
    paint();
  };
  $('dsClear').onclick=()=>{choose([]);multi=false;paint()};
  $('dsRef').onchange=()=>paint();
  function applyPositions(positions){
    const items=members();
    positions.forEach((pos,i)=>Object.assign(items[i],pos));
  }
  function arrange(fn){
    if(!editable()||drag)return;
    try{const result=fn();change(()=>applyPositions(result))}
    catch(e){message(e.message)}
  }
  all('[data-align]').forEach(btn=>btn.onclick=()=>{
    const [axis,index]=btn.dataset.align;
    arrange(()=>G.align(members(),G.area(doc),selected.length>1?$('dsRef').value:'page',axis,Number(index)/2));
  });
  all('[data-distribute]').forEach(btn=>btn.onclick=()=>arrange(()=>G.distribute(members(),btn.dataset.distribute)));
  for(const [id,axis] of [['dsGX','x'],['dsGY','y']]){
    $(id).onchange=e=>{
      if(!e.target.checkValidity()||!e.target.value){
        inspector();message('Confira a posição do conjunto dentro da área útil.');return;
      }
      const delta=Number(e.target.value)-G.bounds(members())[axis];
      arrange(()=>G.move(members(),G.area(doc),axis==='x'?delta:0,axis==='y'?delta:0));
    };
  }
  $('dsUndo').onclick=()=>history(undo,redo);
  $('dsRedo').onclick=()=>history(redo,undo);
  $('dsZoom').onclick=()=>{zoom=100;fit()};
  $('dsMinus').onclick=()=>{zoom-=25;fit()};
  $('dsPlus').onclick=()=>{zoom+=25;fit()};
  $('dsName').oninput=e=>{doc.name=e.target.value;updateStatus()};
  $('dsDpi').onchange=e=>change(()=>doc.dpi=Number(e.target.value));
  for(const [id,k] of [['dsW','w'],['dsH','h']]){
    $(id).onchange=e=>{
      const v=Number(e.target.value);
      if(!e.target.checkValidity()||v<20||doc.items.some(el=>(k==='w'?el.x+el.w:el.y+el.h+E.margin)>v+.0001)){
        inspector();message('Medida fora dos limites ou com elementos de fora. Mova-os ou comece em branco.');
      }else change(()=>doc[k]=v);
    };
  }
  all('#studio [data-prop]').forEach(ctrl=>{
    const k=ctrl.dataset.prop;
    function assign(){
      if(!editable())return;
      const el=current();
      let v=ctrl.type==='checkbox'?ctrl.checked:ctrl.value;
      if(ctrl.type==='number'){
        if(!ctrl.checkValidity()||v===''){inspector();message('Confira o número informado.');return}
        v=round(+v);
        if(k==='w')v=Math.min(v,round(doc.w-el.x));
        if(k==='h')v=Math.min(v,round(height()-el.y));
      }
      change(()=>{el[k]=v;position(el,el.x,el.y)});
    }
    if(k==='text')ctrl.oninput=assign;
    else ctrl.onchange=assign;
  });
  $('dsLock').onclick=()=>change(()=>current().locked=!current().locked);
  function duplicate(){
    if(!editable()||drag)return;
    if(selected.length===1)return insert(current().type,current());
    const items=members();
    if(doc.items.length+items.length>120||[...doc.items,...items].filter(i=>i.type==='image').length>12)
      return message('A cópia ultrapassaria o limite de 120 elementos ou 12 imagens.');
    const b=G.bounds(items);
    const pos=G.move(items,G.area(doc),b.x+b.w+2>doc.w?-2:2,b.y+b.h+2>height()?-2:2);
    const order=[...selected].sort((a,b)=>a-b),first=doc.items.length;
    change(()=>{
      for(const index of order)doc.items.push({...doc.items[index],...pos[selected.indexOf(index)]});
      choose(selected.map(i=>first+order.indexOf(i)));
    });
  }
  function remove(){
    if(!editable()||drag)return;
    change(()=>{doc.items=doc.items.filter((_,i)=>!selected.includes(i));choose([])});
  }
  $('dsCopy').onclick=$('dsDuplicate').onclick=duplicate;
  $('dsDelete').onclick=$('dsRemove').onclick=remove;
  $('dsCenter').onclick=()=>change(()=>position(current(),(doc.w-current().w)/2,current().y));
  function shiftLayer(delta){
    change(()=>{const el=doc.items.splice(pick,1)[0];const dest=pick+delta;doc.items.splice(dest,0,el);choose([dest])});
  }
  $('dsFront').onclick=()=>shiftLayer(1);
  $('dsBack').onclick=()=>shiftLayer(-1);
  $('dsRotate').onclick=()=>{
    const el=current();
    if(el.h>doc.w||el.w>height())return message('O elemento não cabe girado. Reduza o tamanho.');
    change(()=>{
      const x=el.x+(el.w-el.h)/2,y=el.y+(el.h-el.w)/2;
      [el.w,el.h]=[el.h,el.w];el.angle=(el.angle+90)%360;position(el,x,y);
    });
  };
  function point(e){
    const r=sheet.getBoundingClientRect();
    return [(e.clientX-r.left)*doc.w/r.width,(e.clientY-r.top)*doc.h/r.height];
  }
  function line(axis,value){
    const horizontal=axis==='y',el=$(horizontal?'dsGuideY':'dsGuideX');
    el.hidden=value==null;
    if(!el.hidden){
      el.style[horizontal?'top':'left']=value/(horizontal?doc.h:doc.w)*100+'%';
      el.dataset.mm=round(value)+' mm';
    }
  }
  function clearLines(){line('x');line('y');$('dsMarquee').hidden=true}
  function hit(x,y){
    return doc.items.findLastIndex(el=>{
      if(el.locked||x<el.x||y<el.y||x>el.x+el.w||y>el.y+el.h)return false;
      if(el.type==='box'&&!el.fill){
        const border=Math.max(1,el.stroke);
        return Math.min(x-el.x,y-el.y,el.x+el.w-x,el.y+el.h-y)<=border;
      }
      return true;
    });
  }
  sheet.onpointerdown=e=>{
    if(e.button!==0||preview||drag||!e.isPrimary)return;
    e.preventDefault();
    document.activeElement?.blur();
    const [x,y]=point(e),handle=e.target.dataset.handle;
    const add=additive(e);
    const index=frame.contains(e.target)&&!add?pick:hit(x,y);
    const oldIds=[...selected];
    let action='move';
    if(handle)action='resize';
    else if(index<0)action='box';
    else if(add&&(!multi||e.shiftKey||e.ctrlKey||e.metaKey||!selected.includes(index))){
      toggle(index);paint(true);return;
    }else if(!selected.includes(index))choose([index]);
    if(action==='box'&&!add)choose([]);
    if(action!=='box'&&!editable())return;
    const orig=members().map(el=>({...el}));
    drag={x,y,id:e.pointerId,handle,action,index,oldIds,add,before:capture(),orig,
      box:orig.length?G.bounds(orig):null,stops:guides?G.targets(doc,selected):null,
      startX:e.clientX,startY:e.clientY,scale:sheet.getBoundingClientRect().width/doc.w,moved:false};
    sheet.setPointerCapture(e.pointerId);
    paint(true);
  };
  function moveDrag(dx,dy,free){
    const b=drag.box;
    const destination={};
    for(const [a,v,size,max] of [['x',dx,'w',doc.w],['y',dy,'h',height()]]){
      if(Math.abs(v)<.001){destination[a]=0;line(a);continue}
      const result=G.snap(b[a]+v,b[size],0,max-b[size],drag.stops?.[a],drag.scale,grid,free);
      line(a,result.guide);destination[a]=result.pos-b[a];
    }
    applyPositions(G.move(drag.orig,G.area(doc),destination.x,destination.y));
  }
  function resizeDrag(dx,dy,free){
    const old=drag.orig[0],el=current(),side=drag.handle;
    for(const [a,v,size,max,lo,hi] of [['x',dx,'w',doc.w,'w','e'],['y',dy,'h',height(),'n','s']]){
      const begin=side.includes(lo);
      if(!begin&&!side.includes(hi))continue;
      const end=round(old[a]+old[size]);
      if(Math.abs(v)<.001){el[a]=old[a];el[size]=old[size];line(a);continue}
      const result=G.snap((begin?old[a]:end)+v,0,begin?0:old[a]+.3,begin?end-.3:max,
        drag.stops?.[a],drag.scale,grid,free);
      line(a,result.guide);
      el[a]=begin?result.pos:old[a];
      el[size]=round(begin?end-el[a]:result.pos-el[a]);
    }
  }
  function movePointer(e){
    if(!doc||preview)return;
    const [x,y]=point(e);rulers.cursor([x,y]);
    if(!drag||e.pointerId!==drag.id){
      if(!drag)sheet.style.cursor=hit(x,y)>=0?'move':'crosshair';
      return;
    }
    if(!drag.moved&&Math.hypot(e.clientX-drag.startX,e.clientY-drag.startY)<2)return;
    drag.moved=true;
    if(drag.action==='box'){
      const r={x:Math.min(x,drag.x),y:Math.min(y,drag.y),w:Math.abs(x-drag.x),h:Math.abs(y-drag.y)};
      rectangle($('dsMarquee'),r);$('dsMarquee').hidden=false;
      const inside=G.enclosed(doc.items,r);
      choose(drag.add?[...drag.oldIds,...inside]:inside);
      marks();frame.hidden=true;
      return;
    }
    if(drag.action==='resize')resizeDrag(x-drag.x,y-drag.y,e.altKey);
    else moveDrag(x-drag.x,y-drag.y,e.altKey);
    draw();inspector();
  }
  function finish(save){
    if(!drag)return;
    const state=drag;drag=null;
    if(sheet.hasPointerCapture(state.id))sheet.releasePointerCapture(state.id);
    clearLines();
    if(!save){restore(state.before);choose(state.oldIds)}
    else if(state.action!=='box'){
      if(!state.moved&&state.action==='move'){
        if(state.add&&state.oldIds.includes(state.index))toggle(state.index);
        else choose([state.index]);
      }
      remember(state.before);
    }
    paint(true);
  }
  sheet.onpointermove=movePointer;
  sheet.onpointerleave=()=>rulers.cursor(null);
  sheet.onpointerup=e=>{if(drag?.id===e.pointerId){movePointer(e);finish(true)}};
  sheet.onlostpointercapture=sheet.onpointercancel=e=>{if(drag?.id===e.pointerId)finish(false)};
  window.addEventListener('blur',()=>{if(drag)finish(false)});
  // Botões de histórico podem perder o foco quando ficam desativados.
  // Após arrastar na folha, o navegador também pode transferir o foco ao body.
  document.addEventListener('keydown',e=>{
    if(!root.open||modalOpen()||(!root.contains(e.target)&&e.target!==document.body))return;
    if(e.key==='Escape'&&drag){e.preventDefault();finish(false);return}
    if(drag||e.target.matches('input,select,textarea'))return;
    const k=e.key.toLowerCase(),delta=e.shiftKey?1:.1;
    if(e.ctrlKey||e.metaKey){
      const id={z:e.shiftKey?'dsRedo':'dsUndo',y:'dsRedo',d:'dsCopy',s:'dsSave',a:'dsAll'}[k];
      if(id){e.preventDefault();$(id).click()}
    }else if(editable()){
      if(k==='delete'){e.preventDefault();remove();return}
      const dir={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k];
      if(dir){e.preventDefault();arrange(()=>G.move(members(),G.area(doc),delta*dir[0],delta*dir[1]))}
    }
  });
  // Biblioteca local separada das configurações e do cadastro de profissionais.
  function read(){
    const raw=draftRaw();
    const list=JSON.parse(raw||'[]');
    if(!Array.isArray(list))throw Error('Biblioteca inválida.');
    return {raw,list:list.map(L.parse)};
  }
  function write(list,raw){
    if(draftRaw()!==raw)throw Error('Modelos alterados em outra aba. Reabra a lista antes de salvar.');
    const next=JSON.stringify(list);
    localStorage.setItem(key,next);
    if(localStorage.getItem(key)!==next)throw Error('Gravação não confirmada.');
    storedRaw=next;
  }
  function storageError(e){
    return e.name==='Error'?e.message:'Não foi possível acessar os modelos locais. Exporte o desenho para manter uma cópia.';
  }
  function download(name,type,content){
    const url=URL.createObjectURL(new Blob([content],{type}));
    const a=document.createElement('a');a.href=url;a.download=name;
    a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
  }
  const mayDiscard=()=>!dirty()||confirm('Descartar as alterações não salvas e abrir outro modelo?');
  function load(model,example=false,imported=false){
    clearTimeout(timer);$('dsNote').hidden=true;
    doc=model;choose([doc.items.findIndex(el=>el.type==='field')]);multi=false;
    $('dsRef').value='selection';$('dsArrange').open=false;clearLines();rulers.cursor(null);
    interrupted=example;undo=[];redo=[];preview=false;zoom=100;
    lastSaved=imported?'':serialize();
    $('dsShelf').close();$('dsSource').value='demo';paint(true);
  }
  $('dsSave').onclick=()=>{
    doc.name=doc.name.trim();$('dsName').value=doc.name;
    if(!doc.name){$('dsName').focus();return message('Dê um nome ao modelo antes de salvar.')}
    try{
      const model=E.parse(serialize());
      const {list,raw}=read();
      if(storedRaw!==raw)throw Error('A biblioteca mudou. Clique em Modelos e confira os nomes antes de salvar.');
      const idx=list.findIndex(m=>m.name.toLowerCase()===doc.name.toLowerCase());
      if(idx>=0){
        if(!confirm('Substituir o modelo “'+list[idx].name+'”?'))return;
        if(list[idx].catalog)model.catalog=list[idx].catalog;
        list[idx]=model;
      }else list.push(model);
      write(list,raw);lastSaved=serialize();interrupted=false;updateStatus();
      message('Modelo salvo na biblioteca. Para disponibilizar essa versão, clique em Publicar.');
    }catch(e){message(storageError(e))}
  };
  window.setupGallery({
    read,write,download,storageError,pub:app.pub,dpi:app.dpi,
    track:raw=>{storedRaw=raw},
    open:(model,example)=>{if(mayDiscard())load(L.clean(model),example)},
    deleted:name=>{if(doc&&L.key(doc.name)===L.key(name)){lastSaved='';updateStatus()}},
    fresh:()=>{if(mayDiscard())load({...E.empty(),dpi:app.dpi()},false,true)},
    codes:()=>{
    const a=E.item;
    return {...E.empty(),name:'Rastreio • Exemplo',w:90,h:55,dpi:app.dpi(),items:[
      a('box',3,3,84,9,{fill:true}),a('icon',5,4,6.5,6.5,{white:true}),
      a('text',14,4,48,7,{text:'IDENTIFICAÇÃO',white:true,size:4.5}),
      a('text',62,4,22,7,{text:'HEMOSE',white:true,size:3.5,align:'right'}),
      a('text',5,14,52,5,{text:'NÚMERO DA BOLSA',size:3}),
      a('field',5,19,53,9,{field:'bag',size:6}),
      a('barcode',3,30,54,14,{field:'bag',fixed:false,text:'000123456'}),
      a('line',59,15,.3,30),a('qr',61,16,26,26,{field:'bag',fixed:false,text:'000123456'})
    ]};
    }
  });
  $('dsPublish').onclick=()=>{
    try{
      if(dirty()||interrupted)throw Error('Salve o modelo antes de publicar.');
      const m=E.parse(serialize());
      const checkDraft=()=>{
        const draft=read().list.find(d=>d.name===m.name);
        if(!draft||!L.same(draft,m))throw Error('Reabra ou salve o desenho antes de publicar.');
        app.pub.check(m);
      };
      checkDraft();
      const issues=E.render($('dsFinal'),m,M.demoData(m),false);
      if(issues.length)throw Error('Corrija o desenho antes de publicar. '+issues[0].msg+'.');
      if(E.blank($('dsFinal')))throw Error('O desenho ficou totalmente branco. Confira cores e imagens.');
      const old=live(m.name);
      $('dsSummary').textContent=m.name+' · '+m.w+' × '+m.h+' mm · '+m.dpi+' DPI.'+(old?' A versão publicada anteriormente será substituída.':'');
      $('dsApproved').checked=false;$('dsRelease').disabled=true;
      $('dsApproved').onchange=()=>$('dsRelease').disabled=!$('dsApproved').checked;
      $('dsRelease').onclick=()=>{
        if(!$('dsApproved').checked)return;
        try{
          checkDraft();app.pub.update(m,old);$('dsReview').close();
          message('Publicado. No formulário, escolha a etiqueta em Meus modelos.');
        }catch(e){alert(storageError(e))}
      };
      $('dsReview').showModal();
    }catch(e){message(storageError(e))}
  };
  $('dsGuide').onclick=()=>$('dsHelp').showModal();
  $('dsExport').onclick=()=>{
    try{download('HemoLabel-modelo.json','application/json',JSON.stringify(E.parse(serialize()),null,2))}
    catch(e){alert(e.message)}
  };
  $('dsImport').onclick=()=>$('dsFile').click();
  $('dsFile').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    try{
      if(file.size>1800000)throw Error('Arquivo muito grande.');
      const raw=await file.text();
      if(JSON.parse(raw)?.format==='HemoLabel-library')throw Error('Para este arquivo, use Restaurar galeria.');
      const model=E.parse(raw);
      if($('dsShelf').open&&mayDiscard()){load(model,false,true);message('Importado. Revise o desenho e clique em Salvar.')}
    }catch(e){alert(e instanceof SyntaxError?'O arquivo não contém um modelo JSON válido.':e.message)}
  };
  all('[data-dismiss]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
  $('dsTest').onclick=()=>{
    if(!doc.items.length)return message('Adicione ao menos um elemento.');
    const source=$('dsSource').value==='form';
    const issues=E.render($('dsProof'),doc,dataFor(!source));
    const spec=doc.w+' × '+doc.h+' mm · '+doc.dpi+' DPI · '+(source?'Dados do formulário':'Dados fictícios');
    const printer=app.printer();
    const warn=issues.find(it=>it.msg!=='vazio'||doc.items[it.i].type==='text');
    $('dsSpec').textContent=spec+' · '+(printer||'Sem impressora padrão');
    $('dsMsg').textContent=warn?'Corrija o desenho antes do teste. '+warn.msg+'.':
      (issues.length?'Existem campos vazios. ':'')+'Confira a resolução e as sobreposições. Use somente dados fictícios. O ZPL contém o conteúdo da etiqueta.';
    $('dsPrint').disabled=warn||!printer;
    $('dsDownload').disabled=warn;
    if(!printer&&!warn)$('dsMsg').textContent+=' Para imprimir, selecione a fila em Administração → Impressora.';
    const zpl=E.zpl($('dsProof'));
    $('dsDownload').onclick=()=>{
      if(!source||confirm('O ZPL terá os dados do formulário sem senha. Confirma que são fictícios?'))
        download('HemoLabel-teste-'+doc.dpi+'dpi.zpl','text/plain',zpl);
    };
    $('dsPrint').onclick=async()=>{
      $('dsPrint').disabled=true;
      $('dsMsg').textContent='Conferindo fila no QZ Tray…';
      try{
        const ok=await app.printTest(zpl,printer,spec);
        $('dsMsg').textContent=ok?'Uma amostra foi enviada. Confira a etiqueta física.':'Teste cancelado.';
      }catch(e){$('dsMsg').textContent='Envio não confirmado. '+e.message}
    };
    $('dsTests').showModal();
  };
  $('dsTests').onclose=()=>{
    $('dsDownload').onclick=$('dsPrint').onclick=null;
    $('dsProof').width=1;
  };
  function exit(){
    if(dirty()&&!confirm('Voltar sem salvar as alterações do modelo?'))return;
    root.close();doc=null;drag=null;undo=[];redo=[];selected=[];
    rulers.update(null,false);$('dsMarks').replaceChildren();
    $('dsCanvas').width=1;
    $('dsNote').hidden=true;
  }
  $('dsExit').onclick=exit;
  root.oncancel=e=>{e.preventDefault();if(drag)finish(false);else if(multi||selected.length>1)$('dsClear').click();else exit()};
  window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue=''}});
  $('launchDesigner').onclick=()=>{
    titles=app.fields();
    $('dsField').replaceChildren(...Object.entries(titles).map(([id,name])=>new Option(name,id)));
    $('dsIcon').replaceChildren(...Object.keys(E.icons).map(name=>new Option(name,name)));
    root.showModal();load({...E.example(),dpi:app.dpi()},true);
    try{storedRaw=read().raw}catch(e){message(storageError(e))}
    $('dsEdit').focus();
  };
};
