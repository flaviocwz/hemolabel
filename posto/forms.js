'use strict';
// O servidor e o formulário usam as mesmas descrições. Autoria não integra a entrada.
const forms=(()=>{
 const abo=['O+','O-','A+','A-','B+','B-','AB+','AB-'];
 const field=(key,label,max,required=true,type='text',options=[])=>({key,label,max,required,type,options});
 const choice=(key,label,options)=>field(key,label,30,true,'select',options);
 const native=[
  field('patient','Nome do receptor',120),field('institution','Hospital ou instituição',90),
  field('bed','Leito ou localização',45,false),choice('recabo','ABO / RhD do receptor',abo),
  field('record','Número de registro',24,false),field('bag','Número da bolsa',45),choice('bagabo','ABO / RhD da bolsa',abo),
  choice('pai','PAI',['Negativa','Positiva','Não realizada']),
  choice('cross','Prova cruzada',['Compatível','Incompatível','Inconclusiva','Não aplicável']),
  field('sent','Data de envio',10,false,'date'),field('start','Início da transfusão',5,false,'time'),
  field('end','Término da transfusão',5,false,'time')
 ];
 const models={standard:'Padrão',modern:'Moderno',dual:'Segmento + Bolsa',sector:'Etiqueta do setor'};
 const roles={prepare:'Registrar',release:'Liberar',print:'Imprimir',reprint:'Reimprimir',cancel:'Cancelar',audit:'Auditar'};
 return {native,models,roles,field};
})();
if(typeof module!=='undefined')module.exports=forms;
