package io.github.adjsky.jodi.plugins.localnotifications;

import android.icu.text.DateFormat;
import android.icu.text.DisplayContext;
import android.icu.util.TimeZone;
import java.util.Date;
import java.util.Locale;

final class CalendarFormatter {
    static String format(long timestamp, String language, String timezone) {
        DateFormat formatter = DateFormat.getDateTimeInstance(
            DateFormat.RELATIVE_MEDIUM, DateFormat.SHORT, Locale.forLanguageTag(language));
        formatter.setTimeZone(TimeZone.getTimeZone(timezone));
        formatter.setContext(DisplayContext.CAPITALIZATION_FOR_BEGINNING_OF_SENTENCE);
        return formatter.format(new Date(timestamp));
    }
}
