// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {masterActionIcons,matchesMasterSearch,masterSearchRowAttrs,masterSearchHtml,applyMasterSearch,masterCreateConfirmation,masterDeleteConfirmation} from '../preview/src/master-list-ui.js';
import {emptyServerData,serverSettingsHtml} from '../preview/src/server-ui.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('confirmations contain real line breaks and no visible escape sequences in either language',()=>{
 for(const en of [false,true])for(const resource of ['accounts','categories','payees']){
  const text=masterCreateConfirmation('Test',resource,en);
  assert.equal(text.split('\n\n').length,2);
  assert.ok(text.includes('Test'));assert.ok(!text.includes('\\n'));
  for(const server of [false,true]){
   const del=masterDeleteConfirmation('Test',en,server);
   assert.equal(del.split('\n\n').length,2);assert.ok(!del.includes('\\n'));
  }
 }
 const main=read('src/main.ts');
 assert.match(main,/window\.confirm\(masterCreateConfirmation\(payload.title,resource,uiEnglish\(\)\)\)/);
 assert.match(main,/window\.confirm\(masterDeleteConfirmation\(row.name,en,true\)\)/);
});
test('search by name, ID, category parent and type with case and accents ignored',()=>{
 assert.equal(matchesMasterSearch('Walli Auto - Fahrzeuge 17 Ausgabe','FAHRZEUGE walli'),true);
 assert.equal(matchesMasterSearch('Bäckerei 232','BACKEREI 232'),true);
 assert.equal(matchesMasterSearch('Straße 9','strasse'),true);
 assert.equal(matchesMasterSearch('REWE 232','232'),true);
 assert.equal(matchesMasterSearch('REWE 232','EDEKA'),false);
 assert.equal(matchesMasterSearch('REWE 232','  '),true);
 assert.match(masterSearchRowAttrs('A"<&',12),/&quot;&lt;&amp;/);
});
test('search filters rows in place and shows no-match message without losing input',()=>{
 const rows=['REWE 232','EDEKA 233'].map(value=>({hidden:false,getAttribute:()=>value}));
 const empty={hidden:true};
 const list={querySelectorAll:()=>rows,querySelector:()=>empty};
 const input={value:'233',closest:()=>list};
 applyMasterSearch(input);assert.deepEqual(rows.map(r=>r.hidden),[true,false]);assert.equal(empty.hidden,true);
 input.value='missing';applyMasterSearch(input);assert.equal(empty.hidden,false);
 input.value='';applyMasterSearch(input);assert.deepEqual(rows.map(r=>r.hidden),[false,false]);assert.equal(empty.hidden,true);
});
test('accessible icon pairs and search fields for all six lists',()=>{
 for(const resource of ['account','category','payee'])for(const server of [false,true]){
  const action=(server?'server-':'')+resource,html=masterActionIcons(action,7,false);
  const prefix=server?'server-':'';
  assert.match(html,new RegExp('data-action=" '+prefix+'edit-'+resource+'"'.replace('" ','"')));
  assert.ok(html.includes('data-action="'+prefix+'delete-'+resource+'"'));
  assert.ok(html.includes('aria-label="Bearbeiten"'));assert.ok(html.includes('aria-label="Löschen"'));
  assert.equal((html.match(/<svg/g)||[]).length,2);
 }
 const data={...emptyServerData(),masterDataSupported:true,masterDataEditSupported:true,
  session:{role:'admin',financeMode:'web',access:'write',canWrite:true},
  accounts:[{id:1,name:'Giro',currency:'EUR',symbol:'€',decimals:2,balanceMinor:0,projectedBalanceMinor:0,active:true,includedInTotal:true,revision:'a'}],
  categories:[{id:2,name:'Auto',kind:'expense',revision:'b'},{id:3,name:'Walli',kind:'expense',parentId:2,revision:'c'}],
  payees:[{id:4,name:'REWE',revision:'d'}]};
 const html=serverSettingsHtml(data,'system');
 for(const res of ['account','category','payee']){
  const add=html.indexOf('data-action="server-add-'+res+'"'),search=html.indexOf('id="server-'+res+'-manage-search"'),edit=html.indexOf('data-action="server-edit-'+res+'"');
  assert.ok(add>=0&&add<search&&search<edit,res);
 }
 assert.match(html,/data-master-search-row="Walli 3 Auto expense Ausgabe Expense"/);
 const main=read('src/main.ts');
 for(const id of ['local-account-manage-search','category-search','payee-search'])assert.ok(main.includes(id));
 assert.match(main,/await storage.removeAccount\(id\)/);assert.match(main,/await storage.removeCategory\(id\)/);assert.match(main,/await storage.removePayee\(id\)/);
 assert.match(read('style.css'),/\.master-row-actions\{[^}]*flex-wrap:nowrap/);
 assert.match(read('style.css'),/\.master-list-row\[hidden\]/);
});
