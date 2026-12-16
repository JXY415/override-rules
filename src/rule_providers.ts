import type { RuleProvider } from "./types";
const sources: Partial<Record<string, [string, RuleProvider["format"]]>> = {
    GoogleDrive: [
        "https://raw.githubusercontent.com/elianokk/Shunt_Rules/main/rule/Mihomo/GoogleDrive.mrs",
        "mrs",
    ],
    GFWList: ["https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/gfw.txt", "yaml"],
    AdFull: [
        "https://raw.githubusercontent.com/217heidai/adblockfilters/dist/adblockmihomo.yaml",
        "yaml",
    ],
    AdLite: [
        "https://raw.githubusercontent.com/217heidai/adblockfilters/dist/adblockmihomolite.yaml",
        "yaml",
    ],
};
export function provider(id: string): RuleProvider {
    const source = sources[id];
    const [url, format] = source ?? [`https://surge.bojin.co/geosite/${id}`, "text"];
    return {
        type: "http",
        behavior: source ? "domain" : "classical",
        format,
        interval: id.startsWith("Ad") ? 28800 : 86400,
        url,
        path: `./ruleset/${id}.${format === "text" ? "list" : format}`,
    };
}
