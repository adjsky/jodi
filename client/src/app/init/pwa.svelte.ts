import { m } from "#paraglide/messages.js";
import { Push } from "#shared/capabilities/push/mod.ts";
import { PLATFORM } from "#shared/cfg/capacitor.ts";
import { toaster } from "#shared/ui/toaster.ts";
import { onMount } from "svelte";
import { fromStore } from "svelte/store";
import { useRegisterSW } from "virtual:pwa-register/svelte";

export function init(): void {
    if (PLATFORM !== "web") return;

    const { needRefresh, updateServiceWorker } = useRegisterSW({
        async onOfflineReady() {
            try {
                const cache = await caches.open("jodi-app-config");
                await cache.add(new Request("/app-config.js", { cache: "reload" }));
            } catch {
                //
            }
        }
    });

    const need_refresh = fromStore(needRefresh);

    let update_toast_shown = false;

    $effect(() => {
        if (!need_refresh.current || update_toast_shown) {
            return;
        }

        update_toast_shown = true;

        toaster.info(m["pwa-update.title"](), {
            duration: Infinity,
            action: {
                label: m["pwa-update.action"](),
                onclick() {
                    void updateServiceWorker();
                }
            }
        });
    });

    onMount(() => {
        if (!("serviceWorker" in navigator)) {
            return;
        }

        function handle_message(event: MessageEvent) {
            if (
                typeof event.data !== "object" ||
                event.data === null ||
                event.data.messageType !== "notification-clicked"
            ) {
                return;
            }

            Push.action.handle(event.data.data);
        }

        navigator.serviceWorker.addEventListener("message", handle_message);

        return () => {
            navigator.serviceWorker.removeEventListener("message", handle_message);
        };
    });
}
