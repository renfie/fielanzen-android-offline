// SPDX-License-Identifier: GPL-2.0-only
// Copyright (C) 2026 René Fieler (RenFie)
// See LICENSE for the complete license text.
package de.fielanzen.offline;

import java.util.List;

/** Explicit provider allowlist. Add a verified package and a reviewed parser
 * for each new bank; never infer trust from a notification's visible title. */
final class BankNoticeProfiles {
    interface Parser { BankNoticeRules.Result inspect(String title,String text); }
    static final class Profile {
        final String id,name,packageName;
        final Parser parser;
        final boolean formatVerified;
        Profile(String id,String name,String packageName,boolean formatVerified,Parser parser){
            this.id=id;this.name=name;this.packageName=packageName;this.formatVerified=formatVerified;this.parser=parser;
        }
    }
    // Provisional rules until we have a real comdirect transaction notification.
    // More banks may use different formats and currencies and need their own parser.
    static final List<Profile> ALL=java.util.Collections.singletonList(
        new Profile("comdirect","comdirect","de.comdirect.app",false,BankNoticeRules::inspect)
    );
    static Profile byPackage(String value){
        for(Profile profile:ALL)if(profile.packageName.equals(value))return profile;
        return null;
    }
    static Profile byId(String value){
        for(Profile profile:ALL)if(profile.id.equals(value))return profile;
        return null;
    }
}
