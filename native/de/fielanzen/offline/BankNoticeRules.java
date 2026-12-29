// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
package de.fielanzen.offline;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Pure, provisional recognition rules. Never creates a booking. */
final class BankNoticeRules {
    static final String TEST_CHANNEL = "fielanzen_bank_diagnosis_v1";
    static final long DUPLICATE_WINDOW = 5 * 60 * 1000L;
    static final long RETENTION_MS = 7 * 24 * 60 * 60 * 1000L;
    static final int MAX_ROWS = 30;
    private static final int FLAGS = Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE;
    private static Pattern regex(String value) { return Pattern.compile(value, FLAGS); }
    private static final Pattern SECURITY = regex(
        "(?:\\b(?:tan|pin|otp|login|passwort|password|anmeldung|freigabe|authentifizierung|sicherheitscode|bestätigungscode|verification code)\\b|photo\\s*tan|mobile\\s*tan|freigeben|bestätigen|legitimier|sicherheitswarn|einmalcode|zugangsdaten|passcode|anmeldeversuch|verify|autorisier|one[- ]time|two[- ]factor|2fa|confirm|approve|authenticate|security alert|verification|authorization request|activation code)");
    private static final Pattern INCOME = regex("\\b(?:geldeingang|gutschrift|zahlungseingang|eingang|gutgeschrieben)\\b");
    private static final Pattern EXPENSE = regex("\\b(?:kartenzahlung|kartenumsatz|lastschrift|belastung|abbuchung|abgebucht|kartenbelastung|ausgabe|bezahlt|geldausgang)\\b");
    private static final Pattern TRANSACTION = regex("\\b(?:kartenzahlung|kartenumsatz|lastschrift|belastung|abbuchung|abgebucht|kartenbelastung|ausgabe|bezahlt|geldausgang|geldeingang|gutschrift|zahlungseingang|gutgeschrieben|buchung|gebucht|zahlung|umsatz|kontoumsatz|überweisung)\\b");
    private static final Pattern NON_TRANSACTION = regex("\\b(?:kontostand|saldo|depotwert|kursalarm|kursziel|limit|verfügungsrahmen|verfügbarer betrag)\\b");
    private static final String NUMBER = "[+\\-−]?(?:\\d{1,3}(?:[. ]\\d{3})+|\\d{1,9}),\\d{2}";
    private static final String CURRENCY = "(?:(?:EUR|Euros?)\\b|€)";
    private static Pattern amountPattern(String number){
        return regex("(?<![\\p{L}\\d.,])(?:("+number+")\\s*"+CURRENCY+"(?![\\p{L}\\d])|"+CURRENCY+"\\s*("+number+")(?![\\p{L}\\d]|[.,]\\d))");
    }
    private static final Pattern AMOUNT = amountPattern(NUMBER);
    private static final Pattern MERCHANT = regex("\\b(?:bei|von|an)\\s+([^\\n;]+)$");
    private static final Pattern IBAN = regex("\\b[A-Z]{2}\\s*\\d{2}(?:\\s*[A-Z0-9]){11,30}\\b");
    private static final Pattern LONG_DIGITS = Pattern.compile("(?<!\\d)\\d(?:[ -]?\\d){4,}(?!\\d)");
    private static final Pattern EMAIL = regex("[A-Z0-9._%+\\-]+@[A-Z0-9.\\-]+\\.[A-Z]{2,}");

    static final class Result {
        final String title, text, kind, payee, reason;
        final Long amountMinor;
        final String currency; final int decimals;
        Result(String title,String text,String kind,String payee,Long amountMinor,String reason) {
            this(title,text,kind,payee,amountMinor,reason,"EUR",2);
        }
        Result(String title,String text,String kind,String payee,Long amountMinor,String reason,String currency,int decimals) {
            this.title=title;this.text=text;this.kind=kind;this.payee=payee;this.amountMinor=amountMinor;this.reason=reason;this.currency=currency;this.decimals=decimals;
        }
    }
    static final class Fixture {
        final String title,text;
        Fixture(String title,String text){this.title=title;this.text=text;}
    }
    static Fixture fixture(String type) {
        switch(type){
            case "card": case "duplicate": return new Fixture("TEST – Kartenzahlung","Kartenzahlung über 42,85 € bei REWE");
            case "debit2": return new Fixture("TEST – Lastschrift","Lastschrift über 31,25 EUR von Testanbieter");
            case "debit": return new Fixture("TEST – Lastschrift","Lastschrift über 29,99 EUR von Testanbieter");
            case "income": return new Fixture("TEST – Geldeingang","Geldeingang über 1.250,00 EUR von Test-Arbeitgeber");
            default: throw new IllegalArgumentException("Invalid fixture");
        }
    }
    static String normalize(String value) {
        return value==null?"":value.replace('\u00a0',' ').replace('\u202f',' ').replace("\r\n","\n").trim();
    }
    static String redact(String value) {
        String text=normalize(value);
        text=IBAN.matcher(text).replaceAll("[IBAN ausgeblendet]");
        text=EMAIL.matcher(text).replaceAll("[E-Mail ausgeblendet]");
        text=LONG_DIGITS.matcher(text).replaceAll("[Nummer ausgeblendet]");
        return text.length()>800?text.substring(0,800)+"…":text;
    }
    static boolean sensitive(String value){return SECURITY.matcher(value).find()||NON_TRANSACTION.matcher(value).find();}
    /** Null means discard entirely. No private/safety message is persisted. */
    static Result inspect(String title,String text) {
        title=normalize(title);text=normalize(text);
        if(title.length()>1000||text.length()>2000) return null;
        String combined=title+"\n"+text;
        if(sensitive(combined)) return null;
        if(!TRANSACTION.matcher(combined).find()) return null;
        // Parse the body first. Expanded text often repeats the monetary title;
        // two different explicit amounts are ambiguous, not a guessed booking.
        Matcher matcher=AMOUNT.matcher(combined);
        Long signed=null; boolean ambiguous=false;
        while(matcher.find()){
            String raw=matcher.group(1)!=null?matcher.group(1):matcher.group(2);
            long amount;
            try{amount=Long.parseLong(raw.replace("−","-").replace(".","").replace(" ","").replace(",",""));}
            catch(NumberFormatException e){ambiguous=true;continue;}
            if(amount==0||Math.abs(amount)>100000000000L){ambiguous=true;continue;}
            if(signed!=null&&signed.longValue()!=amount){ambiguous=true;}
            signed=amount;
        }
        boolean income=INCOME.matcher(combined).find(), expense=EXPENSE.matcher(combined).find();
        String kind=income==expense?"unknown":income?"income":"expense";
        // Conflicting explicit sign is another warning, not a guessed direction.
        if(signed!=null&&signed<0&&income)kind="unknown";
        String reason=ambiguous?"multiple_amounts":signed==null?"missing_amount":"unknown".equals(kind)?"unknown_direction":"provisional";
        String payee="";
        Matcher merchant=MERCHANT.matcher(text);
        if(merchant.find()){
            String candidate=merchant.group(1).trim().replaceFirst("[.!]$","");
            if(candidate.length()<=100&&!AMOUNT.matcher(candidate).find())payee=redact(candidate);
        }
        return new Result(redact(title),redact(text),kind,payee,ambiguous||signed==null?null:Math.abs(signed),reason);
    }
    /** Literal configurable recognition; never execute user-supplied regex.
     * Security filters apply before a profile can recognize any text. */
    private static boolean containsPhrase(String value,String words){
        String lower=mappingMerchantKey(value);
        for(String word:words.split(",")){
            String key=mappingMerchantKey(word);
            if(key.isEmpty())continue;
            int at=lower.indexOf(key);
            while(at>=0){
                int end=at+key.length();
                if((at==0||!Character.isLetterOrDigit(lower.codePointBefore(at)))&&
                   (end==lower.length()||!Character.isLetterOrDigit(lower.codePointAt(end))))return true;
                at=lower.indexOf(key,at+1);
            }
        }
        return false;
    }
    static boolean validCurrency(String currency,int decimals,String tokens){
        if(!currency.matches("[A-Z]{3}")||decimals<0||decimals>6||tokens.length()>300)return false;
        String[] parts=tokens.split(",",-1);
        if(parts.length>16)return false;
        for(String part:parts){
            part=part.trim();
            if(part.isEmpty())continue;
            if(part.length()>24||!part.matches("[\\p{L}\\p{M}\\p{Sc}. /$]+")||!part.matches(".*[\\p{L}\\p{Sc}].*"))return false;
        }
        return true;
    }
    static boolean validFormat(String format){return java.util.Arrays.asList("de","en","ch","space","space-dot").contains(format);}
    private static Pattern configuredAmount(String code,int decimals,String tokens,String format){
        String groups="de".equals(format)?"[. ]":"en".equals(format)?"[, ]":"ch".equals(format)?"['’]":" ";
        boolean comma="de".equals(format)||"space".equals(format);
        String decimal=comma?",":"\\.";
        String integer="(?:\\d{1,3}(?:"+groups+"\\d{3})+|\\d{1,15})";
        // Require the configured number of fractional digits, as in legacy EUR profiles.
        String number="[+\\-−]?"+integer+(decimals==0?"":decimal+"\\d{"+decimals+"}");
        java.util.List<String> aliases=new java.util.ArrayList<>();
        aliases.add(code);
        for(String token:tokens.split(",")){token=token.trim();if(!token.isEmpty())aliases.add(token);}
        aliases.sort((a,b)->Integer.compare(b.length(),a.length()));
        String currency="(?:"+String.join("|",aliases.stream().map(Pattern::quote).toArray(String[]::new))+")";
        return regex("(?<![\\p{L}\\d.,'’])(?:("+number+")\\s*"+currency+"(?![\\p{L}\\d])|"+currency+"\\s*("+number+")(?![\\p{L}\\d]|[.,'’]\\d))");
    }
    static Result inspectConfigured(String title,String text,String transaction,String incomeWords,String expenseWords,String markers,String format){
        return inspectConfigured(title,text,transaction,incomeWords,expenseWords,markers,format,"EUR",2,"Euro,Euros,€");
    }
    static Result inspectConfigured(String title,String text,String transaction,String incomeWords,String expenseWords,String markers,String format,String currency,int decimals,String tokens){
        if(!validCurrency(currency,decimals,tokens)||!validFormat(format))throw new IllegalArgumentException();
        title=normalize(title);text=normalize(text);
        if(title.length()>1000||text.length()>2000)return null;
        String combined=title+"\n"+text;
        if(sensitive(combined)||!containsPhrase(combined,transaction))return null;
        Pattern amountPattern=configuredAmount(currency,decimals,tokens,format);
        Matcher matcher=amountPattern.matcher(combined);
        Long signed=null;boolean ambiguous=false;
        while(matcher.find()){
            String raw=matcher.group(1)!=null?matcher.group(1):matcher.group(2);
            // Do not accept the tail of a malformed space-grouped amount.
            if(matcher.group(1)!=null&&Pattern.compile("\\d +$").matcher(combined.substring(0,matcher.start())).find()){
                ambiguous=true;continue;
            }
            try{
                long amount=Long.parseLong(raw.replace("−","-").replace(".","").replace(",","").replace(" ","").replace("'","").replace("’",""));
                if(amount==0||amount>9000000000000000L||amount< -9000000000000000L){ambiguous=true;continue;}
                if(signed!=null&&signed.longValue()!=amount)ambiguous=true;
                signed=amount;
            }catch(NumberFormatException e){ambiguous=true;}
        }
        boolean income=containsPhrase(combined,incomeWords),expense=containsPhrase(combined,expenseWords);
        String kind=income==expense?"unknown":income?"income":"expense";
        if(signed!=null&&signed<0&&income)kind="unknown";
        String reason=ambiguous?"multiple_amounts":signed==null?"missing_amount":"unknown".equals(kind)?"unknown_direction":"provisional";
        String payee="";
        for(String marker:markers.split(",")){
            marker=marker.trim();if(marker.isEmpty())continue;
            Matcher match=regex("(?:^|\\s)"+Pattern.quote(marker)+"\\s*[:：]?\\s+([^\\n;]+)$").matcher(text);
            if(match.find()){
                String candidate=match.group(1).trim().replaceFirst("[.!]$","");
                if(candidate.length()<=100&&!amountPattern.matcher(candidate).find())payee=redact(candidate);
                break;
            }
        }
        return new Result(redact(title),redact(text),kind,payee,ambiguous||signed==null?null:Math.abs(signed),reason,currency,decimals);
    }
    /** A delivery identity suppresses only an identical OS callback. Different
     * delivery identities with matching contents remain separate diagnostics. */
    static String hash(String... values) throws Exception {
        MessageDigest digest=MessageDigest.getInstance("SHA-256");
        for(String value:values){
            byte[] bytes=value.getBytes(StandardCharsets.UTF_8);
            digest.update(java.nio.ByteBuffer.allocate(4).putInt(bytes.length).array());
            digest.update(bytes);
        }
        StringBuilder hex=new StringBuilder(64);
        for(byte b:digest.digest())hex.append(String.format(Locale.ROOT,"%02x",b&0xff));
        return hex.toString();
    }
    static String contentFingerprint(String source,String title,String body) throws Exception {
        return hash(source,normalize(title).toLowerCase(Locale.ROOT),normalize(body).toLowerCase(Locale.ROOT));
    }
    static String eventFingerprint(String source,String key,long postTime,String content) throws Exception {
        return hash(source,key,Long.toString(postTime),content);
    }
    /** Same whitespace set as ECMAScript String.trim and /\s/u.
     * Android uses ICU regex; the Java-only inline flag (?U) throws there.
     * Avoid regex entirely so the native store works on Android and the JVM. */
    private static boolean mappingWhitespace(int cp){
        return (cp>=0x09&&cp<=0x0d)||cp==0x20||cp==0xa0||cp==0x1680||
            (cp>=0x2000&&cp<=0x200a)||cp==0x2028||cp==0x2029||cp==0x202f||
            cp==0x205f||cp==0x3000||cp==0xfeff;
    }
    static String mappingMerchantKey(String value){
        String normalized=java.text.Normalizer.normalize(value,java.text.Normalizer.Form.NFC);
        StringBuilder result=new StringBuilder(normalized.length());
        boolean space=false;
        for(int i=0;i<normalized.length();){
            int cp=normalized.codePointAt(i);i+=Character.charCount(cp);
            if(mappingWhitespace(cp)){space=result.length()>0;continue;}
            if(space)result.append(' ');
            result.appendCodePoint(cp);space=false;
        }
        return result.toString().toLowerCase(Locale.ROOT);
    }
    /** Diagnostic state machine: no second decision after review, except retry
     * of the same decision. Duplicate confirmation is checked natively too. */
    static boolean reviewTransition(String previous,String decision,boolean duplicate,boolean acknowledged){
        if(!"simulated".equals(decision)&&!"dismissed".equals(decision))return false;
        if(decision.equals(previous))return true;
        if(!"open".equals(previous))return false;
        return !"simulated".equals(decision)||!duplicate||acknowledged;
    }
    static boolean possibleDuplicate(String fingerprint,String previous,long time,long previousTime){
        long diff=time-previousTime;
        return fingerprint.equals(previous)&&diff>=-DUPLICATE_WINDOW&&diff<=DUPLICATE_WINDOW;
    }
}
