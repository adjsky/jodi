import { untracked_transactions } from "./tracking.ts";

import type { DBCoreTransaction, Dexie } from "dexie";

export function register_auto_owner_middleware(db: Dexie): void {
    db.use({
        stack: "dbcore",
        name: "AutoOwnerMiddleware",
        create(core) {
            const transaction_owners = new WeakMap<DBCoreTransaction, string>();

            return {
                ...core,
                transaction(stores, mode, options) {
                    const transaction = core.transaction(stores, mode, options);

                    if (mode === "readwrite") {
                        transaction_owners.set(transaction, db.sync.current_user_id);
                    }

                    return transaction;
                },
                table(name) {
                    const table = core.table(name);

                    if (name.startsWith("$") || db.sync.options.ignore.includes(name)) {
                        return table;
                    }

                    return {
                        ...table,
                        mutate(request) {
                            const owner = transaction_owners.get(request.trans);

                            if (
                                !owner ||
                                untracked_transactions.has(request.trans) ||
                                (request.type !== "add" && request.type !== "put")
                            ) {
                                return table.mutate(request);
                            }

                            for (const value of request.values) {
                                if (value.owner === undefined) {
                                    value.owner = owner;
                                }
                            }

                            return table.mutate(request);
                        }
                    };
                }
            };
        }
    });
}
