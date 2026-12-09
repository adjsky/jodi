import { FirebaseConfigSchema } from "#shared/lib/validation/schemas.ts";
import {
    APP_DEBUG,
    APP_ENV,
    APP_URL_HOSTNAME,
    APP_URL_SCHEME,
    FIREBASE_VAPID_KEY,
    FIREBASE_WEB_CONFIG
} from "$app/env/public";
import z from "zod";

import { PLATFORM } from "./capacitor.ts";

const AppConfigSchema = z.object({
    url: z.url(),
    env: z.enum(["local", "production"]),
    debug: z.boolean(),
    firebase:
        PLATFORM === "web"
            ? z.object({
                  config: FirebaseConfigSchema,
                  vapidKey: z.string()
              })
            : z.undefined()
});

function parse_config(input: unknown) {
    const result = AppConfigSchema.safeParse(input);

    if (!result.success) {
        throw new Error(
            "Failed to parse app configuration object.\n" + z.prettifyError(result.error)
        );
    }

    return result.data;
}

export const app_config = parse_config(
    globalThis.window?.__JODI_APP_CONFIG__ ?? {
        url: `${APP_URL_SCHEME}://${APP_URL_HOSTNAME}`,
        env: APP_ENV,
        debug: APP_DEBUG,
        firebase:
            PLATFORM === "web"
                ? {
                      config: FIREBASE_WEB_CONFIG,
                      vapidKey: FIREBASE_VAPID_KEY
                  }
                : undefined
    }
);
