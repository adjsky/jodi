import type { EventOccurrence } from "#entities/event/mod.ts";

export function id(event: EventOccurrence): string {
    return event.id + "|" + (event.occurs_at ?? event.starts_at);
}
