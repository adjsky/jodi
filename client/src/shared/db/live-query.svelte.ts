import { liveQuery } from "dexie";
import { extract, watch } from "runed";

import type { MaybeGetter } from "runed";

export type LiveQuery<T, A = unknown> = { current: T | undefined; args: A | undefined };

export function live_query<A, T>(
    args: MaybeGetter<A>,
    query: (args: A) => T | Promise<T>
): LiveQuery<T, A> {
    let current_args = $state.raw<A>();
    let current_result = $state.raw<T>();

    watch(
        () => extract(args),
        (args) => {
            const subscription = liveQuery(() => query(args)).subscribe({
                next: (result) => {
                    current_args = args;
                    current_result = result;
                },
                error: (e) => console.error("[LiveQuery] Query failed: ", e)
            });

            return () => subscription.unsubscribe();
        }
    );

    return {
        get current() {
            return current_result;
        },
        get args() {
            return current_args;
        }
    };
}
