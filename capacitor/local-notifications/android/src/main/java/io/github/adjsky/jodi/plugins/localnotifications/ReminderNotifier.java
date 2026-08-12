package io.github.adjsky.jodi.plugins.localnotifications;

import android.annotation.SuppressLint;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.content.res.Configuration;
import android.net.Uri;
import android.os.Build;
import android.service.notification.StatusBarNotification;
import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

final class ReminderNotifier {
    static final String TAG = "jodi-reminder";
    static final String CHANNEL = "jodi-reminders";
    private final Context context;
    private final NotificationManager manager;

    ReminderNotifier(Context context) {
        this.context = context.getApplicationContext();
        this.manager = context.getSystemService(NotificationManager.class);
    }

    boolean enabled() {
        return NotificationManagerCompat.from(context).areNotificationsEnabled();
    }

    boolean show(JSONObject notification, int id, String scope, String locale) throws JSONException {
        if (!enabled()) {
            return false;
        }
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(new NotificationChannel(CHANNEL, context.getString(R.string.reminder_channel_name), NotificationManager.IMPORTANCE_HIGH));
        }
        Intent open = context.getPackageManager().getLaunchIntentForPackage(context.getPackageName());
        if (open == null) {
            throw new IllegalStateException("Application launch intent is unavailable");
        }
        open.setAction(ReminderAction.TAP.value(context))
            .setData(Uri.parse("jodi-reminder://tap/" + scope + "/" + id))
            .addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP)
            .putExtra("reminderId", notification.getString("entryId"))
            .putExtra("reminderKind", notification.getString("kind"))
            .putExtra("reminderOccursAt", notification.isNull("occursAt") ? null : notification.getString("occursAt"))
            .putExtra("reminderStartAt", notification.getLong("startAt"));
        PendingIntent openIntent = PendingIntent.getActivity(context, id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String body = CalendarFormatter.format(notification.getLong("startAt"), locale, notification.getString("timezone"));
        NotificationCompat.Builder builder = new NotificationCompat.Builder(context, CHANNEL)
            .setSmallIcon(notificationIcon())
            .setContentTitle(notification.getString("title"))
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setContentIntent(openIntent)
            .setOnlyAlertOnce(true)
            .setAutoCancel(true);
        if (notification.getString("kind").equals("todo")) {
            Intent complete = new Intent(context, ReminderReceiver.class)
                .setAction(ReminderAction.COMPLETE.value(context))
                .setData(Uri.parse("jodi-reminder://complete/" + scope + "/" + id))
                .putExtra("notificationId", id)
                .putExtra("scope", scope);
            PendingIntent completeIntent = PendingIntent.getBroadcast(context, id, complete, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            Configuration configuration = new Configuration(context.getResources().getConfiguration());
            configuration.setLocale(Locale.forLanguageTag(locale));
            String doneLabel = context.createConfigurationContext(configuration).getString(R.string.reminder_done);
            builder.addAction(0, doneLabel, completeIntent);
        }
        manager.notify(TAG, id, builder.build());
        return true;
    }

    List<Integer> activeIds() {
        List<Integer> result = new ArrayList<>();
        for (StatusBarNotification notification : manager.getActiveNotifications()) {
            if (TAG.equals(notification.getTag())) {
                result.add(notification.getId());
            }
        }
        return result;
    }

    void cancel(int id) {
        manager.cancel(TAG, id);
    }

    void clear() {
        for (int id : activeIds()) {
            cancel(id);
        }
    }

    @SuppressLint("DiscouragedApi")
    private int notificationIcon() {
        int icon = context.getResources().getIdentifier("ic_notification", "drawable", context.getPackageName());
        return icon == 0 ? android.R.drawable.ic_popup_reminder : icon;
    }
}
