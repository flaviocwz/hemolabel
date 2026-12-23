// Motor dos modelos criados no Designer. Todas as dimensões do documento são em mm.
// A prévia final e o ZPL usam o mesmo bitmap preto e branco.
window.LabelEngine = (() => {
  'use strict';
  const M=window.LabelMedia, margin=5;
  const icons = {...DesignTools.symbols,
    Gota: 'M12 2 C10 6 5 10 5 15 A7 7 0 0 0 19 15 C19 10 14 6 12 2 Z M9 14 Q9 17 12 18',
    Pessoa: 'M4 21 V19 Q4 14 12 14 T20 19 V21 M16 7 A4 4 0 1 1 8 7 A4 4 0 1 1 16 7',
    Relógio: 'M22 12 A10 10 0 1 1 2 12 A10 10 0 1 1 22 12 M12 6 V12 L16 14',
    Atenção: 'M12 2 L22 21 H2 Z M12 9 V14 M12 17 V17.3',
    Hospital: 'M4 22 V3 H20 V22 H4 M9 9 H15 M12 6 V12 M10 22 V16 H14 V22',
    Telefone: 'M4 3 H8 L10 8 L8 10 Q10 14 14 16 L16 14 L21 16 V20 Q20 23 14 20 Q5 16 3 7 Q2 4 4 3Z',
    Calendário: 'M3 5 H21 V21 H3 Z M3 10 H21 M8 3 V7 M16 3 V7 M8 15 H9 M14 15 H15'
  };
  const names={table:'Tabela',text:'Texto',field:'Campo',box:'Retângulo',circle:'Elipse',line:'Linha',icon:'Símbolo',barcode:'Code 128',qr:'QR Code',matrix:'Data Matrix',image:'Imagem'};
  const demo={patient:'EXEMPLO FICTÍCIO',institution:'HOSPITAL DE TESTE',bed:'A-02',recabo:'O+',record:'000048',bag:'000123456',bagabo:'O+',pai:'Negativa',cross:'Compatível',sent:'03/03/2026',compat:'EQUIPE DE TESTE',release:'TESTE LOCAL',start:'09:00',end:'10:00'};
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const round=n=>Math.round(n*10)/10;
  const px=(mm,dpi)=>Math.round(mm*dpi/25.4);
  function item(type,x,y,w,h,opts={}){
    return {type,x,y,w,h,angle:0,locked:false,fill:false,stroke:.4,white:false,
      text:'Novo texto',field:'patient',icon:'Gota',size:4,bold:true,align:'left',...opts};
  }
  function empty(){return {format:'HemoLabel-layout',version:2,fields:[],name:'Nova etiqueta',w:102,h:85,dpi:203,items:[]}}
  function example(){
    const doc=empty(), a=doc.items;
    doc.name='Identificação • Exemplo';
    const label=(x,y,w,h,text,size=2.7,opts={})=>a.push(item('text',x,y,w,h,{text,size,...opts}));
    const field=(x,y,w,h,key,size=4.8,align='left')=>a.push(item('field',x,y,w,h,{field:key,size,align}));
    a.push(item('box',3,3,96,12,{fill:true}),item('icon',6,5,8,8,{white:true}));
    label(16,5,56,8,'IDENTIFICAÇÃO',5,{white:true});
    label(72,5,24,8,'HEMOSE',3.6,{white:true,align:'right'});
    label(4,17,69,4,'RECEPTOR');
    field(4,21,72,9,'patient',5.4);
    a.push(item('line',4,31,94,.4));
    label(4,33,58,4,'INSTITUIÇÃO');field(4,37,63,7,'institution',4);
    a.push(item('box',78,17,20,12),item('box',3,47,96,17,{stroke:.6}));
    label(79,18,18,3.5,'ABO RhD',2.4,{align:'center'});
    field(79,21,18,7,'recabo',5.4,'center');
    label(6,49,48,4,'NÚMERO DA BOLSA');field(6,53,70,9,'bag',6);
    label(78,49,18,4,'ABO RhD',2.5,{align:'center'});field(78,53,18,9,'bagabo',5.4,'center');
    label(4,67,26,4,'DATA DE ENVIO');field(4,71,26,6,'sent',3.5);
    label(34,66.5,64,5,'RESPONSÁVEL PELA COMPATIBILIDADE',2.55);field(34,71,64,6,'compat',3.6);
    return doc;
  }
  // Reconstruir a partir dos atributos permitidos. Um JSON nunca injeta marcação nem comandos.
  function parse(raw){
    const doc=JSON.parse(raw);
    const require=condition=>{if(!condition)throw Error('Modelo inválido. Verifique o arquivo, as dimensões e os limites da etiqueta.')};
    const range=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
    const str=(v,max)=>typeof v==='string' && v.length<=max && !/[\x00-\x1f]/.test(v);
    const has=(obj,key)=>typeof key==='string'&&Object.hasOwn(obj,key);
    require(doc?.format==='HemoLabel-layout'&&[1,2,3,4,5].includes(doc.version)&&str(doc.name,60)&&doc.name.trim());
    require(range(doc.w,20,110)&&range(doc.h,20,200)&&[203,300].includes(doc.dpi));
    require(Array.isArray(doc.items)&&doc.items.length<=120);
    const fields=M.sanitizeFields(doc.version===1?[]:doc.fields);
    let images=0;
    const list=doc.items.map(el=>{
      require(has(names,el?.type)&&range(el.x,0,doc.w)&&range(el.y,0,doc.h));
      require(range(el.w,.3,doc.w-el.x+.0001)&&range(el.h,.3,doc.h-margin-el.y+.0001));
      require(str(el.text,160)&&(has(demo,el.field)||fields.some(f=>f.id===el.field))&&has(icons,el.icon)&&range(el.size,1,40)&&range(el.stroke,.2,5));
      require([0,90,180,270].includes(el.angle)&&['left','center','right'].includes(el.align));
      for(const k of ['locked','white','fill','bold'])require(typeof el[k]==='boolean');
      const clean=Object.fromEntries(Object.keys(item('text',0,0,1,1)).map(k=>[k,el[k]]));
      if(M.isCode(el)){require(typeof el.fixed==='boolean');clean.fixed=el.fixed}
      if(el.type==='image'){require(++images<=12);clean.image=M.validateBitmap(el.image)}
      DesignTools.item(el,clean);return clean;
    });
    const model={...empty(),fields,name:doc.name,w:doc.w,h:doc.h,dpi:doc.dpi,items:list};
    // A versão 4 impede que editores antigos importem uma etiqueta e ignorem o giro.
    if(doc.version===4||doc.version===5&&has(doc,"printRotation"))require([90,180,270].includes(doc.printRotation));
    else require(!has(doc,'printRotation'));
    if(doc.version===3||(doc.version>=4&&has(doc,'tabs'))){
      require(Array.isArray(doc.tabs)&&doc.tabs.length>0&&doc.tabs.length<=30);
      const remaining=new Set(fields.map(f=>f.id)),titles=new Set();
      model.version=3;
      model.tabs=doc.tabs.map(tab=>{
        require(str(tab?.title,36)&&tab.title.trim()&&!titles.has(tab.title.trim().toLowerCase()));
        titles.add(tab.title.trim().toLowerCase());
        require(Array.isArray(tab.ids)&&tab.ids.length>0&&tab.ids.length<=30);
        for(const id of tab.ids)require(remaining.delete(id));
        return {title:tab.title.trim(),ids:tab.ids.slice()};
      });
      require(!remaining.size&&list.every(el=>!M.binding(el)||fields.some(f=>f.id===el.field)));
    }else require(!Object.hasOwn(doc,'tabs')&&fields.every(f=>!['number','time'].includes(f.type)&&!(f.type==='date'&&f.initial)));
    if(doc.printRotation)setRotation(model,doc.printRotation);
    DesignTools.parse(doc,model);
    return model;
  }
  function setRotation(doc,angle){
    if(![0,90,180,270].includes(angle))throw Error('Posição de impressão inválida.');
    if(angle){
      doc.version=4;
      doc.printRotation=angle;
    }else{
      doc.version=doc.tabs?3:2;
      delete doc.printRotation;
    }
    DesignTools.upgrade(doc);
  }
  function output(doc){
    const angle=doc.printRotation??0;
    const swapped=angle===90||angle===270;
    const [w,h]=swapped?[doc.h,doc.w]:[doc.w,doc.h];
    const turn={0:'Sem giro',90:'90° à direita',180:'180°',270:'90° à esquerda'}[angle];
    const format=w===h?'Quadrada':w>h?'Deitada':'Em pé';
    const mm=w+' × '+h+' mm';
    const warning=w>110?'Saída com '+w+' mm de largura. Confira se a impressora e o rolo comportam essa medida.':'';
    return {angle,w,h,swapped,turn,format,mm,warning,spec:mm+' · '+turn+' · '+doc.dpi+' DPI'};
  }
  function value(el,data){return M.binding(el)?data[el.field]||'':el.text}
  const dims=(el,dpi)=>[el.x,el.y,el.w,el.h].map(mm=>px(mm,dpi));
  function draw(c,el,dpi,content){
    const [x,y,w,h]=dims(el,dpi);
    let a=el.angle%180?h:w,b=el.angle%180?w:h;
    c.save();c.translate(x+w/2,y+h/2);c.rotate(el.angle*Math.PI/180);c.translate(-a/2,-b/2);
    c.beginPath();c.rect(0,0,a,b);c.clip();
    c.strokeStyle=c.fillStyle=el.white?'white':'black';
    const t=Math.max(1,Math.min(a,b,px(el.stroke,dpi)));
    c.lineWidth=t;
    let warning='';
    switch(el.type){
      case 'barcode':case 'qr':case 'matrix':
        // Os módulos inteiros evitam deformação mesmo após girar 90 graus.
        c.translate((w-a)/2-Math.round((w-a)/2),(h-b)/2-Math.round((h-b)/2));
        warning=M.drawCode(c,el.type,content,a,b);break;
      case 'image':M.drawImage(c,el.image,a,b);break;
      case 'table':warning=DesignTools.table(c,el,a,b,t);break;
      case 'box':
        if(el.fill||2*t>=Math.min(a,b))c.fillRect(0,0,a,b);
        else c.strokeRect(t/2,t/2,a-t,b-t);
        break;
      case 'circle':
        c.beginPath();c.ellipse(a/2,b/2,(a-t)/2,(b-t)/2,0,0,2*Math.PI);
        if(el.fill)c.fill();else c.stroke();
        break;
      case 'line':c.fillRect(0,0,a,b);break;
      case 'icon':{
        const scale=Math.min(a,b)/24;
        c.translate((a-24*scale)/2,(b-24*scale)/2);
        c.scale(scale,scale);c.lineWidth=2;c.lineJoin=c.lineCap='round';
        c.stroke(new Path2D(icons[el.icon]));
        break;
      }
      default:{
        if(el.fit||el.font||el.wrap||el.italic||el.underline){
          warning=DesignTools.text(c,el,content,a,b,px,dpi);break;
        }
        const size=px(el.size,dpi);
        c.font=(el.bold?'bold ':'')+size+'px Arial, sans-serif';
        c.textAlign=el.align;c.textBaseline='alphabetic';
        const m=c.measureText(content);
        const x0=el.align==='center'?a/2:el.align==='right'?a-1:1;
        const baseline=Math.round(b/2+size*.33);
        if(!content.trim())warning='vazio';
        else if(m.width>a-2||m.actualBoundingBoxAscent>baseline||baseline+m.actualBoundingBoxDescent>b)warning='texto cortado';
        c.fillText(content,x0,baseline);
      }
    }
    c.restore();return warning;
  }
  function renderDesign(canvas,doc,data,test=true){
    const {dpi}=doc;
    canvas.width=px(doc.w,dpi);canvas.height=px(doc.h,dpi);
    const c=canvas.getContext('2d',{willReadFrequently:true});
    c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);
    const issues=[];
    doc.items.forEach((el,i)=>{
      const state=data[FieldRules.meta]?.[el.caption||(M.binding(el)?el.field:'')];
      if(state?.hidden)return;
      const content=value(el,data);
      if(state?.highlight&&content&&el.type==='field'){
        const [x,y,w,h]=dims(el,dpi);c.fillStyle='black';c.fillRect(x,y,w,h);
      }
      const msg=draw(c,state?.highlight&&el.type==='field'?{...el,white:true,bold:true}:el,dpi,content);
      if(msg)issues.push({i,msg});
      if(M.isCode(el)&&doc.items.some((o,j)=>{
        if(data[FieldRules.meta]?.[o.caption||(M.binding(o)?o.field:'')]?.hidden)return false;
        if(i===j||o.x>=el.x+el.w||el.x>=o.x+o.w||o.y>=el.y+el.h||el.y>=o.y+o.h)return false;
        if(o.type==='box'&&!o.fill&&el.x>=o.x+o.stroke&&el.y>=o.y+o.stroke&&
          el.x+el.w<=o.x+o.w-o.stroke&&el.y+el.h<=o.y+o.h-o.stroke)return false;
        return true;
      }))issues.push({i,msg:'outra camada sobre o código'});
    });
    if(test){
    const start=px(doc.h-margin,dpi);
    c.fillStyle='black';c.fillRect(0,start,canvas.width,Math.max(1,px(.25,dpi)));
    c.font='bold '+px(2.6,dpi)+'px Arial,sans-serif';c.textAlign='center';
    c.fillText(doc.w<38?'TESTE':'TESTE  •  SEM VALIDADE',canvas.width/2,start+px(3.5,dpi),canvas.width-8);
    }
    const bitmap=c.getImageData(0,0,canvas.width,canvas.height);
    for(let i=0,d=bitmap.data;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=d[i]<145?0:255;
    c.putImageData(bitmap,0,0);
    return issues;
  }
  // Em escala 1, as matrizes usam somente coordenadas inteiras e não interpolam.
  // O desenho mantém os eixos originais. Só a imagem final muda de orientação.
  function transfer(dest,src,angle,mini=false,clip=src.height){
    const sideways=angle===90||angle===270;
    const w=sideways?src.height:src.width,h=sideways?src.width:src.height;
    const factor=mini?Math.min(230/w,150/h):1;
    dest.width=Math.max(1,Math.round(w*factor));dest.height=Math.max(1,Math.round(h*factor));
    const c=dest.getContext('2d',{willReadFrequently:true});
    c.imageSmoothingEnabled=mini;
    if(mini){
      c.fillStyle='#fff';c.fillRect(0,0,dest.width,dest.height);
      c.scale(dest.width/w,dest.height/h);
    }
    if(angle===90)c.transform(0,1,-1,0,w,0);
    else if(angle===180)c.transform(-1,0,0,-1,w,h);
    else if(angle===270)c.transform(0,-1,1,0,0,h);
    c.drawImage(src,0,0,src.width,clip,0,0,src.width,clip);
  }
  function thumbnail(dest,src,doc,isPreview){
    if(isPreview)transfer(dest,src,0,true);
    else transfer(dest,src,doc.printRotation||0,true,px(doc.h-margin,doc.dpi));
  }
  function render(canvas,doc,data,test=true){
    if(!doc.printRotation)return renderDesign(canvas,doc,data,test);
    const design=document.createElement('canvas');
    const issues=renderDesign(design,doc,data,test);
    transfer(canvas,design,doc.printRotation);
    design.width=1;
    return issues;
  }
  // ^GFA em faixas menores que o limite de bytes por gráfico. Um bit por ponto.
  function zpl(canvas,qty=1){
    if(!Number.isInteger(qty)||qty<1||qty>100)throw Error("Quantidade inválida.");
    const {width:w,height:h}=canvas,bytes=Math.ceil(w/8);
    const d=canvas.getContext('2d').getImageData(0,0,w,h).data;
    const lines=Math.floor(16000/bytes),hex=Array.from({length:256},(_,v)=>v.toString(16).padStart(2,'0').toUpperCase());
    let z='^XA\n^PW'+w+'\n^LL'+h+'\n^LH0,0\n';
    for(let top=0;top<h;top+=lines){
      const end=Math.min(h,top+lines),count=bytes*(end-top);
      z+='^FO0,'+top+'^GFA,'+count+','+count+','+bytes+',';
      for(let y=top;y<end;y++)for(let x=0;x<w;x+=8){
        let n=0;
        for(let j=0;j<8&&x+j<w;j++)if(d[4*(y*w+x+j)]===0)n|=128>>j;
        z+=hex[n];
      }
      z+='^FS\n';
    }
    return z+'^PQ'+qty+',0,1,N\n^XZ';
  }
  function blank(canvas){
    return !canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data.includes(0);
  }
  return {empty,example,item,icons,names,margin,demo,clamp,round,parse,render,renderDesign,thumbnail,output,setRotation,zpl,blank};
})();
