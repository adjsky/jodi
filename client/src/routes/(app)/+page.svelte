<script lang="ts">
    import { EventService } from "#entities/event/mod.ts";
    import { TodoService } from "#entities/todo/mod.ts";
    import { SelectedDate } from "#features/choose-date/mod.ts";
    import { m } from "#paraglide/messages.js";
    import CalendarCat from "#shared/assets/calendar-cat.svg";
    import { live_query } from "#shared/db/live-query.svelte.ts";
    import { MobileCalendarPreview } from "#widgets/calendar/mod.ts";
    import { CreateEntryFab } from "#widgets/create-entry-fab/mod.ts";
    import { CurrentUser } from "#widgets/current-user/mod.ts";
    import { EventList } from "#widgets/event-list/mod.ts";
    import { TodoList } from "#widgets/todo-list/mod.ts";

    const entries = live_query(
        () => SelectedDate.current,
        async (date) => {
            const [todos, events] = await Promise.all([
                TodoService.list(date),
                EventService.list(date, date.add({ days: 1 }))
            ]);
            return { todos, events };
        }
    );

    const has_no_events_and_todos = $derived(
        entries.current?.todos.length === 0 && entries.current?.events.length === 0
    );

    let content: HTMLDivElement | null = $state(null);

    $effect(() => {
        if (SelectedDate.current === entries.args) {
            content?.scrollTo({ top: 0, behavior: "instant" });
        }
    });
</script>

<main class="flex h-full flex-col">
    <MobileCalendarPreview class="shrink-0">
        <CurrentUser />
    </MobileCalendarPreview>

    <div bind:this={content} class="min-h-0 flex-1 overflow-y-auto overscroll-y-contain pb-24">
        {#if has_no_events_and_todos}
            <img
                src={CalendarCat}
                width={300}
                height={231}
                alt=""
                decoding="async"
                class="mx-auto mt-[15vh] max-w-48"
            />
            <p class="mx-auto mt-8 max-w-74 text-center text-lg font-medium">
                {m["home.empty-day"]()}
            </p>
        {/if}

        {#if entries.current && entries.args}
            <EventList
                class="mt-4"
                hidden={has_no_events_and_todos}
                events={entries.current.events}
                current_date={entries.args}
            />
            <TodoList class="mt-6" hidden={has_no_events_and_todos} todos={entries.current.todos} />
        {/if}
    </div>

    <CreateEntryFab />
</main>
