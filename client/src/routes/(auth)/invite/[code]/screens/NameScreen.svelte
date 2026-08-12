<script lang="ts">
    import { AtSign } from "@lucide/svelte";
    import { m } from "#paraglide/messages.js";
    import { Overlay } from "#shared/capabilities/overlay/mod.svelte.ts";
    import { VirtualKeyboard } from "#shared/capabilities/virtual-keyboard/mod.ts";
    import { PLATFORM } from "#shared/cfg/capacitor.ts";
    import { get_device_name } from "#shared/lib/device/get-device-name.ts";
    import { Timer } from "#shared/lib/svelte/timer.svelte.ts";
    import ApiForm from "#shared/ui/ApiForm.svelte";
    import Button from "#shared/ui/Button.svelte";
    import { ScreenView } from "#shared/ui/composites/screen-view/mod.ts";
    import TextField from "#shared/ui/TextField.svelte";
    import CreateInvitationRegistrationChallenge from "#wayfinder/actions/App/Domain/Identity/Actions/CreateInvitationRegistrationChallenge.ts";
    import z from "zod";

    type Props = {
        code: string;
    };

    const { code }: Props = $props();

    const throttle_timer = new Timer();
</script>

<ScreenView.Overlay
    bind:open={() => Overlay.is_open("invite/name"), () => Overlay.close()}
    {@attach VirtualKeyboard.retain_focus()}
>
    <ScreenView.Header shape="flat" />
    <ScreenView.Content class="mt-2">
        <h1 class="text-4xl font-bold">{m["invite/name.title"]()}</h1>

        <ApiForm
            action={CreateInvitationRegistrationChallenge({ code })}
            class="mt-7 flex grow flex-col"
            data_schema={z.object({ id: z.string(), email: z.string() })}
            transform={async (input) => ({
                name: input.name,
                credential: PLATFORM === "web" ? "cookie" : "token",
                ...(PLATFORM !== "web" && { deviceName: await get_device_name() })
            })}
            on_rate_limit={(retry_after) => {
                throttle_timer.start(retry_after);
            }}
            on_success={({ id, email }) =>
                Overlay.open("invite/verify", { invitechallenge: { id, email } })}
        >
            {#snippet children({ errors, submitting, is_dirty })}
                <TextField
                    type="text"
                    name="name"
                    placeholder={m["invite/name.placeholder"]()}
                    error={errors.name?.[0]}
                    maxlength={36}
                    required
                >
                    {#snippet indicator()}<AtSign />{/snippet}
                </TextField>

                <Button
                    type="submit"
                    class="mt-auto shrink-0"
                    disabled={throttle_timer.is_running || !is_dirty}
                    loading={submitting}
                >
                    {#if throttle_timer.is_running}
                        {m["invite/name.continue-in"]({
                            seconds: throttle_timer.seconds_left
                        })}
                    {:else}
                        {m["invite/name.continue"]()}
                    {/if}
                </Button>
            {/snippet}
        </ApiForm>
    </ScreenView.Content>
</ScreenView.Overlay>
