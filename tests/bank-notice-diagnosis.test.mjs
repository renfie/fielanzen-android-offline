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
 assert.match(s,/mountBankNoticeSuggestions\(suggestions,bankPreviewChoices,active,bankMappingScope\)/);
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

test('mapping uses exact provider/direction/normalized merchant and never guesses a different master datum',async()=>{
 const {emptyMappings,setAccountMapping,setMerchantRule,resolveMapping,findMerchantRule}=await import('../preview/src/bank-notice-mapping.js');
 const choices={mode:'server',accounts:[{id:1,name:'Testkonto',currency:'EUR',active:true,decimals:2}],
  categories:[{id:7,name:'Einkauf / Lebensmittel',kind:'expense'},{id:8,name:'Gehalt',kind:'income'}],
  payees:[{id:9,name:'REWE Markt'}],categoryUsage:new Map(),payeeUsage:new Map()};
 const row={test:true,providerId:'test',kind:'expense',amountMinor:4285,postedAt:new Date(2026,11,24,16,6).getTime(),payee:' REWE ',reason:'provisional',repeatCount:0,possibleDuplicate:false};
 let m=setAccountMapping(emptyMappings(),'test',{id:1,name:'Testkonto'});
 const rule={providerId:'test',kind:'expense',merchant:'rewe',category:{id:7,name:'Einkauf / Lebensmittel'},payee:{id:9,name:'REWE Markt'}};
 m=setMerchantRule(m,rule);
 const result=resolveMapping(row,m,choices);
 assert.equal(result.ready,true);
 assert.equal(result.input.accountId,1);
 assert.equal(result.input.categoryId,7);
 assert.equal(result.input.payee,'REWE Markt');
 assert.equal(findMerchantRule(m,'test','expense','  REWE  '),rule);
 for(const changed of [{test:false,providerId:'comdirect'},{kind:'income'},{payee:'REWE Express'},{payee:''}]){
  const next=resolveMapping({...row,...changed},m,choices);
  assert.equal(next.input.categoryId,0);assert.equal(next.ready,false);
 }
 for(const changed of [{possibleDuplicate:true},{repeatCount:2},{reason:'multiple_amounts'},{amountMinor:null}]){
  assert.equal(resolveMapping({...row,...changed},m,choices).ready,false);
 }
 const stale=resolveMapping(row,m,{...choices,categories:[{id:7,name:'Andere Kategorie',kind:'expense'}]});
 assert.equal(stale.stale,true);assert.equal(stale.input.categoryId,0);assert.equal(stale.ready,false);
 const inactive=resolveMapping(row,m,{...choices,accounts:[{...choices.accounts[0],active:false}]});
 assert.equal(inactive.input.accountId,0);assert.equal(inactive.ready,false);
 const duplicateRules={...m,rules:[rule,{...rule,merchant:'REWE'}]};
 assert.equal(resolveMapping(row,duplicateRules,choices).ready,false);
});
test('learning requires an explicit valid input and known original direction, rejects ambiguity and maps test separately',async()=>{
 const {learnedRule,canLearnMapping}=await import('../preview/src/bank-notice-mapping.js');
 const row={test:true,providerId:'test',kind:'expense',amountMinor:4285,postedAt:new Date(2026,11,24,16,6).getTime(),payee:'REWE',reason:'provisional',repeatCount:0,possibleDuplicate:false};
 const choices={mode:'local',accounts:[{id:1,name:'Girokonto',currency:'EUR',decimals:2,active:true}],categories:[{id:7,name:'Lebensmittel',kind:'expense'}],payees:[{id:9,name:'REWE Markt'}],categoryUsage:new Map(),payeeUsage:new Map()};
 const input={kind:'expense',amount:'42,85',date:'2026-12-24',accountId:1,categoryId:7,categoryText:'Lebensmittel',payee:'REWE Markt',note:'',acknowledgeDuplicate:false};
 assert.equal(canLearnMapping(row),true);
 assert.deepEqual(learnedRule(row,input,choices),{providerId:'test',kind:'expense',merchant:'REWE',category:{id:7,name:'Lebensmittel'},payee:{id:9,name:'REWE Markt'}});
 assert.equal(learnedRule(row,{...input,payee:'REWE'},choices).payee,null);
 assert.deepEqual(learnedRule(row,{...input,payee:'Miete'},choices),{providerId:'test',kind:'expense',merchant:'REWE',category:{id:7,name:'Lebensmittel'},payee:null,payeeText:'Miete'});
 assert.equal(learnedRule(row,{...input,payee:''},choices).payee,null);
 assert.equal(learnedRule({...row,possibleDuplicate:true},input,choices),null);
 assert.equal(learnedRule({...row,reason:'unknown_direction'},input,choices),null);
 assert.equal(learnedRule({...row,test:false,providerId:'comdirect'},input,choices).providerId,'comdirect');
});
test('mapping scopes are distinct per server and credential; mapping store is separately encrypted and CAS protected',async()=>{
 const {serverMappingScope}=await import('../preview/src/bank-notice-mapping-store.js');
 const base=await serverMappingScope('https://example.invalid','fake-key-A');
 assert.match(base,/^server:[0-9a-f]{64}$/);
 assert.equal(base,await serverMappingScope('https://example.invalid','fake-key-A'));
 assert.notEqual(base,await serverMappingScope('https://example.invalid','fake-key-B'));
 assert.notEqual(base,await serverMappingScope('https://other.invalid','fake-key-A'));
 const store=native('BankNoticeStore'),bridge=native('FieLanzenBankNoticePlugin'),main=read('src/main.ts');
 assert.match(store,/MAPPING_PREFIX="encrypted_mapping_"/);
 assert.match(store,/putString\(key,encrypt\(next\.toString\(\)\)\)/);
 assert.match(store,/old\.getInt\("revision"\)!=expectedRevision/);
 assert.match(store,/scope\.matches\("local\|server:\[0-9a-f\]\{64\}"\)/);
 assert.match(store,/mappingProvider\(String id\).*"test"\.equals\(id\)\|\|BankNoticeProfiles\.byId\(id\)!=null/);
 assert.match(bridge,/putMappings\(PluginCall call\)/);
 assert.match(main,/return serverMappingScope\(server,credentials\.token\)/);
 assert.doesNotMatch(read('src/bank-notice-mapping-ui.ts'),/fetch\(|createPendingWrite\(|issueServerWrite\(|saveBooking\(|addPayee\(/);
});
test('both overview account-balance headers use a scoped, prominent style without affecting other disclosures',()=>{
 const css=read('style.css');
 assert.match(css,/#home-account-balances>.disclosure-toggle strong,#server-home-account-balances>.disclosure-toggle strong\{font-size:1\.25rem;font-weight:750/);
 assert.match(css,/#home-account-balances \.disclosure-chevron,#server-home-account-balances \.disclosure-chevron\{.*min-width:40px/);
 assert.match(css,/html\[data-theme="dark"\] #home-account-balances>.disclosure-toggle/);
});

test('lastschrift learning accepts free text, prefills a different amount and never marks an alias ready for automatic booking',async()=>{
 const {learnedRule,resolveMapping,setMerchantRule,setAccountMapping,emptyMappings}=await import('../preview/src/bank-notice-mapping.js');
 const choices={mode:'server',accounts:[{id:1,name:'Comdirect neu',currency:'EUR',decimals:2,active:true}],categories:[{id:7,name:'Miete',kind:'expense'}],payees:[],categoryUsage:new Map(),payeeUsage:new Map()};
 const row={test:true,providerId:'test',kind:'expense',amountMinor:2999,postedAt:new Date(2026,11,24,16,6).getTime(),payee:'Testanbieter',reason:'provisional',repeatCount:0,possibleDuplicate:false};
 const input={kind:'expense',amount:'29,99',date:'2026-12-24',accountId:1,categoryId:7,categoryText:'Miete',payee:'Miete',note:'',acknowledgeDuplicate:false};
 const rule=learnedRule(row,input,choices);
 assert.equal(rule.payeeText,'Miete');
 const data=setMerchantRule(setAccountMapping(emptyMappings(),'test',{id:1,name:'Comdirect neu'}),rule);
 const later=resolveMapping({...row,amountMinor:3125},data,choices);
 assert.equal(later.input.accountId,1);
 assert.equal(later.input.amount,'31,25');
 assert.equal(later.input.categoryText,'Miete');
 assert.equal(later.input.payee,'Miete');
 assert.equal(later.ready,false);
 assert.equal(resolveMapping({...row,test:false,providerId:'comdirect'},data,choices).input.categoryId,0);
});
test('learning only succeeds after independent rule and review read-back; rejected write or missing data cannot report success',async()=>{
 const {rememberAndVerify}=await import('../preview/src/bank-notice-mapping-store.js');
 const id='a'.repeat(64),scope='local';
 const rule={providerId:'test',kind:'expense',merchant:'Testanbieter',category:{id:7,name:'Miete'},payee:null,payeeText:'Miete'};
 const empty={revision:0,accounts:[],rules:[]};
 let data=empty,status={storageError:false,rows:[{id,reviewState:'open'}]},calls=[];
 const bridge={
  reviewAndRemember:async options=>{calls.push('commit');assert.deepEqual(options,{id,scope,expectedRevision:0,ruleJson:JSON.stringify(rule)});data={...empty,revision:1,rules:[rule]};status={storageError:false,rows:[{id,reviewState:'simulated'}]};return data;},
  getMappings:async options=>{calls.push('read mapping');assert.equal(options.scope,scope);return data;},
  getStatus:async()=>{calls.push('read review');return status;}
 };
 assert.deepEqual(await rememberAndVerify(scope,id,0,rule,bridge),data);
 assert.deepEqual(calls,['commit','read mapping','read review']);
 await assert.rejects(rememberAndVerify(scope,id,0,rule,{...bridge,reviewAndRemember:async()=>{throw Error('rejected')}}));
 await assert.rejects(rememberAndVerify(scope,id,0,rule,{...bridge,getMappings:async()=>empty}));
 await assert.rejects(rememberAndVerify(scope,id,0,rule,{...bridge,getStatus:async()=>({storageError:false,rows:[{id,reviewState:'open'}]})}));
 await assert.rejects(rememberAndVerify(scope,id,0,rule,{...bridge,getMappings:async()=>({...data,rules:[{...rule,payeeText:'Other'}]})}));
});
test('native learning has a single commit for review and rule, enforces original identity and revision',()=>{
 const store=native('BankNoticeStore'),bridge=native('FieLanzenBankNoticePlugin'),ui=read('src/bank-notice-suggestions.ts');
 const method=store.slice(store.indexOf('static synchronized JSONObject reviewAndRemember'),store.indexOf('static synchronized void clear(Context'));
 assert.match(method,/!provider\.equals\(rule\.getString\("providerId"\)\)/);
 assert.match(method,/!kind\.equals\(rule\.getString\("kind"\)\)/);
 assert.match(method,/!merchant\.equals\(BankNoticeRules\.mappingMerchantKey\(rule\.getString\("merchant"\)\)\)/);
 assert.match(method,/prepareMappings\(context,scope,expectedRevision,old\.toString\(\)\)/);
 assert.equal((method.match(/\.commit\(\)/g)||[]).length,1);
 assert.match(method,/\.putString\(DATA,encryptedRows\)\.putString\(key,encryptedMappings\)\.commit\(\)/);
 assert.doesNotMatch(method,/review\(context|putMappings\(context/);
 assert.match(bridge,/reviewAndRemember\(PluginCall call\)/);
 assert.match(ui,/await rememberAndVerify\(scope,row\.id!,fresh\.revision,rule\)/);
 assert.match(ui,/reviewedTests=next\.rows\.filter/);
});

test('native merchant normalization uses no Android-incompatible Java regex flags and matches ECMAScript whitespace',async()=>{
 const {merchantKey}=await import('../preview/src/bank-notice-mapping.js');
 const rules=native('BankNoticeRules'),normalizer=rules.slice(rules.indexOf('private static boolean mappingWhitespace'),rules.indexOf('static boolean reviewTransition'));
 assert.doesNotMatch(normalizer,/replaceAll|Pattern\.compile|\(\?U\)/);
 for(const [input,want] of [['Testanbieter','testanbieter'],['\ufeffREWE\u202f\u2007Markt\u3000','rewe markt'],['  CAFE\u0301  ','café']])assert.equal(merchantKey(input),want);
 assert.match(native('FieLanzenBankNoticePlugin'),/call\.reject\("Mapping operation failed\.",e\.code\)/);
 assert.match(read('src/bank-notice-suggestions.ts'),/Fehlercode: /);
});
