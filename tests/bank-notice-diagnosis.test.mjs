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

test('existing encrypted diagnostics gain stable opaque IDs and review state, no actual booking action',()=>{
 const s=native('BankNoticeStore'),rules=native('BankNoticeRules'),bridge=native('FieLanzenBankNoticePlugin');
 assert.match(s,/row\.put\("id",row\.getString\("event"\)\)/);
 assert.match(s,/row\.put\("reviewState",row\.optString\("reviewState","open"\)\)/);
 assert.match(s,/BankNoticeRules\.reviewTransition\(previous,decision,row\.optBoolean\("possibleDuplicate",false\),acknowledgeDuplicate\)/);
 assert.match(s,/row\.put\("reviewState",decision\)/);
 assert.match(rules,/return !"simulated"\.equals\(decision\)\|\|!duplicate\|\|acknowledged/);
 assert.match(bridge,/reviewSuggestion\(PluginCall call\)/);
 assert.doesNotMatch(bridge,/getString\("(?:amount|account|category|payee|note)/);
});
test('booking screen integrates simulation only in both modes, separate from ordinary booking dialog',()=>{
 const s=read('src/main.ts'),ui=read('src/bank-notice-suggestions.ts');
 assert.match(s,/if\(view==='bookings'\)\{\s*app\.querySelector\('#content \.intro'\)\?\.insertAdjacentHTML\('afterend',bankNoticeSuggestionsHtml\(\)\)/);
 assert.match(s,/mountBankNoticeSuggestions\(suggestions,bankPreviewChoices,active\)/);
 const choices=s.slice(s.indexOf('function bankPreviewChoices'),s.indexOf('function render(): void'));
 assert.match(choices,/if\(serverMode\)/);
 assert.match(choices,/categoryPathOptions\(remote\.categories\)/);
 assert.match(choices,/categoryPathOptions\(state\.categories\)/);
 assert.doesNotMatch(choices,/await |fetch\(|storage\.|issueServerWrite/);
 assert.match(ui,/open\.filter\(r=>r\.test\),bank=open\.filter\(r=>!r\.test\)/);
 assert.match(ui,/reviewSuggestion\(\{id:row\.id!,decision:'simulated',acknowledgeDuplicate:input\.acknowledgeDuplicate\}\)/);
 assert.match(ui,/reviewSuggestion\(\{id:row\.id,decision:'dismissed'\}\)/);
 assert.doesNotMatch(ui,/\bstorage\.[a-zA-Z]+\(|fetch\(|createPendingWrite\(|issueServerWrite\(|saveBooking\(|addPayee\(|serverCreateDialog\(|bookingDialog\(/);
});

test('prefill keeps recognized fields but never guesses account or category',async()=>{
 const {prefillPreview,previewDate}=await import('../preview/src/bank-notice-preview.js');
 const timestamp=new Date(2026,11,24,16,7).getTime();
 const row={kind:'income',amountMinor:125000,postedAt:timestamp,payee:'Test-Arbeitgeber',possibleDuplicate:false};
 assert.deepEqual(prefillPreview(row),{
  kind:'income',amount:'1250,00',date:previewDate(timestamp),accountId:0,categoryId:0,categoryText:'',payee:'Test-Arbeitgeber',note:'',acknowledgeDuplicate:false
 });
 const ambiguous=prefillPreview({...row,kind:'unknown',amountMinor:null});
 assert.equal(ambiguous.kind,'');assert.equal(ambiguous.amount,'');
});
test('preview requires explicit EUR account, compatible category, valid date/amount and duplicate acknowledgment',async()=>{
 const {checkPreview,prefillPreview,previewAccounts}=await import('../preview/src/bank-notice-preview.js');
 const row={kind:'expense',amountMinor:4285,postedAt:new Date(2026,11,24,16,6).getTime(),payee:'REWE',possibleDuplicate:true};
 const choices={mode:'server',accounts:[{id:1,name:'Giro',active:true,currency:'EUR',decimals:2},
  {id:2,name:'USD',active:true,currency:'USD',decimals:2},{id:3,name:'Closed',active:false,currency:'EUR',decimals:2}],
  categories:[{id:7,name:'Einkauf / Lebensmittel',kind:'expense'},{id:8,name:'Gehalt',kind:'income'}],payees:[],categoryUsage:new Map(),payeeUsage:new Map()};
 assert.deepEqual(previewAccounts(choices).map(a=>a.id),[1]);
 const start=prefillPreview(row);
 const valid={...start,accountId:1,categoryId:7,categoryText:'Einkauf / Lebensmittel',acknowledgeDuplicate:true};
 assert.equal(checkPreview(valid,row,choices),null);
 for(const [changes,reason] of [[{acknowledgeDuplicate:false},'duplicate'],[{accountId:2},'account'],[{accountId:3},'account'],[{categoryId:8,categoryText:'Gehalt'},'category'],
  [{categoryText:'Einkauf'},'category'],[{date:'2026-02-31'},'date'],[{amount:'0,00'},'amount'],[{amount:'-42,85'},'amount'],[{kind:''},'kind']]){
  assert.equal(checkPreview({...valid,...changes},row,choices),reason);
 }
 assert.equal(checkPreview(valid,row,{...choices,mode:'local',accounts:[]}), 'account');
});
test('open proposal list includes previous dev.1 rows, separates test and real, excludes completed or malformed IDs',async()=>{
 const {openSuggestions}=await import('../preview/src/bank-notice-preview.js');
 const rows=[{id:'a'.repeat(64),test:true},{id:'b'.repeat(64),test:false,reviewState:'open'},
  {id:'c'.repeat(64),test:true,reviewState:'simulated'},{id:'d'.repeat(64),test:false,reviewState:'dismissed'},{id:'bad',test:true}];
 assert.deepEqual(openSuggestions(rows).map(r=>r.id),rows.slice(0,2).map(r=>r.id));
});
