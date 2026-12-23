// Recursos opcionais do formato 5. Medidas de desenho em milímetros.
window.DesignTools=(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const symbols={
    'Termômetro':'M9 14V5a3 3 0 1 1 6 0v9a5 5 0 1 1-6 0 M12 10v8 M18 5h3 M18 9h2',
    'Frágil':'M5 3h14l-2 8-5 3-5-3z M12 14v7M7 21h10 M11 3l-1 4 4 1-2 3',
    'Caixa':'M2 7l10-5 10 5v10l-10 5-10-5z M2 7l10 5 10-5 M12 12v10 M7 4.5l10 5v4',
    'Manter seco':'M2 13a10 10 0 0 1 20 0q-2-3-5 0-2-3-5 0-2-3-5 0-2-3-5 0 M12 1v2M12 13v6a2 2 0 0 0 4 0',
    'Aprovado':'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M7 12l3 3 7-7',
    'Seta':'M3 9h10V4l9 8-9 8v-5H3z',
    'Tubo':'M11 3l10 10 M13 5L3 15a4 4 0 0 0 6 6l10-10 M8 11h10',
    'Local':'M12 22Q4 14 4 10a8 8 0 0 1 16 0Q20 14 12 22 M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    'Floco de neve':'M12 1v22 M2 6l20 12 M2 18L22 6 M9 3l3 3 3-3 M9 21l3-3 3 3 M3 10l4-1-1-4 M18 19l-1-4 4-1 M3 14l4 1-1 4 M18 5l-1 4 4 1'
  };
  const id=()=>crypto.getRandomValues(new Uint32Array(2)).join('');
  function check(test){
    if(!test)throw Error('Revise os grupos, as guias e a formatação do desenho.');
  }
  function extended(el){
    return el.group||el.type==='table'||Object.hasOwn(symbols,el.icon)||el.font||el.wrap||el.fit||el.italic||el.underline||el.caption;
  }
  function upgrade(doc){
    if(doc.rules||doc.safe||doc.guides?.length||doc.items.some(extended))doc.version=5;
    return doc;
  }
  function item(el,out){
    if(el.group!==undefined){
      check(typeof el.group==='string'&&/^\d{1,20}$/.test(el.group)&&!el.locked);out.group=el.group;
    }
    if(el.caption!==undefined){check(el.type==='text'&&typeof el.caption==='string');out.caption=el.caption}
    if(el.type==='table'){
      for(const k of ['rows','cols']){
        check(Number.isInteger(el[k])&&el[k]>=1&&el[k]<=20);out[k]=el[k];
      }
    }
    if(['text','field'].includes(el.type)){
      for(const k of ['italic','underline','fit','wrap'])if(el[k]!==undefined){
        check(typeof el[k]==='boolean');if(el[k])out[k]=true;
      }
      if(el.font!==undefined){check(['serif','mono'].includes(el.font));out.font=el.font}
    }
  }
  function parse(doc,out){
    if(doc.version!==5){
      check(!doc.rules&&!doc.guides&&!doc.safe&&!doc.items.some(extended));return;
    }
    out.version=5;
    for(const el of out.items){
      if(el.group)check(out.items.some(o=>o!==el&&o.group===el.group));
      if(el.caption)check(out.tabs&&out.fields.some(f=>f.id===el.caption));
    }
    if(doc.safe!==undefined){
      check(Number.isFinite(doc.safe)&&doc.safe>=0&&doc.safe*2<Math.min(doc.w,doc.h-5));out.safe=doc.safe;
    }
    if(doc.guides!==undefined){
      check(Array.isArray(doc.guides)&&doc.guides.length<=40);
      out.guides=doc.guides.map(({axis,pos})=>{
        check(['x','y'].includes(axis)&&Number.isFinite(pos)&&pos>0&&pos<(axis==='x'?doc.w:doc.h-5));return {axis,pos};
      });
    }
    if(doc.rules!==undefined)out.rules=FieldRules.validate(out,doc.rules);
  }
  function text(c,el,content,a,b,px,dpi){
    const family=el.font==='mono'?'monospace':el.font==='serif'?'Georgia, serif':'Arial, sans-serif';
    let size=px(el.size,dpi),lines,ok,step;
    // Nunca reduzir abaixo de 2 mm. Uma caixa menor continua emitindo aviso.
    const min=el.fit?Math.min(size,px(2,dpi)):size;
    c.textAlign=el.align;c.textBaseline='alphabetic';
    const x=el.align==='center'?a/2:el.align==='right'?a-1:1;
    const measure=s=>c.measureText(s);
    do{
      c.font=(el.italic?'italic ':'')+(el.bold?'bold ':'')+size+'px '+family;
      step=Math.ceil(size*1.14);lines=[content];
      if(el.wrap){
        lines=[];let line='';
        for(const word of content.trim().split(/\s+/)){
          const s=line?line+' '+word:word;
          if(line&&measure(s).width>a-2){lines.push(line);line=word}else line=s;
        }
        lines.push(line);
      }
      ok=(lines.length-1)*step+size<=b&&lines.every(s=>{
        const m=measure(s);
        return m.width<=a-2&&m.actualBoundingBoxLeft<=x+.1&&x+m.actualBoundingBoxRight<=a+.1;
      });
      if(ok||size===min)break;
      size--;
    }while(true);
    let y=Math.round((b-(lines.length-1)*step)/2+size*.33);
    for(const line of lines){
      const m=measure(line);
      if(y-m.actualBoundingBoxAscent<0||y+Math.max(m.actualBoundingBoxDescent,el.underline?size*.16:0)>b)ok=false;
      c.fillText(line,x,y);
      if(el.underline)c.fillRect(x-(el.align==='left'?0:el.align==='right'?m.width:m.width/2),y+size*.07,m.width,Math.max(1,size*.06));
      y+=step;
    }
    return !content.trim()?'vazio':ok?'':'texto cortado';
  }
  function table(c,el,a,b,t){
    c.strokeRect(t/2,t/2,a-t,b-t);
    for(let j=1;j<el.rows;j++)c.fillRect(0,Math.round(j*b/el.rows-t/2),a,t);
    for(let j=1;j<el.cols;j++)c.fillRect(Math.round(j*a/el.cols-t/2),0,t,b);
    return a/el.cols<=t*2||b/el.rows<=t*2?'células muito pequenas':'';
  }
  function expand(doc,ids){
    const groups=new Set(ids.map(i=>doc.items[i]?.group).filter(Boolean));
    return [...new Set([...doc.items.flatMap((el,i)=>groups.has(el.group)&&!ids.includes(i)?[i]:[]),...ids])];
  }
  function regroup(items){
    const ids=new Map();
    for(const o of items)if(o.group){
      if(!ids.has(o.group))ids.set(o.group,id());
      o.group=ids.get(o.group);
    }
  }
  function scale(items,area,factor){
    const {round}=LabelEngine,b=LabelLayout.bounds(items);
    if(!Number.isFinite(factor)||factor<=0)throw Error('Confira a escala.');
    return items.map(o=>{
      const w=round(o.w*factor),h=round(o.h*factor);
      const x=round(b.x+(o.x-b.x)*factor),y=round(b.y+(o.y-b.y)*factor);
      const size=round(o.size*factor),stroke=round(o.stroke*factor);
      if(w<.3||h<.3||x+w>area.w+.0001||y+h>area.h+.0001||
        (['text','field'].includes(o.type)&&(size<1||size>40)))throw Error('A escala excede os limites. Confira as medidas e o tamanho da fonte.');
      return {x,y,w,h,...(['text','field'].includes(o.type)?{size}:{}),stroke:LabelEngine.clamp(stroke,.2,5)};
    });
  }
  // O grupo é tratado como um retângulo único para alinhar ou distribuir.
  function arrange(items,area,fn){
    const groups=new Map(),byItem=[];
    for(const o of items){
      const k=o.group||o;
      if(!groups.has(k))groups.set(k,[]);
      groups.get(k).push(o);byItem.push(k);
    }
    const keys=[...groups.keys()],boxes=keys.map(k=>LabelLayout.bounds(groups.get(k)));
    const next=fn(boxes,area);
    return items.map((o,i)=>{
      const j=keys.indexOf(byItem[i]),b=boxes[j],p=next[j];
      return {x:LabelEngine.round(o.x+(p.x??b.x)-b.x),y:LabelEngine.round(o.y+(p.y??b.y)-b.y)};
    });
  }
  function page(doc,items,axis,factor){
    const b=LabelLayout.bounds(items),a=LabelLayout.area(doc),pad=doc.safe||0;
    const size=axis==='x'?'w':'h';
    if(b[size]>a[size]-2*pad+.0001)throw Error('A seleção não cabe entre as margens.');
    const d=pad+factor*(a[size]-2*pad-b[size])-b[axis];
    return LabelLayout.move(items,a,axis==='x'?d:0,axis==='y'?d:0);
  }
  return {symbols,id,parse,item,upgrade,table,text,expand,regroup,scale,arrange,page};
})();
