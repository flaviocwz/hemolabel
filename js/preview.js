// Interpretador local dos comandos emitidos por generateZPL, limitado aos três modelos.
const labelPreview = (() => {
  const $ = id => document.getElementById(id);
  const stage = $('stage'), paper = $('paper'), viewer = $('viewer');
  const measure = document.createElement('canvas').getContext('2d');
  const decoder = new TextDecoder();
  let w, h, angle = 0, zoom = 100, drawing, root, model, resetCenter = true;
  function node(parent, tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key,value] of Object.entries(attrs)) el.setAttribute(key,value);
    parent.append(el);
    return el;
  }
  let printAngle=0;
  function fit() {
    $('viewCaption').hidden=!!printAngle;
    $('switchView').hidden=!printAngle;
    $('switchView').textContent=angle?'Ver impressão':'Ver desenho';
    if (!root) return;
    const swapped = angle % 180 !== 0;
    const [width,height] = swapped ? [h,w] : [w,h];
    root.setAttribute('viewBox', [0,0,width,height].join(' '));
    drawing.setAttribute('transform','translate('+width/2+' '+height/2+') rotate('+angle+') translate('+-w/2+' '+-h/2+')');
    const padding = parseFloat(getComputedStyle(stage).paddingLeft)*2+3;
    const factor = Math.min((stage.offsetWidth-padding)/width,(stage.offsetHeight-padding)/height)*zoom/100;
    paper.style.width = width*factor+'px';
    paper.style.height = height*factor+'px';
    $('zoom').textContent=zoom+'%';
    $('minus').disabled=zoom<=50;
    $('plus').disabled=zoom>=200;
    if (resetCenter) {
      stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;
      stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2;
      resetCenter=false;
    }
  }
  function resize(value) {zoom=value; resetCenter=true; fit()}
  $('minus').onclick=()=>resize(zoom-25);
  $('plus').onclick=()=>resize(zoom+25);
  $('zoom').onclick=()=>resize(100);
  $('switchView').onclick=()=>{angle=angle?0:360-printAngle;resize(zoom)};
  $('turn').onclick=()=>{angle=(angle+90)%360;resize(zoom)};
  function expand() {
    const active=viewer.classList.toggle('expanded');
    $('full').setAttribute('aria-pressed',active);
    $('full').title=active?'Voltar ao formulário (Esc)':'Ampliar só a prévia';
    $('full').setAttribute('aria-label',$('full').title);
    document.querySelector('article').inert=active;
    document.querySelector('header').inert=active;
    resize(100);
  }
  $('full').onclick=expand;
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && !document.querySelector('dialog[open]') && viewer.classList.contains('expanded'))expand()});
  new ResizeObserver(fit).observe(stage);
  function decode(raw) {
    return raw.replace(/(?:_[a-f0-9]{2})+/gi,seq=>decoder.decode(Uint8Array.from(seq.match(/[a-f0-9]{2}/gi),v=>parseInt(v,16))));
  }
  function render(zpl, mode, dpi) {
    printAngle=mode==='dual'?90:0;
    const dual=mode==='dual';
    if (mode!==model) {angle=dual?270:0; model=mode;zoom=100;resetCenter=true}
    w=Number(zpl.match(/\^PW(\d+)/)[1]);
    h=Number(zpl.match(/\^LL(\d+)/)[1]);
    const mm = d => Math.round(d*25.4/dpi);
    $('mediaSpec').title='';
    $('mediaSpec').textContent=(dual?mm(h)+' × '+mm(w):mm(w)+' × '+mm(h))+' mm';
    const {fragment,svg,group,warnings}=build(zpl,mode,dpi,w,h);
    root=svg;drawing=group;
    paper.replaceChildren(fragment);
    $('warning').textContent=[...warnings].join(' ');
    fit();
  }
  function build(zpl,mode,dpi,w=+zpl.match(/\^PW(\d+)/)[1],h=+zpl.match(/\^LL(\d+)/)[1]){
    const dual=mode==='dual',warnings=new Set(), boxes=[];
    if(dual && dpi!==203) warnings.add('Modelo fixo de 960 × 640 pontos. A 300 DPI, a área fica menor. Confira a mídia.');
    const fragment=document.createDocumentFragment();
    const root=node(fragment,'svg',{role:'img','aria-label':'Prévia ZPL do modelo '+$('model').selectedOptions[0].textContent});
    const drawing=node(root,'g',{fill:'#090909'});
    for(const [,xs,ys,body] of zpl.matchAll(/\^FO(\d+),(\d+)([\s\S]*?)\^FS/g)){
      const x=+xs,y=+ys;
      const box=body.match(/\^GB(\d+),(\d+),(\d+)(?:,B,(\d+))?/);
      if(box) {
        const a=+box[1],b=+box[2],t=+box[3],r=+(box[4]||0)*Math.min(a,b)/16;
        const solid=2*t>=Math.min(a,b);
        const offset=solid?0:t/2;
        node(drawing,'rect',{x:x+offset,y:y+offset,width:a-2*offset,height:b-2*offset,rx:r,
          fill:solid?'#090909':'none',stroke:solid?'none':'#090909','stroke-width':2*offset});
        if(!solid)boxes.push({x,y,a,b,t});
        continue;
      }
      const font=body.match(/\^A0([NR]),(\d+),(\d+)/);
      const field=body.split('^FD')[1];
      if (!font || !field) continue;
      const content=body.includes('^FH_')?decode(field):field;
      const block=body.match(/\^FB(\d+),(\d+),(\d+),([LC])/);
      const rotated=font[1]==='R', size=+font[2], unit=+font[3];
      const limit=block?+block[1]:(rotated?h-y:w-x);
      const n=block?+block[2]:1, gap=block?+block[3]:0, center=block?.[4]==='C';
      // Métricas aproximadas da fonte 0 da Zebra no navegador.
      measure.font='bold 100px Arial, sans-serif';
      const width=s=>measure.measureText(s).width*.0081*unit;
      const rows=[];
      let line='';
      for(const word of content.split(' ')){
        const next=line?line+' '+word:word;
        if(line && width(next)>limit){rows.push(line);line=word}
        else line=next;
      }
      if(line)rows.push(line);
      const over=rows.length>n || rows.some(v=>width(v)>limit);
      if(over) warnings.add('O texto pode ultrapassar o campo. Confira a área em laranja.');
      const group=node(drawing,'g',{transform:rotated?'translate('+(x+size)+' '+y+') rotate(90)':'translate('+x+' '+y+')'});
      const area=boxes.find(b=>x>=b.x&&x<b.x+b.a&&y>=b.y&&y<b.y+b.b);
      const height=Math.min(rows.length,n)*(size+gap)-gap;
      const clash=!rotated&&area&&y+height>area.y+area.b-area.t+size*.12;
      if(clash) warnings.add('Possível sobreposição na borda. Confira a área em laranja.');
      if(over||clash)node(group,'rect',{width:limit,height:height,fill:'#ffbf58',opacity:.68});
      rows.slice(0,n).forEach((s,i)=>{
        const text=node(group,'text',{x:center?limit/2:(rotated?0:unit*.13),y:i*(size+gap)+size*.79,
          'text-anchor':center?'middle':'start','font-family':'Arial, sans-serif',
          'font-weight':700,'font-size':size*1.02,fill:body.includes('^FR')?'white':'#090909',
          textLength:Math.max(.1,width(s)),lengthAdjust:'spacingAndGlyphs'});
        text.textContent=s;
      });
    }
    root.setAttribute('width',w);root.setAttribute('height',h);
    return {fragment,svg:root,group:drawing,warnings};
  }
  function bitmap(canvas,doc,message){
    w=canvas.width;h=canvas.height;
    const out=LabelEngine.output(doc);
    if(model!=='pub:'+doc.name||printAngle!==out.angle){
      angle=0;zoom=100;resetCenter=true;model='pub:'+doc.name;
    }
    printAngle=out.angle;
    const fragment=document.createDocumentFragment();
    root=node(fragment,'svg',{role:'img','aria-label':'Prévia do modelo '+doc.name});
    drawing=node(root,'g',{});
    node(drawing,'image',{width:w,height:h,href:canvas.toDataURL()});
    paper.replaceChildren(fragment);
    $('mediaSpec').textContent=(out.angle?'Saída · ':'')+out.mm;
    $('mediaSpec').title='Impressão · '+out.spec;
    $('warning').textContent=message;
    fit();
  }
  return {render,bitmap,build};
})();
