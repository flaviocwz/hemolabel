'use strict';
const {randomBytes,argon2Sync,timingSafeEqual}=require('node:crypto');
const {check,text,plain}=require('./database');
const forms=require('./forms');
const key=()=>randomBytes(32).toString('hex');
const ttl=300000;
const hash=(s,salt)=>argon2Sync('argon2id',{message:s,nonce:Buffer.from(salt,'hex'),memory:19456,passes:2,parallelism:1,tagLength:32});
function credentials(p){
 check(typeof p==='string'&&p.trim().length>=12&&p.length<=128,'Use uma senha de 12 a 128 caracteres.');
 const salt=key();
 return [salt,hash(p,salt).toString('hex')];
}
const normalize=s=>text(s,40,3).toLowerCase();
function accounts(store,bootstrap){
 const {get,all,run,tx,log,ready}=store;
 const sessions=new Map(),attempts=new Map();
 function revoke(id){
  for(const [t,s] of sessions)if(s.id===id)sessions.delete(t);
 }
 function identity(id){
  const u=get('SELECT id,name,login,active,admin,temporary FROM person WHERE id=?',id);
  check(u,'Conta inválida.');
  u.grants=all('SELECT team,task FROM grant_task WHERE person=? ORDER BY team,task',id);
  return u;
 }
 function verify(u,p){
  const id=u?.id||0,now=Date.now();
  let a=attempts.get(id)||{n:0,until:0};
  if(a.until&&a.until<=now)a={n:0,until:0};
  check(now>=a.until,'Muitas tentativas. Aguarde um minuto.',429);
  const actual=hash(typeof p==='string'&&p.length<=128?p:'',u?.salt||bootstrap);
  if(!u?.active||!timingSafeEqual(actual,Buffer.from(u.digest,'hex'))){
   if(++a.n>=5){a.until=now+60000;revoke(id)}
   attempts.set(id,a);
   log(id||null,'denied',{blocked:!!a.until});
   check(false,'Usuário ou senha inválidos.',403);
  }
  attempts.delete(id);
 }
 function confirm(u,p){verify(get('SELECT * FROM person WHERE id=?',u.id),p)}
 function session(t,touch=true){
  const s=sessions.get(t);
  if(!s||s.until<=Date.now()){
   if(s){sessions.delete(t);log(s.id,'timeout')}
   check(false,'Sessão encerrada. Entre novamente.',401);
  }
  if(touch)s.until=Date.now()+ttl;
  return identity(s.id);
 }
 function login(d){
  const login=normalize(d.login),u=get('SELECT * FROM person WHERE login=?',login);
  verify(u,d.password);
  const token=key();
  log(u.id,'login');revoke(u.id);
  sessions.set(token,{id:u.id,until:Date.now()+ttl});
  return {token,user:identity(u.id)};
 }
 function setup(d){
  check(!ready()&&d.setup===bootstrap,'Use o endereço exibido na janela de inicialização.',403);
  const idLogin=normalize(d.login),name=text(d.name,50,3);
  check(/^[a-z0-9._-]+$/.test(idLogin),'Use letras sem acentos, números, ponto ou traço no usuário.');
  const [salt,digest]=credentials(d.password);
  tx(()=>{
   check(!ready());
   const id=run('INSERT INTO person(login,name,salt,digest,admin,active,temporary) VALUES(?,?,?,?,1,1,0)',idLogin,name,salt,digest).lastInsertRowid;
   log(id,'setup');
  });
  return login(d);
 }
 function change(u,d){
  confirm(u,d.password);
  check(d.password!==d.next,'Escolha uma senha diferente.');
  const args=credentials(d.next);
  tx(()=>{run('UPDATE person SET salt=?, digest=?, temporary=0 WHERE id=?',...args,u.id);log(u.id,'password')});
  revoke(u.id);return {};
 }
 function save(u,d){
  check(u.admin,'Apenas administradores.',403);
  confirm(u,d.password);
  const editing=Number.isSafeInteger(d.id)&&d.id>0;
  check(!editing||u.id!==d.id,'Outra pessoa deve alterar as suas permissões.');
  const current=editing?identity(d.id):null;
  check(typeof d.admin==='boolean'&&typeof d.active==='boolean'&&Array.isArray(d.grants)&&d.grants.length<=500);
  const login=current?.login||normalize(d.login),name=current?.name||text(d.name,50,3);
  check(/^[a-z0-9._-]+$/.test(login),'Usuário inválido. Use letras sem acentos, números, ponto ou traço.');
  check(!all('SELECT id,login,name FROM person').some(p=>p.id!==current?.id&&(p.login===login||p.name.toLowerCase()===name.toLowerCase())),
   'Usuário ou nome já cadastrado. Para homônimos inclua a matrícula no nome.');
  const teams=store.teams();
  const seen=new Set();
  for(const g of d.grants){
   const t=teams.find(v=>v.id===g?.team);
   check(plain(g)&&t&&Object.hasOwn(forms.roles,g.task)&&typeof g.task==='string'&&!(g.task==='release'&&t.steps===1));
   const task=g.team+'-'+g.task;check(!seen.has(task));seen.add(task);
  }
  const args=!editing||d.next?credentials(d.next):null;
  check(!args||d.password!==d.next,'A senha provisória deve ser diferente da sua senha.');
  const id=tx(()=>{
   let id=current?.id;
   if(editing){
    run('UPDATE person SET admin=?,active=? WHERE id=?',+d.admin,+d.active,id);
    if(args)run('UPDATE person SET salt=?,digest=?,temporary=1 WHERE id=?',...args,id);
    run('DELETE FROM grant_task WHERE person=?',id);
   }else{
    id=run('INSERT INTO person(login,name,salt,digest,admin,active,temporary) VALUES(?,?,?,?,?,?,1)',login,name,...args,+d.admin,+d.active).lastInsertRowid;
   }
   for(const g of d.grants)run('INSERT INTO grant_task VALUES(?,?,?)',id,g.team,g.task);
   log(u.id,editing?'account':'created',{id,admin:d.admin,active:d.active,temporary:!!args,grants:[...seen]});
   return id;
  });
  revoke(id);attempts.delete(id);return {id};
 }
 const people=()=>all('SELECT id FROM person ORDER BY name').map(p=>identity(p.id));
 function logout(token){const s=sessions.get(token);sessions.delete(token);if(s)log(s.id,'logout');return {}}
 return {setup,login,logout,session,change,confirm,people,save};
}
module.exports={accounts};
