// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.

import {parseEuro} from './types.js';
import type {BankNoticeResult} from './bank-notice-ui.js';
import type {SuggestionOption} from './suggestion-ui.js';
export type PreviewKind='expense'|'income';
export type PreviewAccount={id:number;name:string;currency:string;active:boolean;decimals:number};
export type PreviewCategory=SuggestionOption&{kind:PreviewKind};
export type PreviewChoices={mode:'local'|'server';accounts:readonly PreviewAccount[];categories:readonly PreviewCategory[];
  payees:readonly SuggestionOption[];categoryUsage:ReadonlyMap<number,number>;payeeUsage:ReadonlyMap<number,number>};
export type PreviewInput={kind:string;amount:string;date:string;accountId:number;categoryId:number;categoryText:string;payee:string;note:string;acknowledgeDuplicate:boolean};
export const previewAccounts=(choices:PreviewChoices)=>choices.accounts.filter(a=>a.active&&a.currency==='EUR'&&a.decimals===2);
export const openSuggestions=(rows:readonly BankNoticeResult[])=>rows.filter(r=>typeof r.id==='string'&&/^[0-9a-f]{64}$/.test(r.id)&&
  (r.reviewState===undefined||r.reviewState==='open'));
export function previewDate(ms:number):string{
  const d=new Date(ms);
  if(!Number.isFinite(d.getTime()))return '';
  return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
}
export function prefillPreview(row:BankNoticeResult):PreviewInput{
  const valid=typeof row.amountMinor==='number'&&Number.isSafeInteger(row.amountMinor)&&row.amountMinor>0;
  return {kind:row.kind==='expense'||row.kind==='income'?row.kind:'',amount:valid?(row.amountMinor!/100).toFixed(2).replace('.',','):'',
    date:previewDate(row.postedAt),accountId:0,categoryId:0,categoryText:'',payee:row.payee.slice(0,100),note:'',acknowledgeDuplicate:false};
}
export function checkPreview(input:PreviewInput,row:BankNoticeResult,choices:PreviewChoices):string|null{
  if(input.kind!=='expense'&&input.kind!=='income')return 'kind';
  try{parseEuro(input.amount);}catch{return 'amount';}
  if(!/^\d{4}-\d{2}-\d{2}$/.test(input.date)||previewDate(new Date(input.date+'T12:00:00').getTime())!==input.date)return 'date';
  if(!previewAccounts(choices).some(a=>a.id===input.accountId))return 'account';
  if(!choices.categories.some(c=>c.id===input.categoryId&&c.kind===input.kind&&c.name===input.categoryText))return 'category';
  if(input.payee.length>100||input.note.length>1000)return 'length';
  if(row.possibleDuplicate&&!input.acknowledgeDuplicate)return 'duplicate';
  return null;
}
