// Organização administrativa. Publicação e edição continuam no Designer.
// Um modelo publicado usa o mesmo nome do seu rascunho no catálogo da 4.x.
window.HemoUnits=(()=>{
  'use strict';
  const key='hemolabel.units.v1',L=LabelLibrary,k=L.key;
  const format='HemoLabel-sector';
  const ensure=(ok,reason='Cadastro de setores inválido. Confira o arquivo selecionado.')=>{if(!ok)throw Error(reason)};
  const str=(v,n)=>typeof v==='string'&&v.trim()===v&&v.length<=n&&!/[\x00-\x1f\x7f]/.test(v);
  const id=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('');
  const find=(list,name)=>list.find(m=>k(m.name)===k(name));
  const has=(unit,name)=>unit.models.some(n=>k(n)===k(name));
  const owner=(list,name)=>list.find(u=>has(u,name));
  function fresh(){
    return {id:id(),name:'',models:[],first:'',copies:0,note:'',batch:true,proof:true,zpl:true,
      brand:{name:'',color:0,logo:''}};
  }
  function clean(u){
    ensure(u&&typeof u.id==='string'&&/^[a-f0-9]{24}$/.test(u.id)&&str(u.name,60)&&u.name,'Use um nome de setor de até 60 caracteres.');
    ensure(Array.isArray(u.models)&&u.models.every(n=>str(n,60)&&n)&&
      new Set(u.models.map(k)).size===u.models.length,'A lista de modelos do setor contém nomes inválidos ou repetidos.');
    ensure(u.first===''||u.models.includes(u.first),'Escolha um modelo inicial que pertença ao setor.');
    ensure(str(u.note,140)&&Number.isInteger(u.copies)&&u.copies>=0&&u.copies<=100&&
      ['batch','proof','zpl'].every(p=>typeof u[p]==='boolean'),'Revise o aviso do setor e a quantidade de cópias.');
    const b=SectorIdentity.clean([{...u.brand,sector:''}])[0];
    const {name,color,logo}=b;
    return {id:u.id,name:u.name,models:u.models.slice(),first:u.first,copies:u.copies,note:u.note,
      batch:u.batch,proof:u.proof,zpl:u.zpl,brand:{name,color,logo}};
  }
  function parse(data){
    ensure(data?.version===1&&Array.isArray(data.list));
    const list=data.list.map(clean),names=list.map(u=>k(u.name)),members=list.flatMap(u=>u.models.map(k));
    ensure(new Set(list.map(u=>u.id)).size===list.length);
    ensure(new Set(names).size===names.length,'Este nome de setor já está em uso.');
    ensure(new Set(members).size===members.length,'Há um modelo em mais de um setor. Revise a seleção.');
    return list;
  }
  const pack=list=>({version:1,list:parse({version:1,list})});
  let rawKey,cache;
  function read(){
    const raw=localStorage.getItem(key);
    if(raw!==rawKey){
      cache=raw===null?[]:parse(JSON.parse(raw));
      rawKey=raw;
    }
    return structuredClone(cache);
  }
  const names=(drafts,live)=>[...new Map([...drafts,...live].map(m=>[k(m.name),m.name])).values()];
  function catalog(drafts,live){
    return names(drafts,live).map(name=>{
      const d=find(drafts,name),p=find(live,name);
      return {name,draft:d,live:p,status:!p?'Rascunho':!d||L.same(d,p)?'Publicado':'Revisão pendente'};
    }).sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'));
  }
  // Um pacote leva um único desenho por nome. Alterações em revisão são identificadas antes de exportar.
  function bundle(unit,drafts,live){
    const models=unit.models.map(n=>{
      const model=find(drafts,n)||find(live,n);
      ensure(model,'O modelo “'+n+'” está ausente. Atualize a seleção do setor antes de continuar.');
      return L.parse(model);
    });
    return {format,version:1,unit:clean(unit),models};
  }
  function incoming(data){
    ensure(data?.format===format&&data.version===1&&Array.isArray(data.models),'Selecione um arquivo de setor da versão 4.5.');
    const unit=clean(data.unit),models=data.models.map(m=>L.parse(m));
    ensure(models.length===unit.models.length&&models.every((m,i)=>k(m.name)===k(unit.models[i])),
      'Os modelos do arquivo não correspondem à lista do setor.');
    return {unit,models};
  }
  const serials=m=>Object.values(m.rules||{}).filter(r=>r.calc==='serial');
  const short=s=>s.slice(0,60).replace(/[\uD800-\uDBFF]$/,'').trim();
  const unique=(name,list)=>find(list,name)?L.available(list,name):name;
  const destination=(original,name,duplicate,pool)=>unique(duplicate?short(name+' · '+original):original,pool);
  function prefixes(models){
    return [...new Map(models.flatMap(serials).map(r=>[r.series,r.prefix])).entries()];
  }
  function sequence(used){
    let series;
    do{series=Array.from(crypto.getRandomValues(new Uint32Array(2))).join('')}while(used.has(series));
    used.add(series);return series;
  }
  function copy(data,name,duplicate,source,replacements){
    const {units,drafts,live}=source, {unit,models}=incoming(data);
    ensure(name&&!find(units,name),'Escolha um nome de setor ainda não utilizado.');
    const pool=[...drafts,...live,...units.flatMap(u=>u.models.map(name=>({name})))];
    const used=new Set([...Object.keys(FieldRules.counters()),...[...pool,...models].flatMap(serials).map(r=>r.series)]);
    const taken=new Set([...pool,...models].flatMap(serials).map(r=>k(r.prefix)));
    const mapping=new Map();
    for(const [old] of prefixes(models)){
      const prefix=replacements.get(old)?.trim();
      ensure(prefix&&str(prefix,16)&&!taken.has(k(prefix)),'Defina um prefixo diferente para cada nova série, com até 16 caracteres.');
      taken.add(k(prefix));mapping.set(old,{series:sequence(used),prefix});
    }
    const added=models.map(model=>{
      model.name=destination(model.name,name,duplicate,pool);
      for(const r of serials(model))Object.assign(r,mapping.get(r.series));
      const copy=L.parse(model);pool.push(copy);return copy;
    });
    const first=unit.models.indexOf(unit.first);
    const result={...unit,id:id(),name,models:added.map(m=>m.name),first:added[first]?.name||''};
    if(duplicate)result.brand.name='';
    return {units:[...units,clean(result)],added};
  }
  // O backup completo pode renomear os rascunhos. Nunca tome um vínculo de outro setor.
  function restore(input,layout,targets,live){
    const here=read(),incoming=parse(input);
    const {models=[],published=[]}=layout?JSON.parse(layout):{};
    const source=[...models,...published];
    let added=0,skipped=0,missing=0;
    for(const u of incoming){
      if(here.some(a=>a.id===u.id||k(a.name)===k(u.name))){skipped++;continue}
      const unit={...u,models:[],first:''};
      for(const name of u.models){
        const i=source.findIndex(m=>k(m.name)===k(name)),target=targets[i];
        const original=source[i],active=target&&find(live,target);
        if(!target||owner(here,target)||active&&!L.same({...original,name:active.name},active)){missing++;continue}
        unit.models.push(target);
        if(k(u.first)===k(name))unit.first=target;
      }
      here.push(unit);added++;
    }
    return {data:pack(here),added,skipped,missing};
  }
  return {key,read,pack,restore,fresh,owner,find,has,bundle,incoming,copy,prefixes,catalog,unique,destination};
})();
