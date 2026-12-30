// Adaptador da edição HTML. Os nomes persistidos nas versões 4.x permanecem estáveis.
window.HemoStore=(()=>{
  'use strict';
  const prefix='hemolabel.';
  const keys=Object.freeze({
    units:prefix+'units.v1', identities:prefix+'identities.v1', profiles:prefix+'profiles.v1',
    links:prefix+'links.v1', serial:prefix+'serial.v1', historyKey:prefix+'history.v1',
    archive:prefix+'interrupted.v1', drafts:prefix+'designer.v2', legacy:prefix+'designer.v1',
    preferences:prefix+'preferences.v1', theme:prefix+'theme.v1', simple:prefix+'operator.v1',
    names:'hemose_compat_responsaveis_v1', journal:prefix+'restore.v1', auto:prefix+'recovery.v1.',
    access:prefix+'admin.v1', published:prefix+'published.v1', batch:prefix+'batch.v1',
    encrypted:'hemose_label_encrypted_v1', tour:prefix+'tour.44'
  });
  // Nem um arquivo externo nem o diário podem substituir credenciais, publicações ou lotes.
  const allowed=['units','identities','profiles','links','serial','historyKey','archive','drafts',
    'preferences','theme','simple','names'].map(k=>keys[k]);
  const {journal}=keys;
  const get=k=>localStorage.getItem(k);
  const automatic=()=>Object.keys(localStorage).filter(k=>k.startsWith(keys.auto)).sort();
  const snapshot=()=>JSON.stringify([...allowed,keys.legacy,keys.published,keys.access,journal,
    keys.batch,...automatic()].map(k=>[k,get(k)]));
  function footprint(){
    const managed=new Set([...Object.values(keys),keys.batch+'.last',...automatic()]);
    let bytes=0;
    for(const k of managed){
      const v=get(k);
      if(v!==null)bytes+=2*(k.length+v.length);
    }
    return bytes;
  }
  function write(k,v){
    if(v===null)localStorage.removeItem(k);
    else localStorage.setItem(k,v);
    if(get(k)!==v)throw Error('O navegador não confirmou a gravação.');
  }
  function validate(entries){
    if(!Array.isArray(entries)||!entries.every(pair=>Array.isArray(pair)&&pair.length===2&&
       allowed.includes(pair[0])&&(pair[1]===null||typeof pair[1]==='string'))||
       new Set(entries.map(pair=>pair[0])).size!==entries.length)
      throw Error('Registro de recuperação inválido. Preserve o perfil e procure o suporte.');
  }
  function rollback(){
    const raw=get(journal);
    if(raw===null)return;
    const before=JSON.parse(raw);
    validate(before);
    // Liberar primeiro o espaço das versões parciais permite reverter após falta de espaço.
    // Preserve chaves intactas, sobretudo se a gravação de uma delas está falhando.
    const changed=before.filter(([k,v])=>get(k)!==v);
    for(const [k,v] of changed){
      if((get(k)?.length??0)>(v?.length??0))write(k,null);
    }
    for(const [k,v] of changed)if(get(k)!==v)write(k,v);
    write(journal,null);
  }
  let recovered=false,blocked=false;
  try{if(get(journal)!==null){rollback();recovered=true}}catch{blocked=true}
  const ready=()=>!blocked&&get(journal)===null;
  function check(){
    if(!ready())throw Error('Reabra o sistema para conferir uma gravação interrompida.');
  }
  function put(key,value){
    check();
    if(typeof value!=='string'&&value!==null)throw Error('Valor local inválido.');
    if(key===journal)throw Error('Chave reservada para recuperação.');
    write(key,value);
  }
  function transaction(changes){
    check();
    const entries=Object.entries(changes);
    validate(entries);
    const changed=entries.filter(([k,v])=>v!==get(k));
    if(!changed.length)return;
    const previous=JSON.stringify(changed.map(([k])=>[k,get(k)]));
    write(journal,previous);
    try{
      for(const [k,v] of changed)write(k,v);
      write(journal,null);
    }catch(e){
      try{rollback()}catch{blocked=true;throw Error('Gravação interrompida. Reabra o sistema antes de continuar.')}
      throw e;
    }
  }
  return Object.freeze({keys,get,put,automatic,ready,snapshot,footprint,transaction,recovered,
    get blocked(){return blocked}});
})();
