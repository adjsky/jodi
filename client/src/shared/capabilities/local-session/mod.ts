import { SessionCache } from "#entities/user/mod.ts";
import { db } from "#shared/db/dexie.ts";
import { goto } from "$app/navigation";
import { resolve } from "$app/paths";

import { AuthTokenStorage } from "../auth-token-storage/mod.ts";
import { Reminder } from "../reminder/mod.svelte.ts";
import { TabReloader } from "../tab-reloader/mod.ts";

let is_ending_session = false;

async function start(session: App.Domain.Identity.Data.Output.AuthSessionData): Promise<void> {
    if (session.token) {
        await AuthTokenStorage.set(session.token);
    }

    const same_sync_user = await db.sync.is_owned_by(session.user.id);

    if (!same_sync_user) {
        await Reminder.clear();
    }

    await Reminder.resume();
    await db.sync.start(session.user.id);

    await SessionCache.set({
        user: session.user,
        pushSubscription: session.pushSubscription
    });

    TabReloader.reload_others();
}

async function end(reason: "lost-session" | "logout"): Promise<boolean> {
    if (is_ending_session) return false;

    is_ending_session = true;

    try {
        await Promise.all([
            AuthTokenStorage.remove(),
            SessionCache.reset(),
            Reminder.pause({ reset: reason === "logout" }),
            db.sync.stop({ reset: reason === "logout" })
        ]);

        TabReloader.reload_others();

        await goto(resolve("login"));
    } catch (e) {
        console.error("[LocalSession] Failed to end the session: ", e);
        return false;
    } finally {
        is_ending_session = false;
    }

    return true;
}

export const LocalSession = {
    start,
    end
};
