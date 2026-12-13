// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)

type Result={result?:boolean};
interface LedgerConnection {open():Promise<void>;isDBOpen():Promise<Result>;}
interface SQLiteBridge<T extends LedgerConnection>{
  checkConnectionsConsistency():Promise<Result>;
  isConnection(database:string,readonly:boolean):Promise<Result>;
  retrieveConnection(database:string,readonly:boolean):Promise<T>;
  createConnection(database:string,encrypted:boolean,mode:string,version:number,readonly:boolean):Promise<T>;
}
/** Reconcile JS/native connection handles before opening the same ledger.
 * The plugin closes stale handles on inconsistency; it does not delete database files.
 * Never delete, reset, rename, or substitute browser storage on failure. */
export async function connectExistingLedger<T extends LedgerConnection>(sqlite:SQLiteBridge<T>):Promise<T>{
  const database='fielanzen_offline';
  const consistent=await sqlite.checkConnectionsConsistency();
  const exists=await sqlite.isConnection(database,false);
  const db=consistent.result===true&&exists.result===true
    ?await sqlite.retrieveConnection(database,false)
    :await sqlite.createConnection(database,false,'no-encryption',1,false);
  if((await db.isDBOpen()).result!==true)await db.open();
  return db;
}
