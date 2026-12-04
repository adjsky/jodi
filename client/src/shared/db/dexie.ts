import Dexie from "dexie";

import { sync } from "./sync/addon.ts";

import type { Category } from "./tables/categories.ts";
import type { Event } from "./tables/events.ts";
import type { RecurrenceException } from "./tables/recurrence-exceptions.ts";
import type { Session } from "./tables/session.ts";
import type { TodoPosition } from "./tables/todo-positions.ts";
import type { Todo } from "./tables/todos.ts";
import type { EntityTable, Table } from "dexie";

export const db = new Dexie("jodi", { addons: [sync] }) as Dexie & {
    sessions: Table<Session, "current">;
    events: EntityTable<Event, "id">;
    todos: EntityTable<Todo, "id">;
    categories: EntityTable<Category, "id">;
    todo_positions: Table<TodoPosition, string>;
    recurrence_exceptions: Table<RecurrenceException, string>;
};

db.version(1).stores({
    $outbox: "[table+record_id], &operation_id",
    $sync_state: "id",
    sessions: "id",
    events: "@id, [recurring+starts_at]",
    todos: "@id, category_id, [recurring+scheduled_at]",
    categories: "@id, name, created_at",
    todo_positions: "id, date, &[todo_id+date]",
    recurrence_exceptions:
        "id, &[recurrenceable_type+recurrenceable_id+occurs_at], [recurrenceable_type+overrides.category_id]"
});

db.sync.configure({ ignore: ["sessions"] });
