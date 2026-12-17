// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mobileWriteBody,mobileErrorDetail,isBookingWrite,bookingWriteRejectionIsDefinitive,assertBookingWriteReceipt} from '../preview/src/server-write-payload.js';
import {parsePending,DashboardApiError} from '../preview/src/dashboard-protocol.js';
import {emptyServerData,serverPageHtml} from '../preview/src/server-ui.js';

const source=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const uuid='96f990d2-f587-4e31-b52e-9596bb257372';
const pending={
 server:'https://finance.example.com',method:'DELETE',path:'/api/mobile/v1/bookings/782',
 data:null,ifMatch:'a'.repeat(32),idempotencyKey:uuid,createdAt:'2026-11-26T14:23:25Z'
};

test('booking DELETE sends empty JSON object required by Dashboard Flask handler',()=>{
 const original=JSON.stringify(pending);
 assert.deepEqual(mobileWriteBody(pending),{});
 assert.equal(JSON.stringify(pending),original,'encrypted pending intent and UUID must remain unchanged');
 const restored=parsePending(original);
 assert.deepEqual(restored,pending);
 assert.deepEqual(mobileWriteBody(restored),{});
});
test('recurring-rule DELETE retains required confirm_title and never silently replaces it',()=>{
 const recurring={...pending,path:'/api/mobile/v1/recurring/72',data:{confirm_title:'Garten'}};
 assert.deepEqual(mobileWriteBody(recurring),{confirm_title:'Garten'});
 const malformed={...recurring,data:null};
 assert.equal(mobileWriteBody(malformed),null,'do not invent confirmation for recurring delete');
 const post={...pending,method:'POST',path:'/api/mobile/v1/bookings',data:{amount_minor:1295}};
 assert.deepEqual(mobileWriteBody(post),{amount_minor:1295});
});
test('only exact booking IDs trigger DELETE normalization',()=>{
 for(const bad of ['/api/mobile/v1/recurring/20','/api/mobile/v1/bookings/0',
  '/api/mobile/v1/bookings/all','/api/mobile/v1/bookings/20/mode']){
  assert.equal(mobileWriteBody({...pending,path:bad}),null);
 }
 assert.throws(()=>mobileWriteBody({...pending,data:'unexpected'}));
 assert.throws(()=>mobileWriteBody({...pending,data:[1,2]}));
});
test('error details are safe, bounded and preserve Flask JSON rejection reason',()=>{
 assert.equal(mobileErrorDetail({error:'JSON-Objekt erforderlich.'}),'JSON-Objekt erforderlich.');
 assert.equal(mobileErrorDetail('{"error":"Exakten Regelnamen zur Archivierung bestätigen."}'),
  'Exakten Regelnamen zur Archivierung bestätigen.');
 for(const invalid of ['<html><body>Proxy</body></html>',{error:42},
   {error:'a'.repeat(290)},{error:'line\npass'},['invalid']]){
  assert.equal(mobileErrorDetail(invalid),null);
 }
});
test('pending UI shows exact target and never sends a DELETE automatically',()=>{
 const page=serverPageHtml({...emptyServerData(),pending},'home');
 assert.match(page,/Offener Server-Schreibauftrag/);
 assert.match(page,/\/api\/mobile\/v1\/bookings\/782/);
 assert.match(page,/Nach Kontrolle freigeben/);
 const main=source('src/main.ts');
 assert.match(main,/remote\.pending\.method==='DELETE'&&!window\.confirm/);
 assert.match(main,/if\(isReconciliationPending\(remote\.pending\)\)/);
 const api=source('src/dashboard-api.ts');
 assert.match(api,/mobileWriteBody\(p\)/);
 assert.match(api,/mobileErrorDetail\(result\.data\)/);
});

test('explicit rejection of a first booking write does not create a global write lock',()=>{
 const detail='Wiederkehrende Buchung bitte in der Weboberfläche bearbeiten.';
 const update={...pending,method:'PUT',data:{note:'Einmalige Änderung'}};
 const create={...pending,method:'POST',path:'/api/mobile/v1/bookings'};
 for(const request of [update,pending,create]){
   assert.equal(isBookingWrite(request),true);
   for(const status of [400,401,403,404,409,412,422,428]){
     const error=new DashboardApiError(status,'http',detail,detail);
     assert.equal(bookingWriteRejectionIsDefinitive(request,false,error),true);
     assert.equal(bookingWriteRejectionIsDefinitive(request,true,error),false,'a previous attempt may already have succeeded');
   }
   for(const status of [0,408,425,429,500,502,503,504])
     assert.equal(bookingWriteRejectionIsDefinitive(request,false,new DashboardApiError(status,'http',detail,detail)),false);
   for(const error of [new DashboardApiError(409,'conflict','proxy response'),new DashboardApiError(400,'client_certificate_required',detail,detail),new Error('TLS')])
     assert.equal(bookingWriteRejectionIsDefinitive(request,false,error),false);
 }
 for(const path of ['/api/mobile/v1/recurring/72','/api/mobile/v1/accounts/8','/api/mobile/v1/bookings/0','/api/mobile/v1/bookings/7/other'])
   assert.equal(bookingWriteRejectionIsDefinitive({...update,path},false,new DashboardApiError(409,'conflict',detail,detail)),false);
 const main=source('src/main.ts');
 assert.match(main,/bookingWriteRejectionIsDefinitive\(request,repeat,error\)/);
 assert.match(main,/if\(rejectedBooking\|\|/);
 assert.match(main,/if\(!isBookingWrite\(request\)&&error instanceof DashboardApiError/);
 const api=source('src/dashboard-api.ts');
 assert.match(api,/bookingMessage\?\?/);
 assert.match(api,/assertBookingWriteReceipt\(p,result\)/);
});

test('booking write acknowledgement must match the request, never just HTTP 2xx',()=>{
 const update={...pending,method:'PUT'};
 const create={...pending,method:'POST',path:'/api/mobile/v1/bookings'};
 assert.doesNotThrow(()=>assertBookingWriteReceipt(create,{id:20,saved:true}));
 assert.doesNotThrow(()=>assertBookingWriteReceipt(update,{id:782,saved:true,deleted:false}));
 assert.doesNotThrow(()=>assertBookingWriteReceipt(pending,{id:782,saved:false,deleted:true}));
 for(const result of [null,{},'login page',{id:781,saved:true},{id:782,saved:false},{id:782,saved:true,deleted:true}])
   assert.throws(()=>assertBookingWriteReceipt(update,result),/Buchungsbestätigung/);
 for(const result of [{id:782,deleted:false,saved:true},{id:782,deleted:true},{id:781,deleted:true,saved:false}])
   assert.throws(()=>assertBookingWriteReceipt(pending,result),/Buchungsbestätigung/);
 assert.throws(()=>assertBookingWriteReceipt(create,{id:0,saved:true}));
 assert.doesNotThrow(()=>assertBookingWriteReceipt({...pending,path:'/api/mobile/v1/recurring/72'},{}));
});
