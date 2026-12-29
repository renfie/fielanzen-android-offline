// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

import {validateRule} from './recurring.js';
import {validateImportReports} from './import-report.js';
import type {Account, Booking, BookingInput, Category, Payee, Snapshot, AppSettings} from './types.js';
import {defaultSettings} from './types.js';
import {currencySpec,checkCurrencySet,sameCurrency,euro} from './money.js';
import {checkBooking} from './types.js';

/** FieLanzen's own portable JSON format. NOT a Financisto .backup file. */
export const BACKUP_FORMAT = 'fielanzen-offline';
export const BACKUP_SCHEMA = 5;
const record = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const safeId = (id: unknown) => Number.isSafeInteger(id) && Number(id) > 0;
const safeCents = (cents: unknown) => Number.isSafeInteger(cents);
const shortName = (name: unknown) => typeof name === 'string' && name.length <= 100 && name.trim().length > 0;
const idOrNull = (n: unknown): n is number | null => n === null || safeId(n);
function assert(condition: unknown, reason: string): asserts condition {if (!condition) throw new Error(`Sicherung ungültig: ${reason}`);}

function checkUnique(rows: {id:number; name:string}[], kind: string): void {
  const ids = new Set<number>();
  const names = new Set<string>();
  for (const row of rows) {
    assert(!ids.has(row.id), `${kind}: doppelte ID ${row.id}`);
    ids.add(row.id);
    const k = row.name.trim().toLocaleLowerCase('de');
    assert(!names.has(k), `${kind}: doppelter Name ${row.name}`);
    names.add(k);
  }
}

/** Validate app preferences from imported backups and native/local stores. */
export function validateSettings(raw: unknown, accounts: Account[]): AppSettings {
  if (raw === undefined || raw === null) return defaultSettings();
  assert(record(raw), 'Einstellungen sind ungültig');
  assert(raw.theme === 'light' || raw.theme === 'dark' || raw.theme === 'system', 'Darstellung ist ungültig');
  assert(raw.defaultAccountId === null || (safeId(raw.defaultAccountId) && accounts.some(a => a.id === raw.defaultAccountId)), 'Standardkonto ist ungültig');
  const settings:AppSettings={defaultAccountId: raw.defaultAccountId as number | null, theme: raw.theme as AppSettings['theme']};
  if(raw.exportScheduledToFinancisto!==undefined){
    assert(typeof raw.exportScheduledToFinancisto==='boolean', 'Financisto-Terminexport ist ungültig');
    settings.exportScheduledToFinancisto=raw.exportScheduledToFinancisto;
  }
  if(raw.autoBackup!==undefined){
    const b=raw.autoBackup;
    assert(record(b) && typeof b.enabled==='boolean' && (b.frequency==='daily'||b.frequency==='weekly'||b.frequency==='monthly')
      && Number.isSafeInteger(b.keep) && Number(b.keep)>=1 && Number(b.keep)<=50,'automatische Sicherung ist ungültig');
    const time=b.time===undefined?'03:00':b.time;
    assert(typeof time==='string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(time),'Sicherungszeit ist ungültig');
    settings.autoBackup={enabled:b.enabled as boolean,frequency:b.frequency as 'daily'|'weekly'|'monthly',keep:b.keep as number,time};
  }
  if(raw.dashboard!==undefined){
    assert(record(raw.dashboard) && typeof raw.dashboard.url==='string' && raw.dashboard.url.length<=250, 'Server-Konfiguration ungültig');
    const url=raw.dashboard.url.trim();
    if(url){
      assert(/^https:\/\/[^\s/?#]+(?:\:[0-9]{1,5})?\/?$/i.test(url) && !url.includes('@'), 'Nur HTTPS-Serveradressen ohne Zugangsdaten erlaubt');
      settings.dashboard={url:url.replace(/\/$/,'')};
    }
  }
  return settings;
}

/** Validate untrusted JSON and return only known typed properties. */
export function validateSnapshot(raw: unknown): Snapshot {
  assert(record(raw), 'Daten fehlen');
  const {accounts: rawAccounts, categories: rawCategories, payees: rawPayees, bookings: rawBookings} = raw;
  assert(Array.isArray(rawAccounts) && rawAccounts.length <= 10000, 'Konten fehlen oder Anzahl zu groß');
  assert(Array.isArray(rawCategories) && rawCategories.length <= 100000, 'Kategorien fehlen oder Anzahl zu groß');
  assert(Array.isArray(rawPayees) && rawPayees.length <= 100000, 'Empfänger fehlen oder Anzahl zu groß');
  assert(Array.isArray(rawBookings) && rawBookings.length <= 500000, 'Buchungen fehlen oder Anzahl zu groß');
  const accounts: Account[] = rawAccounts.map((v: unknown) => {
    assert(record(v) && safeId(v.id) && shortName(v.name) && safeCents(v.openingCents), 'ungültiges Konto');
    const spec=currencySpec(v);
    return {id: v.id as number, name: (v.name as string).trim(), openingCents: v.openingCents as number,...(sameCurrency(spec,euro)?{}:spec)};
  });
  checkUnique(accounts, 'Konten');checkCurrencySet(accounts);
  const categories: Category[] = rawCategories.map((v: unknown) => {
    assert(record(v) && safeId(v.id) && shortName(v.name) && (v.kind === 'expense' || v.kind === 'income'), 'ungültige Kategorie');
    return {id: v.id as number, name: (v.name as string).trim(), kind: v.kind as Category['kind']};
  });
  checkUnique(categories.filter(x=>x.kind==='expense'), 'Ausgabekategorien');
  checkUnique(categories.filter(x=>x.kind==='income'), 'Einnahmekategorien');
  assert(new Set(categories.map(c=>c.id)).size === categories.length, 'doppelte Kategorie-ID');
  const payees: Payee[] = rawPayees.map((v: unknown) => {
    assert(record(v) && safeId(v.id) && shortName(v.name), 'ungültiger Empfänger');
    return {id: v.id as number, name: (v.name as string).trim()};
  });
  checkUnique(payees, 'Empfänger');
  const s: Snapshot = {accounts, categories, payees, bookings: [], recurringRules: [], importReports: [], settings: defaultSettings()};
  const seen = new Set<number>();
  const bookings: Booking[] = rawBookings.map((v: unknown) => {
    assert(record(v) && safeId(v.id) && !seen.has(v.id as number), 'ungültige oder doppelte Buchungs-ID');
    seen.add(v.id as number);
    assert(v.type === 'expense' || v.type === 'income' || v.type === 'transfer', 'ungültige Buchungsart');
    assert(safeId(v.accountId) && idOrNull(v.otherAccountId) && idOrNull(v.categoryId) && idOrNull(v.payeeId)
      && safeCents(v.amountCents) && typeof v.date === 'string' && typeof v.note === 'string' && typeof v.createdAt === 'string'
      && v.createdAt.length <= 60 && !Number.isNaN(Date.parse(v.createdAt)), 'ungültige Buchungsdaten');
    const b: Booking = {
      id:v.id as number, type:v.type as Booking['type'], accountId:v.accountId as number,
      otherAccountId:v.otherAccountId as number | null, categoryId:v.categoryId as number | null,
      payeeId:v.payeeId as number | null, amountCents:v.amountCents as number,
      date:v.date as string, note:v.note as string, createdAt:v.createdAt as string
    };
    checkBooking(b as BookingInput,s);
    return b;
  });
    const rulesRaw = raw.recurringRules ?? [];
  assert(Array.isArray(rulesRaw) && rulesRaw.length <= 10000, 'Wiederholungsregeln ungültig');
  const recurringRules = rulesRaw.map((v: unknown) => {
    assert(record(v), 'ungültige Wiederholungsregel');
    const rule = {
      id:v.id, title:v.title, type:v.type, accountId:v.accountId,
      otherAccountId:v.otherAccountId, categoryId:v.categoryId, payeeId:v.payeeId,
      amountCents:v.amountCents, note:v.note, frequency:v.frequency,
      interval:v.interval, startOn:v.startOn, nextOn:v.nextOn,
      dayOfMonth:v.dayOfMonth, endOn:v.endOn, maxRuns:v.maxRuns,
      runs:v.runs, active:v.active
    } as Snapshot['recurringRules'][number];
    validateRule(rule,{...s,bookings});
    return rule;
  });
  assert(new Set(recurringRules.map(r=>r.id)).size===recurringRules.length,'doppelte Wiederholungsregel-ID');
  const importReports=validateImportReports(raw.importReports ?? []);
  return {...s, bookings, recurringRules, importReports, settings: validateSettings(raw.settings, accounts)};
}

const needsCurrencySchema=(snapshot:Snapshot)=>snapshot.accounts.some(a=>!sameCurrency(a,euro))||snapshot.importReports.some(r=>r.accountChecks.some(a=>!sameCurrency(a,euro)));
export function exportBackup(snapshot: Snapshot): string {
  const checked = validateSnapshot(snapshot);
  return JSON.stringify({format: BACKUP_FORMAT, schemaVersion: needsCurrencySchema(checked)?BACKUP_SCHEMA:4, exportedAt: new Date().toISOString(), data: checked},null,2);
}

export function parseBackup(source: string): {snapshot: Snapshot; exportedAt: string} {
  let parsed: unknown;
  try {parsed = JSON.parse(source);} catch {throw new Error('Keine gültige JSON-Sicherungsdatei.');}
  assert(record(parsed), 'Dateiformat ist falsch');
  assert(parsed.format === BACKUP_FORMAT, 'kein FieLanzen-Offline-Backup; Financisto-.backup wird später separat unterstützt');
  assert(parsed.schemaVersion === 1 || parsed.schemaVersion === 2 || parsed.schemaVersion === 3 || parsed.schemaVersion === 4 || parsed.schemaVersion === BACKUP_SCHEMA, 'unbekannte Sicherungsversion');
  assert(typeof parsed.exportedAt === 'string' && !Number.isNaN(Date.parse(parsed.exportedAt)), 'Exportdatum fehlt');
  const snapshot=validateSnapshot(parsed.data);
  assert(parsed.schemaVersion===BACKUP_SCHEMA||!needsCurrencySchema(snapshot),'Währungen benötigen Sicherungsversion 5');
  return {snapshot, exportedAt: parsed.exportedAt};
}
