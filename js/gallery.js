// Galeria compartilhada entre o Designer e a seleção de uma etiqueta publicada.
window.setupGallery=function setupGallery(app){
  'use strict';
  const E=window.LabelEngine,M=window.LabelMedia,L=window.LabelLibrary;
  const $=id=>document.getElementById(id);
  const panel=$('dsShelf'),grid=$('dsList'),search=$('libSearch'),category=$('libCategory');
  const filters=[...panel.querySelectorAll('[data-lib]')];
  const pageSize=6;
  const fold=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
  const node=(tag,cls,text='')=>{
    const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
  };
  let operator=false,tab='all',page=0,raw,drafts=[],live=[],records=[],examples=[],publishedRaw;
  function status(text='',error=false){
    $('libStatus').textContent=text;
    $('libStatus').classList.toggle('lib-error',error);
  }
  function failure(e){
    const text=e?.name==='QuotaExceededError'?'Espaço insuficiente. A galeria anterior foi preservada. Faça um backup antes de liberar espaço.':app.storageError(e);
    if($('libEdit').open||$('libReview').open)alert(text);
    else status(text,true);
  }
  function button(name,cls,fn){
    const b=node('button',cls,name);
    b.type='button';b.onclick=()=>{try{fn()}catch(e){failure(e)}};
    return b;
  }
  function load(){
    const draft=app.read();
    raw=draft.raw;drafts=draft.list;live=app.pub.list();
    publishedRaw=JSON.stringify(live);
    if(!operator)app.track(raw);
    const byName=new Map(drafts.map(m=>[L.key(m.name),m]));
    const byLive=new Map(live.map(m=>[L.key(m.name),m]));
    records=(operator?UnitPanel.filter(live):drafts).map(model=>{
      const name=L.key(model.name),draft=byName.get(name),active=byLive.get(name);
      const changed=!operator&&active&&!L.same(active,draft);
      return {model,draft,active,changed,tag:draft?.catalog?.category||'',favorite:!!draft?.catalog?.favorite};
    });
    const options=[...new Set(records.map(row=>row.tag).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt-BR'));
    const value=category.value;
    category.replaceChildren(new Option('Todas as categorias',''),new Option('Sem categoria','-'),
      ...options.map(c=>new Option(c,'+'+c)));
    if([...category.options].some(o=>o.value===value))category.value=value;
    $('libSuggestions').replaceChildren(...options.map(c=>new Option(c,c)));
    $('libBackup').disabled=!drafts.length&&!live.length;
  }
  function unchanged(){
    if(app.read().raw!==raw||JSON.stringify(app.pub.list())!==publishedRaw)
      throw Error('A galeria mudou em outra aba. Feche e abra a galeria para conferir.');
  }
  function commit(list,note){
    unchanged();app.write(list,raw);
    if($('libEdit').open)$('libEdit').close();
    if($('libReview').open)$('libReview').close();
    load();render();status(note);
  }
  function edit(row){
    const dialog=$('libEdit'),m=row.draft;
    $('libEditName').textContent=m.name;
    $('libTag').value=row.tag;
    $('libNewName').value=L.available(drafts,m.name);
    $('libActiveNote').hidden=$('libWithdraw').hidden=!row.active;
    $('libDelete').disabled=!!row.active;
    const action=(id,fn)=>$(id).onclick=()=>{try{fn()}catch(e){failure(e)}};
    action('libApply',()=>{
      const tag=$('libTag').value.trim();
      const next=L.parse({...m,catalog:{favorite:row.favorite,category:tag}});
      category.value='';search.value='';
      commit(drafts.map(item=>item===m?next:item),tag?'Categoria salva.':'Categoria removida.');
    });
    action('libDuplicate',()=>{
      const name=$('libNewName').value.trim();
      if(!name||drafts.some(d=>L.key(d.name)===L.key(name)))throw Error('Digite um nome que ainda não esteja na galeria.');
      const copy=L.parse({...m,name,catalog:{category:row.tag,favorite:false}});
      tab='all';page=0;category.value='';search.value=name;
      commit([...drafts,copy],'Cópia criada. Abra o novo rascunho para editar.');
    });
    action('libWithdraw',()=>{
      if(!confirm('Retirar “'+m.name+'” do formulário deste navegador? O rascunho será mantido.'))return;
      unchanged();app.pub.update(null,row.active);dialog.close();load();render();status('Publicação retirada. O desenho continua na galeria.');
    });
    action('libDelete',()=>{
      if(row.active||!confirm('Excluir o desenho “'+m.name+'” da galeria deste navegador?'))return;
      commit(drafts.filter(d=>d!==m),'Desenho excluído.');app.deleted(m.name);
    });
    dialog.showModal();
  }
  function favorite(row){
    const target=row.draft;
    const updated={...target,catalog:{category:row.tag,favorite:!row.favorite}};
    commit(drafts.map(d=>d===target?updated:d),row.favorite?'Removido dos favoritos.':'Adicionado aos favoritos.');
  }
  function card(row){
    const m=row.model,example=!!row.example;
    const item=node('div','lib-card');
    const open=button('','lib-open',()=>{
      if(operator){
        if(app.pub.choose(m))panel.close();
      }else{
        if(!example)unchanged();
        app.open(m,example);
      }
    });
    open.setAttribute('aria-label',(operator?'Escolher ':example?'Usar exemplo ':'Abrir ')+m.name);
    if(row.id)open.id=row.id;
    const preview=node('span','lib-art'),canvas=node('canvas','');
    canvas.setAttribute('aria-hidden','true');
    E.render(canvas,m,M.demoData(m),false);
    preview.append(canvas);
    const out=E.output(m);
    open.title=m.name+' · Impressão '+out.spec;
    const info=node('span','lib-info');
    info.append(node('strong','',m.name),node('span','lib-spec',out.mm+' · '+m.dpi+' DPI'+(out.angle?' · '+(out.angle===270?'−90':out.angle)+'°':'')));
    if(row.tag)info.append(node('span','lib-tag',row.tag));
    open.append(preview,info);item.append(open);
    if(!example&&row.draft){
      const star=button(row.favorite?'★':'☆','lib-star',()=>favorite(row));
      star.title=(row.favorite?'Remover dos favoritos':'Adicionar aos favoritos')+' · '+m.name;
      star.setAttribute('aria-label',star.title);star.setAttribute('aria-pressed',row.favorite);
      item.append(star);
    }
    const bottom=node('div','lib-bottom');
    if(example){
      bottom.append(button(row.action||'Usar exemplo','lib-link',()=>open.click()));
    }else if(operator){
      bottom.append(node('span','lib-badge lib-live','Publicado'),button('Escolher →','lib-link',()=>open.click()));
    }else{
      const state=row.changed?'Rascunho alterado':row.active?'Publicado':'Rascunho';
      const mark=node('span','lib-badge '+(row.changed?'lib-changed':row.active?'lib-live':''),state);
      if(row.changed)mark.title='A versão em uso pelo operador é diferente deste rascunho.';
      bottom.append(mark,button('Organizar','lib-link',()=>edit(row)));
    }
    item.append(bottom);
    return item;
  }
  function render(){
    for(const btn of filters){
      btn.hidden=operator&&!['all','stars'].includes(btn.dataset.lib);
      btn.setAttribute('aria-pressed',btn.dataset.lib===tab);
    }
    category.hidden=tab==='examples';
    const q=fold(search.value),tag=category.value;
    const source=tab==='examples'?examples:records;
    const matches=source.filter(r=>{
      if(!fold(r.model.name+' '+(r.tag||'')).includes(q))return false;
      if(r.example)return true;
      if(tag&&(tag==='-'?r.tag:tag!=='+'+r.tag))return false;
      return tab==='all'||(tab==='stars'&&r.favorite)||(tab==='live'&&r.active)||
        (tab==='drafts'&&(!r.active||r.changed));
    });
    const count=matches.length,pages=Math.max(1,Math.ceil(count/pageSize));
    page=Math.max(0,Math.min(page,pages-1));
    $('libCount').textContent=count+(count===1?' modelo':' modelos');
    $('libPages').hidden=pages===1;
    $('libPrev').disabled=page===0;$('libNext').disabled=page===pages-1;
    $('libPage').textContent=(page+1)+' de '+pages;
    grid.classList.toggle('lib-examples',tab==='examples');
    grid.classList.toggle('lib-four',count===4);
    grid.replaceChildren(...matches.slice(page*pageSize,(page+1)*pageSize).map(card));
    if(!count){
      const empty=node('div','lib-empty');
      empty.append(node('strong','',tab==='stars'?'Nenhum favorito encontrado':'Nenhum modelo encontrado'));
      const start=!drafts.length&&!operator;
      empty.append(node('span','',start?'Escolha um exemplo ou comece em branco.':tab==='stars'?'Use a estrela na miniatura para marcar um modelo.':'Experimente outro nome ou filtro.'));
      empty.append(button(start?'Ver exemplos':'Mostrar todos','lib-link',()=>filter(start?'examples':'all')));
      grid.append(empty);
    }
    grid.scrollTop=0;
  }
  function filter(next){
    tab=next;page=0;category.value='';search.value='';status();render();
  }
  function show(asOperator){
    operator=asOperator;
    raw=undefined;drafts=[];live=[];records=[];examples=[];publishedRaw='';
    $('libTitle').textContent=operator?'Escolha uma etiqueta':'Galeria de modelos';
    $('libCaption').textContent=operator?'Modelos publicados neste navegador. As miniaturas usam dados de exemplo.':'Clique em um desenho para editar. As miniaturas usam dados de exemplo.';
    $('libFiles').hidden=$('dsNew').hidden=operator;
    filters[0].textContent=operator?'Todos os publicados':'Todos';
    grid.replaceChildren();status();$('libBackup').disabled=true;
    try{
      load();
      const dpi=app.dpi();
      examples=operator?[]:[{model:app.codes(),id:'dsCodes',action:'Usar exemplo com códigos'},
        {model:{...E.example(),dpi},id:'dsDemo'},...L.examples(dpi).map(model=>model.printRotation?{model,id:'dsPortrait',action:'Usar com saída deitada'}:{model})].map(r=>({...r,example:true}));
      filter(operator||drafts.length?'all':'examples');
    }catch(e){failure(e)}
    panel.showModal();
    search.focus();
  }
  filters.forEach(btn=>btn.onclick=()=>filter(btn.dataset.lib));
  search.oninput=category.onchange=()=>{page=0;status();render()};
  $('libPrev').onclick=()=>{page--;render()};
  $('libNext').onclick=()=>{page++;render()};
  $('dsNew').onclick=app.fresh;
  $('dsLibrary').onclick=()=>show(false);
  $('openGallery').onclick=()=>show(true);
  $('libBackup').onclick=()=>{
    try{
      unchanged();
      const content=L.backup(drafts,live);
      app.download('HemoLabel-galeria-'+new Date().toISOString().slice(0,10)+'.json','application/json',content);
      status('Backup dos desenhos salvos gerado. O arquivo inclui textos fixos, imagens e padrões sem senha. Guarde-o em local seguro.');
    }catch(e){failure(e)}
  };
  $('libRestore').onclick=()=>$('libFile').click();
  $('libFile').onchange=async e=>{
    const files=Array.from(e.target.files);e.target.value='';if(!files.length)return;
    try{
      if(files.reduce((total,file)=>total+file.size,0)>24000000)throw Error('Selecione até 24 MB de arquivos por vez.');
      const texts=await Promise.all(files.map(file=>file.text()));
      if(!panel.open||operator)return;
      unchanged();
      const plan=L.restore(texts,drafts),names=plan.added;
      $('libSummary').textContent='Novos rascunhos · '+names.length+'   |   Iguais ignorados · '+plan.skipped+
        '   |   Renomeados · '+plan.renamed+(plan.snapshots?'\nAs versões em uso diferentes do rascunho recebem “em uso na origem” no nome.':'');
      const rows=names.slice(0,80).map(name=>node('li','',name));
      if(names.length>80)rows.push(node('li','', 'Mais '+(names.length-80)+' desenhos.'));
      $('libNames').replaceChildren(...rows);
      $('libConfirm').disabled=!names.length;
      $('libConfirm').onclick=()=>{
        try{
          tab='all';page=0;search.value='';category.value='';
          commit(plan.merged,'Rascunhos adicionados à galeria · '+names.length+'. Nenhum modelo foi publicado.');
        }catch(err){failure(err)}
      };
      $('libReview').showModal();
    }catch(err){if(err instanceof SyntaxError)status('O arquivo não contém JSON válido.',true);else failure(err)}
  };
  $('libReview').onclose=()=>$('libConfirm').onclick=null;
  panel.onclose=()=>{
    if(panel.open)return;
    grid.replaceChildren();records=[];drafts=[];live=[];examples=[];publishedRaw='';
  };
};
