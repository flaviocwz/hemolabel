// Catálogo local. Os dados de organização ficam fora do desenho enviado à impressão.
window.LabelLibrary=(()=>{
  'use strict';
  const E=window.LabelEngine;
  const clean=m=>E.parse(JSON.stringify(m));
  const key=name=>name.trim().toLowerCase();
  const same=(m,n)=>JSON.stringify(clean(m))===JSON.stringify(clean(n));
  function parse(m){
    const model=clean(m);
    if(!Object.hasOwn(m,'catalog'))return model;
    const c=m.catalog;
    if(!c||typeof c.category!=='string'||c.category.length>40||/[\x00-\x1f]/.test(c.category)||
      typeof c.favorite!=='boolean')throw Error('Categoria ou favorito inválido no arquivo.');
    return {...model,catalog:{category:c.category.trim(),favorite:c.favorite}};
  }
  function label(base,suffix){
    const short=base.slice(0,60-suffix.length).replace(/[\uD800-\uDBFF]$/,'').trimEnd();
    return short+suffix;
  }
  function available(list,name){
    const used=new Set(list.map(m=>key(m.name)));
    for(let n=1;;n++){
      const candidate=label(name,n===1?' · cópia':' · cópia '+n);
      if(!used.has(key(candidate)))return candidate;
    }
  }
  function unique(models){
    if(new Set(models.map(m=>key(m.name))).size!==models.length)
      throw Error('Há nomes repetidos no arquivo. Selecione um backup original da galeria.');
    return models;
  }
  function backup(drafts,live){
    const models=unique(drafts.map(parse));
    const byName=new Map(models.map(m=>[key(m.name),m]));
    // Um desenho já presente entre os rascunhos dispensa uma segunda cópia.
    const published=unique(live.map(clean)).filter(m=>{
      const draft=byName.get(key(m.name));
      return !draft||!same(draft,m);
    });
    if(!models.length&&!published.length)throw Error('Salve pelo menos um modelo para fazer o backup.');
    return JSON.stringify({format:'HemoLabel-library',version:1,models,published});
  }
  function restore(texts,local){
    const documents=texts.map(text=>JSON.parse(text));
    const singleFiles=documents.every(doc=>doc?.format==='HemoLabel-layout');
    if(!singleFiles&&documents.length!==1)
      throw Error('Selecione um backup por vez ou apenas arquivos de modelo individuais.');
    const data=singleFiles?{format:'HemoLabel-library',version:1,models:documents,published:[]}:documents[0];
    if(data?.format!=='HemoLabel-library'||data.version!==1||!Array.isArray(data.models)||
      !Array.isArray(data.published)||!(data.models.length+data.published.length))
      throw Error('Escolha um backup da galeria. Para um desenho individual, use Importar JSON.');
    // Valida o conjunto inteiro antes de criar o plano. Nada é gravado nesta etapa.
    const incoming=singleFiles?data.models.map(parse):unique(data.models.map(parse));
    const originals=new Map(incoming.map(m=>[key(m.name),m]));
    const snapshots=unique(data.published.map(clean)).map(m=>{
      const draft=originals.get(key(m.name));
      return {...m,name:label(m.name,' · em uso na origem'),catalog:{category:draft?.catalog?.category||'',favorite:false}};
    });
    const merged=local.slice(), existing=new Map(merged.map(m=>[key(m.name),m]));
    const added=[],destinations=[];
    let skipped=0,renamed=0;
    for(const m of [...incoming,...snapshots]){
      const base=m.name.trim();
      let name=base,duplicate=false;
      for(let n=2;existing.has(key(name));n++){
        if(same(existing.get(key(name)),{...m,name:existing.get(key(name)).name})){
          duplicate=true;break;
        }
        if(n>10000)throw Error('Há muitos nomes semelhantes. Revise o backup.');
        name=label(base,' ('+n+')');
      }
      // Preserve a associação entre a aparência do setor e o nome de destino.
      destinations.push(duplicate ? existing.get(key(name)).name : name);
      if(duplicate){skipped++;continue}
      if(name!==base)renamed++;
      const item={...m,name};
      existing.set(key(name),item);merged.push(item);added.push(name);
    }
    return {merged,added,skipped,renamed,destinations,snapshots:snapshots.length};
  }
  function examples(dpi){
    const a=E.item;
    const field=(id,title,type='text')=>({id,title,type,initial:'',options:[],required:true});
    const stock={...E.empty(),name:'Estoque • Lote e validade',w:80,h:50,dpi,
      fields:[field('extra_product','Produto'),field('extra_lot','Lote'),field('extra_valid','Validade','date')],
      items:[
        a('box',3,3,74,9,{fill:true}),a('text',6,4,68,7,{text:'CONTROLE DE ESTOQUE',size:4.2,white:true}),
        a('text',4,14,45,4,{text:'PRODUTO',size:2.6}),a('field',4,18,46,7,{field:'extra_product',size:4.5}),
        a('line',4,26,45,.4),a('text',4,28,18,4,{text:'LOTE',size:2.6}),
        a('field',4,32,21,8,{field:'extra_lot',size:3.6}),
        a('text',26,28,24,4,{text:'VALIDADE',size:2.6}),
        a('field',26,32,24,8,{field:'extra_valid',size:3.5}),
        a('matrix',51,14,26,27,{field:'extra_lot',fixed:false,text:'TESTE'})
      ]};
    const shipping={...E.empty(),name:'Expedição • Destino',w:100,h:60,dpi,
      fields:[field('extra_volume','Volume'),field('extra_sector','Setor de destino')],
      items:[
        a('icon',4,3,10,10,{icon:'Hospital'}),a('text',17,4,56,8,{text:'DESTINO',size:5}),
        a('field',72,4,24,8,{field:'sent',size:3.4,align:'right'}),
        a('line',4,15,92,.6),a('field',4,18,59,8,{field:'institution',size:4.4}),
        a('text',4,29,56,4,{text:'SETOR',size:2.7}),a('field',4,33,58,7,{field:'extra_sector',size:4.1}),
        a('box',4,42,58,10),a('text',6,43,19,8,{text:'VOLUME',size:3.2}),
        a('field',26,43,34,8,{field:'extra_volume',size:4.2,align:'right'}),
        a('qr',65,19,31,31,{field:'extra_volume',fixed:false,text:'TESTE'})
      ]};
    const portrait={...E.empty(),name:'Rastreio vertical',w:60,h:100,dpi,items:[
      a('box',3,3,54,12,{fill:true}),
      a('icon',5,5,8,8,{white:true}),
      a('text',15,5,39,8,{text:'RASTREIO',size:5.1,white:true}),
      a('text',4,18,52,5,{text:'NÚMERO DA BOLSA',size:3}),
      a('field',4,23,52,10,{field:'bag',size:6.4}),
      a('barcode',3,34,54,13,{field:'bag',fixed:false}),
      a('line',3,50,54,.4),
      a('text',4,52,52,5,{text:'INSTITUIÇÃO',size:2.7}),
      a('field',4,57,52,6,{field:'institution',size:3.5}),
      a('line',3,65,54,.4),
      a('icon',4,69,7,7,{icon:'Calendário'}),
      a('text',4,77,27,5,{text:'DATA DE ENVIO',size:2.7}),
      a('field',4,82,27,7,{field:'sent',size:4}),
      a('qr',32,67,25,25,{field:'bag',fixed:false})
    ]};
    E.setRotation(portrait,90);
    return [stock,shipping,portrait];
  }
  return {clean,parse,key,same,available,backup,restore,examples};
})();
