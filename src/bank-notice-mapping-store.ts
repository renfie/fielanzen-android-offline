// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
import {bankNoticePlugin} from './bank-notice-ui.js';
import {findMerchantRule,type BankMappings,type MerchantMapping} from './bank-notice-mapping.js';
export type MappingScope=()=>Promise<string>;
export const getMappings=(scope:string)=>bankNoticePlugin.getMappings({scope});
// Compare canonical JSON rather than relying on native object property order.
function canonical(value:unknown):unknown{
  if(Array.isArray(value))return value.map(canonical);
  if(value!==null&&typeof value==='object')return Object.fromEntries(Object.entries(value).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canonical(v)]));
  return value;
}
export const sameMapping=(a:unknown,b:unknown)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
export async function putMappings(scope:string,data:BankMappings):Promise<BankMappings>{
  await bankNoticePlugin.putMappings({scope,expectedRevision:data.revision,json:JSON.stringify(data)});
  const stored=await getMappings(scope);
  if(!sameMapping(stored,{...data,revision:data.revision+1}))throw new Error('Mapping could not be verified');
  return stored;
}
type RememberBridge=Pick<typeof bankNoticePlugin,'reviewAndRemember'|'getMappings'|'getStatus'>;
export async function rememberAndVerify(scope:string,id:string,revision:number,rule:MerchantMapping,bridge:RememberBridge=bankNoticePlugin):Promise<BankMappings>{
  await bridge.reviewAndRemember({id,scope,expectedRevision:revision,ruleJson:JSON.stringify(rule)});
  const failure=(code:string)=>Object.assign(new Error('Mapping could not be verified'),{code});
  const [stored,status]=await Promise.all([bridge.getMappings({scope}).catch(()=>{throw failure('MAP_READBACK_RULES');}),bridge.getStatus().catch(()=>{throw failure('MAP_READBACK_NOTICE');})]);
  if(stored.revision<revision+1||!sameMapping(findMerchantRule(stored,rule.providerId,rule.kind,rule.merchant),rule))
    throw failure('MAP_READBACK_RULES');
  if(status.storageError||!status.rows.some(row=>row.id===id&&row.reviewState==='simulated'))
    throw failure('MAP_READBACK_NOTICE');
  return stored;
}
/** Scope uses a one-way digest of the *active* credential and endpoint, not
 * account IDs alone. A different API key even on the same host is isolated. */
export async function serverMappingScope(server:string,token:string):Promise<string>{
  if(!server||!token)throw new Error('Missing active source');
  const bytes=new TextEncoder().encode(JSON.stringify(['bank-mapping-v1',server,token]));
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return 'server:'+Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
}
