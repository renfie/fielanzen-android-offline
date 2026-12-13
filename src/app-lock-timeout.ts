// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)

export const LOCK_TIMEOUT_OPTIONS=[
  [0,'Sofort'],[30,'30 Sekunden'],[60,'1 Minute'],[120,'2 Minuten (Standard)'],
  [300,'5 Minuten'],[600,'10 Minuten'],[900,'15 Minuten']
] as const;
// Evaluate language at render time; never cache translated choices at module load.
export function lockTimeoutOptions(english:boolean):ReadonlyArray<readonly [number,string]>{
  const labels=['Immediately','30 seconds','1 minute','2 minutes (default)','5 minutes','10 minutes','15 minutes'];
  return LOCK_TIMEOUT_OPTIONS.map(([seconds,label],index)=>[seconds,english?(labels[index]??label):label] as const);
}
export type BackgroundStamp={wallMs:number;monotonicMs:number};
export function normalizeLockTimeout(value:unknown):number{
  return typeof value==='number'&&LOCK_TIMEOUT_OPTIONS.some(([seconds])=>seconds===value)?value:0;
}
export function backgroundExpired(start:BackgroundStamp,now:BackgroundStamp,seconds:number):boolean{
  const timeout=normalizeLockTimeout(seconds);
  const wall=now.wallMs-start.wallMs;
  const mono=now.monotonicMs-start.monotonicMs;
  // Wall clock includes device sleep; monotonic clock prevents a clock adjustment
  // from extending a session. Invalid or reversed timestamps fail closed.
  return timeout===0||!Number.isFinite(wall)||!Number.isFinite(mono)||wall<0||mono<0||
    Math.max(wall,mono)>=timeout*1000;
}
