import { Action } from "./action.ts";
import { Subscription } from "./subscription.svelte";

const action = new Action();
const subscription = new Subscription(action);

export const Push = {
    action,
    subscription
};
