import { api } from "#shared/api/client.ts";
import { noop } from "#shared/lib/function/noop.ts";
import PushChanges from "#wayfinder/actions/App/Domain/Sync/Actions/PushChanges.ts";
import { isNetworkError } from "ky";
import { isDeepEqual } from "remeda";
import z from "zod";

import { untracked_transactions } from "./tracking.ts";
import { UNAUTHORIZED } from "./user.ts";

import type { Outbox } from "../tables/outbox.ts";
import type Dexie from "dexie";

type PushManagerOptions = {
    on_outbox_change: VoidFunction;
};

export class PushManager {
    #db: Dexie;
    #options: PushManagerOptions;

    constructor(db: Dexie, options?: Partial<PushManagerOptions>) {
        this.#db = db;
        this.#options = { on_outbox_change: noop, ...options };
    }

    async push(signal: AbortSignal): Promise<void> {
        if (
            !navigator.onLine ||
            this.#db.sync.current_user_id === UNAUTHORIZED.id ||
            signal.aborted
        ) {
            return;
        }

        let tx_aborter = noop;

        try {
            const outbox = await this.#db.$outbox.toArray();

            if (outbox.length === 0) {
                return;
            }

            const result = await this.#fetch(outbox, signal);
            const conflicts = new Map(result.conflicts.map((c) => [c.operationId, c.state]));

            const has_new_operations = await this.#db.transaction(
                "rw",
                [...new Set(outbox.map((o) => o.table)), this.#db.$outbox],
                async (tx) => {
                    untracked_transactions.add(tx.idbtrans);

                    signal.throwIfAborted();
                    tx_aborter = () => tx.abort();

                    signal.addEventListener("abort", tx_aborter, { once: true });

                    const results = await Promise.all(
                        outbox.map(async (outbox) =>
                            this.#process_outbox_entry(outbox, conflicts.get(outbox.operation_id))
                        )
                    );

                    return results.some(Boolean);
                }
            );

            if (has_new_operations && !signal.aborted) {
                this.#options.on_outbox_change();
            }
        } catch (e) {
            if (!isNetworkError(e) && !signal.aborted) {
                console.error("[DexieSync] Push failed: ", e);
            }
        } finally {
            signal.removeEventListener("abort", tx_aborter);
        }
    }

    async #fetch(
        outbox: Outbox[],
        signal: AbortSignal
    ): Promise<App.Domain.Sync.Data.Output.PushChangesResultData> {
        const { url, method } = PushChanges();

        return api(url, {
            method,
            signal,
            context: { background: true },
            retry: {
                methods: ["post"],
                retryOnTimeout: true
            },
            json: {
                changes: outbox.map((o) => ({
                    table: o.table,
                    recordId: o.record_id,
                    operationId: o.operation_id,
                    assumedMasterState: o.assumed_master_state,
                    clientState: o.client_state
                }))
            }
        }).json(
            z.object({
                conflicts: z.array(
                    z.object({
                        operationId: z.string(),
                        state: z.record(z.string(), z.any()).nullable()
                    })
                )
            })
        );
    }

    async #process_outbox_entry(
        outbox: Outbox,
        conflict_state: Record<string, unknown> | null | undefined
    ) {
        const pending = await this.#db.$outbox.get([outbox.table, outbox.record_id]);

        if (!pending || pending.operation_id !== outbox.operation_id) {
            return false;
        }

        const table = this.#db.table(outbox.table);

        if (conflict_state !== undefined && !isDeepEqual(conflict_state, outbox.client_state)) {
            if (conflict_state === null) {
                await table.delete(outbox.record_id);
            } else {
                await table.put(conflict_state);
            }

            await this.#db.$outbox.delete([outbox.table, outbox.record_id]);

            return false;
        }

        const record = await table.get(outbox.record_id);
        const current = record ?? null;

        if (!isDeepEqual(current, outbox.client_state)) {
            await this.#db.$outbox.put({
                ...pending,
                operation_id: crypto.randomUUID(),
                assumed_master_state: outbox.client_state,
                client_state: current
            });

            return true;
        }

        await this.#db.$outbox.delete([outbox.table, outbox.record_id]);

        return false;
    }
}
