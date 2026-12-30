'use strict';
function personForm(p){
 const editing=!!p;
 const grants=teams.map(t=>'<fieldset><legend>'+esc(t.name)+'</legend><div class="grants">'+Object.entries(forms.roles).filter(([r])=>t.steps===2||r!=='release').map(([r,label])=>
  tick(t.id+'-'+r,label,!!p?.grants.some(g=>g.team===t.id&&g.task===r),'data-grant')).join('')+'</div></fieldset>').join('');
 const identity=editing?'<h3>'+esc(p.name)+' <small>'+esc(p.login)+'</small></h3>':
 '<div class="g2"><label>Nome completo para a etiqueta<input name="name" required maxlength="50" minlength="3"></label><label>Usuário individual<input name="login" minlength="3" maxlength="40" required placeholder="Ex. ana.silva"></label></div>';
 const password=editing?'<label>Redefinir senha provisória · opcional<input type="password" name="next" autocomplete="new-password" minlength="12" maxlength="128" placeholder="Deixe vazio para manter"></label>':pwd('Senha provisória do profissional','next',true);
 modal(editing?'Editar acesso':'Nova conta',identity+password+
 '<div class="row">'+tick('active','Conta ativa',!p||p.active)+tick('admin','Administrar o posto',p?.admin)+'</div>'+
 '<div><h3>Permissões por setor</h3><small>Marque apenas as tarefas autorizadas. A administração não inclui tarefas técnicas.</small></div>'+
 grants+pwd('Confirme com a sua senha de administrador'),editing?'Salvar acesso':'Criar conta',async(d,f)=>{
  const grants=[...f.querySelectorAll('[data-grant]:checked')].map(el=>{const [id,task]=el.name.split('-');return {team:+id,task}});
  await api('account',{...d,id:p?.id,admin:!!d.admin,active:!!d.active,grants});
  return async()=>{await manage();toast(editing?'Acesso atualizado. As sessões anteriores foram encerradas.':'Conta criada. A primeira entrada exige uma senha nova.')};
 },true);
}
async function printers(){
 must(window.qz,'Componente QZ Tray indisponível.');
 try{
  if(!qz.websocket.isActive())await qz.websocket.connect({retries:0,delay:1});
  const list=await qz.printers.find();
  must(Array.isArray(list)&&list.length,'Nenhuma fila disponível. Confira a impressora.');
  return list;
 }catch(e){must(false,e.public?e.message:'Abra o QZ Tray e autorize a conexão neste computador.')}
}
function sectorForm(t,seed={}){
 const slots=Array.from({length:5},(_,i)=>{
  const f=seed.fields?.[i];
  return '<div class="g3"><label>Campo '+(i+1)+'<input name="label'+i+'" maxlength="25" value="'+esc(f?.title||'')+'" '+(!i?'required':'')+'></label><label>Tipo<select name="type'+i+'">'+
    Object.entries({text:'Texto livre',number:'Número',date:'Data',time:'Hora'}).map(([k,v])=>opt(k,v,k===f?.type)).join('')+
    '</select></label>'+tick('required'+i,'Obrigatório',!!f?.required||(!i&&!f))+'</div>';
 }).join('');
 const extras=t?'<p><b>'+esc(t.name)+'</b></p>':
 '<div class="g2"><label>Nome do setor<input name="name" required maxlength="44" value="'+esc(seed.name||'')+'"></label><label>Fluxo do setor<select name="steps">'+opt(2,'Registro e liberação')+opt(1,'Somente registro')+'</select></label></div>'+
 '<div class="note">Defina até cinco campos para a etiqueta de 102 × 85 mm. Após criar o setor, o formato fica fixo para preservar o histórico.</div>'+slots;
 modal(t?'Impressora padrão':'Novo setor',extras+
 '<div class="g2"><label>Fila da impressora ZPL<input name="printer" id="printerName" list="queues" maxlength="150" value="'+esc(t?.printer||seed.printer||'')+'" placeholder="Nome exato no Windows"><datalist id="queues"></datalist></label>'+
 '<label>Resolução<select name="dpi">'+opt(203,'203 DPI')+opt(300,'300 DPI',t?.dpi===300)+'</select></label></div>'+
 '<div class="row">'+btn('lookup','Localizar impressoras','printer')+'<small id="lookupResult">A fila fica salva para este setor.</small></div>'+
 (t?'<small>A mudança de DPI exige nova revisão das etiquetas anteriores. Segmento + Bolsa usa 203 DPI.</small>':'')+pwd(),t?'Salvar padrão':'Criar setor',async d=>{
  const fields=[];
  if(!t)for(let i=0;i<5;i++)if(d['label'+i].trim())fields.push({label:d['label'+i],type:d['type'+i],required:!!d['required'+i]});
  await api('settings',{id:t?.id,name:d.name,printer:d.printer,dpi:+d.dpi,steps:+d.steps,fields,password:d.password});
  return async()=>{await home('manage');toast(t?'Preferências salvas.':'Setor criado. Configure o acesso de cada profissional.')};
 },true);
 bind('lookup',async()=>{
  const target=$('printerName'),list=await printers();
  if(!target.isConnected)return;
  $('queues').innerHTML=list.map(s=>opt(s,s)).join('');
  if(list.length===1&&!target.value)target.value=list[0];
  $('lookupResult').textContent=list.length+' fila(s). Escolha no campo acima.';target.focus();
 });
}
async function migrate(file){
 must(file&&file.size<=20*1024*1024,'Escolha o backup completo de até 20 MB.');
 let doc;
 try{doc=JSON.parse(await file.text());must(doc.release==='4.7'&&await HemoBackupFormat.verify(doc),'Arquivo inválido.')}
 catch{must(false,'Confira se é um backup completo e íntegro do HemoLabel 4.7.')}
 if(!me?.admin)return;
 const list=doc.units?.list||[];
 must(Array.isArray(list)&&list.length>0,'Este backup não contém setores. Você pode criar um setor manualmente.');
 const layouts=Array.isArray(doc.drafts)?doc.drafts:[];
 modal('Aproveitar um setor da 4.7','<p class="note">O arquivo foi conferido neste navegador. Escolha um setor para revisar as sugestões de cadastro. Nenhuma conta ou assinatura será criada.</p>'+
 '<label>Setor<select name="source">'+list.map((s,i)=>opt(i,s.name)).join('')+'</select></label>'+
 '<small>Usamos o nome, a fila e até cinco rótulos do primeiro rascunho correspondente. Listas viram texto livre. Desenhos, cálculos, séries e permissões continuam na versão anterior.</small>','Revisar campos',async d=>{
  const s=list[+d.source],layout=layouts.find(m=>s.models?.includes(m.name));
  return ()=>sectorForm(null,{name:s.name,printer:doc.preferences?.printer,fields:layout?.fields});
 });
}
async function manage(){
 const {people}=await api('people');
 const peopleRows=people.map(p=>'<tr><td><b>'+esc(p.name)+'</b><small>'+esc(p.login)+'</small></td><td><span class="tag '+(!p.active?'t-void':p.temporary?'warn':'ok')+'">'+(!p.active?'Inativa':p.temporary?'Primeiro acesso':'Ativa')+'</span></td><td>'+
 (p.admin?'Administração &nbsp; ':'')+(p.grants.length?p.grants.length+' permissões':p.admin?'':'Sem setor')+'</td><td>'+(me.id===p.id?'<small>Sua conta</small>':btn('p'+p.id,'Editar'))+'</td></tr>').join('');
 const cards=teams.map(t=>'<div class="line between"><div><b>'+esc(t.name)+'</b><small>'+(t.kind==='native'?'Três modelos originais':t.fields.length+' campos')+' · '+(t.steps===1?'Uma etapa':'Duas etapas')+'</small><small>'+esc(t.printer||'Sem impressora')+' · '+t.dpi+' DPI</small></div>'+btn('t'+t.id,'Impressora','printer')+'</div>').join('');
 frame('manage',title('Configuração local','Administração',btn('newPerson','Nova conta','plus','primary'))+
 '<div class="stack"><section class="box tablebox"><div class="sub between"><h3>Contas individuais</h3><small>'+people.length+' cadastrada(s)</small></div>'+
 table(['Profissional','Situação','Acesso',''],peopleRows)+
 '<div class="sub"><small>Para atuar no setor, crie uma conta profissional. Outra pessoa com acesso administrativo pode atribuir funções à sua conta.</small></div></section>'+
 '<div class="columns"><section class="box"><div class="between"><h3>Setores e impressoras</h3>'+btn('newTeam','Novo setor','plus')+'</div>'+cards+
 '<div class="row strip">'+btn('migration','Aproveitar setor da 4.7','folder','ghost')+'<input hidden type="file" id="oldFile" accept=".json"></div></section>'+
 '<section class="box stack"><h3>Segurança dos dados</h3><p class="muted">O primeiro início do dia com contas cadastradas cria uma cópia local. Guarde também uma cópia externa com acesso restrito.</p><div class="note">%LOCALAPPDATA%\\HemoLabel\\Piloto-5\\copias</div>'+
 btn('backup','Criar cópia verificada','folder')+'<small id="backupResult">A cópia inclui contas, registros e histórico. Proteja o disco e o arquivo.</small></section></div></div>');
 bind('newPerson',()=>personForm());bind('newTeam',()=>sectorForm());
 people.forEach(p=>bind('p'+p.id,()=>personForm(p)));teams.forEach(t=>bind('t'+t.id,()=>sectorForm(t)));
 bind('migration',()=>$('oldFile').click());
 $('oldFile').onchange=e=>{migrate(e.target.files[0]).catch(failure);e.target.value=''};
 bind('backup',()=>modal('Cópia do posto','<p>O arquivo será criado e conferido no disco local. Ele contém dados privados.</p>'+pwd(),'Criar cópia',async d=>{
  const out=await api('backup',d);return ()=>{$('backupResult').textContent='Cópia verificada • '+out.file;toast('Cópia criada com sucesso.')};
 }));
}
function describe(e,admin=false){
 const o=JSON.parse(e.info),parts=[];
 if(o.id)parts.push('Conta #'+o.id);
 if(o.admin!==undefined)parts.push(o.admin?'Administra o posto':'Sem administração',o.active?'Ativa':'Inativa',o.temporary?'Senha provisória':'');
 if(o.grants)parts.push(...o.grants.map(s=>{const [id,k]=s.split('-');return (teams.find(t=>t.id===+id)?.name||'Setor '+id)+' / '+forms.roles[k]}));
 if(o.job)parts.push('Pedido #'+o.job);
 if(o.copies)parts.push(o.copies+' via(s)');
 if(o.count!==undefined)parts.push(o.count+' via(s) conferida(s)');
 if(o.model)parts.push(forms.models[o.model]);
 if(o.printer)parts.push(o.printer);
 if(o.dpi)parts.push(o.dpi+' DPI');
 if(o.fileName)parts.push(o.fileName);
 if(o.reason)parts.push(o.reason);
 if(admin)parts.push(e.station);
 return esc(parts.filter(Boolean).join(' · '));
}
async function audit(id,before){
 const authorized=teams.filter(t=>allowed('audit',t.id));
 const team=id??(allowed('audit')?active.id:0);
 const {events}=await api('audit',{team,before});
 const picker='<label>Histórico de<select id="auditTeam">'+(me.admin?opt(0,'Acesso e administração',!team):'')+authorized.map(t=>opt(t.id,t.name,t.id===team)).join('')+'</select></label>';
 frame('audit',title('Rastreabilidade','Histórico de ações',picker)+
 '<div class="box tablebox"><div class="between sub"><h3>Eventos registrados</h3>'+btn('recent','Mais recentes','refresh')+'</div>'+
 (events.length?table(['Data e hora','Conta','Ação','Registro','Detalhes'],events.map(e=>'<tr><td>'+fmt(e.stamp)+'</td><td>'+esc(e.name||'Sistema')+'</td><td><b>'+movements[e.action]+'</b></td><td>'+(e.item?'#'+e.item+' · v'+e.revision:'—')+'</td><td><small>'+describe(e,true)+'</small></td></tr>').join('')):empty('Sem eventos','As ações aparecerão aqui.'))+
 (events.length===100?'<div class="sub">'+btn('older','Anteriores')+'</div>':'')+'</div>');
 $('auditTeam').onchange=()=>audit(+$('auditTeam').value).catch(failure);
 bind('recent',()=>audit(team));bind('older',()=>audit(team,events.at(-1).id));
}
