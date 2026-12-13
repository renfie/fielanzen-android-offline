// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)

export type LanguagePreference='system'|'de'|'en';
const KEY='fielanzen-ui-language-v1';
export function normalizeLanguage(value:unknown):LanguagePreference{
  return value==='en'||value==='de'?value:'system';
}
export function effectiveLanguage(value:LanguagePreference,systemLanguage:string):'de'|'en'{
  return value==='system'?(systemLanguage.toLowerCase().split(/[-_]/)[0]==='de'?'de':'en'):value;
}
let preference:LanguagePreference='system';
try{preference=normalizeLanguage(localStorage.getItem(KEY));}catch{/* no storage in tests */}
export function getLanguagePreference():LanguagePreference{return preference;}
export function uiEnglish():boolean{
  return effectiveLanguage(preference,typeof navigator==='undefined'?'de':navigator.language||'de')==='en';
}
export function applyLanguage():void{
  if(typeof document!=='undefined')document.documentElement.lang=uiEnglish()?'en':'de';
}
export function saveLanguage(value:unknown):void{
  const next=normalizeLanguage(value);
  localStorage.setItem(KEY,next);
  preference=next;applyLanguage();
}
export function languageSettingsHtml():string{
  return `<section class="card"><h2>Sprache</h2><label class="field" for="preferred-language">Sprache
    <select id="preferred-language"><option value="system" ${preference==='system'?'selected':''}>Systemeinstellung (automatisch)</option>
    <option value="de" ${preference==='de'?'selected':''}>Deutsch</option><option value="en" ${preference==='en'?'selected':''}>English</option></select></label>
    <p class="muted small">Die Auswahl gilt für beide Datenquellen auf diesem Gerät. Sie wird lokal gespeichert.</p></section>`;
}
