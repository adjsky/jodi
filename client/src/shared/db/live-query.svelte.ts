import { liveQuery } from "dexie";
import { extract, watch } from "runed";

import type { MaybeGetter } from "runed";

export type LiveQuery<T, A = unknown> = { current: T | undefined; args: A | undefined };

export function live_query<A, T>(
    args: MaybeGetter<A>,
    query: (args: A) => T | Promise<T>
): LiveQuery<T, A> {
    let current = $state.raw<{ args: A; result: T }>();

    watch(
        () => extract(args),
        (args) => {
            const subscription = liveQuery(() => query(args)).subscribe({
                next: (result) => {
                    current = { result, args };
                },
                error: (e) => console.error("[LiveQuery] Query failed: ", e)
            });

            return () => subscription.unsubscribe();
        }
    );

    return {
        get current() {
            return current?.result;
        },
        get args() {
            return current?.args;
        }
    };
}
