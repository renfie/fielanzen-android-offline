// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareMasterDataBody,createMasterDataPending,masterDataCapability,masterDataErrorStatusIsDefinitive}
 from '../preview/src/server-master-data.js';
import {parseCategories,parseCurrencies,parsePending} from '../preview/src/dashboard-protocol.js';
import {emptyServerData,serverSettingsHtml} from '../preview/src/server-ui.js';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('capability is optional and exactly true, never guessed for older servers',()=>{
 for(const bad of [{},null,{features:{master_data_write:false}},
                   {features:{master_data_write:'true'}},{features:null}]){
  assert.equal(masterDataCapability(bad),false);
 }
 assert.equal(masterDataCapability({features:{master_data_write:true}}),true);
});

test('server management uses explicit privilege-aware buttons and no local writes',()=>{
 const empty=emptyServerData();
 const old=serverSettingsHtml(empty,'system');
 assert.doesNotMatch(old,/data-action="server-add-(account|category|payee)"/);
 assert.match(old,/Mobile-API aktualisieren/);
 const accounts=[{id:1,name:'Giro',currency:'EUR',symbol:'€',decimals:2,
  balanceMinor:20000,projectedBalanceMinor:20000,active:true,includedInTotal:true}];
 const api={...empty,accounts,masterDataSupported:true,session:{
  financeMode:'web',access:'write',canWrite:true,role:'admin'}};
 const admin=serverSettingsHtml(api,'light');
 for(const name of ['account','category','payee'])
   assert.match(admin,new RegExp('data-action="server-add-'+name+'"'));
 const editor=serverSettingsHtml({...api,session:{...api.session,role:'editor'}},'dark');
 assert.doesNotMatch(editor,/data-action="server-add-account"/);
 assert.match(editor,/data-action="server-add-category"/);
 assert.match(editor,/data-action="server-add-payee"/);
 const readonly=serverSettingsHtml({...api,session:{...api.session,canWrite:false}},'system');
 assert.doesNotMatch(readonly,/data-action="server-add-(account|category|payee)"/);
 const pending={server:'https://example.com',method:'POST',path:'/api/mobile/v1/payees',
  data:{title:'Test'},idempotencyKey:'d15094a1-262f-47e1-a6d7-8799ccc45b88',
  createdAt:'2026-12-13T18:00:00Z'};
 const blocked=serverSettingsHtml({...api,pending},'system');
 assert.doesNotMatch(blocked,/data-action="server-add-(account|category|payee)"/);
});

test('currency list and hierarchical category fields are strictly parsed',()=>{
 const currency=parseCurrencies({items:[{code:'EUR',symbol:'€',decimals:2},
  {code:'ISK',symbol:'kr',decimals:0}]});
 assert.deepEqual(currency.map(c=>c.decimals),[2,0]);
 assert.throws(()=>parseCurrencies({items:[{code:'eur',symbol:'€',decimals:2}]}));
 const cats=parseCategories({items:[
  {id:10,name:'Einkauf',kind:'expense',parent_id:null},
  {id:11,name:'Lebensmittel',kind:'expense',parent_id:10}]});
 assert.equal(cats[0].parentId,null);
 assert.equal(cats[1].parentId,10);
 assert.throws(()=>parseCategories({items:[{id:11,name:'Falsch',kind:'expense',parent_id:-4}]}));
});

test('account, category and payee payloads are explicit and validated',()=>{
 assert.deepEqual(prepareMasterDataBody('accounts','  Sparen  ',{currencyCode:'EUR'}),
                  {title:'Sparen',currency_code:'EUR'});
 assert.deepEqual(prepareMasterDataBody('categories',' Haus ',{kind:'expense',parentId:12}),
                  {title:'Haus',kind:'expense',parent_id:12});
 assert.deepEqual(prepareMasterDataBody('categories','Lohn',{kind:'income'}),
                  {title:'Lohn',kind:'income'});
 assert.deepEqual(prepareMasterDataBody('payees','  REWE '),{title:'REWE'});
 for(const fn of [
  ()=>prepareMasterDataBody('accounts','   ',{currencyCode:'EUR'}),
  ()=>prepareMasterDataBody('accounts','Giro',{currencyCode:'eur'}),
  ()=>prepareMasterDataBody('categories','Einkauf',{kind:'transfer'}),
  ()=>prepareMasterDataBody('categories','Haus',{kind:'expense',parentId:-2}),
  ()=>prepareMasterDataBody('payees','a'.repeat(121))
 ])assert.throws(fn);
});

test('UUID requests are parseable after encrypted persistence and never auto-recreated',()=>{
 for(const [resource,data] of [
  ['accounts',{title:'Giro',currency_code:'EUR'}],
  ['categories',{title:'Haus',kind:'expense'}],
  ['payees',{title:'Bäcker'}]
 ]){
  const p=createMasterDataPending('https://finance.example.com',resource,data);
  assert.match(p.idempotencyKey,/^[0-9a-f]{8}-/);
  assert.equal(p.path,'/api/mobile/v1/'+resource);
  assert.equal(p.method,'POST');
  assert.deepEqual(parsePending(JSON.stringify(p)),p);
 }
 for(const status of [400,401,403,404,409,422])assert.equal(masterDataErrorStatusIsDefinitive(status),true);
 for(const status of [0,408,429,500,502,503,504])assert.equal(masterDataErrorStatusIsDefinitive(status),false);
});

test('Android server-mode dialog sends only authorized master data, no local SQLite operations',()=>{
 const main=read('src/main.ts'),api=read('src/dashboard-api.ts');
 assert.match(main,/function serverMasterDataDialog\(resource:MasterDataResource\)/);
 assert.match(main,/createMasterDataPending\(remote\.server,resource,payload\)/);
 assert.match(main,/await issueServerWrite\(request\)/);
 assert.match(main,/resource==='accounts'&&remote\.session\.role!=='admin'/);
 assert.match(main,/remote\.pending\|\|serverWriteBusy/);
 assert.match(main,/masterDataSupported\?client\.currencies\(\):Promise\.resolve\(\[\]\)/);
 assert.match(main,/masterDataErrorStatusIsDefinitive\(error\.status\)/);
 assert.match(api,/masterDataSupported\(\):Promise<boolean>/);
 assert.doesNotMatch(read('src/server-master-data.ts'),/storage\.save|storage\.add|localStorage|fetch\(/);
});

test('version 0.2.5 includes the full German and English documentation',()=>{
 assert.equal(JSON.parse(read('package.json')).version,'0.2.5');
 assert.match(read('src/main.ts'),/APP_VERSION='0\.2\.5'/);
 const notes=read('docs/releases/v0.2.5.md');
 for(const marker of ['## Änderungen (Deutsch)','## Changes (English)',
  'Stammdaten','Master data','20500','SHA256'])assert.ok(notes.includes(marker),marker);
 assert.match(read('CHANGELOG-OFFLINE.md'),/## 0\.2\.5/);
 assert.match(read('CHANGELOG-OFFLINE.en.md'),/## 0\.2\.5/);
 assert.match(read('README.de.md'),/0\.2\.5/);
 assert.match(read('README.md'),/0\.2\.5/);
});
