import type { FeatureFlags, RuleProvider } from "./types";
import { provider } from "./rule_providers";

// 顺序决定优先级。业务组的面板排序见 selectors.ts。
const routes = [
    ["openai", "OpenAI"],
    ["anthropic", "Claude"],
    ["google-gemini", "Gemini"],
    // ["apple-intelligence", "Apple Intelligence"],
    ["category-ai-cn", "国内 AI"],
    ["category-ai-!cn", "海外 AI"],
    ["binance", "Binance"],
    ["okx", "OKX"],
    ["redotpay", "RedotPay"],
    ["bybit", "Bybit"],
    ["category-cryptocurrency", "加密货币"],
    ["youtube", "YouTube"],
    ["netflix", "Netflix"],
    ["disney", "Disney+"],
    ["category-emby", "EMBY"],
    ["tiktok", "TikTok"],
    ["twitch", "Twitch"],
    ["spotify", "Spotify"],
    ["bilibili", "哔哩哔哩"],
    ["bahamut", "巴哈姆特"],
    ["ehentai", "Private"],
    ["category-porn", "Private"],
    ["telegram", "Telegram"],
    ["twitter", "X"],
    ["category-social-media-!cn", "海外社交"],
    ["category-communication", "海外通信"],
    ["microsoft@cn", "DIRECT"],
    ["github", "GitHub"],
    ["onedrive", "OneDrive"],
    ["GoogleDrive", "Google Drive"],
    ["pikpak", "PikPak"],
    ["steam@cn", "DIRECT"],
    ["category-game-platforms-download@cn", "DIRECT"],
    ["category-games-!cn@cn", "DIRECT"],
    ["category-game-platforms-download", "游戏下载"],
    ["steam", "Steam"],
    ["xbox", "Xbox"],
    ["googlefcm", "DIRECT"],
    ["google-play@cn", "DIRECT"],
    ["google", "谷歌服务"],
    ["apple", "苹果服务"],
    ["microsoft", "微软服务"],
    // 系统服务先于聚合分类，避免 itunes.apple.com 等被国际娱乐接管。
    ["category-dev", "开发服务"],
    ["category-games-!cn", "海外游戏"],
    ["category-entertainment", "国际娱乐"],
    ["GFWList", "选择代理"],
    ["cn", "DIRECT"],
] as const;

export function buildRouting(flags: FeatureFlags) {
    const rules = ["GEOIP,private,DIRECT,no-resolve"];
    const providers: Record<string, RuleProvider> = {};
    if (!flags.quicEnabled) rules.push("AND,((DST-PORT,443),(NETWORK,UDP)),REJECT");
    function route(id: string, target: string) {
        providers[id] = provider(id);
        rules.push(`RULE-SET,${id},${target}`);
    }
    if (flags.adblock) route(flags.adblock === 1 ? "AdLite" : "AdFull", "广告拦截");
    for (const [id, target] of routes) {
        route(id, target);
    }
    rules.push(
        "GEOIP,TELEGRAM,Telegram,no-resolve",
        "GEOIP,NETFLIX,Netflix,no-resolve",
        "GEOIP,CN,DIRECT",
        "MATCH,Final"
    );
    return { rules, "rule-providers": providers };
}
