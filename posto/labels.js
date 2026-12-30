'use strict';
// Geradores nativos da 4.7. Só o serviço define os responsáveis e o conteúdo final.
  const isPaiPositivo = (v) => String(v || '').trim().toLocaleLowerCase('pt-BR') === 'positiva';
  const isCrossIncompativel = (v) => String(v || '').trim().toLocaleLowerCase('pt-BR') === 'incompatível';

  function dateBR(s) {
    if (!s) return '';
    const [y, m, d] = s.split('-');
    return `${d}/${m}/${y}`;
  }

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
    const fontFactor = 25 / 25;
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
  function makeZPL(values, dpi, qty, modern) {
    const W = mm(102, dpi), H = mm(85, dpi);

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
        let valueFs = Math.max(12, Math.round(25 * dpi / 203 * (opts.alert ? 1.06 : 1)));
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


function general(team,record,values,dpi,qty){
 const u=n=>mm(n,dpi);
 let z='^XA\n^CI28\n^PW'+u(102)+'\n^LL'+u(85)+'\n^LH0,0\n^PQ'+qty+',0,1,N\n';
 function line(y,label,value){
   for(const [x,w,text] of [[4,31,label],[36,62,value]]){
     const h=Math.max(11,Math.min(u(3.5),Math.floor(u(w)/(Math.max(1,text.length)*.62))));
     z+='^FO'+u(x)+','+u(y)+'^A0N,'+h+','+h+'^FB'+u(w)+',1,0,L,0^FH_^FD'+zplSafe(text)+'^FS\n';
   }
 }
 line(3,'Setor',team.name);
 line(10,'Referência',record.ref);
 team.fields.forEach((f,i)=>line(18+i*7,f.label,values[f.key]||''));
 line(65,'Registro',values.compat);
 if(team.steps===2)line(73,'Liberação',values.release);
 return z+'^XZ';
}
function band(x,y,span,size,vertical=false){
 const bar=size+12;
 return '^FO'+x+','+y+'^GB'+(vertical?bar:span)+','+(vertical?span:bar)+','+bar+',B,0^FS\n'+
 '^FO'+(vertical?x+6:x)+','+(vertical?y:y+6)+'^A0'+(vertical?'R':'N')+','+size+','+Math.floor(size*.65)+
 '^FB'+span+',1,0,C,0^FR^FDPILOTO - SEM VALIDADE^FS\n';
}
function render(team,record,qty){
 if(record.template!=='5.0.1')throw Error('template');
 const values={...record.contents,compat:record.author,release:record.reviewer||''};
 const dpi=team.dpi,dual=record.model==='dual';
 const z=record.model==='sector'?general(team,record,values,dpi,qty):dual?makeZPLDual(values,dpi,qty):makeZPL(values,dpi,qty,record.model==='modern');
 const stamp=dual?band(280,8,624,32,true)+band(710,8,624,32,true):
   band(8,mm(record.model==='sector'?55:36,dpi),mm(102,dpi)-16,mm(5,dpi));
 return z.replace('^XZ',stamp+'^XZ');
}
module.exports={render};
