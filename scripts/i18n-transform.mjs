// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// Translate only statically authored UI text. Never traverse rendered DOM/data.
import ts from 'typescript';
import {catalog} from './i18n-catalog.mjs';
const alias='__fielaUiEnglish';
const uiFiles=new Set(['main','server-ui','history-view','home-comparison','booking-list-preferences','theme-settings','booking-card-ui','suggestion-ui','category-ui','app-lock-timeout','i18n']);
const markup=/<\/?[a-zA-Z][\w:-]*(?:\s|\/?>)/;
const tag=/<(?:!--[\s\S]*?--|\/?[a-zA-Z][\w:-]*(?:"[^"]*"|'[^']*'|[^'">])*)>/g;
const normalize=s=>s.replace(/\s+/g,' ').trim();
const decode=s=>s.replace(/&(?:amp|lt|gt|quot|#39);/g,x=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'"}[x]));
const encode=s=>s.replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
export function translateFragment(raw,html=false){
  const before=raw.match(/^\s*/)[0],after=raw.match(/\s*$/)[0];
  const body=raw.trim();if(!body)return raw;
  const key=normalize(html?decode(body):body);
  let english=Object.hasOwn(catalog,key)?catalog[key]:undefined;
  if(english===undefined){
    const m=key.match(/^([+·–—]\s+)?(.+?)(\s*[(:·])?$/);
    if(m&&Object.hasOwn(catalog,m[2]))english=(m[1]||'')+catalog[m[2]]+(m[3]||'');
  }
  return english===undefined?raw:before+(html?encode(english):english)+after;
}
export function transformUi(source,path){
  const file=path.replaceAll('\\','/').split('/').pop()?.replace(/\.ts$/,'');
  if(!uiFiles.has(file))return null;
  const sf=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  const edits=[],textExpressions=new Set();
  const choice=(de,en)=>'('+alias+'()?'+JSON.stringify(en)+':'+JSON.stringify(de)+')';
  const ranges=(parts,exprs,html)=>{
    const pieces=[];let virtual='';
    parts.forEach((lit,i)=>{const start=virtual.length;virtual+=lit.text;pieces.push({lit,start,end:virtual.length,updates:[]});
      if(i<exprs.length)virtual+='\uE000';});
    function region(start,end,isHtml){
      for(const p of pieces){
        const lo=Math.max(start,p.start),hi=Math.min(end,p.end);
        if(lo>=hi)continue;
        const raw=p.lit.text.slice(lo-p.start,hi-p.start);
        const en=translateFragment(raw,isHtml);
        if(en!==raw)p.updates.push({start:lo-p.start,end:hi-p.start,en});
      }
    }
    function textRegion(start,end){
      for(let i=0;i<exprs.length;i++)if(pieces[i].end>=start&&pieces[i].end<end)textExpressions.add(exprs[i]);
      // Concatenated markup sometimes begins with the end of an attribute.
      const chunk=virtual.slice(start,end),tail=chunk.match(/^["']>/);
      region(start+(tail?.[0].length??0),end,true);
    }
    if(html){
      let last=0;
      for(const m of virtual.matchAll(tag)){
        const start=m.index;
        textRegion(last,start);
        for(const a of m[0].matchAll(/\b(?:placeholder|aria-label|aria-description|title)\s*=\s*(["'])(.*?)\1/gs)){
          const offset=a.index+a[0].indexOf(a[1])+1;
          const lo=start+offset,hi=lo+a[2].length;
          for(let i=0;i<exprs.length;i++)if(pieces[i].end>=lo&&pieces[i].end<hi)textExpressions.add(exprs[i]);
          region(lo,hi,true);
        }
        last=start+m[0].length;
      }
      textRegion(last,virtual.length);
    }else region(0,virtual.length,false);
    for(const p of pieces){
      if(!p.updates.length)continue;
      let en=p.lit.text;
      for(const u of p.updates.sort((a,b)=>b.start-a.start))en=en.slice(0,u.start)+u.en+en.slice(u.end);
      if(parts.length===1){edits.push({start:p.lit.getStart(sf),end:p.lit.end,text:choice(p.lit.text,en)});}
      else{
        const lit=p.lit,start=lit.getStart(sf)+1,end=lit.end-(lit.kind===ts.SyntaxKind.TemplateTail?1:2);
        edits.push({start,end,text:String.fromCharCode(36,123)+choice(lit.text,en)+'}'});
      }
    }
  };
  function display(node){
    const p=node.parent;if(!p)return false;
    if(textExpressions.has(node))return true;
    if(ts.isConditionalExpression(p))return p.condition!==node&&display(p);
    if(ts.isParenthesizedExpression(p)||ts.isAsExpression(p)||ts.isSatisfiesExpression(p))return display(p);
    if(ts.isBinaryExpression(p)){
      if(p.operatorToken.kind===ts.SyntaxKind.PlusToken)return display(p);
      if(p.operatorToken.kind===ts.SyntaxKind.EqualsToken&&p.right===node){
        return /(?:^|\.)(?:textContent|innerText|message|error|recurringError|historyError|backupError|appLockError|screenshotError)$/.test(p.left.getText(sf));
      }
      return false;
    }
    if(ts.isCallExpression(p)||ts.isNewExpression(p)){
      const name=p.expression.getText(sf),i=p.arguments?.indexOf(node)??-1;
      if(/^(?:window\.)?(?:confirm|alert|prompt)$/.test(name))return i===0;
      if(ts.isNewExpression(p)&&name==='Error')return i===0;
      if(name==='showDialog')return i===0||i===3;
      if(name==='option'||name==='options')return i===1;
      if(name==='kpi'||name==='highlight')return i===0||i===2||(name==='highlight'&&i===1);
      if(name==='esc'||name==='escapeHtml'||name==='String')return display(p);
      return false;
    }
    if(ts.isPropertyAssignment(p)&&p.initializer===node){
      const name=p.name.getText(sf);
      if(['label','kindLabel'].includes(name))return true;
      if(name==='title'&&ts.isObjectLiteralExpression(p.parent)&&p.parent.properties.some(q=>q.name?.getText(sf)==='action'))return true;
      return display(p.parent);
    }
    if(ts.isObjectLiteralExpression(p)||ts.isArrayLiteralExpression(p))return display(p);
    if(ts.isElementAccessExpression(p)&&p.expression===node)return display(p);
    if(ts.isParameter(p)&&p.initializer===node)return p.name.getText(sf)==='label'&&p.parent.name?.getText(sf)==='showDialog';
    if(ts.isVariableDeclaration(p)&&p.initializer===node)return /^(?:message|kindText|display|appLockError|backupError|screenshotError|LOCK_TIMEOUT_OPTIONS)$/.test(p.name.getText(sf));
    if(ts.isArrowFunction(p)&&p.body===node&&ts.isVariableDeclaration(p.parent))return /^(kindName|kindLabel)$/.test(p.parent.name.getText(sf));
    if(ts.isReturnStatement(p)){
      let owner=p.parent;while(owner&&!ts.isFunctionLike(owner))owner=owner.parent;
      return /^(kindName|kindLabel)$/.test(owner?.name?.getText(sf)??'');
    }
    return false;
  }
  function visit(n){
    if(ts.isTemplateExpression(n)){
      const parts=[n.head,...n.templateSpans.map(s=>s.literal)],exprs=n.templateSpans.map(s=>s.expression);
      const html=markup.test(parts.map(p=>p.text).join(''));
      if(html||display(n))ranges(parts,exprs,html);
      exprs.forEach(visit);return;
    }
    if(ts.isStringLiteral(n)||ts.isNoSubstitutionTemplateLiteral(n)){
      // No keys, imports, enum members, literal types or raw template values.
      if(ts.isPropertyAssignment(n.parent)&&n.parent.name===n)return;
      if(ts.isImportDeclaration(n.parent)||ts.isExportDeclaration(n.parent)||ts.isLiteralTypeNode(n.parent))return;
      if(markup.test(n.text))ranges([n],[],true);
      else if(display(n))ranges([n],[],false);
      return;
    }
    ts.forEachChild(n,visit);
  }
  visit(sf);if(!edits.length)return null;
  let code=source;
  for(const e of edits.sort((a,b)=>b.start-a.start))code=code.slice(0,e.start)+e.text+code.slice(e.end);
  // i18n.ts itself already declares uiEnglish; other modules import the alias.
  code=(file==='i18n'?'const '+alias+'=uiEnglish;\n':"import {uiEnglish as "+alias+"} from './i18n.js';\n")+code;
  return {code,map:null,edits:edits.length};
}
export function androidUiLanguagePlugin(){
  return {name:'fielanzen-static-ui-language',enforce:'pre',transform(code,id){
    const path=id.split('?')[0];if(!/\/src\/[^/]+\.ts$/.test(path))return null;
    const result=transformUi(code,path);return result?{code:result.code,map:null}:null;
  }};
}
