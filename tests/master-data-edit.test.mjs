// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {masterDataEditCapability,canEditMasterData,createMasterDataMutation,prepareMasterDataEdit,masterDataErrorStatusIsDefinitive} from '../preview/src/server-master-data.js';
import {parseAccounts,parseCategories,parsePayees,parsePending} from '../preview/src/dashboard-protocol.js';
import {emptyServerData,serverSettingsHtml} from '../preview/src/server-ui.js';
import {mobileWriteBody} from '../preview/src/server-write-payload.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const admin={role:'admin',financeMode:'web',access:'write',canWrite:true};
const editor={...admin,role:'editor'};
const acc={id:1,name:'Giro',currency:'EUR',symbol:'€',decimals:2,balance_minor:100,active:true,revision:'a1'};
const cat={id:2,name:'Obst',kind:'expense',parent_id:3,revision:'c2'};
const payee={id:4,name:'REWE',revision:'p4'};
test('edit capability independent of creation and strict role/revision guards',()=>{
 assert.equal(masterDataEditCapability({features:{master_data_write:true}}),false);
 assert.equal(masterDataEditCapability({features:{master_data_edit_delete:'true'}}),false);
 assert.equal(masterDataEditCapability({features:{master_data_edit_delete:true}}),true);
 assert.equal(canEditMasterData('accounts',true,admin,false,'a1'),true);
 assert.equal(canEditMasterData('accounts',true,editor,false,'a1'),false);
 assert.equal(canEditMasterData('categories',true,editor,false,'c2'),true);
 assert.equal(canEditMasterData('payees',true,{...admin,role:'viewer'},false,'p4'),false);
 for(const rev of [undefined,'','a\nb','x'.repeat(151)])assert.equal(canEditMasterData('payees',true,admin,false,rev),false);
 assert.equal(canEditMasterData('payees',true,admin,true,'p4'),false);
 assert.equal(canEditMasterData('payees',true,{...admin,access:'read'},false,'p4'),false);
});
test('read lists remain backward compatible; missing revisions never enable editing',()=>{
 assert.equal(parseAccounts({items:[acc]})[0].revision,'a1');
 assert.equal(parseCategories({items:[cat]})[0].parentId,3);
 assert.equal(parseCategories({items:[cat]})[0].revision,'c2');
 assert.equal(parsePayees({items:[payee]})[0].revision,'p4');
 assert.equal(parsePayees({items:[{...payee,revision:undefined}]})[0].revision,undefined);
 const data={...emptyServerData(),session:admin,masterDataSupported:true,masterDataEditSupported:true,
  accounts:parseAccounts([acc]),categories:parseCategories([cat]),payees:parsePayees([payee])};
 for(const role of ['admin','editor','viewer']){
   const html=serverSettingsHtml({...data,session:{...admin,role}},'system');
   for(const resource of ['account','category','payee']){
     const permitted=role==='admin'||(role==='editor'&&resource!=='account');
     for(const action of ['edit','delete'])assert.equal(html.includes('data-action="server-'+action+'-'+resource+'"'),permitted);
   }
 }
 const old=serverSettingsHtml({...data,masterDataEditSupported:false},'system');
 assert.doesNotMatch(old,/data-action="server-(edit|delete)-(account|category|payee)"/);
 assert.match(old,/data-action="server-add-account"/);
 assert.doesNotMatch(serverSettingsHtml({...data,loading:true},'system'),/data-action="server-(edit|delete)-(account|category|payee)"/);
 assert.doesNotMatch(serverSettingsHtml({...data,payees:[{id:4,name:'REWE'}]},'system'),/data-action="server-edit-payee"/);
});
test('PUT and DELETE use title only or empty object, stable UUID and revision',()=>{
 for(const resource of ['accounts','categories','payees']){
  const p=createMasterDataMutation('https://finance.example.com',resource,'PUT',4,'rev-7',' Neu ');
  assert.equal(p.path,'/api/mobile/v1/'+resource+'/4');
  assert.equal(p.ifMatch,'rev-7');
  assert.deepEqual(p.data,{title:'Neu'});
  assert.deepEqual(parsePending(JSON.stringify(p)),p);
  const del=createMasterDataMutation('https://finance.example.com',resource,'DELETE',4,'rev-7');
  assert.deepEqual(mobileWriteBody(del),{});
  assert.deepEqual(parsePending(JSON.stringify(del)),del);
  assert.throws(()=>parsePending(JSON.stringify({...del,ifMatch:undefined})));
  assert.throws(()=>parsePending(JSON.stringify({...del,data:{cascade:true}})));
  assert.throws(()=>parsePending(JSON.stringify({...p,data:{title:'Neu',balance_minor:0}})));
  assert.throws(()=>parsePending(JSON.stringify({...p,method:'POST'})));
 }
 assert.throws(()=>prepareMasterDataEdit('payees','\n'));
 assert.throws(()=>prepareMasterDataEdit('categories','a'.repeat(101)));
 assert.throws(()=>createMasterDataMutation('https://example.com','accounts','DELETE',0,'x'));
 for(const code of [409,412,428])assert.equal(masterDataErrorStatusIsDefinitive(code),true);
 for(const code of [0,408,429,500])assert.equal(masterDataErrorStatusIsDefinitive(code),false);
});
test('server dialog uses server writes only and explicit confirmation',()=>{
 const main=read('src/main.ts');
 const section=main.slice(main.indexOf('function serverMasterMutation('),main.indexOf('function serverCreateDialog('));
 assert.match(section,/window\.confirm/);
 assert.match(section,/await issueServerWrite\(request\)/);
 assert.match(section,/createMasterDataMutation/);
 assert.match(section,/revision!==revision/);
 assert.doesNotMatch(section,/storage\.|showDialog\(/);
 assert.match(main,/masterDataEditSupported=false/);
 assert.match(main,/!repeat&&isMasterDataItemPath/);
 assert.match(read('src/dashboard-api.ts'),/headers\['If-Match'\]=p.ifMatch/);
 for(const p of ['README.md','README.de.md','CHANGELOG-OFFLINE.md','CHANGELOG-OFFLINE.en.md'])assert.match(read(p),/0\.2\.9/);
});
