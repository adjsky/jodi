import { App } from "@capacitor/app";
import { SessionCache } from "#entities/user/mod.ts";
import { db } from "#shared/db/dexie.ts";
import { noop } from "#shared/lib/function/noop.ts";

export async function init(): Promise<void> {
    await App.addListener("appStateChange", ({ isActive }) => {
        if (isActive) {
            void db.sync.run().catch(noop);
        }
    });

    if (SessionCache.current) {
        void db.sync.start(SessionCache.current.user.id).catch(noop);
    }
}
