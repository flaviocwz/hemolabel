// Designer offline. O documento contém vínculos por identificador, nunca valores do formulário.
window.mountDesigner = function mountDesigner(app) {
  'use strict';
  const E=window.LabelEngine, M=window.LabelMedia, {clamp,round}=E;
  const $=id=>document.getElementById(id), all=q=>document.querySelectorAll(q);
  const root=$('studio'), sheet=$('dsSheet'), stage=$('dsStage'), frame=$('dsFrame');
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
  const current=()=>doc.items[pick];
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
    if(before===serialize())return;
    undo.push(before);
    if(undo.length>70)undo.shift();
    redo=[];
  }
  function change(fn){
    const before=serialize();
    fn();remember(before);paint();
  }
  function history(from,to){
    if(!from.length||drag)return;
    to.push(serialize());doc=JSON.parse(from.pop());pick=Math.min(pick,doc.items.length-1);
    preview=false;paint();
  }
  function updateStatus(){
    $('dsUndo').disabled=!undo.length;
    $('dsRedo').disabled=!redo.length;
    $('dsState').textContent=dirty()?'Não salvo':interrupted?'Exemplo':'Salvo';
  }
  function fit(){
    if(!root.open||!doc)return;
    const scale=Math.max(.1,Math.min((stage.clientWidth-66)/doc.w,(stage.clientHeight-86)/doc.h))*zoom/100;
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
  function draw(){
    const issues=E.render($('dsCanvas'),doc,dataFor($('dsSource').value!=='form'));
    const issue=$('dsIssue');
    issue.hidden=!issues.length;
    issue.textContent=issues.length?issues.length+' aviso(s) · '+issues.slice(0,2).map(it=>nameOf(doc.items[it.i]).slice(0,35)+' ('+it.msg+')').join(' · '):'';
    const el=current();
    frame.hidden=preview||!el;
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
    $('dsProps').hidden=!el||preview;
    $('dsEmpty').hidden=!!el&&!preview;
    $('dsEmpty').textContent=preview?'Confira a amostra. Clique em Desenho para continuar editando.':'Selecione uma camada ou insira um elemento.';
    if(!el)return;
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
      btn.title=nameOf(el);btn.setAttribute('aria-current',pick===i&&!preview);
      btn.onclick=()=>{pick=i;preview=false;paint()};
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
    $('dsGrid').disabled=preview;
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
    change(()=>pick=doc.items.push(el)-1);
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
  $('dsCopy').onclick=()=>{if(editable())insert(current().type,current())};
  $('dsDelete').onclick=()=>{if(editable())change(()=>{doc.items.splice(pick,1);pick=-1})};
  $('dsCenter').onclick=()=>change(()=>position(current(),(doc.w-current().w)/2,current().y));
  function shiftLayer(delta){
    change(()=>{const el=doc.items.splice(pick,1)[0];pick+=delta;doc.items.splice(pick,0,el)});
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
  sheet.onpointerdown=e=>{
    if(e.button!==0||preview||drag)return;
    e.preventDefault();
    document.activeElement?.blur();
    const [x,y]=point(e),handle=e.target.dataset.handle;
    if(!frame.contains(e.target)){
      pick=doc.items.findLastIndex(el=>!el.locked && x>=el.x&&x<=el.x+el.w&&y>=el.y&&y<=el.y+el.h);
    }
    paint(true);
    if(!editable())return;
    drag={x,y,handle,el:{...current()},id:e.pointerId,before:serialize()};
    sheet.setPointerCapture(e.pointerId);
  };
  sheet.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id)return;
    const [x,y]=point(e),old=drag.el,el=current(),side=drag.handle;
    const dx=x-drag.x,dy=y-drag.y;
    if(Math.abs(dx)+Math.abs(dy)<.04)return;
    const snap=grid&&!e.altKey?Math.round:round;
    if(!side)position(el,snap(old.x+dx),snap(old.y+dy));
    else {
      const right=round(old.x+old.w),bottom=round(old.y+old.h);
      if(side.includes('e'))el.w=round(clamp(snap(right+dx)-old.x,.3,doc.w-old.x));
      if(side.includes('s'))el.h=round(clamp(snap(bottom+dy)-old.y,.3,height()-old.y));
      if(side.includes('w')){el.x=round(clamp(snap(old.x+dx),0,right-.3));el.w=round(right-el.x)}
      if(side.includes('n')){el.y=round(clamp(snap(old.y+dy),0,bottom-.3));el.h=round(bottom-el.y)}
    }
    draw();inspector();
  };
  sheet.onlostpointercapture=sheet.onpointerup=sheet.onpointercancel=e=>{
    if(drag&&e.pointerId===drag.id){remember(drag.before);drag=null;paint()}
  };
  root.onkeydown=e=>{
    if(drag||e.target.matches('input,select'))return;
    const k=e.key.toLowerCase(),delta=e.shiftKey?1:.1;
    if(e.ctrlKey||e.metaKey){
      const id={z:e.shiftKey?'dsRedo':'dsUndo',y:'dsRedo',d:'dsCopy',s:'dsSave'}[k];
      if(id){e.preventDefault();$(id).click()}
    }else if(editable()){
      if(k==='delete')$('dsDelete').click();
      const dir={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k];
      if(dir){e.preventDefault();const el=current();change(()=>position(el,el.x+delta*dir[0],el.y+delta*dir[1]))}
    }
  };
  // Biblioteca local separada das configurações e do cadastro de profissionais.
  function read(){
    const raw=draftRaw();
    const list=JSON.parse(raw||'[]');
    if(!Array.isArray(list))throw Error('Biblioteca inválida.');
    return {raw,list:list.map(item=>E.parse(JSON.stringify(item)))};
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
    doc=model;pick=doc.items.findIndex(el=>el.type==='field');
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
        list[idx]=model;
      }else list.push(model);
      write(list,raw);lastSaved=serialize();interrupted=false;updateStatus();
      message('Modelo salvo na biblioteca. Para disponibilizar essa versão, clique em Publicar.');
    }catch(e){message(storageError(e))}
  };
  function showLibrary(){
    const area=$('dsList');area.replaceChildren();
    try{
      const {raw,list}=read(),publications=app.pub.list();storedRaw=raw;
      if(!list.length)area.textContent='Nenhum modelo salvo ainda.';
      list.forEach((m,i)=>{
        const row=document.createElement('div');row.className='ds-row';
        const open=document.createElement('button'),del=document.createElement('button');
        open.textContent=m.name+' · '+m.w+' × '+m.h+' mm';
        open.onclick=()=>{if(mayDiscard())load(m)};
        del.textContent='Excluir';
        del.onclick=()=>{
          try{if(live(m.name))return alert('Retire a publicação antes de excluir este modelo.')}catch(e){return alert(storageError(e))}
          if(!confirm('Excluir “'+m.name+'” da biblioteca deste navegador?'))return;
          try{
            write(list.filter((_,n)=>i!==n),raw);
            if(m.name===doc.name){lastSaved='';updateStatus()}
            showLibrary();
          }catch(e){alert(storageError(e))}
        };
        row.append(open);
        const active=publications.find(p=>p.name.toLowerCase()===m.name.toLowerCase());
        if(active){
          const remove=document.createElement('button');
          open.textContent+=JSON.stringify(active)===JSON.stringify(m)?' · Publicado':' · Rascunho alterado';
          remove.textContent='Retirar';
          remove.onclick=()=>{
            if(!confirm('Retirar “'+m.name+'” do formulário dos operadores deste navegador? O rascunho continuará salvo.'))return;
            try{app.pub.update(null,active);showLibrary()}catch(e){alert(storageError(e))}
          };
          row.append(remove);
        }
        row.append(del);area.append(row);
      });
    }catch(e){area.textContent=storageError(e)}
    if(!$('dsShelf').open)$('dsShelf').showModal();
  }
  $('dsLibrary').onclick=showLibrary;
  $('dsNew').onclick=()=>{if(mayDiscard())load({...E.empty(),dpi:app.dpi()},false,true)};
  $('dsDemo').onclick=()=>{if(mayDiscard())load({...E.example(),dpi:app.dpi()},true)};
  $('dsCodes').onclick=()=>{
    if(!mayDiscard())return;
    const a=E.item;
    load({...E.empty(),name:'Rastreio • Exemplo',w:90,h:55,dpi:app.dpi(),items:[
      a('box',3,3,84,9,{fill:true}),a('icon',5,4,6.5,6.5,{white:true}),
      a('text',14,4,48,7,{text:'IDENTIFICAÇÃO',white:true,size:4.5}),
      a('text',62,4,22,7,{text:'HEMOSE',white:true,size:3.5,align:'right'}),
      a('text',5,14,52,5,{text:'NÚMERO DA BOLSA',size:3}),
      a('field',5,19,53,9,{field:'bag',size:6}),
      a('barcode',3,30,54,14,{field:'bag',fixed:false,text:'000123456'}),
      a('line',59,15,.3,30),a('qr',61,16,26,26,{field:'bag',fixed:false,text:'000123456'})
    ]},true);
  };
  $('dsPublish').onclick=()=>{
    try{
      if(dirty()||interrupted)throw Error('Salve o modelo antes de publicar.');
      const m=E.parse(serialize());
      const checkDraft=()=>{
        const draft=read().list.find(d=>d.name===m.name);
        if(JSON.stringify(draft)!==JSON.stringify(m))throw Error('Reabra ou salve o desenho antes de publicar.');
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
      const model=E.parse(await file.text());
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
    root.close();doc=null;drag=null;undo=[];redo=[];
    $('dsCanvas').width=1;
    $('dsNote').hidden=true;
  }
  $('dsExit').onclick=exit;
  root.oncancel=e=>{e.preventDefault();exit()};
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
