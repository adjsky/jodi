import type { ZonedDateTime } from "@internationalized/date";
import type { WithRecurrence } from "#entities/recurrence/mod.ts";

export type Event = {
    id: string;

    title: string;
    description: string;
    color: string | null;

    rrule: string | null;

    starts_at: ZonedDateTime;
    ends_at: ZonedDateTime;
    created_at: ZonedDateTime;

    notify_before: string;

    timezone: string;
};

export type EventDraft = {
    title: string;
    description: string;
    color: string | null;

    rrule: string | null;

    starts_at: ZonedDateTime;
    ends_at: ZonedDateTime;

    notify_before: string;
};

export type EventOccurrence = WithRecurrence<Event>;
