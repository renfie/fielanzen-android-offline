// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const native=f=>read('native/de/fielanzen/offline/'+f+'.java');
test('listener checks supported package and opt-in before accessing extras',()=>{
 const s=native('FieLanzenBankNoticeListener');
 assert.ok(s.indexOf('BankNoticeProfiles.byPackage(source)')<s.indexOf('notice.extras'));
 assert.ok(s.indexOf('BankNoticeStore.enabled(this,profile.id)')<s.indexOf('notice.extras'));
 assert.match(s,/if\(!bank&&!getPackageName\(\).equals\(source\)\)return/);
 assert.match(s,/FLAG_GROUP_SUMMARY/);
 assert.match(s,/BankNoticeRules.sensitive\(/);
 assert.doesNotMatch(s,/getActiveNotifications\(/);
 assert.match(native('BankNoticeStore'),/getBoolean\(ENABLED\+providerId,false\)/);
 assert.match(native('BankNoticeStore'),/AES\/GCM\/NoPadding/);
 assert.match(native('BankNoticeStore'),/AndroidKeyStore/);
});
test('diagnostic modules do not import finance state, network or booking write APIs',()=>{
 for(const s of ['BankNoticeRules','BankNoticeProfiles','BankNoticeStore','FieLanzenBankNoticeListener','FieLanzenBankNoticePlugin'].map(native)){
   assert.doesNotMatch(s,/import\s+(?:java\.net\.|okhttp|android\.database|.*SQLite)|\/api\/mobile|createBooking\(|insertBooking\(/);
 }
 assert.doesNotMatch(read('src/bank-notice-ui.ts'),/fetch\(|createBooking\(|insertBooking\(|saveBooking\(/);
});
test('test APK has isolated non-publishing workflow and explicit native flag',()=>{
 const ci=read('.github/workflows/bank-notice-test.yml');
 assert.match(ci,/branches: \['test\/bank-notifications'\]/);
 assert.match(ci,/contents: read/);
 assert.doesNotMatch(ci,/gh release|contents: write|tags:|workflow_dispatch/);
 assert.match(ci,/--notification-test/);
 assert.match(ci,/ANDROID_KEYSTORE_BASE64/);
 assert.match(ci,/actions\/upload-artifact/);
 const setup=read('scripts/configure-android.py');
 assert.match(setup,/if notification_test:/);
 assert.match(setup,/BIND_NOTIFICATION_LISTENER_SERVICE/);
 assert.match(setup,/android:exported="false"/);
 assert.match(setup,/version_code=21300\+int/);
 assert.match(read('src/main.ts'),/bankNoticeSettingsHtml\(/);
});
