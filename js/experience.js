// Ajuda e navegação. Nenhuma etapa do tutorial altera o formulário ou inicia uma impressão.
window.OperatorUI=(()=>{
  'use strict';
  const $=id=>document.getElementById(id), one=q=>document.querySelector(q);
  const seen=HemoStore.keys.tour;
  const topics={
    'grp-receptor':['Identificação do receptor','Copie os dados do documento de origem. No hospital, digite o nome livremente. Confira o nome completo e os números, inclusive os zeros à esquerda.'],
    'grp-bolsa':['Número da bolsa','Selecione o campo do número antes de usar o leitor USB. Você também pode digitar o código. Compare o valor mostrado com o documento de origem.'],
    'grp-resultados':['Resultados','Transcreva somente resultados já registrados. Um destaque chama atenção para o valor escolhido. O HemoLabel não avalia compatibilidade nem autoriza a liberação.'],
    'grp-liberacao':['Identificação dos responsáveis','Preencha conforme o registro oficial do setor. Quem realizou os testes e quem liberou podem ser pessoas diferentes. O botão ao lado da lista abre o cadastro local. A 4.7 não autentica a autoria.'],
    extraLegend:['Campos do modelo','Passe pelas abas disponíveis e preencha os campos marcados com *. Alguns itens podem aparecer de acordo com o que você escolher. Use Conferir campos para localizar pendências.'],
    view:['Conferir a etiqueta','Escolha o modelo antes de preencher. Use + e − para ajustar o zoom e clique no percentual para voltar a 100%. A seta gira só a prévia. Para mudar a saída no rolo, ajuste a posição no Designer.'],
    print:['Antes de imprimir','Confira fila, rolo, resolução e cópias. Para localizar uma impressora, abra o QZ Tray e acesse Administração → Impressora. Se o papel não sair, confira a fila antes de repetir.'],
    hub:['Organizar os modelos','Para criar uma etiqueta, abra Formulários ou o Designer. Depois, clique em Novo setor, marque os modelos e salve. Só modelos publicados aparecem na seleção do operador. Você também pode importar um arquivo de setor.'],
    prefs:['Padrões e Designer','O hospital padrão é apenas um valor inicial. O operador pode editá-lo. Salve as configurações antes de abrir o Designer para criar ou publicar uma etiqueta.'],
    fields:['Campos originais','Os nomes alterados aqui valem para a tela. Alguns campos são obrigatórios nos modelos originais. Para abas e regras próprias, abra Formulários.'],
    sectors:['Criar um formulário','Escolha Novo formulário, monte as abas e salve o desenho. Teste antes de publicar. Em Aparência, você pode escolher o nome, as cores e o logotipo do setor.'],
    appearance:['Aparência da tela','Escolha o setor, confira a prévia e clique em Salvar aparência antes de mudar de setor. Uma identidade de setor aparece em todos os seus modelos. Para desfazer, use Usar aparência original e salve novamente.'],
    queues:['Escolher a impressora','Abra o QZ Tray, clique em Localizar impressoras e escolha a fila. Use Definir como padrão. Verificar conexão testa o acesso sem gastar etiquetas.'],
    training:['Treinamento por aba','O treino usa dados temporários. Pratique com exemplos ou copie modelos para testar sem alterar as séries oficiais. Para encerrar, salve os desenhos desejados em arquivos individuais e volte à produção.'],
    maintenance:['Verificar o computador','Confira as pendências. Baixe o backup completo e abra o arquivo em Conferir backup. A conferência não substitui os dados. Para mudar de PC, termine os lotes e preserve a pasta de origem.'],
    backup:['Guardar uma cópia','Finalize lotes pendentes. Clique em Baixar backup completo e guarde o arquivo em local autorizado. Para importar, use Restaurar ou migrar e confira o resumo. Os desenhos voltam como rascunhos.'],
    access:['Acesso neste navegador','O modo simplificado reduz os comandos na tela. A senha local protege a Administração e o cadastro de responsáveis. Ela não identifica quem emite a etiqueta. Guarde a senha com a equipe autorizada.']
  };
  function tip(key){
    const [name,body]=topics[key==='admin'?one('#printer .pane:not([hidden])').id:key]||topics.extraLegend;
    $('tipTitle').textContent=name;$('tipText').textContent=body;
    $('tipBox').showModal();
  }
  let report,issue;
  function progress(){
    if(!report)return;
    const all=Array.from($('form').querySelectorAll(':is(input,select):required:enabled'));
    const n=all.filter(c=>c.value.trim()).length;
    $('completion').hidden=!all.length;
    $('fieldMeter').max=all.length||1;$('fieldMeter').value=n;
    $('countFields').textContent=all.length===1?(n?'Campo obrigatório preenchido':'1 campo obrigatório pendente'):
      n+' de '+all.length+' obrigatórios preenchidos';
    if(issue&&(issue.disabled||!issue.isConnected||issue.validity.valid&&(!issue.required||issue.value.trim()))){
      issue.removeAttribute('aria-invalid');
      if($('status').textContent===issue.dataset.issue)$('status').textContent='';
      issue=null;
    }
  }
  function invalid(el,explanation){
    if(!el)return;
    issue?.removeAttribute('aria-invalid');issue=el;
    const label=el.labels[0]?.textContent.replace('*','').trim()||'campo';
    const text=explanation||(el.value.trim()?'Confira “'+label+'”. '+(el.title||'Revise o formato do valor.'):'Preencha “'+label+'” para continuar.');
    el.setAttribute('aria-invalid','true');el.dataset.issue=text;report(text,true);
    el.scrollIntoView({block:'center'});
  }
  function installTour(){
    const steps=[
      ['#viewer .tabs','Escolha o modelo','Comece por aqui. Escolha o setor, quando disponível, ou abra Meus modelos, se houver etiquetas publicadas. Trocar depois pode limpar o preenchimento.'],
      ['article .title','Preencha os dados','Os campos com * são obrigatórios. A barra mostra quantos foram preenchidos. Use a interrogação ao lado de cada seção para ver uma dica.'],
      ['#stage','Confira a prévia','Compare os textos com o registro de origem. Use + para ampliar. O botão de girar muda apenas o que aparece na tela.'],
      ['.actions','Confira antes de imprimir','Confira os campos, a fila e as cópias. Quando estiver pronto, use Imprimir na Zebra e leia a confirmação. Concluir este tutorial não imprime nada.']
    ];
    let index,target,top;
    const box=$('walk');
    function dismiss(){
      $('welcome').hidden=true;
      try{HemoStore.put(seen,'1')}catch{}
    }
    try{$('welcome').hidden=HemoStore.get(seen)==='1'}catch{$('welcome').hidden=false}
    function step(i){
      target?.classList.remove('spot');
      index=i;const [selector,heading,copy]=steps[i];
      target=i===0&&!$('unitPicker').hidden?$('unitPicker'):one(selector);target.classList.add('spot');
      box.classList.toggle('walkRight',i===1);
      box.classList.toggle('walkLast',i===steps.length-1);
      $('walkTitle').textContent=heading;
      $('walkStep').textContent='Passo '+(i+1)+' de '+steps.length;
      $('walkText').textContent=copy;
      $('walkBack').disabled=i===0;
      $('walkNext').textContent=i===steps.length-1?'Concluir':'Próximo';
      $('walkTrack').style.setProperty('--percent',(100*(i+1)/steps.length)+'%');
      if(!box.open)box.showModal();
      $('walkTitle').tabIndex=-1;$('walkTitle').focus({preventScroll:true});
      target.scrollIntoView({block:innerWidth>900?'center':i===steps.length-1?'end':'start'});
    }
    function start(){
      if($('help').open)$('help').close();
      top=scrollY;step(0);
    }
    $('startTour').onclick=$('replay').onclick=start;
    $('dismissTour').onclick=()=>{dismiss();one('[data-open=help]').focus()};
    $('walkBack').onclick=()=>step(index-1);
    $('walkStop').onclick=()=>box.close();
    $('walkNext').onclick=()=>index<steps.length-1?step(index+1):box.close();
    box.addEventListener('close',()=>{
      target?.classList.remove('spot');dismiss();
      one('[data-open=help]').focus({preventScroll:true});window.scrollTo(0,top);
    });
  }
  function focusMode(){
    const root=document.documentElement,btn=$('focusMode');
    function view(on){
      document.body.classList.toggle('focusView',on);
      const title=on?'Sair da tela cheia':'Tela cheia do operador';
      btn.title=title;btn.setAttribute('aria-label',title);btn.setAttribute('aria-pressed',on);
      btn.querySelector('span').textContent=on?'Sair da tela cheia':'Tela cheia';
    }
    document.addEventListener('fullscreenchange',()=>view(document.fullscreenElement===root));
    btn.onclick=async()=>{
      if(document.fullscreenElement===root){
        try{await document.exitFullscreen()}catch{report('Use Esc para sair da tela cheia.',true)}
      }else if(document.body.classList.contains('focusView'))view(false);
      else{
        try{await root.requestFullscreen()}
        catch{view(true);report('O navegador não permitiu tela cheia. Área ampliada nesta aba. Use Esc para sair.')}
      }
    };
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&!one('dialog[open]')&&!document.fullscreenElement&&!$('viewer').classList.contains('expanded'))view(false);
    },true);
  }
  function mount(status){
    report=status;
    for(const legend of document.querySelectorAll('#form legend')){
      // O título de um modelo personalizado é refeito ao trocar de seleção.
      const button=one('[data-tip=view]').cloneNode(true);
      button.dataset.tip=legend.id;button.type='button';
      button.setAttribute('aria-label','Ajuda sobre '+topics[legend.id][0]);
      legend.after(button);
    }
    document.querySelectorAll('[data-tip]').forEach(button=>{
      button.title=button.getAttribute('aria-label')||button.textContent.trim();
      button.onclick=()=>tip(button.dataset.tip);
    });
    $('tipDone').onclick=()=>$('tipBox').close();
    document.addEventListener('keydown',e=>{
      if(e.key!=='F1'||e.altKey||e.ctrlKey||e.metaKey)return;
      if(one('dialog[open]:not(#printer)'))return;
      e.preventDefault();
      const key=e.target.closest('#form fieldset')?.querySelector('legend')?.id;
      tip($('printer').open?'admin':key||(e.target.closest('.options,.actions,.printerBar,.batchTools')?'print':
        e.target.closest('#viewer')?'view':'extraLegend'));
    });
    const toast=$('status');
    toast.setAttribute('aria-keyshortcuts','Enter Space');
    $('qty').addEventListener('input',()=>{
      if(toast.textContent==='Informe de 1 a 100 cópias, sem casas decimais.'&&$('qty').value&&$('qty').validity.valid)toast.textContent='';
    });
    toast.title='Clique ou pressione Enter para dispensar o aviso';
    toast.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();toast.click()}};
    new MutationObserver(()=>{toast.tabIndex=toast.textContent?0:-1}).observe(toast,{childList:true});
    installTour();focusMode();
  }
  return {mount,progress,invalid};
})();
