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
    models=UnitPanel.options(models,active);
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
    if(model.tabs)return;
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
  let tabIndex=0,clock,numbering,seriesError='',computed;
  function updateRules(){
    if(!active?.rules)return;
    const controls=Object.fromEntries(extras.map(f=>[f.id,$(f.id)]));
    computed=FieldRules.refresh(active,controls,clock,numbering?.value);
    showTab(tabIndex);
  }
  function serialNote(){
    const note=$('sequenceNote');
    note.hidden=!numbering&&!seriesError;
    note.textContent=seriesError||(!numbering?'':(numbering.reserved?'Número reservado · ':'Próximo número · ')+numbering.value+
      (numbering.reserved?' · Repetir envia a mesma etiqueta. Use Limpar para avançar.':' · As cópias usam o mesmo número.'));
  }
  async function reserve(){
    if(!numbering)return;
    const model=active,session=numbering,content=JSON.stringify(extraValues());
    const payload=JSON.stringify([model.name,content]);
    await session.reserve(payload,()=>model===active&&session===numbering&&JSON.stringify(extraValues())===content&&
      app.inSync()&&same(active,find(list(),active.name)));
    serialNote();
  }
  function showTab(i){
    if(!active?.tabs)return;
    tabIndex=i;
    const tab=active.tabs[i];
    Array.from($('opTabs').children).forEach((btn,j)=>btn.setAttribute('aria-pressed',j===i));
    $('opBack').disabled=i===0;$('opNext').disabled=i===active.tabs.length-1;
    $('opProgress').textContent='Aba '+(i+1)+' de '+active.tabs.length;
    for(const f of extras)$(f.id).closest('.field').hidden=$(f.id).disabled||!tab.ids.includes(f.id);
  }
  function tabControls(){
    const tabs=active?.tabs||[],steps=$('opSteps'),bar=$('opTabs');
    bar.hidden=!tabs.length;steps.hidden=tabs.length<2;
    const button=(text,fn,id)=>{
      const b=document.createElement('button');b.type='button';b.textContent=text;b.onclick=fn;if(id)b.id=id;return b;
    };
    bar.replaceChildren(...tabs.map((g,i)=>button(g.title,()=>showTab(i))));
    const progress=document.createElement('span');progress.id='opProgress';
    steps.replaceChildren(button('← Anterior',()=>showTab(tabIndex-1),'opBack'),progress,
      button('Próxima →',()=>showTab(tabIndex+1),'opNext'));
    showTab(0);
  }
  function validateTabs(){
    updateRules();
    for(const [i,g] of active.tabs.entries()){
      for(const id of g.ids){
        const el=$(id);
        if(el.disabled)continue;
        if(computed?.[FieldRules.meta][id]?.error||!el.validity.valid||el.required&&!el.value.trim()){
          showTab(i);el.focus();el.reportValidity();
          OperatorUI.invalid(el,'Confira “'+extras.find(f=>f.id===id).title+'” na aba “'+g.title+'”.');return false;
        }
      }
    }
    return true;
  }
  function select(model){
    if(!active&&model)previousDpi=$('dpi').value;
    if(active&&!model)$('dpi').value=previousDpi;
    active=model;computed=null;clock=new Date();seriesError='';numbering=null;
    try{numbering=FieldRules.serialFor(active)}catch(e){seriesError=e.message||'Confira a série local.'}
    serialNote();
    used=active?bindings(active):new Set();
    extras=active?active.fields.filter(f=>used.has(f.id)):[];
    if(active?.tabs)extras=active.tabs.flatMap(tab=>tab.ids.map(id=>model.fields.find(f=>f.id===id)));
    $('formHeading').textContent=active?.tabs?active.name:'Dados da etiqueta';
    $('customInputs').hidden=!extras.length;
    $('noFields').hidden=!active||!!used.size;
    $('extraLegend').textContent=active?.tabs?'Dados do setor':active?.name||'';
    $('extraFields').replaceChildren();
    for(const f of extras){
      const box=document.createElement('div'),label=document.createElement('label');
      box.className='field';
      label.htmlFor=f.id;label.textContent=f.title;
      const required=f.required||active.items.some(el=>M.isCode(el)&&M.binding(el)&&el.field===f.id);
      if(required){
        const mark=document.createElement('span');mark.className='req';mark.textContent=' *';label.append(mark);
      }
      const ctrl=SectorForms.input(f,app.date);
      ctrl.id=f.id;ctrl.required=required;
      ctrl.dataset.initial=ctrl.value;
      ctrl.oninput=ctrl.onchange=app.refresh;
      box.append(label,ctrl);$('extraFields').append(box);
    }
    tabControls();updateRules();
    for(const f of extras)$(f.id).dataset.initial=$(f.id).value;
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
    return {...data,...(computed||extraValues())};
  }
  function render(){
    updateRules();
    let warning='';
    const issues=E.render(canvas,active,values(),false);
    try{
      check(active);
      const profile=Press.current();
      Press.checkProfile(profile,E.output(active),active.dpi);
      Press.shift(canvas,profile);
      if(seriesError)throw Error(seriesError);
      const failure=computed&&Object.values(computed[FieldRules.meta]).find(s=>s.error);
      if(failure)throw Error(failure.error);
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
    labelPreview.bitmap(canvas,active,warning||E.output(active).warning);
    return warning;
  }
  function validate(){
    const missing=extras.find(f=>!$(f.id).disabled&&$(f.id).required&&!$(f.id).value.trim());
    if(missing){$(missing.id).focus();OperatorUI.invalid($(missing.id),'Preencha “'+missing.title+'”.');return false}
    const problem=render();
    if(problem){app.error(problem);return false}
    return true;
  }
  function confirmPrint(){
    const data=values(),fields=app.prefs().fields;
    const lines=Array.from(active.tabs?extras.filter(f=>!$(f.id).disabled).map(f=>f.id):used,id=>(fields[id]||extras.find(f=>f.id===id)).title+' · '+(data[id]||'—'));
    const out=E.output(active);
    return confirm(['Conferir impressão de “'+active.name+'”',...lines,
      ...(numbering?[numbering.reserved?'REIMPRESSÃO do número '+numbering.value+'. Confira a fila antes de repetir.':'Reservar '+numbering.value+' para todas as cópias, inclusive em caso de falha no envio.']:[]),
      'Saída · '+out.mm+' · '+out.turn,...(out.warning?[out.warning]:[]),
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
  return {get active(){return active},canvas,list,check,update,visible,select,sync,render,validate,values,
    choose:model=>{
      if(!same(find(list(),model.name),model))throw Error(stale);
      if(!same(active,model))app.change(model);
      return same(active,model);
    },
    extraValues,validateTabs,confirmPrint,reserve,get serial(){return !!numbering},zpl:q=>E.zpl(canvas,q),
    filled:()=>extras.some(f=>$(f.id).value!==$(f.id).dataset.initial),
    restore:data=>extras.forEach(f=>$(f.id).value=data[f.id]||'')};
};
