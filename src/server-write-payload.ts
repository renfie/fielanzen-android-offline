// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import {DashboardApiError} from './dashboard-protocol.js';
import type {PendingWrite} from './dashboard-protocol.js';

/** The Dashboard booking DELETE endpoint expects JSON even when no fields are needed.
 * Preserve the stored UUID, If-Match, path and original pending data. This only
 * changes the wire representation for an otherwise empty booking DELETE.
 */
export function mobileWriteBody(p:Pick<PendingWrite,'method'|'path'|'data'>):object|null{
  if(p.method==='DELETE'&&/^\/api\/mobile\/v1\/bookings\/[1-9]\d*$/.test(p.path)&&p.data===null)
    return {};
  if(p.data===null)return null;
  if(typeof p.data!=='object'||Array.isArray(p.data))
    throw new Error('Ungültiges JSON im gespeicherten Schreibauftrag.');
  return p.data;
}

export function mobileErrorDetail(value:unknown):string|null{
  let decoded=value;
  if(typeof decoded==='string'){
    if(decoded.length>2048)return null;
    try{decoded=JSON.parse(decoded);}catch{return null;}
  }
  if(decoded===null||typeof decoded!=='object'||Array.isArray(decoded))return null;
  const error=(decoded as Record<string,unknown>).error;
  if(typeof error!=='string')return null;
  const text=error.trim();
  return text&&text.length<=280&&!/[\x00-\x1f\x7f]/.test(text)?text:null;
}

/** Only ordinary booking mutations: never a recurring-rule or balance operation. */
export function isBookingWrite(p:{method:string;path:string}):boolean{
  return (p.method==='POST'&&p.path==='/api/mobile/v1/bookings')||
    ((p.method==='PUT'||p.method==='DELETE')&&/^\/api\/mobile\/v1\/bookings\/[1-9]\d*$/.test(p.path));
}

/** A clear JSON API rejection of a first attempt is final for that attempt.
 * On a replay the earlier outcome may still be unknown, so retain the original
 * pending intent even if this particular retry is rejected.
 */
export function bookingWriteRejectionIsDefinitive(p:Pick<PendingWrite,'method'|'path'>,repeat:boolean,error:unknown):boolean{
  return !repeat&&isBookingWrite(p)&&error instanceof DashboardApiError&&
    error.code!=='client_certificate_required'&&!!error.apiDetail&&
    [400,401,403,404,409,412,422,428].includes(error.status);
}

/** A proxy/login page or unexpected 2xx payload is not a booking receipt. */
export function assertBookingWriteReceipt(p:Pick<PendingWrite,'method'|'path'>,value:unknown):void{
  if(!isBookingWrite(p))return;
  const row=value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null;
  const id=row?.id;
  const expected=p.method==='POST'?null:Number(p.path.split('/').pop());
  if(typeof id!=='number'||!Number.isSafeInteger(id)||id<=0||(expected!==null&&id!==expected)||
     (p.method==='DELETE'?row?.deleted!==true||row?.saved!==false:row?.saved!==true||row?.deleted===true)){
    throw new Error('Serverantwort enthält keine eindeutige Buchungsbestätigung. Offenen Auftrag zuerst prüfen.');
  }
}
