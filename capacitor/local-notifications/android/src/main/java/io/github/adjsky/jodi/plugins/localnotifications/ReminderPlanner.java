package io.github.adjsky.jodi.plugins.localnotifications;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import org.json.JSONException;
import org.json.JSONObject;

final class ReminderPlanner {
    static List<JSONObject> nextBatch(List<JSONObject> reminders, Set<String> completed, Set<String> delivered, long after) throws JSONException {
        List<JSONObject> batch = new ArrayList<>();
        long earliest = Long.MAX_VALUE;
        for (JSONObject reminder : reminders) {
            for (JSONObject candidate : ReminderEngine.next(reminder, completed, delivered, after)) {
                long when = candidate.getLong("when");
                if (when < earliest) {
                    earliest = when;
                    batch.clear();
                }
                if (when == earliest) {
                    batch.add(candidate);
                }
            }
        }
        return batch;
    }
}
