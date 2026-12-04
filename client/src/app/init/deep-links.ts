import { App } from "@capacitor/app";
import { Capacitor } from "@capacitor/core";
import { app_config } from "#shared/cfg/app.ts";
import { goto } from "$app/navigation";
import { resolve } from "$app/paths";
import { page } from "$app/state";
import { onMount } from "svelte";

const handlers = [
    {
        pattern: new URLPattern("/invite/:code", app_config.url),
        handle: handle_invite
    }
];

export function init(): void {
    if (!Capacitor.isNativePlatform()) {
        return;
    }

    onMount(async () => {
        try {
            await App.addListener("appUrlOpen", ({ url }) => {
                void handle(url);
            });
        } catch (e) {
            console.error("[DeepLinks] Failed to initialize URL handling: ", e);
        }
    });
}

export async function check_launch(): Promise<void> {
    if (!Capacitor.isNativePlatform()) {
        return;
    }

    try {
        const launch_url = await App.getLaunchUrl();

        if (launch_url) {
            await handle(launch_url.url);
        }
    } catch (e) {
        console.error("[Capacitor] Failed to check launch URL: ", e);
    }
}

export async function handle(url: string): Promise<void> {
    try {
        for (const handler of handlers) {
            const match = handler.pattern.exec(url);

            if (match) {
                await handler.handle(match);
                return;
            }
        }
    } catch (e) {
        console.error("[DeepLinks] Failed to handle deep link: ", e);
    }
}

async function handle_invite(match: URLPatternResult) {
    const code = match.pathname.groups.code;

    if (!code) {
        return;
    }

    const path = resolve("/(auth)/invite/[code]", { code });

    if (page.url.pathname === path) {
        return;
    }

    await goto(path);
}
