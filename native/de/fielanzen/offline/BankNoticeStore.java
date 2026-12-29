// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
package de.fielanzen.offline;

import android.content.Context;
import android.content.SharedPreferences;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import android.util.Base64;
import org.json.JSONArray;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.security.KeyStore;
import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

/** Separate local diagnostics, not the ledger, export, backup or API queue. */
final class BankNoticeStore {
    private static final String PREF="fielanzen_bank_diagnosis_v1";
    private static final String ALIAS="FieLanzenBankDiagnosisV1";
    private static final String DATA="encrypted_rows";
    private static final String ENABLED="capture_enabled_";
    private static final String IGNORED="ignored_count";
    private static final String CLEARED_AT="cleared_at";
    private static int failureCount=0;
    private static SharedPreferences prefs(Context context){return context.getSharedPreferences(PREF,Context.MODE_PRIVATE);}
    static synchronized boolean enabled(Context context,String providerId){return BankNoticeProfiles.validId(providerId)&&prefs(context).getBoolean(ENABLED+providerId,false);}
    static synchronized void setEnabled(Context context,String providerId,boolean enabled) throws Exception {
        if(profileById(context,providerId)==null)throw new IllegalArgumentException();
        if(!prefs(context).edit().putBoolean(ENABLED+providerId,enabled).commit()) throw new IllegalStateException();
    }
    static synchronized int ignored(Context context){return prefs(context).getInt(IGNORED,0);}
    static synchronized void countIgnored(Context context,String providerId){
        if(!enabled(context,providerId))return;
        int previous=ignored(context);
        if(!prefs(context).edit().putInt(IGNORED,Math.min(previous+1,999999)).commit())failure();
    }
    static synchronized void failure(){failureCount=Math.min(failureCount+1,999999);}
    static synchronized int failures(){return failureCount;}
    private static SecretKey secret(boolean create) throws Exception {
        KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);
        if(!store.containsAlias(ALIAS)){
            if(!create)throw new IllegalStateException();
            KeyGenerator generator=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES,"AndroidKeyStore");
            generator.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_ENCRYPT|KeyProperties.PURPOSE_DECRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_GCM).setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setKeySize(256).setRandomizedEncryptionRequired(true).build());
            generator.generateKey();
        }
        return ((KeyStore.SecretKeyEntry)store.getEntry(ALIAS,null)).getSecretKey();
    }
    private static String encrypt(String value) throws Exception {
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.ENCRYPT_MODE,secret(true));
        byte[] iv=cipher.getIV(), encrypted=cipher.doFinal(value.getBytes(StandardCharsets.UTF_8));
        if(iv==null||iv.length!=12)throw new IllegalStateException();
        byte[] combined=new byte[iv.length+encrypted.length];
        System.arraycopy(iv,0,combined,0,iv.length);System.arraycopy(encrypted,0,combined,iv.length,encrypted.length);
        return "v1:"+Base64.encodeToString(combined,Base64.NO_WRAP);
    }
    private static String decrypt(String value) throws Exception {
        if(!value.startsWith("v1:"))throw new IllegalStateException();
        byte[] combined=Base64.decode(value.substring(3),Base64.NO_WRAP);
        if(combined.length<29)throw new IllegalStateException();
        Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");
        cipher.init(Cipher.DECRYPT_MODE,secret(false),new GCMParameterSpec(128,combined,0,12));
        return new String(cipher.doFinal(combined,12,combined.length-12),StandardCharsets.UTF_8);
    }
    // Zuordnungsregeln bleiben getrennt von der kurzlebigen Diagnose.
    private static final String MAPPING_PREFIX="encrypted_mapping_";
    private static String mappingKey(String scope){
        if(scope==null||!scope.matches("local|server:[0-9a-f]{64}"))throw new IllegalArgumentException();
        return MAPPING_PREFIX+scope;
    }
    private static boolean mappingProvider(String id){return "test".equals(id)||BankNoticeProfiles.validId(id);}
    private static final String PROFILES="encrypted_profiles_v1",CLEANED="production_cleanup_v1";
    private static String profileText(JSONObject obj,String key,int max,boolean required)throws Exception{
        String value=obj.getString(key).trim();
        if(value.length()>max||(required&&value.isEmpty())||value.indexOf('\n')>=0||value.indexOf('\r')>=0)throw new IllegalArgumentException();
        if(!"name".equals(key)&&!"packageName".equals(key)&&!"format".equals(key)){
            String[] parts=value.split(",",-1);if(parts.length>32)throw new IllegalArgumentException();
            for(String part:parts)if(part.trim().length()>80)throw new IllegalArgumentException();
        }
        return value;
    }
    static BankNoticeProfiles.Profile parseProfile(JSONObject obj)throws Exception{
        String pkg=profileText(obj,"packageName",200,true),format=profileText(obj,"format",9,true);
        if(!BankNoticeRules.validFormat(format))throw new IllegalArgumentException();
        boolean legacy=!obj.has("currency")&&!obj.has("decimals")&&!obj.has("currencyTokens");
        String currency=legacy?"EUR":profileText(obj,"currency",3,true);
        int decimals=legacy?2:obj.getInt("decimals");
        String currencyTokens=legacy?"Euro,Euros,€":profileText(obj,"currencyTokens",300,false);
        if(!BankNoticeRules.validCurrency(currency,decimals,currencyTokens))throw new IllegalArgumentException();
        return new BankNoticeProfiles.Profile(BankNoticeProfiles.idFor(pkg),profileText(obj,"name",80,true),pkg,
            profileText(obj,"transaction",1200,true),profileText(obj,"income",1200,false),profileText(obj,"expense",1200,false),profileText(obj,"markers",300,false),format,currency,decimals,currencyTokens);
    }
    static JSONObject profileJson(BankNoticeProfiles.Profile p)throws Exception{
        return new JSONObject().put("id",p.id).put("name",p.name).put("packageName",p.packageName)
            .put("transaction",p.transaction).put("income",p.income).put("expense",p.expense).put("markers",p.markers)
            .put("currency",p.currency).put("decimals",p.decimals).put("currencyTokens",p.currencyTokens).put("format",p.format).put("formatVerified",false);
    }
    static synchronized java.util.List<BankNoticeProfiles.Profile> profiles(Context context)throws Exception{
        String raw=prefs(context).getString(PROFILES,null);
        if(raw==null)return new java.util.ArrayList<>(BankNoticeProfiles.ALL);
        JSONArray array=new JSONArray(decrypt(raw));if(array.length()>32)throw new IllegalArgumentException();
        java.util.List<BankNoticeProfiles.Profile> result=new java.util.ArrayList<>();java.util.HashSet<String> seen=new java.util.HashSet<>();
        for(int i=0;i<array.length();i++){BankNoticeProfiles.Profile p=BankNoticeProfiles.withCurrentDefaults(parseProfile(array.getJSONObject(i)));if(!seen.add(p.id))throw new IllegalArgumentException();result.add(p);}
        return result;
    }
    static synchronized BankNoticeProfiles.Profile profileById(Context c,String id)throws Exception{
        for(BankNoticeProfiles.Profile p:profiles(c))if(p.id.equals(id))return p;return null;
    }
    static synchronized BankNoticeProfiles.Profile profileByPackage(Context c,String pkg)throws Exception{
        for(BankNoticeProfiles.Profile p:profiles(c))if(p.packageName.equals(pkg))return p;return null;
    }
    static synchronized void saveProfile(Context c,String json)throws Exception{
        BankNoticeProfiles.Profile next=parseProfile(new JSONObject(json));JSONArray array=new JSONArray();
        for(BankNoticeProfiles.Profile p:profiles(c))if(!p.id.equals(next.id))array.put(profileJson(p));
        array.put(profileJson(next));if(array.length()>32)throw new IllegalArgumentException();
        // Editing or creating a profile is never implicit permission to capture.
        if(!prefs(c).edit().putString(PROFILES,encrypt(array.toString())).putBoolean(ENABLED+next.id,false).commit())throw new IllegalStateException();
    }
    static synchronized void removeProfile(Context c,String id)throws Exception{
        JSONArray array=new JSONArray();for(BankNoticeProfiles.Profile p:profiles(c))if(!p.id.equals(id))array.put(profileJson(p));
        if(!prefs(c).edit().putString(PROFILES,encrypt(array.toString())).remove(ENABLED+id).commit())throw new IllegalStateException();
    }
    /** One-time upgrade: remove only fictitious test records and test rules.
     * Other profiles, scopes, financial DB and API credentials are untouched. */
    static synchronized void cleanupTests(Context c)throws Exception{
        SharedPreferences p=prefs(c);if(p.getBoolean(CLEANED,false))return;
        SharedPreferences.Editor editor=p.edit();String raw=p.getString(DATA,null);
        if(raw!=null){
            JSONArray before=new JSONArray(decrypt(raw)),after=new JSONArray();
            for(int i=0;i<before.length();i++){JSONObject row=before.getJSONObject(i);if(!row.optBoolean("test",false)&&!"test".equals(row.optString("providerId")))after.put(row);}
            if(after.length()==0)editor.remove(DATA);else editor.putString(DATA,encrypt(after.toString()));
        }
        for(String key:p.getAll().keySet())if(key.startsWith(MAPPING_PREFIX)){
            JSONObject data=new JSONObject(decrypt(p.getString(key,"")));boolean changed=false;
            for(String field:new String[]{"accounts","rules"}){
                JSONArray before=data.getJSONArray(field),after=new JSONArray();
                for(int i=0;i<before.length();i++){JSONObject row=before.getJSONObject(i);if(!"test".equals(row.optString("providerId")))after.put(row);}
                if(before.length()!=after.length()){data.put(field,after);changed=true;}
            }
            if(changed){data.put("revision",data.getInt("revision")+1);validateMappings(data);editor.putString(key,encrypt(data.toString()));}
        }
        if(!editor.putBoolean(CLEANED,true).commit())throw new IllegalStateException();
    }
    private static String bounded(JSONObject object,String key,int max) throws Exception {
        Object value=object.get(key);
        if(!(value instanceof String)||((String)value).trim().isEmpty()||((String)value).length()>max)throw new IllegalArgumentException();
        return (String)value;
    }
    private static void mappingRef(JSONObject ref) throws Exception {
        Object raw=ref.get("id");
        if(!(raw instanceof Number))throw new IllegalArgumentException();
        double id=((Number)raw).doubleValue();
        if(id<=0||id>9007199254740991d||id!=Math.floor(id))throw new IllegalArgumentException();
        bounded(ref,"name",500);
        if(ref.length()!=2)throw new IllegalArgumentException();
    }
    private static void validateMappings(JSONObject data) throws Exception {
        if(data.length()!=3||data.getInt("revision")<0)throw new IllegalArgumentException();
        JSONArray accounts=data.getJSONArray("accounts"),rules=data.getJSONArray("rules");
        if(accounts.length()>32||rules.length()>100)throw new IllegalArgumentException();
        java.util.HashSet<String> seen=new java.util.HashSet<>();
        for(int i=0;i<accounts.length();i++){
            JSONObject row=accounts.getJSONObject(i);
            String provider=bounded(row,"providerId",80);
            if(row.length()!=2||!mappingProvider(provider)||!seen.add(provider))throw new IllegalArgumentException();
            mappingRef(row.getJSONObject("account"));
        }
        seen.clear();
        for(int i=0;i<rules.length();i++){
            JSONObject row=rules.getJSONObject(i);
            String provider=bounded(row,"providerId",80),kind=bounded(row,"kind",20),merchant=bounded(row,"merchant",100);
            if(row.length()!=(row.has("payeeText")?6:5)||!row.has("payee")||!mappingProvider(provider)||(!"expense".equals(kind)&&!"income".equals(kind)))throw new IllegalArgumentException();
            String normalized=BankNoticeRules.mappingMerchantKey(merchant);
            if(normalized.isEmpty())throw new IllegalArgumentException();
            String key=provider+"\n"+kind+"\n"+normalized;
            if(!seen.add(key))throw new IllegalArgumentException();
            mappingRef(row.getJSONObject("category"));
            if(!row.isNull("payee"))mappingRef(row.getJSONObject("payee"));
            if(row.has("payeeText")){
                if(!row.isNull("payee"))throw new IllegalArgumentException();
                bounded(row,"payeeText",100);
            }
        }
    }
    static synchronized JSONObject getMappings(Context context,String scope) throws Exception {
        cleanupTests(context);
        String data=prefs(context).getString(mappingKey(scope),null);
        if(data==null)return new JSONObject().put("revision",0).put("accounts",new JSONArray()).put("rules",new JSONArray());
        JSONObject result=new JSONObject(decrypt(data));
        validateMappings(result);
        return result;
    }
    /** Compare-and-swap prevents a stale editor/learning action overwriting newer rules. */
    private static JSONObject prepareMappings(Context context,String scope,int expectedRevision,String json) throws Exception {
        String key=mappingKey(scope);
        if(json==null||json.length()>160000||expectedRevision<0)throw new IllegalArgumentException();
        JSONObject old=getMappings(context,scope),next=new JSONObject(json);
        if(old.getInt("revision")!=expectedRevision||expectedRevision==Integer.MAX_VALUE||next.getInt("revision")!=expectedRevision)
            throw new IllegalStateException();
        validateMappings(next);
        if(!prefs(context).contains(key)){
            int scopes=0;for(String item:prefs(context).getAll().keySet())if(item.startsWith(MAPPING_PREFIX))scopes++;
            if(scopes>=32)throw new IllegalStateException();
        }
        next.put("revision",expectedRevision+1);
        return next;
    }
    static synchronized JSONObject putMappings(Context context,String scope,int expectedRevision,String json) throws Exception {
        String key=mappingKey(scope);
        JSONObject next=prepareMappings(context,scope,expectedRevision,json);
        if(!prefs(context).edit().putString(key,encrypt(next.toString())).commit())throw new IllegalStateException();
        return getMappings(context,scope);
    }
    static synchronized void clearAllMappings(Context context) throws Exception {
        SharedPreferences.Editor editor=prefs(context).edit();
        for(String key:prefs(context).getAll().keySet())if(key.startsWith(MAPPING_PREFIX))editor.remove(key);
        if(!editor.commit())throw new IllegalStateException();
    }
    private static void write(Context context,JSONArray rows) throws Exception {
        SharedPreferences.Editor editor=prefs(context).edit();
        if(rows.length()==0)editor.remove(DATA);else editor.putString(DATA,encrypt(rows.toString()));
        if(!editor.commit())throw new IllegalStateException();
    }
    private static JSONArray prune(JSONArray rows,long now) throws Exception {
        JSONArray keep=new JSONArray();
        for(int i=0;i<rows.length()&&keep.length()<BankNoticeRules.MAX_ROWS;i++){
            JSONObject row=rows.getJSONObject(i);
            long received=row.getLong("receivedAt");
            if("processing".equals(row.optString("reviewState"))||(received>=now-BankNoticeRules.RETENTION_MS&&received<=now))keep.put(row);
        }
        return keep;
    }
    private static JSONArray read(Context context) throws Exception {
        cleanupTests(context);
        String encrypted=prefs(context).getString(DATA,null);
        if(encrypted==null)return new JSONArray();
        JSONArray original=new JSONArray(decrypt(encrypted));
        JSONArray current=prune(original,System.currentTimeMillis());
        if(current.length()!=original.length())write(context,current);
        return current;
    }
    static JSONObject resultJson(BankNoticeRules.Result result) throws Exception {
        JSONObject row=new JSONObject();
        row.put("title",result.title);row.put("text",result.text);row.put("kind",result.kind);
        row.put("payee",result.payee);row.put("amountMinor",result.amountMinor==null?JSONObject.NULL:result.amountMinor);
        row.put("reason",result.reason);row.put("currency",result.currency);row.put("decimals",result.decimals);
        return row;
    }
    static synchronized void add(Context context,boolean test,String providerId,String source,String key,long posted,
                                 String title,String text,BankNoticeRules.Result result) throws Exception {
        if(test||!enabled(context,providerId)||profileById(context,providerId)==null||posted<=prefs(context).getLong(CLEARED_AT,0))return;
        JSONArray original=read(context);
        String content=BankNoticeRules.contentFingerprint(source,title,text);
        String event=BankNoticeRules.eventFingerprint(source,key,posted,content);
        long now=System.currentTimeMillis();
        boolean similar=false;
        for(int i=0;i<original.length();i++){
            JSONObject previous=original.getJSONObject(i);
            if(event.equals(previous.getString("event"))){
                previous.put("repeatCount",Math.min(previous.optInt("repeatCount",0)+1,999999));
                write(context,original);return;
            }
            if(BankNoticeRules.possibleDuplicate(content,previous.getString("fingerprint"),posted,previous.getLong("postedAt")))similar=true;
        }
        JSONObject row=resultJson(result);
        row.put("test",test);row.put("providerId",providerId);row.put("receivedAt",now);row.put("postedAt",posted);
        row.put("event",event);row.put("fingerprint",content);row.put("possibleDuplicate",similar);row.put("repeatCount",0);
        JSONArray updated=new JSONArray();
        // An unresolved write must never be evicted to make room for a notification.
        for(int i=0;i<original.length();i++)if("processing".equals(original.getJSONObject(i).optString("reviewState")))updated.put(original.getJSONObject(i));
        if(updated.length()>=BankNoticeRules.MAX_ROWS)return;
        updated.put(row);
        for(int i=0;i<original.length()&&updated.length()<BankNoticeRules.MAX_ROWS;i++)if(!"processing".equals(original.getJSONObject(i).optString("reviewState")))updated.put(original.getJSONObject(i));
        write(context,updated);
    }
    static synchronized JSONArray visibleRows(Context context) throws Exception {
        JSONArray rows=read(context);
        for(int i=0;i<rows.length();i++){
            JSONObject row=rows.getJSONObject(i);
            // Existing dev.1 rows already have a stable event identity. Expose
            // only its opaque hash, not the notification key/content fingerprint.
            row.put("id",row.getString("event"));
            row.put("reviewState",row.optString("reviewState","open"));
            row.remove("event");row.remove("fingerprint");row.remove("bookingScope");
        }
        return rows;
    }
    /** Review metadata in the same encrypted diagnostic store only.
     * Never persist entered booking fields, account IDs, or a finance write. */
    static synchronized void review(Context context,String id,String decision,boolean acknowledgeDuplicate) throws Exception {
        if(id==null||!id.matches("[0-9a-f]{64}")||
            (!"simulated".equals(decision)&&!"dismissed".equals(decision)))throw new IllegalArgumentException();
        JSONArray rows=read(context);
        for(int i=0;i<rows.length();i++){
            JSONObject row=rows.getJSONObject(i);
            if(!id.equals(row.getString("event")))continue;
            String previous=row.optString("reviewState","open");
            if(!BankNoticeRules.reviewTransition(previous,decision,row.optBoolean("possibleDuplicate",false),acknowledgeDuplicate))
                throw new IllegalStateException();
            if(decision.equals(previous))return; // retry of same decision is harmless
            row.put("reviewState",decision);
            row.put("reviewedAt",System.currentTimeMillis());
            write(context,rows);
            return;
        }
        throw new IllegalStateException(); // removed/expired: never recreate
    }
    static synchronized void beginBooking(Context c,String id,String scope,boolean acknowledgeDuplicate)throws Exception{
        mappingKey(scope);JSONArray rows=read(c);
        for(int i=0;i<rows.length();i++){
            JSONObject row=rows.getJSONObject(i);if(!id.equals(row.getString("event")))continue;
            if(row.optBoolean("test",false)||!"open".equals(row.optString("reviewState","open"))||
                (row.optBoolean("possibleDuplicate",false)&&!acknowledgeDuplicate))throw new IllegalStateException();
            row.put("reviewState","processing").put("bookingScope",scope).put("reviewedAt",System.currentTimeMillis());write(c,rows);return;
        }
        throw new IllegalStateException();
    }
    static synchronized void finishBooking(Context c,String id,String scope,String decision)throws Exception{
        if(!"booked".equals(decision)&&!"open".equals(decision)&&!"dismissed".equals(decision))throw new IllegalArgumentException();
        mappingKey(scope);JSONArray rows=read(c);
        for(int i=0;i<rows.length();i++){
            JSONObject row=rows.getJSONObject(i);if(!id.equals(row.getString("event")))continue;
            if(row.optBoolean("test",false)||!scope.equals(row.optString("bookingScope")))throw new IllegalStateException();
            if(decision.equals(row.optString("reviewState")))return;
            if(!"processing".equals(row.optString("reviewState")))throw new IllegalStateException();
            row.put("reviewState",decision).put("reviewedAt",System.currentTimeMillis());
            if("open".equals(decision))row.remove("bookingScope");
            write(c,rows);return;
        }
        // A confirmed same-key replay can outlive a previously completed/cleared row.
        if("booked".equals(decision))return;
        throw new IllegalStateException();
    }
    static synchronized void clearReviewed(Context c)throws Exception{
        JSONArray rows=read(c),keep=new JSONArray();
        for(int i=0;i<rows.length();i++){JSONObject row=rows.getJSONObject(i);String state=row.optString("reviewState","open");
            if("open".equals(state)||"processing".equals(state))keep.put(row);}
        write(c,keep);
    }
    static synchronized void clear(Context context) throws Exception {
        clearReviewed(context);
    }
}
