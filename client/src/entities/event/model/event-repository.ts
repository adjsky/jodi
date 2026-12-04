import { fromAbsolute } from "@internationalized/date";
import { TIMEZONE } from "#shared/cfg/constants.ts";
import { to_db_boolean } from "#shared/db/boolean.ts";
import { db } from "#shared/db/dexie.ts";
import Dexie from "dexie";
import { omit, omitBy } from "remeda";

import type { Event, EventDraft } from "./types.ts";
import type { CalendarDate } from "@internationalized/date";
import type { Event as DatabaseEvent } from "#shared/db/tables/events.ts";

function map(event: DatabaseEvent): Event {
    return {
        ...event,
        starts_at: fromAbsolute(event.starts_at, event.timezone),
        ends_at: fromAbsolute(event.ends_at, event.timezone),
        created_at: fromAbsolute(event.created_at, TIMEZONE),
        notify_before: event.notify_before
    };
}

async function find(id: string): Promise<Event | null> {
    const event = await db.events.get(id);

    if (!event) {
        return null;
    }

    return map(event);
}

function list(from: CalendarDate, until: CalendarDate): Promise<Event[]> {
    const start = from.toDate(TIMEZONE).getTime();
    const end = until.toDate(TIMEZONE).getTime();

    return db.events
        .where("[recurring+starts_at]")
        .between([0, Dexie.minKey], [0, end], true, false)
        .and((event) => event.ends_at > start)
        .or("[recurring+starts_at]")
        .between([1, Dexie.minKey], [1, end], true, false)
        .toArray((events) => events.map(map));
}

function create(draft: EventDraft): Promise<string> {
    return db.events.add({
        ...draft,
        location: null,
        recurring: to_db_boolean(draft.rrule !== null),
        starts_at: draft.starts_at.toDate().getTime(),
        ends_at: draft.ends_at.toDate().getTime() ?? null,
        created_at: Date.now(),
        timezone: TIMEZONE
    });
}

function replicate(event: Event, overrides: Partial<EventDraft> = {}): Promise<string> {
    const replica = { ...omit(event, ["id"]), ...overrides };

    return db.events.add({
        ...replica,
        location: null,
        recurring: to_db_boolean(replica.rrule !== null),
        starts_at: replica.starts_at.toDate().getTime(),
        ends_at: replica.ends_at.toDate().getTime(),
        created_at: replica.created_at.toDate().getTime()
    });
}

function update(id: string, draft: Partial<EventDraft>): Promise<number> {
    return db.events.update(
        id,
        omitBy(
            {
                title: draft.title,
                description: draft.description,
                color: draft.color,
                rrule: draft.rrule,
                recurring:
                    draft.rrule !== undefined ? to_db_boolean(draft.rrule !== null) : undefined,
                starts_at: draft.starts_at?.toDate().getTime(),
                ends_at: draft.ends_at?.toDate().getTime(),
                notify_before: draft.notify_before
            },
            (v) => v === undefined
        )
    );
}

function destroy(id: string): Promise<void> {
    return db.events.delete(id);
}

export const EventRepository = {
    find,
    list,
    create,
    replicate,
    update,
    destroy
};
