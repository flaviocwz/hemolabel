// Marcos nomeados são independentes do histórico rotativo e da publicação.
window.Versions=(()=>{
  'use strict';
  const S=HemoStore,L=LabelLibrary,E=LabelEngine,key=S.keys.versions;
  const $=id=>document.getElementById(id);
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function read(items=JSON.parse(S.get(key)??'[]')){
    const seen=new Set();
    if(!Array.isArray(items))throw Error('Arquivo de versões inválido.');
    return items.map(v=>{
      if(!v||typeof v.id!=='string'||!/^[a-f0-9]{24}$/.test(v.id)||seen.has(v.id)||
        !Number.isSafeInteger(v.time)||v.time<=0||v.time>=8640000000000000||
        typeof v.note!=='string'||!v.note.trim()||v.note.length>70||/[\x00-\x1f]/.test(v.note))
        throw Error('Não foi possível conferir as versões nomeadas.');
      seen.add(v.id);
      return {id:v.id,time:v.time,note:v.note,model:L.clean(v.model)};
    });
  }
  function merge(incoming,layout,targets){
    const here=read(),ids=new Set(here.map(v=>v.id));
    const source=layout?JSON.parse(layout):{models:[],published:[]};
    const models=[...source.models,...source.published];
    let count=0;
    for(const record of read(incoming)){
      if(ids.has(record.id))continue;
      const i=models.findIndex(m=>L.key(m.name)===L.key(record.model.name));
      if(targets[i])record.model.name=targets[i];
      here.push(record);count++;
    }
    return {items:here,count};
  }
  function compare(a,b){
    const rows=[];
    const change=(label,before,after)=>{if(!same(before,after))rows.push([label,before,after])};
    const fmt=m=>m.w+' × '+m.h+' mm';
    change('Tamanho',fmt(a),fmt(b));
    change('Resolução',a.dpi+' DPI',b.dpi+' DPI');
    change('Posição',E.output(a).turn,E.output(b).turn);
    const fields=(m)=>m.fields.map(f=>f.title).join(' · ')||'Campos originais';
    change('Campos',fields(a),fields(b));
    const nameOf=(m,id)=>m.fields.find(f=>f.id===id)?.title||id;
    const tabs=m=>m.tabs?.map(t=>t.title+' ('+t.ids.map(id=>nameOf(m,id)).join(', ')+')').join(' · ')||'Sem abas';
    change('Abas e ordem',tabs(a),tabs(b));
    const guides=m=>m.guides?.map(g=>g.axis.toUpperCase()+' '+g.pos+' mm').join(' · ')||'Sem guias';
    change('Guias',guides(a),guides(b));
    change('Margem de segurança',(a.safe||0)+' mm',(b.safe||0)+' mm');
    for(const id of new Set([...a.fields,...b.fields].map(f=>f.id))){
      const x=a.fields.find(f=>f.id===id),y=b.fields.find(f=>f.id===id);
      const describe=f=>f?[({text:'Texto',number:'Número',date:'Data',time:'Hora',list:'Lista'})[f.type]||f.type,
        f.required?'Obrigatório':'Opcional',f.initial||'',...(f.options||[])].filter(Boolean).join(' · '):'Ausente';
      change((y||x).title,describe(x),describe(y));
    }
    for(const id of new Set([...Object.keys(a.rules||{}),...Object.keys(b.rules||{})])){
      const rule=m=>{
        const r=m.rules?.[id];
        if(!r)return 'Sem regra';
        const w=r.when;
        const op={eq:'=',ne:'≠',gt:'>',lt:'<',empty:'vazio',filled:'preenchido'};
        return [FieldRules.caption(r),r.a&&nameOf(m,r.a),r.b&&nameOf(m,r.b),
          r.sep!==undefined&&'Separador “'+r.sep+'”',r.days!==undefined&&r.days+' dias',
          r.series&&'Série '+r.series+' · '+r.prefix+String(r.start).padStart(r.width,'0'),
          w&&[nameOf(m,w.source),op[w.op],w.value,w.show&&'mostrar',w.must&&'exigir',w.mark&&'destacar'].filter(Boolean).join(' ')
        ].filter(Boolean).join(' · ');
      };
      if(!same(a.rules?.[id],b.rules?.[id]))rows.push(['Regra · '+nameOf(b.fields.some(f=>f.id===id)?b:a,id),
        rule(a),rule(b)+(rule(a)===rule(b)?' · Configuração alterada':'')]);
    }
    const item=v=>!v?'Ausente':[(E.names[v.type]||v.type),v.type==='text'||v.fixed?v.text:LabelMedia.binding(v)?v.field:v.type==='icon'?v.icon:'',
      v.x+', '+v.y+' mm',v.w+' × '+v.h+' mm',v.angle?v.angle+'°':'',v.size?'Fonte '+v.size+' mm':''].filter(Boolean).join(' · ');
    for(let i=0;i<Math.max(a.items.length,b.items.length);i++){
      const x=a.items[i],y=b.items[i];
      if(same(x,y))continue;
      rows.push(['Camada '+(i+1),item(x),item(y)+(item(x)===item(y)?' · Estilo ou conteúdo alterado':'')]);
    }
    return rows;
  }
  function open(doc,restore){
    const dialog=$('versions'),pick=$('vPick'),note=$('vNote'),msg=$('vMsg');
    const draft=L.clean(doc),match=m=>L.key(m.name)===L.key(draft.name);
    let items,raw,list;
    const error=e=>{msg.textContent=e.name==='QuotaExceededError'?'Sem espaço. Faça um backup antes de remover versões.':e.message};
    function save(next){
      if(!S.ready()||S.get(key)!==raw)throw Error('As versões mudaram. Feche e abra novamente.');
      S.put(key,JSON.stringify(read(next)));
    }
    function picture(id,model){
      const target=$(id);
      target.hidden=!model;
      if(!model){target.width=target.height=1;return}
      const src=document.createElement('canvas');
      try{
        E.render(src,model,LabelMedia.demoData(model),false);
        const ratio=Math.min(1,800/src.width,480/src.height);
        target.width=Math.round(src.width*ratio);target.height=Math.round(src.height*ratio);
        target.getContext('2d').drawImage(src,0,0,target.width,target.height);
      }finally{src.width=1}
    }
    function show(){
      const prev=list[pick.selectedIndex];
      $('vUse').disabled=!prev;
      $('vDelete').hidden=!prev?.id;
      $('vBlank').hidden=!!prev;
      $('vFrom').textContent=prev?E.output(prev.model).spec:'';
      $('vChanges').replaceChildren();
      $('vCount').textContent='';
      picture('vOld',prev?.model);
      if(!prev)return;
      const rows=compare(prev.model,draft);
      $('vCount').textContent=rows.length?rows.length+' '+(rows.length===1?'diferença':'diferenças')+' · referência → editor':'Nenhuma diferença no desenho e nos campos';
      $('vUse').disabled=!rows.length;
      for(const row of rows){
        const line=document.createElement('div');
        row.forEach((v,i)=>{const el=document.createElement(i?'span':'strong');el.textContent=v;line.append(el)});
        $('vChanges').append(line);
      }
    }
    function build(id){
      raw=S.get(key);items=read();
      list=items.filter(v=>match(v.model)).sort((x,y)=>y.time-x.time).map(v=>({...v,label:v.note+' · '+new Date(v.time).toLocaleString('pt-BR')}));
      const live=liveList().find(match),saved=HemoWorkspace.library().find(match);
      if(saved&&!L.same(saved,draft))list.push({model:saved,label:'Rascunho salvo'});
      if(live)list.push({model:live,label:'Em uso pelo operador'});
      for(const r of HemoWorkspace.recent().filter(r=>match(r.model)))list.push({model:r.model,label:'Histórico · '+new Date(r.time).toLocaleString('pt-BR')});
      pick.replaceChildren(...list.map((v,i)=>new Option(v.label,String(i))));
      if(!list.length)pick.add(new Option('Nenhuma versão anterior',''));
      pick.disabled=!list.length;
      pick.selectedIndex=Math.max(0,list.findIndex(v=>id&&v.id===id));
      show();
    }
    $('vName').textContent=draft.name;
    $('vTo').textContent=E.output(draft).spec;
    note.value='';msg.textContent='';
    picture('vNow',draft);build();
    pick.onchange=()=>{msg.textContent='';show()};
    $('vSave').onclick=()=>{
      try{
        if(!note.value.trim())throw Error('Dê um nome à versão. Evite dados pessoais.');
        const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('');
        save([...items,{id,time:Date.now(),note:note.value.trim(),model:draft}]);
        note.value='';build(id);msg.textContent='Versão guardada. A publicação continua igual.';
      }catch(e){error(e)}
    };
    $('vDelete').onclick=()=>{
      const row=list[pick.selectedIndex];
      if(!row?.id||!confirm('Excluir apenas a versão “'+row.note+'”? O rascunho e a publicação serão preservados.'))return;
      try{save(items.filter(v=>v.id!==row.id));build();msg.textContent='Versão removida.'}catch(e){error(e)}
    };
    $('vUse').onclick=()=>{
      const row=list[pick.selectedIndex];
      if(row&&confirm('Trazer a referência para o editor? Revise campos, regras e numeração antes de salvar. Use Ctrl+Z para desfazer.')){
        dialog.close();restore(L.clean(row.model));
      }
    };
    dialog.onclose=()=>{
      for(const id of ['vOld','vNow'])$(id).width=1;
      pick.onchange=$('vSave').onclick=$('vDelete').onclick=$('vUse').onclick=null;
      $('vChanges').replaceChildren();pick.replaceChildren();dialog.onclose=null;
    };
    dialog.showModal();dialog.scrollTop=0;
  }
  let liveList;
  return {read,merge,open,bind:api=>{liveList=api}};
})();
