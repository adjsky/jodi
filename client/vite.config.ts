/// <reference types="vitest/config" />

import { paraglideVitePlugin } from "@inlang/paraglide-js";
import { wayfinder } from "@laravel/vite-plugin-wayfinder";
import adapter from "@sveltejs/adapter-static";
import tailwindcss from "@tailwindcss/vite";
import { withPwa } from "@vite-pwa/sveltekit";
import { defineConfig } from "vite";

export default defineConfig({
    plugins: [
        wayfinder({
            command: "php ../api/artisan wayfinder:generate",
            path: "./generated/wayfinder",
            patterns: ["../api/routes/**/*.php"]
        }),
        withPwa(
            {
                adapter: adapter({ fallback: "index.html" }),
                env: { dir: ".." },
                serviceWorker: { register: false }
            },
            {
                registerType: "prompt",
                injectRegister: false,
                manifest: {
                    name: "Jodi",
                    short_name: "Jodi",
                    description: "Journal & Diary",
                    start_url: "/",
                    theme_color: "#fdf3e2",
                    background_color: "#fdf3e2",
                    display: "standalone",
                    orientation: "portrait",
                    dir: "ltr",
                    lang: "en",
                    categories: ["productivity", "lifestyle"],
                    icons: [
                        {
                            src: "/pwa-64x64.png",
                            sizes: "64x64",
                            type: "image/png"
                        },
                        {
                            src: "/pwa-96x96.png",
                            sizes: "96x96",
                            type: "image/png"
                        },
                        {
                            src: "/pwa-192x192.png",
                            sizes: "192x192",
                            type: "image/png"
                        },
                        {
                            src: "/pwa-512x512.png",
                            sizes: "512x512",
                            type: "image/png"
                        },
                        {
                            src: "/maskable-icon-512x512.png",
                            sizes: "512x512",
                            type: "image/png",
                            purpose: "maskable"
                        },
                        {
                            src: "/monochrome-icon-96x96.png",
                            sizes: "96x96",
                            type: "image/png",
                            purpose: "monochrome"
                        },
                        {
                            src: "/monochrome-icon-192x192.png",
                            sizes: "192x192",
                            type: "image/png",
                            purpose: "monochrome"
                        },
                        {
                            src: "/monochrome-icon-512x512.png",
                            sizes: "512x512",
                            type: "image/png",
                            purpose: "monochrome"
                        }
                    ]
                },
                maximumFileSizeToCacheInBytes: 3_000_000,
                generateSW: {
                    globStrict: false,
                    cleanupOutdatedCaches: true,
                    runtimeCaching: [
                        {
                            urlPattern: "/app-config.js",
                            handler: "NetworkFirst",
                            options: {
                                cacheName: "jodi-app-config",
                                fetchOptions: { cache: "no-cache" }
                            }
                        }
                    ]
                },
                kit: { spa: true, adapterFallback: "index.html" }
            }
        ),
        tailwindcss(),
        paraglideVitePlugin({
            project: "./project.inlang",
            outdir: "./generated/paraglide",
            emitTsDeclarations: true,
            strategy: ["custom-preference", "localStorage", "preferredLanguage", "baseLocale"],
            localStorageKey: "jodi-locale"
        })
    ],
    test: {
        setupFiles: ["./src/shared/lib/test/setup.ts"]
    },
    envDir: "..",
    server: {
        proxy: {
            "/.well-known/assetlinks.json": "http://jodi.localhost:8000",
            "/api": "http://jodi.localhost:8000",
            "/firebase-messaging-sw.js": "http://jodi.localhost:8000",
            "/health": "http://jodi.localhost:8000"
        }
    }
});
