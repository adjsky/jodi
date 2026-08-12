import * as Capacitor from "#app/init/capacitor.ts";
import * as i18n from "#app/init/i18n.ts";
import * as Reminder from "#app/init/reminder.ts";
import * as Sync from "#app/init/sync.ts";
import { SessionCache } from "#entities/user/model/session-cache.svelte.ts";
import { NotificationCoordinator } from "#shared/capabilities/notification-coordinator/mod.svelte.ts";
import { SecureStorage } from "#shared/capabilities/secure-storage/mod.ts";
import { TabReloader } from "#shared/capabilities/tab-reloader/mod.ts";

import type { ClientInit } from "@sveltejs/kit/hooks";

export const init: ClientInit = async () => {
    TabReloader.init();
    i18n.init();
    await Promise.all([SecureStorage.init(), SessionCache.init(), Capacitor.init()]);
    await Sync.init();
    await Promise.all([Reminder.init(), NotificationCoordinator.init()]);
};
