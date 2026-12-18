const test = require("node:test");
const assert = require("node:assert/strict");
const { require: loadTS } = require("tsx/cjs/api");
const { generateLoon } = loadTS("../scripts/loon_generator/generator.ts", __filename);
const config = generateLoon();
const lines = config.split("\n").filter((line) => line && !line.startsWith("#"));
const rows = lines.filter((line) => line.includes(" = ") && !line.includes("NameRegex"));
const filters = new Map(
    [...config.matchAll(/^(\w+) = NameRegex, FilterKey = "\(\?i\)(.+)"$/gm)].map(([, name, re]) => [
        name,
        new RegExp(re, "i"),
    ])
);
const remote = lines.filter((line) => line.startsWith("https://"));

test("Loon 负载均衡默认关闭，开启 PCC 仅增加六个地区组和候选项", () => {
    const enabled = generateLoon({ loadBalance: true });
    assert.doesNotMatch(config, /节点 LB|load-balance/);
    const groups = enabled.split("\n").filter((line) => line.includes(" = load-balance,"));
    const regions = ["香港", "美国", "日本", "新加坡", "台湾", "韩国"];
    const codes = ["HK", "US", "JP", "SG", "TW", "KR"];
    assert.equal(groups.length, regions.length);
    for (const [i, region] of regions.entries()) {
        const name = region + "节点 LB";
        assert.ok(
            groups[i].startsWith(
                name +
                    " = load-balance," +
                    codes[i] +
                    "_Filter,interval = 600,algorithm = pcc,max-timeout = 3000,img-url = https://"
            )
        );
        for (const parent of ["选择代理", "YouTube", "游戏下载"]) {
            const line = enabled.split("\n").find((row) => row.startsWith(parent + " = "));
            assert.ok(line.includes("," + name + ","));
        }
    }
    const original = enabled
        .split("\n")
        .filter((row) => !groups.includes(row))
        .join("\n")
        .replace(/,(香港|美国|日本|新加坡|台湾|韩国)节点 LB/g, "");
    assert.equal(original, config);
    assert.equal(generateLoon(), config);
});

test("Loon 默认启用 Lite，Full 仅作注释，个人 ASN 订阅不进入片段", () => {
    assert.match(
        config,
        /adblockloonlite\.list, policy=广告拦截, tag=广告拦截, enabled=true\n# https:\/\/[^\n]+\/adblockloon\.list, policy=广告拦截, tag=广告拦截 Full, enabled=true/
    );
    assert.doesNotMatch(config, /^https:.*\/adblockloon\.list|ASN\.(Telegram|China)\.list/m);
});

test("Loon 仅输出四段，组名、筛选器、分流目标可解析", () => {
    assert.deepEqual(
        lines.filter((line) => line.startsWith("[")),
        ["[Proxy Group]", "[Remote Filter]", "[Rule]", "[Remote Rule]"]
    );
    assert.doesNotMatch(config, /undefined|\n\n\n|\.mrs,|\.yaml,/);
    const names = new Set(rows.map((line) => line.split(" = ")[0]));
    assert.equal(names.size, rows.length);
    assert.equal(filters.size, 25);
    const valid = new Set(["DIRECT", "REJECT", ...names]);
    for (const row of rows) {
        const def = row.slice(row.indexOf(" = ") + 3);
        for (const candidate of def
            .split(",")
            .slice(1)
            .filter((field) => !field.includes(" = ")))
            assert.ok(valid.has(candidate) || filters.has(candidate), candidate);
        assert.match(row, /img-url = https:\/\//);
    }
    for (const line of lines.filter((x) => /^(GEOIP|FINAL),/.test(x)))
        assert.ok(valid.has(line.split(",")[line.startsWith("FINAL") ? 1 : 2]));
    for (const line of remote) assert.ok(valid.has(line.match(/policy=([^,]+)/)[1]), line);
    assert.equal(new Set(remote.map((x) => x.match(/tag=([^,]+)/)[1])).size, remote.length);
});

test("Loon 的 Apple Intelligence 在 AI 聚合前，其他业务顺序与 Clash 一致", () => {
    const { buildRouting } = loadTS("../src/rules.ts", __filename);
    const { buildFeatureFlags } = loadTS("../src/args.ts", __filename);
    const clash = buildRouting(buildFeatureFlags({}))
        .rules.filter((x) => x.startsWith("RULE-SET,"))
        .map((x) => x.split(",")[2]);
    assert.ok(!clash.includes("Apple Intelligence"));
    clash.splice(clash.indexOf("Gemini") + 1, 0, "Apple Intelligence");
    assert.deepEqual(
        remote.map((x) => x.match(/policy=([^,]+)/)[1]),
        clash
    );
    assert.match(config, /\n\n# AI 服务\nOpenAI = /);
    assert.match(config, /\n\n美国节点 Auto = url-test,US_Filter,interval = 600,tolerance = 100/);
});

test("Loon 地区、家宽及低倍率筛选", () => {
    const matches = (id, s) => filters.get(id + "_Filter").test(s);
    for (const name of ["狮城 01 TR", "🇸🇬 SG TR"]) {
        assert.ok(matches("SG", name));
        assert.ok(!matches("TR", name));
    }
    assert.ok(matches("TR", "TR 01"));
    assert.ok(matches("JP_Residential", "东京 落地"));
    assert.ok(!matches("JP_Residential", "东京 01"));
    assert.ok(matches("LowRate", "香港 0.2x"));
    assert.ok(matches("Other", "瑞士"));
    assert.ok(!matches("Other", "东京"));
    for (const re of filters.values()) assert.ok(!re.test("日本 家宽 剩余流量 0.2x"));
});
