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
    static synchronized boolean enabled(Context context,String providerId){return BankNoticeProfiles.byId(providerId)!=null&&prefs(context).getBoolean(ENABLED+providerId,false);}
    static synchronized void setEnabled(Context context,String providerId,boolean enabled) throws Exception {
        if(BankNoticeProfiles.byId(providerId)==null)throw new IllegalArgumentException();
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
    private static boolean mappingProvider(String id){return "test".equals(id)||BankNoticeProfiles.byId(id)!=null;}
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
            if(received>=now-BankNoticeRules.RETENTION_MS&&received<=now)keep.put(row);
        }
        return keep;
    }
    private static JSONArray read(Context context) throws Exception {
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
        row.put("reason",result.reason);
        return row;
    }
    static synchronized void add(Context context,boolean test,String providerId,String source,String key,long posted,
                                 String title,String text,BankNoticeRules.Result result) throws Exception {
        if((!test&&!enabled(context,providerId))||posted<=prefs(context).getLong(CLEARED_AT,0))return;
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
        JSONArray updated=new JSONArray();updated.put(row);
        for(int i=0;i<original.length()&&updated.length()<BankNoticeRules.MAX_ROWS;i++)updated.put(original.getJSONObject(i));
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
            row.remove("event");row.remove("fingerprint");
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
    /** Save the learned rule and review state in one encrypted preferences commit.
     * A stale revision or invalid/expired notification cannot close the proposal. */
    static final class MappingFailure extends Exception {
        final String code;
        MappingFailure(String code){super(code);this.code=code;}
    }
    static synchronized JSONObject reviewAndRemember(Context context,String id,String scope,int expectedRevision,String ruleJson) throws Exception {
        String stage="MAP_INPUT";
        try{
        if(id==null||!id.matches("[0-9a-f]{64}")||ruleJson==null||ruleJson.length()>4000)throw new IllegalArgumentException();
        String key=mappingKey(scope);
        stage="MAP_READ_NOTICE";
        JSONArray rows=read(context);
        JSONObject row=null;
        for(int i=0;i<rows.length();i++){
            JSONObject candidate=rows.getJSONObject(i);
            if(id.equals(candidate.getString("event"))){row=candidate;break;}
        }
        stage="MAP_NOTICE_STATE";
        if(row==null||!"provisional".equals(row.getString("reason"))||
            row.optBoolean("possibleDuplicate",false)||row.optInt("repeatCount",0)!=0||
            !BankNoticeRules.reviewTransition(row.optString("reviewState","open"),"simulated",false,false))
            throw new IllegalStateException();
        stage="MAP_MATCH_NAME";
        JSONObject rule=new JSONObject(ruleJson);
        String provider=row.getBoolean("test")?"test":row.getString("providerId");
        String kind=row.getString("kind"),merchant=BankNoticeRules.mappingMerchantKey(row.getString("payee"));
        if(!provider.equals(rule.getString("providerId"))||!kind.equals(rule.getString("kind"))||
            merchant.isEmpty()||!merchant.equals(BankNoticeRules.mappingMerchantKey(rule.getString("merchant"))))
            throw new IllegalArgumentException();
        stage="MAP_READ_RULES";
        JSONObject old=getMappings(context,scope);
        JSONArray rules=old.getJSONArray("rules"),updated=new JSONArray();
        for(int i=0;i<rules.length();i++){
            JSONObject previous=rules.getJSONObject(i);
            if(provider.equals(previous.getString("providerId"))&&kind.equals(previous.getString("kind"))&&
                merchant.equals(BankNoticeRules.mappingMerchantKey(previous.getString("merchant"))))continue;
            updated.put(previous);
        }
        updated.put(rule);
        old.put("rules",updated);
        stage="MAP_VALIDATE_RULE";
        JSONObject next=prepareMappings(context,scope,expectedRevision,old.toString());
        row.put("reviewState","simulated");
        row.put("reviewedAt",System.currentTimeMillis());
        // Encrypt both before committing. No separate review write can succeed first.
        stage="MAP_ENCRYPT";
        String encryptedRows=encrypt(rows.toString()),encryptedMappings=encrypt(next.toString());
        stage="MAP_COMMIT";
        if(!prefs(context).edit().putString(DATA,encryptedRows).putString(key,encryptedMappings).commit())
            throw new IllegalStateException();
        stage="MAP_NATIVE_VERIFY";
        return getMappings(context,scope);
        }catch(Exception e){throw new MappingFailure(stage);}
    }
    static synchronized void clear(Context context) throws Exception {
        if(!prefs(context).edit().remove(DATA).remove(IGNORED).putLong(CLEARED_AT,System.currentTimeMillis()).commit())throw new IllegalStateException();
        failureCount=0;
    }
}
