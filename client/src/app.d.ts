/// <reference types="@unplugin-pwa/core/svelte" />
/// <reference types="@unplugin-pwa/core/info" />

declare global {
    namespace App {
        // See https://kit.svelte.dev/docs/types#app
        // for information about these interfaces

        // interface Error {}
        // interface Locals {}
        // interface PageData {}
        // interface Platform {}

        interface PageState {
            overlay?: import("#shared/capabilities/overlay/mod.svelte.ts").OverlayState;
            skip_view_transition?: boolean;
        }
    }

    interface Window {
        __JODI_APP_CONFIG__: unknown;
        __TANSTACK_QUERY_CLIENT__: import("@tanstack/query-core").QueryClient;
    }
}

export {};
