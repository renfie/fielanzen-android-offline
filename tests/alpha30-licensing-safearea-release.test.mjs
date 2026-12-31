// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read = (p) => readFileSync(new URL('../'+p,import.meta.url), 'utf8');
test('Native Android content root alone handles all system insets',()=>{
 const cfg=read('scripts/configure-android.py');
 assert.match(cfg,/WindowCompat.setDecorFitsSystemWindows\(getWindow\(\), false\)/);
 assert.match(cfg,/android\.R\.id\.content/);
 assert.match(cfg,/WindowInsetsCompat\.Type\.systemBars\(\)/);
 assert.match(cfg,/WindowInsetsCompat\.Type\.displayCutout\(\)/);
 assert.match(cfg,/WindowInsetsCompat\.Type\.ime\(\)/);
 assert.match(cfg,/view\.setPadding\(system\.left, system\.top, system\.right, bottom\)/);
 assert.doesNotMatch(cfg,/getLocationOnScreen/);
 assert.match(read('capacitor.config.ts'),/insetsHandling: 'disable'/);
 const css=read('style.css');
 assert.match(css,/html\.native-android\{--ui-safe-top:0px;--ui-safe-bottom:0px;/);
 assert.match(css,/safe-area-inset-top/);
 assert.match(css,/safe-area-inset-bottom/);
});
test('GPL v2 rights and duties are directly visible in both settings views',()=>{
 const s=read('src/main.ts');
 assert.match(s,/GPLv2 · Rechte & Pflichten/);
 assert.match(s,/Deine Rechte/);
 assert.match(s,/Deine Pflichten bei Weitergabe/);
 assert.match(s,/Private Änderungen nur für dich verwenden/);
 assert.match(s,/\$\{esc\(gplText\)\}/);
 assert.match(s,/serverSettingsHtml\(remote,state\.settings\.theme\)\+appLockSettingsHtml\(\)\+licenseSettingsHtml\(\)/);
 assert.match(s,/\$\{licenseSettingsHtml\(\)\}/);
});
test('Android alpha 30 keeps the package identity and finance export calls',()=>{
 const currentVersion=JSON.parse(read('package.json')).version;
 assert.match(currentVersion, /^(?:\d+\.\d+\.\d+|0\.1\.0-alpha\.\d+|0\.2\.14-dev\.[1-9][0-9]?)$/);
 assert.match(read('capacitor.config.ts'),/de\.fielanzen\.offline/);
 assert.ok(read('src/main.ts').includes("export const APP_VERSION='"+currentVersion+"'"));
 assert.equal((read('src/main.ts').match(/exportFinancistoCompatible\(state\)/g)||[]).length,4);
});

test('native status bar remains visible with matching icon contrast on old and edge-to-edge Android',()=>{
 const cfg=read('scripts/configure-android.py');
 const cap=read('capacitor.config.ts');
 // Capacitor initializes and restores its own style, so it must agree
 // with the native activity and must not hide the status bar.
 assert.match(cap,/SystemBars: \{ insetsHandling: 'disable', style: 'LIGHT', hidden: false \}/);
 assert.match(cfg,/contentRoot\.setBackgroundColor\(Color\.WHITE\)/);
 assert.match(cfg,/contentRoot\.setBackgroundColor\(Color\.WHITE\);\s*restoreSystemBars\(\);/);
 assert.match(cfg,/window\.clearFlags\(WindowManager\.LayoutParams\.FLAG_FULLSCREEN\)/);
 assert.match(cfg,/Build\.VERSION\.SDK_INT < 35[\s\S]*?window\.setStatusBarColor\(Color\.WHITE\)/);
 assert.match(cfg,/bars\.setAppearanceLightStatusBars\(true\)/);
 assert.match(cfg,/bars\.show\(WindowInsetsCompat\.Type\.statusBars\(\)\)/);
 assert.match(cfg,/onResume\(\) \{\s*super\.onResume\(\);\s*restoreSystemBars\(\);/);
 assert.match(cfg,/onWindowFocusChanged\(boolean hasFocus\) \{\s*super\.onWindowFocusChanged\(hasFocus\);\s*if \(hasFocus\) restoreSystemBars\(\);/);
 assert.match(cfg,/window\.setNavigationBarColor\(Build\.VERSION\.SDK_INT >= Build\.VERSION_CODES\.O\s*\? Color\.WHITE : Color\.BLACK\)/);
 // Keep screen-capture protection as well as native inset/keyboard handling.
 assert.match(cfg,/FLAG_SECURE/);
 assert.match(cfg,/Math\.max\(system\.bottom, keyboard\.bottom\)/);
});
