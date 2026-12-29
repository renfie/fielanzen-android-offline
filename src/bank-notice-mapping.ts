// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.

import {currencySpec,euro} from './money.js';
import {checkPreview,prefillPreview,previewAccounts,type PreviewChoices,type PreviewInput,type PreviewKind} from './bank-notice-preview.js';
import type {BankNoticeResult} from './bank-notice-ui.js';
export type MappingRef={id:number;name:string};
export type AccountMapping={providerId:string;account:MappingRef};
export type MerchantMapping={providerId:string;kind:PreviewKind;merchant:string;category:MappingRef;payee:MappingRef|null;payeeText?:string};
export type BankMappings={revision:number;accounts:AccountMapping[];rules:MerchantMapping[]};
export const emptyMappings=():BankMappings=>({revision:0,accounts:[],rules:[]});
export const merchantKey=(name:string)=>name.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase();
export const mappingProvider=(row:BankNoticeResult)=>row.test?'test':row.providerId;
export const ruleKey=(r:Pick<MerchantMapping,'providerId'|'kind'|'merchant'>)=>JSON.stringify([r.providerId,r.kind,merchantKey(r.merchant)]);
export function findMerchantRule(data:BankMappings,providerId:string,kind:string,merchant:string):MerchantMapping|undefined{
  const k=merchantKey(merchant);if(!k)return undefined;
  const matches=data.rules.filter(r=>r.providerId===providerId&&r.kind===kind&&merchantKey(r.merchant)===k);
  return matches.length===1?matches[0]:undefined;
}
const matchesRef=(item:MappingRef,ref:MappingRef)=>item.id===ref.id&&item.name===ref.name;
export const resolveAccount=(data:BankMappings,providerId:string,choices:PreviewChoices,spec=euro)=>{
  const candidates=data.accounts.filter(a=>a.providerId===providerId);
  return candidates.length===1?previewAccounts(choices,spec).find(a=>matchesRef(a,candidates[0]!.account)):undefined;
};
export function resolveMapping(row:BankNoticeResult,data:BankMappings,choices:PreviewChoices):{
  input:PreviewInput;account?:string;category?:string;payee?:string;ready:boolean;stale:boolean
}{
  const input=prefillPreview(row);
  const provider=mappingProvider(row);
  const account=resolveAccount(data,provider,choices,currencySpec(row));
  const rule=findMerchantRule(data,provider,row.kind,row.payee);
  // A stale or missing ID/name never silently resolves to a different master datum.
  const category=rule?choices.categories.find(c=>c.kind===row.kind&&matchesRef(c,rule.category)):undefined;
  const payee=rule?.payee?choices.payees.find(p=>matchesRef(p,rule.payee!)):undefined;
  const stale=(data.accounts.some(a=>a.providerId===provider)&&!account)||Boolean(rule&&(!category||(rule.payee&&!payee)));
  if(account)input.accountId=account.id;
  if(category){input.categoryId=category.id;input.categoryText=category.name;}
  if(payee)input.payee=payee.name;
  else if(rule?.payeeText)input.payee=rule.payeeText;
  const ready=row.reason==='provisional'&&!row.possibleDuplicate&&row.repeatCount===0&&!!row.payee.trim()&&!!rule&&!stale&&!rule.payeeText&&checkPreview(input,row,choices)===null;
  return {input,account:account?.name,category:category?.name,payee:payee?.name??rule?.payeeText,ready,stale};
}
export function setAccountMapping(data:BankMappings,providerId:string,account:MappingRef|null):BankMappings{
  return {...data,accounts:[...data.accounts.filter(a=>a.providerId!==providerId),...(account?[{providerId,account:{id:account.id,name:account.name}}]:[])]};
}
export function setMerchantRule(data:BankMappings,rule:MerchantMapping):BankMappings{
  const key=ruleKey(rule);
  return {...data,rules:[...data.rules.filter(r=>ruleKey(r)!==key),rule]};
}
export function withoutMerchantRule(data:BankMappings,rule:MerchantMapping):BankMappings{
  return {...data,rules:data.rules.filter(r=>ruleKey(r)!==ruleKey(rule))};
}
export function canLearnMapping(row:BankNoticeResult):boolean{
  return row.reason==='provisional'&&(row.kind==='income'||row.kind==='expense')&&!!merchantKey(row.payee)&&
    !row.possibleDuplicate&&row.repeatCount===0;
}
export function learnedRule(row:BankNoticeResult,input:PreviewInput,choices:PreviewChoices):MerchantMapping|null{
  if(!canLearnMapping(row)||input.kind!==row.kind||checkPreview(input,row,choices)!==null)return null;
  const category=choices.categories.find(c=>c.id===input.categoryId&&c.kind===row.kind&&c.name===input.categoryText);
  if(!category)return null;
  // A free-text alias is local to the rule; it never creates master data.
  const targets=choices.payees.filter(p=>merchantKey(p.name)===merchantKey(input.payee));
  const payee=targets.length===1?targets[0]:undefined;
  const alias=input.payee.trim()&&!payee&&merchantKey(input.payee)!==merchantKey(row.payee)?input.payee.trim():'';
  return {providerId:mappingProvider(row),kind:row.kind as PreviewKind,merchant:row.payee.trim(),
    category:{id:category.id,name:category.name},payee:payee?{id:payee.id,name:payee.name}:null,...(alias?{payeeText:alias}:{})};
}
