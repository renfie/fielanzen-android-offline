// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bookingCardHtml} from '../preview/src/booking-card-ui.js';
import {parseBooking} from '../preview/src/dashboard-protocol.js';
import {emptyServerData,serverBookingResultsHtml} from '../preview/src/server-ui.js';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const item={id:73,source:'server',expanded:false,title:'Strom',dateLabel:'18.12.2026',
  categoryLabel:'Strom',kind:'expense',kindLabel:'Ausgabe',amountLabel:'−165,03 €',
  recurring:false,details:[],actions:[]};

test('collapsed cards show a visible Notiz row directly beneath date/category',()=>{
 const html=bookingCardHtml({...item,note:'Tibber Abschlussrechnung'});
 const title=html.indexOf('class="booking-title"');
 const date=html.indexOf('class="booking-meta"');
 const note=html.indexOf('class="booking-note-preview"');
 const tags=html.indexOf('class="booking-tags"');
 assert.ok(title<date&&date<note&&note<tags);
 assert.match(html,/Notiz:<\/span> Tibber Abschlussrechnung/);
 assert.match(html,/aria-expanded="false"/);
 assert.doesNotMatch(html,/class="booking-details"/);
});

test('missing and whitespace-only notes do not render empty rows',()=>{
 for(const value of [undefined,'','   ','\n \t']){
   const html=bookingCardHtml({...item,note:value});
   assert.doesNotMatch(html,/booking-note-preview/);
   assert.doesNotMatch(html,/Notiz:/);
 }
});

test('notes are escaped, keep Unicode, and full text remains in expanded details',()=>{
 const note='Rechnung & <Konto> "Privat" – nächste Zahlung 2027';
 const html=bookingCardHtml({...item,note,expanded:true,
  details:[{label:'Notiz',value:note,isNote:true}]});
 assert.match(html,/Notiz:<\/span> Rechnung &amp; &lt;Konto&gt; &quot;Privat&quot; – nächste Zahlung 2027/);
 assert.doesNotMatch(html,/<Konto>/);
 assert.match(html,/class="booking-detail-note"/);
 assert.match(html,/aria-expanded="true"/);
 assert.match(html,/Rechnung &amp; &lt;Konto&gt;/);
});

test('the mobile API already provides note and both server screens display it without expansion',()=>{
 const booking=parseBooking({id:9,revision:'rev-1',kind:'expense',date:'2026-12-18',
  account_id:1,category_id:2,amount_minor:-16503,payee_title:'Strom',
  note:'Tibber Abschlussrechnung'});
 assert.equal(booking.note,'Tibber Abschlussrechnung');
 const data={...emptyServerData(),accounts:[
  {id:1,name:'Giro',currency:'EUR',symbol:'€',decimals:2,balanceMinor:0,
   projectedBalanceMinor:0,active:true,includedInTotal:true}],
  categories:[{id:2,name:'Strom',kind:'expense'}],
  bookings:[booking],period:'all',homeVisibleCount:30,visibleCount:30};
 for(const screen of ['home','bookings']){
   const html=serverBookingResultsHtml(data,screen);
   assert.match(html,/booking-note-preview/);
   assert.match(html,/Notiz:<\/span> Tibber Abschlussrechnung/);
   assert.match(html,/class="booking-title">Strom/);
   assert.doesNotMatch(html,/class="booking-details"/);
 }
});

test('the local SQLite path forwards notes into the same renderer',()=>{
 const local=read('src/main.ts'),remote=read('src/server-ui.ts'),shared=read('src/booking-card-ui.ts');
 assert.match(local,/id:b\.id, source:'local', expanded, title,\s+note:b\.note/);
 assert.match(remote,/id:b\.id,source:'server',expanded:data\.expandedBookingId===b\.id,title,note:b\.note/);
 assert.match(local,/shown\.map\(bookingListItem\)/);
 assert.match(remote,/serverBookingResultsHtml\(data,'home'\)/);
 assert.match(shared,/escapeHtml\(note\)/);
 assert.doesNotMatch(shared,/style="/);
});

test('mobile notes are readable in narrow layouts and dark theme',()=>{
 const css=read('style.css');
 assert.match(css,/\.booking-note-preview\{/);
 assert.match(css,/overflow-wrap:anywhere/);
 assert.match(css,/-webkit-line-clamp:2/);
 assert.match(css,/html\[data-theme="dark"\] \.booking-note-preview/);
});

test('version 0.2.4 includes release notes, README and bilingual changelog',()=>{
 assert.equal(JSON.parse(read('package.json')).version,'0.2.4');
 assert.match(read('src/main.ts'),/APP_VERSION='0\.2\.4'/);
 const notes=read('docs/releases/v0.2.4.md');
 assert.match(notes,/## Änderungen \(Deutsch\)/);
 assert.match(notes,/## Changes \(English\)/);
 assert.match(notes,/Notiz/);
 assert.match(notes,/20400/);
 assert.match(read('README.de.md'),/0\.2\.4/);
 assert.match(read('README.md'),/0\.2\.4/);
 assert.match(read('CHANGELOG-OFFLINE.md'),/## 0\.2\.4/);
 assert.match(read('CHANGELOG-OFFLINE.en.md'),/## 0\.2\.4/);
});
