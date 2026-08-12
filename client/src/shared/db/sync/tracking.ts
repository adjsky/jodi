import type { DBCoreTransaction } from "dexie";

export const untracked_transactions = new WeakSet<DBCoreTransaction>();
