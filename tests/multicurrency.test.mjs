// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
import test from 'node:test';
import assert from 'node:assert/strict';
import {gunzipSync} from 'node:zlib';
import {currencySpec,localCurrency,parseMinor,minorInput,formatMoney,euro} from '../preview/src/money.js';
import {emptySnapshot,checkBooking,accountBalance} from '../preview/src/types.js';
import {currencyBalances,currencyBookingTotals,exportBookingsCsv} from '../preview/src/analysis.js';
import {exportBackup,parseBackup,validateSnapshot} from '../preview/src/backup.js';
import {exportFinancistoStandalone} from '../preview/src/financisto-export.js';
import {parseLegacyText,convertLegacyTables} from '../preview/src/financisto.js';
import {localHistoryReport} from '../preview/src/history-view.js';
import {prefillPreview,previewAccounts,checkPreview} from '../preview/src/bank-notice-preview.js';
import {bankBookingDraft} from '../preview/src/bank-notice-booking.js';
import {emptyMappings,resolveMapping,setAccountMapping} from '../preview/src/bank-notice-mapping.js';
const snapshot=()=>{
 const s=emptySnapshot();s.accounts=[
  {id:1,name:'Euro',openingCents:10000},
  {id:2,name:'Dollar',openingCents:20000,currency:'USD',decimals:2},
  {id:3,name:'Yen',openingCents:300,currency:'JPY',decimals:0}
 ];
 s.categories=[{id:1,name:'Food',kind:'expense'}];
 s.bookings=s.accounts.map((a,i)=>({id:i+1,type:'expense',accountId:a.id,otherAccountId:null,categoryId:1,payeeId:null,amountCents:[100,200,30][i],date:'2026-12-29',note:'',createdAt:'2026-12-29T12:00:00Z'}));
 return s;
};
test('exact local currency precision and legacy EUR default',()=>{
 assert.deepEqual(currencySpec({}),euro);
 assert.equal(localCurrency('JPY').decimals,0);
 assert.equal(localCurrency('KWD').decimals,3);
 assert.equal(parseMinor('1,234.56',localCurrency('USD')),123456);
 assert.equal(parseMinor('12,345',localCurrency('KWD')),12345);
 assert.equal(parseMinor('1234',localCurrency('JPY')),1234);
 assert.throws(()=>parseMinor('12,34',localCurrency('JPY')));
 assert.equal(minorInput(12345,localCurrency('KWD')),'12,345');
 assert.match(formatMoney(1234,localCurrency('JPY')),/1[.,]234/);
});
test('balances, history, booking totals and exports never aggregate disparate currencies',()=>{
 const s=snapshot();
 assert.deepEqual(currencyBalances(s).map(x=>[x.currency,x.minor]),[['EUR',9900],['USD',19800],['JPY',270]]);
 assert.deepEqual(currencyBookingTotals(s.bookings,s).map(x=>[x.currency,x.totals.expenseCents]),[['EUR',100],['USD',200],['JPY',30]]);
 const report=localHistoryReport(s,{first:'2026-12',second:'2026-12',currency:'JPY',account:'all',category:'all'},'2026-12-29');
 assert.equal(report.decimals,0);assert.equal(report.months[0].expenseMinor,30);
 assert.match(exportBookingsCsv(s.bookings,s),/"-30";"JPY"/);
 assert.throws(()=>checkBooking({...s.bookings[0],type:'transfer',otherAccountId:2,categoryId:null},s),/Währungen/);
});
test('backup preserves old EUR representation and rejects foreign data masquerading as an old schema',()=>{
 const s=snapshot(),raw=exportBackup(s);
 assert.equal(JSON.parse(raw).schemaVersion,5);
 assert.deepEqual(parseBackup(raw).snapshot,s);
 assert.throws(()=>parseBackup(raw.replace('"schemaVersion": 5','"schemaVersion": 4')),/Währungen/);
 const legacy={...s,accounts:s.accounts.slice(0,1),bookings:s.bookings.slice(0,1)};
 assert.equal(JSON.parse(exportBackup(legacy)).schemaVersion,4);
 assert.deepEqual(parseBackup(exportBackup(legacy)).snapshot,legacy);
 assert.throws(()=>validateSnapshot({...s,accounts:[...s.accounts,{id:4,name:'Broken scale',openingCents:0,currency:'USD',decimals:3}]}),/Nachkommastellen/);
});
test('standalone Financisto round trip preserves currency and minor-unit balances',async()=>{
 const s=snapshot(),{bytes}=await exportFinancistoStandalone(s);
 const result=convertLegacyTables(parseLegacyText(gunzipSync(bytes).toString('utf8')),'2026-12-29').snapshot;
 assert.deepEqual(result.accounts.map(a=>[a.id,currencySpec(a),accountBalance(result,a.id)]),s.accounts.map(a=>[a.id,currencySpec(a),accountBalance(s,a.id)]));
});
test('bank proposal cannot cross currency or precision in either data mode',()=>{
 const row={id:'a'.repeat(64),test:false,providerId:'comdirect',kind:'expense',currency:'JPY',decimals:0,amountMinor:1234,payee:'Shop',postedAt:new Date(2026,11,29,12).getTime(),reason:'provisional',repeatCount:0,possibleDuplicate:false,reviewState:'open'};
 for(const mode of ['local','server']){
   const choices={mode,accounts:[...snapshot().accounts.map(a=>({...a,...currencySpec(a),active:true})),{id:4,name:'Wrong decimals',currency:'JPY',decimals:2,active:true}],categories:snapshot().categories,payees:[],categoryUsage:new Map(),payeeUsage:new Map()};
   assert.deepEqual(previewAccounts(choices,currencySpec(row)).map(a=>a.id),[3]);
   assert.equal(prefillPreview(row).amount,'1234');
   const input={...prefillPreview(row),accountId:3,categoryId:1,categoryText:'Food'};
   assert.equal(checkPreview(input,row,choices),null);
   assert.equal(bankBookingDraft(row,input,choices).local.amountCents,1234);
   assert.equal(bankBookingDraft(row,input,choices).remote.amount_minor,1234);
   for(const accountId of [1,2,4])assert.throws(()=>bankBookingDraft(row,{...input,accountId},choices),/account/);
   assert.equal(resolveMapping(row,setAccountMapping(emptyMappings(),'comdirect',choices.accounts[0]),choices).input.accountId,0);
   const {currency,decimals,...oldRow}=row;
   assert.equal(prefillPreview(oldRow).amount,'12,34');
   assert.equal(checkPreview({...input,accountId:3},oldRow,choices),'account');
 }
});
