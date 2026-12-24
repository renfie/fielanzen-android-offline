// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {rankSuggestions,suggestionLayout,latestSuggestionUsage,suggestionGroups,exactSuggestion,suggestionMenuHtml} from '../preview/src/suggestion-ui.js';
import {categoryPathOptions} from '../preview/src/category-ui.js';
import {parseCategories,validateRemoteDraft} from '../preview/src/dashboard-protocol.js';
const read=(name)=>readFileSync(new URL('../'+name,import.meta.url),'utf8');

test('Android suggestions search umlauts, prefer matching prefixes and recent payees',()=>{
  const rows=[{id:1,name:'Flüge'},{id:2,name:'Überweisung'},{id:3,name:'Müllabfuhr'},{id:4,name:'Müller'}];
  assert.deepEqual(rankSuggestions(rows,'mull').map(x=>x.id),[3,4]);
  assert.deepEqual(rankSuggestions(rows,'ueber').map(x=>x.id),[]); // NFKD handles accents, not "ue" transliteration
  const options=[{id:1,name:'Adler'},{id:2,name:'Rewe'},{id:3,name:'Rewe Markt'}];
  assert.deepEqual(rankSuggestions(options,'re',7,new Map([[3,8],[2,1]])).map(x=>x.id),[3,2]);
  assert.deepEqual(rankSuggestions(options,'',2,new Map([[2,8],[3,2]])).map(x=>x.id),[2,3]);
});
test('suggestions choose free space above Android keyboard and remain compact',()=>{
  const field={left:25,top:420,bottom:465,width:290};
  const small={left:0,right:360,top:0,bottom:490};
  const result=suggestionLayout(field,small,25);
  assert.ok(result?.above);
  assert.ok(result.maxHeight<=188);
  assert.ok(result.top>=0);
  const higher=suggestionLayout({left:25,top:100,bottom:145,width:290},small,12);
  assert.equal(higher?.above,false);
  assert.equal(suggestionLayout(field,{...small,top:411,bottom:470},5),null);
});
test('both local and server booking/rule editors share viewport-aware suggestion menu',()=>{
  const main=read('src/main.ts');
  assert.match(main,/attachDialogSuggestions\(dlg,payee,menu\)/);
  assert.match(main,/attachDialogSuggestions\(dlg,input,menu\)/);
  assert.match(main,/attachDialogSuggestions\(dlg,field,menu\)/);
  assert.match(main,/suggestionMenuHtml\(items\(\),query,usage/);
  assert.match(main,/suggestionMenuHtml\(state\.payees/);
  assert.match(main,/suggestionMenuHtml\(options\(\),query,usage/);
  assert.equal((main.match(/picker\.bindBrowse\(/g)||[]).length,3);
  assert.match(read('style.css'),/\.keyboard-aware-menu/);
  assert.match(read('src/suggestion-ui.ts'),/visualViewport/);
  assert.match(JSON.parse(read('package.json')).version,/^(?:\d+\.\d+\.\d+|0\.1\.0-alpha\.\d+|0\.2\.14-dev\.[1-9][0-9]?)$/);
});

test('browse includes every item once: five recently booked, then all others alphabetically',()=>{
  const rows=Array.from({length:80},(_,i)=>({id:i+1,name:'Eintrag '+String(i+1).padStart(3,'0')}));
  const bookings=[{id:20,categoryId:78},{id:18,categoryId:79},{id:33,categoryId:75},{id:2,categoryId:null},
    {id:34,categoryId:2},{id:37,categoryId:77},{id:25,categoryId:76},{id:3,categoryId:77}];
  const usage=latestSuggestionUsage(bookings,b=>b.categoryId);
  assert.equal(usage.get(77),37);
  const groups=suggestionGroups(rows,'',usage);
  assert.deepEqual(groups.recent.map(x=>x.id),[77,2,75,76,78]);
  assert.equal(groups.others.length,75);
  assert.deepEqual(groups.others.slice(0,3).map(x=>x.id),[1,3,4]);
  assert.equal(new Set([...groups.recent,...groups.others].map(x=>x.id)).size,80);
  const html=suggestionMenuHtml(rows,'',usage,row=>`<button data-id="${row.id}">${row.name}</button>`);
  assert.match(html,/Zuletzt verwendet/);assert.match(html,/Weitere Einträge \(A–Z\)/);
  assert.equal((html.match(/<button /g)||[]).length,80);
  assert.match(html,/data-id="80"/);
  const noHistory=suggestionGroups(rows,'',new Map());
  assert.equal(noHistory.recent.length,0);assert.equal(noHistory.others.length,80);
});

test('typing filters the full list and favors an exact name without silently choosing ambiguous categories',()=>{
  const rows=Array.from({length:50},(_,i)=>({id:i+1,name:'Supermarkt '+String(i+1).padStart(2,'0')}));
  rows.push({id:51,name:'Supermarkt'},{id:52,name:'Müller'},{id:53,name:'Muller'});
  const usage=new Map([[48,999],[52,1000]]);
  const group=suggestionGroups(rows,'supermarkt',usage);
  assert.equal(group.searching,true);assert.equal(group.recent.length,0);assert.equal(group.others.length,51);
  assert.equal(group.others[0].id,51);
  assert.equal(exactSuggestion(rows,' SUPERMarkt 50 ')?.id,50);
  assert.equal(exactSuggestion(rows,'muller')?.id,53);
  assert.equal(exactSuggestion(rows,'superm'),undefined);
  assert.equal(exactSuggestion([...rows,{id:54,name:'Muller'}],'muller'),undefined);
  assert.match(suggestionMenuHtml(rows,'xyz',usage,x=>x.name,true),/No matching entries/);
  assert.equal(suggestionGroups(rows,'Supermarkt 50',usage).others[0].id,50);
});
test('explicit browse uses additional viewport space and a full-width touch-friendly list',()=>{
  const field={left:185,top:170,bottom:218,width:158};
  const visible={left:0,right:360,top:0,bottom:720};
  const typed=suggestionLayout(field,visible,80);
  const browsed=suggestionLayout(field,visible,80,330);
  assert.ok(browsed.maxHeight>typed.maxHeight);
  assert.ok(browsed.width>=220);
  assert.ok(browsed.left+browsed.width<=visible.right);
  assert.match(read('src/suggestion-ui.ts'),/input\.blur\(\)/);
  assert.match(read('style.css'),/touch-action:pan-y/);
});
test('bottom bookings navigation scrolls to the top without resetting filters or pages',()=>{
  const main=read('src/main.ts');
  const nav=main.slice(main.indexOf("case 'go-bookings':{"),main.indexOf("case 'go-settings':",main.indexOf("case 'go-bookings':{")));
  assert.match(nav,/if\(view!=='bookings'\)\{view='bookings';render\(\);\}/);
  assert.match(nav,/window\.scrollTo\(0,0\)/);
  assert.doesNotMatch(nav,/bookingQuery\s*=|visibleBookingCount\s*=|remote\.searchBookings\s*=|loadRemoteServer/);
});

test('server category paths retain the supplied hierarchy and exact leaf IDs',()=>{
  const categories=parseCategories({items:[
    {id:11,name:'Lebensmittel',kind:'expense',parent_id:10},
    {id:10,name:'Einkauf',kind:'expense',parent_id:null},
    {id:12,name:'Haushaltsartikel',kind:'expense',parent_id:10},
    {id:13,name:'Bio',kind:'expense',parent_id:11},
    {id:21,name:'Lebensmittel',kind:'expense',parent_id:20},
    {id:20,name:'Reise',kind:'expense',parent_id:null},
    {id:31,name:'Einkauf',kind:'income',parent_id:null}
  ]});
  const options=categoryPathOptions(categories).filter(c=>c.kind==='expense');
  assert.equal(options.find(c=>c.id===13).name,'Einkauf / Lebensmittel / Bio');
  assert.equal(categories.find(c=>c.id===13).name,'Bio','must not mutate received master data');
  assert.deepEqual(rankSuggestions(options,'Einkauf').map(x=>x.id),[10,12,11,13]);
  assert.deepEqual(rankSuggestions(options,'Haushaltsartikel').map(x=>x.id),[12]);
  assert.deepEqual(rankSuggestions(options,'Lebensmittel').map(x=>x.id),[11,21,13]);
  assert.equal(exactSuggestion(options,'Lebensmittel'),undefined,'same leaf under different parents is ambiguous');
  assert.equal(exactSuggestion(options,'Einkauf / Lebensmittel').id,11);
  assert.equal(exactSuggestion(options,'Haushaltsartikel').id,12);
  assert.equal(exactSuggestion(options,'Bio').id,13);
  assert.equal(exactSuggestion(options,'Einkauf / Haushalts'),undefined);
  const recent=suggestionGroups(options,'',new Map([[13,99]]));
  assert.equal(recent.recent[0].name,'Einkauf / Lebensmittel / Bio');
  assert.equal(new Set([...recent.recent,...recent.others].map(x=>x.id)).size,options.length);
  const selected=exactSuggestion(options,'Einkauf / Lebensmittel');
  const draft=validateRemoteDraft({kind:'expense',date:'2026-12-23',account_id:1,category_id:selected.id,amount_minor:1299,payee_title:'Test',note:''},
    [{id:1,active:true,decimals:2}],categories);
  assert.equal(draft.category_id,11,'send child ID, never the parent ID');
  assert.ok(!('category_name' in draft));
});
test('category paths remain usable for legacy, missing and cyclic parent links',()=>{
  const rows=[
    {id:1,name:'Flat',kind:'expense'},
    {id:2,name:'Missing',kind:'expense',parentId:99},
    {id:3,name:'Cycle A',kind:'expense',parentId:4},
    {id:4,name:'Cycle B',kind:'expense',parentId:3},
    {id:5,name:'Self',kind:'expense',parentId:5},
    {id:6,name:'Child',kind:'expense',parentId:2},
    {id:7,name:'Legacy root',kind:'income'},
    {id:8,name:'Legacy child',kind:'expense',parentId:7}
  ];
  const options=categoryPathOptions(rows);
  assert.deepEqual(options.map(x=>x.name),['Flat','Missing','Cycle A','Cycle B','Self','Missing / Child','Legacy root','Legacy root / Legacy child']);
  assert.deepEqual(rankSuggestions(options,'Missing').map(x=>x.id),[2,6]);
  assert.equal(exactSuggestion(options,'Flat').id,1);
});
test('remote booking and rule dialogs both preserve full category paths including edits',()=>{
  const main=read('src/main.ts');
  assert.equal((main.match(/const categoryChoices=categoryPathOptions\(remote\.categories\)/g)||[]).length,2);
  assert.match(main,/categoryChoices\.find\(c=>c\.id===booking\?\.categoryId\)\?\.name/);
  assert.match(main,/categoryChoices\.find\(c=>c\.id===rule\?\.categoryId\)\?\.name/);
  assert.match(main,/\(\)=>categoryChoices\.filter\(c=>c\.kind===selectKind\.value\)/);
  assert.match(main,/\(\)=>categoryChoices\.filter\(c=>c\.kind===kind\.value\)/);
});
