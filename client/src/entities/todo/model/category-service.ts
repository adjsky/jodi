import { db } from "#shared/db/dexie.ts";

import { CategoryRepository } from "./category-repository.ts";

async function destroy(id: string): Promise<void> {
    await db.transaction("rw", [db.categories, db.todos, db.recurrence_exceptions], () =>
        Promise.all([
            db.todos.where("category_id").equals(id).modify({ category_id: null }),
            db.recurrence_exceptions
                .where("[recurrenceable_type+overrides.category_id]")
                .equals(["todo", id])
                .modify((exception) => {
                    if (exception.recurrenceable_type === "todo") {
                        exception.overrides.category_id = null;
                    }
                }),
            CategoryRepository.destroy(id)
        ])
    );
}

export const CategoryService = {
    destroy
};
