const channel = new BroadcastChannel("jodi:tab-reloader");

function init(): void {
    channel.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
        if (data === "reload") {
            window.location.reload();
        }
    });
}

function reload_others(): void {
    channel.postMessage("reload");
}

export const TabReloader = {
    init,
    reload_others
};
