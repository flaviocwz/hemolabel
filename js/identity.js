// Identidade da interface. O modelo de impressão, a série e o ZPL são independentes.
window.SectorIdentity=(()=>{
  'use strict';
  const key='hemolabel.identities.v1', $=id=>document.getElementById(id);
  const colors=[
    ['Azul','#1858ad','#92c6ff'],['Petróleo','#086671','#80d9df'],
    ['Verde','#147149','#80e1b2'],['Violeta','#6441ac','#c5b4ff'],
    ['Vinho','#a02752','#ffaaca'],['Terracota','#a13e10','#ffb892']
  ];
  const id=name=>name.trim().toLowerCase();
  const base=sector=>({sector,name:'',color:0,logo:''});
  const title=b=>b.name||b.sector||'FSPH / HEMOSE';
  let pub,workspace,report,raw,editing,initial,revision=0,unitSnapshot,units,selected;
  const groupKey=u=>'@'+u.id;
  const current=()=>units.find(u=>groupKey(u)===selected&&$('brandSector').selectedOptions[0]?.dataset.unit);
  function png(s){
    if(s==='')return true;
    if(typeof s!=='string'||s.length>160000||!/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]+=*$/.test(s))return false;
    try{
      const data=atob(s.slice(22));
      const dim=new DataView(Uint8Array.from(data.slice(16,24),v=>v.charCodeAt(0)).buffer);
      return data.slice(12,16)==='IHDR'&&dim.getUint32(0)>0&&dim.getUint32(0)<=360&&
        dim.getUint32(4)>0&&dim.getUint32(4)<=108&&data.slice(-8,-4)==='IEND';
    }catch{return false}
  }
  function clean(list){
    const valid=s=>typeof s==='string'&&s.length<=60&&!/[\x00-\x1f\x7f]/.test(s)&&s===s.trim();
    const error='Aparência inválida. Confira o arquivo, os nomes e as imagens.';
    if(!Array.isArray(list))throw Error(error);
    const seen=new Set();
    return list.map(b=>{
      if(!b||!valid(b.sector)||!valid(b.name)||!Number.isInteger(b.color)||!colors[b.color]||
        !png(b.logo)||seen.has(id(b.sector)))throw Error(error);
      seen.add(id(b.sector));
      return {sector:b.sector,name:b.name,color:b.color,logo:b.logo};
    });
  }
  function read(data=localStorage.getItem(key)){return clean(JSON.parse(data??'[]'))}
  function restore(identities,layout,targets,live){
    const incoming=clean(identities),saved=new Map(read().map(b=>[id(b.sector),b]));
    const data=layout?JSON.parse(layout):{models:[],published:[]};
    let count=0,skipped=0;
    for(const b of incoming){
      if(!b.sector){saved.set('',b);count++;continue}
      let matched=false;
      // A biblioteca pode renomear tanto o rascunho quanto a cópia publicada.
      [...data.models,...data.published].forEach((m,i)=>{
        if(!m.tabs||id(m.name)!==id(b.sector))return;
        const name=targets[i],local=live.find(p=>id(p.name)===id(name));
        if(local&&JSON.stringify(LabelEngine.parse(JSON.stringify({...m,name:local.name})))!==JSON.stringify(local))return;
        saved.set(id(name),{...b,sector:name});matched=true;count++;
      });
      if(!matched)skipped++;
    }
    return {list:clean([...saved.values()]),count,skipped};
  }
  function paint(root,brand,logo,name){
    const [,day,night]=colors[brand.color];
    root.style.setProperty('--day',day);root.style.setProperty('--night',night);
    name.textContent=title(brand);name.title=name.textContent;
    logo.hidden=!brand.logo;
    if(logo.hidden)logo.removeAttribute('src');else logo.src=brand.logo;
  }
  function apply(model){
    const sector=model?.tabs?model.name:'';
    let b;
    try{
      const unit=model&&HemoUnits.owner(HemoUnits.read(),model.name);
      b=unit?{...unit.brand,sector:unit.name}:read().find(v=>id(v.sector)===id(sector));
    }
    catch{report?.('Confira as identidades em Administração → Aparência.',true)}
    paint(document.documentElement,b||base(sector),$('stationLogo'),$('stationName'));
  }
  const msg=(s,bad=false)=>{
    $('brandMsg').classList.toggle('bad',bad);$('brandMsg').textContent=s;
    if(s)$('brandMsg').scrollIntoView({block:'nearest'});
  };
  function preview(){
    paint(document.querySelector('.brandSample'),editing,$('brandPreview'),$('brandPreviewName'));
    Array.from($('swatches').children).forEach((btn,i)=>btn.setAttribute('aria-pressed',i===editing.color));
    $('clearLogo').disabled=!editing.logo;
  }
  function edit(brand){
    revision++;editing=brand;
    $('brandName').value=editing.name;
    $('brandName').placeholder=title(base(editing.sector));
    $('saveBrand').disabled=false;msg('');preview();
  }
  function leave(){
    return !editing||!initial||initial===JSON.stringify(editing)||
      confirm('Há alterações de aparência sem salvar. Descartar essas alterações?');
  }
  function pick(){
    selected=$('brandSector').value;
    const unit=current();
    edit(unit?{...unit.brand,sector:unit.name}:read(raw).find(v=>id(v.sector)===id(selected))||base(selected));
    initial=JSON.stringify(editing);
  }
  function prepare(){
    try{
      raw=localStorage.getItem(key);
      units=HemoUnits.read();unitSnapshot=workspace.snapshot();
      const all=new Map();
      for(const m of [...workspace.library(),...pub.list()])if(m.tabs)all.set(id(m.name),m.name);
      const orphans=read(raw).filter(b=>b.sector&&!all.has(id(b.sector)));
      const sel=$('brandSector');
      sel.replaceChildren(new Option('HEMOSE · Modelos originais e sem abas',''),
        ...units.map(u=>{const opt=new Option('Setor · '+u.name,groupKey(u));opt.dataset.unit=u.id;return opt}),
        ...[...all.values()].sort((a,b)=>a.localeCompare(b,'pt-BR')).map(n=>new Option(n,n)),
        ...orphans.map(b=>new Option(b.sector+' · sem modelo',b.sector)));
      const group=pub.active&&HemoUnits.owner(units,pub.active.name);
      sel.value=group?groupKey(group):all.get(id(pub.active?.tabs?pub.active.name:''))||'';
      pick();
    }catch{
      editing=initial=null;
      msg('Falha ao abrir a aparência. Confira o armazenamento e o backup.',true);
    }
    for(const el of document.querySelectorAll('#appearance :is(input,select,button)')){
      if(!editing)el.disabled=true;
      else if(el.id!=='clearLogo')el.disabled=false;
    }
  }
  async function image(file){
    if(!file||file.size>2097152)throw Error('Escolha uma imagem PNG ou JPG de até 2 MB.');
    const h=new Uint8Array(await file.slice(0,8).arrayBuffer());
    if(!((h[0]===255&&h[1]===216&&h[2]===255)||h.join(',')==='137,80,78,71,13,10,26,10'))
      throw Error('Escolha um arquivo PNG ou JPG.');
    const bitmap=await createImageBitmap(file);
    try{
      const ratio=Math.min(1,360/bitmap.width,108/bitmap.height);
      const cv=document.createElement('canvas');
      cv.width=Math.max(1,Math.round(bitmap.width*ratio));cv.height=Math.max(1,Math.round(bitmap.height*ratio));
      cv.getContext('2d').drawImage(bitmap,0,0,cv.width,cv.height);
      const s=cv.toDataURL('image/png');
      if(!png(s))throw Error('A imagem ocupa muito espaço. Escolha um logotipo menor.');
      return s;
    }finally{bitmap.close()}
  }
  function mount(live,store,status){
    pub=live;workspace=store;report=status;
    colors.forEach(([name,hex],color)=>{
      const btn=document.createElement('button');
      btn.style.setProperty('--chip',hex);btn.title=name;btn.setAttribute('aria-label',name);
      btn.onclick=()=>{editing.color=color;preview();msg('')};
      $('swatches').append(btn);
    });
    $('brandSector').onchange=()=>{
      if(!leave()){$('brandSector').value=selected;return}
      pick();
    };
    $('printer').addEventListener('cancel',e=>{
      if(!$('appearance').hidden&&!leave())e.preventDefault();
    });
    $('printer').addEventListener('click',e=>{
      if(!$('appearance').hidden&&e.target.closest('#leavePanel,button.close,[data-pane]')&&!leave()){
        e.preventDefault();e.stopPropagation();
      }
    },true);
    $('brandName').oninput=e=>{editing.name=e.target.value.trim();preview();msg('')};
    $('resetBrand').onclick=()=>{edit(base(current()?.name||selected));msg('Clique em Salvar aparência para confirmar.')};
    $('pickLogo').onclick=()=>$('brandFile').click();
    $('clearLogo').onclick=()=>{revision++;editing.logo='';preview();msg('');$('saveBrand').disabled=false};
    $('brandFile').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      e.target.value='';const v=++revision;$('saveBrand').disabled=true;
      try{
        const data=await image(file);if(v!==revision)return;
        editing.logo=data;preview();msg('Confira a imagem e clique em Salvar aparência.');
      }catch(err){if(v===revision)msg(err.name==='Error'?err.message:'Não foi possível abrir a imagem.',true)}
      finally{if(v===revision)$('saveBrand').disabled=false}
    };
    $('saveBrand').onclick=()=>{
      try{
        if(!workspace.ready()||localStorage.getItem(key)!==raw)
          throw Error('A aparência mudou em outra aba. Reabra Aparência antes de salvar.');
        const unit=current();
        if(unit){
          const {name,color,logo}=editing;
          const next=units.map(u=>u===unit?{...u,brand:{name,color,logo}}:u);
          workspace.saveUnits(unitSnapshot,next);
          units=next;unitSnapshot=workspace.snapshot();initial=JSON.stringify(editing);
          apply(pub.active);msg('Aparência salva para todos os modelos deste setor.');return;
        }
        const list=read(raw).filter(v=>id(v.sector)!==id(editing.sector));
        if(editing.logo||editing.name||editing.color)list.push(editing);
        const data=JSON.stringify(clean(list));
        localStorage.setItem(key,data);
        if(localStorage.getItem(key)!==data)throw Error('O navegador não confirmou a gravação.');
        raw=data;unitSnapshot=workspace.snapshot();initial=JSON.stringify(editing);apply(pub.active);msg('Aparência salva. Selecione o modelo na tela do operador para conferir.');
      }catch(err){msg(err.name==='Error'?err.message:'Sem espaço ou permissão para salvar. Tente uma imagem menor.',true)}
    };
    window.addEventListener('storage',e=>{if(!e.key||e.key===key)apply(pub.active)});
  }
  return {key,mount,apply,prepare,read,restore,clean};
})();
