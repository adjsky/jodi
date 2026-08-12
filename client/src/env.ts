import { defineEnvVars } from "@sveltejs/kit/env";
import { FirebaseConfigSchema } from "#shared/lib/validation/schemas.ts";
import z from "zod";

export const variables = defineEnvVars({
    BUILD_PLATFORM: {
        public: true,
        static: true,
        schema: z.enum(["web", "android", "ios"]).optional()
    },
    APP_URL_SCHEME: {
        public: true,
        schema: z.enum(["http", "https"]).optional()
    },
    APP_URL_HOSTNAME: {
        public: true,
        schema: z.string().optional()
    },
    APP_ENV: {
        public: true,
        schema: z.enum(["local", "production"])
    },
    APP_DEBUG: {
        public: true,
        schema: z.stringbool()
    },
    FIREBASE_WEB_CONFIG: {
        public: true,
        schema: FirebaseConfigSchema.optional()
    },
    FIREBASE_VAPID_KEY: {
        public: true,
        schema: z.string().optional()
    }
});
