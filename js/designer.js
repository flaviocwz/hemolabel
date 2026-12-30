// Designer offline. O documento contém vínculos por identificador, nunca valores do formulário.
window.mountDesigner = function mountDesigner(app) {
  'use strict';
  const L=window.LabelLibrary, E=window.LabelEngine, M=window.LabelMedia, {clamp,round}=E;
  const $=id=>document.getElementById(id), all=q=>document.querySelectorAll(q);
  const root=$('studio'), sheet=$('dsSheet'), stage=$('dsStage'), frame=$('dsFrame');
  const G=window.LabelLayout,rulers=window.mountRulers(sheet,stage);
  const key=HemoStore.keys.drafts;
  const auto=window.HemoWorkspace.checkpoint();
  const draftRaw=()=>HemoStore.get(key)??HemoStore.get(HemoStore.keys.legacy);
  const live=name=>app.pub.list().find(m=>m.name.toLowerCase()===name.toLowerCase());
  function dataFor(sample){
    if(sample)return M.demoData(doc);
    return {...Object.fromEntries(doc.fields.map(f=>[f.id,f.initial])),...app.values()};
  }
  const serialize=()=>JSON.stringify(doc);
  let doc, titles, pick=-1, undo=[], redo=[], drag, lastSaved, storedRaw;
  let zoom=100, grid=true, preview=false, interrupted=false, timer;
  let selected=[],multi=false,guides=true,showRulers=true;
  const clipboard=window.LabelClipboard;
  let clip=null,pastes=0;
  const current=()=>doc.items[pick];
  const members=()=>selected.map(i=>doc.items[i]);
  const capture=()=>({data:serialize(),ids:[...selected]});
  function choose(ids){
    selected=[...new Set(DesignTools.expand(doc,ids))].filter(i=>doc.items[i]);
    if(selected.length>1)selected=selected.filter(i=>!doc.items[i].locked);
    pick=selected.at(-1)??-1;
  }
  function toggle(i){
    if(doc.items[i].locked)return message('Essa camada está bloqueada. Desative Vários e abra a camada para desbloquear.');
    choose(selected.includes(i)?selected.filter(k=>k!==i&&(!doc.items[i].group||doc.items[k].group!==doc.items[i].group)):[...selected,i]);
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
    DesignTools.upgrade(doc);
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
    $('dsNote').hidden=true;
    preview=false;paint();
  }
  function updateStatus(){
    $('dsUndo').disabled=!undo.length;
    $('dsRedo').disabled=!redo.length;
    if(drag)return;
    const current=serialize();
    if(current!==lastSaved){
      $('dsState').title='Cópia para recuperação local. Clique em Salvar para incluir na galeria.';
      auto.schedule(current);
    }else{
      auto.discard();$('dsState').title='';
      $('dsState').textContent=interrupted?'Exemplo':'Salvo';
    }
  }
  function fit(){
    if(!root.open||!doc)return;
    rulers.update(doc,showRulers&&!preview);
    const {w,h}=preview?E.output(doc):doc;
    const scale=Math.max(.1,Math.min((stage.clientWidth-56)/w,(stage.clientHeight-70)/h))*zoom/100;
    sheet.style.width=w*scale+'px';sheet.style.height=h*scale+'px';
    $('dsGuides').style.backgroundSize=(scale*5)+'px '+(scale*5)+'px';
    $('dsSize').textContent=(preview?'Impressão · ':'Desenho · ')+w+' × '+h+' mm  ·  '+doc.dpi+' DPI';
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
    const canvas=$('dsCanvas'),values=dataFor($('dsSource').value!=='form');
    const issues=preview?E.render(canvas,doc,values,false):E.renderDesign(canvas,doc,values);
    if(!drag)E.thumbnail($('dsMini'),canvas,doc,preview);
    const issue=$('dsIssue');
    if(!drag)issue.hidden=!issues.length;
    if(!drag)issue.textContent=issues.length?issues.length+' aviso(s) · '+issues.slice(0,2).map(it=>nameOf(doc.items[it.i]).slice(0,35)+' ('+it.msg+')').join(' · '):'';
    drawGuides();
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
    const out=E.output(doc);
    all('[data-print-angle]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.printAngle===out.angle));
    $('dsDegrees').textContent=out.angle===270?'−90°':out.angle+'°';
    $('dsShape').textContent=out.format;
    $('dsMedia').textContent=out.mm;
    $('dsLookLabel').textContent=preview?'Voltar ao desenho':'Ver saída';
    $('dsLook').title=preview?'Voltar ao desenho sem alterar a impressão':'Ver a posição no rolo · largura × comprimento';
    $('dsWide').hidden=!out.warning;
    $('dsWide').textContent=out.warning;
    const many=selected.length>1;
    const units=new Set(members().map(o=>o.group||o)).size;
    $('doGroup').disabled=units<2;
    $('unGroup').disabled=!members().some(o=>o.group);
    if(many&&units===1)$('dsRef').value='page';
    if(el){
      $('typeface').value=el.font||'';
      $('tableStroke').value=el.stroke;
    }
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
      $('dsN').textContent=units===1?'Grupo · '+selected.length:selected.length+' selecionados';
      $('dsBounds').textContent='Tamanho do conjunto · '+box.w+' × '+box.h+' mm';
      $('dsGX').value=box.x;$('dsGY').value=box.y;
      $('dsGX').max=round(doc.w-box.w);$('dsGY').max=round(height()-box.h);
      $('dsGapHelp').textContent=units<3?'Escolha pelo menos três itens.':'Os dois itens das extremidades ficam parados.';
      all('[data-distribute]').forEach(btn=>btn.disabled=units<3);
    }
    $('dsEmpty').hidden=!!el&&!preview;
    $('dsEmpty').textContent=preview?'Esta é a posição de impressão. Confira a largura do rolo e o comprimento da etiqueta. Clique em Desenho para editar.':'Selecione uma camada ou insira um elemento.';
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
      if(input.type==='checkbox')input.checked=!!v;
      else if(input.value!==String(v))input.value=v;
    });
  }
  function layers(){
    const list=$('dsLayers');
    const scroll=list.scrollTop;
    list.replaceChildren();$('dsCount').textContent=doc.items.length;
    doc.items.forEach((el,i)=>{
      const btn=document.createElement('button');
      btn.append(document.querySelector('[data-insert="'+el.type+'"] svg').cloneNode(true),document.createTextNode((el.locked?'🔒 ':el.group?'▣ ':'')+nameOf(el)));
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
    $('dsExtras').textContent=doc.tabs?'Abas e campos':'+ Campos extras';
    const next={...(doc.tabs?{}:app.fields()),...Object.fromEntries(doc.fields.map(f=>[f.id,f.title]))};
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
    $('dsCut').disabled=$('dsClipCopy').disabled=!editable();
    $('dsPaste').disabled=preview||!clip;
    sheet.style.cursor=preview?'default':'crosshair';
    draw();inspector();layers();
    if(scroll)$('dsLayers').querySelector('[aria-current=true]')?.scrollIntoView({block:'nearest'});
  }
  function position(el,x,y){
    el.x=round(clamp(x,0,doc.w-el.w));
    el.y=round(clamp(y,0,height()-el.h));
  }
  function insert(type,image){
    if(type==='image'&&doc.items.filter(i=>i.type==='image').length>=12)return message('Limite de 12 imagens por modelo.');
    if(doc.items.length>=120)return message('Limite de 120 elementos por modelo.');
    const [w,h]={table:[65,26],text:[36,7],field:[58,8],icon:[9,9],circle:[14,14],box:[32,14],line:[38,.5],barcode:[54,12],qr:[21,21],matrix:[21,21],image:[28,18]}[type];
    const el=E.item(type,0,0,Math.min(w,doc.w-2),Math.min(h,height()-2));
    if(M.isCode(el))Object.assign(el,{fixed:false,field:doc.tabs?doc.fields[0].id:'bag',text:'000123456'});
    if(type==='image')el.image=image;
    if(type==='table')Object.assign(el,{rows:3,cols:2});
    if(type==='field')el.field=$('dsField').options[0].value;
    position(el,(doc.w-el.w)/2,(height()-el.h)/2);
    preview=false;
    change(()=>choose([doc.items.push(el)-1]));
    $('dsLayers').scrollTop=0;
    if(type==='text')$('dsText').select();
    else if(type==='field')$('dsField').scrollIntoView({block:'nearest'});
  }
  all('[data-insert]').forEach(btn=>btn.onclick=()=>btn.dataset.insert==='image'?$('dsImage').click():insert(btn.dataset.insert));
  $('dsImage').onchange=async e=>{
    const file=e.target.files[0],target=doc;e.target.value='';if(!file)return;
    try{
      const image=await M.loadImage(file);
      if(doc===target&&doc)insert('image',image);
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
    if(doc.tabs)return openForm(doc,next=>change(()=>{doc=next;choose([]);preview=false}),false,true);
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
  $('dsLook').onclick=()=>$(preview?'dsEdit':'dsView').click();
  all('[data-print-angle]').forEach(btn=>btn.onclick=()=>{
    const angle=Number(btn.dataset.printAngle);
    if(!drag&&angle!==(doc.printRotation||0))change(()=>E.setRotation(doc,angle));
  });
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
    const ref=selected.length>1?$('dsRef').value:'page',f=Number(index)/2;
    arrange(()=>ref==='page'?DesignTools.page(doc,members(),axis,f):
      DesignTools.arrange(members(),G.area(doc),(boxes,area)=>G.align(boxes,area,ref,axis,f)));
  });
  all('[data-distribute]').forEach(btn=>btn.onclick=()=>arrange(()=>DesignTools.arrange(members(),G.area(doc),boxes=>G.distribute(boxes,btn.dataset.distribute))));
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
  $('dsZoom').onclick=()=>{zoom=100;fit();stage.scrollLeft=stage.scrollTop=0};
  stage.addEventListener('wheel',e=>{
    if(!e.ctrlKey||drag||!doc||modalOpen()||!e.deltaY)return;
    e.preventDefault();
    const before=sheet.getBoundingClientRect();
    const x=(e.clientX-before.left)/before.width,y=(e.clientY-before.top)/before.height;
    zoom=clamp(zoom+(e.deltaY<0?25:-25),50,300);fit();
    const after=sheet.getBoundingClientRect();
    stage.scrollLeft+=after.left+x*after.width-e.clientX;
    stage.scrollTop+=after.top+y*after.height-e.clientY;
  },{passive:false});
  $('dsMinus').onclick=()=>{zoom-=25;fit()};
  $('dsPlus').onclick=()=>{zoom+=25;fit()};
  $('dsName').oninput=e=>{doc.name=e.target.value;updateStatus()};
  $('dsDpi').onchange=e=>change(()=>doc.dpi=Number(e.target.value));
  for(const [id,k] of [['dsW','w'],['dsH','h']]){
    $(id).onchange=e=>{
      const v=Number(e.target.value);
      if(!e.target.checkValidity()||v<20||!fitsPage(k==='w'?v:doc.w,k==='h'?v:doc.h)||doc.items.some(el=>(k==='w'?el.x+el.w:el.y+el.h+E.margin)>v+.0001)){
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
      if((k==='w'||k==='h')&&$('ratioLock').checked)return rescale(v/el[k]);
      change(()=>{
        if(['italic','underline','fit','wrap'].includes(k)&&!v)delete el[k];
        else el[k]=v;
        position(el,el.x,el.y);
      });
    }
    if(k==='text')ctrl.oninput=assign;
    else ctrl.onchange=assign;
  });
  $('dsLock').onclick=()=>change(()=>current().locked=!current().locked);
  function canEdit(){
    if(drag||preview)return false;
    if(!current())message('Selecione um item no desenho ou em Camadas.');
    else if(current().locked)message('Camada bloqueada. Clique em Desbloquear para editar.');
    return editable();
  }
  function copySelection(cut=false){
    if(!canEdit())return;
    clip=clipboard.capture(doc,selected,cut);clip.ruleFields=Object.keys(doc.rules||{});pastes=0;
    if(cut)remove();
    $('dsPaste').disabled=false;
    const n=clip.items.length;
    message((n===1?'1 item ':n+' itens ')+(cut?'recortado':'copiado')+(n===1?'':'s')+'. Use Ctrl+V para colar.');
  }
  function paste(source,exact=false,duplicate=false){
    if(drag||preview)return;
    if(!source)return message('Selecione os itens e use Ctrl+C no Designer antes de colar.');
    let batch;
    try{batch=clipboard.prepare(doc,source,exact,duplicate?0:pastes)}
    catch(e){return message(e.message)}
    if(doc.tabs&&batch.items.some(el=>M.binding(el)&&!el.field.startsWith('extra_')))
      return message('Este setor usa campos próprios. Insira um Campo e escolha o vínculo.');
    if(!doc.tabs&&batch.fields.some(f=>['number','time'].includes(f.type)||f.type==='date'&&f.initial))
      return message('Este tipo de campo requer um modelo de setor.');
    if(batch.fields.slice(doc.fields.length).some(f=>source.ruleFields?.includes(f.id)))
      return message('Este campo tem regras de setor. Duplique o modelo completo para preservar as regras.');
    DesignTools.regroup(batch.items);
    for(const o of batch.items)if(o.caption&&!doc.fields.some(f=>f.id===o.caption))delete o.caption;
    const extra=batch.fields.length-doc.fields.length;
    change(()=>{
      if(doc.tabs)doc.tabs.at(-1).ids.push(...batch.fields.slice(doc.fields.length).map(f=>f.id));
      doc.fields=batch.fields;
      doc.items.push(...batch.items);
      choose(batch.ids);
    });
    if(!duplicate&&!exact)pastes++;
    $('dsLayers').scrollTop=0;
    message((duplicate?'Cópia criada.':batch.items.length===1?'Item colado.':batch.items.length+' itens colados.')+
      (extra?' Confira os campos extras adicionados.':'')+
      (batch.used?' Há itens na mesma posição. Arraste a seleção para separá-los.':''));
  }
  function duplicate(){
    if(canEdit())paste(clipboard.capture(doc,selected),false,true);
  }
  $('dsClipCopy').onclick=()=>copySelection();
  $('dsCut').onclick=()=>copySelection(true);
  $('dsPaste').onclick=()=>paste(clip);
  $('dsShortcuts').onclick=()=>$('dsKeys').showModal();
  function remove(){
    if(!editable()||drag)return;
    const n=selected.length;
    change(()=>{doc.items=doc.items.filter((_,i)=>!selected.includes(i));choose([])});
    message((n===1?'Item excluído.':n+' itens excluídos.')+' Ctrl+Z desfaz a exclusão.');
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
    if($('ratioLock').checked){
      const kx=(side.includes('w')?-dx:side.includes('e')?dx:0)/old.w;
      const ky=(side.includes('n')?-dy:side.includes('s')?dy:0)/old.h;
      const factor=1+(Math.abs(kx)>Math.abs(ky)?kx:ky);
      try{
        const base={...old,x:0,y:0},p=DesignTools.scale([base],G.area(doc),factor)[0];
        p.x=round(old.x+(side.includes('w')?old.w-p.w:0));p.y=round(old.y+(side.includes('n')?old.h-p.h:0));
        if(p.x>=0&&p.y>=0&&p.x+p.w<=doc.w+.0001&&p.y+p.h<=height()+.0001)Object.assign(el,p);
      }catch{}
      return;
    }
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
  let dragFrame=0;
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
    // Manter o último movimento sem refazer o bitmap para cada evento do mouse.
    if(!dragFrame)dragFrame=requestAnimationFrame(()=>{
      dragFrame=0;if(doc&&drag){draw();inspector()}
    });
  }
  function finish(save){
    cancelAnimationFrame(dragFrame);dragFrame=0;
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
  // O foco pode ir para body ao reconstruir as camadas ou desativar um botão.
  // No formulário e nos demais diálogos o teclado continua nativo.
  document.addEventListener('keydown',e=>{
    if(!root.open||!doc||modalOpen()||e.defaultPrevented||e.isComposing||e.altKey||
      (!root.contains(e.target)&&e.target!==document.body))return;
    const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
    if(drag){
      if(k==='escape'){e.preventDefault();finish(false)}
      else if(mod&&['s','d'].includes(k))e.preventDefault();
      return;
    }
    const control=e.target.matches('input,select,textarea')||e.target.isContentEditable;
    if(mod&&k==='s'&&!e.shiftKey){
      e.preventDefault();
      if(e.repeat)return;
      if(e.target.matches('input[type=number]')){
        if(!e.target.value||!e.target.checkValidity())return message('Confira a medida antes de salvar.');
        e.target.blur();
      }
      $('dsSave').click();
      return;
    }
    if(control){
      if(!mod&&e.target.matches('input:not([type=checkbox])')&&['enter','escape'].includes(k)){
        e.preventDefault();$('dsEdit').focus({preventScroll:true});
      }
      return;
    }
    if(mod&&k==='/'&&!e.shiftKey){e.preventDefault();$('dsShortcuts').click();return}
    if(preview){
      if(mod&&k==='d'&&!e.shiftKey)e.preventDefault();
      return;
    }
    if(mod&&k==='g'){
      e.preventDefault();if(!e.repeat)groupItems(e.shiftKey);return;
    }
    if(mod){
      const action={
        z:()=>$(e.shiftKey?'dsRedo':'dsUndo').click(),y:()=>$('dsRedo').click(),
        c:()=>copySelection(),x:()=>copySelection(true),v:()=>paste(clip,e.shiftKey),
        d:duplicate,a:()=>$('dsAll').click()
      };
      if(!Object.hasOwn(action,k)||(e.shiftKey&&!['v','z'].includes(k)))return;
      e.preventDefault();
      if(!e.repeat)action[k]();
      return;
    }
    if(k==='delete'||k==='backspace'){
      e.preventDefault();
      if(!e.repeat&&canEdit())remove();
      return;
    }
    if(!editable())return;
    if(k==='f2'&&selected.length===1&&$('dsText').getClientRects().length){
      e.preventDefault();$('dsText').focus();$('dsText').select();return;
    }
    const dir={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k];
    if(dir){
      e.preventDefault();
      const delta=e.shiftKey?1:.1;
      arrange(()=>G.move(members(),G.area(doc),delta*dir[0],delta*dir[1]));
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
    storedRaw=window.HemoWorkspace.saveDrafts(list,raw);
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
    $('ratioLock').checked=false;
    auto.discard();clearTimeout(timer);$('dsNote').hidden=true;
    pastes=0;doc=model;choose([doc.items.findIndex(el=>el.type==='field')]);multi=false;
    $('dsRef').value='selection';$('dsArrange').open=false;clearLines();rulers.cursor(null);
    interrupted=example;undo=[];redo=[];preview=false;zoom=100;
    lastSaved=imported?'':serialize();
    $('dsShelf').close();$('dsSource').value='demo';paint(true);
  }
  Versions.bind(app.pub.list);
  $('dsVersions').onclick=()=>{
    try{
      if(!doc.name.trim()||!doc.items.length)return message('Dê um nome ao desenho e insira pelo menos uma camada.');
      Versions.open(doc,model=>{
        const before=capture();
        doc=model;choose([]);preview=false;multi=false;$('dsSource').value='demo';
        remember(before);paint();message('Versão no editor. Use Salvar para substituir o rascunho.');
      });
    }catch(e){message(storageError(e))}
  };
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
      const out=E.output(m);
      $('dsSummary').textContent=m.name+' · Saída '+out.spec+'. '+out.warning+(old?' A versão publicada anteriormente será substituída.':'');
      if(m.tabs){
        const unbound=m.fields.filter(f=>!m.items.some(el=>M.binding(el)&&el.field===f.id));
        if(unbound.length)$('dsSummary').textContent+=' Só no formulário, sem impressão — '+unbound.map(f=>f.title).join(', ')+'.';
      }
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
    const out=E.output(doc);
    let profile=null,conflict='';
    try{
      profile=Press.current();
      Press.checkProfile(profile,out,doc.dpi,app.printer());
      Press.shift($('dsProof'),profile);
    }catch(e){conflict=e.message}
    const spec='Saída '+out.spec+' · '+(source?'Dados do formulário':'Dados fictícios');
    const printer=app.printer();
    const warn=issues.find(it=>it.msg!=='vazio'||doc.items[it.i].type==='text');
    $('dsSpec').textContent=spec+' · '+(printer||'Sem impressora padrão');
    $('dsMsg').textContent=warn?'Corrija o desenho antes do teste. '+warn.msg+'.':
      (issues.length?'Existem campos vazios. ':'')+'Confira a resolução e as sobreposições. Use somente dados fictícios. O ZPL contém o conteúdo da etiqueta.';
    if(out.warning)$('dsMsg').textContent+=' '+out.warning;
    $('dsPrint').disabled=warn||!printer;
    $('dsDownload').disabled=warn;
    if(!printer&&!warn)$('dsMsg').textContent+=' Para imprimir, selecione a fila em Administração → Impressora.';
    if(conflict){
      $('dsMsg').textContent=conflict+' Confira o perfil em Administração.';
      $('dsDownload').disabled=$('dsPrint').disabled=true;
    }
    const zpl=Press.tune(E.zpl($('dsProof')),profile);
    $('dsDownload').onclick=()=>{
      if(!source||confirm('O ZPL terá os dados do formulário sem senha. Confirma que são fictícios?'))
        download((HemoStore.practice?'TREINAMENTO_':'')+'HemoLabel-teste-'+doc.dpi+'dpi.zpl','text/plain',zpl);
    };
    $('dsPrint').onclick=async()=>{
      $('dsPrint').disabled=true;
      $('dsMsg').textContent='Conferindo fila no QZ Tray…';
      try{
        const ok=await app.printTest(zpl,printer,spec,profile);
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
    auto.discard();root.close();clip=null;pastes=0;doc=null;drag=null;undo=[];redo=[];selected=[];
    rulers.update(null,false);$('dsMarks').replaceChildren();
    $('dsCanvas').width=1;$('dsMini').width=1;
    $('dsNote').hidden=true;
  }
  root.addEventListener('lock-admin',()=>{
    if(!root.open)return;
    auto.detach();doc=null;drag=null;clip=null;undo=[];redo=[];selected=[];
  });
  $('dsExit').onclick=exit;
  root.addEventListener('close',()=>{
    cancelAnimationFrame(dragFrame);dragFrame=0;
    if(!root.open)for(const id of ['dsCanvas','dsMini','dsProof'])$(id).width=1;
  });
  root.oncancel=e=>{e.preventDefault();if(drag)finish(false);else if(!preview&&(multi||selected.length))$('dsClear').click();else exit()};
  window.addEventListener('beforeunload',e=>{if(dirty()){auto.flush();e.preventDefault();e.returnValue=''}});
  const openForm=SectorForms.mount(app);
  function configure(draft,example=false){
    try{
      const {list,raw}=read();
      if(draft){
        const fresh=list.find(d=>L.key(d.name)===L.key(draft.name));
        if(!fresh||!L.same(fresh,draft))throw Error('Modelo alterado em outra aba. Reabra Formulários.');
      }
      openForm(draft,next=>{
        const idx=list.findIndex(d=>L.key(d.name)===L.key(next.name));
        if(idx>=0&&(!draft||L.key(draft.name)!==L.key(next.name)))throw Error('Nome já usado. Escolha outro nome para este modelo.');
        if(idx>=0){
          if(list[idx].catalog)next.catalog=list[idx].catalog;
          list[idx]=next;
        }else list.push(next);
        write(list,raw);startDesigner(L.clean(next));
      },example);
    }catch(e){$('adminMsg').textContent=storageError(e)}
  }
  $('scNew').onclick=()=>configure(null);
  $('scSmart').onclick=()=>configure(null,'smart');
  $('scExample').onclick=()=>configure(null,true);
  $('scOriginal').onclick=()=>configure(null,'original');
  function sectorList(){
    try{
      const {list}=read(),live=app.pub.list();
      const drafts=list.filter(d=>d.tabs);
      const rows=drafts.map(d=>{
        const row=document.createElement('div'),info=document.createElement('span'),title=document.createElement('strong'),edit=document.createElement('button');
        title.textContent=d.name;const published=live.find(m=>L.key(m.name)===L.key(d.name));
        info.append(title,d.tabs.length+(d.tabs.length===1?' aba · ':' abas · ')+d.fields.length+(d.fields.length===1?' campo · ':' campos · ')+(!published?'Rascunho':L.same(d,published)?'Publicado':'Rascunho alterado'));
        edit.textContent='Editar';edit.onclick=()=>configure(L.clean(d));row.append(info,edit);return row;
      });
      $('scList').replaceChildren(...rows);
      if(!rows.length)$('scList').textContent='Comece em branco ou adapte o exemplo de estoque.';
      const select=$('pStartup'),choice=select.value||select.dataset.initial||'';
      select.replaceChildren(new Option('Modelo original definido em Padrões',''),...live.map(m=>new Option(m.name,m.name)));
      if(choice&&!live.some(m=>m.name===choice))select.add(new Option('Indisponível · '+choice,choice));
      select.value=choice;
    }catch(e){$('adminMsg').textContent=storageError(e)}
  }
  $('pStartup').onchange=()=>{$('pStartup').dataset.initial=$('pStartup').value};
  $('printer').addEventListener('sectors',sectorList);
  root.addEventListener('close',()=>{if(!$('sectors').hidden)sectorList()});
  function startDesigner(model){
    titles=app.fields();
    $('dsField').replaceChildren(...Object.entries(titles).map(([id,name])=>new Option(name,id)));
    $('dsIcon').replaceChildren(...Object.keys(E.icons).map(name=>new Option(name,name)));
    root.showModal();load(model||{...E.example(),dpi:app.dpi()},!model);
    try{storedRaw=read().raw}catch(e){message(storageError(e))}
    $('dsEdit').focus();
  }
  // Ferramentas do Designer 4.2
  function groupItems(split){
    if(!canEdit()||selected.length<2)return message('Selecione dois ou mais objetos.');
    if(split&&!members().some(o=>o.group))return;
    if(!split&&$('doGroup').disabled)return;
    const key=DesignTools.id();
    change(()=>{
      for(const o of members())if(split)delete o.group;else o.group=key;
      $('dsRef').value=split?'selection':'page';
    });
    message(split?'Grupo desfeito.':'Grupo criado. Ctrl+Shift+G desfaz o grupo.');
  }
  $('doGroup').onclick=()=>groupItems(false);
  $('unGroup').onclick=()=>groupItems(true);
  function rescale(factor){
    try{
      const changes=DesignTools.scale(members(),G.area(doc),factor);
      change(()=>applyPositions(changes));$('groupScale').value=100;
    }catch(e){inspector();message(e.message)}
  }
  $('scaleApply').onclick=()=>rescale(Number($('groupScale').value)/100);
  $('typeface').onchange=e=>change(()=>{if(e.target.value)current().font=e.target.value;else delete current().font});
  $('tableStroke').onchange=e=>{
    if(!e.target.value||!e.target.checkValidity())return inspector();
    change(()=>current().stroke=+e.target.value);
  };
  $('cellOpen').onclick=()=>{
    const el=current();$('cellRow').max=el.rows;$('cellCol').max=el.cols;
    $('cellField').replaceChildren(new Option('Texto fixo',''),...Object.entries(titles).map(([k,v])=>new Option(v,k)));
    $('cellMsg').textContent='';$('cellText').value='';$('cellText').disabled=false;
    $('cellEditor').showModal();
  };
  $('cellField').onchange=e=>$('cellText').disabled=!!e.target.value;
  $('cellApply').onclick=()=>{
    const el=current(),r=+$('cellRow').value,col=+$('cellCol').value;
    const field=$('cellField').value,text=$('cellText').value.trim();
    const fail=s=>$('cellMsg').textContent=s;
    if(!r||!col||!$('cellRow').checkValidity()||!$('cellCol').checkValidity())return fail('Confira a linha e a coluna.');
    if(!field&&!text)return fail('Informe o texto ou selecione um campo.');
    if(el.angle)return fail('Para preencher, retorne a tabela à posição original.');
    if(doc.items.length>=120)return fail('Limite de 120 elementos por etiqueta.');
    const w=el.w/el.cols,h=el.h/el.rows,pad=el.stroke+.5;
    if(w<2*pad+2||h<2*pad+2)return fail('Aumente o espaço das células.');
    const item=E.item(field?'field':'text',round(el.x+(col-1)*w+pad),round(el.y+(r-1)*h+pad),
      round(w-2*pad),round(h-2*pad),{...(field?{field}:{text}),size:round(Math.min(3.4,h-2*pad)),fit:true});
    change(()=>choose([doc.items.push(item)-1]));$('cellEditor').close();
  };
  function fitsPage(w,h,pad=doc.safe||0,lines=doc.guides||[]){
    return pad>=0&&2*pad<Math.min(w,h-E.margin)&&lines.every(g=>g.pos<(g.axis==='x'?w:h-E.margin))&&
      doc.items.every(o=>o.x+o.w<=w+.0001&&o.y+o.h<=h-E.margin+.0001);
  }
  $('pageOpen').onclick=()=>{
    $('pagePreset').value='';$('pageMargin').value=doc.safe||0;$('guidesReset').checked=false;
    $('pageMsg').textContent='';$('pageEditor').showModal();
  };
  $('pageApply').onclick=()=>{
    const val=$('pagePreset').value,[w,h]=val?val.split(' × ').map(Number):[doc.w,doc.h];
    const safe=Number($('pageMargin').value),clear=$('guidesReset').checked;
    if(!$('pageMargin').checkValidity()||!fitsPage(w,h,safe,clear?[]:doc.guides))
      return $('pageMsg').textContent='Algum objeto, margem ou guia ficou fora da área útil. Para usar um formato menor, ajuste o desenho ou comece em branco.';
    change(()=>{
      doc.w=w;doc.h=h;if(safe)doc.safe=safe;else delete doc.safe;
      if(clear)delete doc.guides;
    });
    $('pageEditor').close();
  };
  let pin=null;
  function drawGuides(){
    const area=$('customGuides');area.replaceChildren();
    if(preview)return;
    if(doc.safe){
      const margin=document.createElement('i');
      rectangle(margin,{x:doc.safe,y:doc.safe,w:doc.w-2*doc.safe,h:height()-2*doc.safe});
      area.append(margin);
    }
    if(!showRulers)return;
    for(const [i,g] of (doc.guides||[]).entries()){
      const mark=document.createElement('b');
      mark.dataset.guide=i;
      mark.className='guide-'+g.axis;mark.title=g.pos+' mm · arraste para mover ou retire da etiqueta';
      mark.style[g.axis==='x'?'left':'top']=100*g.pos/(g.axis==='x'?doc.w:doc.h)+'%';
      area.append(mark);
    }
  }
  function pinStart(e,axis,index=-1){
    if(preview||drag||e.button!==0||!doc||pin)return;
    e.stopPropagation();e.preventDefault();
    pin={axis,index,id:e.pointerId};root.setPointerCapture(e.pointerId);
  }
  for(const axis of ['x','y']){
    const ruler=$(axis==='y'?'dsRulerX':'dsRulerY');
    ruler.title='Arraste para adicionar uma guia';
    ruler.onpointerdown=e=>pinStart(e,axis);
  }
  $('customGuides').onpointerdown=e=>{
    if(e.target.dataset.guide!==undefined){
      const i=Number(e.target.dataset.guide);pinStart(e,doc.guides[i].axis,i);
    }
  };
  root.addEventListener('pointermove',e=>{
    if(!pin||pin.id!==e.pointerId)return;
    line(pin.axis,point(e)[pin.axis==='x'?0:1]);
  });
  function endPin(e){
    if(!pin||pin.id!==e.pointerId)return;
    const {axis,index}=pin;pin=null;clearLines();
    if(e.type!=='pointerup'||!doc)return;
    const [x,y]=point(e).map(round),pos=axis==='x'?x:y;
    const list=(doc.guides||[]).filter((_,i)=>i!==index);
    if(x>0&&x<doc.w&&y>0&&y<height()&&!list.some(g=>g.axis===axis&&g.pos===pos)){
      if(list.length>=40)return message('Limite de 40 guias por etiqueta.');
      list.push({axis,pos});
    }
    change(()=>{if(list.length)doc.guides=list;else delete doc.guides});
  }
  for(const key of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(key,endPin);
  const menu=$('contextTools');
  function hideMenu(){menu.hidden=true}
  const commands={group:()=>groupItems(false),ungroup:()=>groupItems(true),copy:()=>copySelection(),
    paste:()=>paste(clip),duplicate,remove,center:()=>arrange(()=>{
      const b=G.bounds(members());
      if(b.w>doc.w-2*(doc.safe||0)||b.h>height()-2*(doc.safe||0))throw Error('O conjunto não cabe entre as margens.');
      return G.move(members(),G.area(doc),(doc.w-b.w)/2-b.x,(height()-b.h)/2-b.y);
    })};
  sheet.oncontextmenu=e=>{
    if(preview||drag)return;
    e.preventDefault();
    const i=hit(...point(e));
    if(i>=0&&!selected.includes(i)){choose([i]);paint()}
    for(const b of menu.querySelectorAll('button')){
      const k=b.dataset.command;
      b.disabled=k==='paste'?!clip:!editable()||k==='group'&&$('doGroup').disabled||k==='ungroup'&&$('unGroup').disabled;
      b.onclick=()=>{hideMenu();commands[k]()};
    }
    menu.hidden=false;menu.style.left=Math.max(0,Math.min(e.clientX,innerWidth-menu.offsetWidth-8))+'px';
    menu.style.top=Math.max(0,Math.min(e.clientY,innerHeight-menu.offsetHeight-8))+'px';
  };
  root.addEventListener('pointerdown',e=>{if(!menu.contains(e.target))hideMenu()},true);
  root.addEventListener('close',()=>{pin=null;hideMenu()});
  root.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&(!menu.hidden||pin)){
      e.preventDefault();hideMenu();pin=null;clearLines();
    }
  });
  ZplDraft.mount(m=>{
    if(!mayDiscard())return false;
    try{
      const all=read().list;
      if(all.some(d=>L.key(d.name)===L.key(m.name)))m.name=L.available(all,m.name);
    }catch(e){message(storageError(e));return false}
    load(m,false,true);message('Rascunho importado. Confira medidas, textos e códigos antes de salvar.');return true;
  });

  $('launchDesigner').onclick=()=>startDesigner();
  $('printer').addEventListener('unit-design',e=>{
    if(!$('printer').open||root.open)return;
    try{
      const m=read().list.find(item=>L.key(item.name)===L.key(e.detail));
      if(!m)throw Error('Modelo ausente. Confira a galeria.');
      startDesigner(L.clean(m));
    }catch(error){$('adminMsg').textContent=storageError(error)}
  });
};
