import { UNGROUPED_KEY } from "../cfg/constants";

import type { TodoOccurrence } from "#entities/todo/mod.ts";

export function group_todos(todos: TodoOccurrence[]): Record<string, TodoOccurrence[]> {
    const groups: Record<string, TodoOccurrence[]> = {};

    for (const todo of todos) {
        const group = todo.category_id || UNGROUPED_KEY;

        if (!groups[group]) {
            groups[group] = [];
        }

        groups[group].push(todo);
    }

    return groups;
}
