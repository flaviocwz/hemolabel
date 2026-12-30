// Compara a configuração local com o modelo e a mídia informada. Não detecta o rolo físico.
window.Readiness=(()=>{
  'use strict';
  const $=id=>document.getElementById(id),U=HemoUnits,E=LabelEngine;
  let app,pane,attempt=0;
  const fmt=g=>g.dual?'80 × 120 mm · referência':g.w+' × '+g.h+' mm';
  const node=(tag,cls,s)=>{
    const n=document.createElement(tag);n.className=cls;n.textContent=s;return n;
  };
  function output(model=app.pub.active){
    const mode=$('model').value,dpi=model?.dpi||+$('dpi').value,g=Press.geometry(model,mode,dpi);
    const p=Press.current(),queue=app.queue();
    const issues=[],hints=[];
    if(!queue)hints.push('Selecione a fila da impressora.');
    if(!p)hints.push('Sem perfil ativo. Compare o rolo e a resolução no equipamento.');
    if(g.dual&&dpi!==203)issues.push('Segmento + Bolsa tem referência de 203 DPI. Confira a resolução.');
    if(!g.dual&&g.w>110)hints.push('Confira a largura útil da cabeça de impressão.');
    try{Press.checkProfile(p,g,dpi,queue||undefined)}catch(e){issues.push(e.message)}
    if(p&&p.dpi!==dpi&&!g.dual&&(p.w!==g.w||p.h!==g.h))issues.push('O tamanho do rolo também difere da saída.');
    const label=model?.name||({dual:'Segmento + Bolsa',modern:'Moderno',standard:'Padrão'})[mode];
    const media=p?[p.device,({gap:'Intervalo',mark:'Marca preta',continuous:'Contínuo'})[p.media],
      p.method==='direct'?'Térmica direta':'Ribbon'].join(' · '):'Sem perfil ativo';
    const profile=p?p.name+' · '+p.w+' × '+p.h+' mm · '+p.dpi+' DPI':'Conferência manual';
    return {label,g,dpi,p,queue,issues,hints,profile,media};
  }
  function show(){
    const dlg=$('outCheck');
    attempt++;$('outResult').textContent='';$('outProbe').disabled=false;
    $('outRows').replaceChildren();
    try{
      const {label,g,dpi,p,queue,issues,hints,profile,media}=output();
      $('outName').textContent=label;
      const turn=g.dual?'Giro 90°':g.turn||'Sem giro';
      const rows=[['Saída da etiqueta',fmt(g)+' · '+turn+' · '+dpi+' DPI'],['Perfil',profile],
        ['Equipamento e mídia',media],['Fila escolhida',queue||'Nenhuma fila selecionada']];
      if(p)rows.push(['Deslocamento','X '+p.x+' mm · Y '+p.y+' mm']);
      for(const [k,v] of rows)$('outRows').append(node('dt','',k),node('dd','',v));
      const result=$('outState');
      result.dataset.kind=issues.length?'conflict':hints.length?'review':'match';
      result.textContent=[issues.length?'Ajuste necessário.':hints.length?'Confira o posto.':'Perfil e modelo compatíveis.',...issues,...hints].join(' ');
    }catch{
      $('outName').textContent='Revisar configuração';$('outState').dataset.kind='conflict';
      $('outState').textContent='Não foi possível ler o perfil. Abra os ajustes da impressora.';
      $('outProbe').disabled=true;
    }
    if(!dlg.open)dlg.showModal();
  }
  function dependencies(){
    const dialog=$('linksReview'),pick=$('linksPick'),area=$('linksList');
    try{
      const groups=U.read(),catalog=U.catalog(HemoWorkspace.library(),app.pub.list());
      pick.replaceChildren(new Option('Todos os modelos',''),...groups.map(g=>new Option(g.name,g.id)),new Option('Modelos avulsos','loose'));
      function draw(){
        area.replaceChildren();
        const group=groups.find(g=>g.id===pick.value);
        const names=group?group.models:catalog.filter(m=>!pick.value||!U.owner(groups,m.name)).map(m=>m.name);
        const info=$('linksInfo');
        info.textContent=group?'Abertura • '+(group.first||'Primeiro publicado')+' · Cópias • '+(group.copies||'Padrão geral'):
          'Configuração local dos modelos salvos no Designer. A comparação usa a publicação atual ou, na ausência dela, o rascunho.';
        if(!names.length)area.append(node('p','','Nenhum desenho neste grupo.'));
        for(const name of names){
          const item=U.find(catalog,name),owner=U.owner(groups,name);
          const block=node('details','depRow',''),title=node('summary','','');
          title.append(node('strong','',name),node('span','',item?.status||'Vínculo ausente'));
          block.append(title);area.append(block);
          const model=item?.live||item?.draft;
          if(!model){block.append(node('p','','Abra Configurar no Painel e revise a seleção.'));continue}
          const {g,dpi,issues,hints}=output(model);
          const rules=Object.values(model.rules||{}),codes=model.items.filter(LabelMedia.isCode).length;
          const bound=new Set(model.items.filter(LabelMedia.binding).map(el=>el.field));
          const loose=model.fields.filter(f=>!bound.has(f.id));
          const stats=[(owner?.name||'Avulso'),fmt(g),dpi+' DPI',g.turn].join(' · ');
          block.append(node('p','',stats),node('p','',[
            model.tabs?model.tabs.length+' aba(s)':'Formulário original',model.fields.length+' campo(s) próprios',rules.length+' regra(s)',codes+' código(s)',
            rules.some(r=>r.calc==='serial')?'Numeração automática':'Sem série'].join(' · ')));
          if(loose.length)block.append(node('p','','Só no formulário • '+loose.map(f=>f.title).join(', ')));
          const combined=[...issues,...hints];
          block.append(node('div','depHint',combined.join(' ')||'Compatível com o perfil ativo.'));
          if(item.draft){
            const open=node('button','','Abrir no Designer');
            open.onclick=()=>{dialog.close();$('printer').dispatchEvent(new CustomEvent('unit-design',{detail:name}))};
            block.append(open);
          }
        }
        if(area.firstElementChild?.tagName==='DETAILS')area.firstElementChild.open=true;
      }
      pick.onchange=draw;draw();dialog.showModal();
    }catch(e){$('hubMsg').textContent='Confira os modelos e perfis em Manutenção. '+e.message}
  }
  function mount(station,go){
    app=station;pane=go;
    $('checkOutput').onclick=show;
    $('outProbe').onclick=async()=>{
      const token=++attempt;
      $('outProbe').disabled=true;$('outResult').textContent='Consultando as filas no QZ Tray…';
      try{
        const q=await app.find();
        if(token!==attempt||!$('outCheck').open)return;
        show();$('outResult').textContent=q?'Fila localizada no QZ Tray. Nenhuma etiqueta enviada.':'Escolha uma fila em Impressora.';
      }catch(e){if(token===attempt)$('outResult').textContent='Não foi possível confirmar a fila. '+e.message}
      finally{if(token===attempt)$('outProbe').disabled=false}
    };
    $('outSettings').onclick=()=>{$('outCheck').close();$('queueSummary').click()};
    $('outCheck').onclose=()=>{attempt++};
    $('linksBtn').onclick=dependencies;
    $('linksReview').onclose=()=>{$('linksPick').onchange=null;$('linksList').replaceChildren()};
    $('linksForms').onclick=()=>{$('linksReview').close();pane('sectors')};
    $('linksPrinter').onclick=()=>{$('linksReview').close();pane('queues')};
  }
  return {mount,output};
})();
