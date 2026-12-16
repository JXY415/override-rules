import type { BaseProxyGroup, FeatureFlags, ProxyGroup, ProxyNode, ProxyGroupType } from "./types";
import { commonRegions, icons, regions, strategies, testSettings } from "./constants";
import {
    parseNodes,
    invalid,
    residential,
    lowCost,
    regionPattern,
    knownRegion,
} from "./node_parser";
import { businesses, candidates } from "./selectors";

type Pool = Pick<BaseProxyGroup, "proxies" | "include-all" | "filter" | "exclude-filter">;
function group(
    name: string,
    type: ProxyGroupType,
    pool: Pool,
    iconName = name,
    lb = 1
): ProxyGroup {
    const base = { name, icon: icons[iconName], ...pool };
    if (type === "select") return { ...base, type };
    const tested = { ...base, ...testSettings, tolerance: 50 };
    if (type === "load-balance") return { ...tested, type, strategy: strategies[lb - 1] };
    return { ...tested, type };
}

export function buildProxyGroups(proxies: ProxyNode[], flags: FeatureFlags): ProxyGroup[] {
    const nodes = parseNodes(proxies);
    const { legacy, regexFilter, landing, lb } = flags;
    const all = nodes.map((n) => n.name);
    const pool = (names: string[], filter?: string, exclude = invalid): Pool =>
        regexFilter
            ? {
                  "include-all": true,
                  ...(filter ? { filter: "(?i)" + filter } : {}),
                  "exclude-filter": "(?i)" + exclude,
              }
            : { proxies: names };
    const special: ProxyGroup[] = [],
        regional: ProxyGroup[] = [],
        chain: ProxyGroup[] = [];
    const homes = nodes.filter((n) => n.home).map((n) => n.name);
    const cheap = nodes.filter((n) => n.cheap).map((n) => n.name);
    const other = nodes.filter((n) => !n.country).map((n) => n.name);
    if (homes.length) {
        special.push(
            group("家宽节点 Auto", "url-test", pool(homes, residential)),
            group("家宽节点 Select", "select", pool(homes, residential))
        );
    }
    if (cheap.length) special.push(group("低倍率节点 Auto", "url-test", pool(cheap, lowCost)));
    const otherGroup = other.length
        ? [group("其他地区 Auto", "url-test", pool(other, undefined, invalid + "|" + knownRegion))]
        : [];

    // 前置代理只选独立节点，不能引用含落地节点的地区组。
    if (landing && (homes.length || nodes.some((n) => n.dialer === "前置代理"))) {
        const front = nodes.filter((n) => !n.home && !n.dialer).map((n) => n.name);
        const bound = nodes
            .filter((n) => n.dialer)
            .map((n) => n.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
        const excluded =
            invalid + "|" + residential + (bound.length ? "|^(?:" + bound.join("|") + ")$" : "");
        const source = regexFilter
            ? { ...pool([], undefined, excluded), proxies: ["DIRECT"] }
            : { proxies: ["DIRECT", ...front] };
        chain.push(group("前置代理", "select", source));
        if (homes.length) chain.push(group("落地节点", "select", pool(homes, residential)));
    }

    for (const country of regions) {
        const members = nodes.filter((n) => n.country === country);
        if (!members.length || members.length < flags.countryThreshold) continue;
        const pattern = regionPattern(country);
        const normal = pool(
            members.map((n) => n.name),
            pattern
        );
        const name = country + "节点";
        if (legacy) {
            const types = ["select", "url-test", "load-balance"] as const;
            regional.push(group(name, types[flags.groupType], normal, country, 2));
            continue;
        }
        regional.push(group(name + " Auto", "url-test", normal, country));
        if (!commonRegions.includes(country)) continue;
        regional.push(group(name + " Select", "select", normal, country));
        const home = members.filter((n) => n.home).map((n) => n.name);
        if (home.length) {
            const hp = pool(home, "^(?=.*(?:" + residential + "))(?=.*" + pattern + ").+$");
            regional.push(
                group(country + "家宽 Auto", "url-test", hp, country),
                group(country + "家宽 Select", "select", hp, country)
            );
        }
        if (lb) regional.push(group(name + " LB", "load-balance", normal, country, lb));
    }
    const hasAll = all.length || regexFilter;
    const auto = hasAll ? [group("自动选择", "url-test", pool(all))] : [];
    const manual = hasAll ? [group("手动选择", "select", pool(all))] : [];
    const fallback = hasAll ? [group("故障转移", "fallback", pool(all))] : [];
    const base = [...auto, ...manual, ...fallback];
    const pools = [...base, ...chain, ...special, ...regional, ...otherGroup];
    const available = new Set(["DIRECT", "REJECT", "选择代理", ...pools.map((g) => g.name)]);
    function select(name: string, options: string[]) {
        const choices = [...new Set(options.filter((o) => available.has(o)))];
        return group(name, "select", { proxies: choices });
    }
    const groups = [
        select("选择代理", [
            ...base.map((g) => g.name),
            ...regional.map((g) => g.name),
            ...special.map((g) => g.name),
            ...otherGroup.map((g) => g.name),
            "落地节点",
            "DIRECT",
        ]),
        ...auto,
        ...manual,
        ...businesses.map((b) => select(b.name, candidates(b, legacy))),
    ];
    if (flags.adblock) groups.push(select("广告拦截", ["REJECT", "DIRECT"]));
    groups.push(
        ...fallback,
        select("Final", [
            "选择代理",
            "DIRECT",
            "自动选择",
            "手动选择",
            "故障转移",
            ...regional
                .filter((g) => /^(香港|美国)/.test(g.name) && !g.name.endsWith(" LB"))
                .map((g) => g.name),
            "家宽节点 Select",
            "低倍率节点 Auto",
        ]),
        ...chain,
        ...special,
        ...regional,
        ...otherGroup
    );
    const children = groups.map((g) => g.name);
    groups.push(
        group(
            "GLOBAL",
            "select",
            regexFilter ? { ...pool([]), proxies: children } : { proxies: [...children, ...all] }
        )
    );
    return groups;
}
