// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
package de.fielanzen.offline;

public final class BankNoticeRulesTest {
    private static void check(boolean ok,String message){if(!ok)throw new AssertionError(message);}
    private static BankNoticeRules.Result expect(String title,String message,long amount,String kind){
        BankNoticeRules.Result r=BankNoticeRules.inspect(title,message);
        check(r!=null,"Missing result: "+message);
        check(r.amountMinor!=null&&r.amountMinor==amount,"Amount: "+message);
        check(kind.equals(r.kind),"Direction: "+message);
        return r;
    }
    public static void main(String[] args) throws Exception {
        check("REWE".equals(expect("Kartenzahlung","Kartenzahlung über 42,85 € bei REWE",4285,"expense").payee),"Payee");
        expect("Gutschrift","Geldeingang über 1.250,00 EUR von Test-Arbeitgeber",125000,"income");
        expect("Lastschrift","Lastschrift EUR 29,99 von Testanbieter",2999,"expense");
        BankNoticeRules.Fixture secondDebit=BankNoticeRules.fixture("debit2");
        check("Testanbieter".equals(expect(secondDebit.title,secondDebit.text,3125,"expense").payee),"Second debit uses same merchant");
        expect("Buchung","Belastung um −19,90 EUR",1990,"expense");
        expect("Umsatz","Überweisung 12,00 EUR",1200,"unknown");
        check(BankNoticeRules.inspect("Freigabe","Kartenzahlung 42,85 EUR bestätigen")==null,"Security");
        check(BankNoticeRules.inspect("TAN","Zahlung 42,85 Euro")==null,"TAN");
        check(BankNoticeRules.inspect("Kontostand","Gutschrift 25,00 EUR")==null,"Balance");
        check(BankNoticeRules.inspect("Angebot","42,85 EUR")==null,"Unrelated");
        check(BankNoticeRules.inspect("Buchung","Buchung 12,00 EUR und 24,00 EUR").amountMinor==null,"Ambiguous");
        check(BankNoticeRules.inspect("Buchung","Buchung 12.00 USD").amountMinor==null,"Unsupported currency");
        check(!BankNoticeRules.redact("DE89 3704 0044 0532 0130 00 mail@example.org 12345678").contains("12345678"),"Redaction");
        check(BankNoticeProfiles.byPackage("de.comdirect.app")!=null,"Known profile");
        check(BankNoticeProfiles.byPackage("fake.comdirect.app")==null,"Reject unknown package");
        check(BankNoticeProfiles.byId("unknown")==null,"Reject unknown provider");
        String c=BankNoticeRules.contentFingerprint("test","title","body");
        check(c.equals(BankNoticeRules.contentFingerprint("test","TITLE","body")),"Normalized content");
        check(!c.equals(BankNoticeRules.contentFingerprint("comdirect","title","body")),"Provider isolation");
        check(!BankNoticeRules.eventFingerprint("test","one",100,c).equals(BankNoticeRules.eventFingerprint("test","two",100,c)),"Separate deliveries");
        check(BankNoticeRules.possibleDuplicate(c,c,100,99),"Possible duplicate");
        check(!BankNoticeRules.possibleDuplicate(c,c,400000,99),"Outside time window");
        check(BankNoticeRules.reviewTransition("open","simulated",false,false),"Normal simulation");
        check(!BankNoticeRules.reviewTransition("open","simulated",true,false),"Duplicate requires confirmation");
        check(BankNoticeRules.reviewTransition("open","simulated",true,true),"Explicit duplicate acknowledgement");
        check(BankNoticeRules.reviewTransition("open","dismissed",true,false),"Dismiss duplicate");
        check(BankNoticeRules.reviewTransition("simulated","simulated",true,false),"Same decision retry");
        check(!BankNoticeRules.reviewTransition("simulated","dismissed",false,false),"Reviewed cannot change");
        check(!BankNoticeRules.reviewTransition("dismissed","simulated",false,false),"Dismissed cannot simulate");
        check(!BankNoticeRules.reviewTransition("open","booked",false,true),"No actual booking decision");
        check("rewe markt".equals(BankNoticeRules.mappingMerchantKey("  REWE   Markt  ")),"Mapping case and spacing");
        check("rewe".equals(BankNoticeRules.mappingMerchantKey("\u00a0REWE\u00a0")),"Unicode whitespace");
        check("testanbieter".equals(BankNoticeRules.mappingMerchantKey("Testanbieter")),"Plain Android test merchant");
        check("rewe markt".equals(BankNoticeRules.mappingMerchantKey("\ufeffREWE\u202f\u2007Markt\u3000")),"ECMAScript whitespace parity");
        check("café".equals(BankNoticeRules.mappingMerchantKey("  CAFE\u0301  ")),"NFC parity");
        check(!BankNoticeRules.mappingMerchantKey("REWE").equals(BankNoticeRules.mappingMerchantKey("REWE Markt")),"Exact merchant, never prefix");
        BankNoticeProfiles.Profile custom=new BankNoticeProfiles.Profile(BankNoticeProfiles.idFor("com.example.bank"),"Example","com.example.bank","Debit alert,Credit received","Credit received","Debit alert","merchant:","en");
        BankNoticeRules.Result customDebit=custom.inspect("Debit alert","EUR 1,234.56 merchant: Example Store");
        check(customDebit!=null&&customDebit.amountMinor==123456&&"expense".equals(customDebit.kind)&&"Example Store".equals(customDebit.payee),"Custom literal format");
        BankNoticeRules.Result customIncome=custom.inspect("Credit received","EUR 42.85 merchant: Employer");
        check(customIncome!=null&&customIncome.amountMinor==4285&&"income".equals(customIncome.kind),"Custom credit");
        check(custom.inspect("TAN","Debit alert EUR 42.85")==null,"Security cannot be bypassed");
        check(custom.inspect("Unrelated","EUR 42.85 merchant: Example Store")==null,"Transaction match required");
        check(BankNoticeProfiles.idFor("com.example.bank").equals(BankNoticeProfiles.idFor("com.example.bank")),"Stable package ID");
        check(!BankNoticeProfiles.idFor("com.example.bank").equals(BankNoticeProfiles.idFor("com.example.other")),"Distinct package ID");
        BankNoticeRules.Result standard=BankNoticeProfiles.ALL.get(0).inspect("Kartenzahlung","Kartenzahlung über 42,85 € bei REWE");
        check(standard!=null&&standard.amountMinor==4285&&"REWE".equals(standard.payee),"Default profile");
        // Anonymized comdirect format: the title carries direction, body has a spelled-out currency and a full stop.
        BankNoticeProfiles.Profile comdirect=BankNoticeProfiles.byId("comdirect");
        String euroBody="Sie haben einen neuen Umsatz über 1.234,56 Euro.";
        BankNoticeRules.Result outgoing=comdirect.inspect("Geldausgang",euroBody);
        check(outgoing!=null&&outgoing.amountMinor!=null&&outgoing.amountMinor==123456&&"expense".equals(outgoing.kind)&&"provisional".equals(outgoing.reason)&&outgoing.payee.isEmpty(),"comdirect outgoing: amount/direction, no invented payee");
        BankNoticeRules.Result incoming=comdirect.inspect("Geldeingang",euroBody);
        check(incoming!=null&&incoming.amountMinor!=null&&incoming.amountMinor==123456&&"income".equals(incoming.kind),"comdirect incoming");
        expect("Geldausgang",euroBody,123456,"expense");
        for(String body:new String[]{"Umsatz über 1.234,56 EUR.","Umsatz über 1.234,56 €.","Euro 1.234,56.","Umsatz über 1.234,56 Euro!"}){
            BankNoticeRules.Result r=comdirect.inspect("Geldausgang",body);
            check(r!=null&&r.amountMinor!=null&&r.amountMinor==123456&&"expense".equals(r.kind),"Recognize explicit EUR: "+body);
        }
        check(custom.inspect("Debit alert","1,234.56 Euro.").amountMinor==123456,"English format spelled currency");
        for(String body:new String[]{"Umsatz 1.234,56 USD.","Umsatz 1.234,56 CHF.","Umsatz 1.234,56 Europunkte.","Umsatz EUR 12,345","Umsatz 12,345 Euro"}){
            BankNoticeRules.Result r=comdirect.inspect("Geldausgang",body);
            check(r!=null&&r.amountMinor==null,"Foreign/invalid amounts never EUR: "+body);
        }
        check(comdirect.inspect("Geldausgang","12,34 Euro und 23,45 EUR.").amountMinor==null,"Ambiguous amounts");
        check(comdirect.inspect("TAN",euroBody)==null,"Security messages still ignored");
        for(String[] fixture:new String[][]{
            {"USD","2","US Dollar,$","en","Debit USD 1,234.56","123456"},
            {"USD","2","US Dollar,$","en","Debit $12.34","1234"},
            {"PHP","2","₱,Peso","en","Debit ₱12.34","1234"},
            {"CHF","2","Fr.","ch","Debit CHF 1’234.56","123456"},
            {"JPY","0","¥","en","Debit 1,234 JPY","1234"},
            {"KWD","3","","en","Debit KWD 12.345","12345"},
            {"PLN","2","zł","space","Debit 1 234,56 zł","123456"},
            {"CAD","2","CA$","space-dot","Debit 1 234.56 CA$","123456"}
        }){
            BankNoticeRules.Result r=BankNoticeRules.inspectConfigured("Debit",fixture[4],"Debit","Credit","Debit","at",fixture[3],fixture[0],Integer.parseInt(fixture[1]),fixture[2]);
            check(r!=null&&r.amountMinor!=null&&r.amountMinor==Long.parseLong(fixture[5])&&r.currency.equals(fixture[0])&&r.decimals==Integer.parseInt(fixture[1]),"International amount: "+fixture[4]);
        }
        for(String body:new String[]{"Debit AUD 12.34","Debit USD 12.345","Debit 12 34.56 USD","Debit 12.34 USDollars","Debit USD 12.34 and USD 23.45"}){
            BankNoticeRules.Result r=BankNoticeRules.inspectConfigured("Debit",body,"Debit","Credit","Debit","at","en","USD",2,"$");
            check(r!=null&&r.amountMinor==null,"Foreign/malformed/ambiguous: "+body);
        }
        check(!BankNoticeRules.validCurrency("USD",2,".*"),"No user regex");
        String oldExpense="Kartenzahlung,Kartenumsatz,Lastschrift,Belastung,Abbuchung,abgebucht,Kartenbelastung,Ausgabe,bezahlt";
        String oldTransaction=comdirect.income+","+oldExpense+",Buchung,gebucht,Zahlung,Umsatz,Kontoumsatz,Überweisung";
        BankNoticeProfiles.Profile saved=new BankNoticeProfiles.Profile(comdirect.id,"Mein Konto",comdirect.packageName,oldTransaction,comdirect.income,oldExpense,"bei,von","de");
        BankNoticeProfiles.Profile upgraded=BankNoticeProfiles.withCurrentDefaults(saved);
        check(upgraded.expense.contains("Geldausgang")&&upgraded.transaction.contains("Geldausgang")&&upgraded.name.equals(saved.name)&&upgraded.id.equals(saved.id)&&upgraded.markers.equals(saved.markers),"Legacy defaults upgraded without replacing other fields");
        check(upgraded.inspect("Geldausgang",euroBody).amountMinor==123456,"Saved defaults recognize format");
        check(BankNoticeProfiles.withCurrentDefaults(custom)==custom,"Custom profile unchanged");
        check(BankNoticeProfiles.withCurrentDefaults(upgraded)==upgraded,"Upgrade is idempotent");
        System.out.println("Bank notification parser/profile tests passed.");
    }
}
