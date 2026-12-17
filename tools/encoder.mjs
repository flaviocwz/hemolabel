import {bwipp_encode, bwipp_code128, bwipp_qrcode, bwipp_datamatrix} from './node_modules/@bwip-js/generic/dist/bwipp.mjs';
const formats = {barcode:bwipp_code128,qr:bwipp_qrcode,matrix:bwipp_datamatrix};
window.encodeSymbol = function(kind,text) {
  const opts=kind==='qr'?{eclevel:'M'}:{};
  const data=bwipp_encode({},formats[kind],text,opts,true)[0];
  const arr=data.get(kind==='barcode'?'sbs':'pixs');
  return {bits:arr.b.slice(arr.o,arr.o+arr.length),w:data.get('pixx'),h:data.get('pixy')};
};
