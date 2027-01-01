// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2027 René Fieler (RenFie)
// See LICENSE for the complete license text.
package de.fielanzen.offline;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Synchronizes native Android system chrome with the chosen app appearance. */
@CapacitorPlugin(name = "FieLanzenSystemBars")
public class FieLanzenSystemBarsPlugin extends Plugin {
    @PluginMethod
    public void setTheme(PluginCall call) {
        String theme = call.getString("theme");
        Boolean dark = call.getBoolean("dark");
        if (dark == null || !("system".equals(theme) || "light".equals(theme) || "dark".equals(theme))) {
            call.reject("Invalid appearance setting");
            return;
        }
        if (!(getActivity() instanceof MainActivity)) {
            call.reject("Main activity unavailable");
            return;
        }
        MainActivity activity = (MainActivity) getActivity();
        activity.runOnUiThread(() -> {
            activity.setSystemBarTheme(theme, dark);
            call.resolve();
        });
    }
}
