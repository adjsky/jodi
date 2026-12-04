import { db } from "#shared/db/dexie.ts";
import Dexie from "dexie";
import { v5 as uuidv5 } from "uuid";

import type { CalendarDate } from "@internationalized/date";
import type { TodoPosition } from "#shared/db/tables/todo-positions.ts";
import type { Except } from "type-fest";

function generate_id(todo_id: string, date: string): string {
    return uuidv5(`todo_positions:${date}`, todo_id);
}

function list(date: CalendarDate): Promise<TodoPosition[]> {
    return db.todo_positions.where({ date: date.toString() }).toArray();
}

async function upsert(positions: Except<TodoPosition, "id">[]): Promise<void> {
    await db.transaction("rw", db.todo_positions, () =>
        db.todo_positions.bulkPut(
            positions.map((position) => ({
                ...position,
                id: generate_id(position.todo_id, position.date)
            }))
        )
    );
}

async function destroy_all(id: string): Promise<void> {
    await db.todo_positions
        .where("[todo_id+date]")
        .between([id, Dexie.minKey], [id, Dexie.maxKey])
        .delete();
}

async function destroy_for_date(id: string, date: CalendarDate): Promise<void> {
    await db.todo_positions.where("[todo_id+date]").equals([id, date.toString()]).delete();
}

async function destroy_from_date(id: string, from: CalendarDate): Promise<void> {
    await db.todo_positions
        .where("[todo_id+date]")
        .between([id, from.toString()], [id, Dexie.maxKey])
        .delete();
}

function transfer(id: string, new_id: string, from: CalendarDate): Promise<number> {
    return db.todo_positions
        .where("[todo_id+date]")
        .between([id, from.toString()], [id, Dexie.maxKey])
        .modify((position) => {
            position.todo_id = new_id;
            position.id = generate_id(new_id, position.date);
        });
}

export const TodoPositionRepository = {
    list,
    upsert,
    destroy_all,
    destroy_for_date,
    destroy_from_date,
    transfer
};
