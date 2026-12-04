import { registerPlugin } from "@capacitor/core";

import type { LocalNotificationsPlugin, RemindersPlugin } from "./definitions.ts";

type NativePlugin = Omit<LocalNotificationsPlugin, "reminders"> & RemindersPlugin;

const plugin = registerPlugin<NativePlugin>("LocalNotifications", {
    web: () => import("./web.ts").then((module) => new module.LocalNotificationsWeb())
});

export const LocalNotifications: LocalNotificationsPlugin = {
    checkPermissions: () => plugin.checkPermissions(),
    requestPermissions: () => plugin.requestPermissions(),
    openSettings: () => plugin.openSettings(),
    configure: (options) => plugin.configure(options),
    reminders: {
        set: (reminder) => plugin.set(reminder),
        remove: (options) => plugin.remove(options),
        getCompletions: () => plugin.getCompletions(),
        removeCompletions: (options) => plugin.removeCompletions(options),
        pause: (options) => plugin.pause(options),
        resume: () => plugin.resume(),
        clear: () => plugin.clear(),
        addListener: (eventName, listener) => plugin.addListener(eventName, listener)
    }
};

export type * from "./definitions.ts";
