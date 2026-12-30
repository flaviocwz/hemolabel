// Preparação e aplicação da migração. O plano é calculado sem gravar.
window.HemoTransfer=function(app,repository){
  'use strict';
  const {ensure,explain,library,people,array,recent,archived,autos,record,trim}=repository;
  const {get,ready,snapshot,transaction}=HemoStore;
  const {historyKey,archive,drafts,preferences,theme,simple,names,batch}=HemoStore.keys;
  const L=LabelLibrary,F=HemoBackupFormat,{format}=F,$=id=>document.getElementById(id);
  const changed='Os dados mudaram. Cancele e abra o backup novamente.';
  const waitBatch='Conclua ou encerre o lote pendente antes de restaurar.';
  function values(){
    ensure(ready()&&app.inSync(),'Reabra o sistema e confira os padrões antes do backup.');
    return {versions:Versions.read(),units:HemoUnits.pack(HemoUnits.read()),identities:SectorIdentity.read(),profiles:Press.read(),links:Press.getLinks(),counters:FieldRules.counters(),preferences:app.checked(app.prefs()),
      names:people(array(get(names))),drafts:library(),published:app.live(),history:recent(),
      interrupted:[...archived(),...autos().map(record)],theme:document.documentElement.dataset.theme,operator:get(simple)==='1'};
  }
  function plan(docs){
    const original=snapshot(),changes={},lines=[],layouts=[];
    ensure(ready(),'Reabra o sistema para conferir uma restauração pendente.');
    let settings,roster,full,destinations=[];
    ensure(docs.length>0);
    for(const d of docs){
      if(d?.format===format){
        ensure(docs.length===1&&[1,F.version].includes(d.version)&&Array.isArray(d.drafts)&&Array.isArray(d.published)&&
          Array.isArray(d.history)&&Array.isArray(d.interrupted)&&['dark','light'].includes(d.theme)&&typeof d.operator==='boolean');
        full=d;settings=app.checked(d.preferences);roster=people(d.names);
        if(d.drafts.length||d.published.length)layouts.push(L.backup(d.drafts,d.published));
      }else if(d?.app==='HemoLabel'){
        ensure(!settings,'Escolha apenas um arquivo de configurações.');settings=app.checked(d);
      }else if(d?.app==='HEMOSE'&&d.type==='compatibility-responsibles'&&d.version===1){
        ensure(!roster,'Escolha apenas um cadastro.');roster=people(d.names);
      }else if(d?.format==='HemoLabel-library'||d?.format==='HemoLabel-layout'){
        layouts.push(JSON.stringify(d));
      }else throw Error('Selecione um backup completo ou arquivos JSON do HemoLabel.');
    }
    const result=layouts.length?L.restore(layouts,library()):null;
    if(settings){
      if(full&&settings.startup&&layouts.length){
        const {models=[],published=[]}=JSON.parse(layouts[0]);
        const i=[...models,...published].findIndex(m=>L.key(m.name)===L.key(settings.startup));
        if(i>=0)settings.startup=result.destinations[i];
        else delete settings.startup;
      }
      changes[preferences]=JSON.stringify(settings);
      lines.push('Substituir os padrões, campos e impressora. Fila de origem: '+(settings.printer||'sem padrão')+'.');
      if(settings.startup)lines.push('Confira o modelo inicial “'+settings.startup+'” após revisar as publicações.');
    }
    if(roster){
      const merged=people(array(get(names))),before=merged.length,keys=new Set(merged.map(L.key));
      for(const n of roster)if(!keys.has(L.key(n))){keys.add(L.key(n));merged.push(n)}
      changes[names]=JSON.stringify(merged.sort((a,b)=>a.localeCompare(b,'pt-BR')));
      lines.push('Adicionar '+(merged.length-before)+' responsável(is). Manter os atuais.');
    }
    if(layouts.length){
      destinations=result.destinations;
      changes[drafts]=JSON.stringify(result.merged);
      lines.push('Adicionar '+result.added.length+' rascunho(s). '+result.renamed+' renomeado(s) e '+result.skipped+' repetido(s) ignorado(s).');
    }
    if(full){
      if(full.versions!==undefined){
        const {items,count}=Versions.merge(full.versions,layouts[0],destinations);
        if(count)changes[HemoStore.keys.versions]=JSON.stringify(items);
        if(full.versions.length)lines.push('Versões nomeadas a adicionar: '+count+'. As anteriores serão mantidas.');
      }
      if(full.units!==undefined){
        const {data,added,skipped,missing}=HemoUnits.restore(full.units,layouts[0],destinations,app.live());
        if(added)changes[HemoUnits.key]=JSON.stringify(data);
        lines.push('Adicionar '+added+' setor(es). Manter '+skipped+' já existentes. Vínculos não aplicados: '+missing+'. Confira o Painel.');
      }
      if(full.identities!==undefined){
        const result=SectorIdentity.restore(full.identities,layouts[0],destinations,app.live());
        if(result.count){
          changes[SectorIdentity.key]=JSON.stringify(result.list);
          lines.push('Aplicar '+result.count+' identidade(s) visual(is) aos modelos correspondentes. Revisar em Aparência.');
        }
        if(result.skipped)lines.push('Identidades sem modelo ou com publicação local diferente, mantidas de fora: '+result.skipped+'.');
      }
      if(full.profiles!==undefined){
        const profiles=Press.sanitize(full.profiles);
        changes[Press.key]=JSON.stringify({...profiles,active:'',list:profiles.list.map(p=>({...p,approved:false}))});
        lines.push('Substituir perfis por '+profiles.list.length+' perfil(is). Confira a impressora e reative após testar.');
      }
      if(full.links!==undefined){
        changes[Press.links]=JSON.stringify(Press.validLinks(full.links));lines.push('Substituir vínculos de planilhas.');
      }
      if(full.counters!==undefined){
        const here=FieldRules.counters(),incoming=FieldRules.counters(full.counters);
        for(const [id,n] of Object.entries(incoming))here[id]=Math.max(here[id]||0,n);
        if(Object.keys(incoming).length){
          changes[FieldRules.storage]=JSON.stringify(here);
          lines.push('Manter o maior número reservado de cada série. Continue a emissão em apenas um PC.');
        }
      }
      changes[theme]=full.theme;changes[simple]=full.operator?'1':'0';
      const current=recent(),imports=archived(),incoming=[];
      const seen=new Set([...current,...imports,...autos().map(record)].map(r=>JSON.stringify(r)));
      for(const [items,isAuto] of [[full.interrupted,true],[full.history,false]]){
        for(const item of items){
          const r=record(item),id=JSON.stringify(r);
          ensure((r.kind==='auto')===isAuto);
          if(seen.has(id))continue;
          seen.add(id);
          (isAuto?imports:incoming).push(r);
        }
      }
      const merged=trim([...current,...incoming]);
      changes[archive]=JSON.stringify(imports);
      if(full.interrupted.length)lines.push('Edições interrompidas no arquivo: '+full.interrupted.length+'. Confira em Histórico e recuperação.');
      changes[historyKey]=JSON.stringify(merged);
      lines.push('Usar tema '+(full.theme==='dark'?'escuro':'claro')+' e modo '+(full.operator?'simplificado':'completo')+'.');
      lines.push('Manter as '+merged.length+' cópias mais recentes no histórico combinado. '+(current.length+incoming.length-merged.length)+' fora do limite.');
    }
    ensure(snapshot()===original,'Os dados locais mudaram. Selecione os arquivos novamente.');
    return {original,changes,lines};
  }
  // Um mesmo validador atende ao ensaio e à restauração. Só a confirmação aplica o plano.
  async function inspect(files,onlyFull){
    const original=snapshot();
    const docs=await F.read(files);
    const full=docs.find(d=>d?.format===format);
    if(onlyFull)ensure(files.length===1&&full,'Selecione um backup completo do HemoLabel. Um arquivo de setor ou de configurações é parcial.');
    const checked=full?await F.verify(full):false;
    const review=plan(docs);
    ensure(original===review.original,changed);
    if(full){
      review.lines.unshift(checked?'Backup '+full.release+' · integridade conferida com SHA-256.':
        'Formato anterior · estrutura conferida. Este arquivo não possui soma de integridade.');
    }
    return {...review,checked,full};
  }
  async function download(){
    ensure(!HemoStore.practice,'O backup completo só está disponível em produção.');
    const original=snapshot(),data=values();
    const doc=await F.create(data);
    ensure($('printer').open&&snapshot()===original,'Os dados mudaram. Gere uma nova cópia.');
    // Não distribuir um arquivo que o próprio leitor rejeitaria.
    plan([doc]);
    const stamp=new Date(doc.exportedAt).toTimeString().slice(0,8).replaceAll(':','');
    F.download(new Blob([JSON.stringify(doc)],{type:'application/json'}),'HemoLabel_backup_'+app.date()+'_'+stamp+'.json');
    return 'Confira o arquivo em Downloads. Em Manutenção, use Conferir backup antes de mudar de PC.';
  }
  const dialog=$('restoreReview'),confirm=$('applyRestore');
  let attempt=0;
  $('backupAll').onclick=async()=>{
    $('backupAll').disabled=true;
    try{$('backupMsg').textContent=await download()}
    catch(err){$('backupMsg').textContent=explain(err)}
    finally{$('backupAll').disabled=false}
  };
  $('restoreAll').onclick=()=>$('backupFiles').click();
  $('backupFiles').onchange=async e=>{
    const files=Array.from(e.target.files);e.target.value='';
    if(!files.length)return;
    const request=++attempt;
    $('backupMsg').textContent='';
    try{
      ensure(!HemoStore.practice,'A restauração está desativada no treinamento.');
      const review=await inspect(files,false);
      if(request!==attempt||!$('printer').open||$('backup').hidden)return;
      ensure(get(batch)===null,waitBatch);
      $('restoreLines').replaceChildren(...review.lines.map(line=>{
        const li=document.createElement('li');li.textContent=line;return li;
      }));
      $('restoreMsg').textContent='';
      confirm.onclick=async()=>{
        if(confirm.disabled)return;
        confirm.disabled=true;
        try{
          const validate=()=>{
            ensure(dialog.open&&$('printer').open&&request===attempt,'Reabra a Administração e selecione novamente o arquivo.');
            ensure(get(batch)===null,waitBatch);
            ensure(snapshot()===review.original,changed);
          };
          validate();
          const apply=()=>{
            validate();
            transaction(review.changes);
            try{sessionStorage.setItem(HemoStore.restoredKey,'1')}catch{}
            location.reload();
          };
          // Compartilha a fila já usada pelo emissor para não recuar uma série durante a troca.
          if(navigator.locks)await navigator.locks.request('hemolabel-serial',apply);
          else apply();
        }catch(err){$('restoreMsg').textContent=explain(err);confirm.disabled=false}
      };
      confirm.disabled=false;
      dialog.showModal();dialog.scrollTop=0;
    }catch(err){if(request===attempt)$('backupMsg').textContent=explain(err)}
  };
  $('cancelRestore').onclick=()=>dialog.close();
  dialog.onclose=()=>{if(!dialog.open)confirm.onclick=null};
  $('printer').addEventListener('close',()=>{attempt++;$('backupMsg').textContent='';$('restoreLines').replaceChildren()});
  return {values,inspect,download,explain};
};
