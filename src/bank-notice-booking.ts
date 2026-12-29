// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
import {checkPreview,type PreviewChoices,type PreviewInput} from './bank-notice-preview.js';
import type {BankNoticeResult} from './bank-notice-ui.js';
import type {BookingInput} from './types.js';
import {parseMinor,currencySpec} from './money.js';
import type {RemoteDraft} from './dashboard-protocol.js';

/** The same reviewed fields drive either the local ledger or the existing API. */
export function bankBookingDraft(row:BankNoticeResult,input:PreviewInput,choices:PreviewChoices):{local:BookingInput;remote:RemoteDraft;payee:string}{
  if(row.test||row.providerId==='test'||!row.id||!/^[0-9a-f]{64}$/.test(row.id)||(row.reviewState&&row.reviewState!=='open'))
    throw new Error('Diese Meldung kann nicht gebucht werden.');
  const issue=checkPreview(input,row,choices);
  if(issue)throw new Error('Buchungsdaten nicht gültig: '+issue);
  const type=input.kind as 'income'|'expense',amountCents=parseMinor(input.amount,currencySpec(row)),payee=input.payee.trim(),note=input.note.trim();
  return {local:{type,accountId:input.accountId,otherAccountId:null,categoryId:input.categoryId,payeeId:null,amountCents,date:input.date,note},
    remote:{kind:type,date:input.date,account_id:input.accountId,category_id:input.categoryId,amount_minor:amountCents,payee_title:payee,note},payee};
}
/** Reserve before touching the ledger. An exception after reservation deliberately
 * leaves the proposal locked; there is never a second write with a new identity. */
export async function reserveAndBook(reserve:()=>Promise<void>,write:()=>Promise<void>,confirm?:()=>Promise<void>):Promise<void>{
  await reserve();
  await write();
  if(confirm)await confirm();
}
