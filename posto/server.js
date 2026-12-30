'use strict';
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {randomBytes}=require('node:crypto');
const {open,root,restore,plain,check}=require('./database');
const {accounts}=require('./accounts');
const {workflow,can}=require('./workflow');

const files={
 '/':'web/index.html','/app.js':'web/app.js','/management.js':'web/management.js','/tickets.js':'web/tickets.js','/ui.css':'web/ui.css','/forms.js':'forms.js',
 '/logo.svg':'../assets/hemolabel.svg','/logo-dark.svg':'../assets/hemolabel-escuro.svg',
 '/preview.js':'../js/preview.js','/qz-tray.js':'../js/qz-tray.js','/format.js':'../js/backup-format.js',
 '/guia.pdf':'../Guia-HemoLabel-5.0.pdf'
};
function create(dir){
 const store=open(dir),setup=randomBytes(32).toString('hex');
 if(store.ready())store.backup(null,true);
 const auth=accounts(store,setup),ops=workflow(store,auth);
 function request(action,token,d){
  check(plain(d));
  if(action==='start')return {ready:store.ready()};
  if(action==='setup')return auth.setup(d);
  if(action==='login')return auth.login(d);
  if(action==='logout')return auth.logout(token);
  const u=auth.session(token,action!=='ping');
  if(action==='ping'||action==='touch')return {};
  if(action==='change')return auth.change(u,d);
  check(!u.temporary,'Troque a senha provisória antes de continuar.',403);
  if(action==='home')return {user:u,teams:store.teams().filter(t=>u.admin||can(u,t.id))};
  if(action==='people'){check(u.admin,'Acesso restrito.',403);return {people:auth.people()}}
  if(action==='account')return auth.save(u,d);
  if(action==='backup'){
   check(u.admin,'Acesso restrito.',403);auth.confirm(u,d.password);
   return {file:store.backup(u.id)};
  }
  check(Object.hasOwn(ops,action),'Operação indisponível.',404);
  return ops[action](u,d);
 }
 const server=http.createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; connect-src 'self' ws://localhost:* wss://localhost:* ws://localhost.qz.io:* wss://localhost.qz.io:* ws://127.0.0.1:* wss://127.0.0.1:*");
  res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');
  const json=(code,v)=>{res.writeHead(code,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(v))};
  try{
   const host='127.0.0.1:'+server.address().port;
   check(req.headers.host===host,'Endereço não autorizado.',403);
   if(req.method==='GET'&&Object.hasOwn(files,req.url)){
    const local=path.join(__dirname,files[req.url]);
    check(fs.existsSync(local),'Arquivo indisponível.',404);
    const type={'.pdf':'application/pdf','.svg':'image/svg+xml','.js':'text/javascript','.css':'text/css','.html':'text/html'}[path.extname(local)];
    const body=fs.readFileSync(local);
    res.writeHead(200,{'Content-Type':type+'; charset=utf-8'});res.end(body);return;
   }
   check(req.method==='POST'&&/^\/api\/[a-z]+$/.test(req.url),'Não encontrado.',404);
   check(req.headers.origin==='http://'+host&&req.headers['content-type']==='application/json','Origem não autorizada.',403);
   let size=0;const chunks=[];
   for await(const b of req){size+=b.length;check(size<=65536,'Excesso de dados.',413);chunks.push(b)}
   const d=JSON.parse(Buffer.concat(chunks).toString());
   json(200,request(req.url.slice(5),req.headers['x-session'],d));
  }catch(e){
   const status=e.status||((e instanceof SyntaxError||e instanceof TypeError)?400:500);
   if(status===500)console.error('Falha local',e.code||'interna',new Date().toISOString());
   json(status,{error:e.status?e.message:status===400?'Dados inválidos.':'Falha na operação. Verifique o disco e a fila antes de repetir.'});
  }
 });
 server.requestTimeout=15000;
 server.on('close',()=>store.db.close());
 return {server,setup,store,request};
}
if(require.main===module){
 try{
  process.umask(0o077);
  if(process.argv[2]==='--restore'){
   check(process.argv.length===5,'Informe cópia e diretório novo.');
   restore(path.resolve(process.argv[3]),path.resolve(process.argv[4]));
   console.log('Cópia conferida e restaurada em pasta nova.');process.exit(0);
  }
  const dir=process.argv[2]==='--data'?path.resolve(process.argv[3]):root();
  const {server,setup,store}=create(dir);
  server.on('error',()=>{console.error('Porta ocupada. Confira se o posto já está aberto.');process.exitCode=1});
  server.listen(51747,'127.0.0.1',()=>{
   const url='http://127.0.0.1:51747/'+(store.ready()?'':'#'+setup);
   console.log('HemoLabel 5.0 | Piloto local • mantenha esta janela aberta.\n'+url+'\nDados e cópias locais em '+dir);
   if(process.platform==='win32'){
    const cmd=path.join(process.env.SystemRoot,'System32','rundll32.exe');
    require('node:child_process').spawn(cmd,['url.dll,FileProtocolHandler',url],{windowsHide:true}).on('error',()=>console.log('Abra o endereço acima no navegador.'));
   }
  });
 }catch(e){console.error(e.status?e.message:'Não foi possível abrir o banco ou criar a cópia. Preserve os dados e contate a TI.',e.code||'');process.exitCode=1}
}
module.exports={create};
