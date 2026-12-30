// Painel da Administração e seleção de modelos publicados por setor.
window.UnitPanel=(()=>{
  'use strict';
  const U=HemoUnits,L=LabelLibrary,$=id=>document.getElementById(id);
  let app,context,active=null,screen=[];
  function node(tag,cls,text){
    const el=document.createElement(tag);
    el.className=cls;if(text!==undefined)el.textContent=text;return el;
  }
  function action(text,fn,cls=''){
    const el=node('button',cls,text);el.type='button';
    el.onclick=()=>{try{fn()}catch(e){message('hubMsg',e)}};return el;
  }
  function message(where,value){
    const el=$(where),error=value instanceof Error;
    el.classList.toggle('unitBad',error);
    el.textContent=error?(value.name==='QuotaExceededError'?'Sem espaço no navegador. Faça backup antes de liberar espaço.':
      value instanceof SyntaxError?'Não foi possível abrir o arquivo. Confira o JSON.':value.message):value;
    if(value)el.scrollIntoView({block:'nearest'});
  }
  const eligible=(list,unit)=>list.filter(m=>U.has(unit,m.name));
  const filter=list=>active?eligible(list,active):list;
  function options(list,model){
    try{screen=U.read()}catch{screen=[];app?.status('Confira o cadastro de setores em Administração → Painel.',true)}
    active=model?U.owner(screen,model.name):null;
    const choices=screen.filter(u=>u===active||eligible(list,u).length);
    const picker=$('activeUnit');
    $('unitPicker').hidden=!choices.length;
    picker.replaceChildren(new Option('Todos os modelos',''),...choices.map(u=>new Option(u.name,u.id)));
    picker.value=active?.id||'';
    document.querySelector('#viewer .tabs').hidden=!!active;
    $('operatorNote').textContent=active?.note||'';$('operatorNote').hidden=!active?.note;
    $('viewer').classList.toggle('unitNoBatch',active?.batch===false);
    $('viewer').classList.toggle('unitNoProof',active?.proof===false);
    $('viewer').classList.toggle('unitNoZpl',active?.zpl===false);
    return filter(list);
  }
  function defaults(previous,model,qty){
    if(active||previous&&U.owner(screen,previous.name))$('qty').value=active?.copies||qty;
  }
  function select(){
    try{
      const value=$('activeUnit').value;
      const unit=screen.find(u=>u.id===value);
      if(!unit)app.change(null);
      else{
        const pool=eligible(app.pub.list(),unit).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
        const next=U.find(pool,unit.first)||pool[0];
        if(!next)throw Error('Nenhum modelo publicado neste setor. Reabra a seleção.');
        app.change(next);
      }
    }catch(e){app.pub.sync();app.status(e.message,true)}
  }
  function snapshot(){
    const {workspace,pub}=app;
    const original=workspace.snapshot(),units=U.read(),drafts=workspace.library(),live=pub.list();
    return {original,units,drafts,live,models:U.catalog(drafts,live)};
  }
  function persist(state,units,added,dialog,notice){
    app.workspace.saveUnits(state.original,units,added);
    dialog.close();
    app.pub.sync(false);
    SectorIdentity.apply(app.pub.active);
    dashboard();message('hubMsg',notice);
  }
  const summary=(n,one,many)=>n+' '+(n===1?one:many);
  function card(unit){
    const block=node('div','unitCard'),top=node('div','unitMeta');
    const mark=node('span','unitMark',unit.name.slice(0,2).toUpperCase());
    if(unit.brand.logo){
      const img=node('img','');img.src=unit.brand.logo;img.alt='';mark.replaceChildren(img);
    }
    const body=node('div','unitName'),n=eligible(context.live,unit).length;
    const missing=unit.models.some(name=>!U.find(context.models,name));
    body.append(node('strong','',unit.name),node('small',missing?'unitMissing':'',
      summary(unit.models.length,'modelo','modelos')+' · '+summary(n,'publicado','publicados')+
      (missing?' · Revise os vínculos':'')));
    const edit=action('Configurar',()=>editUnit(unit),'unitOpen');
    top.append(mark,body,edit);
    const bottom=node('div','unitCommands');
    const info=node('span','',unit.copies?summary(unit.copies,'cópia','cópias'):'Cópias do padrão');
    const duplicate=action('Duplicar',()=>transfer(localBundle(unit),true),'unitDuplicate');
    const exportBtn=action('Exportar',()=>download(unit),'unitExport');
    bottom.append(info,duplicate,exportBtn);
    block.append(top,bottom);
    if(unit.models.length){
      const details=node('details','unitDetail');
      details.append(node('summary','','Ver modelos do setor'));
      for(const name of unit.models){
        const item=U.find(context.models,name),line=node('div','unitLine');
        const info=node('span','',name);
        info.append(node('small','',(item?.status||'Ausente')+(unit.first===name?' · inicial':'')));
        line.append(info);
        if(item?.draft)line.append(action('Abrir no Designer',()=>{
          $('printer').dispatchEvent(new CustomEvent('unit-design',{detail:name}));
        },'openUnitModel'));
        details.append(line);
      }
      block.append(details);
    }
    return block;
  }
  function dashboard(){
    message('hubMsg','');
    try{
      context=snapshot();
      const {units,drafts,live,models}=context;
      $('hubCount').textContent=units.length;$('hubDrafts').textContent=drafts.length;$('hubLive').textContent=live.length;
      $('unitCards').replaceChildren(...units.map(card));$('hubEmpty').hidden=!!units.length;
      const free=models.filter(m=>!U.owner(units,m.name)).length;
      $('looseCount').textContent=summary(free,'modelo avulso','modelos avulsos');
      $('hubQueue').textContent='Impressora · '+(app.prefs().printer||'Escolher fila padrão');
    }catch(e){context=null;message('hubMsg',e)}
    for(const n of ['unitNew','unitImport'])$(n).disabled=!context;
  }
  function editUnit(unit){
    const source=context,prior=unit||U.fresh(),dialog=$('unitEdit');
    $('unitTitle').textContent=unit?'Configurar setor':'Novo setor';
    $('unitDelete').hidden=!unit;
    $('unitName').value=prior.name;$('unitNote').value=prior.note;
    $('unitQty').value=prior.copies||'';$('unitSearch').value='';
    for(const n of ['Batch','Proof','Zpl'])$('unit'+n).checked=prior[n.toLowerCase()];
    const members=$('unitMembers'),first=$('unitFirst');
    message('unitError','');members.replaceChildren();
    dialog.oninput=()=>message('unitError','');
    const selected=()=>Array.from(members.querySelectorAll('input:checked'),box=>box.value);
    function sync(choice){
      const values=selected();
      first.replaceChildren(new Option('Primeiro publicado em ordem alfabética',''),
        ...values.map(n=>new Option(n+(U.find(source.live,n)?'':' · rascunho'),n)));
      first.value=values.find(n=>L.key(n)===L.key(choice))||'';
      $('unitSelected').textContent=summary(values.length,'selecionado','selecionados');
    }
    for(const m of source.models){
      const owner=U.owner(source.units,m.name),row=node('label','unitMember'),check=node('input','');
      check.type='checkbox';check.value=m.name;check.checked=U.has(prior,m.name);
      check.disabled=!!owner&&owner.id!==prior.id;
      row.append(check,node('span','',m.name),node('small','',check.disabled?'Em '+owner.name:m.status));
      check.onchange=()=>sync(first.value);members.append(row);
    }
    const empty=node('p','',source.models.length?'Nenhum modelo com esse nome.':'Sem modelos. Você pode salvar o setor e adicionar etiquetas depois, pelo Painel.');
    empty.hidden=!!source.models.length;members.append(empty);
    $('unitSearch').hidden=source.models.length<4;
    $('unitSearch').oninput=e=>{
      let matches=0;
      for(const row of members.querySelectorAll('label')){
        row.hidden=!L.key(row.querySelector('input').value).includes(L.key(e.target.value));
        if(!row.hidden)matches++;
      }
      empty.hidden=!!matches;
    };
    sync(prior.first);
    $('unitCancel').onclick=()=>dialog.close();
    $('unitSave').onclick=()=>{
      try{
        if(!$('unitQty').reportValidity())return;
        const entry={...prior,name:$('unitName').value.trim(),models:selected(),first:first.value,
          note:$('unitNote').value.trim(),copies:Number($('unitQty').value),
          batch:$('unitBatch').checked,proof:$('unitProof').checked,zpl:$('unitZpl').checked};
        const next=unit?source.units.map(u=>u===unit?entry:u):[...source.units,entry];
        persist(source,next,[],dialog,entry.models.length?'Setor salvo. As cópias iniciais valem a partir da próxima etiqueta.':
          'Setor salvo. Crie um modelo e use Configurar para vinculá-lo.');
      }catch(e){message('unitError',e)}
    };
    $('unitDelete').onclick=()=>{
      if(!confirm('Desagrupar o setor “'+prior.name+'”? Os modelos e as publicações serão preservados. Os ajustes e a aparência deste setor serão removidos.'))return;
      try{persist(source,source.units.filter(u=>u!==unit),[],dialog,'Setor desagrupado. Os modelos continuam na galeria.')}
      catch(e){message('unitError',e)}
    };
    dialog.showModal();dialog.scrollTop=members.scrollTop=0;$('unitName').focus();
  }
  function localBundle(unit){
    if(context.original!==app.workspace.snapshot())throw Error('Os dados mudaram. Reabra o Painel antes de continuar.');
    const pack=U.bundle(unit,context.drafts,context.live);
    const altered=pack.models.filter(m=>U.find(context.models,m.name)?.status==='Revisão pendente');
    if(altered.length&&!confirm('Há '+altered.length+' revisão(ões) ainda não publicada(s). A cópia usa os últimos desenhos salvos, incluindo essas alterações. Continuar?'))return;
    return pack;
  }
  function download(unit){
    const pack=localBundle(unit);if(!pack)return;
    const file=new Blob([JSON.stringify(pack)],{type:'application/json'});
    if(file.size>20*1024*1024)throw Error('Setor muito grande. Separe os modelos para exportar.');
    const a=document.createElement('a');a.href=URL.createObjectURL(file);
    a.download='HemoLabel_setor_'+unit.name.replace(/[^a-zA-Z0-9_-]+/g,'_')+'.json';
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    message('hubMsg','Arquivo de setor gerado. Ele contém imagens, textos e padrões sem senha. Guarde em local autorizado.');
  }
  function transfer(data,duplicate){
    if(!data)return;
    const source=context,dialog=$('unitTransfer'),{unit,models}=U.incoming(data);
    const label=duplicate?'Duplicar setor':'Importar setor';
    $('transferHeading').textContent=$('transferSave').textContent=label;
    $('transferName').value=U.unique(unit.name,source.units);
    $('transferAbout').textContent='Origem · '+unit.name+' — '+summary(models.length,'modelo','modelos')+
      '. Inclui a aparência e os ajustes da tela. Os nomes repetidos recebem um novo nome.';
    const pool=[...source.drafts,...source.live,...source.units.flatMap(u=>u.models.map(name=>({name})))];
    function list(){
      const name=$('transferName').value.trim();
      $('transferList').replaceChildren(...models.map(m=>{
        const next=U.destination(m.name,name,duplicate,pool);
        pool.push({name:next});return node('li','',next);
      }));
      pool.splice(pool.length-models.length,models.length);
    }
    $('transferName').oninput=list;list();
    dialog.oninput=()=>message('transferError','');
    message('transferError','');
    const sequences=$('unitSequences'),controls=new Map();sequences.replaceChildren();
    for(const [series,prefix] of U.prefixes(models)){
      const field=node('input','');field.maxLength=16;field.placeholder='Novo prefixo exclusivo';
      const row=node('label','','Nova série · prefixo de origem '+(prefix||'vazio'));
      row.append(field);controls.set(series,field);sequences.append(row);
    }
    if(controls.size)sequences.prepend(node('p','','Cada nova série começa no valor inicial do desenho. Use um prefixo ainda não utilizado em nenhum posto. Para mudar de computador e continuar uma série, use o backup completo.'));
    $('transferCancel').onclick=()=>dialog.close();
    $('transferSave').onclick=()=>{
      try{
        const copy=U.copy(data,$('transferName').value.trim(),duplicate,source,new Map([...controls].map(([s,c])=>[s,c.value])));
        persist(source,copy.units,copy.added,dialog,'Setor salvo. '+summary(copy.added.length,'novo rascunho','novos rascunhos')+'. Teste e publique no Designer.');
      }catch(e){message('transferError',e)}
    };
    dialog.showModal();dialog.scrollTop=0;$('transferName').focus();
  }
  function mount(api){
    app=api;
    $('activeUnit').onchange=select;
    const fit=()=>{
      if($('unitPicker').hidden||$('viewer').classList.contains('expanded'))return;
      const space=document.querySelector('main').offsetTop+$('viewer').offsetHeight-$('stage').offsetHeight+12;
      $('viewer').style.setProperty('--unitSpace',space+'px');
    };
    const observer=new ResizeObserver(fit);
    observer.observe($('viewer'));observer.observe(document.querySelector('header'));
    $('printer').addEventListener('close',()=>{context=null});
    $('unitNew').onclick=()=>editUnit(null);
    $('unitImport').onclick=()=>$('unitFile').click();
    $('unitFile').onchange=async e=>{
      const file=e.target.files[0];e.target.value='';if(!file)return;
      try{
        if(file.size>20*1024*1024)throw Error('Selecione um setor de até 20 MB.');
        const data=JSON.parse(await file.text());
        if($('printer').open&&!$('hub').hidden)transfer(data,false);
      }catch(err){message('hubMsg',err)}
    };
    $('unitsStyle').onclick=()=>app.pane('appearance');
    $('unitsPrint').onclick=()=>app.pane('queues');
    $('formsLink').onclick=()=>app.pane('sectors');
    $('createForm').onclick=()=>{app.pane('sectors');$('scNew').click()};
    $('studio').addEventListener('close',()=>{if($('printer').open&&!$('hub').hidden)dashboard()});
    window.addEventListener('storage',e=>{
      if(e.key!==U.key&&e.key!==null)return;
      app.pub.sync(false);SectorIdentity.apply(app.pub.active);
      if($('printer').open&&!$('hub').hidden&&!$('unitEdit').open&&!$('unitTransfer').open)dashboard();
    });
  }
  return {mount,options,defaults,dashboard,filter};
})();
