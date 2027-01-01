// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2027 René Fieler (RenFie)
// See LICENSE for the complete license text.
import {registerPlugin} from '@capacitor/core';
import {runningNatively} from './file-export.js';
import type {AppTheme} from './types.js';

type Appearance={theme:AppTheme;dark:boolean};
interface NativeSystemBars {setTheme(options:Appearance):Promise<void>;}
const native=registerPlugin<NativeSystemBars>('FieLanzenSystemBars');

/** Coalesce repeated renders and serialize theme changes. A failed native call
 * may be retried on the next render and cannot overwrite a more recent choice. */
export function createSystemBarSync(send:(value:Appearance)=>Promise<void>,onError:(error:unknown)=>void) {
  let desired:Appearance|undefined, applied:string|undefined, running=false;
  const key=(value:Appearance)=>value.theme+':'+value.dark;
  async function drain():Promise<void>{
    if(running)return;
    running=true;
    try{
      while(desired&&key(desired)!==applied){
        const next=desired;
        try{await send(next);applied=key(next);}
        catch(error){applied=undefined;onError(error);if(desired===next)break;}
      }
    }finally{running=false;}
  }
  return (theme:AppTheme,dark:boolean):void=>{
    // Keep the same object for equivalent renders, also while a call is pending.
    if(!desired||desired.theme!==theme||desired.dark!==dark)desired={theme,dark};
    void drain();
  };
}
const sync=createSystemBarSync(value=>native.setTheme(value),error=>console.warn('Android system bar appearance:',error));
export function syncNativeSystemBars(theme:AppTheme,dark:boolean):void{
  if(runningNatively())sync(theme,dark);
}
