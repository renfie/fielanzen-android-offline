// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

/** One keyboard-aware suggestion list for local and server booking/rule editors. */
export type SuggestionOption = {id:number;name:string;searchNames?:readonly string[]};
const suggestionNames=(value:SuggestionOption):readonly string[]=>[value.name,...(value.searchNames??[])];
export const suggestionKey=(value:string):string=>value.trim().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('de');
export function rankSuggestions<T extends SuggestionOption>(
  values:readonly T[],query:string,limit=Infinity,usage?:ReadonlyMap<number,number>
):T[]{
  const key=suggestionKey(query);
  const keys=(value:SuggestionOption)=>suggestionNames(value).map(suggestionKey);
  const score=(value:SuggestionOption)=>{
    const names=keys(value);
    return names.includes(key)?2:names.some(name=>name.startsWith(key))?1:0;
  };
  return values.filter(value=>keys(value).some(name=>name.includes(key)))
    .sort((a,b)=>{
      if(key){
        const priority=score(b)-score(a);
        if(priority)return priority;
      }
      const last=(usage?.get(b.id)??0)-(usage?.get(a.id)??0);
      return last||a.name.localeCompare(b.name,'de')||a.id-b.id;
    }).slice(0,Math.max(0,limit));
}
/** The most recently recorded booking ID for each referenced master-data item.
 * No preference is persisted and the caller supplies ONLY the active data source.
 */
export function latestSuggestionUsage<T extends {id:number}>(
  bookings:readonly T[],itemId:(booking:T)=>number|null|undefined
):Map<number,number>{
  const last=new Map<number,number>();
  for(const booking of bookings){
    const id=itemId(booking);
    if(id&&booking.id>(last.get(id)??0))last.set(id,booking.id);
  }
  return last;
}
/** Browse: a small recent section followed by every other entry alphabetically,
 * exactly once. Search: every matching entry, exact/prefix matches first.
 */
export function suggestionGroups<T extends SuggestionOption>(
  values:readonly T[],query:string,usage:ReadonlyMap<number,number>,recentLimit=5
):{recent:T[];others:T[];searching:boolean}{
  if(suggestionKey(query))return{recent:[],others:rankSuggestions(values,query,Infinity,usage),searching:true};
  const recent=rankSuggestions(values.filter(row=>(usage.get(row.id)??0)>0),'',recentLimit,usage);
  const recentIds=new Set(recent.map(row=>row.id));
  const others=rankSuggestions(values.filter(row=>!recentIds.has(row.id)),'');
  return{recent,others,searching:false};
}
/** A typed category may be resolved without a tap only if its actual name is
 * an unambiguous exact match (full path or leaf name), not a prefix or
 * accent-folded lookalike. */
export function exactSuggestion<T extends SuggestionOption>(values:readonly T[],query:string):T|undefined{
  const key=query.trim().normalize('NFC').toLocaleLowerCase('de');
  if(!key)return undefined;
  const matches=values.filter(row=>suggestionNames(row).some(name=>name.trim().normalize('NFC').toLocaleLowerCase('de')===key));
  return matches.length===1?matches[0]:undefined;
}
export function suggestionMenuHtml<T extends SuggestionOption>(
  values:readonly T[],query:string,usage:ReadonlyMap<number,number>,html:(value:T)=>string,english=false
):string{
  const {recent,others,searching}=suggestionGroups(values,query,usage);
  const heading=(label:string)=>`<div class="suggestion-group" role="presentation">${label}</div>`;
  if(!recent.length&&!others.length)return `<div class="suggestion-empty" role="status">${english?'No matching entries':'Keine passenden Einträge'}</div>`;
  return (recent.length?heading(english?'Recently used':'Zuletzt verwendet')+recent.map(html).join(''):'')+
    (others.length?heading(searching?(english?`${others.length} matches`:`${others.length} Treffer`):
      recent.length?(english?'Other entries (A–Z)':'Weitere Einträge (A–Z)'):(english?'All entries (A–Z)':'Alle Einträge (A–Z)'))+others.map(html).join(''):'');
}
export type SuggestionRect={left:number;top:number;bottom:number;width:number};
export type VisibleRect={left:number;right:number;top:number;bottom:number};
export function suggestionLayout(
  field:SuggestionRect,visible:VisibleRect,count:number,heightLimit=188
):{left:number;top:number;width:number;maxHeight:number;above:boolean}|null{
  if(count<=0)return null;
  const below=Math.max(0,visible.bottom-field.bottom-7);
  const above=Math.max(0,field.top-visible.top-7);
  const desired=Math.min(heightLimit,count*46+6);
  const openAbove=below<desired&&above>below;
  const space=openAbove?above:below;
  if(space<45)return null;
  // A larger viewport is used when browsing without a keyboard; every row is
  // still available through native vertical touch scrolling.
  const maxHeight=Math.min(heightLimit,Math.floor(space));
  const height=Math.min(maxHeight,count*46+6);
  const width=Math.max(0,Math.min(Math.max(field.width,220),visible.right-visible.left-12));
  const left=Math.max(visible.left+6,Math.min(field.left,visible.right-width-6));
  return {left,top:openAbove?field.top-height-3:field.bottom+3,width,maxHeight,above:openAbove};
}
export function attachDialogSuggestions(
  dialog:HTMLDialogElement,input:HTMLInputElement,menu:HTMLDivElement
):{open:(browse?:boolean)=>void;close:()=>void;bindBrowse:(callback:()=>void)=>void}{
  const container=input.parentElement!;
  container.classList.add('suggestion-combobox');
  const browseButton=document.createElement('button');
  browseButton.type='button';
  browseButton.className='suggestion-browse';
  browseButton.textContent='▾';
  const english=document.documentElement.lang==='en';
  const category=input.id.includes('category');
  const browseLabel=category?(english?'Browse all categories':'Alle Kategorien anzeigen'):(english?'Browse all payees':'Alle Empfänger anzeigen');
  browseButton.setAttribute('aria-label',browseLabel);
  browseButton.title=browseLabel;
  browseButton.setAttribute('aria-controls',menu.id);
  browseButton.setAttribute('aria-expanded','false');
  input.after(browseButton);
  let onBrowse:()=>void=()=>{};
  let browsing=false;
  menu.setAttribute('popover','manual');
  menu.classList.add('keyboard-aware-menu');
  menu.setAttribute('role','listbox');
  input.setAttribute('role','combobox');
  input.setAttribute('aria-autocomplete','list');
  input.setAttribute('aria-controls',menu.id);
  const supportsPopover=typeof menu.showPopover==='function';
  const close=()=>{
    if(supportsPopover&&menu.matches(':popover-open'))menu.hidePopover();
    menu.hidden=true;
    input.setAttribute('aria-expanded','false');
    browseButton.setAttribute('aria-expanded','false');
    browsing=false;
  };
  const position=()=>{
    if(menu.hidden)return;
    if(!input.isConnected||!dialog.open||!input.getClientRects().length){close();return;}
    const field=input.getBoundingClientRect();
    const row=container.getBoundingClientRect();
    const rect={left:row.left,top:field.top,bottom:field.bottom,width:row.width};
    const vv=window.visualViewport;
    const visible={
      left:vv?.offsetLeft??0,
      right:(vv?.offsetLeft??0)+(vv?.width??window.innerWidth),
      top:vv?.offsetTop??0,
      bottom:(vv?.offsetTop??0)+(vv?.height??window.innerHeight)
    };
    if(rect.bottom<=visible.top||rect.top>=visible.bottom){menu.style.visibility='hidden';return;}
    const layout=suggestionLayout(rect,visible,menu.children.length,browsing?330:188);
    // Keep an explicit browse request alive through the keyboard closing
    // animation, even if neither side currently fits. Resize will reposition.
    if(!layout){menu.style.visibility='hidden';return;}
    menu.style.visibility='';
    menu.style.left=`${layout.left}px`;
    menu.style.width=`${layout.width}px`;
    menu.style.maxHeight=`${layout.maxHeight}px`;
    const actualHeight=menu.offsetHeight||Math.min(layout.maxHeight,menu.children.length*46+6);
    menu.style.top=`${layout.above?Math.max(visible.top+3,rect.top-actualHeight-3):layout.top}px`;
    menu.dataset.position=layout.above?'above':'below';
  };
  const open=(browse=false)=>{
    if(!menu.children.length){close();return;}
    browsing=browse;
    menu.hidden=false;
    if(supportsPopover&&!menu.matches(':popover-open')){
      try{menu.showPopover();}catch{ /* Fixed-position fallback in older WebViews. */ }
    }
    input.setAttribute('aria-expanded','true');
    browseButton.setAttribute('aria-expanded','true');
    menu.scrollTop=0;
    position();
    requestAnimationFrame(position);
  };
  browseButton.addEventListener('click',()=>{
    if(!menu.hidden&&browsing){close();return;}
    // The browse button is a separate touch target: no keyboard is required.
    input.blur();
    onBrowse();
  });
  // Mouse selection keeps input focus; touch must allow native panning.
  menu.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'&&(event.target as HTMLElement).closest('button'))event.preventDefault();
  });
  const outside=(event:PointerEvent)=>{
    if(event.target!==input&&event.target!==browseButton&&!browseButton.contains(event.target as Node)&&!menu.contains(event.target as Node))close();
  };
  const within=(node:EventTarget|null)=>node===input||node===browseButton||(node instanceof Node&&menu.contains(node));
  const leave=(event:FocusEvent)=>{
    // A null relatedTarget is common during Android touch-scroll/keyboard resize.
    if(event.relatedTarget&&!within(event.relatedTarget))close();
  };
  input.addEventListener('blur',leave);
  browseButton.addEventListener('blur',leave);
  menu.addEventListener('focusout',leave);
  const move=(event:KeyboardEvent)=>{
    if(event.key==='Escape'&&!menu.hidden){
      event.preventDefault();event.stopPropagation();
      if(menu.contains(document.activeElement))browseButton.focus({preventScroll:true});
      close();return;
    }
    if(event.key!=='ArrowDown'&&event.key!=='ArrowUp')return;
    if(menu.hidden){if(event.currentTarget===input)onBrowse();else return;}
    const buttons=Array.from(menu.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
    if(!buttons.length)return;
    event.preventDefault();
    const current=buttons.indexOf(document.activeElement as HTMLButtonElement);
    const next=current<0?(event.key==='ArrowDown'?0:buttons.length-1):
      (current+(event.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length;
    const button=buttons[next];
    if(button){
      button.focus({preventScroll:true});
      const item=button.getBoundingClientRect(),scroll=menu.getBoundingClientRect();
      if(item.top<scroll.top)menu.scrollTop-=scroll.top-item.top;
      else if(item.bottom>scroll.bottom)menu.scrollTop+=item.bottom-scroll.bottom;
    }
  };
  input.addEventListener('keydown',move);
  menu.addEventListener('keydown',move);
  browseButton.addEventListener('keydown',move);
  document.addEventListener('pointerdown',outside);
  window.addEventListener('resize',position,{passive:true});
  window.addEventListener('scroll',position,{passive:true,capture:true});
  window.visualViewport?.addEventListener('resize',position,{passive:true});
  window.visualViewport?.addEventListener('scroll',position,{passive:true});
  dialog.addEventListener('close',()=>{
    close();
    document.removeEventListener('pointerdown',outside);
    window.removeEventListener('resize',position);
    window.removeEventListener('scroll',position,true);
    window.visualViewport?.removeEventListener('resize',position);
    window.visualViewport?.removeEventListener('scroll',position);
  },{once:true});
  return {open,close,bindBrowse:callback=>{onBrowse=callback;}};
}
