// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
package de.fielanzen.offline;

import java.util.List;

/** Exact Android package identity; all custom format fields are literal text. */
final class BankNoticeProfiles {
    static final String DEFAULT_INCOME="Geldeingang,Gutschrift,Zahlungseingang,gutgeschrieben";
    private static final String LEGACY_EXPENSE="Kartenzahlung,Kartenumsatz,Lastschrift,Belastung,Abbuchung,abgebucht,Kartenbelastung,Ausgabe,bezahlt";
    static final String DEFAULT_EXPENSE=LEGACY_EXPENSE+",Geldausgang";
    private static final String LEGACY_TRANSACTION=DEFAULT_INCOME+","+LEGACY_EXPENSE+",Buchung,gebucht,Zahlung,Umsatz,Kontoumsatz,Überweisung";
    static final String DEFAULT_TRANSACTION=DEFAULT_INCOME+","+DEFAULT_EXPENSE+",Buchung,gebucht,Zahlung,Umsatz,Kontoumsatz,Überweisung";
    static final String DEFAULT_MARKERS="bei,von,an";
    static final class Profile {
        final String id,name,packageName,transaction,income,expense,markers,format,currency,currencyTokens;
        final int decimals;
        final boolean formatVerified=false;
        Profile(String id,String name,String packageName,String transaction,String income,String expense,String markers,String format){
            this(id,name,packageName,transaction,income,expense,markers,format,"EUR",2,"Euro,Euros,€");
        }
        Profile(String id,String name,String packageName,String transaction,String income,String expense,String markers,String format,String currency,int decimals,String currencyTokens){
            this.currency=currency;this.decimals=decimals;this.currencyTokens=currencyTokens;
            this.id=id;this.name=name;this.packageName=packageName;this.transaction=transaction;
            this.income=income;this.expense=expense;this.markers=markers;this.format=format;
        }
        BankNoticeRules.Result inspect(String title,String text){
            return BankNoticeRules.inspectConfigured(title,text,transaction,income,expense,markers,format,currency,decimals,currencyTokens);
        }
    }
    static final List<Profile> ALL=java.util.Collections.singletonList(
        new Profile("comdirect","comdirect","de.comdirect.app",DEFAULT_TRANSACTION,DEFAULT_INCOME,DEFAULT_EXPENSE,DEFAULT_MARKERS,"de")
    );
    /** Upgrade only unchanged legacy defaults. Never overwrite user-defined phrases. */
    static Profile withCurrentDefaults(Profile p){
        String transaction=LEGACY_TRANSACTION.equals(p.transaction)?DEFAULT_TRANSACTION:p.transaction;
        String expense=LEGACY_EXPENSE.equals(p.expense)?DEFAULT_EXPENSE:p.expense;
        if(transaction.equals(p.transaction)&&expense.equals(p.expense))return p;
        return new Profile(p.id,p.name,p.packageName,transaction,p.income,expense,p.markers,p.format,p.currency,p.decimals,p.currencyTokens);
    }
    static Profile byPackage(String value){for(Profile p:ALL)if(p.packageName.equals(value))return p;return null;}
    static Profile byId(String value){for(Profile p:ALL)if(p.id.equals(value))return p;return null;}
    static boolean validPackage(String value){return value!=null&&value.length()<=200&&value.matches("[A-Za-z][A-Za-z0-9_]*(\\.[A-Za-z][A-Za-z0-9_]*)+");}
    static String idFor(String packageName)throws Exception{
        if(!validPackage(packageName)||"de.fielanzen.offline".equals(packageName))throw new IllegalArgumentException();
        Profile p=byPackage(packageName);return p!=null?p.id:"custom:"+BankNoticeRules.hash(packageName);
    }
    static boolean validId(String id){return byId(id)!=null||(id!=null&&id.matches("custom:[0-9a-f]{64}"));}
}
