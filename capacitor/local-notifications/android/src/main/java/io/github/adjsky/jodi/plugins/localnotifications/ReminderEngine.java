package io.github.adjsky.jodi.plugins.localnotifications;

import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.dmfs.rfc5545.Duration;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class ReminderEngine {
    private static ReminderRule parseRule(JSONObject entry) throws JSONException {
        return entry.isNull("rrule") ? null : ReminderRule.parse(entry.getString("rrule"));
    }

    static List<JSONObject> next(JSONObject entry, Set<String> completed, Set<String> delivered, long after) throws JSONException {
        long start = entry.getLong("startAt");
        ReminderRule rule = parseRule(entry);
        Map<String, JSONObject> exceptions = new HashMap<>();
        JSONArray sourceExceptions = entry.optJSONArray("exceptions");
        if (sourceExceptions == null) sourceExceptions = new JSONArray();
        for (int index = 0; index < sourceExceptions.length(); index++) {
            JSONObject exception = sourceExceptions.getJSONObject(index);
            exceptions.put(exception.getString("occursAt"), exception);
        }
        List<JSONObject> result = new ArrayList<>();
        if (rule == null) {
            JSONObject single = candidate(entry, null, start, completed, delivered, after);
            if (single != null) {
                result.add(single);
            }
            return result;
        }
        String before = notifyBefore(entry);
        if (before != null) {
            long cursor = after + Duration.parse(before).toMillis();
            while (true) {
                Long occurrence = rule.next(start, cursor);
                if (occurrence == null) {
                    break;
                }
                String occursAt = ReminderRule.date(occurrence);
                if (!exceptions.containsKey(occursAt)) {
                    JSONObject candidate = candidate(entry, occursAt, occurrence, completed, delivered, after);
                    if (candidate != null) {
                        result.add(candidate);
                        break;
                    }
                }
                cursor = occurrence;
            }
        }
        for (Map.Entry<String, JSONObject> item : exceptions.entrySet()) {
            JSONObject exception = item.getValue();
            long original = occurrenceAt(item.getKey(), start);
            Long actual = rule.next(start, original - 1);
            if (actual == null || actual != original) {
                continue;
            }
            JSONObject merged = merge(entry, exception);
            long shifted = exception.has("startAt") ? exception.getLong("startAt") : original;
            JSONObject candidate = candidate(merged, item.getKey(), shifted, completed, delivered, after);
            if (candidate != null) {
                result.add(candidate);
            }
        }
        return result;
    }

    static boolean isCurrent(JSONObject notification, JSONObject entry) throws JSONException {
        JSONObject current = current(notification, entry);
        return current != null && current.getLong("when") == notification.getLong("when")
            && current.getLong("startAt") == notification.getLong("startAt")
            && current.getString("title").equals(notification.getString("title"))
            && current.getString("timezone").equals(notification.getString("timezone"));
    }

    static JSONObject current(JSONObject notification, JSONObject entry) throws JSONException {
        if (entry == null || !notification.getString("entryId").equals(entry.getString("id"))
            || !notification.getString("kind").equals(entry.getString("kind"))
            || !notification.getString("rrule").equals(entry.optString("rrule", "null"))) {
            return null;
        }
        long start = entry.getLong("startAt");
        String occursAt = notification.isNull("occursAt") ? null : notification.getString("occursAt");
        JSONObject merged = entry;
        if (occursAt != null) {
            long original = occurrenceAt(occursAt, start);
            ReminderRule rule = parseRule(entry);
            Long actual = rule == null ? null : rule.next(start, original - 1);
            if (actual == null || actual != original) {
                return null;
            }
            start = original;
            JSONArray exceptions = entry.optJSONArray("exceptions");
            if (exceptions == null) exceptions = new JSONArray();
            for (int index = 0; index < exceptions.length(); index++) {
                JSONObject exception = exceptions.getJSONObject(index);
                if (occursAt.equals(exception.getString("occursAt"))) {
                    merged = merge(merged, exception);
                    start = exception.optLong("startAt", start);
                }
            }
        }
        return candidate(merged, occursAt, start, Collections.emptySet(), Collections.emptySet(), Long.MIN_VALUE);
    }

    private static JSONObject merge(JSONObject entry, JSONObject exception) throws JSONException {
        JSONObject merged = new JSONObject(entry.toString());
        for (String key : new String[]{"isCancelled", "title", "notifyBefore"}) {
            if (exception.has(key)) {
                merged.put(key, exception.get(key));
            }
        }
        return merged;
    }

    private static JSONObject candidate(JSONObject entry, String occursAt, long start, Set<String> completed, Set<String> delivered, long after) throws JSONException {
        String before = notifyBefore(entry);
        if (entry.optBoolean("isCancelled") || before == null) {
            return null;
        }
        String key = entry.getString("kind") + "/" + entry.getString("id") + "/" + (occursAt == null ? "single" : occursAt);
        long when = start - Duration.parse(before).toMillis();
        if (when <= after || completed.contains(key) || delivered.contains(key + "/" + when)) {
            return null;
        }
        return new JSONObject().put("key", key).put("entryId", entry.getString("id")).put("kind", entry.getString("kind"))
            .put("occursAt", occursAt == null ? JSONObject.NULL : occursAt).put("when", when).put("startAt", start)
            .put("title", entry.getString("title")).put("timezone", entry.getString("timezone"))
            .put("rrule", entry.optString("rrule", "null"));
    }

    private static String notifyBefore(JSONObject entry) throws JSONException {
        return entry.isNull("notifyBefore") ? null : entry.getString("notifyBefore");
    }

    private static long occurrenceAt(String date, long start) {
        return LocalDate.parse(date).atStartOfDay().toInstant(ZoneOffset.UTC).toEpochMilli() + Math.floorMod(start, 86_400_000L);
    }

    static String deliveryKey(JSONObject notification) throws JSONException {
        return notification.getString("key") + "/" + notification.getLong("when");
    }
}
