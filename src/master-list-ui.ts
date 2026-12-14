// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)

import type {MasterDataResource} from './server-master-data.js';
const esc=(value:unknown):string=>String(value??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]!));
type MasterAction='account'|'category'|'payee'|'server-account'|'server-category'|'server-payee';
const pencil='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m15 5 4 4M4 20l4.5-1 12-12a2.8 2.8 0 0 0-4-4l-12 12L4 20Z"/></svg>';
const trash='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 6h18M9 6V3h6v3m4 0-1 15H6L5 6m5 4v7m4-7v7"/></svg>';
export function masterActionIcons(action:MasterAction,id:number,english:boolean):string{
  const server=action.startsWith('server-');
  const resource=server?action.slice(7):action;
  const prefix=server?'server-':'';
  const edit=english?'Edit':'Bearbeiten',remove=english?'Delete':'Löschen';
  return '<div class="master-row-actions"><button type="button" class="btn secondary master-icon" data-action="'+prefix+'edit-'+resource+'" data-id="'+id+'" aria-label="'+edit+'" title="'+edit+'">'+pencil+'</button><button type="button" class="btn danger master-icon" data-action="'+prefix+'delete-'+resource+'" data-id="'+id+'" aria-label="'+remove+'" title="'+remove+'">'+trash+'</button></div>';
}
export function normalizeMasterSearch(input:string):string{
  return input.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/ß/g,'ss').trim();
}
export function matchesMasterSearch(text:string,query:string):boolean{
  const haystack=normalizeMasterSearch(text);
  return normalizeMasterSearch(query).split(/\s+/).every(term=>haystack.includes(term));
}
export function masterSearchRowAttrs(...values:unknown[]):string{
  return 'data-master-search-row="'+esc(values.map(v=>String(v??'')).join(' '))+'"';
}
export function masterSearchHtml(id:string,resource:MasterDataResource,english:boolean):string{
  const label=resource==='accounts'?(english?'Search accounts':'Konto suchen'):resource==='categories'?(english?'Search categories':'Kategorie suchen'):(english?'Search payees':'Empfänger suchen');
  return '<label class="field master-search" for="'+esc(id)+'">'+label+'<input id="'+esc(id)+'" data-master-search type="search" autocomplete="off" placeholder="'+label+'" aria-label="'+label+'"></label>';
}
export function applyMasterSearch(input:HTMLInputElement):void{
  const list=input.closest<HTMLElement>('[data-master-list]');
  if(!list)return;
  const rows=list.querySelectorAll<HTMLElement>('[data-master-search-row]');
  let visible=0;
  rows.forEach(row=>{row.hidden=!matchesMasterSearch(row.getAttribute('data-master-search-row')??'',input.value);if(!row.hidden)visible++;});
  const empty=list.querySelector<HTMLElement>('.master-no-results');
  if(empty)empty.hidden=rows.length===0||visible>0;
}
export function masterCreateConfirmation(name:string,resource:MasterDataResource,english:boolean):string{
  const label=resource==='accounts'?(english?'account':'Konto'):resource==='categories'?(english?'category':'Kategorie'):(english?'payee':'Empfänger');
  return (english?'Create “'+name+'” as a new server '+label+'?':'„'+name+'“ wirklich als neues Server-'+label+' anlegen?')+
    '\n\n'+(english?'The local finance database remains unchanged.':'Die lokale Finanzdatenbank bleibt unverändert.');
}
export function masterDeleteConfirmation(name:string,english:boolean,server:boolean):string{
  return (english?'Permanently delete “'+name+'”?':'„'+name+'“ wirklich endgültig löschen?')+'\n\n'+
    (server?(english?'No financial transactions will be deleted. Referenced records are protected by the server.':'Es werden keine Finanzbuchungen gelöscht. Verwendete Stammdaten werden vom Server geschützt.'):(english?'Records referenced by transactions or recurring rules are protected.':'Stammdaten, die in Buchungen oder Regeln verwendet werden, bleiben geschützt.'));
}
