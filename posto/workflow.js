'use strict';
const {text,check,plain,stamp}=require('./database');
const forms=require('./forms'),labels=require('./labels');
const can=(user,id,task)=>user.grants.some(g=>g.team===id&&(!task||g.task===task));
const allow=(user,id,task)=>check(can(user,id,task),'Sua conta não tem essa permissão neste setor.',403);
const fit=(data,keys)=>check(Object.keys(data).every(k=>keys.includes(k)),'A solicitação contém campos não autorizados.');
const conflict='O registro mudou. Atualize e confira novamente.';
function validate(t,d,draft=false){
 const data=d.contents;
 check(plain(data)&&(t.kind==='native'?['standard','modern','dual']:['sector']).includes(d.model),'Confira o modelo e os campos.');
 check(d.model!=='dual'||t.dpi===203,'Segmento + Bolsa exige 203 DPI.');
 check(d.dpi===t.dpi,'A configuração de impressão mudou. Reabra o formulário.');
 fit(data,t.fields.map(f=>f.key));
 const result={};
 for(const f of t.fields){
  const v=text(data[f.key]??'',f.max,0);
  check(draft||!f.required||v,'Preencha o campo “'+f.label+'”.');
  if(v){
   if(f.type==='select')check(f.options.includes(v),'Escolha uma opção válida.');
   if(f.type==='time')check(/^([01]\d|2[0-3]):[0-5]\d$/.test(v),'Horário inválido.');
   if(f.type==='date')check(/^\d{4}-\d\d-\d\d$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v,'Data inválida.');
   if(f.type==='number')check(/^-?\d+(?:[.,]\d+)?$/.test(v),'Número inválido.');
  }
  result[f.key]=v;
 }
 return JSON.stringify(result);
}
function workflow(store,auth){
 const {get,all,run,tx,log,teams}=store;
 function team(id){const t=teams().find(t=>t.id===id);check(t,'Setor não encontrado.');return t}
 function settings(u,d){
  check(u.admin,'Acesso restrito.',403);auth.confirm(u,d.password);
  const printer=text(d.printer,150,0);
  check([203,300].includes(d.dpi),'Resolução inválida.');
  return tx(()=>{
   let id=d.id;
   if(id){
    team(id);
    run('UPDATE team SET printer=?,dpi=? WHERE id=?',printer,d.dpi,id);
   }else{
    const name=text(d.name,44,2);
    check(!teams().some(t=>t.name.toLowerCase()===name.toLowerCase()),'Já existe um setor com este nome.');
    check([1,2].includes(d.steps)&&Array.isArray(d.fields)&&d.fields.length>0&&d.fields.length<=5,'Configure de 1 a 5 campos.');
    const names=new Set();
    const fields=d.fields.map((f,i)=>{
     const label=text(f.label,25);
     const key=label.toLowerCase();
     check(!names.has(key)&&!/(respons.ve|compatibiliz|liberaç|assinatura|aprovador|autor|operador|assinante)/i.test(key),'Revise rótulos repetidos ou reservados à identificação.');
     names.add(key);
     check(['text','time','date','number'].includes(f.type)&&typeof f.required==='boolean');
     return forms.field('field'+i,label,40,f.required,f.type);
    });
    id=run("INSERT INTO team(name,kind,steps,fields,printer,dpi) VALUES(?,'general',?,?,?,?)",name,d.steps,JSON.stringify(fields),printer,d.dpi).lastInsertRowid;
   }
   log(u.id,d.id?'profile':'sector',{dpi:d.dpi,printer},id);
   return {id};
  });
 }
 function list(u,d){
  allow(u,d.team);
  const search=text(d.search||'',52,0),match=['pending','approved','check','done','void'].includes(d.status)?d.status:'';
  const rows=all(`SELECT i.id,i.ref,i.status,i.changed,i.revision,p.name AS author,r.name AS reviewer,e.model
   FROM item i JOIN edition e ON e.item=i.id AND e.revision=i.revision JOIN person p ON p.id=e.author LEFT JOIN person r ON r.id=e.reviewer
   WHERE i.team=? AND (?='' OR instr(lower(i.ref),lower(?))>0 OR i.id=?) AND (?='' OR i.status=?) ORDER BY i.changed DESC,i.id DESC LIMIT 101`,
   d.team,search,search,search,match,match);
  const counts=all('SELECT status,COUNT(*) AS n FROM item WHERE team=? GROUP BY status',d.team);
  return {rows,counts};
 }
 function read(u,d,task,current=true){
  allow(u,d.team,task);
  const i=get('SELECT * FROM item WHERE team=? AND id=?',d.team,d.id);
  check(i,'Registro não encontrado.',404);
  if(current)check(i.revision===d.revision,conflict,409);
  const rev=current||!d.version?i.revision:d.version;
  const e=get(`SELECT e.*,p.name AS authorName,r.name AS reviewerName FROM edition e JOIN person p ON e.author=p.id LEFT JOIN person r ON e.reviewer=r.id WHERE item=? AND revision=?`,i.id,rev);
  check(e,'Revisão não encontrada.');
  return {...i,version:rev,model:e.model,dpi:e.dpi,template:e.template,prepared:e.prepared,released:e.released,reason:e.reason,
   author:e.authorName,reviewer:e.reviewerName,contents:JSON.parse(e.contents)};
 }
 function details(u,d){
  const record=read(u,d,null,false),t=team(record.team);
  const jobs=all(`SELECT j.id,j.revision,j.started,j.result,j.copies,j.counted,j.reason,j.printer,j.dpi,j.checked,p.name AS operator,c.name AS checker
   FROM job j JOIN person p ON j.operator=p.id LEFT JOIN person c ON j.checker=c.id WHERE j.item=? ORDER BY j.id DESC`,record.id);
  const history=all(`SELECT stamp,action,name,revision,info FROM event JOIN person ON event.actor=person.id WHERE item=? ORDER BY event.id DESC`,record.id);
  const preview=labels.render({...t,dpi:record.dpi},record,1);
  log(u.id,'view',{},record.team,record.id,record.version);
  return {record,jobs,history:history.filter(e=>e.action!=='view'),preview};
 }
 function preview(u,d){
  fit(d,['team','model','contents','dpi','ref']);
  const t=team(d.team);
  allow(u,t.id,'prepare');
  const contents=JSON.parse(validate(t,d,true));
  const record={template:'5.0.1',model:d.model,ref:text(d.ref,40,0),author:u.name,reviewer:null,contents};
  return {zpl:labels.render(t,record,1)};
 }
 function register(u,d){
  fit(d,['team','id','revision','ref','contents','model','password','reason','dpi']);
  const t=team(d.team);
  allow(u,t.id,'prepare');
  const contents=validate(t,d),ref=text(d.ref,40),reason=d.id?text(d.reason,180,5):'';
  auth.confirm(u,d.password);
  return tx(()=>{
   const now=stamp(),status=t.steps===1?'approved':'pending';
   let id=d.id,v=1;
   if(id){
    const old=read(u,d,'prepare');
    check(old.ref===ref&&!['void','check'].includes(old.status),'Confira a referência, o estado e as vias pendentes.');
    v=old.revision+1;
    run('UPDATE item SET status=?,revision=?,changed=? WHERE id=?',status,v,now,id);
   }else{
    check(!get('SELECT id FROM item WHERE team=? AND ref=?',t.id,ref),'Referência já registrada. Consulte a fila do setor.',409);
    id=run('INSERT INTO item(team,ref,revision,status,created,changed) VALUES(?,?,?,?,?,?)',t.id,ref,v,status,now,now).lastInsertRowid;
   }
   run('INSERT INTO edition(item,revision,template,model,dpi,contents,author,prepared,reason) VALUES(?,?,?,?,?,?,?,?,?)',id,v,'5.0.1',d.model,t.dpi,contents,u.id,now,reason);
   log(u.id,v===1?'prepare':'correct',{reason,model:d.model,steps:t.steps},t.id,id,v);
   return {id,revision:v};
  });
 }
 const recordKeys=['team','id','revision','password'];
 function sign(u,d,voiding){
  fit(d,voiding?[...recordKeys,'reason']:recordKeys);
  const task=voiding?'cancel':'release';
  const i=read(u,d,task);
  const reason=voiding?text(d.reason,180,5):'';
  auth.confirm(u,d.password);
  return tx(()=>{
   const now=stamp();
   check(voiding?!['check','void'].includes(i.status):i.status==='pending',conflict,409);
   if(!voiding)run('UPDATE edition SET reviewer=?, released=? WHERE item=? AND revision=?',u.id,now,i.id,i.revision);
   run('UPDATE item SET status=?,changed=? WHERE id=?',voiding?'void':'approved',now,i.id);
   log(u.id,task,{reason},i.team,i.id,i.revision);
   return {id:i.id};
  });
 }
 function reserve(u,d){
  fit(d,[...recordKeys,'request','reason','copies','printer','reprint']);
  const i=read(u,d,d.reprint?'reprint':'print');
  check(typeof d.request==='string'&&/^[a-f0-9-]{36}$/.test(d.request));
  const t=team(i.team);
  auth.confirm(u,d.password);
  return tx(()=>{
   const old=get('SELECT * FROM job WHERE request=?',d.request);
   if(old){
    check(old.operator===u.id&&old.item===i.id&&old.revision===i.revision,conflict,409);
    return {job:old.id,duplicate:true};
   }
   check(['approved','done'].includes(i.status)&&!!d.reprint===(i.status==='done'),conflict,409);
   check(i.author&&(t.steps===1||i.reviewer),'Faltam confirmações.');
   check(t.printer&&d.printer===t.printer&&t.dpi===i.dpi,'Confira a fila e a resolução cadastradas. Uma mudança de DPI requer nova revisão.');
   check(Number.isSafeInteger(d.copies)&&d.copies>=1&&d.copies<=10,'Escolha entre 1 e 10 vias.');
   const reason=d.reprint?text(d.reason,180,5):'',now=stamp();
   const zpl=labels.render(t,i,d.copies);
   const job=run('INSERT INTO job(request,item,revision,operator,started,printer,dpi,copies,reason) VALUES(?,?,?,?,?,?,?,?,?)',
    d.request,i.id,i.revision,u.id,now,t.printer,t.dpi,d.copies,reason).lastInsertRowid;
   run("UPDATE item SET status='check',changed=? WHERE id=?",now,i.id);
   log(u.id,d.reprint?'reprint':'print',{job,printer:t.printer,copies:d.copies,reason},i.team,i.id,i.revision);
   return {job,printer:t.printer,zpl};
  });
 }
 function report(u,d,finish){
  const i=read(u,d);
  const job=get('SELECT * FROM job WHERE id=? AND item=? AND revision=?',d.job,i.id,i.revision);
  check(job&&job.checked===null&&i.status==='check',conflict,409);
  check(can(u,i.team,'print')||can(u,i.team,'reprint'),'Sem permissão de conferência.',403);
  if(finish)auth.confirm(u,d.password);
  return tx(()=>{
   if(!finish){
    check(job.operator===u.id&&job.result==='reserved'&&['sent','uncertain'].includes(d.result),conflict,409);
    run('UPDATE job SET result=? WHERE id=?',d.result,job.id);
    log(u.id,d.result,{job:job.id},i.team,i.id,i.revision);
   }else{
    check(Number.isSafeInteger(d.count)&&d.count>=0&&d.count<=job.copies,'Confira a quantidade física.');
    const reason=d.count===job.copies?'':text(d.reason,180,5);
    const now=stamp();
    run('UPDATE job SET counted=?,checker=?,checked=? WHERE id=?',d.count,u.id,now,job.id);
    run("UPDATE item SET status='done',changed=? WHERE id=?",now,i.id);
    log(u.id,'checked',{job:job.id,count:d.count,reason},i.team,i.id,i.revision);
   }
   return {id:i.id};
  });
 }
 function audit(u,d){
  if(d.team)allow(u,d.team,'audit');else check(u.admin,'Sem permissão.',403);
  const before=d.before||Number.MAX_SAFE_INTEGER;
  return {events:all(`SELECT e.*,p.name FROM event e LEFT JOIN person p ON p.id=e.actor
   WHERE e.id<? AND ${d.team?'e.team=?':'e.item IS NULL'} ORDER BY e.id DESC LIMIT 100`,before,...(d.team?[d.team]:[]))};
 }
 return {settings,list,details,register,preview,release:(u,d)=>sign(u,d,false),cancel:(u,d)=>sign(u,d,true),reserve,
  result:(u,d)=>report(u,d,false),check:(u,d)=>report(u,d,true),audit};
}
module.exports={workflow,can};
