import { isSameDay, toCalendarDate, toTimeZone, toZoned } from "@internationalized/date";
import { get_diff_in_days } from "#entities/recurrence/helpers/get-diff-in-days.ts";
import { RecurrenceExceptionRepository, RecurrenceExpander } from "#entities/recurrence/mod.ts";
import { TIMEZONE, UTC } from "#shared/cfg/constants.ts";
import { db } from "#shared/db/dexie.ts";
import { raise } from "#shared/lib/exception/raise.ts";
import { isDeepEqual, keys, omit, omitBy, sortBy } from "remeda";
import { RRule } from "rrule";

import { EventRepository } from "./event-repository.ts";

import type { Event, EventDraft, EventOccurrence } from "./types.ts";
import type { CalendarDate } from "@internationalized/date";
import type { RecurrenceScope } from "#entities/recurrence/model/types.ts";

async function list(from: CalendarDate, until: CalendarDate): Promise<EventOccurrence[]> {
    const [events, exceptions] = await db.transaction(
        "r",
        [db.events, db.recurrence_exceptions],
        async () => {
            const events = await EventRepository.list(from, until);
            const exceptions = await RecurrenceExceptionRepository.list(
                "event",
                events.map((t) => t.id)
            );

            return [events, exceptions];
        }
    );

    const expander = new RecurrenceExpander({
        start_key: "starts_at",
        end_key: "ends_at",
        shifted_date_keys: [],
        timezone: TIMEZONE
    });

    return sortBy(expander.between(from, until, events, exceptions), (t) =>
        t.starts_at.toDate().getTime()
    );
}

async function create(draft: EventDraft): Promise<string> {
    const id = await EventRepository.create(draft);
    return id;
}

async function update(
    id: string,
    draft: EventDraft,
    occurs_at: CalendarDate | null,
    scope: RecurrenceScope
): Promise<void> {
    if (scope === "following") {
        throw new Error('Scope "following" is not supported for update.');
    }

    async function update_single_occurrence(event: Event): Promise<void> {
        if (!occurs_at) raise("No occurs_at.");

        const existing = await RecurrenceExceptionRepository.find("event", event.id, occurs_at);
        const starts_at = toTimeZone(event.starts_at, UTC);
        const ends_at = toTimeZone(event.ends_at, UTC);
        const current = {
            ...event,
            ...existing?.overrides,
            starts_at: existing?.overrides.starts_at ?? starts_at.set(occurs_at),
            ends_at:
                existing?.overrides.ends_at ??
                ends_at.set(occurs_at.add({ days: get_diff_in_days(ends_at, starts_at) }))
        };
        const overrides = omitBy(omit(draft, ["rrule"]), (value, key) => {
            if (key === "starts_at" || key === "ends_at") {
                return draft[key].compare(current[key]) === 0;
            }

            return value === current[key];
        });

        await RecurrenceExceptionRepository.upsert({
            recurrenceable_type: "event",
            recurrenceable_id: event.id,
            occurs_at: occurs_at.toString(),
            is_cancelled: existing?.is_cancelled ?? false,
            overrides: { ...existing?.overrides, ...overrides }
        });
    }

    async function update_event(event: Event): Promise<void> {
        const attributes = { ...draft };

        if (scope === "all" && event.rrule !== null && occurs_at !== null) {
            await RecurrenceExceptionRepository.reset(
                "event",
                event.id,
                keys(omit(draft, ["rrule"]))
            );

            const starts_at = toTimeZone(draft.starts_at, UTC);

            if (isSameDay(starts_at, occurs_at)) {
                const date_offset = get_diff_in_days(toTimeZone(event.starts_at, UTC), starts_at);

                attributes.starts_at = toTimeZone(
                    starts_at.add({ days: date_offset }),
                    draft.starts_at.timeZone
                );
                attributes.ends_at = toTimeZone(
                    toTimeZone(draft.ends_at, UTC).add({ days: date_offset }),
                    draft.ends_at.timeZone
                );
            }

            attributes.rrule = await split_recurring_event(event, event.rrule);
        }

        await EventRepository.update(event.id, attributes);
    }

    async function split_recurring_event(event: Event, rrule: string): Promise<string> {
        if (
            draft.rrule !== null &&
            isDeepEqual(RRule.parseString(rrule), RRule.parseString(draft.rrule))
        ) {
            return draft.rrule;
        }

        const split_date = toCalendarDate(toTimeZone(draft.starts_at, UTC));
        const truncated_rrule = new RRule({
            ...RRule.parseString(rrule),
            count: null,
            until: toZoned(split_date, UTC).subtract({ seconds: 1 }).toDate()
        }).toString();

        const new_id = await EventRepository.replicate(event, draft);

        if (draft.rrule === null) {
            await RecurrenceExceptionRepository.destroy("event", event.id, split_date);
        } else {
            await RecurrenceExceptionRepository.transfer("event", event.id, new_id, split_date);
        }

        return truncated_rrule;
    }

    await db.transaction("rw", [db.events, db.recurrence_exceptions], async () => {
        const event = await EventRepository.find(id);
        if (!event) return;

        if (scope === "this" && event.rrule !== null) {
            await update_single_occurrence(event);
        } else {
            await update_event(event);
        }
    });
}

async function destroy(
    id: string,
    occurs_at: CalendarDate | null,
    date: CalendarDate | null,
    scope: RecurrenceScope
): Promise<void> {
    async function destroy_following(rrule: string): Promise<void> {
        if (!occurs_at || !date) raise("No occurs_at and date.");

        await EventRepository.update(id, {
            rrule: new RRule({
                ...RRule.parseString(rrule),
                count: null,
                until: toZoned(date, UTC).subtract({ seconds: 1 }).toDate()
            }).toString()
        });
        await RecurrenceExceptionRepository.destroy("event", id, date);
        await RecurrenceExceptionRepository.upsert({
            recurrenceable_type: "event",
            recurrenceable_id: id,
            occurs_at: occurs_at.toString(),
            is_cancelled: true,
            overrides: {}
        });
    }

    async function destroy_this(): Promise<void> {
        if (!occurs_at) raise("No occurs_at.");

        await RecurrenceExceptionRepository.upsert({
            recurrenceable_type: "event",
            recurrenceable_id: id,
            occurs_at: occurs_at.toString(),
            is_cancelled: true,
            overrides: {}
        });
    }

    async function destroy(): Promise<void> {
        await RecurrenceExceptionRepository.destroy("event", id);
        await EventRepository.destroy(id);
    }

    await db.transaction("rw", [db.events, db.recurrence_exceptions], async () => {
        const event = await EventRepository.find(id);

        if (!event) {
            return;
        }

        if (scope === "following" && event.rrule !== null) {
            await destroy_following(event.rrule);
        } else if (scope === "this" && event.rrule !== null) {
            await destroy_this();
        } else {
            await destroy();
        }
    });
}

export const EventService = {
    list,
    create,
    update,
    destroy
};
