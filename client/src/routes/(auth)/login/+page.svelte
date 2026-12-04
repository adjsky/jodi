<script lang="ts">
    import { Clipboard } from "@capacitor/clipboard";
    import { m } from "#paraglide/messages.js";
    import Cat from "#shared/assets/cat.svg";
    import Logo from "#shared/assets/logo.svg";
    import { Overlay } from "#shared/capabilities/overlay/mod.svelte.ts";
    import { app_config } from "#shared/cfg/app.ts";
    import { PLATFORM } from "#shared/cfg/capacitor.ts";
    import Button from "#shared/ui/Button.svelte";
    import InfoDialog from "#shared/ui/InfoDialog.svelte";
    import { goto } from "$app/navigation";
    import { resolve } from "$app/paths";

    import EmailScreen from "./screens/EmailScreen.svelte";
    import VerifyScreen from "./screens/VerifyScreen.svelte";

    let invite_info_open = $state(false);

    async function handle_get_started() {
        if (PLATFORM === "web") {
            invite_info_open = true;
            return;
        }

        let code: string | null = null;

        try {
            const { value } = await Clipboard.read();
            const pattern = new URLPattern("/invite/:code", app_config.url);

            code = pattern.exec(value.trim())?.pathname.groups.code ?? null;
        } catch (e) {
            console.error("[Login] Failed to read registration id: ", e);
        }

        if (!code) {
            invite_info_open = true;
        } else {
            await goto(resolve("/(auth)/invite/[code]", { code }));
        }
    }
</script>

<main class="bottom-circle flex h-full flex-col px-4 pb-6">
    <div class="flex h-full flex-col items-center justify-center gap-2.5">
        <div class="flex gap-3">
            <img src={Logo} width={120} height={55} alt="" decoding="async" fetchpriority="high" />
            <img src={Cat} width={94} height={85} alt="" decoding="async" fetchpriority="high" />
        </div>
        <h1 class="px-2 text-center text-3xl font-bold">
            {m["login.title"]()}
        </h1>
    </div>
    <div class="space-y-2.5">
        <Button type="button" onclick={handle_get_started}>
            {m["login.get-started"]()}
        </Button>
        <Button type="button" variant="secondary" onclick={() => Overlay.open("login/email")}>
            {m["login.log-in"]()}
        </Button>
    </div>
    <div class="mt-6 text-center text-sm text-cream-700">
        <a href="{app_config.url}/terms">{m["common.terms"]()}</a>
        •
        <a href="{app_config.url}/privacy">{m["common.privacy-policy"]()}</a>
    </div>
</main>

<EmailScreen />
<VerifyScreen />

<InfoDialog
    bind:open={invite_info_open}
    title={m["login.invite-info.title"]()}
    description={PLATFORM === "web"
        ? m["login.invite-info.description.web"]()
        : m["login.invite-info.description.native"]()}
/>
