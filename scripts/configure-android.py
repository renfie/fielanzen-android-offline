#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-2.0-only
# Copyright (C) 2026 René Fieler (RenFie)
#
# This program is free software under the GNU GPL v2.
# See LICENSE for the complete license text.

"""Idempotent native Android resource/configuration setup; no network calls."""
from pathlib import Path
import re, shutil, sys, json
import xml.etree.ElementTree as ET
root=Path(__file__).resolve().parent.parent
android=root/'android'
manifest=android/'app/src/main/AndroidManifest.xml'
res=android/'app/src/main/res'
app_gradle=android/'app/build.gradle'
if not manifest.exists() or not app_gradle.exists():
    sys.exit('Android-Quellen fehlen: zuerst npx cap add android ausführen.')

# Explicitly opt out of Android cloud/device transfers of private financial data.
xml=manifest.read_text()
application=re.search(r'<application\b[^>]*>',xml,re.S)
if not application:
    sys.exit('AndroidManifest.xml: application-Knoten fehlt.')
opening=application.group(0)
for key,value in [('allowBackup','false'),('fullBackupContent','@xml/backup_rules'),('dataExtractionRules','@xml/data_extraction_rules')]:
    attr=f'android:{key}'
    if re.search(r'\b'+re.escape(attr)+r'\s*=',opening):
        opening=re.sub(r'\b'+re.escape(attr)+r'\s*=\s*"[^"]*"',f'{attr}="{value}"',opening)
    else:
        opening=opening.replace('<application','<application '+f'{attr}="{value}"',1)
xml=xml[:application.start()]+opening+xml[application.end():]
manifest.write_text(xml)
ET.fromstring(xml)
(res/'xml').mkdir(parents=True,exist_ok=True)
(res/'xml'/'backup_rules.xml').write_text('''<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
    <exclude domain="root" path="." />
    <exclude domain="database" path="." />
    <exclude domain="file" path="." />
    <exclude domain="sharedpref" path="." />
</full-backup-content>
''')
(res/'xml'/'data_extraction_rules.xml').write_text('''<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
    <cloud-backup>
        <exclude domain="root" path="." />
        <exclude domain="database" path="." />
        <exclude domain="file" path="." />
        <exclude domain="sharedpref" path="." />
    </cloud-backup>
    <device-transfer>
        <exclude domain="root" path="." />
        <exclude domain="database" path="." />
        <exclude domain="file" path="." />
        <exclude domain="sharedpref" path="." />
    </device-transfer>
</data-extraction-rules>
''')
for f in (res/'xml'/'backup_rules.xml',res/'xml'/'data_extraction_rules.xml'):
    ET.parse(f)

# Keep package ID and monotonically increasing Android versionCode stable across releases.
version=json.loads((root/'package.json').read_text())['version']
# Keep historic 0.1.0-alpha.N APKs upgradeable: alpha.37 had code 36.
# Stable SemVer 0.X.Y starts at X*10000 + Y*100. Thus 0.2.0 = 20000,
# and all stable updates monotonically increase. No change to package/signing.
alpha=re.fullmatch(r'0\.1\.0-alpha\.(\d+)',version)
stable=re.fullmatch(r'(\d+)\.(\d+)\.(\d+)',version)
notification_test='--notification-test' in sys.argv[1:]
dev=re.fullmatch(r'0\.2\.14-dev\.([1-9][0-9]?)',version)
if notification_test != bool(dev):
    sys.exit('Benachrichtigungs-Test-APK verlangt --notification-test und 0.2.14-dev.N.')
if dev:
    # Fit strictly between the last public version (21300) and 0.2.14 (21400).
    version_code=21300+int(dev.group(1))
elif alpha:
    version_code=int(alpha.group(1))-1
elif stable:
    major,minor,patch=map(int,stable.groups())
    if major>20 or minor>99 or patch>99:
        sys.exit('SemVer außerhalb unterstützter VersionCode-Bereiche.')
    version_code=major*1000000+minor*10000+patch*100
else:
    sys.exit('Ungültige Versionskennung: erwartet SemVer oder historische 0.1.0-alpha.N.')
bank_notifications=notification_test or (stable is not None and version_code>=21400)
if not 36 < version_code <= 2100000000:
    sys.exit('versionCode muss über Alpha 37 liegen und im Android-Bereich bleiben.')
gradle=app_gradle.read_text()
new,amount=re.subn(r'\bversionCode\s*=?\s*\d+', f'versionCode {version_code}',gradle,count=1)
if not amount:sys.exit('app/build.gradle: versionCode nicht gefunden.')
new,amount=re.subn(r'\bversionName\s*=?\s*[\"\'][^\"\']+[\"\']',f'versionName "{version}"',new,count=1)
if not amount:sys.exit('app/build.gradle: versionName nicht gefunden.')
app_gradle.write_text(new)

# Install exact original wolf artwork, already pre-generated into density-specific PNGs.
source=root/'assets/android-res'
if not source.exists():sys.exit('Android-Icon-Dateien fehlen.')
for f in source.rglob('*'):
    if not f.is_file():continue
    dest=res/f.relative_to(source)
    dest.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy2(f,dest)
# Install the SAF folder picker and Android WorkManager background backup integration.
source_native=root/'native/de/fielanzen/offline'
target_native=android/'app/src/main/java/de/fielanzen/offline'
target_native.mkdir(parents=True,exist_ok=True)
for source_file in source_native.glob('*.java'):
    if source_file.name.startswith(('BankNotice','FieLanzenBankNotice')) and not bank_notifications:
        continue
    shutil.copy2(source_file,target_native/source_file.name)
(target_native/'MainActivity.java').write_text('''// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

package de.fielanzen.offline;

import android.os.Bundle;
import android.graphics.Color;
import android.content.res.Configuration;
import android.os.Build;
import android.view.Window;
import android.view.WindowManager;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    // Match the web header and bottom navigation in both color schemes.
    private static final int DARK_CHROME = 0xff242e37;
    private static final String APPEARANCE_PREFS = "fielanzen_native_appearance";
    private String systemBarTheme = "system";
    private boolean systemBarsDark;

    private static boolean systemDark(Configuration config) {
        return (config.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES;
    }

    @Override public void onCreate(Bundle savedInstanceState) {
        // Only a cached appearance preference, never finance data. In system mode
        // use the current OS setting, not a stale dark/light value from yesterday.
        systemBarTheme = getSharedPreferences(APPEARANCE_PREFS, MODE_PRIVATE).getString("theme", "system");
        if (!"light".equals(systemBarTheme) && !"dark".equals(systemBarTheme)) systemBarTheme = "system";
        systemBarsDark = "dark".equals(systemBarTheme)
                || ("system".equals(systemBarTheme) && systemDark(getResources().getConfiguration()));
        // Apply the persisted screenshot policy BEFORE the WebView can display
        // finance data. Existing app-lock installations retain their old default.
        if (!FieLanzenAppLockPlugin.screenshotsAllowed(this)) {
            getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        }
        // Recents previews remain private even when the unlocked user opts into
        // screenshots (Android 13+). On older Android, app-lock wins by default.
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.TIRAMISU) {
            setRecentsScreenshotEnabled(false);
        }
        registerPlugin(FieLanzenAutoBackupPlugin.class);
        registerPlugin(FieLanzenSecureSessionPlugin.class);
        registerPlugin(FieLanzenAppLockPlugin.class);
        registerPlugin(FieLanzenMtlsHttpPlugin.class);
        registerPlugin(FieLanzenSystemBarsPlugin.class);
        // Android 15/16 force edge-to-edge. We own all insets in ONE place:
        // the content root, never both the WebView and CSS/Capacitor.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        super.onCreate(savedInstanceState);
        final View contentRoot = getWindow().getDecorView().findViewById(android.R.id.content);
        ViewCompat.setOnApplyWindowInsetsListener(contentRoot, (view, windowInsets) -> {
            // Status bar, camera/display cutout, 3-button/gesture navigation.
            Insets system = windowInsets.getInsets(
                WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            // The WebView and its fixed bottom navigation must also move ABOVE
            // the on-screen keyboard, including Android's edge-to-edge IME mode.
            Insets keyboard = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            int bottom = windowInsets.isVisible(WindowInsetsCompat.Type.ime())
                ? Math.max(system.bottom, keyboard.bottom) : system.bottom;
            if (view.getPaddingLeft() != system.left || view.getPaddingTop() != system.top ||
                view.getPaddingRight() != system.right || view.getPaddingBottom() != bottom) {
                view.setPadding(system.left, system.top, system.right, bottom);
            }
            return windowInsets;
        });
        restoreSystemBars();
        // Capacitor initializes SystemBars by posting work to the main thread.
        // Reapply our current theme after that initialization, then request insets.
        contentRoot.post(() -> {
            restoreSystemBars();
            ViewCompat.requestApplyInsets(contentRoot);
        });
    }

    // Only the app's appearance setting is accepted through this native bridge.
    // Called on the UI thread after the same effective theme is applied to HTML.
    void setSystemBarTheme(String theme, boolean dark) {
        if (!theme.equals(systemBarTheme)) {
            getSharedPreferences(APPEARANCE_PREFS, MODE_PRIVATE).edit().putString("theme", theme).apply();
        }
        systemBarTheme = theme;
        systemBarsDark = "dark".equals(theme) || ("system".equals(theme) && dark);
        restoreSystemBars();
    }

    private void restoreSystemBars() {
        Window window = getWindow();
        int background = systemBarsDark ? DARK_CHROME : Color.WHITE;
        // Android 15+ draws transparent status bars over the native root.
        // Keep this opaque backing surface synchronized with the web theme.
        View root = window.getDecorView().findViewById(android.R.id.content);
        if (root != null) root.setBackgroundColor(background);
        window.clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN);
        if (Build.VERSION.SDK_INT < 35) {
            // Before enforced edge-to-edge, system bars can own their colors.
            window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
            window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS
                    | WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION);
            window.setStatusBarColor(background);
            // Android 7 cannot display dark navigation icons.
            window.setNavigationBarColor(Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                    ? background : Color.BLACK);
        }
        WindowInsetsControllerCompat bars =
            WindowCompat.getInsetsController(window, window.getDecorView());
        // Light background -> dark symbols; dark background -> light symbols.
        bars.setAppearanceLightStatusBars(!systemBarsDark);
        bars.setAppearanceLightNavigationBars(!systemBarsDark && Build.VERSION.SDK_INT >= Build.VERSION_CODES.O);
        bars.show(WindowInsetsCompat.Type.statusBars());
    }

    @Override public void onConfigurationChanged(Configuration newConfig) {
        // Capacitor reapplies its own system-bar style in super; restore ours after it.
        super.onConfigurationChanged(newConfig);
        if ("system".equals(systemBarTheme)) systemBarsDark = systemDark(newConfig);
        restoreSystemBars();
    }

    @Override public void onResume() {
        super.onResume();
        restoreSystemBars();
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) restoreSystemBars();
    }
}
''')
if bank_notifications:
    # The explicit test flag or stable 0.2.14+ registers the capability.
    activity=target_native/'MainActivity.java'
    activity.write_text(activity.read_text().replace(
        'registerPlugin(FieLanzenMtlsHttpPlugin.class);',
        'registerPlugin(FieLanzenMtlsHttpPlugin.class);\n        registerPlugin(FieLanzenBankNoticePlugin.class);'))
    xml=manifest.read_text()
    # Query only launcher activities for the explicit local bank app picker.
    if 'android.intent.category.LAUNCHER' not in xml.split('<application')[0]:
        launcher='<intent><action android:name="android.intent.action.MAIN"/><category android:name="android.intent.category.LAUNCHER"/></intent>'
        if '</queries>' in xml:
            xml=xml.replace('</queries>',launcher+'</queries>',1)
        else:
            xml=xml.replace('<application','<queries>'+launcher+'</queries>\n    <application',1)
    if 'FieLanzenBankNoticeListener' not in xml:
        service='''        <service android:name=".FieLanzenBankNoticeListener"
            android:label="FieLanzen Offline – Bankbenachrichtigungen"
            android:exported="false"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
'''
        xml=xml.replace('</application>',service+'    </application>')
    ET.fromstring(xml)
    manifest.write_text(xml)
app_gradle=app_gradle.read_text()
for dependency in ['androidx.work:work-runtime:2.10.5','androidx.documentfile:documentfile:1.0.1','androidx.biometric:biometric:1.1.0']:
    if dependency not in app_gradle:
        marker='dependencies {'
        if marker not in app_gradle: sys.exit('Android Gradle: dependencies-Block fehlt.')
        app_gradle=app_gradle.replace(marker,marker+f"\n    implementation '{dependency}'",1)
(root/'android/app/build.gradle').write_text(app_gradle)
print(f'Android-Konfiguration fertig: Wolf-Icon, WorkManager/SAF-Sicherung, Backup-Cloud-Sperre, Version {version}, Code {version_code}.')
