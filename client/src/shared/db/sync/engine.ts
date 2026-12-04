import { PLATFORM } from "#shared/cfg/capacitor.ts";
import { noop } from "#shared/lib/function/noop.ts";

import { register_auto_id_middleware } from "./auto-id.ts";
import { register_auto_owner_middleware } from "./auto-owner.ts";
import { register_outbox_middleware } from "./outbox.ts";
import { PullManager } from "./pull.ts";
import { PushManager } from "./push.ts";
import { untracked_transactions } from "./tracking.ts";
import { UNAUTHORIZED } from "./user.ts";

import type { Dexie } from "dexie";

type SyncEngineOptions = {
    ignore: string[];
};

export class SyncEngine {
    current_user_id: string;
    options: SyncEngineOptions;

    #db: Dexie;
    #pull_manager: PullManager;
    #push_manager: PushManager;
    #controller: AbortController;
    #pending_pull: Promise<void> | null;
    #queue = Promise.resolve();

    constructor(db: Dexie) {
        register_auto_id_middleware(db);
        register_auto_owner_middleware(db);

        register_outbox_middleware(db, {
            on_outbox_change: () => {
                void this.#push().catch(noop);
            }
        });

        this.#db = db;
        this.#pull_manager = new PullManager(db);
        this.#push_manager = new PushManager(db, {
            on_outbox_change: () => {
                void this.#push().catch(noop);
            }
        });
        this.#controller = new AbortController();
        this.#pending_pull = null;

        this.current_user_id = UNAUTHORIZED.id;
        this.options = { ignore: [] };
    }

    get running(): boolean {
        return this.#pull_manager.running;
    }

    async start(user_id: string): Promise<void> {
        this.current_user_id = user_id;

        await this.#enqueue(
            async () => {
                const state = await this.#db.$sync_state.get("current");

                if (state && state.user_id !== user_id) {
                    await this.#reset_db();
                }

                if (!state || state.user_id !== user_id) {
                    await this.#db.$sync_state.put({ id: "current", user_id, cursor: null });
                }
            },
            { cancellable: false }
        );

        window.addEventListener(
            "online",
            async () => {
                await this.#push().catch(noop);
                await this.run().catch(noop);
            },
            { signal: this.#controller.signal }
        );

        await this.#push();

        return this.run();
    }

    async stop(options?: { reset?: boolean }): Promise<void> {
        this.#controller.abort();
        this.#controller = new AbortController();

        this.#pending_pull = null;
        this.current_user_id = UNAUTHORIZED.id;

        if (options?.reset) {
            await this.#enqueue(() => this.#reset_db(), { cancellable: false });
        }
    }

    run(): Promise<void> {
        if (this.#pending_pull) {
            return this.#pending_pull;
        }

        const pending = this.#enqueue(async (signal) => {
            const state = await this.#db.$sync_state.get("current");

            if (state?.user_id !== this.current_user_id) {
                return;
            }

            return this.#pull_manager.pull(signal);
        }).finally(() => {
            if (this.#pending_pull === pending) {
                this.#pending_pull = null;
            }
        });

        this.#pending_pull = pending;

        return pending;
    }

    configure(options: Partial<SyncEngineOptions>): void {
        this.options = { ...this.options, ...options };
    }

    async is_owned_by(user_id: string): Promise<boolean> {
        const state = await this.#db.$sync_state.get("current");
        return state?.user_id === user_id;
    }

    async #reset_db() {
        const tables = this.#db.tables.filter((table) => !this.options.ignore.includes(table.name));

        await this.#db.transaction("rw", tables, async (tx) => {
            untracked_transactions.add(tx.idbtrans);
            await Promise.all(tables.map((table) => table.clear()));
        });
    }

    #push() {
        return this.#enqueue(async (signal) => {
            const state = await this.#db.$sync_state.get("current");

            if (state?.user_id !== this.current_user_id) {
                return;
            }

            return this.#push_manager.push(signal);
        });
    }

    #enqueue(
        operation: (signal: AbortSignal) => Promise<void>,
        options?: { cancellable?: boolean }
    ): Promise<void> {
        const { cancellable = true } = options ?? {};
        const { signal } = this.#controller;

        const pending = this.#queue.then(async () => {
            if (PLATFORM !== "web") {
                return operation(signal);
            }

            return navigator.locks
                .request(
                    `sync:${this.#db.name}`,
                    { signal: cancellable ? signal : undefined },
                    () => operation(signal)
                )
                .catch((e) => {
                    if (!cancellable || !signal.aborted) {
                        throw e;
                    }
                });
        });

        this.#queue = pending.catch(noop);

        return pending;
    }
}
