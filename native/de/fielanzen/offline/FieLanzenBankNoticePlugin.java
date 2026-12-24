// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
package de.fielanzen.offline;

import android.content.Intent;
import android.content.pm.ResolveInfo;
import android.content.pm.PackageManager;
import android.provider.Settings;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONArray;
import org.json.JSONObject;

/** Local encrypted profile and proposal bridge; never directly writes finance records. */
@CapacitorPlugin(name="FieLanzenBankNotice")
public class FieLanzenBankNoticePlugin extends Plugin {
    @Override public void load(){
        try{BankNoticeStore.cleanupTests(getContext());}catch(Exception e){BankNoticeStore.failure();}
    }
    private void fail(PluginCall call,String code){call.reject("Bank notification operation failed.",code);}
    private JSObject status() throws Exception {
        BankNoticeStore.cleanupTests(getContext());
        JSObject ret=new JSObject();boolean access=FieLanzenBankNoticeListener.accessGranted(getContext());
        ret.put("accessGranted",access);ret.put("connected",access&&FieLanzenBankNoticeListener.connected());
        JSONArray profiles=new JSONArray();
        for(BankNoticeProfiles.Profile profile:BankNoticeStore.profiles(getContext())){
            JSONObject row=BankNoticeStore.profileJson(profile);
            row.put("enabled",BankNoticeStore.enabled(getContext(),profile.id));profiles.put(row);
        }
        ret.put("profiles",profiles);ret.put("ignored",BankNoticeStore.ignored(getContext()));ret.put("failures",BankNoticeStore.failures());
        try{ret.put("rows",BankNoticeStore.visibleRows(getContext()));ret.put("storageError",false);}
        catch(Exception e){ret.put("rows",new JSONArray());ret.put("storageError",true);}
        return ret;
    }
    @PluginMethod public void getStatus(PluginCall call){try{call.resolve(status());}catch(Exception e){fail(call,"BANK_STATUS");}}
    @PluginMethod public void openAccessSettings(PluginCall call){try{getActivity().startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));call.resolve();}catch(Exception e){fail(call,"BANK_ACCESS");}}
    @PluginMethod public void listApps(PluginCall call){
        try{
            PackageManager pm=getContext().getPackageManager();
            Intent intent=new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
            java.util.TreeMap<String,String> apps=new java.util.TreeMap<>();
            for(ResolveInfo info:pm.queryIntentActivities(intent,0)){
                String pkg=info.activityInfo.packageName;
                if(!getContext().getPackageName().equals(pkg)&&BankNoticeProfiles.validPackage(pkg))apps.put(pkg,info.loadLabel(pm).toString());
            }
            JSONArray items=new JSONArray();for(java.util.Map.Entry<String,String> entry:apps.entrySet())items.put(new JSONObject().put("packageName",entry.getKey()).put("name",entry.getValue()));
            JSObject result=new JSObject();result.put("apps",items);call.resolve(result);
        }catch(Exception e){fail(call,"BANK_APPS");}
    }
    @PluginMethod public void saveProfile(PluginCall call){try{BankNoticeStore.saveProfile(getContext(),call.getString("json",""));call.resolve(status());}catch(Exception e){fail(call,"BANK_PROFILE");}}
    @PluginMethod public void removeProfile(PluginCall call){try{BankNoticeStore.removeProfile(getContext(),call.getString("id",""));call.resolve(status());}catch(Exception e){fail(call,"BANK_PROFILE_DELETE");}}
    @PluginMethod public void previewProfile(PluginCall call){
        try{
            BankNoticeProfiles.Profile p=BankNoticeStore.parseProfile(new JSONObject(call.getString("json","")));
            BankNoticeRules.Result result=p.inspect(call.getString("title",""),call.getString("text",""));
            JSObject ret=new JSObject();ret.put("matched",result!=null);
            if(result!=null){JSONObject row=BankNoticeStore.resultJson(result);ret.put("result",row);}
            call.resolve(ret);
        }catch(Exception e){fail(call,"BANK_PROFILE_PREVIEW");}
    }
    @PluginMethod public void setProfileEnabled(PluginCall call){
        try{Boolean enabled=call.getBoolean("enabled");if(enabled==null)throw new IllegalArgumentException();BankNoticeStore.setEnabled(getContext(),call.getString("id",""),enabled);call.resolve(status());}
        catch(Exception e){fail(call,"BANK_ENABLE");}
    }
    @PluginMethod public void clear(PluginCall call){try{BankNoticeStore.clearReviewed(getContext());call.resolve(status());}catch(Exception e){fail(call,"BANK_CLEAR");}}
    @PluginMethod public void getMappings(PluginCall call){
        try{call.resolve(new JSObject(BankNoticeStore.getMappings(getContext(),call.getString("scope","")).toString()));}
        catch(Exception e){fail(call,"MAP_READ");}
    }
    @PluginMethod public void putMappings(PluginCall call){
        try{call.resolve(new JSObject(BankNoticeStore.putMappings(getContext(),call.getString("scope",""),call.getInt("expectedRevision",-1),call.getString("json","")).toString()));}
        catch(Exception e){fail(call,"MAP_SAVE");}
    }
    @PluginMethod public void clearAllMappings(PluginCall call){try{BankNoticeStore.clearAllMappings(getContext());call.resolve();}catch(Exception e){fail(call,"MAP_CLEAR");}}
    @PluginMethod public void reviewSuggestion(PluginCall call){
        try{if(!"dismissed".equals(call.getString("decision","")))throw new IllegalArgumentException();
            BankNoticeStore.review(getContext(),call.getString("id",""),"dismissed",false);call.resolve(status());}
        catch(Exception e){fail(call,"BANK_DISMISS");}
    }
    @PluginMethod public void beginBooking(PluginCall call){
        try{BankNoticeStore.beginBooking(getContext(),call.getString("id",""),call.getString("scope",""),Boolean.TRUE.equals(call.getBoolean("acknowledgeDuplicate",false)));call.resolve();}
        catch(Exception e){fail(call,"BANK_BEGIN");}
    }
    @PluginMethod public void finishBooking(PluginCall call){
        try{BankNoticeStore.finishBooking(getContext(),call.getString("id",""),call.getString("scope",""),call.getString("decision",""));call.resolve();}
        catch(Exception e){fail(call,"BANK_FINISH");}
    }
}
