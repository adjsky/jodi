package io.github.adjsky.jodi.plugins.localnotifications;

import android.content.Context;
import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.LongSupplier;
import org.json.JSONObject;

final class ReminderService {
    static final ExecutorService WORKER = Executors.newSingleThreadExecutor();
    private final ReminderStore store;
    private final ReminderScheduler scheduler;
    private final ReminderNotifier notifier;
    private final LongSupplier clock;

    ReminderService(Context context, ReminderStore store) {
        this(context, store, System::currentTimeMillis);
    }

    ReminderService(Context context, ReminderStore store, LongSupplier clock) {
        this.store = store;
        this.scheduler = new ReminderScheduler(context);
        this.notifier = new ReminderNotifier(context);
        this.clock = clock;
    }

    void register(JSONObject reminder) throws Exception {
        ReminderEngine.next(reminder, Collections.emptySet(), Collections.emptySet(), clock.getAsLong());
        store.register(reminder);
        refreshNotifications();
        rebuild();
    }

    void remove(String id, String kind) throws Exception {
        store.remove(id, kind);
        refreshNotifications();
        rebuild();
    }

    void rebuild() throws Exception {
        if (store.paused()) {
            scheduler.cancel();
            notifier.clear();
            return;
        }

        long now = clock.getAsLong();
        List<JSONObject> scheduled = store.next();
        long after = scheduled.isEmpty() ? now : Math.min(now, scheduled.get(0).getLong("when") - 1);
        List<JSONObject> reminders = store.reminders();
        Set<String> completed = store.completedKeys();
        Set<String> delivered = store.deliveredKeys();
        List<JSONObject> batch = ReminderPlanner.nextBatch(reminders, completed, delivered, after);
        while (!batch.isEmpty() && batch.get(0).getLong("when") <= now) {
            for (JSONObject notification : batch) {
                if (notifier.enabled() && notifier.show(notification, store.notificationId(notification), store.scope(), store.locale())) {
                    store.markDelivered(notification, now);
                    delivered.add(ReminderEngine.deliveryKey(notification));
                }
            }
            after = batch.get(0).getLong("when");
            batch = ReminderPlanner.nextBatch(reminders, completed, delivered, after);
        }
        store.next(batch);
        scheduler.schedule(batch.isEmpty() || !notifier.enabled() ? null : batch.get(0).getLong("when"));
    }

    boolean complete(int notificationId, String scope, long completedAt) throws Exception {
        if (store.paused() || scope == null || !scope.equals(store.scope())) {
            return false;
        }
        JSONObject notification = store.notification(notificationId);
        if (notification == null || !notification.getString("kind").equals("todo")
            || !ReminderEngine.isCurrent(notification, store.entry(notification.getString("entryId"), "todo"))) {
            return false;
        }
        if (!store.addCompletion(new JSONObject().put("id", UUID.randomUUID().toString()).put("todoId", notification.getString("entryId"))
            .put("occursAt", notification.get("occursAt")).put("completedAt", completedAt))) {
            return false;
        }
        notifier.cancel(notificationId);
        rebuild();
        return true;
    }

    void pause(boolean reset) {
        store.paused(true);
        store.next(Collections.emptyList());
        if (reset) {
            clear();
        } else {
            scheduler.cancel();
            notifier.clear();
        }
    }

    void resume() throws Exception {
        store.paused(false);
        rebuild();
    }

    void clear() {
        scheduler.cancel();
        notifier.clear();
        store.clear();
    }

    void configure(String locale) throws Exception {
        if (locale.equals(store.locale())) return;
        store.put("locale", locale);
        refreshNotifications();
    }

    private void refreshNotifications() throws Exception {
        if (store.paused()) {
            notifier.clear();
            return;
        }

        Set<String> completed = store.completedKeys();
        for (int id : notifier.activeIds()) {
            JSONObject notification = store.notification(id);
            JSONObject reminder = notification == null ? null : store.entry(notification.getString("entryId"), notification.getString("kind"));
            JSONObject current = notification == null ? null : ReminderEngine.current(notification, reminder);
            if (current == null || completed.contains(notification.getString("key"))
                || current.getLong("when") != notification.getLong("when")
                || current.getLong("startAt") != notification.getLong("startAt")) {
                notifier.cancel(id);
            } else {
                store.notificationId(current);
                notifier.show(current, id, store.scope(), store.locale());
            }
        }
    }
}
