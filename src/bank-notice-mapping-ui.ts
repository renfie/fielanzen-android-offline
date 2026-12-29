// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.

import {bankNoticePlugin,bankNoticeAvailable} from './bank-notice-ui.js';
import {findMerchantRule,resolveAccount,setAccountMapping,setMerchantRule,withoutMerchantRule,type BankMappings,type MerchantMapping} from './bank-notice-mapping.js';
import {getMappings,putMappings,type MappingScope} from './bank-notice-mapping-store.js';
import {currencySpec} from './money.js';
import {previewAccounts,type PreviewChoices,type PreviewKind} from './bank-notice-preview.js';
import {attachPicker} from './bank-notice-suggestions.js';
import {exactSuggestion} from './suggestion-ui.js';
import {uiEnglish} from './i18n.js';
const t=(de:string,en:string)=>uiEnglish()?en:de;
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
let selectedProvider='comdirect',expanded=false;
const kindName=(kind:PreviewKind)=>kind==='income'?t('Einnahme','Income'):t('Ausgabe','Expense');
/** Mapping editor uses the ordinary scrollable, searchable master-data pickers. */
function editRule(providerId:string,providerName:string,previous:MerchantMapping|undefined,choices:PreviewChoices,
  active:()=>boolean,save:(rule:MerchantMapping)=>Promise<void>):void{
  if(!active()||document.querySelector('#bank-mapping-editor[open]'))return;
  const dlg=document.createElement('dialog');dlg.id='bank-mapping-editor';
  const initialKind=previous?.kind??'expense';
  dlg.innerHTML=`<div class="modal-head"><h2>${previous?t('Regel bearbeiten','Edit rule'):t('Zuordnungsregel hinzufügen','Add mapping rule')}</h2><button type="button" class="btn text close-modal" aria-label="${t('Schließen','Close')}">✕</button></div>
    <form class="modal-body" novalidate><p class="notice">${esc(providerName)} · ${t('Nur Zuordnungsregel. Keine Buchung.','Mapping rule only. No booking.')}</p>
    <label class="field">${t('Erkannter Empfänger (genauer Meldungsname)','Detected payee (exact notification name)')}<input id="mapping-merchant" maxlength="100" value="${esc(previous?.merchant??'')}" ${previous?'readonly':''} placeholder="REWE"></label>
    <label class="field">${t('Buchungsart','Direction')}<select id="mapping-kind" ${previous?'disabled':''}><option value="expense" ${initialKind==='expense'?'selected':''}>${t('Ausgabe','Expense')}</option><option value="income" ${initialKind==='income'?'selected':''}>${t('Einnahme','Income')}</option></select></label>
    <div class="field server-search-field"><label for="mapping-category-search">${t('Kategorie zuordnen','Assign category')}</label><div class="category-picker"><input id="mapping-category-search" class="category-query" type="search" autocomplete="off" value="${esc(previous?.category.name??'')}"><div id="mapping-category-menu" class="category-menu" hidden></div></div></div>
    <div class="field server-search-field"><label for="mapping-payee">${t('Empfänger ersetzen (optional)','Replace payee (optional)')}</label><div class="payee-picker"><input id="mapping-payee" autocomplete="off" maxlength="100" value="${esc(previous?.payee?.name??previous?.payeeText??'')}" placeholder="${t('Leer = Meldungsname behalten','Empty = keep notification name')}"><div id="mapping-payee-menu" class="payee-menu" hidden></div></div></div>
    <p class="muted small">${t('Die Regel greift nur bei gleichem Bankprofil, gleicher Buchungsart und gleichem Namen (Groß-/Kleinschreibung egal).','The rule only matches the same profile, direction and name (case-insensitive).')}</p>
    <div id="mapping-edit-error" role="alert" aria-live="assertive"></div>
    <div class="modal-actions"><button type="button" class="btn secondary close-modal">${t('Abbrechen','Cancel')}</button><button type="submit" class="btn primary">${t('Regel speichern','Save rule')}</button></div></form>`;
  document.body.appendChild(dlg);
  const kind=dlg.querySelector<HTMLSelectElement>('#mapping-kind')!;
  const category=dlg.querySelector<HTMLInputElement>('#mapping-category-search')!;
  const payee=dlg.querySelector<HTMLInputElement>('#mapping-payee')!;
  let categoryId=previous?.category.id??0,payeeId=previous?.payee?.id??0;
  const categories=()=>choices.categories.filter(c=>c.kind===kind.value);
  const closeCategory=attachPicker(dlg,category,dlg.querySelector<HTMLDivElement>('#mapping-category-menu')!,categories,choices.categoryUsage,c=>{categoryId=c.id;},()=>{categoryId=0;});
  attachPicker(dlg,payee,dlg.querySelector<HTMLDivElement>('#mapping-payee-menu')!,()=>choices.payees,choices.payeeUsage,p=>{payeeId=p.id;},()=>{payeeId=0;});
  kind.addEventListener('change',()=>{categoryId=0;category.value='';closeCategory();});
  const err=dlg.querySelector<HTMLElement>('#mapping-edit-error')!;
  const submit=dlg.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  let busy=false;
  dlg.querySelectorAll('.close-modal').forEach(b=>b.addEventListener('click',()=>{if(!busy)dlg.close();}));
  dlg.addEventListener('close',()=>dlg.remove());
  dlg.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  dlg.querySelector('form')!.addEventListener('submit',e=>{
    e.preventDefault();if(busy||!active())return;
    const merchant=dlg.querySelector<HTMLInputElement>('#mapping-merchant')!.value.trim();
    const c=categoryId?categories().find(x=>x.id===categoryId&&x.name===category.value):exactSuggestion(categories(),category.value);
    const p=payeeId?choices.payees.find(x=>x.id===payeeId&&x.name===payee.value):exactSuggestion(choices.payees,payee.value);
    if(!merchant||merchant.length>100||!c||payee.value.trim().length>100){
      err.className='error';err.textContent=t('Bitte Meldungsnamen und passende Kategorie auswählen.','Enter a notification name and select a matching category.');return;
    }
    busy=true;submit.disabled=true;
    void save({providerId,merchant,kind:kind.value as PreviewKind,category:{id:c.id,name:c.name},payee:p?{id:p.id,name:p.name}:null,...(!p&&payee.value.trim()?{payeeText:payee.value.trim()}:{})}).then(()=>dlg.close())
      .catch(error=>{err.className='error';err.textContent=error instanceof Error?error.message:t('Regel konnte nicht gespeichert werden.','Unable to save rule.');})
      .finally(()=>{busy=false;submit.disabled=false;});
  });
  dlg.showModal();
}
export function mountBankMappingSettings(container:HTMLElement,getChoices:()=>PreviewChoices,getScope:MappingScope,active:()=>boolean):void{
  if(!bankNoticeAvailable())return;
  container.innerHTML=`<details class="filter-disclosure bank-mapping" id="bank-mapping-panel" ${expanded?'open':''}><summary class="disclosure-toggle"><span><strong>${t('Konten & Zuordnungsregeln','Accounts & mapping rules')}</strong><small>${t('Je Bankprofil und Datenquelle','Per bank profile and data source')}</small></span><span class="disclosure-chevron">⌄</span></summary>
  <div class="disclosure-body"><p class="muted small">${t('Zuordnungen gelten je Bankprofil und aktiver Datenquelle.','Mappings are separate per bank profile and active data source.')}</p>
  <div id="bank-mapping-message" class="small" role="status" aria-live="polite"></div><div id="bank-mapping-content"></div>
  <div class="btn-row"><button type="button" class="btn secondary" data-mapping-action="refresh">${t('Aktualisieren','Refresh')}</button><button type="button" class="btn danger" data-mapping-action="clear-all">${t('Alle Zuordnungen dieses Geräts löschen','Clear all mappings on this device')}</button></div></div></details>`;
  const panel=container.querySelector<HTMLDetailsElement>('#bank-mapping-panel')!;
  const outer=container.closest<HTMLDetailsElement>('#bank-notice-settings')!;
  const content=panel.querySelector<HTMLElement>('#bank-mapping-content')!;
  const msg=panel.querySelector<HTMLElement>('#bank-mapping-message')!;
  let data:BankMappings|null=null,scope='';
  let profiles:{id:string;name:string;currency?:string;decimals?:number}[]=[];
  const selectedCurrency=()=>currencySpec(profiles.find(p=>p.id===selectedProvider));
  let busy=false,request=0;
  const good=()=>container.isConnected&&outer.open&&panel.open&&active();
  const providerName=()=>profiles.find(p=>p.id===selectedProvider)?.name??selectedProvider;
  const display=()=>{
    if(!good()||!data)return;
    if(!profiles.length){content.textContent=t('Zuerst ein Bankprofil hinzufügen.','Add a bank profile first.');return;}
    const choices=getChoices();
    const saved=data.accounts.find(a=>a.providerId===selectedProvider);
    const account=resolveAccount(data,selectedProvider,choices,selectedCurrency());
    const rules=data.rules.filter(r=>r.providerId===selectedProvider);
    content.innerHTML=`<label class="field">${t('Bankprofil','Bank profile')}<select id="mapping-provider">${profiles.map(p=>`<option value="${esc(p.id)}" ${p.id===selectedProvider?'selected':''}>${esc(p.name)} · ${esc(currencySpec(p).currency)} (${data!.rules.filter(r=>r.providerId===p.id).length} ${t('Regeln','rules')})</option>`).join('')}</select></label>
      <p class="muted small">${choices.mode==='server'?t('Zuordnungen für den aktiven Dashboard-Geräteschlüssel.','Mappings for the active dashboard device key.'):t('Zuordnungen für die lokale Finanzverwaltung.','Mappings for local finances.')}</p>
      <label class="field">${t('Standardkonto für dieses Profil','Default account for this profile')}<select id="mapping-account"><option value="">${t('Kein Standardkonto – manuell wählen','No default account – choose manually')}</option>${previewAccounts(choices,selectedCurrency()).map(a=>`<option value="${a.id}" ${account?.id===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label>
      ${saved&&!account?`<p class="warning small">${t('Gespeichertes Konto nicht mehr eindeutig verfügbar. Bitte neu zuordnen.','Saved account no longer available unambiguously. Assign again.')}</p>`:''}
      <button type="button" class="btn primary" data-mapping-action="account">${t('Kontozuordnung speichern','Save account mapping')}</button>
      <p class="muted small">${t('Bei mehreren Bankkonten in derselben Bank-App kein pauschales Standardkonto wählen, wenn die Meldung das Konto nicht eindeutig nennt.','For multiple accounts in one bank app, do not set a blanket default if the notification does not identify the account.')}</p>
      <h3>${t('Empfänger- und Kategorieregeln','Payee and category rules')} (${rules.length})</h3><p class="muted small">${esc(providerName())} · ${t('auf diesem Gerät gespeichert','saved on this device')}</p>
      <button type="button" class="btn secondary" data-mapping-action="add">${t('+ Regel hinzufügen','+ Add rule')}</button>
      ${rules.length?rules.map((r,i)=>{
        const stale=!choices.categories.some(c=>c.kind===r.kind&&c.id===r.category.id&&c.name===r.category.name)||
          Boolean(r.payee&&!choices.payees.some(p=>p.id===r.payee!.id&&p.name===r.payee!.name));
        return `<div class="bank-mapping-rule"><strong>${esc(r.merchant)} · ${esc(kindName(r.kind))}</strong><small>${esc(r.category.name)}${r.payee||r.payeeText?' · '+esc(r.payee?.name??r.payeeText):''}</small>
          ${stale?`<p class="warning small">${t('Stammdaten geändert – Regel prüfen.','Master data changed – review rule.')}</p>`:''}
          <div class="btn-row"><button type="button" class="btn secondary" data-mapping-action="edit" data-rule-index="${i}">${t('Bearbeiten','Edit')}</button><button type="button" class="btn danger" data-mapping-action="delete" data-rule-index="${i}">${t('Löschen','Delete')}</button></div></div>`;
      }).join(''):`<p class="muted small">${t('Noch keine Regeln. Alternativ bei der Übernahme eines Vorschlags eine Zuordnung merken.','No rules yet. Alternatively remember a mapping when accepting a suggestion.')}</p>`}
      `;
  };
  const refresh=async()=>{
    if(!good()||busy)return;
    const serial=++request;
    try{
      const currentScope=await getScope();
      const [mappings,status]=await Promise.all([getMappings(currentScope),bankNoticePlugin.getStatus()]);
      const latestScope=await getScope();
      if(serial!==request||!good()||latestScope!==currentScope)return;
      scope=currentScope;data=mappings;
      profiles=status.profiles;
      if(!profiles.some(p=>p.id===selectedProvider))selectedProvider=profiles[0]?.id??'';
      display();
    }catch{if(good()&&serial===request){data=null;content.innerHTML='';msg.textContent=t('Zuordnungen nicht verfügbar. Bitte Einstellungen neu öffnen.','Mappings unavailable. Reopen settings.');}}
  };
  const change=async(next:BankMappings)=>{
    if(!data||!good()||await getScope()!==scope)throw new Error(t('Datenquelle gewechselt.','Data source changed.'));
    try{data=await putMappings(scope,next);}
    catch{throw new Error(t('Zuordnungen konnten nicht gespeichert werden. Bitte aktualisieren.','Unable to save mappings. Refresh first.'));}
    display();if(good())msg.textContent=t('Zuordnung gespeichert und geprüft.','Mapping saved and verified.');
  };
  panel.addEventListener('bank-profiles-changed',()=>void refresh());
  panel.addEventListener('toggle',()=>{if(container.isConnected){expanded=panel.open;if(panel.open)void refresh();else{data=null;content.innerHTML='';}}});
  outer.addEventListener('toggle',()=>{if(outer.open&&panel.open)void refresh();else if(!outer.open){data=null;content.innerHTML='';}});
  container.addEventListener('change',e=>{
    if((e.target as HTMLElement).id==='mapping-provider'&&!busy){selectedProvider=(e.target as HTMLSelectElement).value;display();}
  });
  container.addEventListener('click',e=>{
    const button=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-mapping-action]');
    if(!button||!good()||busy)return;
    const action=button.dataset.mappingAction,provider=selectedProvider;
    if(action==='refresh'){void refresh();return;}
    const operate=async(fn:()=>Promise<void>)=>{busy=true;button.disabled=true;try{await fn();}catch(e){if(good())msg.textContent=e instanceof Error?e.message:String(e);}finally{busy=false;button.disabled=false;}};
    if(action==='clear-all'){
      if(window.confirm(t('Alle gespeicherten Zuordnungen auf diesem Gerät löschen (alle Banken und Datenquellen)? Finanzbuchungen bleiben unverändert.','Clear all saved mappings on this device (all banks and sources)? Financial bookings are unchanged.'))){
        void operate(async()=>{request++;await bankNoticePlugin.clearAllMappings();data=null;content.innerHTML='';msg.textContent=t('Alle Zuordnungen gelöscht.','All mappings cleared.');}).finally(()=>void refresh());
      }
      return;
    }
    if(!data)return;
    const current=data,choices=getChoices(),rules=current.rules.filter(r=>r.providerId===provider);
    const previous=rules[Number(button.dataset.ruleIndex)];
    if(action==='account'){
      const id=Number(content.querySelector<HTMLSelectElement>('#mapping-account')!.value);
      const account=id?previewAccounts(choices,selectedCurrency()).find(a=>a.id===id):null;
      if(id&&!account)return;
      void operate(()=>change(setAccountMapping(current,provider,account??null)));
    }else if(action==='add'||(action==='edit'&&previous)){
      editRule(provider,providerName(),action==='edit'?previous:undefined,choices,good,async rule=>{
        if(!data||await getScope()!==scope)throw new Error(t('Datenquelle gewechselt.','Data source changed.'));
        const fresh=await getMappings(scope);
        if(fresh.revision!==data.revision){data=fresh;display();throw new Error(t('Zuordnungen wurden geändert. Dialog neu öffnen.','Mappings changed. Reopen dialog.'));}
        const latest=getChoices();
        if(!latest.categories.some(c=>c.id===rule.category.id&&c.kind===rule.kind&&c.name===rule.category.name)||
          (rule.payee&&!latest.payees.some(p=>p.id===rule.payee!.id&&p.name===rule.payee!.name)))throw new Error(t('Stammdaten geändert. Dialog neu öffnen.','Master data changed. Reopen dialog.'));
        if(action==='add'&&findMerchantRule(data,provider,rule.kind,rule.merchant))throw new Error(t('Regel existiert bereits. Bitte bearbeiten.','Rule already exists. Edit it instead.'));
        await change(setMerchantRule(data,rule));
      });
    }else if(action==='delete'&&previous&&window.confirm(t('Diese Zuordnungsregel löschen?','Delete this mapping rule?'))){
      void operate(()=>change(withoutMerchantRule(current,previous)));
    }
  });
  if(good())void refresh();
}
