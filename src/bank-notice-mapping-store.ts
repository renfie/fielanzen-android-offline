// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
import {bankNoticePlugin} from './bank-notice-ui.js';
import type {BankMappings} from './bank-notice-mapping.js';
export type MappingScope=()=>Promise<string>;
export const getMappings=(scope:string)=>bankNoticePlugin.getMappings({scope});
export const putMappings=(scope:string,data:BankMappings)=>bankNoticePlugin.putMappings({scope,expectedRevision:data.revision,json:JSON.stringify(data)});
/** Scope uses a one-way digest of the *active* credential and endpoint, not
 * account IDs alone. A different API key even on the same host is isolated. */
export async function serverMappingScope(server:string,token:string):Promise<string>{
  if(!server||!token)throw new Error('Missing active source');
  const bytes=new TextEncoder().encode(JSON.stringify(['bank-mapping-v1',server,token]));
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return 'server:'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
