// Cada setor é um modelo com formulário próprio. As abas guardam IDs estáveis.
window.SectorForms=(()=>{
  'use strict';
  const $=id=>document.getElementById(id),E=LabelEngine,M=LabelMedia;
  const types={text:'Texto livre',date:'Data',time:'Hora',number:'Número',list:'Lista'};
  const ui=$('scEditor');
  const button=(text,fn)=>{
    const el=document.createElement('button');el.type='button';el.textContent=text;el.onclick=fn;return el;
  };
  const key=s=>s.trim().toLowerCase();
  const newField=(title='',type='text',required=false,initial='',options=[])=>({
    id:'extra_'+crypto.getRandomValues(new Uint32Array(2)).join(''),title,type,required,initial,options
  });
  function input(f,date){
    const el=document.createElement(f.type==='list'?'select':'input');
    if(f.type==='list')el.replaceChildren(new Option('Selecione',''),...f.options.map(x=>new Option(x,x)));
    else{
      el.type=f.type;el.maxLength=160;
      if(f.type==='number')el.step='any';
    }
    el.value=f.type==='date'&&f.initial==='today'?date():f.initial;
    el.autocomplete='off';el.required=f.required;
    return el;
  }
  function autoLayout(model){
    const a=E.item,rows=model.tabs.flatMap(t=>t.ids.map(id=>model.fields.find(f=>f.id===id)));
    const gap=rows.length>20?6:rows.length>12?8:11;
    const ctx=document.createElement('canvas').getContext('2d');
    ctx.font='bold 100px Arial, sans-serif';
    const size=(text,w,max)=>Math.max(1.6,Math.min(max,Math.floor((w-1)*1000/ctx.measureText(text).width)/10));
    const items=[a('box',3,3,96,9,{fill:true}),a('text',5,4,92,7,{text:model.name,white:true,size:size(model.name,92,3.8)})];
    rows.forEach((f,i)=>{
      const y=14+i*gap;
      items.push(a('text',4,y,39,gap-1,{text:f.title,size:size(f.title,39,2.7),...(model.rules?.[f.id]?.when?.show?{caption:f.id}:{})}),
        a('field',44,y,54,gap-1,{field:f.id,size:3.4,bold:false}));
    });
    return {items,w:102,h:Math.max(40,20+gap*rows.length)};
  }
  function mount(app){
    let model,tab,sel,save,source,original,auto;
    const current=()=>model.fields.find(f=>f.id===sel);
    const group=()=>model.tabs[tab];
    const coded=id=>model.items.some(el=>M.binding(el)&&M.isCode(el)&&el.field===id);
    const warn=s=>{$('scMsg').textContent=s;$('scMsg').hidden=!s};
    const changed=()=>JSON.stringify(model)!==original;
    $('scEditor').addEventListener('keydown',e=>{
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
        e.preventDefault();if(!e.repeat)$('scApply').click();
      }
    });
    function resetPreview(){
      $('scBuild').hidden=false;$('scPreview').hidden=true;
      $('scSee').textContent='Ver formulário';$('scSee').setAttribute('aria-pressed',false);
    }
    function open(doc,callback,example=false,inside=false){
      source=doc;save=callback;
      model=doc?structuredClone(doc):{...E.empty(),version:3,dpi:app.dpi(),name:'',tabs:[{title:'Identificação',ids:[]}]};
      if(!doc&&example==='original'){
        model.name='Novo setor';
        const titles=app.fields();
        model.tabs=Array.from(document.querySelectorAll('#form fieldset:not(#customInputs)'),section=>{
          const ids=[];
          for(const el of section.querySelectorAll('input,select')){
            const options=el.tagName==='SELECT'&&el.id!=='compat'?Array.from(el.options,o=>o.value).filter(Boolean):[];
            const type=options.length?'list':['date','time'].includes(el.type)?el.type:'text';
            const f=newField(titles[el.id].slice(0,48),type,app.required(el.id),'',options);
            model.fields.push(f);ids.push(f.id);
          }
          return {title:section.querySelector('legend').textContent.trim().slice(0,36),ids};
        });
      }else if(!doc&&example==='smart'){
        model.name='Controle de materiais';
        const all=[newField('Destino','list',true,'Interno',['Interno','Externo']),
          newField('Hospital'),newField('Lote','text',true),newField('Entrada','date'),
          newField('Revisar em','date'),newField('Horário','time'),newField('Série'),newField('Referência')];
        const [target,hospital,lot,date,review,time,serial,summary]=all.map(f=>f.id);
        model.fields=all;
        model.tabs=[{title:'Destino e lote',ids:[target,hospital,lot]},{title:'Conferência',ids:[date,review,time,serial,summary]}];
        model.rules={
          [hospital]:{when:{source:target,op:'eq',value:'Externo',show:true,must:true,mark:true}},
          [lot]:{mask:'AA-####'},[date]:{calc:'today'},[review]:{calc:'expiry',a:date,days:7},
          [time]:{calc:'now'},[serial]:{calc:'serial',series:DesignTools.id(),start:1,prefix:'MAT-',width:4},
          [summary]:{calc:'join',a:lot,b:serial,sep:' / '}
        };
      }else if(!doc&&example){
        model.name='Almoxarifado';
        model.fields=[newField('Produto','text',true),newField('Lote','text',true),newField('Quantidade','number',true,'1'),
          newField('Unidade','list',false,'Caixa',['Caixa','Pacote','Unidade']),newField('Validade','date')];
        model.tabs.push({title:'Estoque',ids:model.fields.slice(2).map(f=>f.id)});
        model.tabs[0].ids=model.fields.slice(0,2).map(f=>f.id);
      }
      auto=!doc||JSON.stringify(autoLayout(doc).items)===JSON.stringify(doc.items)&&doc.w===102&&doc.h===autoLayout(doc).h;
      $('scName').value=model.name;
      $('scAuto').checked=auto;$('scAutoBox').hidden=!doc;
      $('scApply').textContent=inside?'Aplicar no desenho':'Salvar e abrir Designer';
      $('scInfo').hidden=false;
      $('scInfo').textContent=example==='smart'?
        'Exemplo fictício. Em Ver formulário, escolha Externo e digite AB0123 em Lote. Revise o prazo de exemplo e o prefixo da série antes de usar.':
        example==='original'?
        'Cópia independente dos 14 campos, sem dados preenchidos nem regras clínicas. Responsável será texto livre. Confira os nomes e os tipos.':
        !doc?'O Designer criará uma etiqueta inicial com todos os campos. Você poderá ajustar o desenho antes de publicar.':
        (inside?'As alterações entram no desenho. Salve o modelo para guardá-las.':'Mudar o nome cria outro rascunho.')+
        ' Com a geração desmarcada, ajuste os textos e vínculos manualmente no Designer.';
      tab=0;sel=group().ids[0];original=JSON.stringify(model);
      resetPreview();draw();ui.showModal();$('scName').focus();
    }
    function close(){
      if(!changed()||confirm('Descartar as mudanças feitas nas abas e nos campos?'))ui.close();
    }
    ui.oncancel=e=>{e.preventDefault();close()};
    $('scClose').onclick=close;
    const caption=f=>types[f.type]+' · '+(model.rules?.[f.id]?.calc?'Automático':model.rules?.[f.id]?.when?'Condicional':f.required||coded(f.id)&&!$('scAuto').checked?'Obrigatório':'Opcional');
    function lists(){
      $('scTabs').replaceChildren(...model.tabs.map((g,i)=>{
        const b=button((i+1)+'   '+(g.title||'Sem nome'),()=>{tab=i;sel=g.ids[0];draw()});
        b.setAttribute('aria-pressed',i===tab);return b;
      }));
      $('scFields').replaceChildren(...group().ids.map(id=>{
        const f=model.fields.find(f=>f.id===id);
        const b=button(f.title||'Novo campo',()=>{sel=id;draw()});
        b.setAttribute('aria-pressed',sel===id);
        const sub=document.createElement('small');sub.textContent=caption(f);b.append(sub);return b;
      }));
      $('scMove').replaceChildren(...model.tabs.map((g,i)=>new Option(g.title||'Sem nome',i)));
      $('scMove').value=tab;
      $('scTotal').textContent=model.fields.length+' de 30 campos no modelo';
      $('scAddField').disabled=model.fields.length>=30;
      $('scAddTab').disabled=model.tabs.length>=30;
    }
    function initial(f){
      const choices=f.type==='list'||f.type==='date';
      const el=document.createElement(choices?'select':'input');
      el.id='scInitial';
      if(choices)el.replaceChildren(new Option('Em branco',''),...(f.type==='list'?f.options.map(x=>new Option(x,x)):[new Option('Data de hoje','today')]));
      else{
        el.type=f.type;el.maxLength=100;
        if(f.type==='number')el.step='any';
      }
      el.value=f.initial;f.initial=el.value;
      el.oninput=el.onchange=()=>{f.initial=el.value};
      $('scInit').replaceChildren(el);
    }
    $('openRule').onclick=()=>FieldRules.configure(model,current(),draw);
    $('copyOptions').onclick=()=>{try{FieldRules.copyList(model,current(),draw)}catch{warn('Confira os modelos salvos.')}};
    function draw(){
      warn('');lists();
      $('scTabName').value=group().title;
      $('scTabUp').disabled=tab===0;$('scTabDown').disabled=tab===model.tabs.length-1;
      $('scDropTab').disabled=model.tabs.length===1;
      const f=current();
      $('scEmpty').hidden=!!f;$('scProps').hidden=!f;
      if(!f)return;
      const rule=model.rules?.[f.id];
      $('copyOptions').hidden=f.type!=='list';$('ruleCaption').textContent=FieldRules.caption(rule);
      $('scInit').parentElement.hidden=!!rule?.calc;
      $('scTitle').value=f.title;$('scType').value=f.type;
      const code=coded(sel)&&!$('scAuto').checked;
      $('scMode').value=f.required||code?'required':'optional';$('scMode').disabled=code;
      $('scTip').textContent=rule?.calc?'Calculado pelo sistema ao preencher a etiqueta.':code?'Este campo alimenta um código e exige um valor.':
        f.type==='text'?'Aceita digitação livre e mantém zeros à esquerda.':'O operador pode alterar o valor inicial.';
      $('scOptsBox').hidden=f.type!=='list';$('scOpts').value=f.options.join(' | ');initial(f);
      $('scUp').disabled=group().ids[0]===sel;$('scDown').disabled=group().ids.at(-1)===sel;
    }
    $('scName').oninput=e=>model.name=e.target.value;
    $('scTabName').oninput=e=>{group().title=e.target.value;lists()};
    $('scTitle').oninput=e=>{current().title=e.target.value;lists()};
    $('scAuto').onchange=draw;
    function removeRule(){
      if(!model.rules)return;
      delete model.rules[sel];
      if(!Object.keys(model.rules).length)delete model.rules;
    }
    function referenced(){
      return Object.values(model.rules||{}).some(r=>r.a===sel||r.b===sel||r.when?.source===sel);
    }
    $('scType').onchange=e=>{
      if(referenced()){e.target.value=current().type;return warn('Este campo é usado em outra regra. Ajuste a regra antes de mudar o tipo.')}
      if(model.rules?.[sel]&&!confirm('A troca de tipo remove as regras deste campo. Continuar?')){e.target.value=current().type;return}
      removeRule();Object.assign(current(),{type:e.target.value,initial:'',options:[]});draw()};
    $('scMode').onchange=e=>{current().required=e.target.value==='required';lists()};
    $('scOpts').oninput=e=>{
      const f=current();f.options=[...new Set(e.target.value.split('|').map(s=>s.trim()).filter(Boolean))];initial(f);
    };
    $('scAddTab').onclick=()=>{
      tab=model.tabs.push({title:'Aba '+(model.tabs.length+1),ids:[]})-1;sel=null;draw();$('scTabName').select();
    };
    $('scDropTab').onclick=()=>{
      if(group().ids.length)return warn('Mova ou exclua os campos desta aba primeiro.');
      model.tabs.splice(tab,1);tab=Math.max(0,tab-1);sel=group().ids[0];draw();
    };
    $('scAddField').onclick=()=>{
      const f=newField();model.fields.push(f);group().ids.push(sel=f.id);draw();$('scTitle').focus();
    };
    $('scDrop').onclick=()=>{
      if(referenced())return warn('Este campo está em outra regra. Altere a origem antes de excluir.');
      if(!confirm('Excluir este campo do formulário?'))return;
      removeRule();
      model.fields=model.fields.filter(f=>f.id!==sel);
      group().ids=group().ids.filter(id=>id!==sel);sel=group().ids[0];draw();
    };
    $('scMove').onchange=e=>{
      group().ids=group().ids.filter(id=>id!==sel);tab=+e.target.value;group().ids.push(sel);draw();
    };
    for(const [id,delta] of [['Up',-1],['Down',1]]){
      $('scTab'+id).onclick=()=>{
        const [g]=model.tabs.splice(tab,1);tab+=delta;model.tabs.splice(tab,0,g);draw();
      };
      $('sc'+id).onclick=()=>{
        const ids=group().ids,i=ids.indexOf(sel);ids.splice(i,1);ids.splice(i+delta,0,sel);draw();
      };
    }
    function checked(){
      const next=structuredClone(model);
      next.name=next.name.trim();
      if($('scInitial')?.validity.badInput)throw Error('Confira o valor inicial.');
      if(!next.name)throw Error('Dê um nome ao setor ou modelo.');
      const seen=new Set();
      for(const g of next.tabs){
        g.title=g.title.trim();
        if(!g.title||seen.has(key(g.title)))throw Error('Cada aba precisa de um nome diferente.');
        if(!g.ids.length)throw Error('Adicione um campo em “'+g.title+'” ou exclua essa aba.');
        seen.add(key(g.title));
      }
      for(const f of next.fields){
        if(!f.title.trim())throw Error('Dê um nome a cada campo.');
        if(f.type==='list'&&!f.options.length)throw Error('Defina as opções de “'+f.title+'”.');
      }
      next.fields=M.sanitizeFields(next.fields);
      if($('scAuto').checked){
        Object.assign(next,autoLayout(next));
        if(next.guides?.some(g=>g.pos>=(g.axis==='x'?next.w:next.h-E.margin)))delete next.guides;
        if(next.safe*2>=Math.min(next.w,next.h-E.margin))delete next.safe;
      }
      else for(const el of next.items){
        if(el.field.startsWith('extra_')&&!next.fields.some(f=>f.id===el.field)){
          if(M.binding(el))throw Error('Um campo excluído ainda está no desenho. Remova o vínculo no Designer ou gere um novo desenho.');
          el.field='patient';
        }
      }
      for(const el of next.items)if(el.caption&&!next.rules?.[el.caption]?.when?.show)delete el.caption;
      return E.parse(JSON.stringify(DesignTools.upgrade(next)));
    }
    $('scSee').onclick=()=>{
      warn('');
      if(!$('scPreview').hidden)return resetPreview();
      try{
        const m=checked();
        const inputs=m.fields.map(f=>{
          const box=document.createElement('div');box.className='field';
          const label=document.createElement('label');label.textContent=f.title+(!m.rules&&(f.required||!$('scAuto').checked&&coded(f.id))?' *':'');
          label.append(input(f,app.date));box.append(label);return box;
        });
        if(m.rules){
          const controls=Object.fromEntries(m.fields.map((f,i)=>[f.id,inputs[i].querySelector('input,select')]));
          const clock=new Date();
          const update=()=>FieldRules.refresh(m,controls,clock,'');
          Object.values(controls).forEach(el=>el.oninput=el.onchange=update);update();
        }
        const tabs=m.tabs.map((g,i)=>button(g.title,()=>{
          tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
          $('scPreviewFields').replaceChildren(...g.ids.map(id=>inputs[m.fields.findIndex(f=>f.id===id)]));
        }));
        $('scPreviewTabs').replaceChildren(...tabs);tabs[tab].click();
        $('scBuild').hidden=true;$('scPreview').hidden=false;
        $('scSee').textContent='Continuar editando';$('scSee').setAttribute('aria-pressed',true);
      }catch(e){warn(e.message)}
    };
    $('scApply').onclick=()=>{
      try{
        const next=checked();
        if(source&&$('scAuto').checked&&!auto&&!confirm('Gerar o desenho automático vai substituir o desenho personalizado deste rascunho. Continuar?'))return;
        if(save(next)!==false)ui.close();
      }catch(e){warn(e.message)}
    };
    ui.onclose=()=>{$('scPreviewFields').replaceChildren();$('scPreviewTabs').replaceChildren()};
    return open;
  }
  return {mount,input};
})();
