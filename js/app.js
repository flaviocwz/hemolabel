/* ==========================================================================
   HEMOSE — Lógica da Aplicação
   Módulos: Estado, Validação, Pré-visualização, ZPL, Criptografia, QZ Tray
   ========================================================================== */

(function () {
  'use strict';

  // --------------------------------------------------------------------------
  // 1. ESTADO & SELETORES
  // --------------------------------------------------------------------------
  const IDS = [
    'patient', 'institution', 'bed', 'recabo', 'record',
    'bag', 'bagabo', 'pai', 'cross', 'sent',
    'compat', 'release', 'start', 'end'
  ];

  const REQUIRED = ['patient', 'institution', 'recabo', 'bag', 'bagabo', 'pai', 'cross', 'compat'];

  const $ = (id) => document.getElementById(id);
  const $$ = (sel) => document.querySelectorAll(sel);

  // Estado de status (toast)
  function setStatus(message, isError = false) {
    const el = $('status');
    if (!el) return;
    el.setAttribute('aria-live',isError?'assertive':'polite');
    el.textContent = message;
    el.classList.toggle('error', isError);
    el.classList.toggle('success', !isError);
    // O erro permanece disponível até a correção ou dispensa pelo operador.
    clearTimeout(setStatus.timer);
    if(!isError)setStatus.timer=setTimeout(()=>el.textContent='',9000);
  }

  // --------------------------------------------------------------------------
  // 2. CADASTRO E BACKUP DE RESPONSÁVEIS (localStorage)
  // --------------------------------------------------------------------------
  const workspace=window.HemoWorkspace;
  const COMPAT_STORAGE_KEY = HemoStore.keys.names;

  function getCompatNames() {
    try {
      const raw = HemoStore.get(COMPAT_STORAGE_KEY) || '[]';
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter(n => typeof n === 'string' && n.trim()) : [];
    } catch { return []; }
  }

  function saveCompatNames(names) {
    workspace.people(JSON.parse(HemoStore.get(COMPAT_STORAGE_KEY)??'[]'));
    HemoStore.put(COMPAT_STORAGE_KEY, JSON.stringify(workspace.people(names)));
  }

  function renderCompatNames(selected = '') {
    const sel = $('compat');
    const names = getCompatNames();
    sel.innerHTML = '<option value="">Selecione o responsável</option>';
    names.forEach(name => {
      const opt = document.createElement('option');
      opt.value = name;
      opt.textContent = name;
      sel.appendChild(opt);
    });
    if (selected && names.includes(selected)) sel.value = selected;
  }

  // Exportar backup (JSON portátil)
  $('exportCompat')?.addEventListener('click', () => {
    try {
      const names = getCompatNames();
      if (!names.length) { setStatus('Não há responsáveis cadastrados para exportar.', true); return; }
      const backup = {
        app: 'HEMOSE',
        type: 'compatibility-responsibles',
        version: 1,
        exportedAt: new Date().toISOString(),
        names
      };
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'HEMOSE_backup_responsaveis.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus(`Backup exportado com ${names.length} responsável(is). Guarde o arquivo em local autorizado.`);
    } catch { setStatus('Não foi possível exportar o cadastro. Verifique as permissões do navegador.', true); }
  });

  // Importar backup
  $('importCompat')?.addEventListener('click', () => $('compatBackupFile')?.click());

  $('compatBackupFile')?.addEventListener('change', async (ev) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const imported = Array.isArray(data) ? data :
        (data && data.app === 'HEMOSE' && data.type === 'compatibility-responsibles' && Array.isArray(data.names) ? data.names : null);
      if (!imported) throw new Error('Formato de backup não reconhecido.');
      const clean = imported.filter(n => typeof n === 'string' && n.trim()).map(n => n.trim());
      if (!clean.length) throw new Error('O arquivo não contém nomes válidos.');
      const merged = [...getCompatNames()];
      clean.forEach(name => {
        if (!merged.some(n => n.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))) merged.push(name);
      });
      merged.sort((a, b) => a.localeCompare(b, 'pt-BR'));
      saveCompatNames(merged);
      renderCompatNames($('compat').value);
      refresh();
      setStatus(`Importação concluída. ${clean.length} nome(s) lido(s); ${merged.length} responsável(is) disponível(is). Nomes existentes mantidos.`);
    } catch (e) { setStatus(`Não foi possível importar: ${e.message || 'arquivo inválido'}`, true); }
    finally { ev.target.value = ''; }
  });

  // Cadastrar novo responsável
  $('addCompat')?.addEventListener('click', () => {
    const name = $('newCompat')?.value?.trim();
    if (!name) { setStatus('Digite o nome do responsável antes de cadastrar.', true); $('newCompat')?.focus(); return; }
    const names = getCompatNames();
    if (names.some(n => n.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))) {
      renderCompatNames(names.find(n=>n.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')));
      $('newCompat').value = '';
      refresh();
      setStatus('Esse responsável já está cadastrado e foi selecionado.');
      return;
    }
    names.push(name);
    names.sort((a, b) => a.localeCompare(b, 'pt-BR'));
    try {
      saveCompatNames(names);
      renderCompatNames(names.find(n=>n.toLocaleLowerCase('pt-BR')===name.toLocaleLowerCase('pt-BR')));
      $('newCompat').value = '';
      refresh();
      setStatus('Responsável cadastrado e selecionado. O nome ficará disponível neste computador.');
    } catch { setStatus('Não foi possível salvar o cadastro neste navegador. Verifique as permissões de armazenamento.', true); }
  });

  // --------------------------------------------------------------------------
  // 3. REGRAS CONDICIONAIS (PAI / PROVA CRUZADA)
  // --------------------------------------------------------------------------
  const isPaiPositivo = (v) => String(v || '').trim().toLocaleLowerCase('pt-BR') === 'positiva';
  const isCrossIncompativel = (v) => String(v || '').trim().toLocaleLowerCase('pt-BR') === 'incompatível';

  function applyConditionalHighlights() {
    const paiHighlight = isPaiPositivo($('pai').value);
    const crossHighlight = isCrossIncompativel($('cross').value);

    // Inputs do formulário
    $('pai').classList.toggle('cond-pai-pos', paiHighlight);
    $('cross').classList.toggle('cond-cross-incomp', crossHighlight);

    return { paiHighlight, crossHighlight };
  }

  // --------------------------------------------------------------------------
  // 4. DADOS, VALIDAÇÃO & ATUALIZAÇÃO DA PRÉ-VISUALIZAÇÃO
  // --------------------------------------------------------------------------
  function collectValues() {
    const obj = {};
    IDS.forEach(id => { obj[id] = $(id).disabled ? '' : $(id).value.trim(); });
    return obj;
  }

  function validateForm() {
    if(pub.active?.tabs&&!pub.validateTabs())return false;
    if (!$('form')?.reportValidity()) {
      OperatorUI.invalid($('form').querySelector(':invalid:is(input,select)'));return false;
    }
    const missing = IDS.filter(id => !$(id).disabled && $(id).required && !$(id).value.trim());
    if (missing.length) {
      $(missing[0])?.focus();
      OperatorUI.invalid($(missing[0]));
      return false;
    }
    const q = Number($('qty')?.value);
    if (!Number.isInteger(q) || q < 1 || q > 100) {
      $('qty').focus();setStatus('Informe de 1 a 100 cópias, sem casas decimais.', true);
      return false;
    }
    return !pub.active||pub.validate();
  }

  function dateBR(s) {
    if (!s) return '';
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  }

  function refresh() {
    applyConditionalHighlights();
    if(pub.active){pub.render(); OperatorUI.progress();return}
    OperatorUI.progress();
    const dpi = Number($('dpi').value);
    const mode=$('model').value,zpl=generateZPL(collectValues(),dpi,1);
    try{
      const p=Press.current();
      Press.checkProfile(p,Press.geometry(null,mode,dpi),dpi);
      labelPreview.render(Press.native(zpl,p),mode,dpi);
    }catch(e){labelPreview.render(zpl,mode,dpi);$('warning').textContent=e.message}
  }
  function changeModel(model,original=prefs.model){
    if(model||pub.active){
      const hasValues=pub.filled()||IDS.some(id=>$(id).value&&
        !(id==='institution'&&$(id).value===prefs.hospital)&&
        !(id==='sent'&&prefs.date==='today'&&$(id).value===localDate()));
      if(hasValues&&!confirm('Trocar o modelo vai limpar os dados preenchidos desta etiqueta. Continuar?')){
        pub.sync();return;
      }
      for(const id of IDS)$(id).value='';
      $('institution').value=prefs.hospital;
      $('sent').value=prefs.date==='today'?localDate():'';
    }
    setModel(model?'published':original,model);
  }
  function setModel(val,layout=null) {
    if(val==='published'&&!layout)return;
    const previous=pub.active;
    pub.select(layout);
    UnitPanel.defaults(previous,layout,prefs.qty);
    SectorIdentity.apply(layout);
    $('model').value = val;
    $$('[data-model]').forEach(btn=>btn.setAttribute('aria-pressed',btn.dataset.model===val));
    refresh();
  }
  $$('[data-model]').forEach(btn=>btn.onclick=()=>changeModel(null,btn.dataset.model));
  $('dpi').addEventListener('change',refresh);
  $('form').onsubmit=e=>e.preventDefault();
  $('clear').onclick=()=>{
    if((!pub.filled()&&!IDS.some(id=>$(id).value)) || confirm('Limpar os dados desta etiqueta?')) {
      $('form').reset();
      // A etiqueta e as cópias do setor precisam mudar juntas, antes do próximo comando.
      newDefaults();
      document.querySelector('#form .field:not([hidden]) :is(input,select):not(:disabled)')?.focus();
      setStatus('Nova etiqueta com os padrões salvos.');
    }
  };
  // --------------------------------------------------------------------------
  // 5. EVENTOS DE ENTRADA
  // --------------------------------------------------------------------------
  IDS.forEach(id => {
    const el = $(id);
    if (el) {
      el.addEventListener('input', refresh);
      el.addEventListener('change', refresh);
    }
  });

  // Leitores USB/HID enviam Enter — impedir submit do formulário
  $('bag')?.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') { ev.preventDefault(); refresh(); }
  });

  // Botão Atualizar Pré-visualização
  $('generate')?.addEventListener('click', () => {
    if (validateForm()) { refresh(); setStatus('Etiqueta atualizada. Faça a conferência visual dos dados.'); }
  });

  // Seletor de modelo (radio + select)
  $('model')?.addEventListener('change', (e) => changeModel(null,e.target.value));
  // Controle de tamanho dos valores
  function updateValueFont() {
    const dots = Number($('valueFont')?.value ?? 25);
    const out = $('valueFontOut');
    if (out) out.textContent = dots;
    refresh();
  }
  $('valueFont')?.addEventListener('input', updateValueFont);

  // --------------------------------------------------------------------------
  // 6. CONFIRMAÇÃO ANTES DE IMPRIMIR
  // --------------------------------------------------------------------------
  function confirmPrint() {
    if (!validateForm()) return false;
    if(pub.active)return pub.confirmPrint();
    refresh();
    const v = collectValues();
    const { paiHighlight, crossHighlight } = applyConditionalHighlights();
    const modelVal = $('model')?.value;
    const modelName = modelVal === 'dual' ? 'Segmento+Bolsa (Rotacionado)' : (modelVal === 'modern' ? 'Moderno' : 'Padrão');
    return confirm(
      `CONFIRMAÇÃO ANTES DA IMPRESSÃO\n\n` +
      `Receptor: ${v.patient}\n` +
      `Registro: ${v.record}\n` +
      `Bolsa: ${v.bag}\n` +
      `ABO RhD receptor/bolsa: ${v.recabo} / ${v.bagabo}\n` +
      `PAI: ${v.pai}${paiHighlight ? ' [DESTAQUE ATIVO]' : ''}\n` +
      `Prova cruzada: ${v.cross}${crossHighlight ? ' [DESTAQUE ATIVO]' : ''}\n` +
      `Modelo: ${modelName}\n` +
      `Fila: ${$('printerName').value} | ${$('dpi').value} DPI\n` +
      `${$('warning').textContent}\n` +
      `Quantidade: ${$('qty')?.value}\n\n` +
      `Confirme que os dados foram comparados com os documentos e a bolsa física.`
    );
  }

  // --------------------------------------------------------------------------
  // 7. INTEGRAÇÃO QZ TRAY
  // --------------------------------------------------------------------------
  async function connectQZ() {
    if (typeof qz === 'undefined') {
      throw new Error('Biblioteca qz-tray.js não encontrada. Extraia o pacote completo.');
    }
    if (!qz.websocket.isActive()) {
      const isSecurePage = typeof location !== 'undefined' && location.protocol === 'https:';
      await qz.websocket.connect({ retries: 2, delay: 1, usingSecure: isSecurePage });
    }
    updateQZBanner();
    return true;
  }

  // Configuração local versionada. Não copiar valores do formulário para o backup.
  const keyPrefs=HemoStore.keys.preferences;
  const locked=REQUIRED.filter(id=>id!=='institution');
  const titles=Object.fromEntries(IDS.map(id=>[id,document.querySelector('label[for="'+id+'"]').textContent.replace('*','').trim()]));
  const factory=()=>({
    app:'HemoLabel',version:1,printer:'',hospital:'',date:'blank',model:'standard',dpi:203,font:25,qty:1,
    fields:Object.fromEntries(IDS.map(id=>[id,{title:titles[id],mode:REQUIRED.includes(id)?'required':'optional'}]))
  });
  function checkedPrefs(obj){
    const clean=factory();
    const str=(s,n)=>typeof s==='string' && s.length<=n && !/[\x00-\x1f]/.test(s);
    const check=ok=>{if(!ok) throw Error('Configuração inválida ou incompatível. Confira o arquivo de backup.')};
    check(obj?.app===clean.app && obj.version===1 && str(obj.printer,512) && str(obj.hospital,90));
    check(['standard','modern','dual'].includes(obj.model) && [203,300].includes(obj.dpi));
    check(['blank','today'].includes(obj.date) && Number.isInteger(obj.font) && obj.font>=18 && obj.font<=36);
    check(Number.isInteger(obj.qty) && obj.qty>=1 && obj.qty<=100);
    for(const k of ['printer','hospital','date','model','dpi','font','qty']) clean[k]=obj[k];
    for(const id of IDS){
      const f=obj.fields?.[id];
      check(str(f?.title,64) && f.title.trim() && ['required','optional','hidden'].includes(f.mode));
      check(!locked.includes(id)||f.mode==='required');
      check(id!=='institution'||f.mode!=='hidden');
      clean.fields[id]={title:f.title.trim(),mode:f.mode};
    }
    check(new Set(IDS.map(id=>clean.fields[id].title.toLowerCase())).size===IDS.length);
    if(obj.startup!==undefined){check(str(obj.startup,60));if(obj.startup)clean.startup=obj.startup}
    if(clean.fields.sent.mode==='hidden') clean.date='blank';
    return clean;
  }
  let prefs=factory(), savedRaw=null, loadError=false, selected='', found=[];
  try {
    savedRaw=HemoStore.get(keyPrefs);
    if(savedRaw!==null) prefs=checkedPrefs(JSON.parse(savedRaw));
  } catch {loadError=true}
  function inSync(){
    try {return workspace.ready()&&HemoStore.get(keyPrefs)===savedRaw} catch {return false}
  }
  function saveConfig(next){
    if(!inSync()) throw Error('Configuração alterada em outra aba ou armazenamento indisponível. Verifique o navegador e reabra o sistema.');
    const safe=checkedPrefs(next), raw=JSON.stringify(safe);
    try {
      HemoStore.put(keyPrefs,raw);
    }catch {throw Error('Não foi possível gravar. Verifique se o navegador permite armazenamento local.')}
    savedRaw=raw;
    prefs=safe;
    loadError=false;
  }
  function localDate(){
    const date=new Date();
    return [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
  }
  function newDefaults(){
    $('institution').value=prefs.hospital;
    $('sent').value=prefs.date==='today'?localDate():'';
    $('qty').value=prefs.qty;
    $('dpi').value=prefs.dpi;
    $('valueFont').value=prefs.font;
    $('valueFontOut').textContent=prefs.font;
    if(pub.active)setModel('published',pub.active);
    else if(prefs.startup){
      let sector;
      try{sector=pub.list().find(m=>m.name===prefs.startup)}catch{}
      if(sector)setModel('published',sector);
      else{setModel(prefs.model);setStatus('Modelo inicial indisponível. Confira em Administração → Formulários.',true)}
    }else setModel(prefs.model);
  }
  function applySettings(){
    for(const id of IDS){
      const field=$(id), f=prefs.fields[id],hidden=f.mode==='hidden';
      field.closest('.field').hidden=hidden;
      field.disabled=hidden;
      if(hidden) field.value='';
      field.required=f.mode==='required';
      const label=document.querySelector('label[for="'+id+'"]');
      label.textContent=f.title;
      if(field.required){
        const star=document.createElement('span');
        star.className='req';star.textContent=' *';label.append(star);
      }
      if(['record','bed','release'].includes(id))field.placeholder=field.required?'':'Opcional';
    }
    pub.visible();showQueue();
    refresh();
  }
  function commit(next){
    const active=!!pub.active||IDS.some(id=>$(id).value && !(id==='institution'&&$(id).value===prefs.hospital) &&
       !(id==='sent'&&prefs.date==='today'&&$(id).value===localDate()));
    const erased=IDS.filter(id=>next.fields[id].mode==='hidden'&&$(id).value);
    if(erased.length&&!confirm('Ocultar vai limpar os campos preenchidos abaixo. Continuar?\n'+erased.map(id=>titles[id]).join(', ')))return;
    saveConfig(next);
    selected='';
    applySettings();
    if(!active)newDefaults();
    $('printer').close();
    document.body.append($('status'));
    setStatus(active?'Salvo. Os valores padrão serão aplicados na próxima etiqueta. Confira a seleção da impressora.':'Configurações salvas neste navegador.');
  }
  const input=(type,id)=>{const el=document.createElement(type);el.id=id;return el};
  for(const id of IDS){
    const row=document.createElement('div');row.className='fieldRow';
    const title=input('input','title_'+id), mode=input('select','mode_'+id);
    title.maxLength=64;
    mode.add(new Option('Obrigatório','required'));
    if(!locked.includes(id)){
      mode.add(new Option('Opcional','optional'));
      if(id!=='institution') mode.add(new Option('Oculto','hidden'));
    }else mode.disabled=true;
    for(const [caption,control] of [[titles[id],title],['Preenchimento',mode]]){
      const label=document.createElement('label');
      label.textContent=caption;label.append(control);row.append(label);
    }
    $('fieldRows').append(row);
  }
  function prepare(){
    $('pStartup').replaceChildren();
    $('pStartup').dataset.initial=prefs.startup||'';
    for(const k of ['Model','Date','Qty','Hospital','Dpi','Font'])$('p'+k).value=prefs[k.toLowerCase()];
    $('pSize').textContent=prefs.font;
    for(const id of IDS){
      $('title_'+id).value=prefs.fields[id].title;
      $('mode_'+id).value=prefs.fields[id].mode;
    }
    $('pDate').disabled=prefs.fields.sent.mode==='hidden';
    showQueue();
  }
  $('pFont').oninput=()=>$('pSize').textContent=$('pFont').value;
  $('mode_sent').onchange=()=>{
    $('pDate').disabled=$('mode_sent').value==='hidden';
    if($('pDate').disabled)$('pDate').value='blank';
  };
  function pane(name){
    $$('.pane').forEach(p=>p.hidden=p.id!==name);
    $$('[data-pane]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pane===name));
    $('savePrefs').hidden=!['fields','prefs','sectors'].includes(name);
    $('adminMsg').textContent='';
    $('status').textContent='';
    if(name==='sectors')$('printer').dispatchEvent(new Event('sectors'));
    $('printer').scrollTop=0;
    $('settingsBody').scrollTop=0;
    if(name==='appearance')SectorIdentity.prepare();
    if(name==='hub'||name==='prefs'){
      $(name==='hub'?'hubShortcut':'designShortcut').append($('launchDesigner'));
      if(name==='prefs')$('designShortcut').append($('recoverNotice'));
      else $('hubShortcut').parentElement.after($('recoverNotice'));
    }
    if(name==='hub')UnitPanel.dashboard();
    if(name==='training')Lab.prepare();
    if(name==='maintenance')Maintenance.refresh();
  }
  $$('[data-pane]').forEach(btn=>btn.onclick=()=>pane(btn.dataset.pane));
  $('leavePanel').onclick=()=>$('printer').close();
  function problem(e){
    $('adminMsg').textContent=e.message;
    $('adminMsg').scrollIntoView({block:'center'});
  }
  $('savePrefs').onclick=()=>{
    try{
      if(!$('pQty').checkValidity()){pane('prefs');$('pQty').reportValidity();return}
      const next={...prefs,fields:{}};
      if($('pStartup').options.length)next.startup=$('pStartup').value;
      for(const k of ['Model','Date','Hospital'])next[k.toLowerCase()]=$('p'+k).value.trim();
      for(const k of ['Qty','Dpi','Font'])next[k.toLowerCase()]=Number($('p'+k).value);
      const used=new Set();
      for(const id of IDS){
        const title=$('title_'+id).value.trim();
        if(!title||used.has(title.toLowerCase())){
          pane('fields');$('title_'+id).focus();throw Error('Use um nome diferente e não vazio para cada campo.');
        }
        used.add(title.toLowerCase());
        next.fields[id]={title,mode:$('mode_'+id).value};
      }
      commit(next);
    }catch(e){problem(e)}
  };
  $('exportPrefs').onclick=()=>{
    const blob=new Blob([JSON.stringify(prefs,null,2)],{type:'application/json'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);
    a.download='HemoLabel_configuracoes_'+localDate()+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),3000);
  };
  $('importPrefs').onclick=()=>$('readPrefs').click();
  $('readPrefs').onchange=async e=>{
    const file=e.target.files[0];e.target.value='';if(!file)return;
    try{
      if(file.size>65536)throw Error('Arquivo de configuração muito grande.');
      const next=checkedPrefs(JSON.parse(await file.text()));
      if(confirm('Substituir as configurações salvas e descartar ajustes pendentes?\nFila: '+(next.printer||'Sem padrão')+'\n'+next.dpi+' DPI · '+next.qty+' cópia(s)\nConfira se a impressora corresponde a este computador.'))commit(next);
    }catch(e){problem(e instanceof SyntaxError?Error('Arquivo JSON inválido.'):e)}
  };
  $('defaults').onclick=()=>{
    try{if(confirm('Restaurar todas as configurações e remover a impressora padrão?'))commit(factory())}
    catch(e){problem(e)}
  };

  // A escolha manual vale para esta sessão. A preferência só muda por ação explícita.
  function showQueue(){
    $('diagnosis').textContent='';
    $('savedQueue').textContent=prefs.printer||'Nenhuma impressora padrão';
    $('forgetQueue').disabled=!prefs.printer;
    const current=selected||prefs.printer;
    const missing=!!current && !found.includes(current);
    $('printerName').replaceChildren(new Option('Selecione uma impressora',''));
    if(missing){
      const opt=new Option(current+' (não verificada)',current);
      opt.disabled=true;$('printerName').add(opt);
    }
    found.forEach(n=>$('printerName').add(new Option(n,n)));
    $('printerName').value=current;
    $('saveQueue').disabled=!current||missing||current===prefs.printer;
    $('queueSummary').textContent=current?((selected&&current!==prefs.printer?'Fila da sessão · ':'Impressora padrão · ')+current):'Selecionar impressora';
    $('queueHint').textContent=missing?'Use Localizar impressoras para verificar a fila.':selected&&selected!==prefs.printer?'Seleção temporária. Clique em Definir como padrão para manter esta fila.':'A fila será conferida antes do envio. Verifique também a resolução.';
  }
  $('printerName').onchange=()=>{selected=$('printerName').value;showQueue()};
  function changeQueue(name){
    try {
      saveConfig({...prefs,printer:name});
      selected='';showQueue();
      $('adminMsg').textContent='';
      setStatus(name?'Impressora padrão salva.':'Padrão removido.');
    }catch(e){problem(e)}
  }
  $('saveQueue').onclick=()=>{
    const name=$('printerName').value;
    if(name&&found.includes(name))changeQueue(name);
  };
  $('forgetQueue').onclick=()=>changeQueue('');
  async function findZebraPrinters(printing=false){
    await connectQZ();
    const queues=await qz.printers.find();
    found=Array.from(new Set(queues)).filter(n=>typeof n==='string' && n.trim());
    found.sort((a,b)=>Number(/zebra|zt23[01]|s4m/i.test(b))-Number(/zebra|zt23[01]|s4m/i.test(a))||a.localeCompare(b));
    const target=selected||prefs.printer;
    if(!target&&found.length===1&&/zebra|zt23[01]|s4m/i.test(found[0]))selected=found[0];
    showQueue();
    if(!found.length)throw Error('Nenhuma fila encontrada. Verifique as impressoras no Windows.');
    if(target&&!found.includes(target)){
      $('queueHint').textContent='Fila indisponível. Selecione outra manualmente ou confira o Windows.';
      throw Error('Fila indisponível: '+target+'. Nenhuma substituição automática.');
    }
    if(!printing)setStatus(found.length+' fila(s) localizada(s). Selecione a impressora ZPL correta.');
    return selected||prefs.printer;
  }

  $('checkPrinter').onclick=async()=>{
    const button=$('checkPrinter'),line=$('diagnosis');
    const target=selected||prefs.printer;
    let timeout;
    button.disabled=true;line.textContent='Conferindo o QZ Tray e as filas do Windows…';
    try{
      const queues=await Promise.race([
        connectQZ().then(()=>qz.printers.find()),
        new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('Tempo esgotado. Abra o QZ Tray e confira a permissão de conexão.')),15000)})
      ]);
      if(!inSync()||target!==(selected||prefs.printer))throw Error('A configuração mudou. Verifique novamente.');
      found=[...new Set(queues)].filter(q=>typeof q==='string'&&q.trim());
      showQueue();
      if(!target)throw Error('QZ Tray conectado. Use Localizar impressoras e selecione a fila correta.');
      if(!queues.includes(target))throw Error('QZ Tray conectado. A fila “'+target+'” não foi encontrada. Confira o Windows.');
      line.textContent='QZ Tray conectado. Fila “'+target+'” localizada. Resolução escolhida: '+$('dpi').value+' DPI. Confira o papel e a impressão física com uma amostra.';
    }catch(e){line.textContent='Verifique a conexão. '+e.message}
    finally{clearTimeout(timeout);button.disabled=false}
  };
  $('qzConnect')?.addEventListener('click', async () => {
    try { await connectQZ(); setStatus('QZ Tray conectado neste computador.'); }
    catch (e) { setStatus('Não foi possível conectar ao QZ Tray: ' + e.message, true); }
  });

  $('findPrinters')?.addEventListener('click', async () => {
    try { await findZebraPrinters(); }
    catch (e) { setStatus('Falha ao localizar impressora: ' + e.message, true); }
  });

  // --------------------------------------------------------------------------
  // 8. GERAÇÃO ZPL II (MONOCROMÁTICA)
  // --------------------------------------------------------------------------
  function zplSafe(s) {
    const bytes = new TextEncoder().encode(String(s || ''));
    return Array.from(bytes, b => '_' + b.toString(16).toUpperCase().padStart(2, '0')).join('');
  }

  function mm(v, dpi) { return Math.round(v * dpi / 25.4); }

  // Moldura dupla para destaques (PAI Positiva / Cruzada Incompatível)
  function zplDoubleFrame(x, y, w, h, dpi, outerThick) {
    const gap = Math.max(2, mm(1.05, dpi));
    const innerThick = Math.max(2, Math.round(outerThick * 0.75));
    let s = `^FO${mm(x, dpi)},${mm(y, dpi)}^GB${mm(w, dpi)},${mm(h, dpi)},${outerThick}^FS\n`;
    if (w > gap * 2 && h > gap * 2) {
      s += `^FO${mm(x, dpi) + gap},${mm(y, dpi) + gap}^GB${Math.max(1, mm(w, dpi) - gap * 2)},${Math.max(1, mm(h, dpi) - gap * 2)},${innerThick}^FS\n`;
    }
    return s;
  }

  // Linha tracejada ZPL (para corte)
  function zplDashedLine(x, y, w, dpi, dash = 2, gap = 2) {
    const xDots = mm(x, dpi);
    const yDots = mm(y, dpi);
    const wDots = mm(w, dpi);
    let s = '';
    let pos = 0;
    while (pos < wDots) {
      const len = Math.min(dash, wDots - pos);
      s += `^FO${xDots + pos},${yDots}^GB${len},1,1^FS\n`;
      pos += dash + gap;
    }
    return s;
  }

  // ============================================================
  // ZPL MODELO DUAL — SEGMENTO + BOLSA
  // Etiqueta física: 80mm de largura x 120mm no avanço (ZT230 203 DPI)
  // ============================================================
  function makeZPLDual(values, dpi, qty) {
    // Modelo 3: usa as coordenadas e a orientação do ZPL de referência
    // fornecido pela equipe. O layout já está orientado para impressão 90°.
    // A prévia SVG lê diretamente a saída deste gerador.
    const val = (v) => (v != null && String(v).trim() ? String(v).trim() : '');
    const date = val(values.sent) ? dateBR(values.sent) : '';
    const fd = (v) => `^FH_^FD${zplSafe(val(v))}^FS`;
    const fontFactor = Number($('valueFont')?.value ?? 25) / 25;
    const vf = (n) => Math.max(10, Math.round(n * fontFactor));
    // Hospital tem uma moldura estreita: reduz a fonte conforme o comprimento
    // para manter o nome dentro do campo, sem alterar as dimensões do layout.
    const hospitalText = val(values.institution);
    // Campo Hospital: mesma escala visual dos demais valores (base 22 dots).
    // O ajuste automático só reduz quando o nome realmente não cabe na largura
    // útil de 296 dots; mantém uma linha e não invade o título nem a moldura.
    const hospitalFitMax = hospitalText.length
      ? Math.floor(296 / (hospitalText.length * 0.55))
      : 22;
    const hospitalFont = hospitalText.length
      ? Math.max(8, Math.min(Math.round(22 * fontFactor), hospitalFitMax, 22))
      : Math.max(8, Math.min(Math.round(22 * fontFactor), 22));
    const aboDestaque = val(values.bagabo) || val(values.recabo);
    const paiHighlight = isPaiPositivo(values.pai);
    const crossHighlight = isCrossIncompativel(values.cross);

    // Molduras de destaque seguem os campos PAI e prova cruzada do ZPL-base.
    const paiBorderExtra = paiHighlight ? '^FO212,22^GB72,298,4^FS\n' : '';
    const crossBorderExtra = crossHighlight ? '^FO212,322^GB72,296,4^FS\n' : '';

    return `^XA
^LL640
^PW960
^LH0,0
^CI28
^PQ${qty},0,1,N

^FO776,16^A0R,22,22^FDFSPH^FS
^FO774,82^GB26,2,2^FS
^FO776,92^A0R,22,22^FDHEMOSE^FS

^FO702,14^FB170,2,0,C,0^A0R,${vf(28)},${vf(24)}^FH_^FD${zplSafe(aboDestaque)}^FS

^FO696,192^GB104,2,2^FS

^FO780,202^A0R,16,16^FDRECEPTOR: ^FS
^FO780,288^FB338,1,0,L,0^A0R,${vf(16)},${vf(16)}${fd(values.patient)}

^FO757,202^A0R,${vf(15)},${vf(15)}^FH_^FDDATA DO ENVIO: ${zplSafe(date)}^FS
^FO735,202^A0R,${vf(15)},${vf(15)}^FH_^FDRESP. PELA COMP.: ${zplSafe(val(values.compat))}^FS
^FO713,202^A0R,${vf(15)},${vf(15)}^FH_^FDBOLSA: ${zplSafe(val(values.bag))}^FS
^FO692,202^A0R,${vf(14)},${vf(14)}^FH_^FDHOSPITAL: ${zplSafe(val(values.institution))}^FS

^FO662,16^GB26,608,26,B,0^FS
^FO667,16^FB608,1,0,C,0^A0R,15,15^FR^FDIDENTIFICACAO DO HEMOCOMPONENTE^FS

^FO631,18^A0R,16,16^FD- - - - - - - - - - - - - - - -^FS
^FO632,275^A0R,15,15^FDS/C^FS
^FO632,302^A0R,15,15^FDCORTE AQUI^FS
^FO631,405^A0R,16,16^FD- - - - - - - - - - - - - - - -^FS

^FO2,14^GB620,612,2,B,1^FS

^FO584,14^FB612,1,0,C,0^A0R,30,28^FDFSPH | HEMOSE^FS
^FO558,14^FB612,1,0,C,0^A0R,${vf(22)},${vf(20)}${fd(values.patient)}

^FO428,22^GB60,596,2,B,3^FS
^FO428,320^GB60,2,2^FS
^FO466,22^FB298,1,0,C,0^A0R,15,15^FDABO/RhD DO RECEPTOR^FS
^FO437,22^FB298,1,0,C,0^A0R,${vf(22)},${vf(20)}${fd(values.recabo)}^FS
^FO473,322^FB296,1,0,C,0^A0R,11,11^FDHOSPITAL^FS
^FO438,322^FB296,1,0,C,0^A0R,${hospitalFont},${hospitalFont}^FH_^FD${zplSafe(hospitalText)}^FS

^FO360,22^GB60,596,2,B,3^FS
^FO399,22^FB596,1,0,C,0^A0R,15,15^FDNUMERO DA BOLSA^FS
^FO366,22^FB596,1,0,C,0^A0R,${vf(26)},${vf(24)}${fd(values.bag)}

^FO292,22^GB60,596,2,B,3^FS
^FO331,22^FB596,1,0,C,0^A0R,15,15^FDABO/RhD DA BOLSA^FS
^FO300,22^FB596,1,0,C,0^A0R,${vf(24)},${vf(22)}${fd(values.bagabo)}

^FO212,22^GB72,596,2,B,3^FS
^FO212,320^GB72,2,2^FS
^FO261,22^FB298,1,0,C,0^A0R,16,16^FDPAI^FS
^FO226,22^FB298,1,0,C,0^A0R,${vf(28)},${vf(24)}${fd(values.pai)}
^FO261,322^FB296,1,0,C,0^A0R,16,16^FDPROVA CRUZADA^FS
^FO226,322^FB296,1,0,C,0^A0R,${vf(28)},${vf(24)}${fd(values.cross)}

${paiBorderExtra}${crossBorderExtra}

^FO184,22^FB596,1,0,C,0^A0R,${vf(15)},${vf(15)}^FH_^FDDATA DE ENVIO: ${zplSafe(date)}^FS
^FO151,22^FB596,1,0,C,0^A0R,${vf(15)},${vf(15)}^FH_^FDRESP. PELA COMP.: ${zplSafe(val(values.compat))}^FS
^FO118,22^FB596,1,0,C,0^A0R,${vf(15)},${vf(15)}^FH_^FDRESP. PELA LIB.: ${zplSafe(val(values.release))}^FS

^FO14,22^GB96,596,2,B,3^FS
^FO14,320^GB96,2,2^FS
^FO84,22^FB298,1,0,C,0^A0R,16,16^FDINICIO DA TRANSFUSAO^FS
^FO44,22^FB298,1,0,C,0^A0R,${vf(22)},${vf(20)}^FH_^FD${zplSafe(val(values.start) || '____:____')}^FS
^FO84,322^FB296,1,0,C,0^A0R,16,16^FDTERMINO DA TRANSFUSAO^FS
^FO44,322^FB296,1,0,C,0^A0R,${vf(22)},${vf(20)}^FH_^FD${zplSafe(val(values.end) || '____:____')}^FS

^XZ`;
  }

  // ============================================================
  // ZPL MODELOS PADRÃO / MODERNO (PAISAGEM 102mm x 85mm)
  // ============================================================
  function makeZPL(values, dpi, qty) {
    const W = mm(102, dpi), H = mm(85, dpi);
    const modern = $('model')?.value === 'modern';
    const paiHighlight = isPaiPositivo(values.pai);
    const crossHighlight = isCrossIncompativel(values.cross);

    let z = `^XA\n^CI28\n^PW${W}\n^LL${H}\n^LH0,0\n^PQ${qty},0,1,N\n`;

    const boxes = [
      ['brand', 3.5, 5.8, 17.3, 23.8],
      ['patient', 21.4, 5.8, 76.5, 9.6],
      ['institution', 21.4, 16.2, 41.2, 13],
      ['bed', 63.7, 16.2, 34.1, 13],
      ['recabo', 3.5, 30.4, 27.5, 8.5],
      ['pai', 32.2, 30.4, 23.5, 8.5],
      ['bag', 56.4, 30.4, 40.2, 8.5],
      ['bagabo', 3.5, 40, 31.2, 8.6],
      ['record', 35.6, 40, 29, 8.6],
      ['cross', 65.6, 40, 32.2, 8.6],
      ['sent', 2.8, 49.5, 47.5, 9.8],
      ['compat', 50.8, 49.5, 47, 9.8],
      ['release', 2.8, 60.5, 48, 13.3],
      ['start', 51.5, 60.5, 46.3, 13.3]
    ];

    const baseLine = modern ? Math.max(2, mm(0.65, dpi)) : Math.max(3, mm(1, dpi));
    const alertLine = Math.max(4, mm(1.25, dpi));

    for (const [key, x, y, w, h] of boxes) {
      const isAlertBox = (key === 'pai' && paiHighlight) || (key === 'cross' && crossHighlight);
      if (isAlertBox) z += zplDoubleFrame(x, y, w, h, dpi, alertLine);
      else z += `^FO${mm(x, dpi)},${mm(y, dpi)}^GB${mm(w, dpi)},${mm(h, dpi)},${baseLine}^FS\n`;
    }

    function field(x, y, w, label, value, labelSize = 13, opts = {}) {
      const insetX = opts.alert ? 1.85 : 0;
      const insetY = opts.alert ? 1.45 : 0;
      const effectiveX = x + insetX;
      const effectiveW = Math.max(6, w - (insetX * 2));
      const extraBoost = opts.alert ? 1.08 : 1;
      const labelFs = Math.max(11, Math.round((labelSize * (modern ? 1.12 : 1.1) * extraBoost) * dpi / 203));
      const labelY = y + insetY + (modern ? 0.08 : 0);
      z += `^FO${mm(effectiveX, dpi)},${mm(labelY, dpi)}^A0N,${labelFs},${Math.round(labelFs * 0.92)}^FB${mm(effectiveW, dpi)},2,1,L,0^FH_^FD${zplSafe(label)}^FS\n`;
      if (value) {
        let valueFs = Math.max(12, Math.round(Number($('valueFont')?.value ?? 25) * dpi / 203 * (opts.alert ? 1.06 : 1)));
        const widthDots = mm(effectiveW, dpi);
        const maxChars = Math.max(1, Math.floor(widthDots / (valueFs * 0.58)));
        while (valueFs > 12 && String(value).length > maxChars * 2) {
          valueFs--;
          const revised = Math.max(1, Math.floor(widthDots / (valueFs * 0.58)));
          if (String(value).length <= revised * 2) break;
        }
        const valY = y + insetY + (opts.alert ? 2.15 : 2.2);
        z += `^FO${mm(effectiveX, dpi)},${mm(valY, dpi)}^A0N,${valueFs},${Math.round(valueFs * 0.92)}^FB${widthDots},2,1,L,0^FH_^FD${zplSafe(value)}^FS\n`;
      }
    }

    // Brand
    field(5, 8, 14, 'FSPH', '', 24);
    field(5, 13, 14, 'HEMOSE', '', 19);
    field(4.5, 22, 15, 'HEMOCOMPONENTES', '', 8);

    // Dados
    field(22.5, 7, 73, 'NOME COMPLETO DO RECEPTOR', values.patient, 13);
    field(22.5, 17.5, 38, 'INSTITUIÇÃO SOLICITANTE', values.institution, 12);
    field(64.8, 17.5, 31, 'LOCALIZAÇÃO / LEITO', values.bed, 12);
    field(4.5, 31.5, 24, 'ABO RhD / RECEPTOR', values.recabo, 11);
    field(33.2, 31.5, 21, 'PAI', values.pai, modern ? 13 : 12, { alert: paiHighlight });
    field(57.4, 31.5, 37, 'NÚMERO DA BOLSA', values.bag, 11);
    field(4.5, 41.2, 28, 'ABO RhD / BOLSA', values.bagabo, 11);
    field(36.5, 41.2, 26, 'Nº DE REGISTRO', values.record, 10);
    field(66.5, 41.2, 29, 'PROVA CRUZADA', values.cross, 11, { alert: crossHighlight });
    field(3.8, 50.5, 44, 'DATA DO ENVIO DO HEMOCOMPONENTE', dateBR(values.sent), 8);
    field(51.8, 50.5, 44, 'RESPONSÁVEL PELA COMPATIBILIDADE', values.compat, 9);
    field(3.8, 61.5, 44, 'RESPONSÁVEL PELA LIBERAÇÃO', values.release, 9);
    field(52.5, 62, 43, 'INÍCIO TRANSFUSÃO', (values.start || '____:____') + ' H', 12);
    field(52.5, 67, 43, 'TÉRMINO TRANSFUSÃO', (values.end || '____:____') + ' H', 12);

    return z + '^XZ';
  }

  // Dispatcher: escolhe função ZPL conforme modelo selecionado
  function generateZPL(values, dpi, qty) {
    if(pub.active)return pub.zpl(qty);
    const model = $('model')?.value;
    if (model === 'dual') return makeZPLDual(values, dpi, qty);
    return makeZPL(values, dpi, qty);
  }

  function outputZpl(d,q,printer){
    const model=pub.active,p=Press.current();
    Press.checkProfile(p,Press.geometry(model,$('model').value,d),d,printer);
    const z=generateZPL(collectValues(),d,q);
    return Press.tune(model?z:Press.native(z,p),p);
  }
  // Baixar ZPL
  $('zpl')?.addEventListener('click', async () => {
    if (!validateForm()) return;
    const d = Number($('dpi')?.value ?? 203);
    const q = Number($('qty')?.value ?? 1);
    let zplContent;
    try{zplContent=outputZpl(d,q)}catch(e){setStatus(e.message,true);return}
    if(pub.serial){
      if(!confirmPrint())return;
      try{await pub.reserve()}catch(e){setStatus(e.message,true);return}
    }

    const blob = new Blob([zplContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = (HemoStore.practice?'TREINAMENTO_':'')+`HEMOSE_etiqueta_${$('model')?.value}_${d}dpi.zpl`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1500);
    const modelLabel = pub.active ? pub.active.name : $('model')?.value === 'dual' ? 'Segmento+Bolsa (Rotacionado)' : ($('model')?.value === 'modern' ? 'Moderno' : 'Padrão');
    setStatus(`Arquivo ZPL (${modelLabel}, ${d} DPI, ${q}x) gerado para download. Valide alinhamento e escala em etiqueta de teste antes de qualquer uso.`);
  });

  // Impressão direta na Zebra (RAW)
  async function printDirectZebra() {
    if ($('print').disabled||!validateForm()) return;
    const profileSnapshot=HemoStore.get(Press.key);
    const expectedModel=pub.active, expectedMode=$('model').value,expectedPrinter=selected||prefs.printer;
    $('print').disabled=true;
    try {
      if (!inSync() || loadError) throw Error('Confira as configurações locais. Reabra o sistema ou restaure os padrões antes de imprimir.');
      const printer=await findZebraPrinters(true);
      if(!printer) {
        if(!$('printer').open)$('connection').click();
        setStatus('Selecione uma fila e depois clique novamente em Imprimir.',true);
        return;
      }
      if(!inSync() || (expectedPrinter&&expectedPrinter!==printer) || printer!==$('printerName').value) throw Error('A fila ou a configuração mudou. Confira os ajustes.');
      if(pub.active!==expectedModel||$('model').value!==expectedMode)throw Error('O modelo mudou. Confira a prévia.');
      if(profileSnapshot!==HemoStore.get(Press.key))throw Error('O perfil mudou. Confira a prévia.');
      if (!confirmPrint()) { setStatus('Impressão cancelada.'); return; }
      const dpi = Number($('dpi')?.value ?? 203);
      if(pub.active&&!pub.validate())return;
      const zpl=outputZpl(dpi,Number($('qty').value),printer);
      const config = qz.configs.create(printer, { encoding: 'UTF-8', forceRaw: true, jobName: pub.active?.tabs?'HemoLabel - Etiqueta de setor':'HEMOSE - Etiqueta transfusional' });
      const dispatch=Lab.preparePrint(config,[zpl]);
      if(!dispatch){setStatus('Impressão de treinamento cancelada.');return}
      if(pub.serial)await pub.reserve();
      setStatus('Enviando ZPL à ' + printer + '…');
      await dispatch();
      const modelLabel = pub.active ? pub.active.name : $('model')?.value === 'dual' ? 'Segmento+Bolsa (Rotacionado)' : ($('model')?.value === 'modern' ? 'Moderno' : 'Padrão');
      setStatus('Comando ZPL (' + modelLabel + ', ' + dpi + ' DPI) enviado à fila ' + printer + '. Confirme fisicamente a escala, o corte e todos os dados antes de qualquer uso.');
    } catch (e) {
      setStatus('Impressão não confirmada. '+e.message,true);
    } finally { $('print').disabled=false; }
  }
  $('print')?.addEventListener('click', printDirectZebra);

  // --------------------------------------------------------------------------
  // 9. CRIPTOGRAFIA LOCAL (PBKDF2 + AES-GCM)
  // --------------------------------------------------------------------------
  async function deriveKey(password, salt) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, material, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  $('save')?.addEventListener('click', async () => {
    try {
      const layout=pub.active;
      const pass = $('savepass')?.value;
      if (!pass || pass.length < 12) { setStatus('Defina uma senha com pelo menos 12 caracteres para criptografar o preenchimento local.', true); return; }
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveKey(pass, salt);
      if(layout!==pub.active)throw Error();
      const values=collectValues();
      const data = new TextEncoder().encode(JSON.stringify(layout?{layout,values,extras:pub.extraValues(false)}:values));
      const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data);
      const payload = { salt: Array.from(salt), iv: Array.from(iv), cipher: Array.from(new Uint8Array(cipher)) };
      HemoStore.put(HemoStore.keys.encrypted, JSON.stringify(payload));
      setStatus('Dados salvos localmente em formato criptografado neste navegador. Guarde a senha: ela não pode ser recuperada.');
    } catch { setStatus('Não foi possível salvar criptografado neste navegador. Use um contexto seguro e tente novamente.', true); }
  });

  $('load')?.addEventListener('click', async () => {
    try {
      const raw = HemoStore.get(HemoStore.keys.encrypted);
      if (!raw) { setStatus('Não há dados criptografados salvos neste navegador.', true); return; }
      const pass = $('savepass')?.value;
      if (!pass) { setStatus('Informe a senha usada no salvamento.', true); return; }
      const p = JSON.parse(raw);
      const salt = new Uint8Array(p.salt), iv = new Uint8Array(p.iv), cipher = new Uint8Array(p.cipher);
      const key = await deriveKey(pass, salt);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
      const saved = JSON.parse(new TextDecoder().decode(plain));
      if(JSON.stringify(saved.layout||null)!==JSON.stringify(pub.active)){
        setStatus(saved.layout?'Selecione a mesma versão do modelo “'+saved.layout.name+'” para carregar.':'Escolha um dos três modelos originais antes de carregar.',true);
        return;
      }
      const v=saved.layout?saved.values:saved;
      if(saved.layout)pub.restore(saved.extras);
      IDS.forEach(id => { const el = $(id); if (el) el.value = el.disabled ? '' : (v[id] || ''); });
      refresh();
      setStatus('Dados descriptografados e carregados para esta sessão. Confira todos os campos.');
    } catch { setStatus('Falha ao carregar: senha incorreta ou dados inválidos.', true); }
  });

  // --------------------------------------------------------------------------
  // 10. INICIALIZAÇÃO
  // --------------------------------------------------------------------------
  function init() {
    UnitPanel.mount({pub,workspace,change:changeModel,pane,status:setStatus,prefs:()=>prefs});
    SectorIdentity.mount(pub,workspace,setStatus);
    OperatorUI.mount(setStatus);
    renderCompatNames();
    applySettings();
    newDefaults();
    workspace.startup(setStatus);
    const station={openTraining:()=>{openPanel($('adminBtn'));pane('training')},queue:()=>selected||prefs.printer,find:()=>findZebraPrinters(true),ready:()=>inSync()&&!loadError,
      pub,refresh,validate:validateForm,ids:IDS,prefs:()=>prefs,collect:collectValues,legacy:(v,d,q)=>$('model').value==='dual'?makeZPLDual(v,d,q):makeZPL(v,d,q),
      status:setStatus,preview:labelPreview.build};
    Press.setup(station);Batch.mount(station);Lab.mount(station,pane);Readiness.mount(station,pane);
    if(loadError)setStatus('Não foi possível ler as configurações locais. Confira o armazenamento ou restaure o backup.',true);
    updateQZBanner();
    if (typeof qz === 'undefined') {
      setStatus('Integração QZ Tray pendente: extraia novamente o pacote para restaurar a biblioteca local.', true);
    }
  }

  function updateQZBanner() {
    const active=window.qz?.websocket?.isActive();
    $('connection').classList.toggle('online',!!active);
    $('connection').title=active?'QZ Tray conectado. Abrir ajustes de impressão.':'Abra o QZ Tray no computador. Clique para conferir a conexão e a impressora.';
    $('qzState').textContent=active?'QZ Tray conectado':window.qz?'QZ Tray desconectado':'QZ Tray indisponível';
  }
  window.qz?.websocket?.setClosedCallbacks(()=>setTimeout(updateQZBanner,100));
  $('status').onclick=()=>{$('status').textContent=''};
  $$('dialog:not(#studio):not(.ds-modal)').forEach(dialog=>{
    const close=document.createElement('button');
    close.className='plain close';close.textContent='×';close.setAttribute('aria-label','Fechar');
    close.onclick=()=>dialog.close();
    dialog.append(close);
    dialog.addEventListener('close',()=>{
      if(dialog.contains($('status')))document.body.append($('status'));
      if(dialog.id==='files')$('savepass').value='';
    });
  });
  function openPanel(btn){
    document.querySelector('dialog[open]')?.close();
    const dialog=$(btn.dataset.open);
    $('status').textContent='';
    dialog.append($('status'));
    if(dialog.id==='printer'){workspace.prepare();prepare();pane(btn.id==='adminBtn'?'hub':'queues')}
    dialog.showModal();
  }
  $$('[data-open]').forEach(btn=>btn.onclick=()=>{
    if(['printer','names'].includes(btn.dataset.open))workspace.authorize(()=>openPanel(btn));
    else openPanel(btn);
  });

  const pub=window.setupPublished({
    ids:IDS,prefs:()=>prefs,collect:collectValues,dateBR,date:localDate,inSync:()=>inSync()&&!loadError,
    change:changeModel,refresh,error:msg=>setStatus(msg,true)
  });
  workspace.mount({pane,date:localDate,prefs:()=>prefs,checked:checkedPrefs,live:pub.list,inSync:()=>inSync()&&!loadError});
  if (window.mountDesigner) window.mountDesigner({
    pub,date:localDate,required:id=>prefs.fields[id].mode==='required',
    fields:()=>Object.fromEntries(IDS.map(id=>[id,prefs.fields[id].title])),
    values:pub.values,
    printer:()=>selected||prefs.printer,
    dpi:()=>Number($('dpi').value),
    async printTest(zpl, expected, description,profile){
      if (!inSync()||loadError)throw Error('Revise as configurações da impressora no formulário.');
      if (!expected)throw Error('Defina a impressora em Administração → Impressora antes de testar.');
      const target=await findZebraPrinters(true);
      if(!inSync()||target!==expected||target!==$('printerName').value||JSON.stringify(profile)!==JSON.stringify(Press.current()))throw Error('Fila alterada. Confira a impressora.');
      if(!confirm('Imprimir UMA amostra de teste?\n'+description+'\nFila: '+target+'\nUse apenas dados fictícios.'))return false;
      const config=qz.configs.create(target,{encoding:'UTF-8',forceRaw:true,jobName:'HemoLabel - TESTE'});
      await Lab.send(config,[zpl]);
      return true;
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();