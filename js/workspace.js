// Dados de configuração e desenho. Este módulo não lê valores do formulário de impressão.
window.HemoWorkspace=(()=>{
  'use strict';
  const L=window.LabelLibrary, $=id=>document.getElementById(id);
  const {get,put,ready,snapshot,transaction,recovered}=HemoStore;
  const {historyKey,auto,drafts,legacy,access,simple,archive,batch}=HemoStore.keys;
  const limit=15;
  function ensure(condition,reason='Arquivo incompatível ou incompleto. Confira o backup.'){
    if(!condition)throw Error(reason);
  }
  function explain(e){
    if(e instanceof SyntaxError)return 'Não foi possível ler o arquivo ou os dados locais. Confira o JSON.';
    return e.name==='Error'?e.message:'Não foi possível gravar ou ler os dados. Confira o espaço e as permissões do navegador.';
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
  const autos=()=>HemoStore.automatic().map(key=>{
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
    const value=JSON.stringify(list);
    if(removed.length)transaction({
      [historyKey]:JSON.stringify(trim([...removed,...recent()])),[drafts]:value
    });
    else put(drafts,value);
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

  // Agrupamentos e cópias de modelos entram na mesma transação recuperável.
  function saveUnits(original,units,added=[]){
    ensure($('printer').open&&ready()&&original===snapshot(),'Os dados mudaram. Feche esta janela e reabra o Painel.');
    ensure(!get(batch),'Conclua o lote pendente antes de alterar setores.');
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
    bindAccess();
    const transfer=HemoTransfer(app,{ensure,explain,library,people,array,recent,archived,autos,record,trim});
    Maintenance.mount(app,transfer);
    $('recoverNotice').onclick=$('showRecovery').onclick=()=>{
      try{showHistory(app.live)}catch(e){$('adminMsg').textContent=explain(e)}
    };
    $('recoverDone').onclick=()=>$('recoveries').close();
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
    if(HemoStore.blocked)return report('Armazenamento indisponível ou restauração interrompida. Confira o espaço e reabra o sistema.',true);
    if(recovered)return report('Restauração interrompida. Os dados anteriores foram recuperados. Confira os padrões.',true);
    try{
      if(sessionStorage.getItem(HemoStore.restoredKey)){
        sessionStorage.removeItem(HemoStore.restoredKey);
        report('Restauração concluída. Confira os padrões e a impressora. Revise e publique os desenhos em Designer → Modelos.');
      }else if(autos().length||archived().length)report('Há edições interrompidas. Abra Administração → Backup → Histórico e recuperação.');
    }catch{}
  }
  return {ready,library,recent,snapshot,saveUnits,checkpoint,saveDrafts,people,authorize,prepare,mount,startup};
})();
