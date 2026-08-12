/// <reference types="@capacitor/splash-screen" />

import { loadEnv } from "vite";

import type { CapacitorConfig } from "@capacitor/cli";

Object.assign(process.env, loadEnv("", "..", ""));

const config: CapacitorConfig = {
    webDir: "build",
    zoomEnabled: false,
    plugins: {
        SystemBars: {
            style: "LIGHT",
            insetsHandling: "disable"
        },
        SplashScreen: {
            launchAutoHide: false
        }
    }
};

export default config;
