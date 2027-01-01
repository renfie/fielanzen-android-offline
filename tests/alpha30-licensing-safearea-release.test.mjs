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

test('Native system bars remain visible and synchronize with app theme and lifecycle',()=>{
 const cfg=read('scripts/configure-android.py');
 const cap=read('capacitor.config.ts');
 const main=read('src/main.ts');
 const plugin=read('native/de/fielanzen/offline/FieLanzenSystemBarsPlugin.java');
 // The built-in plugin must not hide bars or install another inset handler.
 assert.match(cap,/SystemBars: \{ insetsHandling: 'disable', style: 'DEFAULT', hidden: false \}/);
 assert.match(main,/document\.documentElement\.dataset\.theme=dark\?'dark':'light';\s*syncNativeSystemBars\(state\.settings\.theme,dark\)/);
 assert.match(main,/matchMedia\('\(prefers-color-scheme: dark\)'\)\.addEventListener\('change'/);
 assert.match(cfg,/registerPlugin\(FieLanzenSystemBarsPlugin\.class\)/);
 assert.match(plugin,/activity\.runOnUiThread\(\(\) -> \{\s*activity\.setSystemBarTheme\(theme, dark\)/);
 assert.match(cfg,/DARK_CHROME = 0xff242e37/);
 assert.match(read('style.css'),/html\[data-theme="dark"\] \.top,html\[data-theme="dark"\] \.nav,[\s\S]*?background:#242e37/);
 assert.match(cfg,/int background = systemBarsDark \? DARK_CHROME : Color\.WHITE/);
 assert.match(cfg,/root\.setBackgroundColor\(background\)/);
 assert.match(cfg,/systemBarsDark = "dark"\.equals\(theme\) \|\| \("system"\.equals\(theme\) && dark\)/);
 assert.match(cfg,/getSharedPreferences\(APPEARANCE_PREFS, MODE_PRIVATE\)\.getString\("theme", "system"\)/);
 assert.match(cfg,/contentRoot\.post\(\(\) -> \{\s*restoreSystemBars\(\);\s*ViewCompat\.requestApplyInsets/);
 assert.match(cfg,/window\.clearFlags\(WindowManager\.LayoutParams\.FLAG_FULLSCREEN\)/);
 assert.match(cfg,/Build\.VERSION\.SDK_INT < 35[\s\S]*?window\.setStatusBarColor\(background\)/);
 assert.match(cfg,/bars\.setAppearanceLightStatusBars\(!systemBarsDark\)/);
 assert.match(cfg,/bars\.setAppearanceLightNavigationBars\(!systemBarsDark && Build\.VERSION\.SDK_INT >= Build\.VERSION_CODES\.O\)/);
 assert.match(cfg,/bars\.show\(WindowInsetsCompat\.Type\.statusBars\(\)\)/);
 assert.match(cfg,/super\.onConfigurationChanged\(newConfig\);\s*if \("system"\.equals\(systemBarTheme\)\) systemBarsDark = systemDark\(newConfig\);\s*restoreSystemBars\(\);/);
 assert.match(cfg,/onResume\(\) \{\s*super\.onResume\(\);\s*restoreSystemBars\(\);/);
 assert.match(cfg,/onWindowFocusChanged\(boolean hasFocus\) \{\s*super\.onWindowFocusChanged\(hasFocus\);\s*if \(hasFocus\) restoreSystemBars\(\);/);
 assert.match(cfg,/window\.setNavigationBarColor\(Build\.VERSION\.SDK_INT >= Build\.VERSION_CODES\.O\s*\? background : Color\.BLACK\)/);
 assert.match(cfg,/FLAG_SECURE/);
 assert.match(cfg,/Math\.max\(system\.bottom, keyboard\.bottom\)/);
});
test('Native appearance synchronization coalesces renders and preserves the latest theme',async()=>{
 const {createSystemBarSync}=await import('../preview/src/system-bars.js');
 const sent=[],pending=[];
 const sync=createSystemBarSync(value=>{sent.push(value);return new Promise(resolve=>pending.push(resolve));},error=>{throw error;});
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 sync('light',false);sync('light',false);sync('system',false);sync('dark',true);
 assert.deepEqual(sent,[{theme:'light',dark:false}]);
 pending.shift()();await tick();
 assert.deepEqual(sent,[{theme:'light',dark:false},{theme:'dark',dark:true}]);
 pending.shift()();await tick();
 sync('dark',true);await tick();assert.equal(sent.length,2);
 // Same effective color but different preference still has to be persisted.
 sync('system',true);assert.deepEqual(sent.at(-1),{theme:'system',dark:true});
 pending.shift()();await tick();
 sync('system',false);assert.deepEqual(sent.at(-1),{theme:'system',dark:false});
 pending.shift()();await tick();
});
test('A failed native appearance write is retried on the next render',async()=>{
 const {createSystemBarSync}=await import('../preview/src/system-bars.js');
 const sent=[],errors=[];
 const sync=createSystemBarSync(async value=>{sent.push(value);if(sent.length===1)throw Error('not ready');},error=>errors.push(error));
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 sync('dark',true);await tick();
 assert.equal(errors.length,1);
 sync('dark',true);await tick();
 assert.equal(sent.length,2);
 sync('dark',true);await tick();assert.equal(sent.length,2);
});
