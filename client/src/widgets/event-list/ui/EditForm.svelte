<script lang="ts">
    import { toCalendarDate } from "@internationalized/date";
    import { Event, EventService } from "#entities/event/mod.ts";
    import { CalendarPicker } from "#features/choose-date/mod.ts";
    import { DeleteItem } from "#features/delete-item/mod.ts";
    import { RescheduleItem } from "#features/reschedule-item/mod.ts";
    import { SaveOrClose } from "#features/save-item/mod.ts";
    import { Color } from "#features/select-color/mod.ts";
    import { Recurrence } from "#features/select-recurrence/mod.ts";
    import { Reminder } from "#features/select-reminder/mod.ts";
    import { m } from "#paraglide/messages.js";
    import { toaster } from "#shared/ui/toaster.ts";
    import { isDeepEqual } from "remeda";
    import { untrack } from "svelte";

    import type { EventDraft, EventOccurrence } from "#entities/event/mod.ts";

    type Props = {
        event: EventOccurrence;
        on_close?: VoidFunction;
    };

    const { event, on_close }: Props = $props();

    let saving = false;

    const draft: EventDraft = $state(
        untrack(() => ({
            title: event.title,
            description: event.description,
            color: event.color,
            rrule: event.rrule,
            starts_at: event.starts_at,
            ends_at: event.ends_at,
            notify_before: event.notify_before
        }))
    );
    const initial_draft = { ...draft };

    const is_dirty = $derived(!isDeepEqual(initial_draft, draft));
    const is_rrule_dirty = $derived(event.rrule !== draft.rrule);
</script>

<Event.Fields
    bind:title={draft.title}
    bind:description={draft.description}
    bind:starts_at={draft.starts_at}
    bind:ends_at={draft.ends_at}
>
    {#snippet calendar(trigger)}
        <CalendarPicker
            mode="range"
            selected={[toCalendarDate(draft.starts_at), toCalendarDate(draft.ends_at)]}
            on_select={([start, end]) => {
                draft.starts_at = draft.starts_at.set(start);
                draft.ends_at = draft.ends_at.set(end);
            }}
        >
            {#snippet children(props)}
                {@render trigger(props)}
            {/snippet}
        </CalendarPicker>
    {/snippet}
    {#snippet close()}
        <SaveOrClose
            {on_close}
            title={m["events.recurrence-action.edit-title"]()}
            variant={is_dirty ? "save" : "close"}
            scope_labels={{
                this: m["events.recurrence-action.this"](),
                all: m["events.recurrence-action.all"]()
            }}
            confirm={event.rrule !== null && !is_rrule_dirty}
            on_save={async (scope) => {
                if (saving) {
                    return;
                }

                if (draft.starts_at.compare(draft.ends_at) >= 0) {
                    toaster.error(m["time-picker.invalid-time-range"]());
                    return;
                }

                saving = true;

                try {
                    await EventService.update(event.id, draft, event.occurs_at, scope);
                } catch (e) {
                    saving = false;
                    throw e;
                }

                on_close?.();
            }}
        />
    {/snippet}
    {#snippet destroy()}
        <DeleteItem
            title={{
                recurring: m["events.recurrence-action.delete-title"](),
                general: m["events.delete-ahtung"]()
            }}
            tooltip={m["events.tooltips.delete"]()}
            recurring={event.rrule !== null}
            scope_labels={{
                this: m["events.recurrence-action.this"](),
                following: m["events.recurrence-action.following"](),
                all: m["events.recurrence-action.all"]()
            }}
            on_delete={async (scope) => {
                await EventService.destroy(
                    event.id,
                    event.occurs_at,
                    toCalendarDate(event.starts_at),
                    scope
                );
                on_close?.();
            }}
        />
    {/snippet}
    {#snippet repeat()}
        <Recurrence
            bind:rrule={draft.rrule}
            day={draft.starts_at}
            tooltip={m["events.tooltips.repeat"]()}
        />
    {/snippet}
    {#snippet color()}
        <Color bind:color={draft.color} tooltip={m["events.tooltips.color"]()} />
    {/snippet}
    {#snippet notify()}
        <Reminder
            bind:notify_before={draft.notify_before}
            tooltip={m["events.tooltips.notification"]()}
        />
    {/snippet}
    {#snippet more()}
        <RescheduleItem
            starts_at={toCalendarDate(draft.starts_at)}
            tooltip={m["events.tooltips.more"]()}
            on_reschedule={async (d) => {
                draft.starts_at = draft.starts_at.set(d);
                draft.ends_at = draft.ends_at.set(d);
            }}
        />
    {/snippet}
</Event.Fields>
