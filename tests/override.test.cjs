const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const regions =
    "香港 美国 日本 新加坡 台湾 韩国 澳门 加拿大 英国 德国 法国 澳大利亚 菲律宾 土耳其 阿根廷".split(
        " "
    );
const sample = [
    ...regions.map((x) => x + " 01"),
    ...regions.slice(0, 6).map((x) => x + " 家宽 0.5x"),
    "泰国 01",
].map((name) => ({ name }));
function run(args, nodes = sample, file = "convert.js") {
    const ctx = args ? { $arguments: args } : {};
    vm.runInNewContext(fs.readFileSync(file, "utf8"), ctx);
    const config = JSON.parse(JSON.stringify(ctx.main({ proxies: nodes })));
    const groups = config["proxy-groups"];
    const map = Object.fromEntries(groups.map((g) => [g.name, g]));
    assert.equal(Object.keys(map).length, groups.length);
    const names = new Set([...Object.keys(map), ...nodes.map((n) => n.name), "REJECT", "DIRECT"]);
    for (const g of groups) {
        assert.ok(g.icon?.startsWith("https://"), g.name);
        assert.ok(g["include-all"] || g.proxies?.length, g.name);
        if (g.proxies) {
            assert.equal(new Set(g.proxies).size, g.proxies.length);
            for (const target of g.proxies) assert.ok(names.has(target), g.name + " → " + target);
        }
        if (g.type !== "select") {
            assert.equal(g.interval, 120);
            assert.equal(g.timeout, 3000);
            assert.equal(g.url, "http://www.gstatic.com/generate_204");
            if (g.type === "url-test") assert.equal(g.tolerance, 50);
        }
    }
    const providers = config["rule-providers"];
    for (const rule of config.rules) {
        const [type, key, target] = rule.split(",");
        if (type === "RULE-SET") {
            assert.ok(providers[key], key);
            assert.ok(names.has(target), target);
        }
    }
    return { config, groups, map, providers };
}

test("默认顺序、图标、候选、兜底和压缩产物", () => {
    const { config, groups, map, providers } = run();
    assert.deepEqual(run(undefined, sample, "convert.min.js").config, config);
    assert.equal(groups.length, 81);
    assert.deepEqual(
        groups.slice(0, 3).map((g) => g.name),
        ["选择代理", "自动选择", "手动选择"]
    );
    assert.deepEqual(
        groups.slice(35, 43).map((g) => g.name),
        ["Binance", "OKX", "RedotPay", "Bybit", "加密货币", "广告拦截", "故障转移", "Final"]
    );
    assert.equal(groups[42].name, "Final");
    assert.equal(map.Gemini.proxies[0], "美国节点 Auto");
    assert.ok(!map["Apple Intelligence"]);
    assert.ok(!providers["apple-intelligence"]);
    assert.deepEqual(
        groups.slice(-3).map((g) => g.name),
        ["阿根廷节点 Auto", "其他地区 Auto", "GLOBAL"]
    );
    assert.equal(map.Final.proxies.length, 15);
    assert.equal(map.OpenAI.proxies.length, 25);
    assert.equal(map.OpenAI.proxies[0], "美国节点 Auto");
    assert.equal(map.Bybit.proxies[0], "香港节点 Auto");
    assert.equal(map.EMBY.proxies[0], "DIRECT");
    assert.ok(map["土耳其节点 Auto"].icon.includes("Turkey"));
    assert.equal(config["geodata-mode"], false);
    assert.equal(providers.GoogleDrive.format, "mrs");
    assert.ok(providers.AdLite);
    assert.equal(config.rules.filter((r) => r.startsWith("IP-CIDR,")).length, 0);
    assert.deepEqual(config.rules.slice(-4), [
        "GEOIP,TELEGRAM,Telegram,no-resolve",
        "GEOIP,NETFLIX,Netflix,no-resolve",
        "GEOIP,CN,DIRECT",
        "MATCH,Final",
    ]);
    const ids = config.rules.filter((r) => r.startsWith("RULE-SET")).map((r) => r.split(",")[1]);
    assert.deepEqual(
        ids,
        "AdLite openai anthropic google-gemini category-ai-cn category-ai-!cn binance okx redotpay bybit category-cryptocurrency youtube netflix disney category-emby tiktok twitch spotify bilibili bahamut ehentai category-porn telegram twitter category-social-media-!cn category-communication microsoft@cn github onedrive GoogleDrive pikpak steam@cn category-game-platforms-download@cn category-games-!cn@cn category-game-platforms-download steam xbox googlefcm google-play@cn google apple microsoft category-dev category-games-!cn category-entertainment GFWList cn".split(
            " "
        )
    );
});
test("广告、负载均衡、链式代理及兼容开关", () => {
    for (const [idx, strategy] of [
        "consistent-hashing",
        "sticky-sessions",
        "round-robin",
    ].entries()) {
        const { groups, map, providers } = run({
            lb: String(idx + 1),
            landing: "true",
            adblock: "2",
            grouptype: "2",
        });
        assert.equal(groups.length, 89);
        assert.equal(groups.filter((g) => g.strategy === strategy).length, 6);
        assert.ok(map["游戏下载"].proxies.includes("美国节点 LB"));
        assert.ok(!map.OpenAI.proxies.includes("美国节点 LB"));
        assert.ok(providers.AdFull && !providers.AdLite);
    }
    const { config, map, providers } = run({ adblock: "0", quic: "true" });
    assert.ok(!map["广告拦截"] && !providers.AdLite && !providers.AdFull);
    assert.ok(!config.rules.join().includes("443"));
    assert.equal(run({ grouptype: "0" }).map["香港节点"].type, "select");
    assert.equal(run({ loadbalance: "true" }).map["香港节点"].strategy, "sticky-sessions");
    assert.equal(run({ loadbalance: "false" }).map["香港节点"].type, "url-test");
    assert.equal(run({ lb: "0", grouptype: "2" }).map["香港节点 Auto"].type, "url-test");
});
test("有效节点与家宽、低倍率、前置隔离", () => {
    const names = [
        "美国 US 落地",
        "Tokyo 10.0x",
        "SGP 10.0.0.1",
        "JP 住宅 0.2x",
        "平台公告",
        "香港 剩余流量 10.0 GB",
        "韓國 實驗性",
        "巴西 01",
        "hk_01",
        "US 02",
    ];
    const nodes = names.map((name) => ({ name }));
    nodes.at(-1)["dialer-proxy"] = "前置代理";
    const { map } = run({ landing: true }, nodes);
    assert.deepEqual(map["美国节点 Auto"].proxies, [names[0], names[9]]);
    assert.deepEqual(map["美国家宽 Select"].proxies, [names[0]]);
    assert.deepEqual(map["香港节点 Select"].proxies, [names[8]]);
    assert.deepEqual(map["低倍率节点 Auto"].proxies, [names[3], names[6]]);
    assert.deepEqual(map["其他地区 Auto"].proxies, [names[7]]);
    assert.deepEqual(map["前置代理"].proxies, [
        "DIRECT",
        names[1],
        names[2],
        names[6],
        names[7],
        names[8],
    ]);
    assert.ok(!map["香港家宽 Auto"]);
    assert.equal(map["自动选择"].proxies.length, 8);
    assert.deepEqual(run({}, []).map["选择代理"].proxies, ["DIRECT"]);
    assert.equal(run({ threshold: "3" }).map.OpenAI.proxies[0], "家宽节点 Select");
});
test("线路标签不能让新加坡节点重复进入土耳其组", () => {
    const nodes = ["🇸🇬 狮城 01 TR", "🇹🇷 土耳其", "TR 02", "🇮🇳 印度 01 TR"].map((name) => ({
        name,
    }));
    const { map } = run({ regex: true }, nodes);
    for (const key of ["新加坡节点 Auto", "土耳其节点 Auto", "其他地区 Auto"]) {
        const g = map[key];
        const test = g.filter ? new RegExp(g.filter.slice(4), "i") : null;
        const exclude = new RegExp(g["exclude-filter"].slice(4), "i");
        const selected = nodes
            .map((n) => n.name)
            .filter((n) => (!test || test.test(n)) && !exclude.test(n));
        assert.deepEqual(selected, run({}, nodes).map[key].proxies, key);
    }
});
test("单层地区识别、TR 防串组、GB 与单字边界在 JS 和正则模式完全一致", () => {
    const cases = {
        "🇸🇬 狮城 01 TR": "新加坡",
        "🇹🇷 土耳其 01": "土耳其",
        "🇹🇷 01 TR": "土耳其",
        "TR 01": "土耳其",
        "🇮🇳 印度 01 TR": "其他地区",
        "🇨🇳 回国 01 TR": "其他地区",
        "🇨🇳 台湾 01": "台湾",
        "广港 01": "香港",
        "港(家宽)": "香港",
        "沪美 01": "美国",
        "Los_Angeles 01": "美国",
        "多伦多 01": "加拿大",
        "墨尔本 01": "澳大利亚",
        "GB 01": "英国",
        "俄罗斯 100GB": "其他地区",
        "巴西 12月16日": "其他地区",
        "巴西 限3台": "其他地区",
        "日 01": "日本",
    };
    const nodes = [...sample, ...Object.keys(cases).map((name) => ({ name }))];
    const dynamic = run({}, nodes).map;
    const regex = run({ regex: true }, nodes).map;
    const pools = [...regions.map((x) => x + "节点 Auto"), "其他地区 Auto"];
    for (const [name, expected] of Object.entries(cases)) {
        const target = expected === "其他地区" ? "其他地区 Auto" : expected + "节点 Auto";
        assert.deepEqual(
            pools.filter((k) => dynamic[k].proxies.includes(name)),
            [target],
            name
        );
        assert.deepEqual(
            pools.filter((k) => {
                const g = regex[k];
                return (
                    (!g.filter || new RegExp(g.filter.slice(4), "i").test(name)) &&
                    !new RegExp(g["exclude-filter"].slice(4), "i").test(name)
                );
            }),
            [target],
            name
        );
    }
});
test("保留客户端接管的基础字段和 tun 子字段", () => {
    const ctx = { $arguments: { quic: "true", tun: "true" } };
    vm.runInNewContext(fs.readFileSync("convert.js", "utf8"), ctx);
    const result = ctx.main({
        "mixed-port": 7897,
        mode: "rule",
        secret: "keep",
        "external-controller": "127.0.0.1:9097",
        tun: { "auto-route": true, "strict-route": true, "dns-mode": "normal" },
        proxies: [{ name: "🇭🇰 香港 01" }],
    });
    assert.equal(result["mixed-port"], 7897);
    assert.equal(result.secret, "keep");
    assert.equal(result["external-controller"], "127.0.0.1:9097");
    assert.equal(result.tun.enable, true);
    assert.equal(result.tun["auto-route"], true);
    assert.equal(result.tun["strict-route"], true);
    assert.equal(result.tun["dns-mode"], "normal");
});
test("正则模式筛选模拟订阅", () => {
    const { map } = run({ regex: true, landing: true });
    for (const key of [
        "美国节点 Auto",
        "香港家宽 Auto",
        "低倍率节点 Auto",
        "其他地区 Auto",
        "自动选择",
        "手动选择",
    ]) {
        const g = map[key],
            rx = (x) => new RegExp(x?.slice(4) ?? "", "i");
        const selected = sample.filter(
            (n) => rx(g.filter).test(n.name) && !rx(g["exclude-filter"]).test(n.name)
        );
        assert.deepEqual(
            selected.map((n) => n.name),
            run({ landing: true }).map[key].proxies,
            key
        );
    }
});
