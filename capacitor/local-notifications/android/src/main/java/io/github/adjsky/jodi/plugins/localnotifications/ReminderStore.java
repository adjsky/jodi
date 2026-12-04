package io.github.adjsky.jodi.plugins.localnotifications;

import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.sqlite.SQLiteDatabase;
import android.database.sqlite.SQLiteOpenHelper;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.json.JSONException;
import org.json.JSONArray;
import org.json.JSONObject;

final class ReminderStore extends SQLiteOpenHelper {
    ReminderStore(Context context) {
        super(context, "jodi-reminder.db", null, 1);
    }

    @Override
    public void onCreate(SQLiteDatabase db) {
        db.execSQL("CREATE TABLE state (key TEXT PRIMARY KEY, value TEXT NOT NULL)");
        db.execSQL("CREATE TABLE completions (id TEXT PRIMARY KEY, occurrence_key TEXT NOT NULL UNIQUE, todo_id TEXT NOT NULL, occurs_at TEXT, completed_at INTEGER NOT NULL)");
        db.execSQL("CREATE TABLE notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, occurrence_key TEXT NOT NULL UNIQUE, payload TEXT NOT NULL)");
        db.execSQL("CREATE TABLE delivered (delivery_key TEXT PRIMARY KEY, delivered_at INTEGER NOT NULL)");
    }

    @Override
    public void onUpgrade(SQLiteDatabase db, int oldVersion, int newVersion) {
        throw new IllegalStateException("Unsupported reminder database version");
    }

    String get(String key) {
        try (Cursor cursor = getReadableDatabase().query("state", new String[]{"value"}, "key = ?", new String[]{key}, null, null, null)) {
            return cursor.moveToFirst() ? cursor.getString(0) : null;
        }
    }

    void put(String key, String value) {
        if (value == null) {
            getWritableDatabase().delete("state", "key = ?", new String[]{key});
            return;
        }
        ContentValues values = new ContentValues();
        values.put("key", key);
        values.put("value", value);
        getWritableDatabase().insertWithOnConflict("state", null, values, SQLiteDatabase.CONFLICT_REPLACE);
    }

    String scope() {
        return get("scope");
    }

    boolean paused() {
        return "true".equals(get("paused"));
    }

    void paused(boolean paused) {
        put("paused", Boolean.toString(paused));
    }

    String locale() {
        String locale = get("locale");
        return locale == null ? "en" : locale;
    }

    List<JSONObject> next() throws JSONException {
        return objects(get("next"));
    }

    void next(List<JSONObject> notifications) {
        put("next", notifications.isEmpty() ? null : new JSONArray(notifications).toString());
    }

    void register(JSONObject reminder) throws JSONException {
        if (scope() == null) {
            put("scope", UUID.randomUUID().toString());
        }
        JSONArray entries = entries();
        for (int index = 0; index < entries.length(); index++) {
            JSONObject existing = entries.getJSONObject(index);
            if (existing.getString("id").equals(reminder.getString("id")) && existing.getString("kind").equals(reminder.getString("kind"))) {
                entries.put(index, reminder);
                put("entries", entries.toString());
                return;
            }
        }
        entries.put(reminder);
        put("entries", entries.toString());
    }

    void remove(String id, String kind) throws JSONException {
        JSONArray entries = entries();
        for (int index = entries.length() - 1; index >= 0; index--) {
            JSONObject entry = entries.getJSONObject(index);
            if (id.equals(entry.getString("id")) && kind.equals(entry.getString("kind"))) {
                entries.remove(index);
            }
        }
        put("entries", entries.toString());
    }

    JSONArray entries() throws JSONException {
        String json = get("entries");
        return json == null ? new JSONArray() : new JSONArray(json);
    }

    List<JSONObject> reminders() throws JSONException {
        return objects(get("entries"));
    }

    JSONObject entry(String id, String kind) throws JSONException {
        for (JSONObject entry : reminders()) {
            if (id.equals(entry.getString("id")) && kind.equals(entry.getString("kind"))) {
                return entry;
            }
        }
        return null;
    }

    private List<JSONObject> objects(String json) throws JSONException {
        List<JSONObject> result = new ArrayList<>();
        if (json != null) {
            JSONArray array = new JSONArray(json);
            for (int index = 0; index < array.length(); index++) {
                result.add(array.getJSONObject(index));
            }
        }
        return result;
    }

    JSONArray completions() throws JSONException {
        JSONArray result = new JSONArray();
        try (Cursor cursor = getReadableDatabase().query("completions", null, null, null, null, null, "completed_at, id")) {
            while (cursor.moveToNext()) {
                int occurrenceColumn = cursor.getColumnIndexOrThrow("occurs_at");
                result.put(new JSONObject()
                    .put("id", cursor.getString(cursor.getColumnIndexOrThrow("id")))
                    .put("todoId", cursor.getString(cursor.getColumnIndexOrThrow("todo_id")))
                    .put("occursAt", cursor.isNull(occurrenceColumn) ? JSONObject.NULL : cursor.getString(occurrenceColumn))
                    .put("completedAt", cursor.getLong(cursor.getColumnIndexOrThrow("completed_at"))));
            }
        }
        return result;
    }

    void removeCompletions(JSONArray ids) throws JSONException {
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            for (int index = 0; index < ids.length(); index++) {
                db.delete("completions", "id = ?", new String[]{ids.getString(index)});
            }
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
    }

    Set<String> completedKeys() {
        Set<String> result = new HashSet<>();
        try (Cursor cursor = getReadableDatabase().query("completions", new String[]{"occurrence_key"}, null, null, null, null, null)) {
            while (cursor.moveToNext()) {
                result.add(cursor.getString(0));
            }
        }
        return result;
    }

    boolean addCompletion(JSONObject completion) throws JSONException {
        ContentValues values = new ContentValues();
        String occursAt = completion.isNull("occursAt") ? null : completion.getString("occursAt");
        String todoId = completion.getString("todoId");
        values.put("id", completion.getString("id"));
        values.put("occurrence_key", "todo/" + todoId + "/" + (occursAt == null ? "single" : occursAt));
        values.put("todo_id", todoId);
        values.put("occurs_at", occursAt);
        values.put("completed_at", completion.getLong("completedAt"));
        return getWritableDatabase().insertWithOnConflict("completions", null, values, SQLiteDatabase.CONFLICT_IGNORE) != -1;
    }

    JSONObject notification(int id) throws JSONException {
        try (Cursor cursor = getReadableDatabase().query("notifications", new String[]{"payload"}, "id = ?", new String[]{String.valueOf(id)}, null, null, null)) {
            return cursor.moveToFirst() ? new JSONObject(cursor.getString(0)) : null;
        }
    }

    int notificationId(JSONObject notification) throws JSONException {
        String key = notification.getString("key");
        ContentValues values = new ContentValues();
        values.put("occurrence_key", key);
        values.put("payload", notification.toString());
        SQLiteDatabase db = getWritableDatabase();
        db.insertWithOnConflict("notifications", null, values, SQLiteDatabase.CONFLICT_IGNORE);
        db.update("notifications", values, "occurrence_key = ?", new String[]{key});
        try (Cursor cursor = db.query("notifications", new String[]{"id"}, "occurrence_key = ?", new String[]{key}, null, null, null)) {
            if (!cursor.moveToFirst()) {
                throw new IllegalStateException("Notification identity was not stored");
            }
            return cursor.getInt(0);
        }
    }

    Set<String> deliveredKeys() {
        Set<String> result = new HashSet<>();
        try (Cursor cursor = getReadableDatabase().query("delivered", new String[]{"delivery_key"}, null, null, null, null, null)) {
            while (cursor.moveToNext()) {
                result.add(cursor.getString(0));
            }
        }
        return result;
    }

    void markDelivered(JSONObject notification, long now) throws JSONException {
        ContentValues values = new ContentValues();
        values.put("delivery_key", ReminderEngine.deliveryKey(notification));
        values.put("delivered_at", now);
        getWritableDatabase().insertWithOnConflict("delivered", null, values, SQLiteDatabase.CONFLICT_IGNORE);
        getWritableDatabase().delete("delivered", "delivered_at < ?", new String[]{String.valueOf(now - 90L * 86_400_000L)});
    }

    void clear() {
        String locale = locale();
        boolean paused = paused();
        SQLiteDatabase db = getWritableDatabase();
        db.beginTransaction();
        try {
            for (String table : new String[]{"state", "completions", "notifications", "delivered"}) {
                db.delete(table, null, null);
            }
            put("locale", locale);
            paused(paused);
            db.setTransactionSuccessful();
        } finally {
            db.endTransaction();
        }
    }
}
