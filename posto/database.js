'use strict';
const {DatabaseSync}=require('node:sqlite');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=()=>path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'.local','share'),'HemoLabel','Piloto-5');
const stamp=()=>new Date().toISOString();
function check(ok,msg='Confira os dados informados.',code=400){
 if(!ok)throw Object.assign(Error(msg),{status:code});
}
function text(v,n=100,min=1){
 check(typeof v==='string'&&v.trim().length>=min&&v.length<=n&&!/[\p{Cc}\p{Cf}]/u.test(v),'Confira o preenchimento e o tamanho dos campos.');
 return v.trim();
}
const plain=o=>o!==null&&typeof o==='object'&&!Array.isArray(o);
function verify(file){
 const db=new DatabaseSync(file,{readOnly:true});
 try{
  check(db.prepare('PRAGMA integrity_check').get().integrity_check==='ok'&&
   db.prepare('PRAGMA foreign_key_check').all().length===0&&db.prepare('PRAGMA user_version').get().user_version===5&&
   db.prepare('SELECT id FROM person WHERE active AND admin').get(),'Cópia inválida ou sem administrador.');
  for(const table of ['team','item','edition','event','job','grant_task'])db.prepare('SELECT * FROM '+table+' LIMIT 0').all();
 }finally{db.close()}
}
function restore(source,dir){
 check(fs.existsSync(source),'Arquivo ausente.');
 verify(source);
 check(!fs.existsSync(dir),'Escolha um diretório novo. Nunca substitua o banco em uso.');
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const dest=path.join(dir,'posto.sqlite');
 fs.copyFileSync(source,dest,fs.constants.COPYFILE_EXCL);
 verify(dest);
}
function open(dir){
 fs.mkdirSync(dir,{recursive:true,mode:0o700});
 const file=path.join(dir,'posto.sqlite');
 const exists=fs.existsSync(file);
 check(exists||!fs.existsSync(path.join(dir,'inicializado')),'Banco ausente. Preserve a pasta e acione a TI.');
 const db=new DatabaseSync(file);
 const get=(sql,...args)=>db.prepare(sql).get(...args);
 const all=(sql,...args)=>db.prepare(sql).all(...args);
 const run=(sql,...args)=>db.prepare(sql).run(...args);
 function tx(fn){
  db.exec('BEGIN IMMEDIATE');
  try{const result=fn();db.exec('COMMIT');return result}
  catch(e){if(db.isTransaction)db.exec('ROLLBACK');throw e}
 }
 db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA trusted_schema=OFF;');
 if(!exists)tx(()=>{
  db.exec(fs.readFileSync(path.join(__dirname,'schema.sql'),'utf8'));
  run("INSERT INTO team(name,kind,steps,fields) VALUES(?, 'native',2,?)",'Agência transfusional',JSON.stringify(require('./forms').native));
 });
 check(get('PRAGMA user_version').user_version===5&&get('PRAGMA quick_check').quick_check==='ok','Banco incompatível ou danificado.');
 fs.writeFileSync(path.join(dir,'inicializado'),'5',{mode:0o600});
 function log(actor,action,info={},team=null,item=null,revision=null){
  run('INSERT INTO event(stamp,station,actor,action,team,item,revision,info) VALUES(?,?,?,?,?,?,?,?)',
   stamp(),os.hostname(),actor,action,team,item,revision,JSON.stringify(info));
 }
 const ready=()=>!!get('SELECT id FROM person LIMIT 1');
 const copies=path.join(dir,'copias');
 function backup(actor,daily=false){
  fs.mkdirSync(copies,{recursive:true,mode:0o700});
  const now=stamp().replace(/[:.]/g,'-');
  const fileName=(daily?'inicio-'+now.slice(0,10):'manual-'+now)+'.sqlite';
  const target=path.join(copies,fileName);
  if(daily&&fs.existsSync(target)){verify(target);return}
  const tmp=target+'.'+require('node:crypto').randomUUID()+'.tmp';
  run('VACUUM INTO ?',tmp);
  verify(tmp);
  fs.renameSync(tmp,target);
  log(actor,'backup',{fileName});
  return fileName;
 }
 const teams=()=>all('SELECT * FROM team ORDER BY id').map(row=>({...row,fields:JSON.parse(row.fields)}));
 return {db,get,all,run,tx,log,ready,backup,teams};
}
module.exports={open,check,text,plain,root,stamp,restore,verify};
