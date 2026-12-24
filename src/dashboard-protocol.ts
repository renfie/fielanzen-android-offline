// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

/** Dashboard 1.9.58-dev.16 Mobile API v1. No local SQLite or credentials here. */
export type RemoteKind='expense'|'income'|'transfer';
export type HttpMethod='GET'|'POST'|'PUT'|'DELETE';
export interface DashboardSession {financeMode:string;access:string;canWrite:boolean;role:string;}
export interface RemoteAccount {id:number;name:string;revision?:string;currency:string;symbol:string;decimals:number;balanceMinor:number;projectedBalanceMinor:number;active:boolean;includedInTotal:boolean;}
export interface RemoteCategory {id:number;name:string;revision?:string;kind:'income'|'expense';parentId?:number|null;}
export interface RemoteCurrency {code:string;symbol:string;decimals:number;}
export interface RemotePayee {id:number;name:string;revision?:string;}
export interface RemoteBooking {id:number;revision:string;kind:RemoteKind;date:string;accountId:number;toAccountId:number|null;categoryId:number;amountMinor:number;payeeTitle:string;note:string;isRecurring?:boolean;isRuleMatched?:boolean;}
export interface RemotePage {items:RemoteBooking[];nextBefore:string|null;}
export interface RemoteDraft {kind:RemoteKind;date:string;account_id:number;to_account_id?:number;category_id:number;amount_minor:number;payee_title:string;note:string;}
export interface PendingWrite {server:string;method:'POST'|'PUT'|'DELETE';path:string;data:unknown;idempotencyKey:string;ifMatch?:string;createdAt:string;bankNotice?:{id:string;scope:string};}
export class DashboardApiError extends Error {
  constructor(public status:number, public code:string, message:string, public apiDetail?:string){super(message);this.name='DashboardApiError';}
}
const obj=(v:unknown):v is Record<string,unknown>=>v!==null && typeof v==='object' && !Array.isArray(v);
const int=(v:unknown):number=>typeof v==='number'?v:typeof v==='string'&&/^-?\d+$/.test(v.trim())?Number(v.trim()):NaN;
function pos(v:unknown,label:string):number{const n=int(v);if(!Number.isSafeInteger(n)||n<=0)throw new Error(`Dashboard-Antwort enthält ungültige ${label}.`);return n;}
function nonnegative(v:unknown,label:string):number{const n=int(v);if(!Number.isSafeInteger(n)||n<0)throw new Error(`Dashboard-Antwort enthält ungültige ${label}.`);return n;}
const label=(v:unknown,name:string):string=>{if(typeof v!=='string'||v.length>1000)throw new Error(`Dashboard-Antwort enthält ungültiges ${name}.`);return v;};
const ensureDate=(v:unknown):string=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number.isNaN(Date.parse(v+'T12:00:00Z')))throw new Error('Ungültiges Buchungsdatum vom Dashboard.');return v;};
function rows(value:unknown,prop:string):unknown[]{
  if(Array.isArray(value))return value;
  if(obj(value)){
    for(const option of [prop,'items','results','data'])if(Array.isArray(value[option]))return value[option];
    if(obj(value.data))for(const option of [prop,'items','results'])if(Array.isArray(value.data[option]))return value.data[option];
  }
  throw new Error(`Dashboard-Antwort enthält keine ${prop}-Liste.`);
}
/** Older API versions omit revision. Such rows remain readable, but not editable. */
export function masterRevision(value:unknown):string|undefined{
  if(typeof value!=='string'&&typeof value!=='number')return undefined;
  if(typeof value==='number'&&!Number.isSafeInteger(value))return undefined;
  const revision=String(value);
  return /^[\x21-\x7e]{1,150}$/.test(revision)?revision:undefined;
}
function optionalMasterRevision(value:unknown):{revision?:string}{
  const revision=masterRevision(value);return revision===undefined?{}:{revision};
}
function account(raw:unknown):RemoteAccount {
  if(!obj(raw))throw new Error('Ungültiges Serverkonto.');
  return {...optionalMasterRevision(raw.revision),id:pos(raw.id,'Konto-ID'),name:label(raw.name,'Kontonamen'),currency:label(raw.currency??'EUR','Währung'),symbol:label(raw.symbol??'€','Währungssymbol'),
    decimals:nonnegative(raw.decimals??2,'Nachkommastellen'),balanceMinor:int(raw.balance_minor),projectedBalanceMinor:int(raw.projected_balance_minor??raw.balance_minor),
    active:raw.active!==false&&raw.active!==0,includedInTotal:raw.included_in_total!==false&&raw.included_in_total!==0};
}
export function parseAccounts(input:unknown):RemoteAccount[]{
  const result=rows(input,'accounts').map(account);
  for(const a of result)if(!Number.isSafeInteger(a.balanceMinor)||!Number.isSafeInteger(a.projectedBalanceMinor)||a.decimals>6)throw new Error('Ungültiger Kontostand oder Währung im Serverergebnis.');
  if(new Set(result.map(a=>a.id)).size!==result.length)throw new Error('Doppelte Serverkonto-ID.');
  return result;
}
export function parseCategories(input:unknown):RemoteCategory[]{return rows(input,'categories').map(r=>{
  if(!obj(r))throw new Error('Ungültige Serverkategorie.');
  if(r.kind!=='income'&&r.kind!=='expense')throw new Error('Unbekannte Kategorieart vom Server.');
  return{...optionalMasterRevision(r.revision),id:pos(r.id,'Kategorie-ID'),name:label(r.name,'Kategorienamen'),kind:r.kind,
    parentId:r.parent_id==null?null:pos(r.parent_id,'Oberkategorie-ID')};
});}
export function parseCurrencies(input:unknown):RemoteCurrency[]{
  const result=rows(input,'currencies').map(r=>{
    if(!obj(r)||typeof r.code!=='string'||!/^[A-Z]{3}$/.test(r.code))
      throw new Error('Ungültiger Währungscode in der Serverantwort.');
    if(typeof r.symbol!=='string'||r.symbol.length>20)
      throw new Error('Ungültiges Währungssymbol.');
    const decimals=nonnegative(r.decimals,'Nachkommastellen');
    if(decimals>6)throw new Error('Ungültige Nachkommastellen.');
    return {code:r.code,symbol:r.symbol,decimals};
  });
  if(new Set(result.map(x=>x.code)).size!==result.length)
    throw new Error('Doppelte Währung im Serverergebnis.');
  return result;
}
export function parsePayees(input:unknown):RemotePayee[]{return rows(input,'payees').map(r=>{
  if(!obj(r))throw new Error('Ungültiger Serverempfänger.');return{...optionalMasterRevision(r.revision),id:pos(r.id,'Empfänger-ID'),name:label(r.name,'Empfängernamen')};
});}
/** Read-only amounts from the API can be signed (e.g. an expense as -2599).
 * Outgoing writes remain POSITIVE integer minor units and are validated separately.
 * Missing, decimal and unsafe values must fail closed rather than inventing 0. */
export function readBookingAmount(value:unknown,kind:RemoteKind,bookingId:unknown):number{
  const n=int(value);
  if(!Number.isSafeInteger(n)) {
    const id=Number.isSafeInteger(int(bookingId))?` #${int(bookingId)}`:'';
    const reason=value===null||value===undefined?'fehlt':'ist keine ganze Cent-Zahl';
    throw new Error(`Dashboard-Buchung${id}: amount_minor ${reason}. Keine Daten verändert.`);
  }
  if(n===Number.MIN_SAFE_INTEGER)throw new Error('Dashboard-Buchungsbetrag außerhalb des Zahlenbereichs.');
  // Expense and transfer amounts are sometimes returned as negative ledger values.
  // Both signs are accepted for reads; NEVER change the category or booking kind.
  void kind;
  return Math.abs(n);
}
export function parseBooking(raw:unknown):RemoteBooking{
  if(!obj(raw))throw new Error('Ungültige Serverbuchung.');
  const kind=raw.kind;
  if(kind!=='income'&&kind!=='expense'&&kind!=='transfer')throw new Error('Unbekannte Buchungsart vom Server.');
  const revision=raw.revision;
  if(!(typeof revision==='string'||typeof revision==='number')||String(revision).length>150||!String(revision))
    throw new Error('Der Server liefert keine gültige Buchungsrevision. Bearbeitung/Löschen nicht möglich.');
  return {id:pos(raw.id,'Buchungs-ID'),revision:String(revision),kind,
    date:ensureDate(raw.date),accountId:pos(raw.account_id,'Buchungskonto'),
    toAccountId:kind==='transfer'?pos(raw.to_account_id,'Umbuchungsziel'):null,
    categoryId:kind==='transfer'?0:nonnegative(raw.category_id??0,'Kategorie-ID'),
    // Dashboard may return ledger-signed minor units for expenses/transfers.
    // Preserve the book kind as authority and normalise only the magnitude for UI/editing.
    amountMinor:readBookingAmount(raw.amount_minor,kind,raw.id),
    payeeTitle:typeof (raw.payee_title??raw.payee)==='string'?label(raw.payee_title??raw.payee,'Empfänger'):'' ,
    note:typeof raw.note==='string'?label(raw.note,'Notiz'):'',
    ...(raw.is_recurring!==undefined?{isRecurring:raw.is_recurring===true||raw.is_recurring===1}:{}),
    ...(raw.is_rule_matched!==undefined?{isRuleMatched:raw.is_rule_matched===true||raw.is_rule_matched===1}:{})};
}
export function parseBookings(input:unknown):RemotePage{
  const page=rows(input,'bookings').map(parseBooking);
  if(page.length>500)throw new Error('Zu viele Buchungen in einer API-Seite.');
  const cursor=obj(input)?(input.next_before??(obj(input.data)?input.data.next_before:null)??null):null;
  if(cursor!==null&&(typeof cursor!=='string'&&typeof cursor!=='number'||String(cursor).length>512))throw new Error('Ungültiger Paginierungscursor.');
  if(new Set(page.map(x=>x.id)).size!==page.length)throw new Error('Doppelte Serverbuchungs-ID.');
  return {items:page,nextBefore:cursor===null?null:String(cursor)};
}
export function parseSession(input:unknown):DashboardSession {
  const value=obj(input)&&obj(input.session)?input.session:obj(input)&&obj(input.data)?input.data:input;
  if(!obj(value))throw new Error('Die Dashboard-Sitzungsantwort ist ungültig.');
  const financeMode=value.finance_mode;
  if(typeof financeMode!=='string')throw new Error('Der Server nennt keinen finance_mode.');
  const access=typeof value.access==='string'?value.access:'read';
  return {financeMode,access,canWrite:value.can_write===true&&financeMode==='web'&&access==='write',role:typeof value.role==='string'?value.role:'viewer'};
}
export function parseCapabilities(input:unknown):boolean {
  const value=obj(input)&&obj(input.capabilities)?input.capabilities:obj(input)&&obj(input.data)?input.data:input;
  if(!obj(value))return false;
  return value.mobile_api===1||value.mobile_api==='1'||value.api_version===1||value.api_version==='1'||value.version==='v1'||value.version===1;
}
export function validateRemoteDraft(raw:RemoteDraft,accounts:RemoteAccount[],categories:RemoteCategory[]):RemoteDraft{
  if(!['income','expense','transfer'].includes(raw.kind))throw new Error('Ungültige Buchungsart.');
  const account=accounts.find(x=>x.id===raw.account_id&&x.active);
  if(!account)throw new Error('Das Quellkonto ist nicht aktiv oder fehlt auf dem Server.');
  const amount=nonnegative(raw.amount_minor,'Betrag');if(amount===0)throw new Error('Betrag muss größer als null sein.');
  const date=ensureDate(raw.date);
  if(raw.kind==='transfer'){
    if(!accounts.some(x=>x.id===raw.to_account_id&&x.id!==raw.account_id&&x.active))throw new Error('Gültiges aktives Zielkonto erforderlich.');
    if(raw.category_id!==0)throw new Error('Umbuchungen dürfen keine Kategorie erhalten.');
  }else if(!categories.some(c=>c.id===raw.category_id&&c.kind===raw.kind))throw new Error('Kategorie passt nicht zur Buchungsart.');
  if(raw.payee_title.length>100||raw.note.length>1000)throw new Error('Empfänger/Notiz zu lang.');
  const output:RemoteDraft={kind:raw.kind,date,account_id:raw.account_id,category_id:raw.category_id,amount_minor:amount,
    payee_title:raw.payee_title.trim(),note:raw.note.trim()};
  if(raw.kind==='transfer')output.to_account_id=raw.to_account_id;
  return output;
}
export function parsePending(input:string):PendingWrite|null{
  if(!input)return null;
  let p:unknown;try{p=JSON.parse(input);}catch{throw new Error('Gespeicherte Serveroperation ist beschädigt.');}
  if(!obj(p)||!['POST','PUT','DELETE'].includes(String(p.method))||typeof p.server!=='string'||typeof p.path!=='string'||
    !/^\/api\/mobile\/v1\/(?:bookings(?:\/\d+)?|recurring(?:\/\d+(?:\/(?:mode|post))?)?|accounts\/[1-9]\d*\/reconcile|(?:accounts|categories|payees)(?:\/[1-9]\d*)?)$/.test(p.path)||typeof p.idempotencyKey!=='string'||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(p.idempotencyKey))
    throw new Error('Gespeicherte Serveroperation hat ein ungültiges Format.');
  if(p.bankNotice!==undefined&&(!obj(p.bankNotice)||p.method!=='POST'||p.path!=='/api/mobile/v1/bookings'||
    typeof p.bankNotice.id!=='string'||!/^[0-9a-f]{64}$/.test(p.bankNotice.id)||
    typeof p.bankNotice.scope!=='string'||!/^server:[0-9a-f]{64}$/.test(p.bankNotice.scope)))
    throw new Error('Gespeicherter Bankvorschlag ist beschädigt.');
  if(/^\/api\/mobile\/v1\/accounts\/[1-9]\d*\/reconcile$/.test(p.path)){
    if(p.method!=='POST'||!obj(p.data)||!Number.isSafeInteger(p.data.actual_balance_minor)||
      !Number.isSafeInteger(p.data.expected_balance_minor)||typeof p.data.note!=='string'||
      p.data.note.length>500||Object.keys(p.data).sort().join(',')!=='actual_balance_minor,expected_balance_minor,note')
      throw new Error('Gespeicherter Saldoabgleich ist beschädigt.');
  }
  const master=p.path.match(/^\/api\/mobile\/v1\/(accounts|categories|payees)\/([1-9]\d*)$/);
  if(master){
    const limit=master[1]==='payees'?120:100;
    if(!Number.isSafeInteger(Number(master[2]))||!masterRevision(p.ifMatch)||typeof p.ifMatch!=='string'||
       (p.method!=='PUT'&&p.method!=='DELETE')||!obj(p.data)||
       (p.method==='DELETE'?Object.keys(p.data).length!==0:
        Object.keys(p.data).join(',')!=='title'||typeof p.data.title!=='string'||
        p.data.title!==p.data.title.trim()||!p.data.title||p.data.title.length>limit||/[\x00-\x1f\x7f]/.test(p.data.title)))
      throw new Error('Gespeicherte Stammdatenänderung ist beschädigt.');
  }
  return p as unknown as PendingWrite;
}
