// Verificação local. O relatório usa apenas textos predefinidos, totais e estados.
window.Maintenance=(()=>{
  'use strict';
  const $=id=>document.getElementById(id),S=HemoStore,F=HemoBackupFormat,U=HemoUnits;
  let app,transfer,run=0;
  const info=(n,one,many)=>n+' '+(n===1?one:many);
  function diagnose(){
    const rows=[];
    let counts,bytes;
    function add(label,level,detail,link=''){rows.push({label,level,detail,link})}
    try{
      if(!S.ready()||!app.inSync())throw Error();
      bytes=S.footprint();
      add('Armazenamento','ok','Leitura disponível. Uso estimado de '+size(bytes)+'.');
    }catch{
      add('Armazenamento','stop','Confira as permissões, feche as outras abas e reabra o sistema. Preserve o perfil do navegador.');
    }
    try{
      const data=transfer.values();
      if(data.drafts.length||data.published.length)LabelLibrary.backup(data.drafts,data.published);
      const list=U.catalog(data.drafts,data.published);
      const missing=data.units.list.reduce((n,u)=>n+u.models.filter(name=>!U.find(list,name)).length,0);
      const inactive=data.preferences.startup&&!U.find(data.published,data.preferences.startup);
      counts=[data.units.list.length,data.drafts.length,data.published.length,Object.keys(data.counters).length];
      const unpublished=data.units.list.filter(u=>u.models.length&&!u.models.some(n=>U.find(data.published,n))).length;
      const warnings=[];
      if(missing)warnings.push(info(missing,'vínculo ausente.','vínculos ausentes.'));
      if(unpublished)warnings.push(info(unpublished,'setor sem modelo publicado.','setores sem modelo publicado.'));
      if(inactive)warnings.push('Modelo inicial indisponível.');
      add('Setores e modelos',warnings.length?'warn':'ok',warnings.join(' ')||'Desenhos e vínculos conferidos.',warnings.length?'hub':'');
      const n=data.interrupted.length;
      add('Edições em aberto',n?'warn':'ok',n?info(n,'cópia para revisar.','cópias para revisar.')+' Confira o histórico.':'Nenhuma edição interrompida.',n?'backup':'');
      if(counts[3]&&!navigator.locks)add('Numeração','stop','O navegador não permite reservar números com segurança. Use o Chrome ou Edge local.');
    }catch{
      add('Dados e configurações','stop','Não foi possível ler todos os dados. Preserve o perfil e procure o suporte.');
    }
    try{
      const pending=S.get(S.keys.batch)!==null;
      add('Impressão em lote',pending?'stop':'ok',pending?'Há um lote local. Confira a fila e o papel antes de retomar na origem.':'Nenhum lote pendente neste navegador.');
    }catch{add('Impressão em lote','stop','Não foi possível verificar se há lote pendente.')}
    if(!window.crypto?.subtle)add('Integridade','stop','Abra a edição local no Chrome ou Edge para conferir o arquivo.');
    const level=rows.some(r=>r.level==='stop')?'stop':rows.some(r=>r.level==='warn')?'warn':'ok';
    return {level,counts,rows};
  }
  const size=n=>n>=1048576?(n/1048576).toLocaleString('pt-BR',{maximumFractionDigits:2})+' MB':Math.ceil(n/1024)+' KB';
  const words={ok:'Em ordem',warn:'Revisar',stop:'Atenção'};
  const status={ok:'Sem pendências locais',warn:'Revise antes de migrar',stop:'Aguarde para mudar de PC'};
  const fields=['Setores','Rascunhos','Publicados','Séries iniciadas'];
  function el(tag,cls,text){
    const node=document.createElement(tag);node.className=cls;node.textContent=text;return node;
  }
  function totals(target,values){
    target.replaceChildren();target.hidden=!values;
    if(!values)return;
    values.forEach((v,i)=>{
      const cell=el('div','','');cell.append(el('strong','',v),el('span','',fields[i]));target.append(cell);
    });
  }
  function refresh(){
    ++run;
    $('checkMsg').textContent='';
    const {level,counts,rows}=diagnose();
    $('pcIcon').setAttribute('d',level==='ok'?'M8 12l3 3 5-6':'M12 7v5M12 16h.01');
    $('pcState').textContent=status[level];$('pcSummary').dataset.state=level;
    $('pcTime').textContent='Conferido às '+new Date().toLocaleTimeString('pt-BR');
    totals($('pcTotals'),counts);
    $('pcRows').replaceChildren(...rows.map(row=>{
      const line=el('div','pcLine',''),desc=el('div','','');
      desc.append(el('strong','',row.label),el('span','',row.detail));
      const badge=el(row.link?'button':'span','pcBadge',words[row.level]);
      badge.dataset.state=row.level;
      if(row.link)badge.onclick=()=>app.pane(row.link);
      line.append(desc,badge);return line;
    }));
    $('pcDownload').disabled=level==='stop';
  }
  function report(){
    const {level,counts,rows}=diagnose();
    const lines=['HemoLabel '+F.release+' | Conferência local',new Date().toLocaleString('pt-BR'),status[level],''];
    if(counts)fields.forEach((name,i)=>lines.push(name+' · '+counts[i]));
    for(const r of rows)lines.push('',r.label+' · '+words[r.level],r.detail);
    lines.push('','O relatório não é um backup. A fila e a impressão física precisam de conferência no posto.');
    F.download(new Blob(['\ufeff',lines.join('\r\n')],{type:'text/plain;charset=utf-8'}),'HemoLabel_diagnostico_'+app.date()+'.txt');
  }
  async function inspect(e){
    const files=Array.from(e.target.files);e.target.value='';
    if(!files.length)return;
    const token=++run;
    const message=$('checkMsg');
    message.textContent='Conferindo o arquivo no computador…';
    try{
      const review=await transfer.inspect(files,true);
      if(token!==run||!$('printer').open||$('maintenance').hidden)return;
      const {full,checked,lines}=review;
      const when=new Date(full.exportedAt);
      $('inspectionDate').textContent=(checked?'HemoLabel '+full.release:'Formato anterior')+
        (Number.isFinite(when.getTime())?' · '+when.toLocaleString('pt-BR'):'');
      const summary=$('inspectionState');
      summary.dataset.state=checked?'ok':'warn';
      summary.textContent=checked?'Integridade e estrutura conferidas':'Estrutura conferida • sem verificação de integridade';
      let comparison;
      try{
        const same=F.matches(full,JSON.parse(JSON.stringify(transfer.values())));
        comparison=same?'Os dados do arquivo coincidem com os dados locais incluídos no backup.':
          'Os dados diferem deste computador. Se este é o posto de origem, baixe um novo backup antes de migrar.';
      }catch{comparison='A comparação com os dados deste computador está indisponível.'}
      $('inspectionNote').textContent=comparison;
      totals($('inspectionTotals'),[full.units?.list.length??'—',full.drafts.length,full.published.length,
        full.counters?Object.keys(full.counters).length:'—']);
      $('inspectionLines').replaceChildren(...lines.slice(1).map(s=>el('li','',s)));
      $('inspectionDetails').open=false;
      $('inspectionBatch').hidden=S.get(S.keys.batch)===null;
      message.textContent='';
      $('inspection').showModal();$('inspection').scrollTop=0;
    }catch(err){if(token===run){message.textContent=transfer.explain(err);message.scrollIntoView({block:'nearest'})}}
  }
  function mount(api,t){
    app=api;transfer=t;
    $('pcRefresh').onclick=refresh;
    $('goMaintenance').onclick=()=>app.pane('maintenance');
    $('pcReport').onclick=report;
    $('pcRestore').onclick=()=>app.pane('backup');
    $('pcDownload').onclick=async()=>{
      $('pcDownload').disabled=true;
      try{$('checkMsg').textContent=await transfer.download()}
      catch(err){$('checkMsg').textContent=transfer.explain(err)}
      finally{$('pcDownload').disabled=diagnose().level==='stop'}
    };
    $('pcCheck').onclick=()=>$('pcFile').click();
    $('pcFile').onchange=inspect;
    $('inspectionClose').onclick=()=>$('inspection').close();
    $('inspection').addEventListener('close',()=>$('inspectionLines').replaceChildren());
    $('printer').addEventListener('close',()=>{run++;$('checkMsg').textContent=''});
    addEventListener('storage',e=>{
      if(!$('printer').open||$('maintenance').hidden)return;
      if(e.key&&!(Object.values(S.keys).includes(e.key)||e.key.startsWith(S.keys.auto)))return;
      if($('inspection').open)$('inspection').close();
      refresh();$('checkMsg').textContent='Os dados mudaram em outra aba. Confira novamente o arquivo.';
    });
  }
  return {mount,refresh};
})();
