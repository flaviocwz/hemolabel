'use strict';
const $=id=>document.getElementById(id);
const dialog=$('dialog'),shell=$('shell');
const tabs=typeof BroadcastChannel==='function'?new BroadcastChannel('hemolabel-pilot'):null;
if(tabs)tabs.onmessage=()=>{if(token)lock('Outra conta entrou neste navegador. Entre novamente.')};
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const icons={
 lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 15v2',
 plus:'M12 5v14 M5 12h14',arrow:'M4 12h16 M14 6l6 6-6 6',back:'M20 12H4 M10 6l-6 6 6 6',
 users:'M14 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M16 4q6 3 0 6 M17 14q5 1 5 7',
 list:'M4 4h16v16H4z M8 8h8 M8 12h8 M8 16h4',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M12 6v6l4 2',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M7.5 12l3 3 6-6',
 printer:'M6 8V3h12v5 M6 17H3V8h18v9h-3 M6 14h12v7H6z M17 11h1',
 alert:'M12 3L2 20h20L12 3z M12 9v4 M12 16v.2',close:'M6 6l12 12 M18 6L6 18',
 moon:'M20.8 14A9 9 0 0 1 10 3a9.3 9.3 0 1 0 10.8 11z',refresh:'M20 10A8 8 0 1 0 20 15 M20 4v6h-6',
 audit:'M5 4h14v17H5z M9 2h6v4H9z M8 12l3 3 5-5',search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0 M16 16l5 5',
 folder:'M3 19V5h7l2 3h9v11z M3 11h18'
};
const ico=k=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
const btn=(id,label,icon='',cls='')=>'<button type="button" id="'+id+'" class="'+cls+'">'+(icon?ico(icon):'')+label+'</button>';
const fmt=t=>new Date(t).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'});
const opt=(k,label,on=false)=>'<option value="'+esc(k)+'" '+(on?'selected':'')+'>'+esc(label)+'</option>';
const pwd=(label='Sua senha',key='password',fresh=false)=>'<label>'+label+'<input name="'+key+'" type="password" autocomplete="'+(fresh?'new':'current')+'-password" required '+(fresh?'minlength="12" placeholder="Pelo menos 12 caracteres"':'')+' maxlength="128"></label>';
const tick=(key,label,checked=false,attr='')=>'<label class="tick"><input type="checkbox" name="'+key+'" '+(checked?'checked ':'')+attr+'>'+label+'</label>';
const initials=s=>esc(s.trim().split(/\s+/).slice(0,2).map(p=>p[0]).join('').toUpperCase());
const formData=f=>Object.fromEntries(new FormData(f));
const statusTitle={pending:'Aguardando liberação',approved:'Pronta para imprimir',check:'Conferir papel',done:'Conferência concluída',void:'Cancelada'};
const tag=k=>'<span class="tag t-'+k+'">'+statusTitle[k]+'</span>';
const movements={setup:'Primeiro acesso',login:'Entrada',logout:'Saída',timeout:'Sessão expirada',denied:'Acesso recusado',account:'Conta alterada',created:'Conta criada',password:'Senha trocada',sector:'Setor criado',profile:'Impressora do setor',backup:'Cópia de segurança',prepare:'Registro confirmado',release:'Liberação confirmada',cancel:'Cancelamento',correct:'Nova revisão',view:'Consulta',print:'Impressão reservada',reprint:'Reimpressão reservada',sent:'Enviado à fila',uncertain:'Envio incerto',checked:'Conferência física'};
let setup=location.hash.slice(1),token='',me,teams=[],active,scope='queue',last=Date.now(),timer,generation=0,page=0;
history.replaceState(null,'','/');
let dark=false;
try{dark=localStorage.getItem('tema5')==='escuro'}catch{}
const logo=()=>'<img class="wordmark" alt="HemoLabel" src="'+(dark?'/logo-dark.svg':'/logo.svg')+'">';
document.documentElement.classList.toggle('dark',dark);
function toast(msg){
 clearTimeout(timer);$('toast').textContent=msg;$('toast').hidden=false;
 timer=setTimeout(()=>$('toast').hidden=true,6100);
}
function failure(err){
 if(err.silent)return;
 const target=dialog.open?dialog.querySelector('.error'):shell.querySelector('.error');
 const msg=err.public?err.message:'Não foi possível concluir. Confira o serviço local e a fila antes de repetir.';
 if(target){target.textContent=msg;target.scrollIntoView({block:'nearest'})}else toast(msg);
 if(dialog.open&&err.public)dialog.querySelector('input[type=password]')?.select();
}
function must(ok,msg){if(!ok)throw Object.assign(Error(msg),{public:true})}
async function api(op,data={}){
 const cycle=generation;
 const res=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json','X-Session':token},body:JSON.stringify(data)});
 const out=await res.json();
 if(cycle!==generation)throw {silent:true};
 if(res.status===401){lock(out.error);throw {silent:true}}
 must(res.ok,out.error);
 return out;
}
function bind(id,fn){
 const el=typeof id==='string'?$(id):id;
 if(!el)return;
 const submit=el.tagName==='FORM';
 el[submit?'onsubmit':'onclick']=async e=>{
  e.preventDefault();
  if(el.dataset.busy)return;
  const control=submit?el.querySelector('[type=submit]'):el;
  el.dataset.busy='1';if(control)control.disabled=true;
  try{await fn(e,el)}catch(err){failure(err)}
  finally{delete el.dataset.busy;if(control)control.disabled=false}
 };
}
function modal(title,body,label,fn,wide=false){
 dialog.className=wide?'wide':'';
 dialog.innerHTML='<div class="heading between"><h2>'+title+'</h2>'+btn('x','', 'close','ghost')+'</div><form id="modalForm" autocomplete="off">'+body+
 '<div class="error" role="alert"></div><div class="actions row">'+btn('dismiss','Voltar')+'<button type="submit" class="primary">'+label+'</button></div></form>';
 if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 $('x').setAttribute('aria-label','Fechar');$('x').onclick=$('dismiss').onclick=()=>dialog.close();
 bind('modalForm',async(e,f)=>{
  const generationAtOpen=generation;
  const result=await fn(formData(f),f);
  if(generationAtOpen!==generation||!f.isConnected)return;
  dialog.close();if(typeof result==='function')await result();
 });
 dialog.querySelector('input:not([type=checkbox]),select')?.focus({preventScroll:true});
}
dialog.addEventListener('close',()=>{if(!dialog.open)dialog.replaceChildren()});
function lock(message=''){
 const prev=token;token='';generation++;page++;me=null;teams=[];active=null;
 if(dialog.open)dialog.close();dialog.replaceChildren();$('toast').hidden=true;
 park();$('paper').replaceChildren();$('warning').textContent='';
 if(prev)fetch('/api/logout',{method:'POST',headers:{'Content-Type':'application/json','X-Session':prev},body:'{}',keepalive:true}).catch(()=>{});
 loginPage('login',message);
}
const hero=`<section class="hero">
<span class="kicker">Posto local &nbsp; / &nbsp; versão 5.0</span>
<svg aria-hidden="true" viewBox="0 0 390 232">
<defs><linearGradient id="sheet" x2=".55" y2="1"><stop stop-color="#fff"/><stop offset="1" stop-color="#deedff"/></linearGradient></defs>
<g fill="none" stroke="#5d96cb" stroke-dasharray="4 6"><path d="M4 111h379M195 3v225"/><ellipse cx="195" cy="116" rx="179" ry="87"/></g>
<g transform="translate(53,28) rotate(-6 143 87)"><rect x="9" y="13" rx="14" width="292" height="171" fill="#041630" opacity=".38"/><rect x="3" y="6" rx="14" width="292" height="171" fill="#8baed7"/><rect rx="14" width="292" height="171" fill="url(#sheet)"/>
<path d="M43 18C39 28 27 39 27 49a16 16 0 0032 0C59 39 47 28 43 18" fill="#db2445"/><path d="M43 37v18m-9-9h18" stroke="white" stroke-width="5"/>
<g fill="#18385b"><rect x="77" y="26" width="160" height="9" rx="4"/><rect x="77" y="45" width="104" height="6" rx="3" opacity=".4"/>
<rect x="23" y="77" width="242" height="1" opacity=".28"/>
${[3,1,3,5,1,2,5,1,1,4,3,1,5,1,2,4,3,1,5,1,3,1,4,1,4,2,1,4,3,5,1,2,2,5].map((n,i)=>'<rect x="'+(24+i*5.6)+'" y="93" width="'+n+'" height="43"/>').join('')}
<rect x="23" y="145" width="96" height="4" rx="2" opacity=".4"/></g></g>
<circle cx="316" cy="159" r="38" fill="#0f3b65" opacity=".3"/><circle cx="316" cy="155" r="33" fill="#14a981" stroke="#f3ffff" stroke-width="5"/><path d="M301 155l10 10 20-22" stroke="white" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>
<h2>Um plantão continua o trabalho do outro.</h2><p>Registre sua etapa com a sua conta. A equipe autorizada pode retomar as pendências neste computador.</p></section>`;
function loginPage(mode,msg=''){
 const first=mode==='setup',change=mode==='change';
 const intro=first?'Crie a primeira conta de administração. As permissões técnicas são atribuídas separadamente.':change?'Escolha uma senha pessoal para substituir a provisória.':'Use sua conta individual para acessar o posto.';
 shell.innerHTML=`<div class="login"><div class="entry"><section class="access">
 <div class="between">${logo()}<span class="badge pilot">Piloto 5.0</span></div>
 <div><h1>${first?'Configurar o posto':change?'Trocar a senha':'Entrar no HemoLabel'}</h1><p class="muted">${intro}</p></div>
 <form id="enter" autocomplete="off">
 ${first?'<label>Nome completo<input name="name" minlength="3" maxlength="50" required></label>':''}
 ${change?'':'<label>Usuário<input autofocus name="login" required autocomplete="username" placeholder="Seu usuário" minlength="3" maxlength="40"></label>'}
 ${pwd(first?'Crie uma senha':change?'Senha provisória':'Senha','password',first)}
 ${change?pwd('Nova senha','next',true):''}
 ${first||change?pwd('Repita a nova senha','repeat',true):''}
 <div class="error" role="alert">${esc(msg)}</div>
 <button type="submit" class="primary">${first?'Criar conta':change?'Salvar e entrar novamente':'Entrar'} ${ico('arrow')}</button>
 ${change?btn('stop','Voltar ao início','','ghost'):''}
 </form><small>Use apenas dados fictícios. <a href="/guia.pdf" target="_blank" rel="noopener">Abrir guia ilustrado</a></small>
 </section>${hero}</div></div>`;
 bind('stop',()=>lock());
 bind('enter',async(e,f)=>{
  const data=formData(f);
  if(first||change)must(data.repeat===(first?data.password:data.next),'As senhas não coincidem.');
  if(first)data.setup=setup;
  const out=await api(mode,data);
  if(change){lock();toast('Senha atualizada. Entre com a nova senha.');return}
  setup='';tabs?.postMessage('login');token=out.token;last=Date.now();me=out.user;
  if(me.temporary){loginPage('change');return}
  await home();
 });
}
function park(){
 const v=$('viewer');
 v.classList.remove('expanded');$('full').setAttribute('aria-pressed','false');$('previewHome').append(v);
}
function allowed(task,id=active?.id){return !!me?.grants.some(g=>g.team===id&&(!task||g.task===task))}
const accessible=()=>teams.filter(t=>allowed(null,t.id));
async function home(wanted){
 const out=await api('home');
 teams=out.teams;me=out.user;
 active=accessible().find(t=>t.id===active?.id)||accessible()[0];
 if(wanted==='manage'||(!active&&me.admin))return manage();
 return queue();
}
function frame(where,html){
 park();scope=where;page++;
 const tab=(id,title,icon)=>btn(id,title,icon,where===id?'on':'');
 shell.innerHTML=`<header><div class="bar">${logo()}<span class="badge pilot">Piloto 5.0</span>
 <nav>${tab('queue','Etiquetas','list')}${me.admin?tab('manage','Administração','users'):''}${me.admin||allowed('audit')?tab('audit','Histórico','audit'):''}</nav>
 ${btn('theme','','moon','ghost narrow')}
 <button class="user ghost" id="account"><span class="circle">${initials(me.name)}</span><span class="who">${esc(me.name)}</span></button>
 ${btn('lock','Sair','lock','narrow')}</div></header>
 <main><div class="error" role="alert"></div>${html}</main>
 <footer><span>HemoLabel 5.0 &nbsp; · &nbsp; Piloto local &nbsp; · &nbsp; Use dados fictícios</span><span>Bloqueio após 5 min &nbsp; · &nbsp; <a href="/guia.pdf" target="_blank" rel="noopener">Guia da equipe</a></span></footer>`;
 bind('queue',()=>queue());bind('manage',manage);bind('audit',()=>audit());bind('lock',()=>lock());
 $('account').title='Alterar minha senha';$('theme').title='Alternar tema';
 bind('theme',()=>{
  dark=!dark;document.documentElement.classList.toggle('dark',dark);
  document.querySelector('.wordmark').src=dark?'/logo-dark.svg':'/logo.svg';
  try{localStorage.setItem('tema5',dark?'escuro':'claro')}catch{}
 });
 bind('account',()=>modal(esc(me.name),pwd('Senha atual')+pwd('Nova senha','next',true)+pwd('Repita a senha','repeat',true),'Alterar senha',async d=>{
  must(d.next===d.repeat,'As senhas não coincidem.');await api('change',d);lock();toast('Senha alterada.');
 }));
}
const title=(k,t,side='',sub='')=>'<div class="intro between"><div><div class="kicker">'+k+'</div><h1>'+t+'</h1>'+sub+'</div>'+side+'</div>';
const empty=(a,b)=>'<div class="blank"><span class="circle">'+ico('folder')+'</span><h3>'+a+'</h3><p class="muted">'+b+'</p></div>';
const table=(heads,rows)=>'<div class="scroll"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>';
let touched=0;
for(const e of ['click','keydown','pointerdown','input','wheel'])addEventListener(e,()=>{
 if(!token)return;
 if(Date.now()-last>=300000){lock('Sessão encerrada por inatividade.');return}
 last=Date.now();
 if(last-touched>45000){touched=last;api('touch').catch(e=>{if(!e.silent)lock('Serviço indisponível. Entre novamente.')})}
},true);
function enforce(){if(token&&Date.now()-last>=300000)lock('Sessão encerrada por inatividade.')}
setInterval(enforce,2000);
document.addEventListener('visibilitychange',enforce);
setInterval(()=>{if(token)api('ping').catch(e=>{if(!e.silent)lock('Serviço indisponível. Entre novamente.')})},20000);
addEventListener('pagehide',()=>{if(token)lock()});
