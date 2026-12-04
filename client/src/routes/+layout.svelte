<script lang="ts">
    import "../app.css";

    import { Portal } from "@ark-ui/svelte";
    import { SplashScreen } from "@capacitor/splash-screen";
    import { QueryClient, QueryClientProvider } from "@tanstack/svelte-query";
    import * as DeepLinks from "#app/init/deep-links.ts";
    import * as PWA from "#app/init/pwa.svelte.ts";
    import * as ViewTransition from "#app/init/view-transition.ts";
    import { SessionCache } from "#entities/user/mod.ts";
    import { m } from "#paraglide/messages.js";
    import { getLocale, getTextDirection } from "#paraglide/runtime.js";
    import { Swiper } from "#shared/capabilities/swiper/mod.ts";
    import { VirtualKeyboard } from "#shared/capabilities/virtual-keyboard/mod.ts";
    import { PLATFORM } from "#shared/cfg/capacitor.ts";
    import { BUILD_PLATFORM } from "$app/env/public";
    import { onMount } from "svelte";
    import { Toaster } from "svelte-sonner";
    import { pwaInfo } from "virtual:pwa-info";

    const { children } = $props();

    const query_client = new QueryClient({
        defaultOptions: {
            queries: {
                staleTime: 60_000,
                gcTime: 30 * 60_000,
                retry: false,
                refetchOnWindowFocus: false,
                refetchOnReconnect: true
            },
            mutations: {
                retry: false
            }
        }
    });

    onMount(() => {
        window.__TANSTACK_QUERY_CLIENT__ = query_client;
        void SessionCache.hydrate();
    });

    onMount(async () => {
        await DeepLinks.check_launch();
        await SplashScreen.hide();
    });

    onMount(() => {
        if (BUILD_PLATFORM !== undefined && BUILD_PLATFORM !== PLATFORM) {
            console.warn(
                `Platform mismatch: this app was built for "${BUILD_PLATFORM}" but is running on "${PLATFORM}".` +
                    "This may cause unexpected behavior. Please check your build and runtime configuration."
            );
        }
    });

    $effect.pre(() => {
        const locale = getLocale();

        document.documentElement.lang = locale;
        document.documentElement.dir = getTextDirection(locale);
    });

    ViewTransition.init();
    PWA.init();
    DeepLinks.init();

    Swiper.init();
    VirtualKeyboard.init();
</script>

<svelte:head>
    <title>{m["common.app-title"]()}</title>
    {#if PLATFORM === "web" && pwaInfo}
        <link rel="manifest" href={pwaInfo.webManifest.href} />
    {/if}
</svelte:head>

<QueryClientProvider client={query_client}>
    <Portal>
        <Toaster />
    </Portal>

    {@render children()}

    <div id="portal-root"></div>
</QueryClientProvider>
