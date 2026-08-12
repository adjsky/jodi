<script lang="ts">
    import { m } from "#paraglide/messages.js";
    import Bee from "#shared/assets/bee.svg";
    import Logo from "#shared/assets/logo.svg";
    import { Overlay } from "#shared/capabilities/overlay/mod.svelte.ts";
    import { app_config } from "#shared/cfg/app.ts";
    import { Timer } from "#shared/lib/svelte/timer.svelte.ts";
    import ApiForm from "#shared/ui/ApiForm.svelte";
    import Button from "#shared/ui/Button.svelte";
    import { toaster } from "#shared/ui/toaster.ts";
    import CheckRegistrationInvitation from "#wayfinder/actions/App/Domain/Identity/Actions/CheckRegistrationInvitation.js";
    import { goto } from "$app/navigation";
    import { resolve } from "$app/paths";
    import z from "zod";

    import NameScreen from "./screens/NameScreen.svelte";
    import VerifyScreen from "./screens/VerifyScreen.svelte";

    const { params } = $props();

    const throttle_timer = new Timer();
</script>

<main class="bottom-circle flex h-full flex-col px-4 pb-6">
    <div class="flex h-full flex-col items-center justify-center gap-2.5">
        <div class="flex gap-3">
            <img src={Logo} width={120} height={55} alt="" decoding="async" fetchpriority="high" />
            <img src={Bee} width={92} height={85} alt="" decoding="async" fetchpriority="high" />
        </div>
        <h1 class="px-2 text-center text-3xl font-bold">
            {m["invite.title"]()}
        </h1>
    </div>

    <div class="space-y-2.5">
        <ApiForm
            action={CheckRegistrationInvitation({ code: params.code })}
            data_schema={z.object({ valid: z.boolean() })}
            on_rate_limit={(retry_after) => {
                throttle_timer.start(retry_after);
            }}
            on_success={({ valid }) => {
                if (valid) {
                    void Overlay.open("invite/name");
                } else {
                    toaster.error(m["invite.code-is-invalid"]());
                }
            }}
        >
            {#snippet children({ submitting })}
                <Button type="submit" disabled={throttle_timer.is_running} loading={submitting}>
                    {#if throttle_timer.is_running}
                        {m["invite.get-started-in"]({
                            seconds: throttle_timer.seconds_left
                        })}
                    {:else}
                        {m["invite.get-started"]()}
                    {/if}
                </Button>
            {/snippet}
        </ApiForm>
        <Button
            type="button"
            variant="secondary"
            onclick={() =>
                goto(resolve("/(auth)/login"), {
                    state: { overlay: { name: "login/email", meta: null } }
                })}
        >
            {m["invite.has-account"]()}
        </Button>
    </div>
    <div class="mt-6 text-center text-sm text-cream-700">
        <a href="{app_config.url}/terms">{m["common.terms"]()}</a>
        •
        <a href="{app_config.url}/privacy">{m["common.privacy-policy"]()}</a>
    </div>
</main>

<NameScreen code={params.code} />
<VerifyScreen />
