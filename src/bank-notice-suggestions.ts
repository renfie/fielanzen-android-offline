// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.

import {bankNoticePlugin,bankNoticeAvailable,type BankNoticeResult,type BankNoticeStatus} from './bank-notice-ui.js';
import {currencySpec,formatMoney,minorInput} from './money.js';
import {checkPreview,openSuggestions,previewAccounts,type PreviewChoices,type PreviewInput} from './bank-notice-preview.js';
import {attachDialogSuggestions,exactSuggestion,suggestionMenuHtml,type SuggestionOption} from './suggestion-ui.js';
import {uiEnglish} from './i18n.js';
import {canLearnMapping,emptyMappings,findMerchantRule,learnedRule,resolveMapping,setMerchantRule,type BankMappings} from './bank-notice-mapping.js';
import {getMappings,putMappings,sameMapping,type MappingScope} from './bank-notice-mapping-store.js';
const t=(de:string,en:string)=>uiEnglish()?en:de;
const esc=(value:unknown)=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const localDate=(ms:number)=>Number.isFinite(ms)?new Date(ms).toLocaleString(uiEnglish()?'en-GB':'de-DE'):'';
const amountLabel=(row:BankNoticeResult)=>{
  if(typeof row.amountMinor!=='number'||!Number.isSafeInteger(row.amountMinor)||row.amountMinor<=0)return t('Betrag prüfen','Review amount');
  return (row.kind==='income'?'+':row.kind==='expense'?'−':'')+formatMoney(row.amountMinor,currencySpec(row),uiEnglish()?'en-GB':'de-DE');
};
const kindLabel=(row:BankNoticeResult)=>row.kind==='income'?t('Einnahme','Income'):row.kind==='expense'?t('Ausgabe','Expense'):t('Buchungsart prüfen','Review direction');
let expanded=true;
export type ConfirmBankBooking=(row:BankNoticeResult,input:PreviewInput,scope:string)=>Promise<void>;
export type ResolveBankBooking=(id:string,scope:string,decision:'booked'|'dismissed')=>Promise<void>;
export function bankNoticeSuggestionsHtml():string{
  return bankNoticeAvailable()? `<details class="card account-disclosure bank-suggestions" id="bank-notice-suggestions" ${expanded?'open':''}>
    <summary class="disclosure-toggle"><span><strong>${t('Buchungsvorschläge','Booking suggestions')}</strong><small id="bank-suggestion-count">${t('Wird geladen …','Loading …')}</small></span><span class="disclosure-chevron">⌄</span></summary>
    <div class="disclosure-body"><p class="notice bank-test-notice"><strong>${t('Manuelle Bestätigung','Manual confirmation')}</strong> · ${t('Vorschläge prüfen und bewusst als Buchung übernehmen.','Review proposals and explicitly confirm each booking.')}</p>
    <div class="btn-row"><button type="button" class="btn secondary" data-suggestion-refresh>${t('Aktualisieren','Refresh')}</button><button type="button" class="btn secondary" data-action="go-settings">${t('Bankprofile','Bank profiles')}</button></div>
    <p id="bank-suggestion-message" class="small" role="status" aria-live="polite"></p>
    <div id="bank-suggestion-list"></div></div></details>`:'';
}
function rowHtml(row:BankNoticeResult,provider:string,assignment:ReturnType<typeof resolveMapping>):string{
  return `<article class="bank-suggestion-row">
    <div class="bank-suggestion-line"><div><strong>${esc(row.payee||t('Empfänger nicht aus Meldung ermittelt','Payee not determined from notification'))}</strong><small>${esc(provider)} · ${esc(kindLabel(row))} · ${esc(currencySpec(row).currency)}</small><small>${esc(localDate(row.postedAt))}</small></div>
    <strong class="bank-suggestion-amount ${row.kind==='income'?'income':row.kind==='expense'?'expense':''}">${esc(amountLabel(row))}</strong></div>
    ${row.possibleDuplicate?`<p class="warning small">${t('Mögliches Duplikat – vor Übernahme prüfen.','Possible duplicate – review before accepting.')}</p>`:''}
    ${assignment.account||assignment.category?`<p class="bank-mapping-hint small">${esc([assignment.account,assignment.category,assignment.payee].filter(Boolean).join(' · '))}</p>`:''}
    ${assignment.ready?`<p class="bank-mapping-ready small">${t('Vollständig zugeordnet – prüfen','Fully mapped – review')}</p>`:assignment.stale?`<p class="warning small">${t('Zuordnung veraltet – bitte prüfen','Mapping outdated – review required')}</p>`:''}
    ${row.kind==='unknown'?`<p class="warning small">${t('Buchungsart nicht eindeutig erkannt – bitte auswählen.','Booking direction unclear – please select.')}</p>`:''}
    ${row.amountMinor==null?`<p class="warning small">${row.reason==='multiple_amounts'?t('Mehrere Beträge erkannt – bitte prüfen.','Multiple amounts detected – please review.'):t('Kein eindeutiger Betrag in der Profilwährung erkannt – Originalmeldung prüfen.','No unambiguous amount in the profile currency detected – check the original notification.')}</p>`:''}
    ${!assignment.account||!assignment.category?`<p class="muted small">${t('Konto und Kategorie ohne passende Zuordnung bitte auswählen.','Select the account and category if not already mapped.')}</p>`:''}
    <div class="btn-row"><button type="button" class="btn primary" data-suggestion-id="${esc(row.id)}" data-suggestion-decision="review">${t('Prüfen','Review')}</button>
    <button type="button" class="btn secondary" data-suggestion-id="${esc(row.id)}" data-suggestion-decision="dismissed">${t('Verwerfen','Dismiss')}</button></div></article>`;
}
export function attachPicker(dlg:HTMLDialogElement,input:HTMLInputElement,menu:HTMLDivElement,
  options:()=>readonly SuggestionOption[],usage:ReadonlyMap<number,number>,onChoice:(value:SuggestionOption)=>void,onInput:()=>void):()=>void{
  const picker=attachDialogSuggestions(dlg,input,menu);
  let modified=false;
  const populate=(all=false,browse=false)=>{
    menu.innerHTML=suggestionMenuHtml(options(),all?'':input.value,usage,p=>`<button type="button" class="payee-suggestion" role="option" data-preview-choice="${esc(p.id)}">${esc(p.name)}</button>`,uiEnglish());
    picker.open(browse);
  };
  picker.bindBrowse(()=>populate(true,true));
  input.addEventListener('focus',()=>{modified=false;if(input.value)input.select();populate(true);});
  input.addEventListener('click',()=>{if(!modified&&input.value)input.select();populate(!modified);});
  input.addEventListener('input',()=>{modified=true;onInput();populate();});
  menu.addEventListener('click',e=>{
    const btn=(e.target as HTMLElement).closest<HTMLButtonElement>('[data-preview-choice]');
    const match=options().find(p=>p.id===Number(btn?.dataset.previewChoice));
    if(match){input.value=match.name;onChoice(match);modified=false;picker.close();}
  });
  input.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!menu.hidden){
      e.preventDefault();const match=exactSuggestion(options(),input.value);
      if(match){input.value=match.name;onChoice(match);modified=false;}
      picker.close();
    }
  });
  return picker.close;
}
function previewError(code:string):string{
  const labels:Record<string,[string,string]>={
    kind:['Bitte eine Buchungsart auswählen.','Select a booking direction.'],
    amount:['Bitte einen gültigen positiven Betrag eingeben.','Enter a valid positive amount.'],
    date:['Bitte ein gültiges Datum eingeben.','Enter a valid date.'],
    account:['Bitte ein aktives Konto mit passender Währung auswählen.','Select an active account with matching currency.'],
    category:['Bitte eine passende Kategorie aus der Liste auswählen.','Select a matching category from the list.'],
    length:['Empfänger oder Notiz ist zu lang.','Payee or note is too long.'],
    duplicate:['Bitte das mögliche Duplikat ausdrücklich bestätigen.','Explicitly acknowledge the possible duplicate.']};
  const label=labels[code];return label?t(...label):t('Eingaben prüfen.','Check the input.');
}
/** A completely separate dialog. It shares the normal picker UI but never calls
 * the ordinary booking editors, finance stores or dashboard write functions. */
function previewDialog(row:BankNoticeResult,provider:string,getChoices:()=>PreviewChoices,active:()=>boolean,mappings:BankMappings,scope:string,getScope:MappingScope,confirmBooking:ConfirmBankBooking):void{
  if(!active()||row.test||!row.id||!scope||document.querySelector('#bank-suggestion-preview[open]'))return;
  const choices=getChoices();
  const assignment=resolveMapping(row,mappings,choices);
  const initial=assignment.input;
  const spec=currencySpec(row);
  const accounts=previewAccounts(choices,spec);
  const dlg=document.createElement('dialog');dlg.id='bank-suggestion-preview';
  dlg.innerHTML=`<div class="modal-head"><h2>${t('Buchungsvorschlag prüfen','Review booking suggestion')}</h2><button type="button" class="btn text close-modal" aria-label="${t('Schließen','Close')}">✕</button></div>
    <form class="modal-body" novalidate>
    <p class="notice"><strong>${t('Buchung vor dem Speichern prüfen','Review before saving')}</strong><br>${esc(provider)} · ${esc(choices.mode==='server'?t('Buchung auf Dashboard-Server','Booking on dashboard server'):t('Buchung auf diesem Gerät','Booking on this device'))}</p>
    ${!row.payee?`<p class="muted small">${t('Die Bankmeldung enthält keinen erkannten Empfänger. Empfänger und Kategorie bei Bedarf selbst ergänzen.','No payee was identified in the bank notification. Enter the payee and category as needed.')}</p>`:''}
    ${assignment.account||assignment.category?`<p class="bank-mapping-hint small">${t('Aus gespeicherten Zuordnungen vorausgefüllt','Prefilled from saved mappings')}: ${esc([assignment.account,assignment.category,assignment.payee].filter(Boolean).join(' · '))}</p>`:''}
    ${assignment.stale?`<p class="warning small">${t('Stammdaten einer Zuordnung haben sich geändert. Bitte neu auswählen.','Mapping master data changed. Choose again.')}</p>`:''}
    ${assignment.ready?`<p class="bank-mapping-ready small">${t('Vollständig vorausgefüllt. Bitte prüfen und bestätigen.','Fully prefilled. Review and confirm.')}</p>`:''}
    <div class="form-grid"><label class="field">${t('Art','Type')}<select id="bank-preview-kind"><option value="">${t('Bitte wählen','Please select')}</option><option value="expense" ${initial.kind==='expense'?'selected':''}>${t('Ausgabe','Expense')}</option><option value="income" ${initial.kind==='income'?'selected':''}>${t('Einnahme','Income')}</option></select></label>
    <label class="field">${t('Betrag','Amount')} (${esc(spec.currency)})<input id="bank-preview-amount" inputmode="decimal" type="text" value="${esc(initial.amount)}" placeholder="${esc(minorInput(0,spec))}"></label></div>
    <label class="field">${t('Konto','Account')}<select id="bank-preview-account"><option value="">${t('Bitte wählen','Please select')}</option>${accounts.map(a=>`<option value="${esc(a.id)}" ${initial.accountId===a.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label>
    ${!accounts.length?`<p class="muted small">${t('Keine aktiven Konten mit passender Währung verfügbar. Bitte Stammdaten der aktiven Datenquelle prüfen.','No active account with matching currencys available. Check the active source master data.')}</p>`:''}
    <div class="field server-search-field"><label for="bank-preview-category-search">${t('Kategorie','Category')}</label><div class="category-picker"><input id="bank-preview-category-search" class="category-query" type="search" autocomplete="off" placeholder="${t('Kategorie suchen','Search categories')}" value="${esc(initial.categoryText)}"><div id="bank-preview-category-menu" class="category-menu" hidden></div></div><span class="field-help">${t('Pfeil: alle Kategorien einschließlich Unterkategorien.','Arrow: all categories, including subcategories.')}</span></div>
    <label class="field">${t('Datum','Date')}<input type="date" id="bank-preview-date" value="${esc(initial.date)}"><span class="field-help">${t('Datum der Meldung – gegebenenfalls anpassen.','Notification date – adjust if needed.')}</span></label>
    <div class="field server-search-field"><label for="bank-preview-payee">${t('Empfänger / Zahler (optional)','Payee / payer (optional)')}</label><div class="payee-picker"><input id="bank-preview-payee" autocomplete="off" maxlength="100" value="${esc(initial.payee)}"><div id="bank-preview-payee-menu" class="payee-menu" hidden></div></div></div>
    <label class="field">${t('Notiz (optional)','Note (optional)')}<textarea id="bank-preview-note" maxlength="1000"></textarea></label>
    ${scope&&canLearnMapping(row)?`<label class="bank-diagnosis-profile"><input type="checkbox" id="bank-preview-learn"><span><strong>${t('Zuordnung für nächste Meldungen speichern','Save mapping for future notifications')}</strong><small>${esc(row.payee)} · ${esc(provider)} · ${t('nur für dieses Profil und diesen Datenmodus','only for this profile and data source')}</small></span></label>`:''}
    ${row.possibleDuplicate?`<label class="bank-diagnosis-profile"><input type="checkbox" id="bank-preview-duplicate"><span><strong>${t('Mögliches Duplikat geprüft','Possible duplicate reviewed')}</strong><small>${t('Nur bestätigen, wenn die Buchung noch nicht vorhanden ist.','Only confirm if the booking does not already exist.')}</small></span></label>`:''}
    <details class="audit-list"><summary>${t('Meldungstext (bereinigt)','Notification text (redacted)')}</summary><p class="bank-diagnosis-text"><strong>${esc(row.title)}</strong><br>${esc(row.text)}</p></details>
    <div id="bank-preview-error" role="alert" aria-live="assertive"></div>
    <div class="modal-actions"><button type="button" class="btn secondary close-modal">${t('Abbrechen','Cancel')}</button><button type="submit" class="btn primary">${t('Buchung speichern','Save booking')}</button></div></form>`;
  document.body.appendChild(dlg);
  const kind=dlg.querySelector<HTMLSelectElement>('#bank-preview-kind')!;
  const category=dlg.querySelector<HTMLInputElement>('#bank-preview-category-search')!;
  const payee=dlg.querySelector<HTMLInputElement>('#bank-preview-payee')!;
  let chosenCategory=initial.categoryId;
  const categories=()=>choices.categories.filter(c=>c.kind===kind.value);
  const closeCategory=attachPicker(dlg,category,dlg.querySelector<HTMLDivElement>('#bank-preview-category-menu')!,categories,choices.categoryUsage,c=>{chosenCategory=c.id;},()=>{chosenCategory=0;});
  attachPicker(dlg,payee,dlg.querySelector<HTMLDivElement>('#bank-preview-payee-menu')!,()=>choices.payees,choices.payeeUsage,()=>{},()=>{});
  kind.addEventListener('change',()=>{chosenCategory=0;category.value='';closeCategory();});
  const submit=dlg.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const err=dlg.querySelector<HTMLElement>('#bank-preview-error')!;
  const value=(id:string)=>dlg.querySelector<HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement>('#'+id)!.value;
  const learnBox=dlg.querySelector<HTMLInputElement>('#bank-preview-learn');
  const labelSubmit=()=>{submit.textContent=learnBox?.checked?t('Buchen & Zuordnung merken','Book & remember mapping'):t('Buchung speichern','Save booking');};
  learnBox?.addEventListener('change',labelSubmit);
  const showError=(message:string)=>{err.className='error';err.textContent=message;err.scrollIntoView({block:'nearest'});};
  let busy=false;
  dlg.querySelectorAll('.close-modal').forEach(button=>button.addEventListener('click',()=>{if(!busy)dlg.close();}));
  dlg.addEventListener('cancel',e=>{if(busy)e.preventDefault();});
  dlg.addEventListener('close',()=>dlg.remove());
  dlg.querySelector('form')!.addEventListener('submit',e=>{
    e.preventDefault();
    if(busy||!active()||!dlg.open)return;
    const latest=getChoices();
    const picked=chosenCategory?choices.categories.find(c=>c.id===chosenCategory&&c.name===category.value&&c.kind===kind.value):exactSuggestion(categories(),category.value);
    const input:PreviewInput={kind:kind.value,amount:value('bank-preview-amount'),date:value('bank-preview-date'),
      accountId:Number(value('bank-preview-account')),categoryId:picked?.id??0,categoryText:picked?.name??category.value,
      payee:payee.value,note:value('bank-preview-note'),acknowledgeDuplicate:dlg.querySelector<HTMLInputElement>('#bank-preview-duplicate')?.checked??false};
    const invalid=latest.mode!==choices.mode?'account':checkPreview(input,row,latest);
    if(invalid){showError(previewError(invalid));return;}
    const learn=dlg.querySelector<HTMLInputElement>('#bank-preview-learn')?.checked??false;
    const rule=learn?learnedRule(row,input,latest):null;
    if(learn&&!rule){showError(t('Die Zuordnung benötigt die erkannte Buchungsart und eine gültige Kategorie.','Mapping requires the detected booking direction and a valid category.'));return;}
    busy=true;submit.disabled=true;err.textContent='';err.className='';
    void (async()=>{
      if(await getScope()!==scope||!active()||!dlg.open)throw new Error(t('Datenquelle gewechselt.','Data source changed.'));
      if(rule){
        const fresh=await getMappings(scope),previous=findMerchantRule(fresh,rule.providerId,rule.kind,rule.merchant);
        if(previous&&!sameMapping(previous,rule)&&!window.confirm(t('Bestehende Zuordnungsregel ersetzen?','Replace the existing mapping rule?')))return;
      }
      if(await getScope()!==scope||!active()||!dlg.open)throw new Error(t('Datenquelle gewechselt.','Data source changed.'));
      await confirmBooking(row,input,scope);
      // A confirmed booking must never be resubmitted because a separate mapping failed.
      let message=t('Buchung gespeichert.','Booking saved.');
      if(rule){
        try{
          if(await getScope()!==scope)throw new Error('Source changed');
          const fresh=await getMappings(scope);
          await putMappings(scope,setMerchantRule(fresh,rule));
          message=t('Buchung und Zuordnung gespeichert.','Booking and mapping saved.');
        }catch{message=t('Buchung gespeichert. Zuordnung nicht bestätigt; unter Mehr prüfen. Nicht erneut buchen.','Booking saved. Mapping not confirmed; check More. Do not book again.');}
      }
      if(dlg.isConnected)dlg.close();
      refreshBankNoticeSuggestions(message);
      window.alert(message);
    })().catch((error:unknown)=>{
      if(dlg.isConnected)showError(error instanceof Error?error.message:t('Buchung nicht bestätigt. Bitte Schreibstatus prüfen.','Booking not confirmed. Check write status.'));
      refreshBankNoticeSuggestions();
    }).finally(()=>{busy=false;submit.disabled=false;});
  });
  dlg.showModal();
}
export function mountBankNoticeSuggestions(root:HTMLDetailsElement,getChoices:()=>PreviewChoices,active:()=>boolean,getScope:MappingScope,confirmBooking:ConfirmBankBooking,resolveBooking:ResolveBankBooking):void{
  const good=()=>root.isConnected&&active();
  const count=root.querySelector<HTMLElement>('#bank-suggestion-count')!;
  const list=root.querySelector<HTMLElement>('#bank-suggestion-list')!;
  const msg=root.querySelector<HTMLElement>('#bank-suggestion-message')!;
  let status:BankNoticeStatus|null=null;
  let mappings=emptyMappings(),scope='';
  let busy=false;
  let request=0;
  const show=(next:BankNoticeStatus)=>{
    if(!good())return;
    status=next;
    const open=openSuggestions(next.rows).filter(r=>!r.test);
    const unresolved=next.rows.filter(r=>!r.test&&r.reviewState==='processing');
    const providerNames=new Map(next.profiles.map(p=>[p.id,p.name]));
    const choices=getChoices();
    count.textContent=t(`${open.length} offen · ${unresolved.length} ungeklärt`,`${open.length} open · ${unresolved.length} unresolved`);
    if(!root.open){list.innerHTML='';return;}
    const section=(rows:BankNoticeResult[],label:string)=>rows.length?`<h3>${esc(label)} (${rows.length})</h3>${rows.map(r=>rowHtml(r,providerNames.get(r.providerId)??r.providerId,resolveMapping(r,mappings,choices))).join('')}`:'';
    list.innerHTML=(next.storageError?`<p class="error">${t('Diagnosespeicher nicht lesbar.','Cannot read diagnostic storage.')}</p>`:'')+
      section(open,t('Bankmeldungen','Bank notifications'))+
      (!open.length&&!next.storageError?`<p class="muted small">${t('Keine offenen Vorschläge. Bankprofile unter Mehr einrichten.','No open suggestions. Configure bank profiles under More.')}</p>`:'')+
      (unresolved.length?`<h3>${t('Ungeklärte Schreibvorgänge','Unresolved writes')}</h3>${unresolved.map(r=>`<div class="bank-mapping-rule"><strong>${esc(r.payee)} · ${esc(amountLabel(r))}</strong><p class="warning small">${t('Zuerst in der Buchungsliste bzw. im Dashboard prüfen. Nicht erneut buchen.','Check the ledger or dashboard first. Do not book again.')}</p><div class="btn-row"><button type="button" class="btn secondary" data-suggestion-id="${esc(r.id)}" data-suggestion-decision="booked">${t('Als gebucht bestätigen','Confirm booked')}</button><button type="button" class="btn secondary" data-suggestion-id="${esc(r.id)}" data-suggestion-decision="dismissed-checked">${t('Nach Kontrolle verwerfen','Dismiss after checking')}</button></div></div>`).join('')}`:'');
  };
  const refresh=async()=>{
    if(!good()||busy)return;
    const seq=++request;
    try{
      const next=await bankNoticePlugin.getStatus();
      let loaded=emptyMappings(),loadedScope='';
      try{const currentScope=await getScope();loaded=await getMappings(currentScope);if(await getScope()!==currentScope)throw new Error('Source changed');loadedScope=currentScope;}
      catch{loaded=emptyMappings();loadedScope='';}
      if(seq===request&&good()){
        mappings=loaded;scope=loadedScope;show(next);
        if(!scope)msg.textContent=t('Zuordnungen nicht verfügbar. Bitte Datenquelle prüfen.','Mappings unavailable. Check data source.');
      }
    }
    catch{if(good()&&seq===request){status=null;count.textContent=t('Vorschläge nicht verfügbar','Suggestions unavailable');list.innerHTML='';msg.textContent=t('Bitte aktualisieren.','Please refresh.');}}
  };
  root.addEventListener('toggle',()=>{if(root.isConnected){expanded=root.open;if(root.open)void refresh();else list.innerHTML='';}});
  root.addEventListener('bank-suggestions-refresh',e=>{
    if(good()){const note=(e as CustomEvent<string>).detail;if(note)msg.textContent=note;void refresh();}
  });
  root.addEventListener('click',e=>{
    const button=(e.target as HTMLElement).closest<HTMLButtonElement>('button');
    if(!button||!good()||busy)return;
    if(button.hasAttribute('data-suggestion-refresh')){void refresh();return;}
    const rows=status?.rows??[];
    const row=rows.find(r=>!r.test&&r.id===button.dataset.suggestionId);
    if(!row||!row.id)return;
    if(row.reviewState==='processing'){
      const d=button.dataset.suggestionDecision;
      if((d==='booked'||d==='dismissed-checked')&&scope&&window.confirm(t('Hast du die tatsächliche Buchung und offene Serveraufträge kontrolliert?','Have you checked the ledger and any pending server operation?'))){
        busy=true;void resolveBooking(row.id,scope,d==='booked'?'booked':'dismissed').catch(e=>{if(good())msg.textContent=e instanceof Error?e.message:String(e);}).finally(()=>{busy=false;void refresh();});
      }
    }else if(button.dataset.suggestionDecision==='review'&&(!row.reviewState||row.reviewState==='open')){
      const provider=status?.profiles.find(p=>p.id===row.providerId)?.name??row.providerId;
      if(!scope){msg.textContent=t('Datenquelle nicht verfügbar.','Data source unavailable.');return;}
      previewDialog(row,provider,getChoices,active,mappings,scope,getScope,confirmBooking);
    }else if(button.dataset.suggestionDecision==='dismissed'&&window.confirm(t('Diesen Vorschlag verwerfen? Die Diagnose bleibt erhalten.','Dismiss this suggestion? Diagnostics are retained.'))){
      busy=true;request++;button.disabled=true;
      void bankNoticePlugin.reviewSuggestion({id:row.id,decision:'dismissed'}).then(next=>{
        if(next.storageError)throw new Error('Review storage error');
        show(next);if(good())msg.textContent=t('Vorschlag verworfen.','Suggestion dismissed.');
      }).catch(()=>{if(good())msg.textContent=t('Vorschlag konnte nicht verworfen werden.','Unable to dismiss suggestion.');})
        .finally(()=>{busy=false;button.disabled=false;refreshBankNoticeSuggestions();});
    }
  });
  void refresh();
}
export function refreshBankNoticeSuggestions(message=''):void{
  document.querySelector('#bank-notice-suggestions')?.dispatchEvent(new CustomEvent('bank-suggestions-refresh',{detail:message}));
}
