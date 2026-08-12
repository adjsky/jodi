package io.github.adjsky.jodi.plugins.localnotifications;

import java.time.DateTimeException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import org.dmfs.rfc5545.DateTime;
import org.dmfs.rfc5545.recur.InvalidRecurrenceRuleException;
import org.dmfs.rfc5545.recur.RecurrenceRule;
import org.dmfs.rfc5545.recur.RecurrenceRuleIterator;

public final class ReminderRule {
    private final RecurrenceRule rule;

    private ReminderRule(RecurrenceRule rule) {
        this.rule = rule;
    }

    public static ReminderRule parse(String source) {
        String recurrence = null;
        for (String line : source.trim().toUpperCase(Locale.ROOT).split("\\r?\\n")) {
            line = line.trim();
            if (line.isEmpty()) {
                continue;
            }
            if (line.startsWith("DTSTART:")) {
                DateTime.parse(DateTime.UTC, line.substring(8));
                continue;
            }
            if (recurrence != null) {
                throw new IllegalArgumentException("Expected one recurrence rule");
            }
            recurrence = line.startsWith("RRULE:") ? line.substring(6) : line;
        }
        if (recurrence == null || recurrence.isEmpty()) {
            throw new IllegalArgumentException("Recurrence rule is required");
        }
        recurrence = recurrence.replace("BYWEEKDAY=", "BYDAY=");
        Set<String> fields = new HashSet<>();
        for (String attribute : recurrence.split(";", -1)) {
            int separator = attribute.indexOf('=');
            if (separator < 1 || separator == attribute.length() - 1 || !fields.add(attribute.substring(0, separator))) {
                throw new IllegalArgumentException("Invalid or duplicate recurrence attribute: " + attribute);
            }
        }
        if (fields.contains("BYHOUR") || fields.contains("BYMINUTE") || fields.contains("BYSECOND")
            || fields.contains("RSCALE") || fields.contains("SKIP")) {
            throw new IllegalArgumentException("Reminder recurrence must use one UTC time per calendar date");
        }
        try {
            RecurrenceRule rule = new RecurrenceRule(recurrence, RecurrenceRule.RfcMode.RFC5545_STRICT);
            switch (rule.getFreq()) {
                case DAILY, WEEKLY, MONTHLY, YEARLY:
                    break;
                default:
                    throw new IllegalArgumentException("Reminder occurrences must be at least one day apart");
            }
            DateTime until = rule.getUntil();
            if (until != null) {
                try {
                    LocalDate.of(until.getYear(), until.getMonth() + 1, until.getDayOfMonth());
                } catch (DateTimeException error) {
                    throw new IllegalArgumentException("Invalid recurrence end date", error);
                }
                if (until.isAllDay()) {
                    until = new DateTime(DateTime.UTC, until.getYear(), until.getMonth(), until.getDayOfMonth(), 0, 0, 0);
                } else if (until.isFloating()) {
                    until = until.swapTimeZone(DateTime.UTC);
                }
                rule.setUntil(until);
            }
            return new ReminderRule(rule);
        } catch (InvalidRecurrenceRuleException error) {
            throw new IllegalArgumentException("Invalid recurrence rule", error);
        }
    }

    public Long next(long start, long after) {
        long milliseconds = Math.floorMod(start, 1000L);
        RecurrenceRuleIterator iterator = rule.iterator(start - milliseconds, DateTime.UTC);
        iterator.fastForward(after - milliseconds);
        while (iterator.hasNext()) {
            long candidate = iterator.nextMillis() + milliseconds;
            if (rule.getUntil() != null && candidate > rule.getUntil().getTimestamp()) {
                return null;
            }
            if (candidate > after) {
                return candidate;
            }
        }
        return null;
    }

    public static String date(long instant) {
        return Instant.ofEpochMilli(instant).atOffset(ZoneOffset.UTC).toLocalDate().toString();
    }
}
