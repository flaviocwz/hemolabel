// Regras declarativas dos formulários de setor. O arquivo nunca fornece código executável.
window.FieldRules=(()=>{
  'use strict';
  const $=id=>document.getElementById(id),meta=Symbol('regras');
  const labels={manual:'Digitado pelo operador',join:'Juntar dois campos',sum:'Somar',sub:'Subtrair',product:'Multiplicar',
    today:'Data de abertura',now:'Hora de abertura',expiry:'Validade em dias',serial:'Número sequencial'};
  const kinds={text:['join','serial'],number:['sum','sub','product'],date:['today','expiry'],time:['now'],list:[]};
  const binary=k=>['join','sum','sub','product'].includes(k);
  const field=(m,id)=>m.fields.find(f=>f.id===id);
  const str=(s,n)=>typeof s==='string'&&s.length<=n&&!/[\x00-\x1f]/.test(s);
  const integer=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
  function check(ok,s='Confira os valores e os campos usados nas regras.'){if(!ok)throw Error(s)}
  function compatible(kind,f){
    if(kind==='join')return true;
    return f.type===(kind==='expiry'?'date':'number');
  }
  function validate(m,input){
    check(m.tabs&&input&&typeof input==='object'&&!Array.isArray(input));
    const result={};let serial=0;
    for(const [id,r] of Object.entries(input)){
      const f=field(m,id),out={};
      check(f&&r&&typeof r==='object'&&!Array.isArray(r),'Uma regra usa um campo excluído. Confira os vínculos.');
      if(r.calc!==undefined){
        const k=r.calc;
        check(kinds[f.type].includes(k),'Cálculo incompatível com o tipo do campo.');
        out.calc=k;
        for(const key of binary(k)?['a','b']:k==='expiry'?['a']:[]){
          const other=field(m,r[key]);
          check(other&&other!==f&&compatible(k,other),'Confira os campos de origem de “'+f.title+'”.');
          out[key]=other.id;
        }
        if(k==='join'){check(str(r.sep,12));out.sep=r.sep}
        if(k==='expiry'){check(integer(r.days,0,36500),'Informe a validade em dias inteiros.');out.days=r.days}
        if(k==='serial'){
          check(++serial===1,'Use apenas uma série por modelo. Vincule o mesmo campo a todos os códigos.');
          check(str(r.series,20)&&/^\d+$/.test(r.series)&&str(r.prefix,16)&&integer(r.start,1,999999999)&&integer(r.width,1,10));
          Object.assign(out,{series:r.series,prefix:r.prefix,start:r.start,width:r.width});
        }
      }
      if(r.mask!==undefined){
        check(f.type==='text'&&!out.calc&&str(r.mask,48)&&/^[A#*][A#* .()\/-]*[A#*]$|^[A#*]$/.test(r.mask),
          'Comece e termine a máscara com A, # ou *. Use espaços, ponto, hífen, parênteses ou barra entre eles.');
        out.mask=r.mask;
      }
      if(r.when!==undefined){
        const w=r.when,other=field(m,w?.source);
        check(other&&other!==f&&['eq','ne','empty','filled','gt','lt'].includes(w.op)&&str(w.value,100),
          'Confira a condição de “'+f.title+'”. A origem precisa existir.');
        check(['empty','filled'].includes(w.op)||w.value.trim(),'Informe o valor para comparar.');
        if(['lt','gt'].includes(w.op))check(other.type==='number'&&Number.isFinite(Number(w.value)),'Use um campo numérico e um número para esta comparação.');
        for(const key of ['show','must','mark'])check(typeof w[key]==='boolean');
        check(w.show||w.must||w.mark,'Escolha o que deve acontecer quando a condição for atendida.');
        check(!(out.calc==='serial'&&w.show),'O número sequencial deve permanecer visível.');
        out.when={source:w.source,op:w.op,value:w.value,show:w.show,must:w.must,mark:w.mark};
      }
      check(Object.keys(out).length);
      result[id]=out;
    }
    const done=new Set(),visiting=new Set();
    function visit(id){
      if(done.has(id)||!result[id])return;
      check(!visiting.has(id),'Uma regra depende de si mesma. Altere a origem para evitar o ciclo.');
      visiting.add(id);
      const r=result[id];[r.a,r.b,r.when?.source].forEach(visit);
      visiting.delete(id);done.add(id);
    }
    Object.keys(result).forEach(visit);
    return result;
  }
  const digits=n=>String(n).padStart(2,'0');
  const br=s=>s?s.split('-').reverse().join('/'):'';
  const iso=d=>[String(d.getFullYear()).padStart(4,'0'),digits(d.getMonth()+1),digits(d.getDate())].join('-');
  function matches(s,w){
    const normalize=x=>x.trim().toLocaleLowerCase('pt-BR');
    switch(w.op){
      case 'filled':return !!s;
      case 'empty':return !s;
      case 'eq':return normalize(s)===normalize(w.value);
      case 'ne':return normalize(s)!==normalize(w.value);
      case 'gt':return !!s&&+s>+w.value;
      case 'lt':return !!s&&+s<+w.value;
    }
    return false;
  }
  const tokens={'#':/\d/,A:/[A-Za-zÀ-ÖØ-öø-ÿ]/,'*':/[0-9A-Za-zÀ-ÖØ-öø-ÿ]/};
  function masked(value,mask){
    let out='',i=0;
    for(const m of mask){
      if(i===value.length)break;
      if(tokens[m]){
        if(!tokens[m].test(value[i]))return {value,error:true};
        out+=value[i++];
      }else{
        if(m===value[i])i++;
        out+=m;
      }
    }
    return i<value.length?{value,error:true}:{value:out,error:!!value&&out.length<mask.length};
  }
  function compute(m,values,clock=new Date(),serial=''){
    const state={},data={[meta]:state};
    const read=id=>{
      if(state[id])return state[id].raw;
      const f=field(m,id),r=m.rules?.[id]||{},k=r.calc,w=r.when;
      const ok=w&&matches(read(w.source),w),hidden=!!(w?.show&&!ok);
      const required=!hidden&&(f.required||!!(ok&&w.must)||m.items.some(el=>LabelMedia.isCode(el)&&LabelMedia.binding(el)&&el.field===id));
      let raw=String(values[id]??'').trim(),error='';
      if(hidden)raw='';
      else if(k){
        const a=r.a?read(r.a):'',b=r.b?read(r.b):'';
        if(k==='today')raw=iso(clock);
        if(k==='now')raw=digits(clock.getHours())+':'+digits(clock.getMinutes());
        if(k==='serial')raw=serial||r.prefix+String(r.start).padStart(r.width,'0');
        if(k==='expiry'){
          raw='';
          if(a){
            const d=new Date(a+'T00:00:00Z');
            if(!Number.isNaN(d.getTime())){
              d.setUTCDate(d.getUTCDate()+r.days);
              if(d.getUTCFullYear()<=9999)raw=d.toISOString().slice(0,10);
            }
            if(!raw)error='Confira a data de origem e o prazo.';
          }
        }
        if(k==='join')raw=[data[r.a],data[r.b]].filter(Boolean).join(r.sep);
        if(['sum','sub','product'].includes(k)){
          raw='';
          if(a&&b){
            const n=k==='sum'?+a + +b:k==='sub'?+a - +b:+a * +b;
            if(!Number.isFinite(n)||Math.abs(n)>Number.MAX_SAFE_INTEGER)error='Resultado fora dos limites.';
            else raw=String(Number(n.toFixed(8)));
          }
        }
        if(raw.length>160){raw='';error='O resultado ultrapassa 160 caracteres.'}
        if(required&&!raw&&!error)error='Preencha os campos de origem de “'+f.title+'”.';
      }else if(r.mask){
        const formatted=masked(raw,r.mask);raw=formatted.value;
        if(formatted.error)error='Use o formato '+r.mask+'.';
      }
      state[id]={raw,required,hidden,highlight:!!(ok&&w.mark&&raw),error,computed:!!k};
      data[id]=f.type==='date'?br(raw):raw;
      return raw;
    };
    for(const f of m.fields)read(f.id);
    return data;
  }
  function sample(m,base){
    if(!m.rules)return base;
    const values={};
    for(const f of m.fields){
      const r=m.rules[f.id];
      values[f.id]=r?.mask?r.mask.replaceAll('A','X').replace(/[#*]/g,'1'):f.type==='date'?'2026-03-03':base[f.id];
    }
    return {...base,...compute(m,values,new Date(2026,2,3,9,30))};
  }
  function refresh(m,controls,clock,serial){
    const data=compute(m,Object.fromEntries(m.fields.map(f=>[f.id,controls[f.id].value])),clock,serial);
    for(const f of m.fields){
      const el=controls[f.id],s=data[meta][f.id],r=m.rules[f.id];
      const box=el.closest('.field'),label=box.querySelector('label');
      if(s.computed||s.hidden||r?.mask&&s.raw!==el.value)el.value=s.raw;
      el.disabled=s.hidden;el.readOnly=s.computed;
      el.required=s.required;el.setCustomValidity(s.error);
      if(r?.mask)el.placeholder=r.mask;
      box.hidden=s.hidden;box.classList.toggle('dynamic-mark',s.highlight);
      box.classList.toggle('calculated',s.computed);
      label.querySelector('.req')?.remove();
      if(s.required){
        const star=document.createElement('span');star.className='req';star.textContent=' *';label.append(star);
      }
      let note=box.querySelector('.rule-error');
      if(!note){note=document.createElement('small');note.className='rule-error';box.append(note)}
      note.textContent=s.error;note.hidden=!s.error;
    }
    return data;
  }
  const storage='hemolabel.serial.v1';
  function counters(input=JSON.parse(localStorage.getItem(storage)??'{}')){
    check(input&&typeof input==='object'&&!Array.isArray(input)&&Object.entries(input).every(([k,v])=>/^\d{1,20}$/.test(k)&&integer(v,1,999999999)),
      'Não foi possível conferir a numeração. Verifique o backup.');
    return {...input};
  }
  function serialFor(m){
    const rule=Object.values(m?.rules||{}).find(r=>r.calc==='serial');
    if(!rule)return null;
    const {series,start,prefix,width}=rule;
    const next=()=>Math.max(start,1+(counters()[series]||0));
    const n=next();
    check(n<=999999999,'Série esgotada. Configure uma nova série.');
    const value=prefix+String(n).padStart(width,'0');
    let reserved=false,signature;
    return {value,get reserved(){return reserved},
      async reserve(payload,verify){
        check(navigator.locks,'A numeração exige um navegador com bloqueio entre abas.');
        await navigator.locks.request('hemolabel-serial',()=>{
          check(!localStorage.getItem('hemolabel.batch.v1'),'Conclua ou encerre o lote pendente antes de emitir outra etiqueta numerada.');
          check(verify()&&HemoWorkspace.ready(),'O formulário mudou. Confira os dados e a prévia antes de enviar.');
          if(reserved){check(signature===payload,'Os dados foram alterados. Use Limpar para iniciar uma nova etiqueta.');return}
          check(next()===n,'A série avançou em outra aba. Use Limpar para atualizar o número.');
          const values=counters();values[series]=n;
          localStorage.setItem(storage,JSON.stringify(values));
          check(counters()[series]===n,'Não foi possível reservar o número.');
          reserved=true;signature=payload;
        });
      }
    };
  }
  function caption(r){
    return r?[labels[r.calc],r.mask&&('Máscara '+r.mask),r.when&&'Com condição'].filter(Boolean).join(' · '):'';
  }

  function configure(m,f,done){
    const dialog=$('ruleEditor'),r=m.rules?.[f.id]||{},w=r.when;
    const others=m.fields.filter(other=>other!==f);
    const options=(id,fields,empty='Selecione')=>$(id).replaceChildren(new Option(empty,''),...fields.map(g=>new Option(g.title||'Sem nome',g.id)));
    $('ruleTitle').textContent=f.title||'Regras e cálculos';
    $('calcType').replaceChildren(...['manual',...kinds[f.type]].map(k=>new Option(labels[k],k)));
    $('calcType').value=r.calc||'manual';
    $('ruleMsg').textContent='';$('dropRule').hidden=!m.rules?.[f.id];
    function showCalc(){
      const k=$('calcType').value,both=binary(k);
      for(const id of ['calcA','calcB'])options(id,others.filter(g=>compatible(k,g)));
      $('calcALabel').hidden=!both&&k!=='expiry';$('calcBLabel').hidden=!both;
      $('maskLabel').hidden=k!=='manual'||f.type!=='text';
      $('sepLabel').hidden=k!=='join';$('daysLabel').hidden=k!=='expiry';
      $('seriesOpts').hidden=$('seriesInfo').hidden=k!=='serial';
      $('restartSeq').parentElement.hidden=!r.series;
      $('calcTip').textContent=k==='manual'?'':k==='now'||k==='today'?'Usa o relógio do computador ao abrir ou limpar a etiqueta.':
        k==='expiry'?'Informe a data de origem e o prazo aprovado pelo setor. A soma usa dias corridos.':
        k==='serial'?'A prévia não consome números. O envio confirmado e a exportação ZPL reservam o número.':
        k==='join'?'A ordem dos campos define o resultado.':'O cálculo usa dois campos numéricos e arredonda para até oito casas decimais.';
    }
    $('calcType').onchange=showCalc;showCalc();
    $('calcA').value=r.a||'';$('calcB').value=r.b||'';
    $('joinSep').value=r.sep??' - ';$('addDays').value=r.days??1;
    $('prefixSeq').value=r.prefix||'';$('startSeq').value=r.start||1;$('sizeSeq').value=r.width||5;
    $('restartSeq').checked=false;
    $('ruleMask').value=r.mask||'';
    options('ruleIf',others,'Sempre visível, sem condição');
    $('ruleIf').value=w?.source||'';$('ruleOp').value=w?.op||'eq';$('ruleValue').value=w?.value||'';
    $('onlyWhen').checked=!!w?.show;$('mustWhen').checked=!!w?.must;$('markWhen').checked=!!w?.mark;
    function showCondition(){
      const source=field(m,$('ruleIf').value),v=$('ruleValue');
      $('ruleWhen').hidden=!source;$('condLabel').hidden=['empty','filled'].includes($('ruleOp').value);
      v.type=['date','time','number'].includes(source?.type)?source.type:'text';
      $('ruleChoices').replaceChildren(...(source?.options||[]).map(s=>new Option(s,s)));
    }
    $('ruleIf').onchange=()=>{$('ruleValue').value='';showCondition()};
    $('ruleOp').onchange=showCondition;showCondition();
    function save(drop){
      try{
        const rules={...m.rules},next={},k=$('calcType').value;
        delete rules[f.id];
        if(!drop){
          if(k!=='manual'){
            next.calc=k;
            if(binary(k)||k==='expiry')next.a=$('calcA').value;
            if(binary(k))next.b=$('calcB').value;
            if(k==='join')next.sep=$('joinSep').value;
            if(k==='expiry')next.days=$('addDays').valueAsNumber;
            if(k==='serial'){
              const restart=$('restartSeq').checked;
              const prefix=$('prefixSeq').value.trim();
              check(!restart||prefix!==r.prefix,'Para reiniciar, defina outro prefixo e confira se ele nunca foi usado.');
              Object.assign(next,{prefix,start:$('startSeq').valueAsNumber,width:$('sizeSeq').valueAsNumber,
                series:!restart&&r.series?r.series:DesignTools.id()});
            }
          }else if(f.type==='text'&&$('ruleMask').value)next.mask=$('ruleMask').value;
          if($('ruleIf').value)next.when={source:$('ruleIf').value,op:$('ruleOp').value,value:$('ruleValue').value.trim(),
            show:$('onlyWhen').checked,must:$('mustWhen').checked,mark:$('markWhen').checked};
          if(Object.keys(next).length)rules[f.id]=next;
        }
        if(Object.keys(rules).length)m.rules=validate(m,rules);else delete m.rules;
        if(next.calc)f.initial='';
        dialog.close();done();
      }catch(e){$('ruleMsg').textContent=e.message}
    }
    $('applyRule').onclick=()=>save(false);$('dropRule').onclick=()=>save(true);
    dialog.showModal();
  }
  function copyList(m,f,done){
    const drafts=JSON.parse(localStorage.getItem('hemolabel.designer.v2')??localStorage.getItem('hemolabel.designer.v1')??'[]');
    const lists=[m,...drafts.map(LabelLibrary.parse)].flatMap(d=>d.fields.filter(g=>g!==f&&g.type==='list'&&g.options.length)
      .map(g=>({title:(d.name||'Neste setor')+' · '+g.title,options:g.options})));
    $('listSource').replaceChildren(...lists.map((g,i)=>new Option(g.title,i)));
    $('useList').disabled=!lists.length;
    $('listSource').onchange=()=>$('listValues').textContent=lists.length?lists[+$('listSource').value].options.join(' • '):'Cadastre uma lista em outro campo ou salve um modelo com opções.';
    $('listSource').onchange();
    $('useList').onclick=()=>{
      f.options=lists[+$('listSource').value].options.slice();
      if(!f.options.includes(f.initial))f.initial='';
      $('listsEditor').close();done();
    };
    $('listsEditor').showModal();
  }
  return {meta,validate,sample,refresh,compute,caption,configure,copyList,serialFor,storage,counters};
})();
