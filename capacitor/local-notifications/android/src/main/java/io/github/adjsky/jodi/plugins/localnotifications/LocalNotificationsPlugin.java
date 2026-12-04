package io.github.adjsky.jodi.plugins.localnotifications;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.util.Log;
import androidx.core.app.NotificationManagerCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.lang.ref.WeakReference;
import org.json.JSONArray;
import org.json.JSONObject;

@CapacitorPlugin(name = "LocalNotifications", permissions = @Permission(alias = "display", strings = Manifest.permission.POST_NOTIFICATIONS))
public final class LocalNotificationsPlugin extends Plugin {
    private static final Handler MAIN = new Handler(Looper.getMainLooper());
    private static WeakReference<LocalNotificationsPlugin> instance = new WeakReference<>(null);

    @Override
    public void load() {
        instance = new WeakReference<>(this);
        Context context = getContext().getApplicationContext();
        ReminderService.WORKER.execute(() -> {
            try (ReminderStore store = new ReminderStore(context)) {
                new ReminderService(context, store).rebuild();
            } catch (Exception error) {
                Log.e(ReminderNotifier.TAG, "Could not restore reminders on startup", error);
            }
        });
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        if (intent == null || !ReminderAction.TAP.value(getContext()).equals(intent.getAction())) {
            return;
        }
        String id = intent.getStringExtra("reminderId");
        String kind = intent.getStringExtra("reminderKind");
        if (id == null || id.isEmpty() || (!"todo".equals(kind) && !"event".equals(kind))
            || !intent.hasExtra("reminderStartAt")) {
            return;
        }
        String occursAt = intent.getStringExtra("reminderOccursAt");
        JSObject tap = new JSObject();
        tap.put("id", id);
        tap.put("kind", kind);
        tap.put("occursAt", occursAt == null ? JSONObject.NULL : occursAt);
        tap.put("startAt", intent.getLongExtra("reminderStartAt", 0));
        intent.removeExtra("reminderId");
        notifyListeners("tap", tap, true);
    }

    @Override
    protected void handleOnDestroy() {
        if (instance.get() == this) {
            instance.clear();
        }
    }

    static void completionReceived() {
        MAIN.post(() -> {
            LocalNotificationsPlugin plugin = instance.get();
            if (plugin != null && plugin.getBridge().getApp().isActive()) {
                plugin.notifyListeners("completion", new JSObject());
            }
        });
    }

    @PluginMethod
    @Override
    public void checkPermissions(PluginCall call) {
        resolvePermission(call);
    }

    @PluginMethod
    @Override
    public void requestPermissions(PluginCall call) {
        if (NotificationManagerCompat.from(getContext()).areNotificationsEnabled()) {
            notificationPermissionReturned(call);
        } else if (Build.VERSION.SDK_INT >= 33 && getPermissionState("display") != PermissionState.DENIED) {
            requestPermissionForAlias("display", call, "notificationPermissionReturned");
        } else {
            resolvePermission(call);
        }
    }

    @PermissionCallback
    private void notificationPermissionReturned(PluginCall call) {
        work(call, store -> {
            new ReminderService(getContext(), store).rebuild();
            resolvePermission(call);
        });
    }

    private void resolvePermission(PluginCall call) {
        PermissionState permission = PermissionState.GRANTED;
        if (!NotificationManagerCompat.from(getContext()).areNotificationsEnabled()) {
            permission = Build.VERSION.SDK_INT >= 33 ? getPermissionState("display") : PermissionState.DENIED;
            if (permission == PermissionState.GRANTED) {
                permission = PermissionState.DENIED;
            }
        }
        JSObject result = new JSObject();
        result.put("display", permission.toString());
        call.resolve(result);
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        getActivity().startActivity(notificationSettings());
        call.resolve();
    }

    private Intent notificationSettings() {
        if (Build.VERSION.SDK_INT >= 26) {
            return new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
        }
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + getContext().getPackageName()));
    }

    @PluginMethod
    public void set(PluginCall call) {
        JSONObject reminder = call.getData();
        work(call, store -> {
            new ReminderService(getContext(), store).register(reminder);
            call.resolve();
        });
    }

    @PluginMethod
    public void configure(PluginCall call) {
        String locale = call.getString("locale");
        if (locale == null) {
            call.reject("locale is required");
            return;
        }
        work(call, store -> {
            new ReminderService(getContext(), store).configure(locale);
            call.resolve();
        });
    }

    @PluginMethod
    public void remove(PluginCall call) {
        String id = call.getString("id");
        String kind = call.getString("kind");
        if (id == null || kind == null) {
            call.reject("id and kind are required");
            return;
        }
        work(call, store -> {
            new ReminderService(getContext(), store).remove(id, kind);
            call.resolve();
        });
    }

    @PluginMethod
    public void getCompletions(PluginCall call) {
        work(call, store -> {
            JSObject result = new JSObject();
            result.put("completions", store.completions());
            call.resolve(result);
        });
    }

    @PluginMethod
    public void removeCompletions(PluginCall call) {
        JSONArray ids = call.getArray("ids");
        if (ids == null) {
            call.reject("ids are required");
            return;
        }
        work(call, store -> {
            store.removeCompletions(ids);
            call.resolve();
        });
    }

    @PluginMethod
    public void pause(PluginCall call) {
        boolean reset = Boolean.TRUE.equals(call.getBoolean("reset", false));
        work(call, store -> {
            new ReminderService(getContext(), store).pause(reset);
            call.resolve();
        });
    }

    @PluginMethod
    public void resume(PluginCall call) {
        work(call, store -> {
            new ReminderService(getContext(), store).resume();
            call.resolve();
        });
    }

    @PluginMethod
    public void clear(PluginCall call) {
        work(call, store -> {
            new ReminderService(getContext(), store).clear();
            call.resolve();
        });
    }

    private void work(PluginCall call, StoreAction action) {
        ReminderService.WORKER.execute(() -> {
            try (ReminderStore store = new ReminderStore(getContext())) {
                action.run(store);
            } catch (Exception error) {
                call.reject("Reminder operation failed: " + error.getMessage(), error);
            }
        });
    }

    private interface StoreAction {
        void run(ReminderStore store) throws Exception;
    }
}
