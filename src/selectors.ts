// 各地区在业务组中的候选顺序。额外地区只有 Auto。
const aliases: Record<string, string> = {
    港: "香港",
    美: "美国",
    日: "日本",
    新: "新加坡",
    台: "台湾",
    韩: "韩国",
    加: "加拿大",
    英: "英国",
    德: "德国",
    澳: "澳门",
};
interface Options {
    home?: string;
    lb?: string;
    globalHome?: boolean;
    cheap?: boolean;
    direct?: boolean;
}
interface Business extends Options {
    name: string;
    areas: string;
    directFirst: boolean;
}
function service(name: string, areas: string, options: Options = {}): Business {
    return {
        name,
        areas: areas.replace(/^直/, ""),
        directFirst: areas.startsWith("直"),
        ...options,
    };
}
const ai = { home: "美日新台韩", globalHome: true };
const developer = { lb: "港日新美", cheap: true, direct: true };
const platform = { home: "港美台新日", globalHome: true, direct: true };

// 声明顺序即客户端显示顺序，独立于 rules.ts 的匹配顺序。
export const businesses = [
    service("OpenAI", "美日新台韩加英", ai),
    service("Claude", "美日新台韩加英", ai),
    service("Gemini", "美日新台韩加英", ai),
    // service("Apple Intelligence", "美日新", { home: "美日新", globalHome: true, direct: true }),
    service("国内 AI", "直港", { home: "港" }),
    service("海外 AI", "美日新台韩加英", ai),

    service("YouTube", "港日新美台韩", { lb: "港日新美台韩", cheap: true }),
    service("Netflix", "新港日美台韩英", { home: "新港日美台韩", cheap: true }),
    service("Disney+", "港日新美台韩", { home: "港日新美台韩", cheap: true }),
    service("EMBY", "直港新日台", { cheap: true }),
    service("TikTok", "美日新台韩英", { home: "美日新台韩" }),
    service("Twitch", "日港新美台韩", { lb: "日港新美台韩", cheap: true }),
    service("Spotify", "美新港日英", { home: "美新港日" }),
    service("哔哩哔哩", "直港台澳", { home: "港台" }),
    service("巴哈姆特", "台港日", { home: "台港" }),
    service("Private", "港美日新台", { lb: "港美日新台", cheap: true }),
    service("国际娱乐", "港日新美台韩英", { lb: "港日新美台韩", cheap: true, direct: true }),

    service("Telegram", "港新日美台", { cheap: true }),
    service("X", "美港日新台", { home: "美港" }),
    service("海外社交", "港美日新台", { home: "港美" }),
    service("海外通信", "港新日美台"),

    service("GitHub", "港日新美台", developer),
    service("开发服务", "港日新美台", developer),
    service("OneDrive", "直港日新美", developer),
    service("Google Drive", "港日新美台", developer),
    service("PikPak", "港新日台美", { ...developer, lb: "港新日" }),

    service("谷歌服务", "美港日新台韩", { home: "美港", globalHome: true, direct: true }),
    service("苹果服务", "直港美日新台", { home: "美" }),
    service("微软服务", "直港美日新台"),

    service("Steam", "直港日新美台韩"),
    service("Xbox", "直港美日新台韩"),
    service("游戏下载", "直港日新美台韩", { lb: "港日新美台韩", cheap: true }),
    service("海外游戏", "港日新韩台美英德", { direct: true }),

    service("Binance", "港美台新日", platform),
    service("OKX", "港美台新日", platform),
    service("RedotPay", "港美台新日", platform),
    service("Bybit", "港美台新日", platform),
    service("加密货币", "港美台新日韩加英", { ...platform, home: "港美台新日韩" }),
];

export function candidates(b: Business, legacy: boolean) {
    const names: string[] = [];
    if (b.directFirst) names.push("DIRECT");
    for (const code of b.areas) {
        const country = aliases[code];
        if (!country) throw new Error("未知地区简称 " + code);
        if (legacy) {
            names.push(country + "节点");
            continue;
        }
        names.push(country + "节点 Auto", country + "节点 Select");
        if (b.home?.includes(code)) names.push(country + "家宽 Auto", country + "家宽 Select");
        if (b.lb?.includes(code)) names.push(country + "节点 LB");
    }
    if (b.globalHome) names.push("家宽节点 Select");
    if (b.cheap) names.push("低倍率节点 Auto");
    names.push("选择代理", "手动选择");
    if (b.direct) names.push("DIRECT");
    return names;
}
