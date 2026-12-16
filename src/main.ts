/*!
Substore / Mihomo 覆写脚本（基于 powerfullz/override-rules 修改）
https://github.com/JXY415/override-rules
lb=0/1/2/3：关闭 / 一致性哈希 / 粘性会话 / 轮询
adblock=0/1/2：关闭 / Lite（默认） / Full
可选 landing、ipv6、full、keepalive、fakeip、quic、regex、tun、threshold。
兼容旧 grouptype 和 loadbalance 参数，显式 lb 优先。
*/
import { buildFeatureFlags } from "./args";
import { buildProxyGroups } from "./proxy_groups";
import { buildRouting } from "./rules";
import { buildDns, snifferConfig } from "./dns";
import { buildTunConfig } from "./tun";
import type { ClashConfig, ScriptArgs } from "./types";

const geoBase = "https://raw.githubusercontent.com/Loyalsoldier/geoip/release";
const geoxURL = {
    mmdb: geoBase + "/Country.mmdb",
    asn: geoBase + "/GeoLite2-ASN.mmdb",
    // DNS fake-ip-filter 仍引用 geosite:private 和 connectivity-check。
    geosite: "https://gcore.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geosite.dat",
};
declare const $arguments: ScriptArgs;
const flags = buildFeatureFlags(typeof $arguments === "undefined" ? {} : ($arguments ?? {}));
function main(config: ClashConfig): ClashConfig {
    const { fullConfig, ipv6Enabled, keepAliveEnabled, fakeIPEnabled, tunEnabled } = flags;
    return {
        ...config,
        proxies: config.proxies,
        ...(fullConfig && {
            "mixed-port": 7890,
            "redir-port": 7892,
            "tproxy-port": 7893,
            "routing-mark": 7894,
            "allow-lan": true,
            "bind-address": "*",
            ipv6: ipv6Enabled,
            mode: "rule",
            "unified-delay": true,
            "tcp-concurrent": true,
            "find-process-mode": "off",
            "log-level": "info",
            "geodata-loader": "standard",
            "external-controller": ":9999",
            "disable-keep-alive": !keepAliveEnabled,
        }),
        profile: { ...config.profile, "store-selected": true },
        "proxy-groups": buildProxyGroups(config.proxies ?? [], flags),
        ...buildRouting(flags),
        sniffer: snifferConfig,
        dns: buildDns({ fakeIPEnabled, ipv6Enabled }),
        tun: { ...config.tun, ...buildTunConfig(tunEnabled) },
        "geodata-mode": false,
        "geox-url": geoxURL,
    };
}
(globalThis as Record<string, unknown>).main = main;
