// Geometria do Designer em milímetros. Os comandos retornam novas posições
// sem alterar itens, para que uma ação inteira possa ser desfeita de uma vez.
window.LabelLayout=(()=>{
  'use strict';
  const {round,clamp,margin}=window.LabelEngine;
  const axes={x:'w',y:'h'};
  const area=doc=>({x:0,y:0,w:doc.w,h:round(doc.h-margin)});
  function bounds(items){
    const result={};
    for(const [a,s] of Object.entries(axes)){
      result[a]=Math.min(...items.map(i=>i[a]));
      result[s]=round(Math.max(...items.map(i=>i[a]+i[s]))-result[a]);
    }
    return result;
  }
  function move(items,limit,dx,dy){
    const b=bounds(items);
    const mx=clamp(round(dx),-b.x,round(limit.w-b.w-b.x));
    const my=clamp(round(dy),-b.y,round(limit.h-b.h-b.y));
    return items.map(i=>({x:round(i.x+mx),y:round(i.y+my)}));
  }
  function align(items,limit,mode,axis,factor){
    const size=axes[axis],b=bounds(items);
    const ref=mode==='page'?limit:mode==='last'?items[items.length-1]:b;
    const at=ref[axis]+ref[size]*factor;
    if(mode==='page'){
      const delta=at-b[axis]-b[size]*factor;
      return move(items,limit,axis==='x'?delta:0,axis==='y'?delta:0);
    }
    return items.map(el=>{
      const pos=round(at-el[size]*factor);
      if(pos<0||pos+el[size]>limit[size]+.00001)
        throw Error('O alinhamento ultrapassaria a área útil. Mova a referência ou escolha Seleção.');
      return {[axis]:pos};
    });
  }
  function distribute(items,axis){
    if(items.length<3)throw Error('Selecione pelo menos três itens.');
    const size=axes[axis],order=items.map((_,i)=>i).sort((a,b)=>items[a][axis]-items[b][axis]||items[a][size]-items[b][size]);
    // Os extremos permanecem imóveis. Calcular o deslocamento acumulado evita
    // propagar o arredondamento de 0,1 mm para o último espaço.
    const first=items[order[0]],last=items[order[order.length-1]];
    const free=round(last[axis]+last[size]-first[axis]-items.reduce((sum,i)=>sum+i[size],0));
    if(free<0)throw Error('Falta espaço entre os extremos. Afaste o primeiro e o último item.');
    const result=items.map(()=>({}));
    let pos=first[axis]+first[size];
    for(let j=1;j<order.length-1;j++){
      const i=order[j];
      result[i][axis]=round(pos+free*j/(items.length-1));
      pos+=items[i][size];
    }
    return result;
  }
  function enclosed(items,box){
    return items.flatMap((el,i)=>!el.locked&&el.x>=box.x-.001&&el.y>=box.y-.001&&
      el.x+el.w<=box.x+box.w+.001&&el.y+el.h<=box.y+box.h+.001?[i]:[]);
  }
  function targets(doc,selected){
    const result={x:[],y:[]};
    const rest=doc.items.filter((el,i)=>!selected.includes(i));
    for(const el of [area(doc),...rest]){
      for(const [axis,size] of Object.entries(axes)){
        for(const f of [0,.5,1])result[axis].push({value:el[axis]+el[size]*f,f});
      }
    }
    for(const {axis,pos} of doc.guides||[])result[axis].push({value:pos,f:0});
    if(doc.safe)for(const a of ['x','y']){
      result[a].push({value:doc.safe,f:0},{value:area(doc)[axes[a]]-doc.safe,f:1});
    }
    return result;
  }
  // Compare os pontos em pixels da tela, mantendo as medidas salvas em mm.
  function snap(start,extent,min,max,stops,scale,grid,free){
    let best=null;
    if(!free&&stops){
      for(const target of stops){
        for(const f of extent?[0,.5,1]:[0]){
          const pos=target.value-f*extent;
          const distance=Math.abs(pos-start)*scale;
          if(distance>5||pos<min-.00001||pos>max+.00001)continue;
          if(!best||distance<best.distance-.00001||
            (Math.abs(distance-best.distance)<.00001&&f===target.f&&best.f!==best.target.f))
            best={pos,distance,target,f};
        }
      }
    }
    const pos=best?best.pos:!free&&grid?Math.round(start):start;
    return {pos:round(clamp(pos,min,max)),guide:best?.target.value};
  }
  return {area,bounds,move,align,distribute,enclosed,targets,snap};
})();

// Réguas fixas na janela de edição. Nunca desenhar sobre o bitmap da etiqueta.
window.mountRulers=function mountRulers(sheet,stage){
  const $=id=>document.getElementById(id);
  const view=$('dsViewport');
  let doc,enabled=false,cursor,scheduled=false;
  function scaleBar(vertical,start,extent,mm,coord){
    const cv=$(vertical?'dsRulerY':'dsRulerX'),ratio=window.devicePixelRatio||1;
    const w=cv.clientWidth,h=cv.clientHeight;
    if(!w||!h)return;
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(cv.width!==width||cv.height!==height){cv.width=width;cv.height=height}
    const c=cv.getContext('2d'),unit=extent/mm;
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);
    if(vertical)c.transform(0,1,1,0,0,0);
    const thickness=vertical?w:h,base=thickness;
    const major=[5,10,20,25,50,100,200].find(n=>unit*n>=30)||200;
    const minor=unit>=3?1:major/5;
    c.fillStyle=getComputedStyle(cv).color;c.font='10px "Segoe UI",Arial,sans-serif';
    for(let n=0;n<=mm+.0001;n+=minor){
      const p=Math.round(start+unit*n),large=n%major===0;
      if(p<0||p>(vertical?h:w))continue;
      const len=large?9:n%5===0?6:3;
      c.fillRect(p,base,1,-len);
      if(large){
        c.save();
        if(vertical){c.translate(p,thickness-10);c.scale(-1,1);c.textAlign='right';c.fillText(String(n),-3,0)}
        else c.fillText(String(n),p+3,12);
        c.restore();
      }
    }
    if(coord!=null&&coord>=0&&coord<=mm){
      c.fillStyle='#e43b5d';c.fillRect(Math.round(start+unit*coord),0,1.5,thickness);
    }
  }
  function paint(){
    scheduled=false;
    if(!enabled||!doc)return;
    const r=sheet.getBoundingClientRect(),s=stage.getBoundingClientRect();
    if(!r.width)return;
    scaleBar(false,r.left-s.left,r.width,doc.w,cursor?.[0]);
    scaleBar(true,r.top-s.top,r.height,doc.h,cursor?.[1]);
  }
  function queue(){
    if(!scheduled&&enabled){scheduled=true;requestAnimationFrame(paint)}
  }
  stage.addEventListener('scroll',queue,{passive:true});
  return {
    update(model,show){doc=model;enabled=show;view.classList.toggle('with-rulers',show);queue()},
    cursor(xy){cursor=xy;queue()}
  };
};
