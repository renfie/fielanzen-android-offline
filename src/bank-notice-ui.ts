// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
import {registerPlugin} from '@capacitor/core';
import {runningNatively} from './file-export.js';
import {uiEnglish} from './i18n.js';
import type {BankMappings} from './bank-notice-mapping.js';

type Fixture='card'|'debit'|'debit2'|'income'|'duplicate';
export type BankNoticeResult={id?:string;reviewState?:'open'|'simulated'|'dismissed';reviewedAt?:number;test:boolean;providerId:string;title:string;text:string;kind:'expense'|'income'|'unknown';
  payee:string;amountMinor:number|null;reason:string;repeatCount:number;possibleDuplicate:boolean;postedAt:number;receivedAt:number};
export type Profile={id:string;name:string;enabled:boolean;packageName?:string;formatVerified?:boolean};
export type BankNoticeStatus={accessGranted:boolean;connected:boolean;canPost:boolean;profiles:Profile[];rows:Result[];ignored:number;failures:number;storageError:boolean};
type Result=BankNoticeResult;
type Status=BankNoticeStatus;
interface NativeBankNotice {
  getStatus():Promise<Status>;
  openAccessSettings():Promise<void>;
  setProfileEnabled(options:{id:string;enabled:boolean}):Promise<Status>;
  clear():Promise<Status>;
  getMappings(options:{scope:string}):Promise<BankMappings>;
  putMappings(options:{scope:string;expectedRevision:number;json:string}):Promise<BankMappings>;
  reviewAndRemember(options:{id:string;scope:string;expectedRevision:number;ruleJson:string}):Promise<BankMappings>;
  clearAllMappings():Promise<void>;
  reviewSuggestion(options:{id:string;decision:'simulated'|'dismissed';acknowledgeDuplicate?:boolean}):Promise<Status>;
  simulate(options:{type:Fixture}):Promise<Result>;
  postFixture(options:{type:Fixture}):Promise<void>;
}
export const bankNoticePlugin=registerPlugin<NativeBankNotice>('FieLanzenBankNotice');
export const bankNoticeAvailable=()=>runningNatively()&&Boolean((window as typeof window&{Capacitor?:{isPluginAvailable?:(n:string)=>boolean}}).Capacitor?.isPluginAvailable?.('FieLanzenBankNotice'));
const plugin=bankNoticePlugin;
const available=bankNoticeAvailable;
const t=(de:string,en:string)=>uiEnglish()?en:de;
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
let expanded=false;
let fixture:Fixture='card';
let simulated:Result|null=null; // fictitious test data only; never persisted
export function bankNoticeSettingsHtml():string{
  return `<details class="card account-disclosure bank-diagnosis" id="bank-notice-settings" ${expanded?'open':''}>
    <summary class="disclosure-toggle"><span><strong>${t('Automatischer Buchungsimport','Automatic booking import')}</strong><small>${t('Test- und Diagnosemodus · keine echten Buchungen','Test and diagnostic mode · no real bookings')}</small></span><span class="disclosure-chevron">⌄</span></summary>
    <div class="disclosure-body">
      <p class="notice"><strong>${t('Entwicklungsversion – Zuordnung und Vorschläge','Development build – mapping and suggestions')}</strong><br>${t('Es werden keine Finanzbuchungen angelegt oder übertragen. Buchungsvorschläge findest du unter Buchungen. Bankformate sind noch nicht verifiziert.','No financial bookings are created or transmitted. Find suggestions under Bookings. Bank formats have not been verified yet.')}</p>
      <h3>${t('Android-Benachrichtigungszugriff','Android notification access')}</h3>
      <p class="muted small">${t('Android erlaubt dem Dienst grundsätzlich Zugriff auf Benachrichtigungen. FieLanzen wertet nur ausdrücklich aktivierte, unterstützte Bank-Apps und eigene Testmeldungen aus. Andere Apps und erkennbare Sicherheitsmeldungen werden ignoriert.','Android grants the service access to notifications in general. FieLanzen only processes explicitly enabled, supported bank apps and its own test notifications. Other apps and recognizable security messages are ignored.')}</p>
      <div id="bank-notice-status" role="status" aria-live="polite" class="muted small">${t('Status wird geladen …','Loading status …')}</div>
      <div class="btn-row"><button type="button" class="btn primary" data-bank-command="access">${t('Benachrichtigungszugriff öffnen','Open notification access')}</button><button type="button" class="btn secondary" data-bank-command="refresh">${t('Status aktualisieren','Refresh status')}</button></div>
      <h3>${t('Bankprofile','Bank profiles')}</h3>
      <p class="muted small">${t('Bank für Diagnose einzeln freigeben. Die bankspezifischen Formate sind im Profilcode hinterlegt; weitere Bankprofile können ergänzt werden. Nicht unterstützte Apps werden nicht ausgewertet.','Enable each bank profile individually. Bank-specific formats are defined in the profile code; more profiles can be added. Unsupported apps are not processed.')}</p>
      <div id="bank-notice-profiles"></div>
      <div id="bank-mapping-settings"></div>
      <h3>${t('Testnachrichten','Test notifications')}</h3>
      <label class="field">${t('Beispiel auswählen','Choose example')}<select id="bank-notice-fixture">
        ${([['card',t('Kartenzahlung','Card payment')],['debit',t('Lastschrift','Direct debit')],['debit2',t('Lastschrift – anderer Betrag','Direct debit – different amount')],['income',t('Geldeingang','Incoming payment')],['duplicate',t('Doppelte Meldung','Duplicate notification')]] as [Fixture,string][]).map(([v,label])=>`<option value="${v}" ${fixture===v?'selected':''}>${esc(label)}</option>`).join('')}
      </select></label>
      <div class="btn-row"><button type="button" class="btn primary" data-bank-command="simulate">${t('Test in der App','Test inside app')}</button><button type="button" class="btn secondary" data-bank-command="post">${t('Android-Testmeldung senden','Send Android test notification')}</button></div>
      <p class="muted small">${t('Der In-App-Test benötigt keine Freigabe und speichert nichts. Die Android-Testmeldung prüft den tatsächlichen Benachrichtigungsdienst und benötigt zusätzlich die Erlaubnis, Benachrichtigungen zu senden.','The in-app test needs no permission and stores nothing. The Android test exercises the actual listener and additionally requires permission to send notifications.')}</p>
      <div id="bank-notice-simulation" aria-live="polite">${simulated?resultHtml(simulated,t('In-App-Simulation','In-app simulation')):''}</div>
      <div id="bank-notice-message" role="status" aria-live="polite" class="muted small"></div>
      <h3>${t('Erfasste Meldungen','Captured notifications')}</h3>
      <p class="muted small">${t('Nur lokal verschlüsselt, höchstens 30 Einträge. Beim Zugriff werden Einträge älter als sieben Tage entfernt. Diagnose enthält eventuell persönliche Daten: vor dem Teilen prüfen. Gespeicherte Zuordnungen bleiben beim Löschen der Diagnose erhalten.','Encrypted on this device only, up to 30 entries. Entries older than seven days are removed on access. Diagnostics may contain personal data: review before sharing. Clearing diagnostics retains saved mappings.')}</p>
      <div class="btn-row"><button type="button" class="btn secondary" data-bank-command="refresh">${t('Meldungen aktualisieren','Refresh notifications')}</button><button type="button" class="btn danger" data-bank-command="clear">${t('Diagnose löschen','Clear diagnosis')}</button></div>
      <div id="bank-notice-rows"></div>
    </div>
  </details>`;
}
function resultHtml(row:Result,label:string):string{
  const locale=uiEnglish()?'en-GB':'de-DE';
  const date=Number.isFinite(row.postedAt)?new Date(row.postedAt).toLocaleString(locale):'';
  const kind=row.kind==='income'?t('Einnahme','Income'):row.kind==='expense'?t('Ausgabe','Expense'):t('Buchungsart unklar','Unknown direction');
  const valid=typeof row.amountMinor==='number'&&Number.isSafeInteger(row.amountMinor);
  const amount=valid?new Intl.NumberFormat(locale,{style:'currency',currency:'EUR'}).format((row.amountMinor as number)/100):t('Nicht eindeutig','Not unambiguous');
  const signed=valid&&row.kind!=='unknown'?(row.kind==='expense'?'−':'+')+amount:amount;
  const state=row.reason==='provisional'?t('Vorläufig erkannt','Provisionally recognized'):row.reason==='multiple_amounts'?t('Mehrere Beträge – prüfen','Multiple amounts – review'):row.reason==='missing_amount'?t('Betrag fehlt – prüfen','Missing amount – review'):t('Buchungsart prüfen','Review booking direction');
  return `<article class="bank-diagnosis-row">
    <div class="section-title"><strong>${esc(label)}</strong><small class="muted">${esc(date)}</small></div>
    <p class="small"><strong>${esc(state)}</strong> · ${esc(kind)}</p>
    <div class="bank-diagnosis-amount">${esc(signed)}</div>
    <p class="small">${t('Empfänger / Zahler','Payee / payer')}: <strong>${esc(row.payee||t('Nicht erkannt','Not recognized'))}</strong></p>
    ${row.repeatCount>0?`<p class="warning small">${t('Identische Zustellung wiederholt','Identical delivery repeated')}: ${esc(row.repeatCount)}</p>`:''}
    ${row.possibleDuplicate?`<p class="warning small">${t('Mögliches Duplikat – keine Buchung ausgelöst.','Possible duplicate – no booking triggered.')}</p>`:''}
    <details class="audit-list"><summary>${t('Meldungstext (bereinigt)','Notification text (redacted)')}</summary><p class="bank-diagnosis-text"><strong>${esc(row.title)}</strong><br>${esc(row.text)}</p></details>
    <p class="muted small">${!row.id?t('Reine In-App-Simulation – kein gespeicherter Vorschlag.','In-app simulation only – no saved suggestion.'):row.reviewState==='simulated'?t('Simulation abgeschlossen – nicht gebucht.','Simulation completed – not booked.'):row.reviewState==='dismissed'?t('Vorschlag verworfen – nicht gebucht.','Suggestion dismissed – not booked.'):t('Diagnose, nicht gebucht. Vorschlag unter Buchungen prüfen.','Diagnosis, not booked. Review suggestion under Bookings.')}</p>
  </article>`;
}
export function mountBankNoticeSettings(root:HTMLDetailsElement,active:()=>boolean):void{
  const good=()=>root.isConnected&&root.open&&active();
  const statusEl=root.querySelector<HTMLElement>('#bank-notice-status')!;
  const profiles=root.querySelector<HTMLElement>('#bank-notice-profiles')!;
  const rows=root.querySelector<HTMLElement>('#bank-notice-rows')!;
  const msg=root.querySelector<HTMLElement>('#bank-notice-message')!;
  const sim=root.querySelector<HTMLElement>('#bank-notice-simulation')!;
  const selector=root.querySelector<HTMLSelectElement>('#bank-notice-fixture')!;
  const controls=Array.from(root.querySelectorAll<HTMLButtonElement>('[data-bank-command]'));
  let current:Status|null=null;
  let busy=false;
  const setControls=()=>{
    for(const button of controls){
      const command=button.dataset.bankCommand;
      button.disabled=!available()||busy||(command==='post'&&!current?.connected);
    }
    selector.disabled=!available()||busy;
    profiles.querySelectorAll<HTMLInputElement>('input').forEach(input=>input.disabled=busy);
  };
  const display=(status:Status)=>{
    if(!good())return;
    current=status;
    statusEl.textContent=(status.accessGranted?t('Android-Zugriff erteilt','Android access granted'):t('Android-Zugriff fehlt','Android access not granted'))+' · '+
      (status.connected?t('Dienst verbunden','Listener connected'):t('Dienst nicht verbunden','Listener disconnected'))+' · '+
      (status.canPost?t('Testmeldungen erlaubt','Test notifications allowed'):t('Senden noch nicht erlaubt','Sending not permitted yet'));
    profiles.innerHTML=status.profiles.map(p=>`<label class="bank-diagnosis-profile"><input type="checkbox" data-bank-profile="${esc(p.id)}" ${p.enabled?'checked':''}><span><strong>${esc(p.name)}</strong><small>${p.enabled?t('Diagnose aktiviert','Diagnosis enabled'):t('Deaktiviert','Disabled')} · ${p.formatVerified?t('Format verifiziert','Format verified'):t('Format vorläufig','Provisional format')}</small>${p.packageName?`<small>${esc(p.packageName)}</small>`:''}</span></label>`).join('');
    const profileNames=new Map(status.profiles.map(p=>[p.id,p.name]));
    rows.innerHTML=(status.storageError?`<p class="error">${t('Verschlüsselte Diagnose konnte nicht gelesen werden. Sie kann gelöscht werden.','Encrypted diagnostics could not be read. You can clear them.')}</p>`:'')+
      `<p class="muted small">${t('Erfasste Meldungen','Captured notifications')}: ${esc(status.rows.length)} · ${t('Nicht passende Bankmeldungen ignoriert','Nonmatching bank notifications ignored')}: ${esc(status.ignored)}${status.failures?(' · '+t('Speicherfehler (seit Dienststart)','Storage errors (since service start)')+': '+esc(status.failures)):''}</p>`+
      status.rows.map(row=>resultHtml(row,row.test?t('Android-Testmeldung','Android test notification'):(profileNames.get(row.providerId)??row.providerId))).join('')+
      (!status.rows.length?`<div class="empty">${t('Noch keine Meldungen erfasst.','No notifications captured yet.')}</div>`:'');
    setControls();
  };
  const refresh=async()=>{
    if(!good())return;
    if(!available()){
      statusEl.textContent=t('Der Benachrichtigungsdienst ist nur in der installierten Android-Test-APK verfügbar.','The notification listener is available only in the installed Android test APK.');
      setControls();return;
    }
    try{display(await plugin.getStatus());}
    catch{if(good())statusEl.textContent=t('Status konnte nicht gelesen werden.','Status could not be read.');}
    finally{if(good())setControls();}
  };
  const run=async(operation:()=>Promise<void>)=>{
    if(!good()||busy||!available())return;
    busy=true;msg.textContent='';setControls();
    try{await operation();}
    catch{if(good())msg.textContent=t('Aktion fehlgeschlagen. Prüfe Android-Freigaben und aktualisiere den Status.','Action failed. Check Android permissions and refresh status.');}
    finally{busy=false;if(good()){setControls();void refresh();}}
  };
  root.addEventListener('toggle',()=>{if(!root.isConnected)return;expanded=root.open;if(expanded)void refresh();else{rows.innerHTML='';profiles.innerHTML='';current=null;}});
  root.addEventListener('bank-refresh',()=>{if(!busy)void refresh();});
  root.addEventListener('change',event=>{
    const input=event.target as HTMLInputElement;
    if(input.id==='bank-notice-fixture'){fixture=selector.value as Fixture;simulated=null;sim.innerHTML='';return;}
    if(input.dataset.bankProfile){
      const id=input.dataset.bankProfile,enabled=input.checked;
      void run(async()=>display(await plugin.setProfileEnabled({id,enabled})));
    }
  });
  root.addEventListener('click',event=>{
    const button=(event.target as HTMLElement).closest<HTMLButtonElement>('[data-bank-command]');
    if(!button||button.disabled)return;
    const command=button.dataset.bankCommand;
    if(command==='refresh'){void refresh();return;}
    if(command==='clear'&&!window.confirm(t('Alle gespeicherten Diagnosemeldungen löschen? Finanzbuchungen bleiben unverändert.','Clear all stored diagnostic notifications? Financial bookings remain unchanged.')))return;
    void run(async()=>{
      if(command==='access')await plugin.openAccessSettings();
      else if(command==='clear'){display(await plugin.clear());simulated=null;if(good())sim.innerHTML='';}
      else if(command==='simulate'){
        simulated=await plugin.simulate({type:fixture});
        if(good())sim.innerHTML=resultHtml(simulated,t('In-App-Simulation','In-app simulation'));
      }else if(command==='post'){
        await plugin.postFixture({type:fixture});
        if(good())msg.textContent=t('Testmeldung angefordert. Erfassung unten prüfen.','Test notification requested. Check capture below.');
        window.setTimeout(()=>{if(good())void refresh();},1200);
      }
    });
  });
  setControls();
  if(root.open)void refresh();
}
export function refreshBankNoticeSettings():void{
  document.querySelector('#bank-notice-settings[open]')?.dispatchEvent(new Event('bank-refresh'));
}
