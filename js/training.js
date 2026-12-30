// Sessão temporária e marca obrigatória no ponto comum a todas as saídas de impressão.
window.Lab=(()=>{
  'use strict';
  const $=id=>document.getElementById(id),S=HemoStore,{practice,keys}=S;
  const markText='TREINAMENTO - SEM VALIDADE';
  let app;
  function mark(z){
    if(!practice)return z;
    const width=Number(z.match(/\^PW(\d+)/)?.[1]),height=Number(z.match(/\^LL(\d+)/)?.[1]);
    if(!(width>=96&&height>=90)||!z.startsWith('^XA')||!z.trimEnd().endsWith('^XZ')||z.split('^XA').length!==2||z.split('^XZ').length!==2)
      throw Error('Não foi possível marcar a saída de treinamento. Envio bloqueado.');
    // A faixa preta substitui o conteúdo sob a legenda. ^FR imprime a legenda em negativo.
    const dual=width===960&&height===640&&!z.includes('^GFA')&&z.includes('^FDCORTE AQUI');
    function band(center,vertical){
      const span=(vertical?height:width)-16;
      const size=Math.max(8,Math.min(38,Math.floor(span/19),Math.floor((vertical?width:height)/5)));
      const bar=size+12,start=Math.max(0,Math.round(center-bar/2));
      const [x,y,w,h]=vertical?[start,8,bar,span]:[8,start,span,bar];
      return '^FO'+x+','+y+'^GB'+w+','+h+','+bar+',B,0^FS\n'+
        '^FO'+(vertical?x+6:x)+','+(vertical?y:y+6)+'^A0'+(vertical?'R':'N')+','+size+','+Math.floor(size*.65)+
        '^FB'+span+',1,0,C,0^FR^FD'+markText+'^FS\n';
    }
    // O modelo duplo é separado após a impressão. Cada parte precisa da identificação.
    const bands=dual?band(303,true)+band(737,true):band(height/2,false);
    return z.replace('^XZ','^FXHEMOLABEL TREINAMENTO^FS\n'+bands+'^XZ');
  }
  // Pedir a confirmação antes da reserva de série ou da gravação de um lote pendente.
  function preparePrint(config,input){
    const data=[...input];
    if(practice){
      if(!data.length||data.some(z=>typeof z!=='string'||!z.startsWith('^XA')||
        z.split('^XA').slice(1).some(part=>!part.includes('^FR^FD'+markText+'^FS')||part.split('^XZ').length!==2)))
        throw Error('Treinamento sem marca. Envio bloqueado.');
      if(!confirm('TREINAMENTO • A impressora vai usar papel de verdade. As etiquetas sairão marcadas e devem ser descartadas após o teste. Enviar?'))
        return null;
    }
    return ()=>qz.print(config,data);
  }
  async function send(config,data){
    const dispatch=preparePrint(config,data);
    if(!dispatch)throw Error('Impressão de treinamento cancelada.');
    return dispatch();
  }
  function prepare(){
    $('labMsg').textContent='';
    $('labChoice').hidden=practice;
    $('labRunning').hidden=!practice;
    $('labStart').textContent=practice?'Encerrar treinamento':'Iniciar treinamento';
    if(!practice)$('labSample').checked=true;
  }
  function enter(){
    const seed={[keys.names]:['OPERADOR TESTE','EQUIPE TESTE']};
    if($('labCopy').checked){
      seed[keys.drafts]=HemoWorkspace.library();
      seed[keys.published]=app.pub.list();
      seed[keys.units]=HemoUnits.pack(HemoUnits.read());
    }else{
      const model=LabelLibrary.clean(LabelEngine.example());
      seed[keys.drafts]=[model];seed[keys.published]=[model];
    }
    return seed;
  }
  function mount(station,pane){
    app=station;
    $('labStart').onclick=()=>{
      if(!$('printer').open||$('training').hidden)return;
      try{
        if(S.get(keys.batch)!==null)throw Error('Há um lote em andamento. Conclua ou encerre o lote antes de trocar de ambiente.');
        const action=practice?'Encerrar o treino e descartar as alterações temporárias desta aba?':
          'Iniciar o treinamento nesta aba? O preenchimento aberto e os ajustes ainda não salvos serão perdidos.';
        if(!confirm(action+' A página será recarregada.'))return;
        S.switchMode(practice?null:enter());
      }catch(e){$('labMsg').textContent=e.name==='Error'?e.message:'Não foi possível preparar a sessão. Confira o espaço e as permissões do navegador.'}
    };
    if(!practice)return;
    document.title='TREINAMENTO · '+document.title;
    $('labBar').hidden=false;
    $('labReturn').onclick=()=>HemoWorkspace.authorize(app.openTraining);
    $('labDemo').onclick=()=>{
      if(app.pub.active){
        app.status('Para usar o exemplo rápido, escolha um dos três modelos originais. Nos demais, preencha os campos com dados de treino.',true);
        return;
      }
      if(app.ids.some(id=>$(id).value)&&!confirm('Substituir o preenchimento desta aba por um exemplo fictício?'))return;
      const values={patient:'EXEMPLO DE TREINAMENTO',institution:'HOSPITAL DE TESTE',bed:'A-01',record:'TESTE-01',bag:'000123456',
        sent:'2026-01-15',start:'10:00',end:'10:30',compat:'OPERADOR TESTE',release:'OPERADOR TESTE'};
      for(const id of app.ids){
        const field=$(id);
        if(field.disabled)continue;
        field.value=values[id]??[...field.options||[]].find(o=>o.value)?.value??'';
      }
      app.refresh();app.status('Exemplo fictício. Descarte todas as vias após o treinamento.');
    };
    for(const id of ['backupAll','restoreAll','goMaintenance','pcDownload','pcCheck','passwordForm']){
      $(id).hidden=true;
    }
    $('accessTitle').textContent='A senha só pode ser alterada em produção.';
    $('backupMsg').textContent='A restauração e o backup completo são exclusivos da produção.';
  }
  return Object.freeze({mark,send,preparePrint,mount,prepare});
})();
