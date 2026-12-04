package io.github.adjsky.jodi.plugins.localnotifications;

import android.content.Context;

enum ReminderAction {
    FIRE,
    COMPLETE,
    TAP;

    String value(Context context) {
        return context.getPackageName() + ".reminder." + name();
    }
}
