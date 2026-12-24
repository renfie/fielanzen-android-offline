// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
package de.fielanzen.offline;

import android.app.Notification;
import android.app.NotificationManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;
import android.os.Bundle;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import androidx.core.app.NotificationManagerCompat;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Opt-in capture. No scan of existing notifications, network or ledger writes. */
public class FieLanzenBankNoticeListener extends NotificationListenerService {
    private static volatile boolean connected=false;
    private static final ExecutorService WORK=Executors.newSingleThreadExecutor();
    static boolean connected(){return connected;}
    static boolean accessGranted(Context context){
        if(Build.VERSION.SDK_INT>=27){
            NotificationManager manager=context.getSystemService(NotificationManager.class);
            return manager!=null&&manager.isNotificationListenerAccessGranted(new ComponentName(context,FieLanzenBankNoticeListener.class));
        }
        return NotificationManagerCompat.getEnabledListenerPackages(context).contains(context.getPackageName());
    }
    @Override public void onListenerConnected(){super.onListenerConnected();connected=true;}
    @Override public void onListenerDisconnected(){connected=false;super.onListenerDisconnected();}
    @Override public void onDestroy(){connected=false;super.onDestroy();}
    private static String text(Bundle extras,String key){
        CharSequence value=extras.getCharSequence(key);return value==null?"":value.toString();
    }
    @Override public void onNotificationPosted(StatusBarNotification sbn){
        if(sbn==null||!connected||!accessGranted(this))return;
        try{
            String source=sbn.getPackageName();
            if(getPackageName().equals(source))return;
            BankNoticeProfiles.Profile profile=BankNoticeStore.profileByPackage(this,source);
            // Reject unrelated packages BEFORE accessing notification content.
            if(profile==null||!BankNoticeStore.enabled(this,profile.id))return;
            Notification notice=sbn.getNotification();
            if(notice==null||(notice.flags&Notification.FLAG_GROUP_SUMMARY)!=0)return;
            Bundle extras=notice.extras;if(extras==null)return;
            String title=text(extras,Notification.EXTRA_TITLE),compact=text(extras,Notification.EXTRA_TEXT),expanded=text(extras,Notification.EXTRA_BIG_TEXT);
            String body=expanded.isEmpty()?compact:expanded;
            if(BankNoticeRules.sensitive(title+"\n"+compact+"\n"+expanded))return;
            String key=sbn.getKey();long posted=sbn.getPostTime();
            Context context=getApplicationContext();
            WORK.execute(()->{
                try{
                    if(!accessGranted(context)||!BankNoticeStore.enabled(context,profile.id))return;
                    BankNoticeProfiles.Profile current=BankNoticeStore.profileByPackage(context,source);
                    if(current==null||!current.id.equals(profile.id))return;
                    BankNoticeRules.Result result=current.inspect(title,body);
                    if(result!=null)BankNoticeStore.add(context,false,current.id,source,key,posted,title,body,result);
                    else BankNoticeStore.countIgnored(context,current.id);
                }catch(Exception e){BankNoticeStore.failure();}
            });
        }catch(Exception e){BankNoticeStore.failure();}
    }
}
