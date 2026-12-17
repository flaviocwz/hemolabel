// Área de transferência em memória. Somente objetos do desenho e seus vínculos.
// Não acessa a área de transferência do Windows ou os valores do formulário.
window.LabelClipboard = (() => {
  'use strict';
  const G=window.LabelLayout, M=window.LabelMedia, {round}=window.LabelEngine;
  function capture(doc,selection,cut=false){
    const order=selection.slice().sort((a,b)=>a-b);
    const items=order.map(i=>doc.items[i]);
    const fields=doc.fields.filter(f=>items.some(el=>M.binding(el)&&el.field===f.id));
    return structuredClone({items,fields,order:selection.map(i=>order.indexOf(i)),cut});
  }
  function linkFields(doc,items,fields){
    const next=doc.fields.slice(),map=new Map();
    for(const src of fields){
      const dst=next.find(f=>f.id===src.id)||next.find(f=>f.title.toLowerCase()===src.title.toLowerCase());
      if(dst){
        if(['title','type','required','initial','options'].some(k=>JSON.stringify(src[k])!==JSON.stringify(dst[k])))
          throw Error('O campo “'+src.title+'” tem outra configuração. Confira os campos extras antes de colar.');
        map.set(src.id,dst.id);
      }else{
        next.push(src);
        map.set(src.id,src.id);
      }
    }
    if(next.length>30)throw Error('A etiqueta aceita até 30 campos extras.');
    for(const el of items){
      if(!el.field.startsWith('extra_'))continue;
      // Um código que passou a usar texto fixo pode guardar um vínculo inativo.
      el.field=map.get(el.field)??(next.some(f=>f.id===el.field)?el.field:'bag');
    }
    return M.sanitizeFields(next);
  }
  function step(start,space){
    // Sem sair da área útil, prefira 2 mm para a direita e para baixo.
    if(space-start>=2)return 2;
    if(start>=2)return -2;
    return space-start>=start?space-start:-start;
  }
  function prepare(doc,clip,exact,number){
    const {items,fields,order,cut}=structuredClone(clip);
    if(doc.items.length+items.length>120)throw Error('A etiqueta aceita até 120 elementos.');
    if([...doc.items,...items].filter(el=>el.type==='image').length>12)
      throw Error('A etiqueta aceita até 12 imagens.');
    const b=G.bounds(items),area=G.area(doc);
    const sx=round(area.w-b.w),sy=round(area.h-b.h);
    if(sx<0||sy<0)throw Error('A seleção não cabe na área útil. Aumente as medidas da etiqueta.');
    if(exact&&(b.x>sx||b.y>sy))throw Error('A posição original fica fora desta etiqueta. Use Ctrl+V para ajustar.');
    const count=exact?0:number+(cut?0:1);
    const dx=step(b.x,sx),dy=step(b.y,sy);
    const occupied=positions=>positions.every((pos,i)=>doc.items.some(el=>
      pos.x===el.x&&pos.y===el.y&&el.w===items[i].w&&el.h===items[i].h));
    let positions=G.move(items,area,count*dx,count*dy);
    // Ao chegar à borda, procure outro espaço próximo sem separar as camadas.
    if(count&&occupied(positions)){
      search:for(let d=2;d<=Math.max(area.w,area.h);d+=2){
        for(const [x,y] of [[-d,-d],[d,d],[d,-d],[-d,d],[0,d],[0,-d],[d,0],[-d,0]]){
          const next=G.move(items,area,x,y);
          if(!occupied(next)){positions=next;break search}
        }
      }
    }
    const used=occupied(positions);
    items.forEach((el,i)=>Object.assign(el,positions[i]));
    return {items,fields:linkFields(doc,items,fields),ids:order.map(i=>i+doc.items.length),used};
  }
  return {capture,prepare};
})();
