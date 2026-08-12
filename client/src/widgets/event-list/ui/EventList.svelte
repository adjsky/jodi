<script lang="ts">
    import { CalendarClock } from "@lucide/svelte";
    import { Event } from "#entities/event/mod.ts";
    import { SelectedEntry } from "#features/choose-entry/mod.ts";
    import { m } from "#paraglide/messages.js";
    import { format_to_hhmm } from "#shared/lib/date/format-to-hh-mm.ts";
    import { tw } from "#shared/lib/styles/tw.ts";

    import { get_event_day_position } from "../helpers/get-event-day-position";
    import { id } from "../helpers/id";
    import EditSheet from "./EditSheet.svelte";

    import type { CalendarDate } from "@internationalized/date";
    import type { EventOccurrence } from "#entities/event/mod.ts";
    import type { SvelteHTMLElements } from "svelte/elements";

    type Props = SvelteHTMLElements["section"] & {
        events: EventOccurrence[];
        current_date: CalendarDate;
    };

    const { events, current_date, ...rest }: Props = $props();

    const event = $derived.by(() => {
        const selected = SelectedEntry.current;
        if (selected?.type !== "event") return null;

        const event = events.find((t) => id(t) === selected.id);
        if (!event) return null;

        return event;
    });

    const edit_open = $derived(event !== null);
</script>

<EditSheet
    bind:open={
        () => edit_open,
        (open) => {
            if (!open) SelectedEntry.update(null);
        }
    }
    {event}
/>

<section {...rest} class={tw("px-4", rest.class)}>
    <div class="flex items-center gap-1.5">
        <CalendarClock class="text-3xl" />
        <h3 class="text-lg font-bold">{m["events.title"]()}</h3>
    </div>

    <div class="mt-4 space-y-2">
        {#if events.length === 0}
            <p class="mx-auto text-center font-medium text-cream-500">
                {m["events.no-events"]()}
            </p>
        {:else}
            {#each events as event (id(event))}
                {@const { day, total } = get_event_day_position(
                    event.starts_at,
                    event.ends_at,
                    current_date
                )}
                <Event.Row
                    onclick={() =>
                        SelectedEntry.update({
                            type: "event",
                            id: id(event)
                        })}
                    color={event.color}
                    disabled={edit_open}
                >
                    {#snippet time()}
                        {#if day === 1}
                            <time
                                datetime={event?.starts_at.toString()}
                                class="text-xl font-bold text-cream-950"
                            >
                                {format_to_hhmm(event.starts_at.toDate())}
                            </time>
                        {:else}
                            <span class="text-xl font-bold text-cream-950">
                                {m["events.day-of"]({ day, total })}
                            </span>
                        {/if}
                    {/snippet}
                    {#snippet title()}
                        <span class="truncate text-start font-medium">
                            {event.title}
                        </span>
                    {/snippet}
                </Event.Row>
            {/each}
        {/if}
    </div>
</section>
