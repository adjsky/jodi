import { parseAbsoluteToLocal, parseDate } from "@internationalized/date";
import { db } from "#shared/db/dexie.ts";
import { describe, expect, it } from "vitest";

import { TodoRepository } from "./todo-repository.ts";
import { TodoService } from "./todo-service.ts";

describe("list", () => {
    it("lists a non-recurring todo", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: null,
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });

        const todos = await TodoService.list(parseDate("2030-01-01"));

        expect(todos).toMatchObject([
            { id, scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"), occurs_at: null }
        ]);
    });

    it("does not list a todo scheduled before the start of the day", async () => {
        await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: null,
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });

        const todos = await TodoService.list(parseDate("2030-01-02"));

        expect(todos).toEqual([]);
    });

    it("lists a recurring occurrence", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=WEEKLY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });

        const todos = await TodoService.list(parseDate("2030-01-08"));

        expect(todos).toMatchObject([
            {
                id,
                scheduled_at: parseAbsoluteToLocal("2030-01-08T18:00:00Z"),
                occurs_at: parseDate("2030-01-08")
            }
        ]);
    });
});

describe("update", () => {
    it("updates a non-recurring todo", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: null,
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        const data = {
            title: "Updated task",
            description: "New notes",
            category_id: null,
            color: "#38bdf8",
            rrule: null,
            scheduled_at: parseAbsoluteToLocal("2030-01-02T10:00:00Z"),
            has_time: false,
            completed_at: null,
            notify_before: "PT1H"
        };

        await TodoService.update(id, data, null, "this");

        expect(await TodoRepository.find(id)).toMatchObject({ id, ...data });
        expect(await db.todos.count()).toBe(1);
        expect(await db.recurrence_exceptions.toArray()).toEqual([]);
    });

    it("updates a single occurrence through an exception and preserves the original todo", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=WEEKLY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        const original = await db.todos.get(id);

        await TodoService.update(
            id,
            {
                title: "Changed occurrence",
                description: "Different notes",
                category_id: null,
                color: null,
                rrule: "FREQ=WEEKLY",
                scheduled_at: parseAbsoluteToLocal("2030-01-08T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-08"),
            "this"
        );

        expect(await db.todos.get(id)).toEqual(original);
        expect(await db.recurrence_exceptions.toArray()).toMatchObject([
            {
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-08",
                is_cancelled: 0,
                overrides: { title: "Changed occurrence", description: "Different notes" }
            }
        ]);
        expect((await db.recurrence_exceptions.toArray())[0]?.overrides).toEqual({
            title: "Changed occurrence",
            description: "Different notes"
        });
    });

    it("updates the original todo when editing all occurrences", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=WEEKLY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        const data = {
            title: "Changed series",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=WEEKLY",
            scheduled_at: parseAbsoluteToLocal("2030-01-09T10:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        };

        await TodoService.update(id, data, parseDate("2030-01-08"), "all");

        expect(await TodoRepository.find(id)).toMatchObject({ id, ...data });
        expect(await db.todos.count()).toBe(1);
        expect(await db.recurrence_exceptions.toArray()).toEqual([]);
    });

    it("preserves the series start date when editing a later occurrence globally", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=WEEKLY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: null,
                color: null,
                rrule: "FREQ=WEEKLY",
                scheduled_at: parseAbsoluteToLocal("2030-01-08T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-08"),
            "all"
        );

        expect(await TodoRepository.find(id)).toMatchObject({
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z")
        });
    });

    it("resets edited overrides while preserving occurrence completion on a global update", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=WEEKLY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.recurrence_exceptions.bulkAdd([
            {
                id: "completed",
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-08",
                is_cancelled: 0,
                overrides: { title: "Old title", completed_at: Date.parse("2030-01-08T19:00:00Z") }
            },
            {
                id: "edited",
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-15",
                is_cancelled: 0,
                overrides: { description: "Old notes" }
            }
        ]);

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: null,
                color: null,
                rrule: "FREQ=WEEKLY",
                scheduled_at: parseAbsoluteToLocal("2030-01-08T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-08"),
            "all"
        );

        expect(await db.recurrence_exceptions.toArray()).toEqual([
            {
                id: "completed",
                owner: ":unauthorized:",
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-08",
                is_cancelled: 0,
                overrides: { completed_at: Date.parse("2030-01-08T19:00:00Z") }
            }
        ]);
    });

    it("splits the series when changing the recurrence rule", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=DAILY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: null,
                color: null,
                rrule: "FREQ=WEEKLY",
                scheduled_at: parseAbsoluteToLocal("2030-01-05T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-05"),
            "all"
        );

        const todos = await db.todos.toArray();
        expect(todos).toHaveLength(2);
        expect(todos.find((todo) => todo.id === id)).toMatchObject({
            rrule: "RRULE:FREQ=DAILY;UNTIL=20300104T235959Z"
        });
        expect(todos.find((todo) => todo.id !== id)).toMatchObject({
            rrule: "FREQ=WEEKLY",
            scheduled_at: Date.parse("2030-01-05T18:00:00Z")
        });
    });

    it("splits the series into a non-recurring todo when clearing the recurrence rule", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=DAILY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: null,
                color: null,
                rrule: null,
                scheduled_at: parseAbsoluteToLocal("2030-01-05T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-05"),
            "all"
        );

        const todos = await db.todos.toArray();
        expect(todos).toHaveLength(2);
        expect(todos.find((todo) => todo.id === id)?.rrule).toBe(
            "RRULE:FREQ=DAILY;UNTIL=20300104T235959Z"
        );
        expect(todos.find((todo) => todo.id !== id)).toMatchObject({ rrule: null, recurring: 0 });
    });

    it("does not split the series when the recurrence rule is unchanged", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=DAILY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: null,
                color: null,
                rrule: "FREQ=DAILY",
                scheduled_at: parseAbsoluteToLocal("2030-01-05T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-05"),
            "all"
        );

        expect(await db.todos.toArray()).toMatchObject([{ id, rrule: "FREQ=DAILY" }]);
    });

    it("preserves past completion and transfers completion at the split boundary to the new series", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=DAILY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.recurrence_exceptions.bulkAdd([
            {
                id: "past",
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-02",
                is_cancelled: 0,
                overrides: { completed_at: Date.parse("2030-01-02T19:00:00Z") }
            },
            {
                id: "future",
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-05",
                is_cancelled: 0,
                overrides: { completed_at: Date.parse("2030-01-05T19:00:00Z") }
            }
        ]);

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: null,
                color: null,
                rrule: "FREQ=WEEKLY",
                scheduled_at: parseAbsoluteToLocal("2030-01-05T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-05"),
            "all"
        );

        const replica = (await db.todos.toArray()).find((todo) => todo.id !== id);
        expect(replica).toBeDefined();
        expect(await db.recurrence_exceptions.get("past")).toMatchObject({
            recurrenceable_id: id,
            overrides: { completed_at: Date.parse("2030-01-02T19:00:00Z") }
        });
        expect(
            await db.recurrence_exceptions.get({
                recurrenceable_type: "todo",
                recurrenceable_id: replica!.id,
                occurs_at: "2030-01-05"
            })
        ).toMatchObject({
            recurrenceable_id: replica!.id,
            overrides: { completed_at: Date.parse("2030-01-05T19:00:00Z") }
        });
    });

    it("transfers future cancellations and resets edited exceptions when splitting the series", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=DAILY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.recurrence_exceptions.bulkAdd([
            {
                id: "past",
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-02",
                is_cancelled: 1,
                overrides: {}
            },
            {
                id: "future",
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-05",
                is_cancelled: 1,
                overrides: { title: "Old title" }
            },
            {
                id: "edited",
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-06",
                is_cancelled: 0,
                overrides: { title: "Old title" }
            }
        ]);

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: null,
                color: null,
                rrule: "FREQ=WEEKLY",
                scheduled_at: parseAbsoluteToLocal("2030-01-05T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-05"),
            "all"
        );

        const replica = (await db.todos.toArray()).find((todo) => todo.id !== id);
        expect(replica).toBeDefined();
        expect(await db.recurrence_exceptions.get("past")).toMatchObject({
            recurrenceable_id: id,
            is_cancelled: 1
        });
        expect(
            await db.recurrence_exceptions.get({
                recurrenceable_type: "todo",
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
                recurrenceable_type: "todo",
                recurrenceable_id: replica!.id,
                occurs_at: "2030-01-06"
            })
        ).toBeUndefined();
    });

    it("transfers positions at and after the split boundary while preserving earlier positions", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=DAILY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.todo_positions.bulkAdd([
            { id: "past", todo_id: id, date: "2030-01-01", position: 1 },
            { id: "boundary", todo_id: id, date: "2030-01-02", position: 2 },
            { id: "future", todo_id: id, date: "2030-01-03", position: 3 }
        ]);

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: null,
                color: null,
                rrule: "FREQ=WEEKLY",
                scheduled_at: parseAbsoluteToLocal("2030-01-02T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-02"),
            "all"
        );

        const replica = (await db.todos.toArray()).find((todo) => todo.id !== id);
        expect(replica).toBeDefined();
        expect(await db.todo_positions.get("past")).toEqual({
            id: "past",
            owner: ":unauthorized:",
            todo_id: id,
            date: "2030-01-01",
            position: 1
        });
        expect(
            await db.todo_positions.get({ todo_id: replica!.id, date: "2030-01-02" })
        ).toMatchObject({
            todo_id: replica!.id,
            date: "2030-01-02",
            position: 2
        });
        expect(
            await db.todo_positions.get({ todo_id: replica!.id, date: "2030-01-03" })
        ).toMatchObject({
            todo_id: replica!.id,
            date: "2030-01-03",
            position: 3
        });
    });

    it("resets transferred positions when changing the recurrence rule and date", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=DAILY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.todo_positions.add({
            id: "position",
            todo_id: id,
            date: "2030-01-03",
            position: 1
        });

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: null,
                color: null,
                rrule: "FREQ=WEEKLY",
                scheduled_at: parseAbsoluteToLocal("2030-01-03T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-02"),
            "all"
        );

        expect(await db.todos.count()).toBe(2);
        expect(await db.todo_positions.toArray()).toEqual([]);
    });

    it("resets transferred positions when changing the recurrence rule and category", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=DAILY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.categories.add({ id: "new-category", name: "Work", created_at: 0 });
        await db.todo_positions.add({
            id: "position",
            todo_id: id,
            date: "2030-01-02",
            position: 1
        });

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: "new-category",
                color: null,
                rrule: "FREQ=WEEKLY",
                scheduled_at: parseAbsoluteToLocal("2030-01-02T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-02"),
            "all"
        );

        expect(await db.todos.count()).toBe(2);
        expect(await db.todo_positions.toArray()).toEqual([]);
    });

    it("resets only the affected position when moving an occurrence to another date", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=DAILY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.todo_positions.bulkAdd([
            { id: "position", todo_id: id, date: "2030-01-02", position: 1 },
            { id: "other-date", todo_id: id, date: "2030-01-04", position: 2 }
        ]);

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: null,
                color: null,
                rrule: "FREQ=DAILY",
                scheduled_at: parseAbsoluteToLocal("2030-01-03T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-02"),
            "this"
        );

        expect(await db.todo_positions.toArray()).toEqual([
            {
                id: "other-date",
                owner: ":unauthorized:",
                todo_id: id,
                date: "2030-01-04",
                position: 2
            }
        ]);
        expect(await db.recurrence_exceptions.toArray()).toMatchObject([
            {
                occurs_at: "2030-01-02",
                overrides: { scheduled_at: Date.parse("2030-01-03T18:00:00Z") }
            }
        ]);
    });

    it("resets only the affected position when changing an occurrence category", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=DAILY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.categories.add({ id: "new-category", name: "Work", created_at: 0 });
        await db.todo_positions.bulkAdd([
            { id: "position", todo_id: id, date: "2030-01-02", position: 1 },
            { id: "other-date", todo_id: id, date: "2030-01-04", position: 2 }
        ]);

        await TodoService.update(
            id,
            {
                title: "Write notes",
                description: "For the conference",
                category_id: "new-category",
                color: null,
                rrule: "FREQ=DAILY",
                scheduled_at: parseAbsoluteToLocal("2030-01-02T18:00:00Z"),
                has_time: true,
                completed_at: null,
                notify_before: "PT30M"
            },
            parseDate("2030-01-02"),
            "this"
        );

        expect(await db.todo_positions.toArray()).toEqual([
            {
                id: "other-date",
                owner: ":unauthorized:",
                todo_id: id,
                date: "2030-01-04",
                position: 2
            }
        ]);
        expect(await db.recurrence_exceptions.toArray()).toMatchObject([
            { occurs_at: "2030-01-02", overrides: { category_id: "new-category" } }
        ]);
    });
});

describe("destroy", () => {
    it("deletes a non-recurring todo", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: null,
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.todo_positions.add({
            id: "position",
            todo_id: id,
            date: "2030-01-01",
            position: 1
        });

        await TodoService.destroy(id, null, null, "this");

        expect(await db.todos.get(id)).toBeUndefined();
        expect(await db.todo_positions.toArray()).toEqual([]);
    });

    it("cancels a single occurrence and removes only its position without deleting the series", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=WEEKLY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.todo_positions.bulkAdd([
            { id: "position", todo_id: id, date: "2030-01-08", position: 1 },
            { id: "other-date", todo_id: id, date: "2030-01-15", position: 2 }
        ]);

        await TodoService.destroy(id, parseDate("2030-01-08"), parseDate("2030-01-08"), "this");

        expect(await db.todos.get(id)).toBeDefined();
        expect(await db.recurrence_exceptions.toArray()).toMatchObject([
            {
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-08",
                is_cancelled: 1,
                overrides: {}
            }
        ]);
        expect(await db.todo_positions.toArray()).toEqual([
            {
                id: "other-date",
                owner: ":unauthorized:",
                todo_id: id,
                date: "2030-01-15",
                position: 2
            }
        ]);
    });

    it("deletes the whole series together with its exceptions and positions", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=WEEKLY",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.recurrence_exceptions.add({
            id: "exception",
            recurrenceable_type: "todo",
            recurrenceable_id: id,
            occurs_at: "2030-01-08",
            is_cancelled: 0,
            overrides: { title: "Changed" }
        });
        await db.todo_positions.add({
            id: "position",
            todo_id: id,
            date: "2030-01-08",
            position: 1
        });

        await TodoService.destroy(id, null, null, "all");

        expect(await db.todos.get(id)).toBeUndefined();
        expect(await db.recurrence_exceptions.toArray()).toEqual([]);
        expect(await db.todo_positions.toArray()).toEqual([]);
    });

    it("deletes current and future occurrences while retaining earlier exceptions and positions", async () => {
        const id = await TodoRepository.create({
            title: "Write notes",
            description: "For the conference",
            category_id: null,
            color: null,
            rrule: "FREQ=DAILY;COUNT=20",
            scheduled_at: parseAbsoluteToLocal("2030-01-01T18:00:00Z"),
            has_time: true,
            completed_at: null,
            notify_before: "PT30M"
        });
        await db.recurrence_exceptions.bulkAdd([
            {
                id: "past",
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-02",
                is_cancelled: 0,
                overrides: { title: "Past" }
            },
            {
                id: "future",
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-09",
                is_cancelled: 0,
                overrides: { title: "Future" }
            },
            {
                id: "later",
                recurrenceable_type: "todo",
                recurrenceable_id: id,
                occurs_at: "2030-01-10",
                is_cancelled: 0,
                overrides: {}
            }
        ]);
        await db.todo_positions.bulkAdd([
            { id: "past", todo_id: id, date: "2030-01-02", position: 1 },
            { id: "boundary", todo_id: id, date: "2030-01-09", position: 2 },
            { id: "future", todo_id: id, date: "2030-01-10", position: 3 }
        ]);

        await TodoService.destroy(
            id,
            parseDate("2030-01-08"),
            parseDate("2030-01-09"),
            "following"
        );

        expect(await db.todos.get(id)).toMatchObject({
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
                    recurrenceable_type: "todo",
                    recurrenceable_id: id,
                    occurs_at: "2030-01-08"
                })
                .first()
        ).toMatchObject({ is_cancelled: 1 });
        expect(await db.todo_positions.toArray()).toEqual([
            { id: "past", owner: ":unauthorized:", todo_id: id, date: "2030-01-02", position: 1 }
        ]);
    });
});
