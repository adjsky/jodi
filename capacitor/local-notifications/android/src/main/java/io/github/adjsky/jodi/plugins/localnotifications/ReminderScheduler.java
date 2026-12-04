package io.github.adjsky.jodi.plugins.localnotifications;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.os.Build;

final class ReminderScheduler {
    private final Context context;

    ReminderScheduler(Context context) {
        this.context = context.getApplicationContext();
    }

    void schedule(Long when) {
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        PendingIntent pending = alarmIntent();
        alarms.cancel(pending);
        if (when == null) {
            return;
        }
        if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()) {
            try {
                alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pending);
                return;
            } catch (SecurityException ignored) {
            }
        }
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, when, pending);
    }

    void cancel() {
        context.getSystemService(AlarmManager.class).cancel(alarmIntent());
    }

    private PendingIntent alarmIntent() {
        Intent intent = new Intent(context, ReminderReceiver.class).setAction(ReminderAction.FIRE.value(context));
        return PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
