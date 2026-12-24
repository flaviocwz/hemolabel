// Apenas leitura de dados locais. Dados não confiáveis são tratados como texto.
const Sheets=(()=>{
  'use strict';
  const {check}=Press,limit=500;
  const normal=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
  async function hash(v){
    const bytes=v instanceof ArrayBuffer?v:new TextEncoder().encode(JSON.stringify(v));
    return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
  }
  function template(fields){
    const book=XLSX.utils.book_new(),titles=fields.map(f=>f.title);
    const sheet=XLSX.utils.aoa_to_sheet([titles]);
    sheet['!cols']=titles.map(t=>({wch:Math.max(18,t.length+5)}));
    for(let r=1;r<=limit;r++)for(let c=0;c<fields.length;c++){
      sheet[XLSX.utils.encode_cell({r,c})]={t:'s',v:'',z:'@'};
    }
    sheet['!ref']=XLSX.utils.encode_range({s:{r:0,c:0},e:{r:limit,c:fields.length-1}});
    XLSX.utils.book_append_sheet(book,sheet,'Etiquetas');
    Press.download(new Blob([XLSX.write(book,{type:'array',bookType:'xlsx',compression:true})]),'Modelo_HemoLabel.xlsx');
  }
  function guardZip(buf){
    const d=new DataView(buf);
    check(d.getUint32(0,true)===0x04034b50,'Use um arquivo XLSX sem senha.');
    let i=buf.byteLength-22;
    while(i>=0&&d.getUint32(i,true)!==0x06054b50)i--;
    check(i>=0,'Arquivo Excel incompleto.');
    const count=d.getUint16(i+10,true);
    let total=0,k=d.getUint32(i+16,true);
    check(count<1000,'A pasta de trabalho é muito grande.');
    for(let n=0;n<count;n++){
      check(d.getUint32(k,true)===0x02014b50,'Arquivo Excel incompleto.');
      total+=d.getUint32(k+24,true);
      check(total<=24*1024*1024,'Reduza a planilha ou use CSV.');
      k+=46+d.getUint16(k+28,true)+d.getUint16(k+30,true)+d.getUint16(k+32,true);
    }
  }
  function open(file,bytes,encoding){
    if(/\.csv$/i.test(file.name)){
      let raw;
      try{raw=new TextDecoder(encoding,{fatal:true}).decode(bytes)}
      catch{throw Error('Confira a codificação. Tente Windows • ANSI.')}
      const data=Papa.parse(raw,{delimitersToGuess:[';',',','\t'],skipEmptyLines:false,preview:limit+3});
      const err=data.errors.find(e=>e.code!=='UndetectableDelimiter');
      check(!err,'CSV inválido. Confira as aspas e colunas na linha '+((err?.row||0)+1)+'.');
      check(!data.meta.truncated,'Use até 500 linhas por arquivo.');
      const rows=data.data;
      check(rows.length>1&&rows[0].length<=100,'Confira o cabeçalho e as linhas do CSV.');
      return {names:['CSV'],note:encoding+' · separador “'+(data.meta.delimiter==='\t'?'tabulação':data.meta.delimiter)+'”',
        read:()=>rows.map((r,i)=>({line:i+1,cells:r.map(v=>({t:'s',v}))}))};
    }
    check(/\.xlsx$/i.test(file.name),'Selecione um CSV ou XLSX.');
    guardZip(bytes);
    const book=XLSX.read(bytes,{type:'array',cellStyles:true,cellNF:true,cellHTML:false,bookVBA:true,cellFormula:true,sheetRows:limit+2});
    check(!book.vbaraw,'Remova as macros antes de abrir a planilha.');
    const names=book.SheetNames.filter((s,i)=>!book.Workbook?.Sheets?.[i]?.Hidden);
    check(names.length,'Escolha uma pasta com aba visível.');
    const era=!!book.Workbook?.WBProps?.date1904;
    return {names,note:'Excel · datas de '+(era?'1904':'1900')+' · somente abas visíveis',era,
      read(name){
        const sheet=book.Sheets[name];
        check(names.includes(name)&&sheet?.['!ref'],'Aba vazia ou indisponível.');
        const range=XLSX.utils.decode_range(sheet['!fullref']||sheet['!ref']);
        check(range.e.r<=limit&&range.e.c<100,'Use no máximo 500 linhas de dados e 100 colunas. Remova linhas formatadas em excesso.');
        check(!sheet['!merges']?.length,'Desfaça as células mescladas.');
        check(!sheet['!cols']?.some(c=>c?.hidden),'Reexiba ou remova as colunas ocultas.');
        return Array.from({length:range.e.r+1},(_,r)=>({line:r+1,hidden:sheet['!rows']?.[r]?.hidden,
          cells:Array.from({length:range.e.c+1},(_,c)=>sheet[XLSX.utils.encode_cell({r,c})]||{v:''})}));
      }};
  }
  const cellError=c=>c?.f||c?.F?'Substitua as fórmulas por valores.':c?.t==='e'?'Corrija o erro do Excel.':c?.l?'Remova o hiperlink.':'';
  function table(book,name){
    const [head,...rest]=book.read(name);
    check(head&&!head.hidden&&head.cells.length&&!head.cells.some(cellError),'Confira o cabeçalho na primeira linha. Use só títulos de texto.');
    const titles=head.cells.map(c=>String(c.v??'').trim());
    check(titles.every(t=>t&&t.length<=160)&&new Set(titles.map(t=>t.toLowerCase())).size===titles.length,'Preencha títulos distintos em todas as colunas.');
    const rows=rest.filter(r=>r.cells.some(c=>String(c?.v??'').trim()||cellError(c)));
    check(rows.length&&rows.length<=limit&&rows.at(-1).line<=limit+1,'Use de 1 a 500 linhas de dados por arquivo.');
    return {titles,rows,blank:rest.length-rows.length};
  }
  function value(c,f,era){
    const t=f.type,name=f.title+' • ';
    let v=String(c?.v??'').trim();
    if(!v)return '';
    if(f.id==='record')check(/^[A-Za-z0-9./_-]+$/.test(v),name+'use letras, números, ponto, hífen, barra ou sublinhado.');
    check(!/[\x00-\x1f]/.test(v)&&v.length<=Math.min(f.max||160,160),name+'revise o tamanho ou as quebras de linha.');
    if(t==='date'||t==='time'){
      if(c.t==='n'){
        const d=XLSX.SSF.parse_date_code(c.v,{date1904:era});
        const pad=n=>String(n).padStart(2,'0');
        check(d&&!(c.v===60&&!era),name+'data ou hora inválida.');
        if(t==='date'){
          check(Number.isInteger(c.v),name+'separe a hora da data.');
          v=d.y+'-'+pad(d.m)+'-'+pad(d.d);
        }else{
          check(c.v>=0&&c.v<1&&!d.S&&d.u<.01,name+'use apenas horas e minutos.');
          v=pad(d.H)+':'+pad(d.M);
        }
      }
      if(t==='date')v=v.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/,'$3-$2-$1');
      const el=document.createElement('input');el.type=t;el.value=v;
      check(el.value===v&&el.validity.valid&&(t!=='time'||/^\d\d:\d\d$/.test(v)),name+'use '+(t==='date'?'dd/mm/aaaa.':'hh:mm.'));
    }else if(t==='number'){
      v=v.replace(',','.');
      check(/^-?\d+(\.\d+)?$/.test(v)&&Math.abs(+v)<=Number.MAX_SAFE_INTEGER,name+'confira o número.');
    }else if(t!=='qty'){
      check(c.t!=='n',name+'use Texto no Excel e confira os zeros e dígitos na origem.');
      if(f.options?.length)check(f.options.includes(v),name+'escolha uma opção cadastrada.');
    }
    return v;
  }
  function fields(app){
    const model=app.pub.active;
    const native=model?.tabs?[]:app.ids.filter(id=>!document.getElementById(id).disabled).map(id=>{
      const el=document.getElementById(id);
      return {id,title:app.prefs().fields[id].title,required:el.required,type:el.type,options:el.options?[...el.options].map(o=>o.value):undefined,max:el.maxLength>0?el.maxLength:160};
    });
    const extra=(model?.fields||[]).filter(f=>document.getElementById(f.id)&&!model.rules?.[f.id]?.calc).map(f=>({...f,required:f.required||model.items.some(el=>LabelMedia.binding(el)&&LabelMedia.isCode(el)&&el.field===f.id)}));
    return [...native,...extra,{id:'$qty',title:'Cópias',type:'qty'}];
  }
  function decode(row,fields,mapping,ctx){
    check(!row.hidden,'Reexiba ou remova a linha oculta.');
    check(row.cells.length===ctx.titles.length,'Quantidade de colunas diferente do cabeçalho.');
    for(const cell of row.cells)check(!cellError(cell),cellError(cell));
    const data={};
    fields.forEach((f,i)=>{
      data[f.id]=mapping[i]<0?'':value(row.cells[mapping[i]],f,ctx.era);
    });
    const qty=mapping.at(-1)<0?1:Number(data.$qty);
    check(Number.isInteger(qty)&&qty>=1&&qty<=100&&/^\d+$/.test(data.$qty||'1'),'Use de 1 a 100 cópias inteiras.');
    delete data.$qty;
    const m=ctx.model,clean=m?.rules?FieldRules.compute(m,data,new Date(ctx.time),row.serial):{...data};
    for(const f of fields){
      if(f.id==='$qty')continue;
      const rule=clean[FieldRules.meta]?.[f.id];
      check(!rule?.error,f.title+' • '+rule?.error);
      check(!(rule?.required??f.required)||clean[f.id],'Preencha “'+f.title+'”.');
      if(!m?.rules&&m&&f.type==='date')clean[f.id]=data[f.id].replace(/^(\d{4})-(\d\d)-(\d\d)$/,'$3/$2/$1');
    }
    for(const state of Object.values(clean[FieldRules.meta]||{}))check(!state.error,state.error);
    return {data:clean,qty,raw:data};
  }
  return {hash,normal,template,open,table,fields,decode};
})();
