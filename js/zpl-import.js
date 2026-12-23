// Leitura local e restrita. Nenhum comando do arquivo é encaminhado à impressora.
window.ZplDraft=(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const sample='^XA\n^PW800\n^LL480\n^LH0,0\n^FO24,20^GB752,380,4^FS\n^FO48,48^A0N,40,40^FDETIQUETA DE TESTE^FS\n^FO48,110^GB705,4,4^FS\n^FO48,148^A0N,30,30^FDLOTE 000123^FS\n^FO50,218^BY2^BCN,106,N,N,N^FD000123^FS\n^XZ';
  function parse(source,dpi,width,height){
    const E=LabelEngine,m={...E.empty(),name:'Importação ZPL',dpi,w:width,h:height},mm=v=>E.round(Number(v)*25.4/dpi);
    function need(test,msg='Confira a ordem de ^FO, conteúdo e ^FS.'){
      if(!test)throw Error(msg);
    }
    need(source.length<=65536&&[203,300].includes(dpi),'Use um arquivo de até 64 KB e confira o DPI.');
    const raw=source.trim();
    need(/^\^XA[\s\S]*\^XZ$/.test(raw)&&!raw.includes('~'),'Escolha uma etiqueta entre ^XA e ^XZ, sem comandos com ~.');
    const commands=raw.slice(3,-3).split('^');
    need(!commands.shift().trim()&&commands.length<=800,'Confira os comandos e o limite de tamanho.');
    const unsupported=new Set();
    const patterns={
      PW:/^\d+$/,LL:/^\d+$/,LH:/^0,0$/,CI:/^28$/,PQ:/^1(?:,0,1,N)?$/,
      FO:/^\d+,\d+(?:,0)?$/,FS:/^$/,FD:/^[^\x00-\x1f^~]{1,160}$/,
      GB:/^\d+,\d+,\d+(?:,B(?:,0)?)?$/,GC:/^\d+,\d+(?:,B)?$/,
      A0:/^N,\d+(?:,\d+)?$/,BY:/^(?:[1-9]|10)$/,BC:/^N,\d+,N(?:,N(?:,N)?)?$/,FX:/^[^~^]*$/
    };
    const tokens=commands.map(c=>{
      const op=c.slice(0,2),args=c.slice(2).replace(/[\r\n]+\s*$/,'');
      if(!Object.hasOwn(patterns,op)||!patterns[op].test(args))unsupported.add('^'+op);
      return [op,args];
    });
    need(!unsupported.size,'Comando ou parâmetro sem suporte: '+[...unsupported].slice(0,10).join(', ')+'. Nenhum desenho foi criado.');
    let pos=null,kind='',arg,field=null,unit=2,comment=false;
    const config=new Set();
    for(const [op,args] of tokens){
      const v=args.split(',');
      if(comment){need(op==='FS');comment=false;continue}
      if(op==='FX'){need(!pos);comment=true;continue}
      if(['PW','LL','LH','CI','PQ'].includes(op)){
        need(!pos&&!config.has(op)&&(!m.items.length||op==='PQ'),'Confira as dimensões e o início do formato.');
        config.add(op);
        if(op==='PW')m.w=mm(args);if(op==='LL')m.h=mm(args);continue;
      }
      if(op==='BY'){need(!kind);unit=Number(args);continue}
      if(op==='FO'){need(!pos);pos=v.map(mm);continue}
      need(pos);
      if(op==='FD'){need(field===null&&!['GB','GC'].includes(kind));field=args;continue}
      if(op!=='FS'){need(!kind&&field===null);kind=op;arg=v;continue}
      const [x,y]=pos;
      let el;
      if(kind==='GB'||kind==='GC'){
        const thick=mm(arg[kind==='GB'?2:1]),w=Math.max(thick,mm(arg[0])),h=kind==='GB'?Math.max(thick,mm(arg[1])):w;
        need(thick>0&&w>=.3&&h>=.3,'Borda fina demais. Use pelo menos 0,3 mm.');
        const fill=thick*2>=Math.min(w,h);
        el=E.item(kind==='GC'?'circle':'box',x,y,w,h,{fill,stroke:E.clamp(thick,.2,5)});
      }else{
        need(field!==null&&kind,'Para texto, informe ^A0N e ^FD. Para Code 128, use ^BCN sem legenda.');
        need(field.length<=160);
        if(kind==='BC'){
          need(/^[\x20-\x7e]+$/.test(field)&&!field.includes('>'),'Use Code 128 simples, sem sequências de controle.');
          const modules=window.encodeSymbol('barcode',field).bits.reduce((a,b)=>a+b,0)+20;
          el=E.item('barcode',x,y,E.round(mm(modules*unit)+.1),mm(arg[1]),{fixed:true,text:field});
        }else{
          const size=mm(arg[1]);
          need(size>=1&&size<=40,'Use uma fonte entre 1 e 40 mm.');
          const ctx=document.createElement('canvas').getContext('2d');
          ctx.font='bold '+arg[1]+'px Arial';
          const w=E.round(Math.min(m.w-x,mm(ctx.measureText(field).width)+1.5));
          el=E.item('text',x,y,w,E.round(size*1.25),{text:field,size});
        }
      }
      need(el.w>=.3&&el.h>=.3&&x+el.w<=m.w+.0001&&y+el.h<=m.h-E.margin+.0001,
        'O item '+(m.items.length+1)+' ultrapassa a área útil. Confira as dimensões e os 5 mm reservados no rodapé.');
      m.items.push(el);pos=null;kind='';field=null;
    }
    need(!pos&&!comment&&m.items.length,'Etiqueta vazia ou sem ^FS no final do item.');
    return E.parse(JSON.stringify(m));
  }
  function mount(open){
    const dialog=$('zplEditor'),source=$('zplInput'),result=$('zplReport');
    let model;
    function reset(){
      model=null;$('zplAccept').disabled=true;$('zplCanvas').hidden=true;result.textContent='';
    }
    function review(){
      reset();
      try{
        const m=parse(source.value,+$('zplDpi').value,+$('zplWidth').value,+$('zplHeight').value);
        const canvas=$('zplCanvas'),warnings=LabelEngine.render(canvas,m,{},false);
        canvas.hidden=false;
        result.textContent=m.items.length+' elementos · '+m.w+' × '+m.h+' mm. '+
          (warnings.length?'Ajuste no Designer: '+warnings[0].msg+'.':'Confira a prévia e o tamanho das letras.');
        model=m;$('zplAccept').disabled=false;
      }catch(err){result.textContent=err.message}
    }
    $('zplOpen').onclick=()=>{dialog.showModal();source.focus()};
    $('zplExample').onclick=()=>{if(source.value.trim()&&!confirm('Substituir o código digitado pelo exemplo?'))return;source.value=sample;$('zplDpi').value='203';review()};
    $('zplFile').onchange=async e=>{
      const f=e.target.files[0];e.target.value='';if(!f)return;
      reset();
      try{
        if(f.size>65536)throw Error('O arquivo excede 64 KB.');
        const s=new TextDecoder('utf-8',{fatal:true}).decode(await f.arrayBuffer());
        if(dialog.open){source.value=s;review()}
      }catch{result.textContent='Escolha um arquivo de texto UTF-8 com até 64 KB.'}
    };
    $('zplBrowse').onclick=()=>$('zplFile').click();
    dialog.oninput=reset;$('zplReview').onclick=review;
    $('zplAccept').onclick=()=>{if(model&&open(model))dialog.close()};
    dialog.onclose=()=>{reset();source.value='';$('zplCanvas').width=1};
  }
  return {parse,mount,sample};
})();
