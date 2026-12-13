// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {connectExistingLedger} from '../preview/src/sqlite-connection.js';
import {lockTimeoutOptions} from '../preview/src/app-lock-timeout.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
function mock(consistent,exists,opened){
 const calls=[];
 const db={isDBOpen:async()=>({result:opened}),open:async()=>{calls.push(['open']);}};
 return {calls,db,bridge:{
  checkConnectionsConsistency:async()=>{calls.push(['check']);return {result:consistent};},
  isConnection:async(...a)=>{calls.push(['exists',...a]);return {result:exists};},
  retrieveConnection:async(...a)=>{calls.push(['retrieve',...a]);return db;},
  createConnection:async(...a)=>{calls.push(['create',...a]);return db;}
 }};
}
test('already-open consistent SQLite connection is reused without reopening',async()=>{
 const {calls,db,bridge}=mock(true,true,true);
 assert.equal(await connectExistingLedger(bridge),db);
 assert.deepEqual(calls,[['check'],['exists','fielanzen_offline',false],['retrieve','fielanzen_offline',false]]);
});
test('stale native handle is reconciled, then the same database is opened',async()=>{
 const {calls,db,bridge}=mock(false,false,false);
 assert.equal(await connectExistingLedger(bridge),db);
 assert.deepEqual(calls,[['check'],['exists','fielanzen_offline',false],['create','fielanzen_offline',false,'no-encryption',1,false],['open']]);
});
test('fresh start opens the original database and native failures propagate',async()=>{
 const {calls,bridge}=mock(true,false,false);
 await connectExistingLedger(bridge);
 assert.equal(calls[2][1],'fielanzen_offline');
 bridge.checkConnectionsConsistency=async()=>{throw Error('native failure');};
 await assert.rejects(connectExistingLedger(bridge),/native failure/);
});
test('language change updates current view without reload or database access',()=>{
 const main=read('src/main.ts'),db=read('src/database.ts');
 const handler=main.slice(main.indexOf("if(target.id==='preferred-language')"),main.indexOf("if(target.id==='app-lock-timeout')"));
 assert.match(handler,/saveLanguage\(target.value\);render\(\)/);
 assert.doesNotMatch(handler,/location\.reload|openStorage\(|initializeAppData\(|storage\./);
 assert.match(db,/if\(!storagePromise\)/);
 assert.match(main,/if\(initializingAppData\)return/);
 assert.equal(lockTimeoutOptions(true)[3][1],'2 minutes (default)');
 assert.equal(lockTimeoutOptions(false)[3][1],'2 Minuten (Standard)');
});
