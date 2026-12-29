// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.

/** Integer minor units. Legacy accounts/notifications without a currency are EUR/2. */
export type CurrencySpec={currency:string;decimals:number};
export const euro:CurrencySpec={currency:'EUR',decimals:2};
export function currencySpec(raw?:{currency?:unknown;decimals?:unknown}|null):CurrencySpec{
  if(raw?.currency===undefined&&raw?.decimals===undefined)return {...euro};
  if(typeof raw?.currency!=='string'||!/^[A-Z]{3}$/.test(raw.currency)||
    typeof raw.decimals!=='number'||!Number.isInteger(raw.decimals)||raw.decimals<0||raw.decimals>6)
    throw new Error('Ungültige Währung oder Nachkommastellen.');
  return {currency:raw.currency,decimals:raw.decimals};
}
export function localCurrency(code:string):CurrencySpec{
  if(!/^[A-Z]{3}$/.test(code)||!Intl.supportedValuesOf('currency').includes(code))
    throw new Error('Bitte eine gültige Währung auswählen.');
  return {currency:code,decimals:new Intl.NumberFormat('en',{style:'currency',currency:code}).resolvedOptions().maximumFractionDigits??2};
}
export const sameCurrency=(a?:{currency?:unknown;decimals?:unknown}|null,b?:{currency?:unknown;decimals?:unknown}|null)=>{
  const x=currencySpec(a),y=currencySpec(b);return x.currency===y.currency&&x.decimals===y.decimals;
};
export function minorInput(minor:number,raw?:CurrencySpec):string{
  const {decimals}=currencySpec(raw),factor=10**decimals,abs=Math.abs(minor);
  return (minor<0?'-':'')+Math.floor(abs/factor)+(decimals?','+String(abs%factor).padStart(decimals,'0'):'');
}
/** Manual entry allows comma or point as decimal separator; no grouping except
 * unambiguous German/English grouped decimal notation. No rounding/conversion. */
export function parseMinor(input:string,spec:CurrencySpec,allowZero=false,signed=false):number{
  const {decimals}=currencySpec(spec);
  let raw=input.trim(),negative=false;
  if(signed&&raw.startsWith('-')){negative=true;raw=raw.slice(1);}
  if(signed&&!raw)raw='0';
  if(raw.includes('.')&&raw.includes(',')){
    if(/^\d{1,3}(?:\.\d{3})+,\d+$/.test(raw))raw=raw.replace(/\./g,'').replace(',','.');
    else if(/^\d{1,3}(?:,\d{3})+\.\d+$/.test(raw))raw=raw.replace(/,/g,'');
    else throw new Error('Ungültiger Betrag.');
  }else raw=raw.replace(',','.');
  if(!(decimals?new RegExp('^\\d+(?:\\.\\d{1,'+decimals+'})?$'):/^\d+$/).test(raw))throw new Error('Ungültiger Betrag oder Nachkommastellen.');
  const [whole='',fraction='']=raw.split('.');
  const minor=Number(whole)*10**decimals+Number(fraction.padEnd(decimals,'0'));
  if(!Number.isSafeInteger(minor)||minor<0||(!allowZero&&minor===0))throw new Error('Ungültiger Betrag.');
  return negative?-minor:minor;
}
export function formatMoney(minor:number,raw?:CurrencySpec,locale='de-DE'):string{
  const {currency,decimals}=currencySpec(raw);
  return new Intl.NumberFormat(locale,{style:'currency',currency,minimumFractionDigits:decimals,maximumFractionDigits:decimals}).format(minor/10**decimals);
}
export function currencyOptions(selected='EUR',locale='de-DE'):string{
  const names=new Intl.DisplayNames([locale],{type:'currency'});
  const codes=Intl.supportedValuesOf('currency');
  return codes.map(code=>'<option value="'+code+'" '+(code===selected?'selected':'')+'>'+code+' – '+(names.of(code)??code).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!))+'</option>').join('');
}
/** Reject inconsistent scale for a single currency in a local ledger. */
export function checkCurrencySet(accounts:readonly {currency?:unknown;decimals?:unknown}[]):void{
  const known=new Map<string,number>();
  for(const a of accounts){const {currency,decimals}=currencySpec(a);if(known.has(currency)&&known.get(currency)!==decimals)throw new Error('Unterschiedliche Nachkommastellen derselben Währung.');known.set(currency,decimals);}
}
