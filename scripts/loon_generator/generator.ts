import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildFeatureFlags } from "../../src/args";
import { commonRegions, otherRegions, regions } from "../../src/constants";
import { buildProxyGroups } from "../../src/proxy_groups";
import { buildRouting } from "../../src/rules";
import type { ProxyGroup } from "../../src/types";

const flags = buildFeatureFlags({ regex: "true", quic: "true", lb: "0", adblock: "1" });
const apple = "Apple Intelligence";
const appleIcon =
    "https://raw.githubusercontent.com/o-ocn/icons/main/loon/icons/ligeicon/03CNSoft/AppleIntelligence.png";
const urls: Record<string, string> = {
    AdLite: "https://raw.githubusercontent.com/217heidai/adblockfilters/dist/adblockloonlite.list",
    AdFull: "https://raw.githubusercontent.com/217heidai/adblockfilters/dist/adblockloon.list",
    GoogleDrive:
        "https://raw.githubusercontent.com/elianokk/Shunt_Rules/main/rule/Loon/GoogleDrive.lsr",
    GFWList: "https://raw.githubusercontent.com/Loyalsoldier/surge-rules/release/ruleset/gfw.txt",
    AppleIntelligence:
        "https://raw.githubusercontent.com/Badakonpro/AppleIntelligence-Rules/main/AppleIntelligence.list",
};

const codes: Record<string, string> = {
    香港: "HK",
    美国: "US",
    日本: "JP",
    新加坡: "SG",
    台湾: "TW",
    韩国: "KR",
    澳门: "MO",
    加拿大: "CA",
    英国: "UK",
    德国: "DE",
    法国: "FR",
    澳大利亚: "AU",
    菲律宾: "PH",
    土耳其: "TR",
    阿根廷: "AR",
};

const groupTitles: Record<string, string> = {
    选择代理: "基础策略",
    OpenAI: "AI 服务",
    YouTube: "流媒体",
    Telegram: "社交通信",
    GitHub: "开发与云服务",
    谷歌服务: "系统服务",
    Steam: "游戏平台",
    Binance: "金融与支付",
    广告拦截: "广告与兜底",
    "家宽节点 Auto": "特殊节点",
};
const ruleTitles: Record<string, string> = {
    AdLite: "广告拦截",
    openai: "AI 服务",
    binance: "金融与支付",
    youtube: "流媒体",
    telegram: "社交通信",
    "microsoft@cn": "开发与云服务",
    "steam@cn": "游戏平台",
    "category-entertainment": "国际娱乐",
    googlefcm: "系统服务",
    GFWList: "通用代理",
    cn: "国内直连",
};

function section(name: string, blocks: string[][]) {
    return "[" + name + "]\n" + blocks.map((b) => b.join("\n")).join("\n\n");
}

// 只传入地区占位名称，让共享生成器保留全部筛选器，不读取订阅。
function groupsAndFilters(loadBalance: boolean) {
    const coverage = [...regions.map((c) => c + " 家宽"), "低倍率"];
    const groups = buildProxyGroups(
        coverage.map((name) => ({ name })),
        { ...flags, lb: loadBalance ? 1 : 0 }
    ).filter((g) => g.name !== "GLOBAL");
    const gemini = groups.findIndex((g) => g.name === "Gemini");
    if (gemini < 0) throw new Error("缺少 Gemini 策略组");
    groups.splice(gemini + 1, 0, {
        name: apple,
        type: "select",
        icon: appleIcon,
        proxies: ["美国节点 Auto", "美国节点 Select", "选择代理", "自动选择", "手动选择", "DIRECT"],
    });
    const filterNames = new Map<string, string>([
        ["自动选择", "ALL_Filter"],
        ["手动选择", "ALL_Filter"],
        ["故障转移", "ALL_Filter"],
        ["其他地区 Auto", "Other_Filter"],
        ["低倍率节点 Auto", "LowRate_Filter"],
    ]);
    for (const suffix of [" Auto", " Select"]) {
        filterNames.set("家宽节点" + suffix, "Residential_Filter");
        for (const country of regions) {
            if (!codes[country]) throw new Error("缺少地区代码 " + country);
            filterNames.set(country + "节点" + suffix, codes[country] + "_Filter");
            filterNames.set(country + "家宽" + suffix, codes[country] + "_Residential_Filter");
        }
    }
    for (const country of commonRegions) {
        filterNames.set(country + "节点 LB", codes[country] + "_Filter");
    }
    const filters = new Map<string, string>();
    function render(g: ProxyGroup) {
        const fields: string[] = [g.type];
        if (g["include-all"]) {
            const id = filterNames.get(g.name);
            if (!id) throw new Error("缺少筛选器 " + g.name);
            const exclude = g["exclude-filter"]?.replace(/^\(\?i\)/, "");
            const include = g.filter?.replace(/^\(\?i\)/, "");
            const pattern =
                "(?i)^" +
                (exclude ? "(?!.*(?:" + exclude + "))" : "") +
                (include ? "(?=.*(?:" + include + "))" : "") +
                ".+$";
            filters.set(id, id + ' = NameRegex, FilterKey = "' + pattern + '"');
            fields.push(id);
        } else {
            if (!g.proxies?.length) throw new Error("空策略组 " + g.name);
            fields.push(...g.proxies);
        }
        if (g.type === "url-test") fields.push("interval = 600", "tolerance = 100");
        if (g.type === "fallback") fields.push("interval = 600", "max-timeout = 3000");
        if (g.type === "load-balance")
            fields.push("interval = 600", "algorithm = pcc", "max-timeout = 3000");
        fields.push("img-url = " + g.icon);
        return g.name + " = " + fields.join(",");
    }
    const blocks: string[][] = [];
    for (const g of groups) {
        const country = regions.find((c) => g.name === c + "节点 Auto");
        if (country === commonRegions[0]) blocks.push(["# 常用地区"]);
        else if (country === otherRegions[0]) blocks.push(["# 其他地区"]);
        else if (country && commonRegions.includes(country)) blocks.push([]);
        else if (groupTitles[g.name]) blocks.push(["# " + groupTitles[g.name]]);
        blocks.at(-1)!.push(render(g));
    }
    function block(title: string, ...ids: string[]) {
        return [
            "# " + title,
            ...ids.map((id) => {
                const filter = filters.get(id);
                if (!filter) throw new Error("未生成筛选器 " + id);
                return filter;
            }),
        ];
    }
    return [
        section("Proxy Group", blocks),
        section("Remote Filter", [
            block("全部节点", "ALL_Filter"),
            block("常用地区", ...commonRegions.map((c) => codes[c] + "_Filter")),
            block("常用地区家宽", ...commonRegions.map((c) => codes[c] + "_Residential_Filter")),
            block("全地区家宽", "Residential_Filter"),
            block("其他地区", ...otherRegions.map((c) => codes[c] + "_Filter")),
            block("其他国家与地区", "Other_Filter"),
            block("特殊节点", "LowRate_Filter"),
        ]),
    ];
}

function routing() {
    const { rules, "rule-providers": providers } = buildRouting(flags);
    const local: string[][] = [];
    const remote: string[][] = [];
    function subscribe(id: string, target: string) {
        if (ruleTitles[id]) remote.push(["# " + ruleTitles[id]]);
        const url = urls[id] ?? providers[id]?.url;
        if (!url || (!urls[id] && providers[id].format !== "text"))
            throw new Error("缺少 Loon 规则源 " + id);
        const tag = target === "DIRECT" || target === "Private" || id === "GFWList" ? id : target;
        remote.at(-1)!.push(url + ", policy=" + target + ", tag=" + tag + ", enabled=true");
        if (id === "AdLite") {
            remote
                .at(-1)!
                .push(`# ${urls.AdFull}, policy=${target}, tag=广告拦截 Full, enabled=true`);
        }
    }
    for (const rule of rules) {
        const [type, id, target] = rule.split(",");
        if (type === "RULE-SET") {
            subscribe(id, target);
            if (id === "google-gemini") subscribe("AppleIntelligence", apple);
        } else if (type === "GEOIP") {
            if (id === "private") local.push(["# 局域网直连", "GEOIP,PRIVATE,DIRECT,no-resolve"]);
            else if (id === "CN") local.push(["# 国内直连", rule]);
            else {
                if (id === "TELEGRAM") local.push(["# 服务 IP"]);
                local.at(-1)!.push(rule);
            }
        } else if (type === "MATCH") local.push(["# 兜底", "FINAL," + id]);
        else throw new Error("未适配的规则 " + rule);
    }
    return [section("Rule", local), section("Remote Rule", remote)];
}

export function generateLoon({ loadBalance = false } = {}) {
    return [...groupsAndFilters(loadBalance), ...routing()].join("\n\n") + "\n";
}

if (require.main === module) {
    const dir = resolve(__dirname, "../../loon");
    mkdirSync(dir, { recursive: true });
    const loadBalance = process.argv.includes("--lb");
    const output = resolve(dir, loadBalance ? "Loon-LB.lcf" : "Loon.lcf");
    writeFileSync(output, generateLoon({ loadBalance }), "utf8");
    console.log(`已生成 ${output}（仅四个区块）`);
}
