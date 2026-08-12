import z from "zod";

const ActionSchema = z.discriminatedUnion("purpose", [
    z.object({
        purpose: z.literal("nothing")
    })
]);

export class Action {
    handle(data: unknown): void {
        const result = z.safeParse(ActionSchema, data);
        if (!result.success) return;

        switch (result.data.purpose) {
            //
        }
    }
}
