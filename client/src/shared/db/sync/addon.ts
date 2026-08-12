import { SyncEngine } from "./engine.ts";

import type { Outbox } from "../tables/outbox.ts";
import type { SyncState } from "../tables/sync-state.ts";
import type { Table } from "dexie";
import type Dexie from "dexie";

declare module "dexie" {
    interface Dexie {
        sync: SyncEngine;
        $outbox: Table<Outbox, [string, string]>;
        $sync_state: Table<SyncState, "current">;
    }
}

export function sync(db: Dexie): void {
    const engine = new SyncEngine(db);

    db.sync = engine;

    db.on("close", () => {
        void engine.stop();
    });
}
