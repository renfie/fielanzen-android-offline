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

/** Opt-in test collector. No active-notification scan, network, or ledger access. */
public class FieLanzenBankNoticeListener extends NotificationListenerService {
    static final String FIXTURE_MARKER="de.fielanzen.offline.BANK_DIAGNOSIS_FIXTURE";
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
        String source=sbn.getPackageName();
        BankNoticeProfiles.Profile profile=BankNoticeProfiles.byPackage(source);
        boolean bank=profile!=null;
        // Reject unrelated packages BEFORE accessing notification content.
        if(!bank&&!getPackageName().equals(source))return;
        if(bank&&!BankNoticeStore.enabled(this,profile.id))return;
        Notification notice=sbn.getNotification();
        if(notice==null||(notice.flags&Notification.FLAG_GROUP_SUMMARY)!=0)return;
        if(!bank&&(Build.VERSION.SDK_INT<26||!BankNoticeRules.TEST_CHANNEL.equals(notice.getChannelId())))return;
        Bundle extras=notice.extras;
        if(extras==null)return;
        boolean test=!bank&&extras.getBoolean(FIXTURE_MARKER,false);
        if(!bank&&!test)return;
        final String providerId=test?"test":profile.id;
        final BankNoticeProfiles.Parser parser=test?BankNoticeRules::inspect:profile.parser;
        try{
            String title=text(extras,Notification.EXTRA_TITLE);
            String compact=text(extras,Notification.EXTRA_TEXT);
            String expanded=text(extras,Notification.EXTRA_BIG_TEXT);
            String body=expanded.isEmpty()?compact:expanded;
            if(BankNoticeRules.sensitive(title+"\n"+compact+"\n"+expanded)||parser.inspect(title,body)==null){
                if(bank)WORK.execute(()->BankNoticeStore.countIgnored(getApplicationContext(),providerId));
                return;
            }
            final String key=sbn.getKey();final long posted=sbn.getPostTime();
            final Context context=getApplicationContext();
            WORK.execute(()->{
                try{
                    if(!accessGranted(context)||(!test&&!BankNoticeStore.enabled(context,providerId)))return;
                    BankNoticeRules.Result result=parser.inspect(title,body);
                    if(result!=null)BankNoticeStore.add(context,test,providerId,source,key,posted,title,body,result);
                }catch(Exception e){BankNoticeStore.failure();}
            });
        }catch(Exception e){BankNoticeStore.failure();} // no sensitive data in logs
    }
}
