import { Device } from "@capacitor/device";

export async function get_device_name(): Promise<string> {
    const name = await Device.getInfo().then((info) => info.name ?? info.model);
    return name.trim().slice(0, 255);
}
