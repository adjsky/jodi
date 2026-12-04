package io.github.adjsky.jodi.plugins.localnotifications;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.util.Log;

public final class ReminderReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        PendingResult result = goAsync();
        ReminderService.WORKER.execute(() -> {
            try (ReminderStore store = new ReminderStore(context)) {
                ReminderService service = new ReminderService(context, store);
                if (ReminderAction.COMPLETE.value(context).equals(intent.getAction())) {
                    if (service.complete(intent.getIntExtra("notificationId", -1), intent.getStringExtra("scope"), System.currentTimeMillis())) {
                        LocalNotificationsPlugin.completionReceived();
                    }
                } else if (ReminderAction.FIRE.value(context).equals(intent.getAction())) {
                    service.rebuild();
                }
            } catch (Exception error) {
                Log.e(ReminderNotifier.TAG, "Could not process reminder", error);
            } finally {
                result.finish();
            }
        });
    }
}
