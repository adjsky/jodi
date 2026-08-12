import { parseAbsoluteToLocal, parseDate } from "@internationalized/date";
import { db } from "#shared/db/dexie.ts";
import { describe, expect, it } from "vitest";

import { EventRepository } from "./event-repository.ts";
import { EventService } from "./event-service.ts";

describe("list", () => {
    it("lists a non-recurring single-day event", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: null,
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });

        const events = await EventService.list(parseDate("2030-01-01"), parseDate("2030-01-02"));

        expect(events).toMatchObject([
            {
                id,
                starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
                ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
                occurs_at: null
            }
        ]);
    });

    it("lists a non-recurring multi-day event on a continuation day", async () => {
        const data = {
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: null,
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-03T09:00:00Z"),
            notify_before: "PT30M"
        };
        const id = await EventRepository.create(data);

        const events = await EventService.list(parseDate("2030-01-02"), parseDate("2030-01-03"));

        expect(events).toMatchObject([
            { id, starts_at: data.starts_at, ends_at: data.ends_at, occurs_at: null }
        ]);
    });

    it("does not list an event ending at the start of the day", async () => {
        await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: null,
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-02T00:00:00Z"),
            notify_before: "PT30M"
        });

        const events = await EventService.list(parseDate("2030-01-02"), parseDate("2030-01-03"));

        expect(events).toEqual([]);
    });

    it("lists a recurring single-day occurrence", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=WEEKLY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });

        const events = await EventService.list(parseDate("2030-01-08"), parseDate("2030-01-09"));

        expect(events).toMatchObject([
            {
                id,
                starts_at: parseAbsoluteToLocal("2030-01-08T18:00:00Z"),
                ends_at: parseAbsoluteToLocal("2030-01-08T20:00:00Z"),
                occurs_at: parseDate("2030-01-08")
            }
        ]);
    });

    it("lists a recurring multi-day occurrence on a continuation day", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=WEEKLY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-03T09:00:00Z"),
            notify_before: "PT30M"
        });

        const events = await EventService.list(parseDate("2030-01-09"), parseDate("2030-01-10"));

        expect(events).toMatchObject([
            {
                id,
                starts_at: parseAbsoluteToLocal("2030-01-08T18:00:00Z"),
                ends_at: parseAbsoluteToLocal("2030-01-10T09:00:00Z"),
                occurs_at: parseDate("2030-01-08")
            }
        ]);
    });

    it("excludes a recurring occurrence ending at the range boundary", async () => {
        await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=DAILY",
            starts_at: parseAbsoluteToLocal("2030-01-01T00:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-02T00:00:00Z"),
            notify_before: "PT30M"
        });

        const events = await EventService.list(parseDate("2030-01-02"), parseDate("2030-01-03"));

        expect(events).toMatchObject([
            {
                starts_at: parseAbsoluteToLocal("2030-01-02T00:00:00Z"),
                ends_at: parseAbsoluteToLocal("2030-01-03T00:00:00Z")
            }
        ]);
    });

    it("includes an occurrence extended into the range by an end-only exception", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=DAILY",
            starts_at: parseAbsoluteToLocal("2030-01-01T10:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T11:00:00Z"),
            notify_before: "PT30M"
        });
        await db.recurrence_exceptions.add({
            id: "extended",
            recurrenceable_type: "event",
            recurrenceable_id: id,
            occurs_at: "2030-01-01",
            is_cancelled: 0,
            overrides: { ends_at: Date.parse("2030-01-10T11:00:00Z") }
        });

        const events = await EventService.list(parseDate("2030-01-05"), parseDate("2030-01-06"));

        expect(events).toMatchObject([
            {
                id,
                starts_at: parseAbsoluteToLocal("2030-01-01T10:00:00Z"),
                ends_at: parseAbsoluteToLocal("2030-01-10T11:00:00Z")
            },
            {
                id,
                starts_at: parseAbsoluteToLocal("2030-01-05T10:00:00Z"),
                ends_at: parseAbsoluteToLocal("2030-01-05T11:00:00Z")
            }
        ]);
    });
});

describe("update", () => {
    it("updates a non-recurring event", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: null,
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });
        const data = {
            title: "Updated conference",
            description: "New notes",
            color: "#38bdf8",
            rrule: null,
            starts_at: parseAbsoluteToLocal("2030-01-02T10:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-02T12:00:00Z"),
            notify_before: "PT1H"
        };

        await EventService.update(id, data, null, "this");

        expect(await EventRepository.find(id)).toMatchObject({ id, ...data });
        expect(await db.events.count()).toBe(1);
        expect(await db.recurrence_exceptions.toArray()).toEqual([]);
    });

    it("updates a single occurrence through an exception and preserves the original event", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=WEEKLY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });
        const original = await db.events.get(id);
        const data = {
            title: "Changed occurrence",
            description: "Different notes",
            color: null,
            rrule: "FREQ=WEEKLY",
            starts_at: parseAbsoluteToLocal("2030-01-08T19:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-08T21:00:00Z"),
            notify_before: "PT1H"
        };

        await EventService.update(id, data, parseDate("2030-01-08"), "this");

        expect(await db.events.get(id)).toEqual(original);
        expect(await db.recurrence_exceptions.toArray()).toMatchObject([
            {
                recurrenceable_type: "event",
                recurrenceable_id: id,
                occurs_at: "2030-01-08",
                is_cancelled: 0,
                overrides: {
                    title: "Changed occurrence",
                    description: "Different notes",
                    starts_at: Date.parse("2030-01-08T19:00:00Z"),
                    ends_at: Date.parse("2030-01-08T21:00:00Z"),
                    notify_before: "PT1H"
                }
            }
        ]);
    });

    it("updates the original event when editing all occurrences", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=WEEKLY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });
        const data = {
            title: "Changed series",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=WEEKLY",
            starts_at: parseAbsoluteToLocal("2030-01-09T10:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-09T12:00:00Z"),
            notify_before: "PT30M"
        };

        await EventService.update(id, data, parseDate("2030-01-08"), "all");

        expect(await EventRepository.find(id)).toMatchObject({ id, ...data });
        expect(await db.events.count()).toBe(1);
        expect(await db.recurrence_exceptions.toArray()).toEqual([]);
    });

    it("preserves the series start date and duration when editing a later occurrence globally", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=WEEKLY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-03T09:00:00Z"),
            notify_before: "PT30M"
        });

        await EventService.update(
            id,
            {
                title: "Conference",
                description: "Bring notes",
                color: null,
                rrule: "FREQ=WEEKLY",
                starts_at: parseAbsoluteToLocal("2030-01-08T18:00:00Z"),
                ends_at: parseAbsoluteToLocal("2030-01-10T09:00:00Z"),
                notify_before: "PT30M"
            },
            parseDate("2030-01-08"),
            "all"
        );

        expect(await EventRepository.find(id)).toMatchObject({
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-03T09:00:00Z")
        });
    });

    it("resets edited overrides while preserving cancelled occurrences on a global update", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=WEEKLY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });
        await db.recurrence_exceptions.bulkAdd([
            {
                id: "edited",
                recurrenceable_type: "event",
                recurrenceable_id: id,
                occurs_at: "2030-01-08",
                is_cancelled: 0,
                overrides: { title: "Old override" }
            },
            {
                id: "cancelled",
                recurrenceable_type: "event",
                recurrenceable_id: id,
                occurs_at: "2030-01-15",
                is_cancelled: 1,
                overrides: { description: "Old notes" }
            }
        ]);

        await EventService.update(
            id,
            {
                title: "Conference",
                description: "Bring notes",
                color: null,
                rrule: "FREQ=WEEKLY",
                starts_at: parseAbsoluteToLocal("2030-01-08T18:00:00Z"),
                ends_at: parseAbsoluteToLocal("2030-01-08T20:00:00Z"),
                notify_before: "PT30M"
            },
            parseDate("2030-01-08"),
            "all"
        );

        expect(await db.recurrence_exceptions.toArray()).toEqual([
            {
                id: "cancelled",
                owner: ":unauthorized:",
                recurrenceable_type: "event",
                recurrenceable_id: id,
                occurs_at: "2030-01-15",
                is_cancelled: 1,
                overrides: {}
            }
        ]);
    });

    it("splits the series when changing the recurrence rule", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=DAILY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });
        const data = {
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=WEEKLY",
            starts_at: parseAbsoluteToLocal("2030-01-05T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-05T20:00:00Z"),
            notify_before: "PT30M"
        };

        await EventService.update(id, data, parseDate("2030-01-05"), "all");

        const events = await db.events.toArray();
        expect(events).toHaveLength(2);
        expect(events.find((event) => event.id === id)).toMatchObject({
            rrule: "RRULE:FREQ=DAILY;UNTIL=20300104T235959Z"
        });
        expect(events.find((event) => event.id !== id)).toMatchObject({
            rrule: "FREQ=WEEKLY",
            starts_at: Date.parse("2030-01-05T18:00:00Z"),
            ends_at: Date.parse("2030-01-05T20:00:00Z")
        });
    });

    it("splits the series into a non-recurring event when clearing the recurrence rule", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=DAILY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });

        await EventService.update(
            id,
            {
                title: "Conference",
                description: "Bring notes",
                color: null,
                rrule: null,
                starts_at: parseAbsoluteToLocal("2030-01-05T18:00:00Z"),
                ends_at: parseAbsoluteToLocal("2030-01-05T20:00:00Z"),
                notify_before: "PT30M"
            },
            parseDate("2030-01-05"),
            "all"
        );

        const events = await db.events.toArray();
        expect(events).toHaveLength(2);
        expect(events.find((event) => event.id === id)?.rrule).toBe(
            "RRULE:FREQ=DAILY;UNTIL=20300104T235959Z"
        );
        expect(events.find((event) => event.id !== id)).toMatchObject({
            rrule: null,
            recurring: 0
        });
    });

    it("does not split the series when the recurrence rule is unchanged", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=DAILY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });

        await EventService.update(
            id,
            {
                title: "Conference",
                description: "Bring notes",
                color: null,
                rrule: "FREQ=DAILY",
                starts_at: parseAbsoluteToLocal("2030-01-05T18:00:00Z"),
                ends_at: parseAbsoluteToLocal("2030-01-05T20:00:00Z"),
                notify_before: "PT30M"
            },
            parseDate("2030-01-05"),
            "all"
        );

        expect(await db.events.toArray()).toMatchObject([{ id, rrule: "FREQ=DAILY" }]);
    });

    it("transfers future cancellations and resets edited exceptions when splitting the series", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=DAILY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });
        await db.recurrence_exceptions.bulkAdd([
            {
                id: "past",
                recurrenceable_type: "event",
                recurrenceable_id: id,
                occurs_at: "2030-01-02",
                is_cancelled: 1,
                overrides: {}
            },
            {
                id: "future",
                recurrenceable_type: "event",
                recurrenceable_id: id,
                occurs_at: "2030-01-05",
                is_cancelled: 1,
                overrides: { title: "Old title" }
            },
            {
                id: "edited",
                recurrenceable_type: "event",
                recurrenceable_id: id,
                occurs_at: "2030-01-06",
                is_cancelled: 0,
                overrides: { title: "Old title" }
            }
        ]);

        await EventService.update(
            id,
            {
                title: "Conference",
                description: "Bring notes",
                color: null,
                rrule: "FREQ=WEEKLY",
                starts_at: parseAbsoluteToLocal("2030-01-05T18:00:00Z"),
                ends_at: parseAbsoluteToLocal("2030-01-05T20:00:00Z"),
                notify_before: "PT30M"
            },
            parseDate("2030-01-05"),
            "all"
        );

        const replica = (await db.events.toArray()).find((event) => event.id !== id);
        expect(replica).toBeDefined();
        expect(await db.recurrence_exceptions.get("past")).toMatchObject({
            recurrenceable_id: id,
            is_cancelled: 1
        });
        expect(
            await db.recurrence_exceptions.get({
                recurrenceable_type: "event",
                recurrenceable_id: replica!.id,
                occurs_at: "2030-01-05"
            })
        ).toMatchObject({
            recurrenceable_id: replica!.id,
            is_cancelled: 1,
            overrides: {}
        });
        expect(
            await db.recurrence_exceptions.get({
                recurrenceable_type: "event",
                recurrenceable_id: replica!.id,
                occurs_at: "2030-01-06"
            })
        ).toBeUndefined();
    });
});

describe("destroy", () => {
    it("deletes a non-recurring event", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: null,
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });

        await EventService.destroy(id, null, null, "this");

        expect(await db.events.get(id)).toBeUndefined();
    });

    it("cancels a single recurring occurrence without deleting the series", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=WEEKLY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });

        await EventService.destroy(id, parseDate("2030-01-08"), null, "this");

        expect(await db.events.get(id)).toBeDefined();
        expect(await db.recurrence_exceptions.toArray()).toMatchObject([
            {
                recurrenceable_type: "event",
                recurrenceable_id: id,
                occurs_at: "2030-01-08",
                is_cancelled: 1,
                overrides: {}
            }
        ]);
    });

    it("deletes the whole series and its exceptions", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=WEEKLY",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });
        await db.recurrence_exceptions.add({
            id: "exception",
            recurrenceable_type: "event",
            recurrenceable_id: id,
            occurs_at: "2030-01-08",
            is_cancelled: 0,
            overrides: { title: "Changed" }
        });

        await EventService.destroy(id, null, null, "all");

        expect(await db.events.get(id)).toBeUndefined();
        expect(await db.recurrence_exceptions.toArray()).toEqual([]);
    });

    it("deletes the current and future occurrences while retaining earlier exceptions", async () => {
        const id = await EventRepository.create({
            title: "Conference",
            description: "Bring notes",
            color: null,
            rrule: "FREQ=DAILY;COUNT=20",
            starts_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            ends_at: parseAbsoluteToLocal("2030-01-01T20:00:00Z"),
            notify_before: "PT30M"
        });
        await db.recurrence_exceptions.bulkAdd([
            {
                id: "past",
                recurrenceable_type: "event",
                recurrenceable_id: id,
                occurs_at: "2030-01-02",
                is_cancelled: 0,
                overrides: { title: "Past" }
            },
            {
                id: "future",
                recurrenceable_type: "event",
                recurrenceable_id: id,
                occurs_at: "2030-01-09",
                is_cancelled: 0,
                overrides: { title: "Future" }
            },
            {
                id: "later",
                recurrenceable_type: "event",
                recurrenceable_id: id,
                occurs_at: "2030-01-10",
                is_cancelled: 0,
                overrides: {}
            }
        ]);

        await EventService.destroy(
            id,
            parseDate("2030-01-08"),
            parseDate("2030-01-09"),
            "following"
        );

        expect(await db.events.get(id)).toMatchObject({
            rrule: "RRULE:FREQ=DAILY;UNTIL=20300108T235959Z"
        });
        expect(await db.recurrence_exceptions.get("past")).toMatchObject({
            overrides: { title: "Past" }
        });
        expect(await db.recurrence_exceptions.get("future")).toBeUndefined();
        expect(await db.recurrence_exceptions.get("later")).toBeUndefined();
        expect(
            await db.recurrence_exceptions
                .where({
                    recurrenceable_type: "event",
                    recurrenceable_id: id,
                    occurs_at: "2030-01-08"
                })
                .first()
        ).toMatchObject({ is_cancelled: 1 });
    });
});
