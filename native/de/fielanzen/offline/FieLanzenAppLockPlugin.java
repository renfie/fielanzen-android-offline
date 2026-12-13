// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
//
// This program is free software under the GNU GPL v2.
// See LICENSE for the complete license text.

package de.fielanzen.offline;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Build;
import android.view.WindowManager;
import androidx.annotation.NonNull;
import androidx.biometric.BiometricManager;
import androidx.biometric.BiometricPrompt;
import androidx.core.content.ContextCompat;
import androidx.fragment.app.FragmentActivity;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** System-owned Android fingerprint / device-credential gate. Not a WebView PIN.
 * The enable flag is native, and the WebView must not load finance data before unlock.
 * This protects access to the app UI, not exported cleartext backups. */
@CapacitorPlugin(name = "FieLanzenAppLock")
public class FieLanzenAppLockPlugin extends Plugin {
    public static final String PREFS = "FieLanzenAppLock";
    public static final String ENABLED = "enabled";
    public static final String SCREENSHOTS_ALLOWED = "screenshots_allowed";
    private static final String TIMEOUT_SECONDS = "timeout_seconds";
    private static final int DEFAULT_TIMEOUT_SECONDS = 120;
    private boolean promptOpen = false;

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences(PREFS, Context.MODE_PRIVATE);
    }
    private boolean enabled() { return prefs().getBoolean(ENABLED, false); }
    // Preserve the effective 0.2.2 policy for upgraded installs:
    // app-lock ON -> screenshots blocked; app-lock OFF -> screenshots allowed.
    // Once explicitly chosen, the preference overrides the app-lock default.
    public static boolean screenshotsAllowed(Context context) {
        SharedPreferences current = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        return current.getBoolean(SCREENSHOTS_ALLOWED, !current.getBoolean(ENABLED, false));
    }
    private static boolean validTimeout(int seconds) {
        return seconds == 0 || seconds == 30 || seconds == 60 || seconds == 120 ||
                seconds == 300 || seconds == 600 || seconds == 900;
    }
    private int timeoutSeconds() {
        int seconds = prefs().getInt(TIMEOUT_SECONDS, DEFAULT_TIMEOUT_SECONDS);
        return validTimeout(seconds) ? seconds : 0;
    }
    @PluginMethod public void setTimeoutSeconds(PluginCall call) {
        Integer seconds = call.getInt("seconds");
        if (seconds == null || !validTimeout(seconds)) {
            call.reject("Ungültige Sperrzeit.");return;
        }
        if (!prefs().edit().putInt(TIMEOUT_SECONDS, seconds).commit()) {
            call.reject("Sperrzeit konnte nicht gespeichert werden.");return;
        }
        call.resolve(status());
    }
    private JSObject status() {
        JSObject ret = new JSObject();
        ret.put("enabled", enabled());
        ret.put("timeoutSeconds", timeoutSeconds());
        ret.put("screenshotsAllowed", screenshotsAllowed(getContext()));
        return ret;
    }
    private void updatePrivateWindow() {
        getActivity().runOnUiThread(() -> {
            if (screenshotsAllowed(getContext()))
                getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            else
                getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
            // Never place readable finance screens in the recent-apps preview
            // on Android 13+, even if an unlocked user allows screenshots.
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU)
                getActivity().setRecentsScreenshotEnabled(false);
        });
    }
    @PluginMethod public void getStatus(PluginCall call) {
        updatePrivateWindow(); call.resolve(status());
    }
    @PluginMethod public void setScreenshotsAllowed(PluginCall call) {
        Boolean allowed = call.getBoolean("allowed");
        if (allowed == null) {call.reject("Screenshots: Einstellung fehlt.");return;}
        // Older Android versions cannot protect the recents preview separately.
        if (allowed && enabled() && Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) {
            call.reject("Mit aktiver App-Sperre können Screenshots erst ab Android 13 zugelassen werden.");
            return;
        }
        if (!prefs().edit().putBoolean(SCREENSHOTS_ALLOWED, allowed).commit()) {
            call.reject("Die Screenshot-Einstellung konnte nicht gespeichert werden.");return;
        }
        updatePrivateWindow();
        call.resolve(status());
    }
    @PluginMethod public void authenticate(PluginCall call) {
        if (!enabled()) { JSObject ret = new JSObject(); ret.put("authenticated", true); call.resolve(ret); return; }
        verify(call, () -> {JSObject ret = new JSObject();ret.put("authenticated", true);call.resolve(ret);});
    }
    @PluginMethod public void setEnabled(PluginCall call) {
        Boolean newEnabled = call.getBoolean("enabled");
        if (newEnabled == null) { call.reject("App-Sperre: Einstellung fehlt."); return; }
        if (newEnabled == enabled()) { call.resolve(status()); return; }
        verify(call, () -> {
            if (!prefs().edit().putBoolean(ENABLED, newEnabled).commit()) {
                call.reject("Die Android-Sperre konnte nicht gespeichert werden."); return;
            }
            updatePrivateWindow();
            call.resolve(status());
        });
    }
    private synchronized boolean beginPrompt() {
        if (promptOpen) return false;
        promptOpen = true;return true;
    }
    private synchronized void endPrompt() { promptOpen = false; }
    private void verify(PluginCall call, Runnable afterSuccess) {
        final boolean english = "en".equals(call.getString("language"));
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            call.reject(english ? "App lock requires Android 11 or later." : "Diese App-Sperre benötigt Android 11 oder neuer.");return;
        }
        final int authenticators = BiometricManager.Authenticators.BIOMETRIC_STRONG |
                BiometricManager.Authenticators.DEVICE_CREDENTIAL;
        int readiness = BiometricManager.from(getContext()).canAuthenticate(authenticators);
        if (readiness != BiometricManager.BIOMETRIC_SUCCESS) {
            call.reject(english ? "No secure Android screen lock available. Configure fingerprint or device PIN first." : "Keine sichere Android-Displaysperre verfügbar. Fingerabdruck oder Geräte-PIN zuerst unter Android einrichten.");return;
        }
        if (!beginPrompt()) {call.reject(english ? "Android authentication is already in progress." : "Android-Entsperrung läuft bereits.");return;}
        getActivity().runOnUiThread(() -> {
            try {
                FragmentActivity activity = (FragmentActivity)getActivity();
                BiometricPrompt prompt = new BiometricPrompt(activity,
                    ContextCompat.getMainExecutor(activity), new BiometricPrompt.AuthenticationCallback() {
                    @Override public void onAuthenticationSucceeded(@NonNull BiometricPrompt.AuthenticationResult result) {
                        endPrompt();afterSuccess.run();
                    }
                    @Override public void onAuthenticationError(int code, @NonNull CharSequence error) {
                        endPrompt();call.reject((english ? "Authentication canceled or failed: " : "Entsperrung abgebrochen oder fehlgeschlagen: ") + error);
                    }
                    @Override public void onAuthenticationFailed() {
                        // Android keeps the system prompt open for another fingerprint try.
                    }
                });
                BiometricPrompt.PromptInfo info = new BiometricPrompt.PromptInfo.Builder()
                    .setTitle(english ? "Unlock FieLanzen" : "FieLanzen entsperren")
                    .setSubtitle(english ? "Fingerprint or Android device PIN" : "Fingerabdruck oder Android-Geräte-PIN")
                    .setAllowedAuthenticators(authenticators).build();
                prompt.authenticate(info);
            } catch (Exception ex) {
                endPrompt();call.reject((english ? "Android authentication dialog could not open: " : "Android-Entsperrdialog konnte nicht geöffnet werden: ") + ex.getMessage());
            }
        });
    }
}
