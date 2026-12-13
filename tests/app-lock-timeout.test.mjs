// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {LOCK_TIMEOUT_OPTIONS,normalizeLockTimeout,backgroundExpired} from '../preview/src/app-lock-timeout.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('grace periods, exact boundary, suspended clocks and immediate lock',()=>{
 assert.deepEqual(LOCK_TIMEOUT_OPTIONS.map(([s])=>s),[0,30,60,120,300,600,900]);
 const start={wallMs:1000,monotonicMs:50};
 assert.equal(backgroundExpired(start,{wallMs:120999,monotonicMs:500},120),false);
 assert.equal(backgroundExpired(start,{wallMs:121000,monotonicMs:500},120),true);
 assert.equal(backgroundExpired(start,{wallMs:1001,monotonicMs:120050},120),true);
 assert.equal(backgroundExpired(start,start,0),true);
 assert.equal(backgroundExpired(start,{wallMs:999,monotonicMs:51},120),true);
 assert.equal(backgroundExpired(start,{wallMs:NaN,monotonicMs:51},120),true);
 for(const invalid of [-1,3,'120',undefined,NaN])assert.equal(normalizeLockTimeout(invalid),0);
});
test('native private preference, shared settings and non-destructive privacy modal',()=>{
 const main=read('src/main.ts'),native=read('native/de/fielanzen/offline/FieLanzenAppLockPlugin.java');
 assert.match(native,/DEFAULT_TIMEOUT_SECONDS = 120/);
 assert.match(native,/putInt\(TIMEOUT_SECONDS, seconds\)\.commit\(\)/);
 assert.match(main,/setTimeoutSeconds\(\{seconds\}\)/);
 assert.match(main,/if\(appUnlockInProgress\|\|backgroundStamp!==null\)return/);
 assert.match(main,/backgroundExpired\(stamp,/);
 assert.match(main,/cover\.showModal\(\)/);
 assert.match(main,/cover\.addEventListener\('cancel',e=>e\.preventDefault\(\)\)/);
 assert.doesNotMatch(main,/querySelectorAll<HTMLDialogElement>\('dialog\[open\]'\)\.forEach/);
 assert.match(main,/dialog\[open\]:not\(#app-privacy-cover\)/);
 assert.match(main,/appLockEnabled&&backgroundStamp!==null/);
 assert.match(read('style.css'),/app-privacy-covered dialog:not\(#app-privacy-cover\)/);
 assert.match(main,/if\(appLockEnabled\)\{appUnlocked=false;renderLocked\(\)/);
 assert.match(main,/App\.addListener\('pause',\(\)=>backgroundApp\(\)\)/);
 assert.match(main,/App\.addListener\('resume',\(\)=>foregroundApp\(\)\)/);
});
test('regular 0.2.6 release docs and workflow coverage',()=>{
 assert.equal(JSON.parse(read('package.json')).version,'0.2.6');
 assert.match(read('src/main.ts'),/APP_VERSION='0\.2\.6'/);
 for(const p of ['README.md','README.de.md','CHANGELOG-OFFLINE.md','CHANGELOG-OFFLINE.en.md'])assert.match(read(p),/0\.2\.6/);
 const notes=read('docs/releases/v0.2.6.md');
 for(const marker of ['## Änderungen (Deutsch)','## Changes (English)','20600','SHA256'])assert.ok(notes.includes(marker));
 for(const p of ['.github/workflows/checks.yml','.github/workflows/android-apk.yml'])assert.match(read(p),/tests\/app-lock-timeout\.test\.mjs/);
});
