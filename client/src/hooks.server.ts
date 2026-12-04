import { BUILD_PLATFORM } from "$app/env/public";

import type { Handle } from "@sveltejs/kit/hooks";

export const handle: Handle = ({ event, resolve }) =>
    resolve(event, {
        transformPageChunk: ({ html }) =>
            html.replace(
                "%jodi.config.app%",
                BUILD_PLATFORM === "web" ? '<script src="/app-config.js"></script>' : ""
            )
    });
