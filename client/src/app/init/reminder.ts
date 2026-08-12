import { fromAbsolute, toCalendarDate, toTimeZone } from "@internationalized/date";
import { LocalNotifications } from "@jodi/capacitor-local-notifications";
import { SelectedDate } from "#features/choose-date/model/selected-date.svelte.ts";
import { SelectedEntry } from "#features/choose-entry/model/selected-entry.svelte.ts";
import { Reminder } from "#shared/capabilities/reminder/mod.svelte.ts";
import { PLATFORM } from "#shared/cfg/capacitor.ts";
import { TIMEZONE } from "#shared/cfg/constants.ts";
import { db } from "#shared/db/dexie.ts";

export async function init(): Promise<void> {
    if (PLATFORM === "web") return;

    await Promise.all([
        Reminder.init(),
        LocalNotifications.reminders.addListener("tap", async (reminder) => {
            const entry = await (reminder.kind === "todo"
                ? db.todos.get(reminder.id)
                : db.events.get(reminder.id));

            if (!entry) {
                return;
            }

            const start = fromAbsolute(reminder.startAt, entry.timezone);

            SelectedDate.update(toCalendarDate(toTimeZone(start, TIMEZONE)));
            SelectedEntry.update({
                type: reminder.kind,
                id: reminder.id + "|" + (reminder.occursAt ?? start)
            });
        })
    ]);
}
