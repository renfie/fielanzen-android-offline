// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {emptyServerData,serverSettingsHtml,serverPageHtml} from '../preview/src/server-ui.js';
const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('mode switching is absent from the banner and available only in More with confirmation',()=>{
 const main=source('src/main.ts'),settings=source('src/server-ui.ts');
 assert.doesNotMatch(main,/Zu Lokal wechseln<\/button>/);
 assert.doesNotMatch(serverPageHtml(emptyServerData(),'home'),/server-switch-local/);
 const html=serverSettingsHtml(emptyServerData(),'system');
 assert.match(html,/Datenquelle wechseln/);
 assert.equal((html.match(/data-action="server-switch-local"/g)||[]).length,1);
 assert.match(main,/if\(view!=='settings'\)/);
 assert.match(main,/if\(remote\.pending\)/);
 assert.match(main,/if\(!window\.confirm\('Wirklich zum lokalen Modus wechseln/);
 assert.match(main,/try\{await switchToLocal\(\);\}/);
 assert.match(settings,/Zum lokalen Modus wechseln/);
});
test('pending write disables mode switching before confirmation',()=>{
 const pending={server:'https://example.net',method:'POST',path:'/api/mobile/v1/bookings',
   data:{},idempotencyKey:'d15094a1-262f-47e1-a6d7-8799ccc45b88',ifMatch:null,
   createdAt:'2026-12-07T12:00:00Z'};
 const html=serverSettingsHtml({...emptyServerData(),pending},'dark');
 assert.match(html,/data-action="server-switch-local" disabled/);
 assert.match(html,/offenen Server-Schreibauftrag/);
});

test('both local and server settings show screenshot controls, with real Android native bridge',()=>{
 const main=source('src/main.ts'),native=source('native/de/fielanzen/offline/FieLanzenAppLockPlugin.java');
 assert.match(main,/function screenshotSettingsHtml\(\):string/);
 assert.match(main,/<select id="screenshots-allowed">/);
 assert.match(main,/Blockieren \(empfohlen\)/);
 assert.match(main,/Zulassen/);
 assert.match(main,/\$\{screenshotSettingsHtml\(\)\}/);
 assert.match(main,/if\(target\.id==='screenshots-allowed'\)/);
 assert.match(main,/appLock\(\)\.setScreenshotsAllowed\(\{allowed\}\)/);
 assert.match(main,/window\.confirm\('Screenshots wirklich zulassen/);
 assert.match(main,/screenshotsAllowed=status\.screenshotsAllowed/);
 assert.match(main,/serverSettingsHtml\(remote,state\.settings\.theme\)\+appLockSettingsHtml\(\)/);
 assert.match(native,/@PluginMethod public void setScreenshotsAllowed\(PluginCall call\)/);
 assert.match(source('src/app-lock.ts'),/setScreenshotsAllowed\(options:\{allowed:boolean\}\)/);
});
test('native screenshot policy persists securely and maintains legacy app-lock defaults',()=>{
 const native=source('native/de/fielanzen/offline/FieLanzenAppLockPlugin.java');
 const script=source('scripts/configure-android.py');
 assert.match(native,/SCREENSHOTS_ALLOWED = "screenshots_allowed"/);
 assert.match(native,/getBoolean\(SCREENSHOTS_ALLOWED, !current\.getBoolean\(ENABLED, false\)\)/);
 assert.match(native,/putBoolean\(SCREENSHOTS_ALLOWED, allowed\)\.commit\(\)/);
 assert.match(native,/clearFlags\(WindowManager\.LayoutParams\.FLAG_SECURE\)/);
 assert.match(native,/addFlags\(WindowManager\.LayoutParams\.FLAG_SECURE\)/);
 assert.match(native,/setRecentsScreenshotEnabled\(false\)/);
 assert.match(native,/Build\.VERSION\.SDK_INT < Build\.VERSION_CODES\.TIRAMISU/);
 assert.match(script,/!FieLanzenAppLockPlugin\.screenshotsAllowed\(this\)/);
 assert.match(script,/setRecentsScreenshotEnabled\(false\)/);
 assert.match(script,/registerPlugin\(FieLanzenAppLockPlugin\.class\)/);
 assert.doesNotMatch(source('src/main.ts'),/localStorage\.setItem\('screenshots/);
});

test('version 0.2.3 includes substantive reviewed bilingual notes and native identity',()=>{
 const pkg=JSON.parse(source('package.json'));
 assert.equal(pkg.version,'0.2.3');
 assert.match(source('src/main.ts'),/APP_VERSION='0\.2\.3'/);
 assert.match(source('capacitor.config.ts'),/de\.fielanzen\.offline/);
 const notes=source('docs/releases/v0.2.3.md');
 assert.match(notes,/Änderungen \(Deutsch\)/);
 assert.match(notes,/Changes \(English\)/);
 assert.match(notes,/Screenshots/);
 assert.match(notes,/20300/);
 assert.match(notes,/SHA256/);
 assert.ok(notes.length>1700);
});
