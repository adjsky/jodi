import { WebPlugin } from "@capacitor/core";

import type { LocalNotificationsPlugin } from "./definitions.ts";
import type { PermissionState } from "@capacitor/core";

function permission_result(permission: NotificationPermission): { display: PermissionState } {
    return { display: permission === "default" ? "prompt" : permission };
}

export class LocalNotificationsWeb
    extends WebPlugin
    implements
        Pick<LocalNotificationsPlugin, "checkPermissions" | "requestPermissions" | "openSettings">
{
    checkPermissions(): Promise<{ display: PermissionState }> {
        const permission = typeof Notification === "undefined" ? "denied" : Notification.permission;
        return Promise.resolve(permission_result(permission));
    }

    requestPermissions(): Promise<{ display: PermissionState }> {
        if (typeof Notification === "undefined") {
            return Promise.resolve({ display: "denied" });
        }

        return Notification.requestPermission().then(permission_result);
    }

    openSettings(): Promise<void> {
        return Promise.reject(this.unimplemented("Open notification settings in your browser."));
    }
}
