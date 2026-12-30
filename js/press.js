// Saída física, perfis e provas locais. Não altera os modelos publicados.
const Press=(()=>{
  'use strict';
  const $=id=>document.getElementById(id), key=HemoStore.keys.profiles, links=HemoStore.keys.links;
  const check=(ok,msg='Confira os valores do perfil.')=>{if(!ok)throw Error(msg)};
  const range=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b;
  const validString=s=>typeof s==='string'&&s.trim()&&s.length<=255&&!/[\x00-\x1f]/.test(s);
  function sanitize(data){
    const {active,list}=data;
    check(Array.isArray(list)&&list.length<=100&&new Set(list.map(p=>p.name)).size===list.length);
    check(active===''||list.some(p=>p.name===active));
    for(const p of list){
      check(validString(p.name)&&validString(p.queue)&&[203,300].includes(p.dpi)&&['ZT230','ZT231','ZPL'].includes(p.device));
      check(range(p.w,20,200)&&range(p.h,15,300)&&range(p.x,-10,10)&&range(p.y,-10,10));
      check(['gap','mark','continuous'].includes(p.media)&&['direct','ribbon'].includes(p.method));
      check(p.speed===0||Number.isInteger(p.speed)&&range(p.speed,2,6));
      check(Number.isInteger(p.dark)&&range(p.dark,-10,10)&&typeof p.approved==='boolean');
      const max=p.device==='ZT230'?(p.dpi===203?108:105.7):p.device==='ZT231'?104:200;
      check(p.w<=max,'Largura útil máxima para este perfil • '+max+' mm.');
      check(active!==p.name||p.approved,'Confira a amostra antes de ativar o perfil.');
    }
    return {list,active};
  }
  function validLinks(v){
    check(Array.isArray(v)&&v.length<=60&&v.every(e=>/^[0-9a-f]{64}$/.test(e.id)&&Array.isArray(e.cols)&&e.cols.length<=100&&e.cols.every(i=>Number.isInteger(i)&&i>=-1&&i<100)),'Vínculos inválidos.');
    return v.map(({id,cols})=>({id,cols}));
  }
  const getLinks=()=>validLinks(JSON.parse(HemoStore.get(links)||'[]'));
  const read=()=>sanitize(JSON.parse(HemoStore.get(key)||'{"active":"","list":[]}'));
  const current=()=>{const s=read();return s.list.find(p=>p.name===s.active)||null};
  const px=(m,d)=>Math.round(m*d/25.4);
  const geometry=(m,mode,dpi)=>m?LabelEngine.output(m):mode==='dual'?
    {w:960*25.4/dpi,h:640*25.4/dpi,angle:90,dual:true}:{w:102,h:85,angle:0};
  function checkProfile(p,g,dpi,queue){
    if(!p)return;
    check(p.dpi===dpi,'O perfil exige '+p.dpi+' DPI. Confira a cabeça de impressão e o modelo.');
    if(queue!==undefined)check(p.queue===queue,'O perfil está ligado à fila “'+p.queue+'”. Selecione a fila correta ou desative o perfil.');
    if(g.dual){
      check(dpi===203&&p.w===80&&p.h===120,'Segmento + Bolsa exige o perfil de referência 80 × 120 mm a 203 DPI. Confira a amostra.');
    }else check(Math.abs(g.w-p.w)<.05&&Math.abs(g.h-p.h)<.05,'A saída mede '+g.w+' × '+g.h+' mm. Confira o giro e o rolo do perfil.');
  }
  function tune(z,p){
    if(HemoStore.practice)return Lab.mark(z);
    if(!p||(!p.speed&&!p.dark))return z;
    return z.replace('^XA','^XA\n'+(p.speed?'^PR'+p.speed+'\n':'')+(p.dark?'^MD'+p.dark+'\n':''));
  }
  function native(z,p){
    if(!p||(!p.x&&!p.y))return z;
    const w=+z.match(/\^PW(\d+)/)[1],h=+z.match(/\^LL(\d+)/)[1];
    return z.replace(/\^FO(\d+),(\d+)(?=\^)/g,(full,x,y,idx)=>{
      const a=+x+px(p.x,p.dpi),b=+y+px(p.y,p.dpi);
      const box=z.slice(idx+full.length,idx+full.length+24).match(/^\^GB(\d+),(\d+)/);
      check(a>=0&&b>=0&&a+(+box?.[1]||1)<=w&&b+(+box?.[2]||1)<=h,'O deslocamento ultrapassa a etiqueta. Reduza o ajuste X ou Y.');
      return '^FO'+a+','+b;
    });
  }
  function shift(c,p){
    if(!p||(!p.x&&!p.y))return c;
    const dx=px(p.x,p.dpi),dy=px(p.y,p.dpi),{width:w,height:h}=c,ctx=c.getContext('2d');
    const image=ctx.getImageData(0,0,w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      if(image.data[4*(y*w+x)]<128&&(x+dx<0||x+dx>=w||y+dy<0||y+dy>=h))
        throw Error('O deslocamento cortaria o desenho. Reduza X ou Y.');
    }
    ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.putImageData(image,dx,dy);
    return c;
  }
  function download(blob,name){
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),20000);
  }
  async function raster(svg){
    const image=new Image();
    image.src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}));
    try{
      await image.decode();
      const c=document.createElement('canvas');c.width=+svg.getAttribute('width');c.height=+svg.getAttribute('height');
      const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(image,0,0);return c;
    }finally{URL.revokeObjectURL(image.src)}
  }
  function stamp(src,dpi){
    const c=document.createElement('canvas');c.width=src.width;c.height=src.height;
    const ctx=c.getContext('2d');ctx.drawImage(src,0,0);
    ctx.translate(c.width/2,c.height/2);ctx.rotate(-Math.atan2(c.height,c.width));
    const size=Math.min(px(6,dpi),c.height/5);
    ctx.fillStyle='#ffffffc9';ctx.fillRect(-c.width/2,-size*.73,c.width,size*1.46);
    ctx.fillStyle='#b31433';ctx.font='bold '+size+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(HemoStore.practice?'TREINAMENTO • SEM VALIDADE':'TESTE • SEM VALIDADE',0,0,c.width*.94);
    return c;
  }
  async function proof(type,images,g,dpi){
    const doc=type==='pdf'?await PDFLib.PDFDocument.create():null;
    const name=(HemoStore.practice?'TREINAMENTO_':'')+'Prova_'+(+g.w.toFixed(2))+'x'+(+g.h.toFixed(2))+'mm_'+dpi+'dpi.';
    for(const get of images){
      const c=stamp(await get(),dpi);
      const png=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
      check(png,'Falha ao gerar a prova.');
      if(!doc){download(png,name+'png');return}
      const width=g.w*72/25.4,height=g.h*72/25.4;
      doc.addPage([width,height]).drawImage(await doc.embedPng(await png.arrayBuffer()),{width,height});
    }
    download(new Blob([await doc.save()],{type:'application/pdf'}),name+'pdf');
  }
  function chart(p){
    const c=document.createElement('canvas'),dot=v=>px(v,p.dpi);
    c.width=dot(p.w);c.height=dot(p.h);
    const ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);
    ctx.strokeStyle=ctx.fillStyle='black';ctx.lineWidth=Math.max(1,dot(.22));
    const space=Math.min(4,p.w/8,p.h/8),a=dot(space),w=c.width-2*a,h=c.height-2*a;
    ctx.strokeRect(a,a,w,h);ctx.textAlign='center';ctx.font='bold '+dot(2.6)+'px Arial';
    ctx.fillText('TESTE • SEM VALIDADE',c.width/2,a+dot(3.5),w-6);
    ctx.fillText('↓ AVANÇO ↓',c.width/2,c.height-a-dot(.8),w-6);
    if(p.w>=60&&p.h>=26){
      const x=Math.round((c.width-dot(50))/2),y=a+dot(6);
      ctx.fillRect(x,y,dot(50),dot(.3));ctx.fillText('50 mm',c.width/2,y+dot(3.6));
    }
    if(p.w>=60&&p.h>=46){
      ctx.strokeRect(a+dot(2),a+dot(12),dot(20),dot(20));
      ctx.fillText('20 mm',a+dot(12),a+dot(23));
      const bar=document.createElement('canvas');
      bar.width=Math.min(w-dot(27),dot(31));bar.height=dot(12);
      LabelMedia.drawCode(bar.getContext('2d'),'barcode','TESTE',bar.width,bar.height);
      if(bar.width<=w-dot(26)&&bar.height<=dot(20)){
        ctx.drawImage(bar,a+dot(24),a+dot(13));ctx.fillText('TESTE',a+dot(24)+bar.width/2,a+dot(30));
      }
    }
    const img=ctx.getImageData(0,0,c.width,c.height);
    for(let i=0;i<img.data.length;i+=4)img.data[i]=img.data[i+1]=img.data[i+2]=img.data[i]<150?0:255;
    ctx.putImageData(img,0,0);return shift(c,p);
  }
  function setup(app){
    const dlg=$('pressProfiles'),fields=['name','queue','device','dpi','w','h','x','y','media','method','speed','dark'];
    let snapshot;
    function status(msg,error=false){$('pressMsg').textContent=msg;$('pressMsg').classList.toggle('bad',error)}
    const report=fn=>async()=>{try{status('');await fn()}catch(e){status(e.message,true)}};
    function changed(){
      $('prApproved').checked=false;
      $('prChart').replaceChildren();
    }
    function load(name){
      const state=read();snapshot=JSON.stringify(state);
      $('prPick').replaceChildren(new Option('Novo perfil',''),...state.list.map(p=>new Option(p.name+(state.active===p.name?' • em uso':''),p.name)));
      const p=state.list.find(p=>p.name===name);
      $('prPick').value=p?.name||'';
      const g=geometry(app.pub.active,$('model').value,+$('dpi').value);
      const defaults={name:'',queue:app.queue(),device:'ZT230',dpi:+$('dpi').value,w:g.dual?80:g.w,h:g.dual?120:g.h,x:0,y:0,method:'direct',media:'gap',speed:0,dark:0};
      for(const f of fields)$('pr_'+f).value=(p||defaults)[f];
      changed();$('prApproved').checked=!!p?.approved;
      $('prDrop').disabled=!p;$('prOff').disabled=!state.active;
      status(state.active?'Em uso • '+state.active:'Sem perfil ativo. Os padrões do modelo estão em uso.');
    }
    function parse(){
      const p={approved:$('prApproved').checked};
      for(const f of fields){
        const el=$('pr_'+f);
        check(el.reportValidity(),'Preencha os campos obrigatórios.');
        p[f]=['w','h','x','y','dpi','speed','dark'].includes(f)?Number(el.value):el.value.trim();
      }
      sanitize({list:[p],active:''});return p;
    }
    function store(action){
      const state=read(),old=$('prPick').value;
      check(!HemoStore.get(HemoStore.keys.batch)||!state.active||state.active!==old||action==='use','Há um lote pendente. Mantenha ou reative o perfil original para retomar.');
      check(snapshot===JSON.stringify(state)&&app.ready(),'Os ajustes mudaram em outra aba. Reabra o sistema.');
      const edit=action==='save'||action==='use';
      let name=old;
      if(action==='off')state.active='';
      else{
        const index=state.list.findIndex(p=>p.name===old);
        if(action==='drop'&&!confirm('Excluir o perfil “'+old+'”?'))return;
        if(index>=0)state.list.splice(index,1);
        if(state.active===old)state.active='';
        if(edit){
          const p=parse();name=p.name;
          check(!state.list.some(a=>a.name===name),'Já existe um perfil com esse nome.');
          if(action==='use'){
            if(HemoStore.get(HemoStore.keys.batch)&&read().active===old&&old)
              check(JSON.stringify(read().list.find(s=>s.name===old))===JSON.stringify(p),'Mantenha o perfil original até encerrar o lote.');
            check(p.queue===app.queue(),'Selecione esta mesma fila em Administração → Impressora primeiro.');
            check(p.approved,'Imprima uma amostra e marque a conferência.');
            if((p.speed||p.dark)&&!confirm('Velocidade e intensidade podem afetar outros trabalhos. Confira os ajustes anteriores na Zebra. Ativar?'))return;
            state.active=p.name;
          }
          state.list.push(p);
        }
      }
      HemoStore.put(key,JSON.stringify(sanitize(state)));load(name);app.refresh();summary();
      status(action==='use'?'Perfil ativado. Confira a prévia.':state.active?'Em uso • '+state.active:'Salvo. Nenhum perfil ativo.');
    }
    function summary(){
      try{const p=current();$('pressSummary').textContent=p?p.name+' · '+p.w+' × '+p.h+' mm · '+p.dpi+' DPI':'Configurar perfis de impressão'}
      catch{$('pressSummary').textContent='Revisar perfis'}
    }
    $('editProfiles').onclick=report(()=>{dlg.showModal();load(read().active)});
    $('pressSummary').onclick=()=>HemoWorkspace.authorize(()=>{$('editProfiles').click()});
    $('prPick').onchange=()=>load($('prPick').value);
    fields.forEach(f=>$('pr_'+f).oninput=changed);
    for(const a of ['save','drop','use','off'])$('pr'+a[0].toUpperCase()+a.slice(1)).onclick=report(()=>store(a));
    $('prShow').onclick=report(()=>{$('prChart').replaceChildren(chart(parse()));status('Confira o sentido de avanço. Meça as marcas no papel.')});
    $('prTest').onclick=report(async()=>{
      const p=parse(),c=chart(p);
      $('prChart').replaceChildren(c);
      const q=await app.find();
      check(q===p.queue&&app.queue()===q&&JSON.stringify(parse())===JSON.stringify(p),'Selecione a fila correta e confira os ajustes.');
      if(!confirm('Imprimir uma amostra de calibração em '+q+'?\n'+p.w+' × '+p.h+' mm · '+p.dpi+' DPI'+(p.speed||p.dark?'\nOs ajustes podem permanecer na Zebra.':'')))return;
      await Lab.send(qz.configs.create(q,{forceRaw:true,jobName:'HemoLabel - TESTE'}),[tune(LabelEngine.zpl(c,1),p)]);
      status('Teste enviado. Confira a saída física antes de ativar.');
    });
    summary();
    addEventListener('storage',e=>{if(e.key===key||!e.key){summary();app.refresh()}});
  }
  return {key,links,read,getLinks,validLinks,sanitize,setup,check,current,geometry,checkProfile,shift,native,tune,download,proof,raster};
})();
