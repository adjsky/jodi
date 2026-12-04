import "fake-indexeddb/auto";

import { db } from "#shared/db/dexie.ts";
import { afterAll, beforeEach } from "vitest";

beforeEach(async () => {
    await db.delete();
    await db.open();
});

afterAll(() => db.delete());
