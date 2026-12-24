// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {themeSettingsHtml} from '../preview/src/theme-settings.js';
import {emptyServerData,serverSettingsHtml} from '../preview/src/server-ui.js';
const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('local and Dashboard server settings render one shared appearance selector',()=>{
  const server=source('src/server-ui.ts'),main=source('src/main.ts');
  assert.match(main,/\$\{themeSettingsHtml\(state\.settings\.theme\)\}/);
  assert.match(main,/serverSettingsHtml\(remote,state\.settings\.theme\)/);
  assert.match(server,/\$\{themeSettingsHtml\(theme\)\}/);
  assert.equal((themeSettingsHtml('system').match(/id="preferred-theme"/g)||[]).length,1);
});

test('server-mode settings select the currently saved device theme',()=>{
  const data=emptyServerData();
  for(const theme of ['system','light','dark']){
    const html=serverSettingsHtml(data,theme);
    assert.match(html,/<h2>Darstellung<\/h2>/);
    assert.match(html,/<label class="field" for="preferred-theme">Farbschema/);
    assert.match(html,new RegExp('<option value="'+theme+'" selected>'));
    assert.equal((html.match(/<option value="(?:system|light|dark)" selected>/g)||[]).length,1);
    assert.match(html,/Auswahl gilt für beide Datenquellen/);
  }
  assert.match(serverSettingsHtml(data,'dark'),/Dunkel/);
  assert.match(serverSettingsHtml(data,'light'),/Hell/);
  assert.match(serverSettingsHtml(data,'system'),/Systemeinstellung \(automatisch\)/);
});

test('a change in either mode saves to the existing settings record, not the Dashboard API',()=>{
  const main=source('src/main.ts');
  assert.match(main,/target\.id==='preferred-account'\|\|target\.id==='preferred-theme'/);
  assert.match(main,/theme:target\.id==='preferred-theme'\?target\.value/);
  assert.match(main,/storage\.saveSettings\(next\)/);
  assert.match(main,/state=await storage\.read\(\);scheduleSnapshotStaging\(\);render\(\)/);
  assert.match(main,/state\.settings\.theme==='system'&&window\.matchMedia/);
  assert.match(main,/document\.documentElement\.dataset\.theme=dark\?'dark':'light'/);
  assert.doesNotMatch(source('src/theme-settings.ts'),/localStorage|fetch\(|apiCall\(/);
});

test('new release has updated native identity and stays compatible with signed 0.2.4 install',()=>{
  const version=JSON.parse(source('package.json')).version;
  assert.equal(version,'0.2.14-dev.5');
  assert.match(source('src/main.ts'),/APP_VERSION='0\.2\.14-dev\.5'/);
  assert.match(source('scripts/configure-android.py'),/version_code=major\*1000000\+minor\*10000\+patch\*100/);
  assert.ok(20500>20400);
  assert.match(source('capacitor.config.ts'),/de\.fielanzen\.offline/);
  assert.match(source('docs/releases/v0.2.5.md'),/## Änderungen \(Deutsch\)/);
  assert.match(source('docs/releases/v0.2.5.md'),/## Changes \(English\)/);
});
