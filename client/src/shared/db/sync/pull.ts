import { api } from "#shared/api/client.ts";
import { noop } from "#shared/lib/function/noop.ts";
import PullChanges from "#wayfinder/actions/App/Domain/Sync/Actions/PullChanges.ts";
import z from "zod";

import { untracked_transactions } from "./tracking.ts";
import { UNAUTHORIZED } from "./user.ts";

import type Dexie from "dexie";

export class PullManager {
    #db: Dexie;

    running: boolean;

    constructor(db: Dexie) {
        this.#db = db;
        this.running = false;
    }

    async pull(signal: AbortSignal): Promise<void> {
        if (!navigator.onLine) {
            return;
        }

        const user_id = this.#db.sync.current_user_id;

        if (user_id === UNAUTHORIZED.id || signal.aborted) {
            return;
        }

        this.running = true;

        let tx_aborter = noop;

        try {
            const state = await this.#db.$sync_state.get("current");
            const cursor = state?.cursor ?? null;

            const result = await this.#fetch(cursor, signal);

            await this.#db.transaction(
                "rw",
                [
                    ...this.#db.tables.filter(
                        (table) =>
                            !table.name.startsWith("$") &&
                            !this.#db.sync.options.ignore.includes(table.name)
                    ),
                    this.#db.$outbox,
                    this.#db.$sync_state
                ],
                async (tx) => {
                    untracked_transactions.add(tx.idbtrans);

                    signal.throwIfAborted();
                    tx_aborter = () => tx.abort();

                    signal.addEventListener("abort", tx_aborter, { once: true });

                    await Promise.all(
                        result.changes.map(async (change) => this.#process_change(change))
                    );

                    await this.#db.$sync_state.put({
                        id: "current",
                        user_id,
                        cursor: result.cursor
                    });
                }
            );
        } catch (e) {
            if (!signal.aborted) {
                console.error("[DexieSync] Pull failed: ", e);
                throw e;
            }
        } finally {
            this.running = false;
            signal.removeEventListener("abort", tx_aborter);
        }
    }

    async #fetch(
        cursor: number | null,
        signal: AbortSignal
    ): Promise<App.Domain.Sync.Data.Output.PullChangesResultData> {
        const { url, method } = PullChanges({ query: { cursor } });

        return api(url, { method, signal, context: { background: true } }).json(
            z.object({
                changes: z.array(
                    z.object({
                        table: z.string(),
                        recordId: z.string(),
                        state: z.record(z.string(), z.any()).nullable()
                    })
                ),
                cursor: z.int()
            })
        );
    }

    async #process_change(change: App.Domain.Sync.Data.Output.SyncChangeData) {
        const table = this.#db.table(change.table);

        const pending_outbox = await this.#db.$outbox.get([change.table, change.recordId]);

        if (pending_outbox) {
            return;
        }

        if (change.state === null) {
            await table.delete(change.recordId);
        } else {
            await table.put(change.state);
        }
    }
}
