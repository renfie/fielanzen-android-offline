// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import ts from 'typescript';
import {transformUi,translateFragment} from '../scripts/i18n-transform.mjs';
import {catalog} from '../scripts/i18n-catalog.mjs';
import {normalizeLanguage,effectiveLanguage} from '../preview/src/i18n.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('device language and explicit choice',()=>{
 assert.equal(normalizeLanguage('de'),'de');
 assert.equal(normalizeLanguage('en'),'en');
 assert.equal(normalizeLanguage('invalid'),'system');
 assert.equal(effectiveLanguage('system','de-DE'),'de');
 assert.equal(effectiveLanguage('system','en-GB'),'en');
 assert.equal(effectiveLanguage('system','fr-FR'),'en');
 assert.equal(effectiveLanguage('de','en-US'),'de');
 assert.equal(effectiveLanguage('en','de-DE'),'en');
});
test('catalog reuses dashboard terminology and includes Android-only labels',()=>{
 assert.ok(Object.keys(catalog).length>1000);
 for(const [de,en] of [['Übersicht','Overview'],['Neue Buchung','New transaction'],
 ['App-Sperre','App lock'],['Automatisch sperren nach','Automatically lock after'],
 ['Sprache','Language'],['Kontostand abgleichen','Reconcile balance']]){
   assert.equal(translateFragment(de),en);
 }
 assert.equal(translateFragment('  Konto  '),'  Account  ');
 assert.equal(translateFragment('Untranslated text'),'Untranslated text');
});
test('static UI labels change but interpolated account, category, note and field values remain intact',()=>{
 const tick=String.fromCharCode(96);
 const fixture='function draw(name,note){return '+tick+
 '<h1>Übersicht</h1><label>Konto<input id="account" value="$'+'{name}" placeholder="Name eingeben"></label>'+
 '<p>$'+'{name}</p><p>$'+'{note}</p><button data-action="save">Speichern</button>'+tick+';}';
 const result=transformUi(fixture,'/src/main.ts');
 assert.ok(result?.edits>0);
 const body=result.code.replace(/^import[^\n]+\n/,'');
 const draw=new Function('__fielaUiEnglish',body+'\nreturn draw;');
 const german=draw(()=>false)('Konto','Speichern');
 const english=draw(()=>true)('Konto','Speichern');
 assert.match(german,/<h1>Übersicht<\/h1>/);
 assert.match(english,/<h1>Overview<\/h1>/);
 assert.match(english,/<label>Account<input id="account" value="Konto" placeholder="Enter name">/);
 assert.match(english,/<p>Konto<\/p><p>Speichern<\/p>/);
 assert.match(english,/data-action="save">Save<\/button>/);
});
test('translated confirmation text does not change confirmation keywords or comparisons',()=>{
 const fixture="function run(){return window.prompt('Fällige Serverbuchung „'+rule.title+'“ wirklich erzeugen? Zur Bestätigung BUCHEN eingeben.')==='BUCHEN';}";
 const result=transformUi(fixture,'/src/main.ts');
 assert.ok(result?.code.includes('Type BUCHEN to confirm'));
 assert.ok(result?.code.includes("==='BUCHEN'"));
 assert.ok(result?.code.includes('rule.title'));
 assert.equal(transformUi("const note='Konto';",'src/database.ts'),null);
});
test('all transformed UI files still parse as TypeScript',()=>{
 for(const file of readdirSync(new URL('../src/',import.meta.url)).filter(p=>p.endsWith('.ts'))){
   const code=read('src/'+file),result=transformUi(code,'/src/'+file);
   if(!result)continue;
   const sf=ts.createSourceFile(file,result.code,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
   assert.deepEqual(sf.parseDiagnostics.map(d=>ts.flattenDiagnosticMessageText(d.messageText,' ')),[],file);
 }
});
test('one language setting for both modes, no data synchronization, documented release',()=>{
 const main=read('src/main.ts'),native=read('native/de/fielanzen/offline/FieLanzenAppLockPlugin.java');
 assert.match(main,/\$\{languageSettingsHtml\(\)\}/);
 assert.match(main,/serverSettingsHtml\(remote,state\.settings\.theme\)\+appLockSettingsHtml\(\)\+licenseSettingsHtml\(\)\+languageSettingsHtml\(\)/);
 assert.match(main,/saveLanguage\(target.value\);render\(\)/);
 assert.doesNotMatch(main,/window\.location\.reload\(/);
 assert.match(read('src/i18n.ts'),/localStorage\.setItem\(KEY,next\)/);
 assert.doesNotMatch(read('src/i18n.ts'),/fetch\(|apiCall\(|storage\.saveSettings/);
 assert.match(native,/setTitle\(english \? "Unlock FieLanzen"/);
 // Current release identity is checked in release-version.test.mjs.
 for(const p of ['CHANGELOG-OFFLINE.md','CHANGELOG-OFFLINE.en.md']){
   assert.match(read(p),/## 0\.2\.8(?: |\n)/);
   assert.match(read(p),/0\.2\.7/); // Superseded intermediate release.
 }
 const notes=read('docs/releases/v0.2.7.md');
 for(const marker of ['## Änderungen (Deutsch)','## Changes (English)','20700','SHA256'])assert.ok(notes.includes(marker));
 for(const p of ['.github/workflows/checks.yml','.github/workflows/android-apk.yml'])assert.match(read(p),/tests\/i18n\.test\.mjs/);
});
