import { App } from "@capacitor/app";
import { LocalNotifications } from "@jodi/capacitor-local-notifications";
import { getLocale } from "#paraglide/runtime.js";
import { PLATFORM } from "#shared/cfg/capacitor.ts";
import { from_db_boolean } from "#shared/db/boolean.ts";
import { db } from "#shared/db/dexie.ts";
import { noop } from "#shared/lib/function/noop.ts";
import { SvelteMap } from "svelte/reactivity";
import { v5 as uuidv5 } from "uuid";

import type { Todo } from "#shared/db/tables/todos.ts";
import type { EntityTable } from "dexie";

let reminder_queue = Promise.resolve();
let import_queue = Promise.resolve();

async function init(): Promise<void> {
    if (PLATFORM === "web") return;

    register_reminder_hooks();

    $effect.root(() => {
        $effect(() => {
            void LocalNotifications.configure({ locale: getLocale() });
        });
    });

    await Promise.all([
        LocalNotifications.reminders.addListener("completion", enqueue_import_completions),
        App.addListener("appStateChange", ({ isActive }) => {
            if (isActive) void enqueue_import_completions();
        })
    ]);

    await enqueue_import_completions();
}

function enqueue_import_completions() {
    import_queue = import_queue
        .then(() => import_completions())
        .catch((e) => {
            console.error("[Reminder] Completion import failed:", e);
        });

    return import_queue;
}

function enqueue_reminder_operation(operation: () => Promise<void>) {
    const result = reminder_queue.then(operation);
    reminder_queue = result.catch(noop);
    return result;
}

async function import_completions() {
    const { completions } = await LocalNotifications.reminders.getCompletions();

    if (completions.length === 0) {
        return;
    }

    const imported = await db.transaction(
        "rw",
        [db.recurrence_exceptions, db.todos, db.sessions],
        async () => {
            const session = await db.sessions.get("current");

            if (!session) {
                return false;
            }

            await Promise.all(
                completions.map(async (completion) => {
                    const todo = await db.todos.get(completion.todoId);

                    if (!todo) {
                        return;
                    }

                    if (todo.rrule !== null && completion.occursAt) {
                        const existing = await db.recurrence_exceptions.get({
                            recurrenceable_type: "todo",
                            occurs_at: completion.occursAt,
                            recurrenceable_id: completion.todoId
                        });

                        await db.recurrence_exceptions.put({
                            id: uuidv5(
                                `recurrence_exceptions:todo:${completion.occursAt}`,
                                completion.todoId
                            ),
                            recurrenceable_type: "todo",
                            recurrenceable_id: completion.todoId,
                            is_cancelled: existing?.is_cancelled ?? 0,
                            occurs_at: completion.occursAt,
                            overrides: {
                                ...existing?.overrides,
                                completed_at: completion.completedAt
                            }
                        });
                    }

                    if (todo.rrule === null && completion.occursAt === null) {
                        await db.todos.update(completion.todoId, {
                            completed_at: completion.completedAt
                        });
                    }
                })
            );

            return true;
        }
    );

    if (imported) {
        await LocalNotifications.reminders.removeCompletions({ ids: completions.map((c) => c.id) });
    }
}

function register_reminder_hooks() {
    type Kind = "todo" | "event";

    const batches = new WeakMap<IDBTransaction, Map<string, { kind: Kind; id: string }>>();

    async function schedule(targets: { kind: Kind; id: string }[]) {
        const results = await Promise.allSettled(
            targets.map(({ kind, id }) =>
                kind === "todo" ? schedule_todo(id) : schedule_event(id)
            )
        );

        for (const result of results) {
            if (result.status === "rejected") {
                console.error("[Reminder] Scheduling failed: ", result.reason);
            }
        }
    }

    function enqueue(tx: IDBTransaction, target: { kind: Kind; id: string }) {
        let batch = batches.get(tx);

        if (!batch) {
            const targets = new SvelteMap<string, { kind: Kind; id: string }>();

            batch = targets;
            batches.set(tx, targets);

            tx.addEventListener(
                "complete",
                () => {
                    reminder_queue = reminder_queue.then(() =>
                        schedule(Array.from(targets.values()))
                    );
                },
                { once: true }
            );
        }

        batch.set(`${target.kind}:${target.id}`, target);
    }

    function observe<T extends { id: string }>(
        table: EntityTable<T, "id">,
        target: (record: T) => { kind: Kind; id: string }
    ) {
        table.hook("creating", function (this, _, record, tx) {
            this.onsuccess = (id) => {
                enqueue(tx.idbtrans, target({ ...record, id }));
            };
        });

        table.hook("updating", function (this, _, __, record, tx) {
            this.onsuccess = (updated) => {
                enqueue(tx.idbtrans, target(record));
                enqueue(tx.idbtrans, target(updated));
            };
        });

        table.hook("deleting", function (this, _key, record, tx) {
            if (!record) {
                return;
            }

            this.onsuccess = () => {
                enqueue(tx.idbtrans, target(record));
            };
        });
    }

    observe(db.todos, (todo) => ({ kind: "todo", id: todo.id }));
    observe(db.events, (event) => ({ kind: "event", id: event.id }));
    observe(db.recurrence_exceptions, (exception) => ({
        kind: exception.recurrenceable_type,
        id: exception.recurrenceable_id
    }));
}

async function schedule_todo(id: string) {
    function get_notify_before(todo: Todo) {
        return todo.has_time && !todo.completed_at ? todo.notify_before : null;
    }

    const reminder = await db.transaction("r", [db.todos, db.recurrence_exceptions], async () => {
        const todo = await db.todos.get(id);

        if (!todo) {
            return null;
        }

        const exceptions = await db.recurrence_exceptions
            .where({
                recurrenceable_type: "todo",
                recurrenceable_id: id
            })
            .toArray();

        return {
            ...todo,
            startAt: todo.scheduled_at,
            notifyBefore: get_notify_before(todo),
            exceptions: exceptions
                .filter((e) => e.recurrenceable_type === "todo")
                .map((e) => ({
                    occursAt: e.occurs_at,
                    isCancelled: from_db_boolean(e.is_cancelled),
                    title: e.overrides.title,
                    startAt: e.overrides.scheduled_at,
                    notifyBefore: get_notify_before({ ...todo, ...e.overrides })
                }))
        };
    });

    if (reminder) {
        await LocalNotifications.reminders.set({ kind: "todo", ...reminder });
    } else {
        await LocalNotifications.reminders.remove({ kind: "todo", id });
    }
}

async function schedule_event(id: string) {
    if (PLATFORM === "web") return;

    const reminder = await db.transaction("r", [db.events, db.recurrence_exceptions], async () => {
        const event = await db.events.get(id);

        if (!event) {
            return null;
        }

        const exceptions = await db.recurrence_exceptions
            .where({
                recurrenceable_type: "event",
                recurrenceable_id: id
            })
            .toArray();

        return {
            ...event,
            startAt: event.starts_at,
            notifyBefore: event.notify_before,
            exceptions: exceptions
                .filter((e) => e.recurrenceable_type === "event")
                .map((e) => ({
                    occursAt: e.occurs_at,
                    isCancelled: from_db_boolean(e.is_cancelled),
                    title: e.overrides.title,
                    startAt: e.overrides.starts_at,
                    notifyBefore: e.overrides.notify_before
                }))
        };
    });

    if (reminder) {
        await LocalNotifications.reminders.set({ kind: "event", ...reminder });
    } else {
        await LocalNotifications.reminders.remove({ kind: "event", id });
    }
}

async function resume(): Promise<void> {
    if (PLATFORM === "web") return;
    await enqueue_import_completions();
    return enqueue_reminder_operation(() => LocalNotifications.reminders.resume());
}

async function pause(options?: { reset?: boolean }): Promise<void> {
    if (PLATFORM === "web") return;
    return enqueue_reminder_operation(() => LocalNotifications.reminders.pause(options));
}

async function clear(): Promise<void> {
    if (PLATFORM === "web") return;
    return enqueue_reminder_operation(() => LocalNotifications.reminders.clear());
}

export const Reminder = {
    init,
    clear,
    resume,
    pause
};
