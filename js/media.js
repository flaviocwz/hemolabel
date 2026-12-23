// Dados de códigos e imagens locais. Sem carregamento remoto de recursos.
window.LabelMedia = (() => {
  'use strict';
  const symbols=['barcode','qr','matrix'];
  const isCode=el=>symbols.includes(el.type);
  const binding=el=>el.type==='field'||(isCode(el)&&!el.fixed);
  function drawCode(c,type,value,w,h){
    if(!value.trim())return 'código sem valor';
    if(type==='barcode' && /[^\x20-\x7e]/.test(value))return 'Code 128 requer texto sem acentos';
    if(value.length>160)return 'código com mais de 160 caracteres';
    let code;
    try {code=window.encodeSymbol(type,value)}catch {return 'conteúdo inválido para o código'}
    c.fillStyle='white';c.fillRect(0,0,w,h);c.fillStyle='black';
    if(type==='barcode'){
      const n=code.bits.reduce((sum,x)=>sum+x,0);
      const unit=Math.floor(w/(n+20));
      if(unit<2||h<36)return 'aumente a largura ou a altura das barras';
      let x=Math.floor((w-unit*n)/2);
      code.bits.forEach((size,i)=>{
        if(i%2===0)c.fillRect(x,2,size*unit,h-4);
        x+=size*unit;
      });
    }else{
      const unit=Math.floor(Math.min(w/(code.w+8),h/(code.h+8)));
      if(unit<3)return 'aumente a área do código';
      const x=Math.floor((w-unit*code.w)/2),y=Math.floor((h-unit*code.h)/2);
      code.bits.forEach((bit,i)=>{
        if(bit)c.fillRect(x+(i%code.w)*unit,y+Math.floor(i/code.w)*unit,unit,unit);
      });
    }
    return '';
  }
  function validateBitmap(img){
    if(!img||![img.w,img.h].every(v=>Number.isInteger(v)&&v>=1&&v<=768)
      ||typeof img.data!=='string'||img.data.length>99000||!/^[A-Za-z0-9+/]+={0,2}$/.test(img.data)
      ||atob(img.data).length!==Math.ceil(img.w*img.h/8))throw Error('Imagem do modelo inválida.');
    return {w:img.w,h:img.h,data:img.data};
  }
  async function loadImage(file){
    if(file.size>4000000)throw Error('Escolha um arquivo com até 4 MB.');
    if(!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(file.type))throw Error('Escolha PNG, JPG, WebP ou SVG simples.');
    if(file.type==='image/svg+xml'){
      const xml=await file.text();
      if(xml.length>450000||/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(xml))throw Error('Exporte este SVG como PNG antes de importar.');
      const parsed=new DOMParser().parseFromString(xml,'image/svg+xml');
      const allowed=['svg','g','defs','path','rect','circle','ellipse','polygon','polyline','line','text','tspan','title','desc','linearGradient','radialGradient','stop','clipPath'];
      if(parsed.documentElement.localName!=='svg')throw Error('SVG inválido.');
      for(const n of parsed.querySelectorAll('*')){
        if(!allowed.includes(n.localName)||Array.from(n.attributes).some(a=>
          /^on|href|src/i.test(a.localName)||/url\s*\(\s*[^#]|@import|javascript:|data:/i.test(a.value)))
          throw Error('SVG com recursos não suportados. Exporte como PNG.');
      }
      file=new Blob([new XMLSerializer().serializeToString(parsed.documentElement)],{type:'image/svg+xml'});
    }
    const url=URL.createObjectURL(file),im=new Image();
    try{
      im.src=url;await im.decode();
      if(!im.naturalWidth||!im.naturalHeight||im.naturalWidth*im.naturalHeight>32000000)throw Error('Tamanho de imagem inválido.');
      const k=Math.min(768/Math.max(im.naturalWidth,im.naturalHeight),file.type==='image/svg+xml'?8:1);
      const cv=document.createElement('canvas');
      const w=cv.width=Math.max(1,Math.round(k*im.naturalWidth)),h=cv.height=Math.max(1,Math.round(k*im.naturalHeight));
      const ctx=cv.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(im,0,0,w,h);
      const d=ctx.getImageData(0,0,w,h).data;
      const bytes=new Uint8Array(Math.ceil(w*h/8));
      for(let i=0;i<w*h;i++){
        if(.299*d[4*i]+.587*d[4*i+1]+.114*d[4*i+2]<160)bytes[i>>3]|=128>>(i%8);
      }
      if(!bytes.some(Boolean))throw Error('A imagem ficou branca. Escolha uma com mais contraste.');
      let raw='';for(const v of bytes)raw+=String.fromCharCode(v);
      return {w,h,data:btoa(raw)};
    }finally{URL.revokeObjectURL(url)}
  }
  const cache=new WeakMap();
  function drawImage(c,img,w,h){
    let cv=cache.get(img);
    if(!cv){
      const raw=atob(img.data);
      cv=document.createElement('canvas');cv.width=img.w;cv.height=img.h;
      const ctx=cv.getContext('2d'),pixels=ctx.createImageData(img.w,img.h);
      for(let i=0;i<img.w*img.h;i++)if(raw.charCodeAt(i>>3)&(128>>(i%8)))pixels.data[i*4+3]=255;
      ctx.putImageData(pixels,0,0);cache.set(img,cv);
    }
    const s=Math.min(w/img.w,h/img.h);
    c.imageSmoothingEnabled=false;
    c.drawImage(cv,(w-img.w*s)/2,(h-img.h*s)/2,img.w*s,img.h*s);
  }
  function sanitizeFields(items){
    if(!Array.isArray(items)||items.length>30)throw Error('Lista de campos inválida.');
    const used=new Set(),names=new Set();
    const str=(v,n)=>typeof v==='string'&&v.length<=n&&!/[\x00-\x1f]/.test(v);
    return items.map(f=>{
      if(!f||typeof f.id!=='string'||!/^extra_[a-z0-9]{1,20}$/.test(f.id)||used.has(f.id)
        ||!str(f.title,48)||!f.title.trim()||names.has(f.title.trim().toLowerCase())||
        !['text','date','list','number','time'].includes(f.type)||typeof f.required!=='boolean'||!str(f.initial,100)
        ||!Array.isArray(f.options)||f.options.length>40||!f.options.every(v=>str(v,80)&&v.trim())
        ||(f.type==='list'&&(!f.options.length||(f.initial&&!f.options.includes(f.initial))))
        ||(f.type==='date'&&f.initial&&!['today'].includes(f.initial))||
        (f.type==='time'&&f.initial&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(f.initial))||
        (f.type==='number'&&f.initial&&(!/^-?\d+(?:\.\d+)?$/.test(f.initial)||!Number.isFinite(+f.initial))))throw Error('Revise os nomes, opções e valores iniciais dos campos.');
      names.add(f.title.trim().toLowerCase());used.add(f.id);
      return {id:f.id,title:f.title.trim(),type:f.type,required:f.required,initial:f.initial,options:[...f.options]};
    });
  }
  const sample=f=>f.type==='date'?'03/03/2026':f.initial||(f.type==='list'?f.options[0]:f.type==='number'?'12':f.type==='time'?'09:30':'TESTE');
  function demoData(doc){
    return FieldRules.sample(doc,{...LabelEngine.demo,...Object.fromEntries(doc.fields.map(f=>[f.id,sample(f)]))});
  }
  return {isCode,binding,drawCode,loadImage,validateBitmap,drawImage,sanitizeFields,demoData};
})();
