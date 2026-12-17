// O operador usa uma cópia independente do rascunho em edição.
window.setupPublished = function setupPublished(app){
  'use strict';
  const E=window.LabelEngine,M=window.LabelMedia,$=id=>document.getElementById(id);
  const key='hemolabel.published.v1', menu=$('publishedModel');
  const canvas=document.createElement('canvas');
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const find=(list,name)=>list.find(m=>m.name.toLowerCase()===name.toLowerCase());
  const bindings=model=>new Set(model.items.filter(M.binding).map(el=>el.field));
  const stale='O modelo mudou ou foi retirado. Selecione novamente antes de imprimir.';
  let active=null, used=new Set(),extras=[],previousDpi;
  let cachedRaw,cache;
  function list(){
    const raw=localStorage.getItem(key)||'[]';
    if(raw===cachedRaw)return cache.slice();
    const models=JSON.parse(raw);
    if(!Array.isArray(models))throw Error('Não foi possível conferir os modelos publicados.');
    cache=models.map(m=>E.parse(JSON.stringify(m)));
    cachedRaw=raw;
    return cache.slice();
  }
  function update(next,previous){
    const models=list(),name=(next||previous).name,old=find(models,name);
    if(!same(old,previous))throw Error(stale);
    if(old)models.splice(models.indexOf(old),1);
    if(next)models.push(next);
    const data=JSON.stringify(models);
    localStorage.setItem(key,data);
    if(localStorage.getItem(key)!==data)throw Error('Não foi possível confirmar a publicação.');
    sync();
  }
  function sync(redraw=true){
    let models=[];
    try{models=list().sort((a,b)=>a.name.localeCompare(b.name,'pt-BR'))}
    catch{app.error('Não foi possível abrir os modelos publicados. Confira o armazenamento local.')}
    menu.replaceChildren(new Option('Selecionar etiqueta…',''),...models.map(m=>new Option(m.name,m.name)));
    $('publishedBox').hidden=!models.length&&!active;
    if(!active)return;
    if(same(active,find(models,active.name)))menu.value=active.name;
    else{
      const o=new Option('Desatualizado · '+active.name,'');
      menu.prepend(o);o.disabled=true;menu.selectedIndex=0;
    }
    if(redraw)app.refresh();
  }
  function check(model){
    if(!app.inSync())throw Error('Reabra o sistema para conferir a configuração salva.');
    if(!model.items.length)throw Error('O modelo está vazio.');
    const prefs=app.prefs(),names=new Set(Object.values(prefs.fields).map(f=>f.title.toLowerCase()));
    for(const id of bindings(model)){
      const field=prefs.fields[id];
      if(field?.mode==='hidden')throw Error('Campo oculto na administração. Revise “'+field.title+'”.');
    }
    for(const f of model.fields)if(names.has(f.title.toLowerCase()))throw Error('Há outro campo com o nome “'+f.title+'”.');
  }
  function visible(){
    const codes=new Set(active?.items.filter(el=>M.isCode(el)&&M.binding(el)).map(el=>el.field));
    for(const id of app.ids){
      const field=$(id);
      const hidden=app.prefs().fields[id].mode==='hidden'||!!active&&!used.has(id);
      field.closest('.field').hidden=field.disabled=hidden;
      field.required=app.prefs().fields[id].mode==='required'||codes.has(id);
      const label=field.labels[0];
      label.querySelector('[data-code]')?.remove();
      if(codes.has(id)&&!label.querySelector('.req')){
        const mark=document.createElement('span');
        mark.dataset.code='';mark.className='req';mark.textContent=' *';label.append(mark);
      }
      if(['record','bed','release'].includes(id))field.placeholder=field.required?'':'Opcional';
    }
    for(const group of document.querySelectorAll('#form fieldset:not(#customInputs)')){
      group.hidden=!group.querySelector('.field:not([hidden])');
    }
    $('viewer').classList.toggle('custom',!!active);
    $('form').classList.toggle('custom',!!active);
    $('valueFont').parentElement.hidden=!!active;
    $('dpi').disabled=!!active;
    if(active)$('dpi').value=active.dpi;
  }
  function select(model){
    if(!active&&model)previousDpi=$('dpi').value;
    if(active&&!model)$('dpi').value=previousDpi;
    active=model;
    used=active?bindings(active):new Set();
    extras=active?active.fields.filter(f=>used.has(f.id)):[];
    $('customInputs').hidden=!extras.length;
    $('noFields').hidden=!active||!!used.size;
    $('extraLegend').textContent=active?.name||'';
    $('extraFields').replaceChildren();
    for(const f of extras){
      const box=document.createElement('div'),label=document.createElement('label');
      box.className='field';
      label.htmlFor=f.id;label.textContent=f.title;
      const required=f.required||active.items.some(el=>M.isCode(el)&&M.binding(el)&&el.field===f.id);
      if(required){
        const mark=document.createElement('span');mark.className='req';mark.textContent=' *';label.append(mark);
      }
      const ctrl=document.createElement(f.type==='list'?'select':'input');
      ctrl.id=f.id;ctrl.required=required;ctrl.autocomplete='off';
      if(f.type==='list')ctrl.replaceChildren(new Option('Selecione',''),...f.options.map(s=>new Option(s,s)));
      else{ctrl.type=f.type;ctrl.maxLength=160}
      ctrl.value=f.initial;
      ctrl.oninput=ctrl.onchange=app.refresh;
      box.append(label,ctrl);$('extraFields').append(box);
    }
    visible();sync(false);
  }
  function extraValues(formatted=true){
    return Object.fromEntries(extras.map(f=>{
      const s=$(f.id).value.trim();
      return [f.id,formatted&&f.type==='date'?app.dateBR(s):s];
    }));
  }
  function values(){
    const data=app.collect();
    data.sent=app.dateBR(data.sent);
    return {...data,...extraValues()};
  }
  function render(){
    let warning='';
    const issues=E.render(canvas,active,values(),false);
    try{
      check(active);
      if(!same(active,find(list(),active.name)))throw Error(stale);
      const hard=issues.find(issue=>issue.msg!=='vazio');
      if(hard){
        const el=active.items[hard.i];
        const name=M.binding(el)?$(el.field).labels[0].textContent:E.names[el.type];
        throw Error(name+' — '+hard.msg+'.');
      }
      if(issues.some(issue=>active.items[issue.i].type==='text'))throw Error('Texto fixo vazio. Revise o modelo.');
      if(E.blank(canvas))
        throw Error('A etiqueta ficou em branco. Confira os campos e o desenho.');
    }catch(e){warning=e.message||'Não foi possível conferir a publicação.'}
    labelPreview.bitmap(canvas,active,warning);
    return warning;
  }
  function validate(){
    const missing=extras.find(f=>f.required&&!$(f.id).value.trim());
    if(missing){$(missing.id).focus();app.error('Preencha “'+missing.title+'”.');return false}
    const problem=render();
    if(problem){app.error(problem);return false}
    return true;
  }
  function confirmPrint(){
    const data=values(),fields=app.prefs().fields;
    const lines=Array.from(used,id=>(fields[id]||extras.find(f=>f.id===id)).title+' · '+(data[id]||'—'));
    return confirm(['Conferir impressão de “'+active.name+'”',...lines,
      'Fila · '+$('printerName').value+' · '+active.dpi+' DPI','Cópias · '+$('qty').value,
      'Conferiu os campos, os códigos e a etiqueta selecionada?'].join('\n'));
  }
  menu.onchange=()=>{
    try{
      const model=menu.value?find(list(),menu.value):null;
      if(menu.value&&!model)throw Error(stale);
      app.change(model);
    }catch(e){sync();app.error(e.message)}
  };
  window.addEventListener('storage',e=>{if(e.key===key||!e.key)sync()});
  return {get active(){return active},list,check,update,visible,select,sync,render,validate,values,
    choose:model=>{
      if(!same(find(list(),model.name),model))throw Error(stale);
      if(!same(active,model))app.change(model);
      return same(active,model);
    },
    extraValues,confirmPrint,zpl:q=>E.zpl(canvas,q),
    filled:()=>extras.some(f=>$(f.id).value!==f.initial),
    restore:data=>extras.forEach(f=>$(f.id).value=data[f.id]||'')};
};
