// Um envio por decisão do operador. A fila nunca serve como comprovante físico.
const Batch=(()=>{
  'use strict';
  const $=id=>document.getElementById(id),E=LabelEngine,{check}=Press;
  const key=HemoStore.keys.batch,recent=key+'.last',message='Os dados mudaram. Reabra a central e confira a planilha original.';
  const get=()=>HemoStore.get(key),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const active=()=>JSON.parse(get());
  const text=(id,v)=>$(id).textContent=v;
  function element(tag,value,css){
    const e=document.createElement(tag);e.textContent=value??'';if(css)e.className=css;return e;
  }
  const makeButton=(id,label,fn,style)=>{
    const el=element('button',label,style);el.id=id;el.onclick=fn;return el;
  };
  const digest=z=>Sheets.hash(new TextEncoder().encode(z).buffer);
  const write=(k,o)=>{
    const s=JSON.stringify(o);HemoStore.put(k,s);
    check(HemoStore.get(k)===s,'Não foi possível confirmar a gravação. Confira o espaço no PC.');
  };
  function mount(app){
    const dialog=$('batch');
    let ctx,book,bytes,fileHash,mapKey,rows=[],selected=0,busy=false,initial,plan,viewId=0,issueOnly=false,single;
    const say=(s,bad=false)=>{
      text('btMsg',s);$('btMsg').classList.toggle('bad',bad);
      if(s&&dialog.open)$('btMsg').scrollIntoView({block:'nearest'});
    };
    const run=fn=>async()=>{
      if(busy)return;
      busy=true;dialog.classList.add('busy');dialog.querySelectorAll('section,#btArchive,.close').forEach(e=>e.inert=true);
      try{say('');await fn()}catch(e){say(e.message||'Falha na operação. Confira os arquivos e a fila.',true)}
      finally{busy=false;dialog.classList.remove('busy');dialog.querySelectorAll('section,#btArchive,.close').forEach(e=>e.inert=false);badge()}
    };
    dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
    const lock=async fn=>{
      check(navigator.locks,'Use um navegador com suporte ao bloqueio entre abas.');
      return navigator.locks.request('hemolabel-serial',fn);
    };
    function badge(){
      try{
        const j=active();
        $('batchOpen').classList.toggle('waiting',!!j);
        $('batchOpen').querySelector('span').textContent=j?'Retomar lote · '+j.index+'/'+j.total:'Impressão em lote';
      }catch{text('batchOpen','Revisar lote local')}
    }
    function context(){
      const model=app.pub.active,mode=$('model').value,dpi=+$('dpi').value,font=$('valueFont').value;
      const profile=Press.current(),g=Press.geometry(model,mode,dpi);
      const queue=app.queue(),fields=Sheets.fields(app),series=Object.values(model?.rules||{}).find(r=>r.calc==='serial');
      const label=model?.name||({standard:'Padrão',modern:'Moderno',dual:'Segmento + Bolsa'})[mode]||'Padrão';
      return {model,mode,dpi,font,profile,g,fields,series,queue,label};
    }
    function checkLive(){
      check(app.ready()&&get()===initial&&ctx.model===app.pub.active&&ctx.mode===$('model').value&&ctx.dpi===+$('dpi').value&&ctx.font===$('valueFont').value&&ctx.queue===app.queue()&&same(ctx.profile,Press.current()),message);
      if(ctx.model)check(app.pub.list().some(m=>same(m,ctx.model)),message);
      check(same(ctx.fields,Sheets.fields(app)),message);
    }
    function info(c){
      const {g,dpi,profile,label,queue}=c;
      return [label,profile?.name||'Sem perfil',queue||'Sem fila selecionada',dpi+' DPI',g.dual?'960 × 640 pontos':g.w+' × '+g.h+' mm',g.angle?'Giro '+g.angle+'°':'Sem giro'].join('  •  ');
    }
    function paint(row,c,qty=1){
      const {model,mode,dpi,profile}=c;
      Press.checkProfile(profile,c.g,dpi);
      if(model){
        const canvas=document.createElement('canvas');
        const issues=E.render(canvas,model,row.data,false);
        const issue=issues.find(v=>v.msg!=='vazio'||model.items[v.i].type==='text');
        if(issue)throw Error('Item '+(issue.i+1)+' • '+issue.msg+'.');
        check(!E.blank(canvas),'Etiqueta em branco.');
        Press.shift(canvas,profile);
        return {get:async()=>canvas,zpl:()=>Press.tune(E.zpl(canvas,qty),profile)};
      }
      const z=Press.native(app.legacy(row.data,dpi,qty),profile);
      const {svg,warnings}=app.preview(z,mode,dpi);
      return {get:()=>Press.raster(svg),zpl:()=>Press.tune(z,profile),notice:[...warnings].join(' ')};
    }
    $('singleProof').onclick=async()=>{
      if(!app.validate())return;
      try{
        const c=context();
        Press.checkProfile(c.profile,c.g,c.dpi);
        const canvas=c.model?app.pub.canvas:await paint({data:app.collect()},c).get();
        const copy=document.createElement('canvas');copy.width=canvas.width;copy.height=canvas.height;
        copy.getContext('2d').drawImage(canvas,0,0);
        single={canvas:copy,c};$('proofView').replaceChildren(copy);
        text('proofSize',info(c)+(c.model?'':' • Simulação da fonte Zebra.'));
        text('proofMsg','');$('proofDlg').showModal();
      }catch(e){app.status(e.message,true)}
    };
    $('proofDlg').onclose=()=>{single=null;$('proofView').replaceChildren()};
    for(const [id,type] of [['prPng','png'],['prPdf','pdf']])$(id).onclick=async()=>{
      const {canvas,c}=single;
      try{await Press.proof(type,[()=>canvas],c.g,c.dpi)}catch(e){text('proofMsg',e.message)}
    };
    function stage(n){
      [...$('btSteps').children].forEach((s,i)=>s.classList.toggle('on',i===n));
      $('btSource').hidden=n!==0;$('btReview').hidden=n===0;
      $('btMonitorBar').hidden=n!==2;$('btMini').hidden=n===2;$('btCurrent').hidden=n!==2;$('btLaunch').hidden=n!==1;$('btAck').hidden=n!==1;
      $('btResume').hidden=n!==0||!initial;
      $('btCheckpoint').hidden=!initial&&!HemoStore.get(recent);
      $('btCheckpoint').textContent=initial?'Salvar conferência':'Salvar última conferência';
      $('btCloseLost').hidden=n!==0||!initial||!$('btEnd').disabled;
      $('btEnd').hidden=!initial;$('btImport').hidden=n!==0;
      $('btArchive').hidden=!initial&&!HemoStore.get(recent)&&n!==0;
      dialog.scrollTop=0;
    }
    function open(){
      for(const id of ['btRows','btImage','btCols','btFileName','btSheet','btCurrent','btMini'])$(id).replaceChildren();
      ctx=context();initial=get();plan=null;rows=[];bytes=book=null;viewId++;
      $('btFile').value='';$('btJson').value='';$('btOrigin').hidden=true;$('btEncoding').value='utf-8';
      text('btFileName','');text('btInfo',info(ctx));$('btCsv').hidden=true;
      const j=active();
      $('btEnd').disabled=!!j&&(['sent','pending'].includes(j.status)||j.until>j.index+1);
      if(j)text('btResume','Lote '+j.id+' pausado • '+j.index+' de '+j.total+' registros conferidos. Use o mesmo modelo e reabra a planilha original. Nenhum envio será repetido automaticamente.');
      stage(0);say('');
    }
    $('batchOpen').onclick=()=>{
      try{open();dialog.showModal()}catch(e){app.status('Confira os dados locais. '+e.message,true)}
    };
    dialog.addEventListener('close',()=>{
      viewId++;rows=[];bytes=book=plan=ctx=null;
      for(const id of ['btRows','btImage','btCols','btFileName','btSheet','btCurrent','btMini'])$(id).replaceChildren();
      $('btFile').value='';badge();
    });
    async function columns(){
      $('btCols').replaceChildren();$('btValidate').disabled=$('btRemember').disabled=true;
      const name=$('btSheet').value;
      const {titles,rows:source,blank}=Sheets.table(book,name);
      Object.assign(ctx,{titles,source,era:book.era,sheet:name});
      mapKey=await Sheets.hash([ctx.model,ctx.mode,ctx.fields,titles]);
      const saved=Press.getLinks().find(e=>e.id===mapKey);
      const j=active();
      const preset=j?.mapKey===mapKey?j.cols:saved?.cols;
      text('btMeta',[source.length+' registros',blank+' linhas vazias ignoradas',book.note,preset?'Vínculos recuperados':'Confira os vínculos sugeridos','* obrigatório'].join('  •  '));
      for(const [i,f] of ctx.fields.entries()){
        const el=document.createElement('select');el.dataset.field=f.id;
        el.add(new Option(f.type==='qty'?'1 por registro':'Sem valor',-1));
        titles.forEach((t,n)=>el.add(new Option(t,n)));
        const matches=titles.map((v,k)=>Sheets.normal(v)===Sheets.normal(f.title)?k:-1).filter(k=>k>=0);
        el.value=preset?.[i]??(matches.length===1?matches[0]:-1);
        const label=element('label',f.title+(f.required?' *':''));
        const sample=element('small');
        el.onchange=()=>{
          const cell=source[0].cells[+el.value];
          sample.textContent=+el.value<0?'':('Linha '+source[0].line+' · '+(cell?.w??cell?.v??'')).slice(0,80);
        };
        el.onchange();label.append(el,sample);$('btCols').append(label);
      }
      $('btValidate').disabled=$('btRemember').disabled=false;
    }
    function mapping(){
      const cols=[...$('btCols').querySelectorAll('select')].map(el=>+el.value);
      check(cols.length===ctx.fields.length&&cols.every(n=>Number.isInteger(n)&&n>=-1&&n<ctx.titles.length),'Confira as colunas.');
      const used=cols.filter(n=>n>=0);
      check(used.length===new Set(used).size,'Use cada coluna uma única vez.');
      check(used.length,'Escolha ao menos uma coluna.');
      return cols;
    }
    $('btTemplate').onclick=run(()=>Sheets.template(ctx.fields));
    $('btChoose').onclick=()=>{$('btFile').value='';$('btFile').click()};
    async function read(){
      $('btOrigin').hidden=false;$('btValidate').disabled=$('btRemember').disabled=true;
      $('btCols').replaceChildren();text('btMeta','');$('btSheet').replaceChildren();
      const f=$('btFile').files[0];if(!f)return;
      text('btFileName',f.name);$('btCsv').hidden=!/\.csv$/i.test(f.name);
      check(f.size>0&&f.size<=5242880,'Escolha uma planilha de até 5 MB.');
      bytes=await f.arrayBuffer();fileHash=await Sheets.hash(bytes);
      book=Sheets.open(f,bytes,$('btEncoding').value);
      $('btSheet').replaceChildren(...book.names.map(n=>new Option(n,n)));
      await columns();
    }
    $('btFile').onchange=$('btEncoding').onchange=run(read);
    $('btSheet').onchange=run(columns);
    $('btRemember').onclick=run(()=>{
      const cols=mapping(),id=mapKey;
      HemoWorkspace.authorize(()=>{
        try{
          const v=Press.getLinks().filter(e=>e.id!==id);
          write(Press.links,Press.validLinks([{id,cols},...v].slice(0,60)));
          say('Vínculos salvos neste PC para este modelo e cabeçalho.');
        }catch(e){say(e.message,true)}
      });
    });
    function serial(r,n){
      check(n<=999999999,'A série não comporta este lote.');
      return r.prefix+String(n).padStart(r.width,'0');
    }
    function counter(r){return r?Math.max(r.start,(FieldRules.counters()[r.series]||0)+1):0}
    async function validate(){
      checkLive();
      const cols=mapping(),j=active(),{series,model,mode,profile,dpi,font,queue,sheet}=ctx;
      if(model)app.pub.check(model);
      Press.checkProfile(profile,ctx.g,dpi,queue);
      check(mode!=='dual'||model||dpi===203,'Para lotes, use o Segmento + Bolsa de referência em 203 DPI.');
      const time=ctx.time=j?.time||Date.now(),base=j?.base??counter(series);
      const fingerprint=await Sheets.hash([fileHash,sheet,$('btCsv').hidden?'xlsx':$('btEncoding').value,cols,mapKey,mode,dpi,font,profile,queue]);
      if(j)check(j.fingerprint===fingerprint,'O arquivo, a aba, os vínculos, o modelo, a fila ou o perfil diferem do lote pausado. Confira o original.');
      rows=[];const seen=new Map();
      for(const [i,r] of ctx.source.entries()){
        if(i%8===0){
          text('btMsg','Conferindo '+(i+1)+' de '+ctx.source.length+'…');
          await new Promise(resolve=>setTimeout(resolve,0));
        }
        const row={line:r.line,serial:series?serial(series,base+i):''};rows.push(row);
        try{
          Object.assign(row,Sheets.decode({...r,serial:row.serial},ctx.fields,cols,ctx));
          const result=paint(row,ctx,row.qty);
          row.hash=await digest(result.zpl());
          row.notice=result.notice||'';
          const key=JSON.stringify(row.raw);
          if(seen.has(key))row.notice='Repete os dados da linha '+seen.get(key)+'. '+row.notice;
          else seen.set(key,row.line);
          row.size=Math.max(0,...Object.values(row.data).map(s=>s.length));
        }catch(e){row.error=e.message||'Confira a linha.'}
      }
      checkLive();
      const records=rows.map(r=>({line:r.line,qty:r.qty,hash:r.hash,ok:0,attempts:0}));
      const errors=rows.filter(r=>r.error).length;
      if(j)check(!errors&&j.total===rows.length&&records.every((r,i)=>['line','qty','hash'].every(k=>r[k]===j.records[i][k])), 'As etiquetas mudaram. Mantenha o lote pausado e confira os dados e as fontes do PC.');
      plan=j||{v:1,id:crypto.randomUUID().slice(0,8).toUpperCase(),fingerprint,mapKey,cols,time,base,total:rows.length,records,index:0,status:'ready'};
      if(j)check(j.index>=0&&j.index<rows.length&&['ready','pending','sent','partial'].includes(j.status),message);
      const count=rows.reduce((sum,r)=>sum+(r.qty||0),0);
      $('btTotals').replaceChildren();
      for(const [n,label] of [[rows.length,'Registros'],[errors?'—':count,'Etiquetas'],[series?rows.length:'—','Números'],[errors,'Erros']]){
        const s=element('span');s.append(element('b',n),label);$('btTotals').append(s);
      }
      $('btChecked').checked=false;$('btStart').disabled=!!errors||!queue||!profile;
      $('btStart').textContent=queue&&profile?'Iniciar lote':'Ative um perfil para imprimir';
      const samples=$('btMini');samples.replaceChildren();
      for(const k of new Set([0,longest(),rows.length-1])){
        const row=rows[k];if(row.error)continue;
        const original=await paint(row,ctx).get();
        const thumb=document.createElement('canvas');
        const scale=Math.min(180/original.width,112/original.height);
        thumb.width=Math.round(original.width*scale);thumb.height=Math.round(original.height*scale);
        thumb.getContext('2d').drawImage(original,0,0,thumb.width,thumb.height);
        const b=makeButton('btMini'+k,'Linha '+row.line,()=>{selected=k;issueOnly=false;draw()});
        b.prepend(thumb);samples.append(b);
      }
      stage(j?2:1);issueOnly=false;
      selected=j?j.index:Math.max(0,rows.findIndex(r=>r.error));
      draw();if(j)controls();
      say(errors?'Corrija as linhas indicadas no arquivo e abra a planilha novamente.':j?'Lote recuperado em pausa. Confira o papel e a fila.':!profile?'Prévia disponível. Para imprimir, ative um perfil em Administração → Impressora.':'Confira as amostras, os avisos e o total antes de iniciar.',!!errors);
    }
    $('btValidate').onclick=run(validate);
    $('btBack').onclick=()=>{say('');stage(0)};
    const longest=()=>rows.reduce((a,b,i)=>b.size>(rows[a].size||0)?i:a,0);
    async function show(i){
      const row=rows[selected=i],token=++viewId;
      [...$('btRows').children].forEach(b=>b.classList.toggle('selected',+b.dataset.i===i));
      $('btImage').replaceChildren();
      text('btCaption','Linha '+row.line+' · Saída no rolo ↓ '+(row.serial?' · '+row.serial:'')+(ctx.model?'':' · Simulação'));
      $('btPng').disabled=$('btPdf').disabled=!!row.error;
      try{
        if(row.error){text('btImage',row.error);return}
        const canvas=await paint(row,ctx).get();
        if(token===viewId)$('btImage').replaceChildren(canvas);
      }catch(e){say(e.message,true)}
    }
    function draw(){
      const list=$('btRows');list.replaceChildren();
      rows.forEach((r,i)=>{
        if(issueOnly&&!r.error&&!r.notice)return;
        const b=element('button','Linha '+r.line+'  ·  '+(r.error?'Corrigir':(r.serial?r.serial+'  ·  ':'')+r.qty+' via(s)'+(i<plan.index?'  ✓':'')+(r.notice?'  ·  Conferir':'')),r.error?'bad':r.notice?'attention':'');
        const description=Object.values(r.raw||{}).filter(Boolean).join(' · ').slice(0,75);
        b.append(element('small',r.error||r.notice||description||'Conferir amostra'));
        b.onclick=()=>show(i);b.dataset.i=i;list.append(b);
      });
      if(!list.children.length)list.append(element('p','Sem alertas.'));
      show(selected);
      if(selected)list.querySelector('.selected')?.scrollIntoView({block:'nearest'});
    }
    $('btIssues').onclick=()=>{issueOnly=true;selected=Math.max(0,rows.findIndex(r=>r.error||r.notice));draw()};
    for(const [id,index] of [['btAll',()=>0],['btLast',()=>rows.length-1],['btLongest',longest]]){
      $(id).onclick=()=>{issueOnly=false;selected=index();draw()};
    }
    for(const [id,type] of [['btPng','png'],['btPdf','pdf'],['btSample','pdf']]){
      $(id).onclick=run(async()=>{
        checkLive();
        const ids=id==='btSample'?[...new Set([0,longest(),rows.length-1])]:[selected];
        check(ids.every(i=>!rows[i].error),'Corrija as linhas com erro antes de gerar as provas.');
        await Press.proof(type,ids.map(i=>paint(rows[i],ctx).get),ctx.g,ctx.dpi);
        say('Prova gerada sem reservar números. Proteja os arquivos com dados pessoais.');
      });
    }

    // O diário contém apenas posições, contagens, identificadores e resumos de conferência.
    function save(j){
      check(get()===initial,message);
      j.updated=Date.now();j.rev=(j.rev||0)+1;
      write(key,j);initial=JSON.stringify(j);plan=j;
    }
    function finish(j,state){
      check(get()===initial,message);
      write(recent,{...j,status:state,updated:Date.now()});
      HemoStore.put(key,null);check(!get(),message);initial=null;
    }
    // Escuta opcional de falhas. Os eventos da fila não alteram as contagens físicas.
    let monitoring=false,alarm='';
    const eventNames={PAPER_OUT:'Sem papel',PAPEROUT:'Sem papel',PAPER_JAM:'Papel preso',OFFLINE:'Impressora desligada ou desconectada',PAUSED:'Fila pausada',ERROR:'Erro na impressão',CANCELED:'Envio cancelado',ABORTED:'Envio interrompido'};
    function event(e){
      if(!ctx||!dialog.open||e.printerName!==ctx.queue)return;
      if(e.eventType==='JOB'&&!plan?.records.some(r=>r.job===e.jobName))return;
      if(['ERROR','FATAL','WARN'].includes(e.severity)){
        alarm=eventNames[e.statusText]||'Alerta na fila';
        text('btStatus',alarm+' • Verifique a Zebra e a fila. Depois clique em Verificar fila.');
      }else if(!alarm)text('btStatus','Último evento • '+(e.statusText||'Sem detalhes')+'. Confira a saída física.');
    }
    async function startMonitor(){
      const q=await app.find();
      check(q===ctx.queue,message);
      check(qz.printers.startListening&&qz.printers.getStatus,'Sem monitoramento disponível. Confira a fila do Windows manualmente.');
      qz.printers.setPrinterCallbacks(event);
      if(!monitoring)await qz.printers.startListening(q,{jobData:false});
      monitoring=true;
      const previous=alarm;
      alarm='';
      text('btStatus','Aguardando eventos da fila. Confira também a impressão no papel.');
      try{await qz.printers.getStatus()}catch(e){alarm=previous;throw e}
    }
    $('btMonitor').onclick=run(startMonitor);
    dialog.addEventListener('close',()=>{
      if(monitoring){
        qz.printers.setPrinterCallbacks([]);
        if(qz.websocket.isActive())qz.printers.stopListening().catch(()=>{});
      }
      monitoring=false;alarm='';text('btStatus','');
    });
    function controls(){
      const j=plan,r=j.records[j.index],node=$('btCurrent');
      const pending=['pending','sent'].includes(j.status),n=r.qty-r.ok;
      const serial=rows[j.index].serial;
      const bar=element('progress');bar.value=j.index;bar.max=j.total;
      const title=element('strong','Lote '+j.id+'  •  '+j.index+' de '+j.total+' conferidos  •  Linha '+r.line+(serial?'  •  '+serial:''));
      const msg=element('p',pending?(j.status==='sent'?'Enviada à fila. ':'Saída incerta. ')+'Confira o papel e aguarde o fim do trabalho. A Zebra pode repetir a última via. Informe o total de vias completas desta linha, incluindo as anteriores.':
        'Pausado antes do envio. '+r.ok+' de '+r.qty+' vias conferidas. Confira a prévia desta linha antes de enviar.');
      const actions=element('div');actions.id='btBar';
      node.replaceChildren(title,bar,msg,actions);
      if(pending){
        if(j.until>j.index+1)msg.append(' Este envio inclui mais '+(j.until-j.index-1)+' registro(s) a conferir.');
        const label=element('label','Conferidas de '+r.qty);
        const input=document.createElement('input');input.id='btCount';input.type='number';input.min=r.ok;input.max=r.qty;input.required=true;
        label.append(input);actions.append(label,makeButton('btConfirm','Registrar contagem',run(record),'navy'));
      }else{
        const sendButton=makeButton('btSend','',run(send),'navy');
        const choose=document.createElement('select');choose.id='btBlock';
        const max=j.status==='partial'?1:Math.min(j.total-j.index,5);
        for(let i=1;i<=max;i++)choose.add(new Option(i+' registro'+(i>1?'s':''),i));
        choose.onchange=()=>{
          const num=+choose.value;
          const sum=j.records.slice(j.index,j.index+num).reduce((a,v)=>a+v.qty-v.ok,0);
          sendButton.textContent=(j.status==='partial'?'Reimprimir ':'Enviar ')+sum+' via(s)';
          msg.textContent='Linha '+r.line+(num>1?' até '+j.records[j.index+num-1].line:'')+' • '+sum+' via(s) neste envio. Confira a prévia antes de enviar.';
        };
        if(max>1){
          const label=element('label','Enviar até');label.append(choose);actions.append(label);
        }
        choose.onchange();actions.append(sendButton);
      }
      actions.append(makeButton('btPause','Pausar e fechar',()=>dialog.close()));
      $('btEnd').disabled=pending||j.until>j.index+1;
      issueOnly=false;selected=j.index;draw();
    }
    $('btStart').onclick=run(async()=>{
      check($('btChecked').checked,'Marque a conferência antes de iniciar.');
      check(ctx.profile&&ctx.queue&&!rows.some(r=>r.error)&&!initial,message);
      checkLive();
      const q=await app.find();check(q===ctx.queue,message);
      const last=JSON.parse(HemoStore.get(recent)||'null');
      const duplicate=last?.fingerprint===plan.fingerprint;
      if(!confirm((duplicate?'ATENÇÃO • Esta planilha já foi usada no último lote. Confira se deseja emitir novamente.\n':'')+
        'Preparar '+rows.length+' registros e '+rows.reduce((s,r)=>s+r.qty,0)+' etiquetas?\n'+info(ctx)+'\nVocê escolhe de 1 a 5 registros por envio e confere cada linha no papel.'))return;
      await lock(()=>{
        checkLive();check(counter(ctx.series)===plan.base,'A série avançou. Confira novamente a planilha.');
        save(plan);
      });
      stage(2);controls();say('Lote preparado. Nenhuma etiqueta enviada.');
    });
    async function send(){
      checkLive();
      const j=structuredClone(plan),i=j.index,r=j.records[i],number=j.base+i;
      check(initial&&['ready','partial'].includes(j.status)&&ctx.profile&&r.qty>r.ok,message);
      check(selected===i,'Selecione a linha '+r.line+' na lista antes de enviar.');
      const count=Number($('btBlock')?.value||1),series=ctx.series;
      check(Number.isInteger(count)&&count>=1&&count<=5&&i+count<=j.total&&(j.status==='ready'||count===1),message);
      check(!alarm,'Confira o aviso da impressora e use Verificar fila.');
      const chunks=[],summary=[];
      for(let k=i;k<i+count;k++){
        const rec=j.records[k],row=rows[k],qty=rec.qty-rec.ok;
        const zpl=paint(row,ctx,rec.qty).zpl();
        check(await digest(zpl)===rec.hash,'A imagem mudou. Confira a linha novamente.');
        chunks.push(qty===rec.qty?zpl:paint(row,ctx,qty).zpl());
        summary.push('Linha '+rec.line+' · '+qty+' via(s)'+(row.serial?' · '+row.serial:''));
      }
      const z=chunks.join('\n');
      const q=await app.find();
      check(q===ctx.queue&&q===ctx.profile.queue,message);checkLive();
      const jobName='HL-'+j.id+'-'+r.line+'-'+(r.attempts+1);
      const config=qz.configs.create(q,{forceRaw:true,encoding:'UTF-8',jobName});
      if(!confirm((j.status==='partial'?'REIMPRESSÃO • Confirme que o envio anterior terminou.\n':'')+
        summary.join('\n')+'\n'+info(ctx)+'\nEnviar agora?'))return;
      const dispatch=Lab.preparePrint(config,[z]);
      if(!dispatch){say('Impressão de treinamento cancelada.');return}
      try{
        await lock(()=>{
          checkLive();
          check(!alarm,'Confira a impressora.');
          if(j.status==='ready')j.until=i+count;
          const counters=FieldRules.counters();
          if(series){
            if(j.status==='ready'){
              check(counter(series)===number,'A série mudou. Confira o último número físico.');
              // Uma interrupção antes do envio pode deixar uma lacuna, nunca reutilize o número.
              counters[series.series]=j.base+j.until-1;
              write(FieldRules.storage,counters);
            }else check(counters[series.series]===j.base+j.until-1,'Numeração divergente. Verifique a série local.');
          }
          for(const rec of j.records.slice(i,i+count)){
            rec.attempts++;rec.job=jobName;rec.result='pending';
          }
          j.status='pending';save(j);
        });
        checkLive();
        say('Enviando '+jobName+'…');
        check(!alarm,'Confira a impressora.');
        await dispatch();
        for(const rec of j.records.slice(i,i+count))rec.result='sent';
        await lock(()=>{checkLive();save({...j,status:'sent'})});
        say('Trabalho '+jobName+' enviado. Confira as vias no papel.');
      }catch(e){
        say('Envio interrompido. Confira a fila e a última etiqueta. '+e.message,true);
      }finally{controls()}
    }
    async function record(){
      checkLive();
      check(selected===plan.index,'Confira a linha atual antes de registrar a contagem.');
      const j=structuredClone(plan),r=j.records[j.index],ok=$('btCount').valueAsNumber;
      check(initial&&['sent','pending'].includes(j.status)&&Number.isInteger(ok)&&ok>=r.ok&&ok<=r.qty,'Informe o total de vias completas, de '+r.ok+' a '+r.qty+'. Se houver excesso, separe as vias e consulte o responsável.');
      if(!confirm('Linha '+r.line+' • '+ok+' de '+r.qty+' vias completas.\nConfirma a contagem física e que o trabalho '+r.job+' terminou?'+(ok<r.qty?'\nAs vias que faltam só serão reenviadas se você solicitar.':'')))return;
      await lock(()=>{
        checkLive();r.ok=ok;r.checkedAt=Date.now();
        if(ok===r.qty){j.index++;j.status=j.index<j.until?j.records[j.index].result:'ready'}
        else j.status='partial';
        if(j.index===j.total)finish(j,'complete');else save(j);
      });
      if(j.index===j.total){
        const n=j.records.reduce((s,r)=>s+r.ok,0);
        open();say('Lote '+j.id+' concluído. '+n+' etiquetas conferidas. Salve a conferência e use Limpar antes de emitir outra etiqueta individual.');
      }else{controls();say(ok===r.qty?(j.index<j.until?'Contagem salva. Confira a próxima linha do mesmo envio.':'Contagem salva. Próxima linha em pausa.'):'Contagem parcial salva. Confira a fila antes de reimprimir.')}
    }
    $('btEnd').onclick=run(async()=>{
      check(initial&&get()===initial,message);
      const j=active();
      check(!(j.until>j.index+1)&&!['pending','sent'].includes(j.status),'Reabra a planilha e confira primeiro a última tentativa.');
      if(!confirm('Encerrar o lote '+j.id+' sem enviar o restante? Os números reservados permanecem utilizados.'))return;
      await lock(()=>finish(j,'closed'));open();say('Lote encerrado. Salve a conferência.');
    });
    // Em caso de perda do arquivo, o responsável pode isolar um lote sem autorizar reenvios.
    $('btCloseLost').onclick=()=>HemoWorkspace.authorize(run(async()=>{
      check(get()===initial&&initial,message);
      const j=active();
      check(confirm('Encerramento administrativo do lote '+j.id+'. Use apenas se não puder reabrir o arquivo original. Conferiu o papel, o último número e o fim da fila com o responsável?'),'Lote preservado.');
      if(prompt('Para arquivar as pendências sem reenviar ou devolver números, digite o lote '+j.id)!==j.id)return;
      await lock(()=>finish(j,'unresolved'));open();
      say('Lote arquivado com pendências. Salve a conferência. Verifique a numeração antes de voltar a emitir.',true);
    }));
    $('btCheckpoint').onclick=run(()=>{
      const j=active()||JSON.parse(HemoStore.get(recent));
      check(j,'Sem registro local.');
      Press.download(new Blob([JSON.stringify({format:'HemoLabel-checkpoint',journal:j})],{type:'application/json'}),'Conferencia_'+j.id+'.json');
      say('Cópia para conferência salva. Guarde também a planilha original. A retomada exige o registro atual deste navegador.');
    });
    $('btImport').onclick=()=>{$('btJson').value='';$('btJson').click()};
    $('btJson').onchange=run(async()=>{
      const file=$('btJson').files[0];if(!file)return;
      check(file.size<1000000,'Arquivo muito grande.');
      const {format,journal:j}=JSON.parse(await file.text());
      check(format==='HemoLabel-checkpoint'&&j?.v===1&&Array.isArray(j.records)&&j.records.length===j.total&&Number.isInteger(j.index)&&j.index>=0&&j.index<=j.total,'Conferência inválida.');
      const original=active();
      const current=same(original,j);
      const pending=j.records.slice(j.index,j.until||j.index).map(r=>'linha '+r.line+' ('+r.ok+' de '+r.qty+' vias conferidas)').join(', ');
      say('Conferência '+j.id+' · '+j.index+' de '+j.total+' registros. '+(pending?'A conferir • '+pending+'. ':'')+(current?'Corresponde ao lote local. Selecione a planilha original para retomar.':'Somente consulta. A cópia não substitui o registro atual do PC. Confira o papel e a fila antes de continuar.'),!current);
    });
    addEventListener('storage',ev=>{
      if(ev.key===key||!ev.key){badge();if(dialog.open&&get()!==initial)say(message,true)}
    });
    badge();
  }
  return {mount};
})();
