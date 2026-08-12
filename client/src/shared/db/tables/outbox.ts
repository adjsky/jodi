export type Outbox = {
    table: string;
    record_id: string;
    operation_id: string;
    assumed_master_state: Record<string, unknown> | null;
    client_state: Record<string, unknown> | null;
};
