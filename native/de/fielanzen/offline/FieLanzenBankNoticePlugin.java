// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
package de.fielanzen.offline;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.content.Intent;
import android.os.Build;
import android.os.Bundle;
import android.provider.Settings;
import androidx.core.app.NotificationCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.PermissionState;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.concurrent.atomic.AtomicInteger;

/** Test-only bridge. There is deliberately no method to write a booking. */
@CapacitorPlugin(name="FieLanzenBankNotice",permissions={
    @Permission(alias="postNotifications",strings={Manifest.permission.POST_NOTIFICATIONS})
})
public class FieLanzenBankNoticePlugin extends Plugin {
    private static final AtomicInteger NEXT_ID=new AtomicInteger((int)(System.currentTimeMillis()&0x3fffffff));
    private void fail(PluginCall call){call.reject("Bank diagnosis operation failed.");}
    private JSObject status() throws Exception {
        JSObject ret=new JSObject();
        boolean access=FieLanzenBankNoticeListener.accessGranted(getContext());
        ret.put("accessGranted",access);
        ret.put("connected",access&&FieLanzenBankNoticeListener.connected());
        NotificationManager manager=getContext().getSystemService(NotificationManager.class);
        ret.put("canPost",manager!=null&&manager.areNotificationsEnabled());
        JSONArray profiles=new JSONArray();
        for(BankNoticeProfiles.Profile profile:BankNoticeProfiles.ALL){
            JSONObject row=new JSONObject();
            row.put("id",profile.id);row.put("name",profile.name);
            row.put("packageName",profile.packageName);row.put("formatVerified",profile.formatVerified);
            row.put("enabled",BankNoticeStore.enabled(getContext(),profile.id));
            profiles.put(row);
        }
        ret.put("profiles",profiles);
        ret.put("ignored",BankNoticeStore.ignored(getContext()));ret.put("failures",BankNoticeStore.failures());
        try{ret.put("rows",BankNoticeStore.visibleRows(getContext()));ret.put("storageError",false);}
        catch(Exception e){ret.put("rows",new JSONArray());ret.put("storageError",true);}
        return ret;
    }
    @PluginMethod public void getStatus(PluginCall call){
        try{call.resolve(status());}catch(Exception e){fail(call);}
    }
    @PluginMethod public void openAccessSettings(PluginCall call){
        try{getActivity().startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS));call.resolve();}
        catch(Exception e){fail(call);}
    }
    @PluginMethod public void setProfileEnabled(PluginCall call){
        String id=call.getString("id","");
        Boolean enabled=call.getBoolean("enabled");
        if(enabled==null||BankNoticeProfiles.byId(id)==null){fail(call);return;}
        try{BankNoticeStore.setEnabled(getContext(),id,enabled);call.resolve(status());}
        catch(Exception e){fail(call);}
    }
    @PluginMethod public void clear(PluginCall call){
        try{BankNoticeStore.clear(getContext());call.resolve(status());}catch(Exception e){fail(call);}
    }
    @PluginMethod public void getMappings(PluginCall call){
        try{call.resolve(new JSObject(BankNoticeStore.getMappings(getContext(),call.getString("scope","")).toString()));}
        catch(Exception e){fail(call);}
    }
    @PluginMethod public void putMappings(PluginCall call){
        try{call.resolve(new JSObject(BankNoticeStore.putMappings(getContext(),call.getString("scope",""),
            call.getInt("expectedRevision",-1),call.getString("json","")).toString()));}
        catch(Exception e){fail(call);}
    }
    @PluginMethod public void clearAllMappings(PluginCall call){
        try{BankNoticeStore.clearAllMappings(getContext());call.resolve();}
        catch(Exception e){fail(call);}
    }
    @PluginMethod public void reviewSuggestion(PluginCall call){
        try{
            BankNoticeStore.review(getContext(),call.getString("id",""),call.getString("decision",""),
                Boolean.TRUE.equals(call.getBoolean("acknowledgeDuplicate",false)));
            call.resolve(status());
        }catch(Exception e){fail(call);}
    }
    @PluginMethod public void reviewAndRemember(PluginCall call){
        try{
            call.resolve(new JSObject(BankNoticeStore.reviewAndRemember(getContext(),call.getString("id",""),
                call.getString("scope",""),call.getInt("expectedRevision",-1),call.getString("ruleJson","")).toString()));
        }catch(BankNoticeStore.MappingFailure e){call.reject("Mapping operation failed.",e.code);}
        catch(Exception e){call.reject("Mapping operation failed.","MAP_BRIDGE");}
    }
    @PluginMethod public void simulate(PluginCall call){
        try{
            String type=call.getString("type","");
            BankNoticeRules.Fixture fixture=BankNoticeRules.fixture(type);
            BankNoticeRules.Result result=BankNoticeRules.inspect(fixture.title,fixture.text);
            if(result==null)throw new IllegalStateException();
            JSObject response=new JSObject(BankNoticeStore.resultJson(result).toString());
            response.put("test",true);response.put("providerId","test");
            boolean duplicate="duplicate".equals(type);
            // Exercise the same identity and content logic as the live collector,
            // but do not write even a diagnostic entry for the in-app simulation.
            String content=BankNoticeRules.contentFingerprint("test",fixture.title,fixture.text);
            long now=System.currentTimeMillis();
            String first=BankNoticeRules.eventFingerprint("test","sample",now,content);
            String second=BankNoticeRules.eventFingerprint("test","sample",now,content);
            response.put("repeatCount",duplicate&&first.equals(second)?1:0);
            response.put("possibleDuplicate",duplicate&&BankNoticeRules.possibleDuplicate(content,content,now,now));
            response.put("postedAt",now);response.put("receivedAt",now);call.resolve(response);
        }catch(Exception e){fail(call);}
    }
    @PluginMethod public void postFixture(PluginCall call){
        if(!FieLanzenBankNoticeListener.accessGranted(getContext())||!FieLanzenBankNoticeListener.connected()){
            call.reject("Notification access is not connected.");return;
        }
        if(Build.VERSION.SDK_INT>=33&&getPermissionState("postNotifications")!=PermissionState.GRANTED){
            requestPermissionForAlias("postNotifications",call,"afterPostPermission");return;
        }
        post(call);
    }
    @PermissionCallback private void afterPostPermission(PluginCall call){
        if(getPermissionState("postNotifications")==PermissionState.GRANTED)post(call);
        else call.reject("Notification permission was not granted.");
    }
    private void post(PluginCall call){
        try{
            if(Build.VERSION.SDK_INT<26||!FieLanzenBankNoticeListener.accessGranted(getContext())||!FieLanzenBankNoticeListener.connected())
                throw new IllegalStateException();
            String type=call.getString("type","");
            BankNoticeRules.Fixture fixture=BankNoticeRules.fixture(type);
            NotificationManager manager=getContext().getSystemService(NotificationManager.class);
            if(manager==null||!manager.areNotificationsEnabled())throw new IllegalStateException();
            NotificationChannel channel=new NotificationChannel(BankNoticeRules.TEST_CHANNEL,"FieLanzen – Testmeldungen",NotificationManager.IMPORTANCE_HIGH);
            manager.createNotificationChannel(channel);
            if(manager.getNotificationChannel(BankNoticeRules.TEST_CHANNEL).getImportance()==NotificationManager.IMPORTANCE_NONE)
                throw new IllegalStateException();
            Bundle marker=new Bundle();marker.putBoolean(FieLanzenBankNoticeListener.FIXTURE_MARKER,true);
            NotificationCompat.Builder builder=new NotificationCompat.Builder(getContext(),BankNoticeRules.TEST_CHANNEL)
                .setSmallIcon(android.R.drawable.ic_dialog_info).setContentTitle(fixture.title).setContentText(fixture.text)
                .setStyle(new NotificationCompat.BigTextStyle().bigText(fixture.text)).addExtras(marker)
                .setVisibility(NotificationCompat.VISIBILITY_SECRET).setAutoCancel(true).setTimeoutAfter(120000);
            manager.notify(NEXT_ID.incrementAndGet(),builder.build());
            if("duplicate".equals(type))manager.notify(NEXT_ID.incrementAndGet(),builder.build());
            call.resolve();
        }catch(Exception e){fail(call);}
    }
}
