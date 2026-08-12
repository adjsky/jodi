<script lang="ts">
    import { toCalendarDate, toZoned } from "@internationalized/date";
    import { Trash } from "@lucide/svelte";
    import { Event, EventService } from "#entities/event/mod.ts";
    import { CalendarPicker, SelectedDate } from "#features/choose-date/mod.ts";
    import { RescheduleItem } from "#features/reschedule-item/mod.ts";
    import { SaveOrClose } from "#features/save-item/mod.ts";
    import { Color } from "#features/select-color/mod.ts";
    import { Recurrence } from "#features/select-recurrence/mod.ts";
    import { Reminder } from "#features/select-reminder/mod.ts";
    import { m } from "#paraglide/messages.js";
    import { TIMEZONE } from "#shared/cfg/constants.ts";
    import { toaster } from "#shared/ui/toaster.ts";
    import ToolbarAction from "#shared/ui/ToolbarAction.svelte";

    import type { EventDraft } from "#entities/event/model/types.ts";

    type Props = {
        on_close: VoidFunction;
    };

    let { on_close }: Props = $props();

    let saving = false;

    const draft: EventDraft = $state({
        title: "",
        description: "",
        color: null,
        rrule: null,
        starts_at: toZoned(SelectedDate.current, TIMEZONE).set({ hour: 12 }),
        ends_at: toZoned(SelectedDate.current, TIMEZONE).set({ hour: 13 }),
        notify_before: "PT1H"
    });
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
            variant="save"
            on_save={async () => {
                if (saving) {
                    return;
                }

                if (draft.starts_at.compare(draft.ends_at) >= 0) {
                    toaster.error(m["time-picker.invalid-time-range"]());
                    return;
                }

                saving = true;

                try {
                    await EventService.create(draft);
                } catch (e) {
                    saving = false;
                    throw e;
                }

                on_close();
            }}
        />
    {/snippet}
    {#snippet destroy()}
        <ToolbarAction tooltip={m["events.tooltips.delete"]()} onclick={on_close}>
            <Trash />
        </ToolbarAction>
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
            on_reschedule={(d) => {
                draft.starts_at = draft.starts_at.set(d);
                draft.ends_at = draft.ends_at.set(d);
            }}
        />
    {/snippet}
</Event.Fields>
