// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import type {PendingWrite} from './dashboard-protocol.js';

export type MasterDataResource='accounts'|'categories'|'payees';
export type MasterDataBody={title:string;currency_code?:string;kind?:'income'|'expense';parent_id?:number};
const BASE='/api/mobile/v1/';

export function masterDataCapability(input:unknown):boolean{
  if(!input||typeof input!=='object'||Array.isArray(input))return false;
  const candidate=input as Record<string,unknown>;
  const features=candidate.features;
  return !!features&&typeof features==='object'&&!Array.isArray(features)
    &&(features as Record<string,unknown>).master_data_write===true;
}

export function prepareMasterDataBody(resource:MasterDataResource,title:string,options:{
 currencyCode?:string;kind?:string;parentId?:number|null
}={}):MasterDataBody{
  const normalized=title.trim();
  const max=resource==='payees'?120:100;
  if(!normalized||normalized.length>max)
    throw new Error('Name muss 1 bis '+max+' Zeichen enthalten.');
  if(resource==='accounts'){
    const currency=options.currencyCode??'';
    if(!/^[A-Z]{3}$/.test(currency))throw new Error('Gültige bestehende Währung auswählen.');
    return {title:normalized,currency_code:currency};
  }
  if(resource==='categories'){
    const kind=options.kind;
    if(kind!=='income'&&kind!=='expense')throw new Error('Einnahme- oder Ausgabenkategorie auswählen.');
    const parent=options.parentId;
    if(parent!==undefined&&parent!==null){
      if(!Number.isSafeInteger(parent)||parent<=0)throw new Error('Ungültige Oberkategorie.');
      return {title:normalized,kind,parent_id:parent};
    }
    return {title:normalized,kind};
  }
  return {title:normalized};
}

/** Uses the same encrypted pending-write storage as bookings and recurring rules.
 * Never re-create this key after an uncertain HTTP outcome. */
export function createMasterDataPending(server:string,resource:MasterDataResource,body:MasterDataBody):PendingWrite{
  if(!/^https:\/\//.test(server))throw new Error('Serveradresse ist kein HTTPS-Ziel.');
  if(typeof crypto.randomUUID!=='function')throw new Error('Sichere UUID-Erzeugung fehlt.');
  return {server,method:'POST',path:BASE+resource,data:body,
    idempotencyKey:crypto.randomUUID(),createdAt:new Date().toISOString()};
}

export function masterDataErrorStatusIsDefinitive(status:number):boolean{
  return [400,401,403,404,409,422].includes(status);
}
