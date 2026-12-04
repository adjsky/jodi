package io.github.adjsky.jodi.plugins.localnotifications;

import android.app.AlarmManager;
import android.app.NotificationManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

public final class ReminderRestoreReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent.getAction();
        if (!Intent.ACTION_BOOT_COMPLETED.equals(action)
            && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)
            && !Intent.ACTION_TIME_CHANGED.equals(action)
            && !Intent.ACTION_TIMEZONE_CHANGED.equals(action)
            && !AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED.equals(action)
            && !NotificationManager.ACTION_APP_BLOCK_STATE_CHANGED.equals(action)) {
            return;
        }
        PendingResult result = goAsync();
        ReminderService.WORKER.execute(() -> {
            try (ReminderStore store = new ReminderStore(context)) {
                new ReminderService(context, store).rebuild();
            } catch (Exception error) {
                Log.e(ReminderNotifier.TAG, "Could not restore reminders", error);
            } finally {
                result.finish();
            }
        });
    }
}
