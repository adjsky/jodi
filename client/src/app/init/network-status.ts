import { m } from "#paraglide/messages.js";
import { toaster } from "#shared/ui/toaster.ts";
import { onMount } from "svelte";

export function init(): void {
    onMount(() => {
        if (navigator.onLine) {
            return;
        }

        const toast_id = toaster.error(m["common.network.offline"]());

        const handle_online = () => {
            toaster.drop(toast_id);
            toaster.success(m["common.network.online"]());
        };

        window.addEventListener("online", handle_online, { once: true });

        return () => window.removeEventListener("online", handle_online);
    });
}
