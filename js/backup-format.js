// Formato de intercâmbio. A soma SHA-256 detecta danos acidentais, sem autenticar a origem.
window.HemoBackupFormat=(()=>{
  'use strict';
  const format='HemoLabel-workspace',version=2,release='4.7',limit=20*1024*1024;
  const sections=['versions','preferences','names','units','identities','profiles','links','counters',
    'drafts','published','history','interrupted','theme','operator'];
  // A ordem das propriedades e a indentação não alteram a conferência.
  function canonical(value){
    if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';
    if(value&&typeof value==='object')return '{'+Object.keys(value).sort()
      .map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';
    return JSON.stringify(value);
  }
  async function digest(value){
    if(!crypto.subtle)throw Error('Abra o HemoLabel localmente no Chrome ou Edge para conferir o backup.');
    const bytes=new TextEncoder().encode(canonical(value));
    const sum=await crypto.subtle.digest('SHA-256',bytes);
    return Array.from(new Uint8Array(sum),b=>b.toString(16).padStart(2,'0')).join('');
  }
  async function create(values){
    const doc=JSON.parse(JSON.stringify({format,version,release,exportedAt:new Date().toISOString(),...values}));
    return {...doc,integrity:{algorithm:'SHA-256',value:await digest(doc)}};
  }
  async function verify(doc){
    if(doc?.format!==format)throw Error('Escolha o JSON de backup completo. Arquivos de setor, modelos e configurações são parciais.');
    if(doc.version===1&&!Object.hasOwn(doc,'integrity')&&!Object.hasOwn(doc,'release'))return false;
    if(doc.version!==version)throw Error('Versão de backup incompatível. Confira a versão do programa de origem.');
    const {integrity,...body}=doc;
    if(!sections.every(k=>(k==='versions'&&body.release==='4.6')||Object.hasOwn(body,k))||typeof body.release!=='string'||
       !/^\d+\.\d+$/.test(body.release)||typeof body.exportedAt!=='string'||!Number.isFinite(Date.parse(body.exportedAt))||
       integrity?.algorithm!=='SHA-256'||integrity.value!==await digest(body))
      throw Error('Integridade inválida. O arquivo está incompleto ou foi alterado. Baixe outro backup na origem.');
    return true;
  }
  const matches=(a,b)=>sections.every(k=>canonical(k==='versions'&&a[k]===undefined?[]:a[k])===canonical(b[k]));
  async function read(files){
    if(!files.length||files.length>100||files.reduce((sum,f)=>sum+f.size,0)>limit)
      throw Error('Limite de 100 arquivos e 20 MB por vez.');
    return Promise.all(files.map(async f=>JSON.parse(await f.text())));
  }
  function download(blob,name){
    if(blob.size>limit)throw Error('O arquivo ultrapassa 20 MB. Guarde as exportações individuais e procure o suporte.');
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
    a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  }
  return Object.freeze({format,version,release,create,verify,read,download,matches});
})();
