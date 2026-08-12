import { noop } from "#shared/lib/function/noop.ts";
import { Dexie } from "dexie";
import { err, fromSafePromise, ok } from "resulto";
import { match, P } from "ts-pattern";

import { untracked_transactions } from "./tracking.ts";

import type { Outbox } from "#shared/db/tables/outbox.ts";
import type { DBCoreMutateRequest, DBCoreTable } from "dexie";
import type { AsyncResult } from "resulto";

type OutboxMiddlewareOptions = {
    on_outbox_change: VoidFunction;
};

export function register_outbox_middleware(db: Dexie, options?: OutboxMiddlewareOptions): void {
    const { on_outbox_change = noop } = options ?? {};

    db.use({
        stack: "dbcore",
        name: "OutboxMiddleware",
        level: 1,
        create(core) {
            return {
                ...core,
                transaction(stores, mode, options) {
                    const ignored = db.sync.options.ignore;

                    const needs_outbox =
                        mode === "readwrite" &&
                        !stores.includes("$outbox") &&
                        stores.some((name) => !name.startsWith("$") && !ignored.includes(name));

                    const transaction = core.transaction(
                        needs_outbox ? [...stores, "$outbox"] : stores,
                        mode,
                        options
                    );

                    return transaction;
                },
                table(name) {
                    const ignored = db.sync.options.ignore;
                    const table = core.table(name);
                    const outbox = core.table("$outbox");

                    if (name.startsWith("$") || ignored.includes(name)) {
                        return table;
                    }

                    return {
                        ...table,
                        async mutate(request) {
                            const tx = request.trans as IDBTransaction;

                            if (
                                tx.mode === "versionchange" ||
                                untracked_transactions.has(request.trans)
                            ) {
                                return table.mutate(request);
                            }

                            const keys_result = await Dexie.Promise.resolve(
                                get_keys(table, request)
                            );

                            if (keys_result.isErr()) {
                                console.warn(
                                    `[DexieSync] Table ${name} has non-string primary key. Skipping change tracking.`
                                );

                                return table.mutate(request);
                            }

                            const keys = keys_result.value;

                            const [current, pending] = await Promise.all([
                                table.getMany({
                                    trans: request.trans,
                                    keys
                                }),
                                outbox.getMany({
                                    trans: request.trans,
                                    keys: keys.map((id) => [name, id])
                                })
                            ]);

                            const mutate_result = await table.mutate(request);

                            const entries: Outbox[] = keys.flatMap((id, idx) => {
                                if (mutate_result.failures[idx] || pending[idx]) {
                                    return [];
                                }

                                return [
                                    {
                                        table: name,
                                        record_id: id,
                                        operation_id: crypto.randomUUID(),
                                        assumed_master_state: current[idx] ?? null,
                                        client_state:
                                            request.type === "add" || request.type === "put"
                                                ? request.values[idx]
                                                : null
                                    }
                                ];
                            });

                            if (mutate_result.numFailures < keys.length) {
                                tx.addEventListener("complete", on_outbox_change, { once: true });
                            }

                            if (entries.length === 0) {
                                return mutate_result;
                            }

                            try {
                                const outbox_mutate_result = await outbox.mutate({
                                    type: "put",
                                    trans: request.trans,
                                    values: entries
                                });

                                if (outbox_mutate_result.numFailures) {
                                    throw Object.values(outbox_mutate_result.failures)[0];
                                }
                            } catch (error) {
                                request.trans.abort();
                                throw error;
                            }

                            return mutate_result;
                        }
                    };
                }
            };
        }
    });
}

function get_keys(
    table: DBCoreTable,
    request: DBCoreMutateRequest
): AsyncResult<string[], "invalid_key"> {
    return fromSafePromise(
        match(request)
            .with(
                { type: P.union("add", "put") },
                async (r) =>
                    r.keys ??
                    r.values.map((document) => table.schema.primaryKey.extractKey?.(document))
            )
            .with({ type: "delete" }, async (r) => r.keys)
            .with({ type: "deleteRange" }, async (r) => {
                const { result } = await table.query({
                    trans: r.trans,
                    values: false,
                    query: {
                        index: table.schema.primaryKey,
                        range: r.range
                    }
                });
                return result;
            })
            .exhaustive()
    ).andThen((keys) => {
        const mapped_keys = [];

        for (const key of keys) {
            if (typeof key === "string") {
                mapped_keys.push(key);
            } else {
                return err("invalid_key");
            }
        }

        return ok(mapped_keys);
    });
}
