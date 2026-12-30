'use strict';
const noteReason=(s='Motivo')=>'<label>'+s+'<input name="reason" required minlength="5" maxlength="180" placeholder="Descreva o motivo sem dados pessoais"></label>';
const act=(t)=>t.kind==='native'?'Compatibilização':'Registro';
const refLabel=i=>'#'+i.id+' · '+esc(i.ref);
const changeModel=(t,k)=>Object.entries(forms.models).filter(([v])=>t.kind==='native'?v!=='sector':v==='sector').map(([v,label])=>opt(v,label,v===k)).join('');
async function queue(status='',search=''){
 if(!active){
  frame('queue',title('Posto local','Etiquetas')+'<div class="box">'+empty('Sem acesso a um setor','Peça à administração que cadastre suas permissões. Depois, entre novamente.')+'</div>');
  return;
 }
 const t=active;
 const {rows,counts}=await api('list',{team:t.id,status,search});
 const picker='<label><select aria-label="Setor atual" id="team">'+accessible().map(s=>opt(s.id,s.name,s.id===t.id)).join('')+'</select></label>';
 const head=title('Plantão','Fila de etiquetas','<div class="row">'+picker+(allowed('prepare')?btn('add','Nova etiqueta','plus','primary'):'')+'</div>',
  '<small>'+esc(new Date().toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long'}))+' &nbsp; · &nbsp; '+esc(me.name)+'</small>');
 const stats=['pending','approved','check','done'].map((s,i)=>'<button id="stat'+i+'" class="'+(status===s?'on':'')+'"><span class="badge t-'+s+'">'+ico(['clock','printer','alert','check'][i])+'</span><div><small>'+['Aguardando liberação','Prontas para imprimir','Conferir papel','Conferência concluída'][i]+'</small><b>'+(counts.find(c=>c.status===s)?.n||0)+'</b></div></button>').join('');
 const filters='<form class="search" id="search"><input name="search" maxlength="52" aria-label="Buscar" value="'+esc(search)+'" placeholder="Referência ou número"><select aria-label="Situação" id="status" name="status">'+opt('','Todas as situações')+Object.entries(statusTitle).map(([k,v])=>opt(k,v,k===status)).join('')+'</select><button type="submit">'+ico('search')+' Buscar</button></form>';
 const records=rows.slice(0,100).map(r=>'<tr><td><b>'+esc(r.ref)+'</b><small>#'+r.id+' · v'+r.revision+' · '+forms.models[r.model]+'</small></td><td>'+tag(r.status)+'</td><td>'+esc(r.author)+'</td><td>'+esc(r.reviewer||'—')+'</td><td>'+fmt(r.changed)+'</td><td>'+btn('view'+r.id,'Abrir','arrow')+'</td></tr>').join('');
 frame('queue',head+'<div class="stack"><div class="stats">'+stats+'</div><section class="box tablebox"><div class="sub between"><div class="row"><h3>Registros do setor</h3>'+btn('update','Atualizar','refresh','ghost')+'</div>'+filters+'</div>'+
 (rows.length?table(['Referência','Situação',act(t),'Liberação','Última ação',''],records):empty(status||search?'Nenhum resultado':'Sua fila está vazia',status||search?'Experimente outro filtro.':allowed('prepare')?'Clique em Nova etiqueta para registrar a primeira etapa.':'Quando houver registros, eles aparecerão aqui.'))+
 (rows.length>100?'<div class="sub">Exibindo os 100 mais recentes. Use a referência para encontrar um registro antigo.</div>':'')+'</section>'+
 '<small>'+ico('lock')+' Ao sair do posto, clique em <b>Sair</b>. O próximo profissional entra com a própria conta.</small></div>');
 const apply=()=>queue($('status').value,$('search').elements.search.value.trim());
 $('status').onchange=()=>apply().catch(failure);
 $('team').onchange=()=>{active=accessible().find(s=>s.id===+$('team').value);queue().catch(failure)};
 bind('search',apply);bind('update',()=>home());bind('add',()=>edit());
 ['pending','approved','check','done'].forEach((v,i)=>bind('stat'+i,()=>queue(status===v?'':v)));
 rows.forEach(r=>bind('view'+r.id,()=>detail(r.id)));
}
function input(f,values){
 const v=values[f.key]||'',a=' name="'+f.key+'" '+(f.required?'required':'')+' id="f-'+f.key+'"';
 return '<label class="'+(['patient','institution'].includes(f.key)?'span':'')+'">'+esc(f.label)+(f.required?' *':'')+
 (f.type==='select'?'<select'+a+'>'+opt('','Selecione')+f.options.map(o=>opt(o,o,o===v)).join('')+'</select>':
 '<input'+a+' maxlength="'+f.max+'" value="'+esc(v)+'" type="'+(f.type==='number'?'text':f.type)+'" '+(f.type==='number'?'inputmode="decimal"':'')+' autocomplete="off">')+'</label>';
}
function edit(i=null){
 const t=active;
 const example={patient:'RECEPTOR FICTÍCIO',institution:'HOSPITAL DE TREINAMENTO',bed:'A-01',recabo:'O+',record:'TESTE-01',bag:'000123456',bagabo:'O+',pai:'Negativa',cross:'Compatível',sent:'2026-01-15'};
 const fields=t.fields.map(f=>input(f,i?.contents||{})).join('');
 frame('queue',title(esc(t.name),i?'Corrigir registro':'Nova etiqueta',btn('return','Voltar','back'))+
 `<form id="create" autocomplete="off"><div class="columns"><article class="stack box">
 <div class="between"><h3>Dados da etiqueta</h3>${!i&&t.kind==='native'?btn('example','Preencher exemplo','','ghost'):''}</div>
 <div class="g2"><label>Referência da ficha *<input required maxlength="40" name="ref" value="${esc(i?.ref)}" ${i?'readonly':''} placeholder="Ex. FICHA-0021"></label>
 <label>Modelo<select id="model" name="model">${changeModel(t,i?.model)}</select></label></div>
 <div class="g2 strip">${fields}</div><small>* Campo obrigatório. Use apenas dados fictícios.</small></article>
 <div class="stack"><section class="box stack"><h3>${act(t)}</h3><div class="row"><span class="circle">${initials(me.name)}</span><div><b>${esc(me.name)}</b><small>Conta que registra esta etapa</small></div></div>
 <div class="note">${i?'A versão anterior fica no histórico. A nova revisão exige confirmação das etapas aplicáveis.':t.steps===2?'Após confirmar, você ou outro profissional autorizado poderá liberar em outro momento.':'O registro confirmado ficará disponível para impressão.'}</div>
 ${i?noteReason('Motivo da correção'):''}<small>${t.dpi} DPI · ${esc(t.printer||'Impressora ainda não configurada')}</small>
 <button id="review" type="submit" class="primary">Revisar e confirmar ${ico('arrow')}</button></section><div id="sheet"></div></div></div></form>`);
 bind('return',()=>i?detail(i.id):queue());
 const sheet=$('sheet'),form=$('create');
 sheet.append($('viewer'));
 let pending,sequence=0;
 function draw(){
  const n=++sequence;
  clearTimeout(pending);
  pending=setTimeout(async()=>{
   if(!sheet.isConnected)return;
   const d=formData(form);
   try{
    const contents=Object.fromEntries(t.fields.map(f=>[f.key,d[f.key]]));
    const out=await api('preview',{team:t.id,contents,ref:d.ref,model:d.model,dpi:t.dpi});
    if(n===sequence&&sheet.isConnected)labelPreview.render(out.zpl,d.model,t.dpi);
   }catch(e){
    if(n===sequence&&sheet.isConnected){
     $('paper').replaceChildren();$('warning').textContent=e.public?e.message:'Prévia indisponível.';
    }
   }
  },160);
 }
 $('paper').replaceChildren();$('warning').textContent='';
 form.addEventListener('input',draw);draw();
 bind('example',()=>{for(const [k,v] of Object.entries(example))$('f-'+k).value=v;
  $('create').elements.ref.value='TREINO-'+Date.now().toString().slice(-6);draw()});
 bind('create',(e,f)=>{
  const v=formData(f),data={team:t.id,id:i?.id,revision:i?.revision,reason:v.reason,ref:v.ref,model:v.model,dpi:t.dpi,contents:Object.fromEntries(t.fields.map(o=>[o.key,v[o.key]]))};
  must(t.dpi===203||v.model!=='dual','O modelo duplo requer 203 DPI.');
  modal('Confirmar '+act(t).toLowerCase(),'<div><b>'+esc(v.ref)+'</b> · '+forms.models[v.model]+'</div>'+grid(t,data.contents)+
   '<p class="note">A confirmação ficará registrada em nome de <b>'+esc(me.name)+'</b>. Confira os dados com a ficha do exercício.</p>'+pwd(),'Confirmar registro',async d=>{
    const r=await api('register',{...data,password:d.password});
    return async()=>{await detail(r.id);toast('Registro salvo. Você pode sair do posto.')};
   },true);
 });
}
function grid(t,values){
 return '<div class="g2 details">'+t.fields.filter(f=>values[f.key]).map(f=>{
  const v=values[f.key];
  return '<div class="line"><small>'+esc(f.label)+'</small><strong>'+esc(f.type==='date'?v.split('-').reverse().join('/'):v)+'</strong></div>';
 }).join('')+'</div>';
}
function stamps(t,i,job){
 const step=(label,person,when)=>'<div class="row"><span class="circle '+(person?'ok':'')+'">'+ico(person?'check':'clock')+'</span><div><small>'+label+(when?' · '+fmt(when):'')+'</small><b>'+esc(person||'Pendente')+'</b></div></div>';
 return '<div class="steps">'+step(act(t),i.author,i.prepared)+(t.steps===2?step('Liberação',i.reviewer,i.released):'')+
 step('Pedido de impressão',job?.operator,job?.started)+(job?step('Conferência física',job.checker,job.checked):'')+'</div>';
}
function jobCard(j){
 return '<div class="line"><div class="between"><b>Pedido #'+j.id+' · v'+j.revision+'</b><b>'+j.copies+' via(s)</b></div><small>'+esc(j.printer)+' · '+j.dpi+' DPI · '+esc(j.operator)+'</small><small>'+
 ({reserved:'Sem resposta de envio',sent:'Enviado à fila',uncertain:'Envio incerto'})[j.result]+(j.checked?' · '+j.counted+' via(s) conferida(s) por '+esc(j.checker):' · Conferência pendente')+'</small></div>';
}
async function detail(id,version){
 const t=active;
 const {record:i,jobs,history,preview}=await api('details',{team:t.id,id,version});
 const old=i.version!==i.revision,job=jobs.find(j=>j.revision===i.version);
 const keys={team:i.team,id:i.id,revision:i.revision};
 const actBtn=(k,title,icon,role=k)=>allowed(role)?btn(k,title,icon,'primary'):'';
 let action='',hint='';
 if(old)hint='Esta revisão foi substituída e está disponível apenas para consulta.';
 else if(i.status==='pending'){
  action=actBtn('release','Confirmar liberação','check');
  hint='A liberação exige a senha de quem realizou esta etapa.';
 }else if(i.status==='approved'||i.status==='done'){
  action=i.status==='approved'?actBtn('print','Imprimir','printer'):actBtn('reprint','Pedir outra via','printer');
  hint=t.printer?'Fila padrão · '+esc(t.printer):'Peça à administração para configurar a impressora deste setor.';
 }else if(i.status==='check'){
  action=allowed('print')||allowed('reprint')?btn('count','Conferir vias','check','primary'):'';
  hint='Confira a fila e o papel. O sistema não fará outro envio automaticamente.';
 }else hint='Registro cancelado. Consulte o histórico.';
 const editable=!old&&!['void','check'].includes(i.status);
 const versions=Array.from({length:i.revision},(_,v)=>opt(i.revision-v,'Versão '+(i.revision-v)+(v?'':' · atual'),i.revision-v===i.version)).join('');
 frame('queue',title(esc(t.name),refLabel(i),btn('return','Fila do setor','back'))+
 `<div class="columns"><article class="stack"><section class="box stack">
 <div class="between">${old?'<span class="tag warn">Versão anterior</span>':tag(i.status)}<label><select id="revision" aria-label="Versão">${versions}</select></label></div>
 ${stamps(t,i,job)}
 ${i.status==='check'&&job&&!old?jobCard(job):''}
 <div class="note">${hint}</div><div class="row">${action}${editable&&allowed('prepare')?btn('correct','Corrigir'):''}${editable&&allowed('cancel')?btn('cancel','Cancelar registro','','ghost red'):''}</div>
 </section><section class="box"><h3>Dados confirmados</h3>${grid(t,i.contents)}${i.reason?'<div class="line">Correção · '+esc(i.reason)+'</div>':''}</section></article>
 <div class="stack"><div id="sheet"></div>
 <section class="box stack"><div class="between"><b>${forms.models[i.model]} · ${i.dpi} DPI</b><small>Modelo ${esc(i.template)}</small></div>
 <select hidden id="model">${changeModel(t,i.model)}</select>
 ${jobs.length?'<details><summary>Pedidos de impressão ('+jobs.length+')</summary>'+jobs.map(jobCard).join('')+'</details>':''}
 <div><h3>Histórico da ficha</h3><div class="history">${history.map(e=>'<div class="line"><b>'+movements[e.action]+'</b> · '+esc(e.name)+'<small>'+fmt(e.stamp)+' · v'+e.revision+' &nbsp; '+describe(e)+'</small></div>').join('')}</div></div></section></div></div>`);
 $('sheet').append($('viewer'));labelPreview.render(preview,i.model==='dual'?'dual':i.model==='modern'?'modern':'standard',i.dpi);
 $('revision').onchange=()=>detail(id,+$('revision').value).catch(failure);
 bind('return',()=>queue());bind('correct',()=>edit(i));
 const finish=()=>detail(id);
 bind('release',()=>modal('Confirmar liberação','<div><b>'+refLabel(i)+'</b> · v'+i.revision+'<small>'+act(t)+' por '+esc(i.author)+'</small></div>'+grid(t,i.contents)+
  '<div class="note">A liberação ficará em nome de <b>'+esc(me.name)+'</b>. Confira os dados com a ficha do exercício.</div>'+pwd(),'Registrar liberação',async d=>{
   await api('release',{...keys,...d});return finish;
  },true));
 bind('cancel',()=>modal('Cancelar '+refLabel(i),'<p>A ficha ficará no histórico sem novas impressões. Recolha as vias já emitidas.</p>'+noteReason()+pwd(),'Cancelar registro',async d=>{
  await api('cancel',{...keys,...d});return finish;
 }));
 bind('print',()=>printForm(t,i,keys,false));bind('reprint',()=>printForm(t,i,keys,true));
 bind('count',()=>modal('Conferir pedido #'+job.id,jobCard(job)+
  '<p class="note">Aguarde o fim do trabalho e confira o papel. Se nenhuma via saiu, indique zero e descreva o ocorrido.</p>'+
  '<label>Vias completas no papel<input name="count" type="number" required min="0" max="'+job.copies+'"></label><label>Motivo se houver diferença<input name="reason" maxlength="180"></label>'+
  tick('done','Conferi a fila e as vias físicas.',false,'required')+pwd(),'Registrar contagem',async d=>{
   await api('check',{...keys,job:job.id,count:+d.count,reason:d.reason,password:d.password});return finish;
  }));
}
function printForm(t,i,keys,reprint){
 must(t.printer,'A administração deve definir uma impressora para este setor.');
 must(t.dpi===i.dpi,'A resolução mudou. Confira se é preciso criar uma nova revisão.');
 const request=crypto.randomUUID();
 modal(reprint?'Solicitar reimpressão':'Imprimir etiqueta de teste',
 '<div><b>'+refLabel(i)+'</b><small>'+esc(t.printer)+' · '+i.dpi+' DPI · '+forms.models[i.model]+'</small></div>'+
 '<p class="note">A impressora usa papel real. As vias terão a marca PILOTO - SEM VALIDADE. Descarte todas após o teste.</p>'+
 '<label>Quantidade de vias<input name="copies" type="number" required min="1" max="10" value="1"></label>'+
 (reprint?noteReason('Por que precisa de outra via?'):'')+
 tick('confirmed','Conferi a etiqueta, a fila e o rolo de teste.',false,'required')+pwd(),'Confirmar e enviar',async(d,f)=>{
  const cycle=generation;
  const list=await printers();
  if(!f.isConnected||!dialog.open||cycle!==generation)return;
  must(list.includes(t.printer),'A fila cadastrada não foi encontrada. Confira o Windows.');
  const result=await api('reserve',{...keys,printer:t.printer,request,copies:+d.copies,reason:d.reason,reprint,password:d.password});
  if(result.duplicate)return ()=>detail(i.id);
  let sent=false;
  try{
   if(f.isConnected&&dialog.open&&cycle===generation){
    const cfg=qz.configs.create(result.printer,{encoding:'UTF-8',forceRaw:true,jobName:'HL5-PILOTO-'+result.job});
    await qz.print(cfg,[result.zpl]);sent=true;
   }
  }catch{}
  if(generation!==cycle)return;
  try{await api('result',{...keys,job:result.job,result:sent?'sent':'uncertain'})}catch{}
  if(generation!==cycle)return;
  return async()=>{await detail(i.id);toast(sent?'Pedido enviado à fila. Confira as vias.':'Envio incerto. Confira a fila e o papel antes de prosseguir.')};
 });
}
api('start').then(r=>loginPage(r.ready?'login':'setup',!r.ready&&!setup?'Abra o endereço completo exibido na janela do HemoLabel.':'')).catch(()=>loginPage('login','Confira a janela do HemoLabel e reabra o posto.'));
