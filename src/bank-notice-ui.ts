// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
import {currencySpec,formatMoney,localCurrency,type CurrencySpec} from './money.js';
import {registerPlugin} from '@capacitor/core';
import {runningNatively} from './file-export.js';
import {uiEnglish} from './i18n.js';
import type {BankMappings} from './bank-notice-mapping.js';

export type BankNoticeResult={id?:string;reviewState?:'open'|'simulated'|'dismissed'|'processing'|'booked';reviewedAt?:number;test:boolean;providerId:string;title:string;text:string;kind:'expense'|'income'|'unknown';
  currency?:string;decimals?:number;payee:string;amountMinor:number|null;reason:string;repeatCount:number;possibleDuplicate:boolean;postedAt:number;receivedAt:number};
export type ProfileConfig={name:string;packageName:string;transaction:string;income:string;expense:string;markers:string;currency:string;decimals:number;currencyTokens:string;format:'de'|'en'|'ch'|'space'|'space-dot'};
export type Profile=ProfileConfig&{id:string;enabled:boolean;formatVerified:boolean};
export type BankNoticeStatus={accessGranted:boolean;connected:boolean;profiles:Profile[];rows:BankNoticeResult[];ignored:number;failures:number;storageError:boolean};
interface NativeBankNotice {
  getStatus():Promise<BankNoticeStatus>;
  openAccessSettings():Promise<void>;
  listApps():Promise<{apps:{name:string;packageName:string}[]}>;
  saveProfile(options:{json:string}):Promise<BankNoticeStatus>;
  removeProfile(options:{id:string}):Promise<BankNoticeStatus>;
  previewProfile(options:{json:string;title:string;text:string}):Promise<{matched:boolean;result?:Pick<BankNoticeResult,'kind'|'amountMinor'|'payee'|'reason'|'currency'|'decimals'>}>;
  setProfileEnabled(options:{id:string;enabled:boolean}):Promise<BankNoticeStatus>;
  clear():Promise<BankNoticeStatus>;
  getMappings(options:{scope:string}):Promise<BankMappings>;
  putMappings(options:{scope:string;expectedRevision:number;json:string}):Promise<BankMappings>;
  clearAllMappings():Promise<void>;
  reviewSuggestion(options:{id:string;decision:'dismissed'}):Promise<BankNoticeStatus>;
  beginBooking(options:{id:string;scope:string;acknowledgeDuplicate:boolean}):Promise<void>;
  finishBooking(options:{id:string;scope:string;decision:'booked'|'open'|'dismissed'}):Promise<void>;
}
export const bankNoticePlugin=registerPlugin<NativeBankNotice>('FieLanzenBankNotice');
export const bankNoticeAvailable=()=>runningNatively()&&Boolean((window as typeof window&{Capacitor?:{isPluginAvailable?:(n:string)=>boolean}}).Capacitor?.isPluginAvailable?.('FieLanzenBankNotice'));
const plugin=bankNoticePlugin;
const t=(de:string,en:string)=>uiEnglish()?en:de;
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const defaultIncome='Geldeingang,Gutschrift,Zahlungseingang,gutgeschrieben';
const defaultExpense='Kartenzahlung,Kartenumsatz,Lastschrift,Belastung,Abbuchung,abgebucht,Kartenbelastung,Ausgabe,bezahlt,Geldausgang';
export const defaultProfile=():ProfileConfig=>({name:'',packageName:'',transaction:[defaultIncome,defaultExpense,'Buchung,gebucht,Zahlung,Umsatz,Kontoumsatz,Überweisung'].join(','),income:defaultIncome,expense:defaultExpense,markers:'bei,von,an',format:'de',currency:'EUR',decimals:2,currencyTokens:'Euro,Euros,€'});
let expanded=false;
const amount=(n:number|null,spec:CurrencySpec)=>typeof n==='number'&&Number.isSafeInteger(n)?formatMoney(n,spec,uiEnglish()?'en-GB':'de-DE'):t('Nicht eindeutig','Not unambiguous');
const direction=(kind:string)=>kind==='expense'?t('Ausgabe','Expense'):kind==='income'?t('Einnahme','Income'):t('Unklar','Unclear');
export function bankNoticeSettingsHtml():string{
  if(!bankNoticeAvailable())return '';
  return `<details class="card account-disclosure bank-diagnosis" id="bank-notice-settings" ${expanded?'open':''}>
    <summary class="disclosure-toggle"><span><strong>${t('Bankbenachrichtigungen','Bank notifications')}</strong><small>${t('Buchungsvorschläge und Bankprofile','Booking suggestions and bank profiles')}</small></span><span class="disclosure-chevron">⌄</span></summary>
    <div class="disclosure-body"><p class="notice">${t('Nur ausdrücklich aktivierte Bank-Apps werden ausgewertet. Jede Buchung muss unter Buchungen bestätigt werden. Sicherheitsmeldungen werden ignoriert.','Only explicitly enabled bank apps are processed. Confirm every booking under Bookings. Security notifications are ignored.')}</p>
    <div id="bank-notice-status" role="status" class="muted small"></div>
    <div class="btn-row"><button type="button" class="btn primary" data-bank-command="access">${t('Android-Zugriff öffnen','Open Android access')}</button><button type="button" class="btn secondary" data-bank-command="refresh">${t('Aktualisieren','Refresh')}</button></div>
    <h3>${t('Bankprofile','Bank profiles')}</h3>
    <p class="muted small">${t('Weitere Banken ohne App-Update hinzufügen. App und Meldungsformat auswählen; erst danach aktivieren.','Add banks without an app update. Choose the app and message format, then enable it.')}</p>
    <button type="button" class="btn primary" data-bank-command="add">${t('+ Bank hinzufügen','+ Add bank')}</button>
    <div id="bank-notice-profiles"></div><div id="bank-mapping-settings"></div>
    <p id="bank-notice-message" role="status" aria-live="polite" class="small"></p>
    <details class="audit-list"><summary>${t('Verlauf und Diagnose','History and diagnostics')} <span id="bank-history-count"></span></summary>
      <p class="muted small">${t('Meldungen sind lokal verschlüsselt, normalerweise maximal 30 und sieben Tage. Ungeklärte Schreibvorgänge bleiben bis zur Kontrolle erhalten.','Notifications are encrypted locally, normally up to 30 for seven days. Unresolved writes are retained until reviewed.')}</p>
      <button type="button" class="btn secondary" data-bank-command="clear">${t('Erledigte Meldungen löschen','Clear completed notifications')}</button>
      <div id="bank-notice-rows"></div></details>
    </div></details>`;
}
function profileDialog(previous:Profile|undefined,onSaved:(status:BankNoticeStatus)=>void,active:()=>boolean):void{
  if(!active()||document.querySelector('#bank-profile-editor[open]'))return;
  const start={...defaultProfile(),...previous},dlg=document.createElement('dialog');dlg.id='bank-profile-editor';
  dlg.innerHTML=`<div class="modal-head"><h2>${previous?t('Bankprofil bearbeiten','Edit bank profile'):t('Bank hinzufügen','Add bank')}</h2><button class="btn text close-modal" type="button">✕</button></div>
    <form class="modal-body" novalidate>
    ${previous?'':`<label class="field">${t('Installierte App','Installed app')}<select id="bank-app-list"><option value="">${t('App wählen oder Paketnamen eingeben','Choose app or enter package name')}</option></select></label>`}
    <label class="field">${t('Bankname','Bank name')}<input id="bank-profile-name" maxlength="80" value="${esc(start.name)}"></label>
    <label class="field">${t('Android-Paketname','Android package name')}<input id="bank-profile-package" maxlength="200" value="${esc(start.packageName)}" ${previous?'readonly':''} placeholder="de.beispiel.bank"></label>
    <label class="field">${t('Währung (ISO-Code)','Currency (ISO code)')}<input id="bank-profile-currency" maxlength="3" value="${esc(start.currency)}" autocapitalize="characters" placeholder="EUR, USD, GBP"></label>
    <label class="field">${t('Nachkommastellen','Decimal places')}<input id="bank-profile-decimals" type="number" min="0" max="6" step="1" value="${esc(start.decimals)}"></label>
    <label class="field">${t('Weitere Währungsbegriffe und Symbole','Additional currency words and symbols')}<input id="bank-profile-tokens" maxlength="300" value="${esc(start.currencyTokens)}" placeholder="Euro, €"><span class="field-help">${t('ISO-Code wird immer erkannt. Nur eindeutige Begriffe dieser Währung eintragen. Kommagetrennt.','The ISO code is always recognized. Enter only unambiguous aliases for this currency, separated by commas.')}</span></label>
    <label class="field">${t('Zahlenformat der Bankmeldung','Notification number format')}<select id="bank-profile-format">${[['de','1.234,56'],['en','1,234.56'],['ch','1’234.56'],['space','1 234,56'],['space-dot','1 234.56']].map(([value,label])=>`<option value="${value}" ${start.format===value?'selected':''}>${label}</option>`).join('')}</select></label>
    <p class="muted small">${t('Begriffe durch Komma trennen. Die Eingaben sind Text, keine regulären Ausdrücke.','Separate phrases with commas. Inputs are literal text, not regular expressions.')}</p>
    <label class="field">${t('Transaktionsbegriffe','Transaction phrases')}<textarea id="bank-profile-transaction" maxlength="1200">${esc(start.transaction)}</textarea></label>
    <label class="field">${t('Einnahmen erkennen an','Income phrases')}<textarea id="bank-profile-income" maxlength="1200">${esc(start.income)}</textarea></label>
    <label class="field">${t('Ausgaben erkennen an','Expense phrases')}<textarea id="bank-profile-expense" maxlength="1200">${esc(start.expense)}</textarea></label>
    <label class="field">${t('Empfänger folgt auf (z. B. bei, von, an)','Payee follows (e.g. at, from, to)')}<input id="bank-profile-markers" maxlength="300" value="${esc(start.markers)}"></label>
    <details class="audit-list"><summary>${t('Meldungsformat überprüfen','Check message format')}</summary>
      <p class="muted small">${t('Beispieltext eingeben oder einfügen. Diese Prüfung speichert weder Meldung noch Buchung.','Enter or paste sample text. Checking it stores neither a notification nor a booking.')}</p>
      <label class="field">${t('Titel','Title')}<input id="bank-profile-example-title" maxlength="1000"></label>
      <label class="field">${t('Text','Text')}<textarea id="bank-profile-example-text" maxlength="2000"></textarea></label>
      <button type="button" class="btn secondary" id="bank-profile-check">${t('Format prüfen','Check format')}</button><p class="small" role="status" id="bank-profile-result"></p>
    </details>
    <p class="muted small">${t('Nach dem Speichern ist das Profil zunächst deaktiviert.','After saving, the profile is disabled until explicitly enabled.')}</p>
    <div id="bank-profile-error" role="alert"></div><div class="modal-actions"><button type="button" class="btn secondary close-modal">${t('Abbrechen','Cancel')}</button><button type="submit" class="btn primary">${t('Profil speichern','Save profile')}</button></div></form>`;
  document.body.appendChild(dlg);let busy=false;
  const field=(id:string)=>dlg.querySelector<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>('#'+id)!;
  const read=():ProfileConfig=>({name:field('bank-profile-name').value.trim(),packageName:field('bank-profile-package').value.trim(),format:field('bank-profile-format').value as ProfileConfig['format'],currency:field('bank-profile-currency').value.trim().toUpperCase(),decimals:field('bank-profile-decimals').value===''?-1:Number(field('bank-profile-decimals').value),currencyTokens:field('bank-profile-tokens').value.trim(),transaction:field('bank-profile-transaction').value.trim(),income:field('bank-profile-income').value.trim(),expense:field('bank-profile-expense').value.trim(),markers:field('bank-profile-markers').value.trim()});
  const err=dlg.querySelector<HTMLElement>('#bank-profile-error')!,submit=dlg.querySelector<HTMLButtonElement>('button[type=submit]')!;
  const fail=(msg:string)=>{err.className='error';err.textContent=msg;err.scrollIntoView({block:'nearest'});};
  field('bank-profile-currency').addEventListener('change',()=>{const code=field('bank-profile-currency').value.trim().toUpperCase();field('bank-profile-currency').value=code;try{field('bank-profile-decimals').value=String(localCurrency(code).decimals);}catch{}field('bank-profile-tokens').value=code==='EUR'?'Euro,Euros,€':'';});
  const valid=(p:ProfileConfig)=>/^[A-Z]{3}$/.test(p.currency)&&Number.isInteger(p.decimals)&&p.decimals>=0&&p.decimals<=6&&p.name&&p.packageName!=='de.fielanzen.offline'&&/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(p.packageName)&&p.transaction&&(p.income||p.expense);
  dlg.querySelectorAll('.close-modal').forEach(b=>b.addEventListener('click',()=>{if(!busy)dlg.close();}));dlg.addEventListener('cancel',e=>{if(busy)e.preventDefault();});dlg.addEventListener('close',()=>dlg.remove());
  if(!previous){
    void plugin.listApps().then(({apps})=>{
      if(!dlg.isConnected)return;const select=field('bank-app-list');
      select.insertAdjacentHTML('beforeend',apps.sort((a,b)=>a.name.localeCompare(b.name)).map(p=>`<option value="${esc(p.packageName)}">${esc(p.name)} · ${esc(p.packageName)}</option>`).join(''));
      select.addEventListener('change',()=>{const p=apps.find(a=>a.packageName===select.value);if(p){field('bank-profile-name').value=p.name;field('bank-profile-package').value=p.packageName;}});
    }).catch(()=>{});
  }
  dlg.querySelector('#bank-profile-check')!.addEventListener('click',async()=>{
    const p=read(),result=dlg.querySelector<HTMLElement>('#bank-profile-result')!;
    if(!valid(p)){result.textContent=t('Zuerst Bankprofil vollständig ausfüllen.','Complete the bank profile first.');return;}
    try{const response=await plugin.previewProfile({json:JSON.stringify(p),title:field('bank-profile-example-title').value,text:field('bank-profile-example-text').value});result.textContent=response.matched&&response.result?`${direction(response.result.kind)} · ${amount(response.result.amountMinor,currencySpec(response.result))} · ${response.result.payee||t('Empfänger unklar','Payee unclear')}`:t('Keine passende Transaktion erkannt.','No matching transaction recognized.');}
    catch{result.textContent=t('Format konnte nicht geprüft werden.','Unable to check format.');}
  });
  dlg.querySelector('form')!.addEventListener('submit',async e=>{
    e.preventDefault();if(busy||!active())return;
    const p=read();if(!valid(p)){fail(t('Bitte Bankname, gültigen Paketnamen und Erkennungsbegriffe eingeben.','Enter bank name, valid package name and recognition phrases.'));return;}
    busy=true;submit.disabled=true;
    try{const status=await plugin.saveProfile({json:JSON.stringify(p)});dlg.close();onSaved(status);}
    catch{fail(t('Profil konnte nicht gespeichert werden. Prüfe Format und Paketname.','Unable to save profile. Check format and package name.'));}
    finally{busy=false;submit.disabled=false;}
  });dlg.showModal();
}
export function mountBankNoticeSettings(root:HTMLDetailsElement,active:()=>boolean):void{
  const good=()=>root.isConnected&&root.open&&active(),statusEl=root.querySelector<HTMLElement>('#bank-notice-status')!,profiles=root.querySelector<HTMLElement>('#bank-notice-profiles')!,rows=root.querySelector<HTMLElement>('#bank-notice-rows')!,msg=root.querySelector<HTMLElement>('#bank-notice-message')!;
  let current:BankNoticeStatus|null=null,busy=false;
  const display=(status:BankNoticeStatus)=>{
    if(!good())return;current=status;
    statusEl.textContent=(status.accessGranted?t('Android-Zugriff erteilt','Android access granted'):t('Android-Zugriff fehlt','Android access missing'))+' · '+(status.connected?t('Dienst verbunden','Listener connected'):t('Dienst nicht verbunden','Listener disconnected'));
    profiles.innerHTML=status.profiles.map(p=>`<div class="bank-mapping-rule"><label class="bank-diagnosis-profile"><input type="checkbox" data-bank-profile="${esc(p.id)}" ${p.enabled?'checked':''}><span><strong>${esc(p.name)}</strong><small>${esc(p.packageName)} · ${esc(currencySpec(p).currency)} · ${p.enabled?t('Aktiv','Enabled'):t('Deaktiviert','Disabled')}</small></span></label>
      <div class="btn-row"><button type="button" class="btn secondary" data-bank-command="edit" data-id="${esc(p.id)}">${t('Format bearbeiten','Edit format')}</button><button type="button" class="btn danger" data-bank-command="remove" data-id="${esc(p.id)}">${t('Entfernen','Remove')}</button></div></div>`).join('');
    root.querySelector('#bank-history-count')!.textContent='('+status.rows.length+')';
    rows.innerHTML=(status.storageError?`<p class="error">${t('Meldungsspeicher nicht lesbar.','Notification storage unreadable.')}</p>`:'')+status.rows.filter(r=>!r.test).map(r=>`<div class="bank-mapping-rule"><strong>${esc(r.payee||direction(r.kind))} · ${esc(amount(r.amountMinor,currencySpec(r)))}</strong><small>${esc(new Date(r.postedAt).toLocaleString())} · ${r.reviewState==='booked'?t('Gebucht','Booked'):r.reviewState==='processing'?t('Schreibvorgang ungeklärt','Write unresolved'):r.reviewState==='dismissed'?t('Verworfen','Dismissed'):r.reviewState==='simulated'?t('Frühere Simulation – nicht gebucht','Earlier simulation – not booked'):t('Offen','Open')}</small><details><summary>${t('Meldungstext (bereinigt)','Redacted message')}</summary><p>${esc(r.title)} · ${esc(r.text)}</p></details></div>`).join('');
    root.querySelector('#bank-mapping-panel')?.dispatchEvent(new Event('bank-profiles-changed'));
  };
  const refresh=async()=>{if(!good()||busy)return;try{display(await plugin.getStatus());}catch{statusEl.textContent=t('Status nicht verfügbar.','Status unavailable.');}};
  const run=async(fn:()=>Promise<unknown>)=>{if(!good()||busy)return;busy=true;msg.textContent='';try{await fn();}catch{msg.textContent=t('Aktion fehlgeschlagen. Einstellungen prüfen.','Action failed. Check settings.');}finally{busy=false;void refresh();}};
  root.addEventListener('toggle',()=>{if(root.isConnected){expanded=root.open;if(expanded)void refresh();}});
  root.addEventListener('bank-refresh',()=>void refresh());
  root.addEventListener('change',e=>{const target=e.target as HTMLInputElement;if(target.dataset.bankProfile)void run(()=>plugin.setProfileEnabled({id:target.dataset.bankProfile!,enabled:target.checked}));});
  root.addEventListener('click',e=>{
    const b=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-bank-command]');if(!b||busy||!good())return;
    const p=current?.profiles.find(x=>x.id===b.dataset.id);
    switch(b.dataset.bankCommand){
      case 'refresh':void refresh();break;
      case 'access':void run(()=>plugin.openAccessSettings());break;
      case 'add':profileDialog(undefined,display,good);break;
      case 'edit':if(p)profileDialog(p,display,good);break;
      case 'remove':if(p&&window.confirm(t('Bankprofil entfernen? Gespeicherte Zuordnungen bleiben für denselben Paketnamen erhalten; die Erfassung endet.','Remove bank profile? Mappings remain for the same package; capture stops.')))void run(()=>plugin.removeProfile({id:p.id}));break;
      case 'clear':if(window.confirm(t('Erledigte Meldungen löschen? Offene und ungeklärte Vorschläge bleiben.','Clear completed notifications? Open and unresolved proposals remain.')))void run(()=>plugin.clear());break;
    }
  });if(root.open)void refresh();
}
export function refreshBankNoticeSettings():void{document.querySelector('#bank-notice-settings[open]')?.dispatchEvent(new Event('bank-refresh'));}
