// Dados de configuração e desenho. Este módulo não lê valores do formulário de impressão.
window.HemoWorkspace=(()=>{
  'use strict';
  const L=window.LabelLibrary, $=id=>document.getElementById(id);
  const prefix='hemolabel.', historyKey=prefix+'history.v1', auto=prefix+'recovery.v1.';
  const drafts=prefix+'designer.v2', legacy=prefix+'designer.v1', access=prefix+'admin.v1';
  const preferences=prefix+'preferences.v1', theme=prefix+'theme.v1', simple=prefix+'operator.v1';
  const archive=prefix+'interrupted.v1';
  const names='hemose_compat_responsaveis_v1', journal=prefix+'restore.v1', limit=15;
  const allowed=[HemoUnits.key,SectorIdentity.key,Press.key,Press.links,FieldRules.storage,historyKey,archive,drafts,preferences,theme,simple,names];
  const get=k=>localStorage.getItem(k);
  const put=(k,v)=>{
    if(v===null)localStorage.removeItem(k);
    else localStorage.setItem(k,v);
    if(get(k)!==v)throw Error('O navegador não confirmou a gravação.');
  };
  function ensure(condition,reason='Arquivo incompatível ou incompleto. Confira o backup.'){
    if(!condition)throw Error(reason);
  }
  function explain(e){
    if(e instanceof SyntaxError)return 'Não foi possível ler o arquivo ou os dados locais. Confira o JSON.';
    return e.name==='Error'?e.message:'Não foi possível gravar ou ler os dados. Confira o espaço e as permissões do navegador.';
  }
  // Uma restauração interrompida volta aos valores anteriores antes da leitura dos padrões.
  // O registro só pode escrever nas chaves previstas. Nunca toca na senha ou na etiqueta.
  function rollback(){
    const raw=get(journal);
    if(raw===null)return;
    const previous=JSON.parse(raw);
    ensure(Array.isArray(previous)&&previous.every(pair=>Array.isArray(pair)&&pair.length===2&&
      allowed.includes(pair[0])&&(pair[1]===null||typeof pair[1]==='string')));
    for(const [key] of previous)put(key,null);
    for(const [key,val] of previous)put(key,val);
    put(journal,null);
  }
  let recovered=false,blocked=false;
  try{if(get(journal)!==null){rollback();recovered=true}}catch{blocked=true}
  function ready(){return !blocked&&get(journal)===null}
  function transaction(changes){
    ensure(ready(),'Reabra o sistema para conferir uma restauração pendente.');
    const keys=Object.keys(changes).filter(k=>allowed.includes(k)&&changes[k]!==get(k));
    if(!keys.length)return;
    const before=keys.map(k=>[k,get(k)]);
    put(journal,JSON.stringify(before));
    try{
      for(const k of keys)put(k,changes[k]);
      put(journal,null);
    }catch(e){
      try{rollback()}catch{blocked=true;throw Error('Gravação interrompida. Reabra o sistema antes de continuar.')}
      throw e;
    }
  }
  const array=raw=>{const a=JSON.parse(raw??'[]');ensure(Array.isArray(a));return a};
  const library=()=>array(get(drafts)??get(legacy)).map(L.parse);
  function people(a){
    ensure(Array.isArray(a)&&a.every(n=>typeof n==='string'&&n.trim()),'Confira o cadastro de responsáveis.');
    return a.map(n=>n.trim());
  }
  function record(r){
    ensure(['deleted','version','auto'].includes(r?.kind)&&Number.isSafeInteger(r.time)&&r.time>0&&r.time<8640000000000000);
    return {kind:r.kind,time:r.time,model:L.parse(r.model)};
  }
  const recent=()=>array(get(historyKey)).map(record);
  const archived=()=>array(get(archive)).map(record);
  const autos=()=>Object.keys(localStorage).filter(k=>k.startsWith(auto)).map(key=>{
    const r=record(JSON.parse(get(key)));ensure(r.kind==='auto');return {...r,key};
  });
  const entry=(kind,model)=>({kind,time:Date.now(),model});
  function trim(entries){
    return entries.sort((a,b)=>b.time-a.time).slice(0,limit);
  }
  // Salva a versão antiga antes de substituir ou excluir o rascunho.
  function saveDrafts(list,raw){
    ensure(ready(),'Reabra o HemoLabel para verificar o armazenamento.');
    ensure((get(drafts)??get(legacy))===raw,'Modelos alterados em outra aba. Reabra a lista antes de salvar.');
    const index=new Map(list.map(m=>[L.key(m.name),m])),removed=[];
    for(const old of array(raw).map(L.parse)){
      const next=index.get(L.key(old.name));
      if(!next||!L.same(old,next))removed.push(entry(next?'version':'deleted',old));
    }
    const value=JSON.stringify(list),before=get(historyKey);
    try{
      if(removed.length)put(historyKey,JSON.stringify(trim([...removed,...recent()])));
      put(drafts,value);
    }catch(e){
      if(removed.length&&get(historyKey)!==before)put(historyKey,before);
      throw e;
    }
    return value;
  }
  function checkpoint(){
    // Uma chave por aba impede que uma segunda janela apague o trabalho interrompido.
    const newKey=()=>auto+Date.now()+'-'+Math.random().toString(36).slice(2);
    let key=newKey();
    let timer,pending,last,failed=false;
    const state=text=>{$('dsState').textContent=text};
    function flush(){
      clearTimeout(timer);
      if(!pending)return;
      try{
        const model=JSON.parse(pending);
        if(!model.name.trim())model.name='Sem título';
        put(key,JSON.stringify(entry('auto',L.clean(model))));
        last=pending;pending=null;failed=false;state('Cópia automática');
      }catch{failed=true;state('Falha na cópia');$('dsState').title='Salve ou exporte o modelo antes de fechar. Confira o espaço disponível.'}
    }
    function discard(){
      clearTimeout(timer);pending=null;
      if(last)try{put(key,null);last=null}catch{ /* A cópia continua disponível. */ }
      failed=false;
    }
    function schedule(text){
      if(text===last){clearTimeout(timer);pending=null;state('Cópia automática');return}
      state(failed?'Falha na cópia':'Não salvo');
      if(text===pending&&!failed)return;
      clearTimeout(timer);pending=text;timer=setTimeout(flush,550);
    }
    document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});
    window.addEventListener('pagehide',flush);
    function detach(){
      flush();key=newKey();pending=null;last=null;failed=false;
    }
    return {schedule,discard,flush,detach};
  }
  const captions={auto:'Edição interrompida',deleted:'Excluído',version:'Versão anterior'};
  function showHistory(live){
    const box=$('recoveryList'),msg=$('recoveryMsg');
    msg.textContent='';
    function render(){
      box.replaceChildren();
      const raw=get(historyKey),old=get(archive),history=recent(),imports=archived();
      const items=[...autos(),...imports,...history];
      if(!items.length)box.textContent='Nenhuma cópia disponível neste navegador.';
      for(const item of items.sort((a,b)=>b.time-a.time)){
        const row=document.createElement('div'),info=document.createElement('div');
        const title=document.createElement('strong'),meta=document.createElement('span');
        title.textContent=item.model.name;
        meta.textContent=captions[item.kind]+' · '+new Date(item.time).toLocaleString('pt-BR');
        info.append(title,meta);row.append(info);
        function button(label,handler){
          const b=document.createElement('button');b.textContent=label;
          b.onclick=()=>{try{
            ensure(raw===get(historyKey)&&old===get(archive)&&(!item.key||JSON.stringify(record(item))===JSON.stringify(record(JSON.parse(get(item.key))))),
              'As cópias mudaram em outra aba. Feche e abra o histórico.');
            handler();
          }catch(e){msg.textContent=explain(e)}};
          row.append(b);
        }
        button('Recuperar',()=>{
          const prior=get(drafts)??get(legacy),list=library(),copy=L.parse(item.model);
          copy.name=L.available([...list,...live()],copy.name);
          saveDrafts([...list,copy],prior);
          msg.textContent='“'+copy.name+'” salvo em Designer → Modelos. Confira antes de publicar.';
        });
        button('Apagar',()=>{
          if(!confirm('Apagar definitivamente esta cópia de “'+item.model.name+'”?'))return;
          if(item.key)put(item.key,null);
          else if(imports.includes(item))put(archive,JSON.stringify(imports.filter(x=>x!==item)));
          else put(historyKey,JSON.stringify(history.filter(x=>x!==item)));
          render();notice();msg.textContent='Cópia apagada.';
        });
        box.append(row);
      }
    }
    render();$('recoveries').showModal();
  }
  function notice(){
    try{
      const n=autos().length+archived().length;
      $('recoverNotice').hidden=!n;
      $('recoverNotice').textContent='Ver edições interrompidas ('+n+')';
      $('adminBtn').classList.toggle('hasCopies',n>0);
      $('adminBtn').title=n?'Administração · há edições interrompidas':'Administração';
    }catch{$('recoverNotice').hidden=false;$('recoverNotice').textContent='Conferir cópias locais'}
  }

  const format='HemoLabel-workspace';
  function backup(app){
    ensure(ready()&&app.inSync(),'Reabra o sistema e confira os padrões antes do backup.');
    const data={format,version:1,units:HemoUnits.pack(HemoUnits.read()),identities:SectorIdentity.read(),profiles:Press.read(),links:Press.getLinks(),counters:FieldRules.counters(),exportedAt:new Date().toISOString(),preferences:app.checked(app.prefs()),
      names:people(array(get(names))),drafts:library(),published:app.live(),history:recent(),
      interrupted:[...archived(),...autos().map(record)],theme:document.documentElement.dataset.theme,operator:get(simple)==='1'};
    const url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
    const link=document.createElement('a');link.download='HemoLabel_backup_'+app.date()+'.json';link.href=url;
    link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
    $('backupMsg').textContent='Confira o arquivo em Downloads e guarde uma cópia em local seguro.';
  }
  function snapshot(){
    return JSON.stringify([...allowed,legacy,prefix+'published.v1',access,journal].map(get));
  }
  // Agrupamentos e cópias de modelos entram na mesma transação recuperável.
  function saveUnits(original,units,added=[]){
    ensure($('printer').open&&ready()&&original===snapshot(),'Os dados mudaram. Feche esta janela e reabra o Painel.');
    ensure(!get(prefix+'batch.v1'),'Conclua o lote pendente antes de alterar setores.');
    const changes={[HemoUnits.key]:JSON.stringify(HemoUnits.pack(units))};
    if(added.length){
      const previous=library(),seen=new Set(previous.map(m=>L.key(m.name)));
      const models=added.map(m=>L.parse(m));
      for(const m of models){
        ensure(!seen.has(L.key(m.name)),'Modelo repetido. Reabra o Painel.');seen.add(L.key(m.name));
      }
      changes[drafts]=JSON.stringify([...previous,...models]);
    }
    ensure(snapshot()===original,'Dados alterados em outra aba. Reabra o Painel.');
    transaction(changes);
  }
  function plan(docs,app){
    const original=snapshot(),changes={},lines=[],layouts=[];
    ensure(ready(),'Reabra o sistema para conferir uma restauração pendente.');
    let settings,roster,full,destinations=[];
    ensure(docs.length>0);
    for(const d of docs){
      if(d?.format===format){
        ensure(docs.length===1&&d.version===1&&Array.isArray(d.drafts)&&Array.isArray(d.published)&&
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
    if(settings){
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
      const result=L.restore(layouts,library());
      destinations=result.destinations;
      changes[drafts]=JSON.stringify(result.merged);
      lines.push('Adicionar '+result.added.length+' rascunho(s). '+result.renamed+' renomeado(s) e '+result.skipped+' repetido(s) ignorado(s).');
    }
    if(full){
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
    ensure(!localStorage.getItem('hemolabel.batch.v1'),'Conclua ou encerre o lote pendente antes de restaurar.');
    ensure(snapshot()===original,'Os dados locais mudaram. Selecione os arquivos novamente.');
    return {original,changes,lines};
  }
  function bindTransfer(app){
    const dialog=$('restoreReview'),confirm=$('applyRestore');
    $('backupAll').onclick=()=>{
      try{backup(app)}catch(e){$('backupMsg').textContent=explain(e)}
    };
    $('restoreAll').onclick=()=>$('backupFiles').click();
    $('backupFiles').onchange=async e=>{
      const files=Array.from(e.target.files);e.target.value='';
      if(!files.length)return;
      $('backupMsg').textContent='';
      try{
        ensure(files.length<=100&&files.reduce((sum,f)=>sum+f.size,0)<=20*1024*1024,'Limite de 100 arquivos e 20 MB por vez.');
        const docs=await Promise.all(files.map(async f=>JSON.parse(await f.text())));
        if(!$('printer').open)return;
        const {original,changes,lines}=plan(docs,app);
        $('restoreLines').replaceChildren(...lines.map(line=>{
          const li=document.createElement('li');li.textContent=line;return li;
        }));
        $('restoreMsg').textContent='';
        confirm.onclick=()=>{
          try{
            ensure(!localStorage.getItem('hemolabel.batch.v1'),'Conclua ou encerre o lote pendente antes de restaurar.');
            ensure(snapshot()===original,'Os dados mudaram. Cancele e abra o backup novamente.');
            transaction(changes);
            try{sessionStorage.setItem('hemolabel.restored','1')}catch{}
            location.reload();
          }catch(err){$('restoreMsg').textContent=explain(err)}
        };
        dialog.showModal();
      }catch(err){$('backupMsg').textContent=explain(err)}
    };
    dialog.onclose=()=>confirm.onclick=null;
  }

  // A senha é uma barreira local de interface. A criptografia do formulário é independente.
  const bytes=buf=>Array.from(new Uint8Array(buf));
  async function derive(password,salt){
    ensure(window.crypto?.subtle,'Abra no Chrome ou Edge local para usar senha.');
    const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
    return bytes(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:new Uint8Array(salt)},material,256));
  }
  async function verify(raw,password){
    const saved=JSON.parse(raw);
    ensure(saved?.v===1&&Array.isArray(saved.salt)&&saved.salt.length===16&&Array.isArray(saved.hash)&&saved.hash.length===32,
      'Configuração de acesso inválida. Consulte a equipe de TI.');
    const hash=await derive(password,saved.salt);
    ensure(hash.every((n,i)=>n===saved.hash[i]),'Senha incorreta. Tente novamente.');
  }
  function authorize(open){
    try{
      const raw=get(access);
      if(raw===null){open();return}
      const gate=$('unlock'),form=$('unlockForm');
      form.reset();$('unlockMsg').textContent='';
      form.onsubmit=async e=>{
        e.preventDefault();$('unlockGo').disabled=true;
        const current=form.onsubmit;
        try{
          await verify(raw,$('unlockPass').value);
          if(!gate.open||form.onsubmit!==current)return;
          ensure(get(access)===raw,'A senha mudou. Reabra a administração.');
          gate.close();open();
        }catch(error){$('unlockMsg').textContent=explain(error);$('unlockPass').select()}
        finally{$('unlockGo').disabled=false}
      };
      gate.onclose=()=>{form.reset();form.onsubmit=null};
      gate.showModal();
    }catch(e){alert(explain(e))}
  }
  function operator(value){
    document.body.classList.toggle('operator',value);$('simpleMode').checked=value;
  }
  const wipe=()=>{$('passwordForm').reset();$('accessMsg').textContent=''};
  function prepare(){
    notice();wipe();
    const active=get(access)!==null;
    $('accessTitle').textContent=active?'Senha de administração ativa':'Criar senha de administração';
    $('currentLabel').hidden=$('clearPass').hidden=!active;
    $('modeMsg').textContent='';$('backupMsg').textContent='';
    $('diagnosis').textContent='';
  }
  function bindAccess(){
    $('printer').addEventListener('close',wipe);
    $('simpleMode').onchange=e=>{
      const value=e.target.checked;
      try{put(simple,value?'1':'0');operator(value);$('modeMsg').textContent='Modo salvo neste navegador.'}
      catch(err){operator(!value);$('modeMsg').textContent=explain(err)}
    };
    async function modify(clear){
      $('savePass').disabled=$('clearPass').disabled=true;
      try{
        const old=get(access),password=$('nextPass').value;
        if(old!==null)await verify(old,$('currentPass').value);
        let next=null;
        if(clear){
          if(!confirm('Permitir acesso à Administração sem senha neste navegador?'))return;
        }else{
          ensure(password.trim().length>=8,'Use pelo menos 8 caracteres.');
          ensure(password===$('repeatPass').value,'A confirmação está diferente da nova senha.');
          const salt=bytes(crypto.getRandomValues(new Uint8Array(16)));
          next=JSON.stringify({v:1,salt,hash:await derive(password,salt)});
        }
        ensure($('printer').open&&get(access)===old,'A sessão mudou. Reabra a administração.');
        put(access,next);prepare();
        $('accessMsg').textContent=clear?'Senha removida.':'Senha salva. Ela será pedida no próximo acesso.';
      }catch(e){$('accessMsg').textContent=explain(e)}
      finally{$('savePass').disabled=$('clearPass').disabled=false}
    }
    $('passwordForm').onsubmit=e=>{e.preventDefault();modify(false)};
    $('clearPass').onclick=()=>modify(true);
  }
  function mount(app){
    bindAccess();bindTransfer(app);
    $('recoverNotice').onclick=$('showRecovery').onclick=()=>{
      try{showHistory(app.live)}catch(e){$('adminMsg').textContent=explain(e)}
    };
    $('recoverDone').onclick=()=>$('recoveries').close();
    $('cancelRestore').onclick=()=>$('restoreReview').close();
    $('unlockCancel').onclick=()=>$('unlock').close();
    $('studio').addEventListener('close',notice);
    window.addEventListener('storage',e=>{
      if(e.key===simple)operator(e.newValue==='1');
      if((e.key===access||e.key===null)&&($('printer').open||$('names').open)){
        $('studio').dispatchEvent(new Event('lock-admin'));
        for(const modal of document.querySelectorAll('dialog[open]'))modal.close();
        alert('O acesso mudou em outra aba. Entre novamente para administrar. Confira as edições interrompidas em Backup.');
      }
    });
    try{operator(get(simple)==='1');notice()}catch{}
  }
  function startup(report){
    if(blocked)return report('Armazenamento indisponível ou restauração interrompida. Confira o espaço e reabra o sistema.',true);
    if(recovered)return report('Restauração interrompida. Os dados anteriores foram recuperados. Confira os padrões.',true);
    try{
      if(sessionStorage.getItem('hemolabel.restored')){
        sessionStorage.removeItem('hemolabel.restored');
        report('Restauração concluída. Confira os padrões e a impressora. Revise e publique os desenhos em Designer → Modelos.');
      }else if(autos().length||archived().length)report('Há edições interrompidas. Abra Administração → Backup → Histórico e recuperação.');
    }catch{}
  }
  return {ready,library,snapshot,saveUnits,checkpoint,saveDrafts,people,authorize,prepare,mount,startup};
})();
