import type { PermissionState, PluginListenerHandle } from "@capacitor/core";

export type ReminderException = {
    occursAt: string;
    isCancelled: boolean;
    title?: string;
    startAt?: number;
    notifyBefore?: string | null;
};

export type Reminder = {
    id: string;
    kind: "todo" | "event";
    title: string;
    timezone: string;
    startAt: number;
    notifyBefore: string | null;
    rrule?: string | null;
    exceptions?: ReminderException[];
};

export type ReminderCompletion = {
    id: string;
    todoId: string;
    occursAt: string | null;
    completedAt: number;
};

export type ReminderTap = {
    id: string;
    kind: Reminder["kind"];
    occursAt: string | null;
    startAt: number;
};

export type ReminderEvents = {
    completion: () => void;
    tap: (reminder: ReminderTap) => void;
};

export interface LocalNotificationsPlugin {
    checkPermissions(): Promise<{ display: PermissionState }>;
    requestPermissions(): Promise<{ display: PermissionState }>;
    openSettings(): Promise<void>;
    configure(options: { locale: string }): Promise<void>;
    reminders: RemindersPlugin;
}

export interface RemindersPlugin {
    set(reminder: Reminder): Promise<void>;
    remove(options: { id: string; kind: Reminder["kind"] }): Promise<void>;
    getCompletions(): Promise<{
        completions: ReminderCompletion[];
    }>;
    removeCompletions(options: { ids: string[] }): Promise<void>;
    pause(options?: { reset?: boolean }): Promise<void>;
    resume(): Promise<void>;
    clear(): Promise<void>;
    addListener<Event extends keyof ReminderEvents>(
        eventName: Event,
        listener: ReminderEvents[Event]
    ): Promise<PluginListenerHandle>;
}
