/**
 * YAML 生成器
 * 使用 fake_proxies.json 中的假代理列表，载入 convert.js，
 * 组合不同参数调用其 main(config) 生成 Clash/Stash 配置，并输出为 YAML 文件。
 *
 * 支持的布尔参数在下面的 FLAGS 数组中定义，与 convert.js 内保持一致。
 * 按 lb、adblock 和布尔标志生成，同时兼容旧 gt 文件名。
 *
 * 可通过环境变量 LIMIT_COMBOS（整数）限制生成前 N 个组合。
 */

import {
    existsSync,
    mkdirSync,
    readdirSync,
    readFileSync,
    unlinkSync,
    writeFileSync,
} from "node:fs";
import path from "node:path";
import process from "node:process";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import YAML from "yaml";

import { regions } from "../../src/constants";
import type { ClashConfig, ProxyNode } from "../../src/types";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_DIR = path.resolve(__dirname, "../..");
const GENERATOR_DIR = __dirname;
const CONVERT_FILE = path.join(BASE_DIR, "convert.js");
const FAKE_PROXIES_FILE = path.join(GENERATOR_DIR, "fake_proxies.json");
const OUTPUT_DIR = path.join(BASE_DIR, "yamls");

const FLAGS = ["landing", "ipv6", "full", "keepalive", "fakeip", "quic", "tun"] as const;

type FlagName = (typeof FLAGS)[number];
type FlagArgs = Record<FlagName, boolean>;

const GROUPTYPE_VALUES = [0, 1, 2] as const;
type GroupTypeValue = (typeof GROUPTYPE_VALUES)[number];

type Variant = { grouptype: GroupTypeValue } | { lb: number; adblock: number };
type GeneratorScriptArgs = FlagArgs & { regex: true } & Variant;

interface ComboArgs {
    flags: FlagArgs;
    variant: Variant;
}

interface VmSandbox extends Record<string, unknown> {
    $arguments: GeneratorScriptArgs;
    console: Console;
    main?: (config: ClashConfig) => ClashConfig;
}

const FLAG_SHORT_NAMES: Record<FlagName, string> = {
    landing: "landing",
    ipv6: "ipv6",
    full: "full",
    keepalive: "keepalive",
    fakeip: "fakeip",
    quic: "quic",
    tun: "tun",
};

function loadFakeConfig(): ClashConfig {
    const raw = readFileSync(FAKE_PROXIES_FILE, "utf-8");
    const json = JSON.parse(raw) as ClashConfig;
    if (!json.proxies || !Array.isArray(json.proxies)) {
        throw new Error("fake_proxies.json 缺少 proxies 数组");
    }
    return { ...json, proxies: addCountryCoverageProxies(json.proxies) };
}

function addCountryCoverageProxies(proxies: ProxyNode[]): ProxyNode[] {
    const seen = new Set(proxies.map((proxy) => proxy.name));
    const coverageProxies = regions
        .map((country) => `${country}01`)
        .filter((name) => !seen.has(name))
        .map((name) => ({ name }));

    // 预生成的 YAML 必须保留动态家宽、低倍率和其他地区过滤器。
    return [
        ...proxies,
        ...coverageProxies,
        ...regions.map((country) => ({ name: country + " 家宽" })),
        { name: "其他 0.5x" },
    ];
}

function toYAML(obj: ClashConfig): string {
    return YAML.stringify(obj, { indent: 2, simpleKeys: false });
}

function generateArgCombos(): ComboArgs[] {
    const combos: ComboArgs[] = [];
    for (let mask = 0; mask < 1 << FLAGS.length; mask++) {
        const flags = {} as FlagArgs;
        FLAGS.forEach((flag, i) => {
            flags[flag] = Boolean(mask & (1 << i));
        });
        for (const lb of [0, 1, 2, 3])
            for (const adblock of [1, 0, 2]) {
                combos.push({ flags, variant: { lb, adblock } });
            }
        for (const grouptype of GROUPTYPE_VALUES) combos.push({ flags, variant: { grouptype } });
    }
    return combos;
}

function runConvert(baseConfig: ClashConfig, args: ComboArgs): ClashConfig {
    const code = readFileSync(CONVERT_FILE, "utf-8");
    const sandbox: VmSandbox = {
        $arguments: { ...args.flags, ...args.variant, regex: true },
        console,
    };

    vm.createContext(sandbox);
    vm.runInContext(code, sandbox, { filename: "convert.js" });

    if (typeof sandbox.main !== "function") {
        throw new Error("convert.js 未暴露 main 函数 (未在顶层定义?)");
    }

    const configCopy = JSON.parse(JSON.stringify(baseConfig)) as ClashConfig;
    return sandbox.main(configCopy);
}

function getShortName(flag: FlagName): string {
    return FLAG_SHORT_NAMES[flag];
}

function fileNameFromArgs(args: ComboArgs): string {
    const flagParts = FLAGS.map((flag) => `${getShortName(flag)}-${Number(args.flags[flag])}`);
    const v = args.variant;
    const prefix = "grouptype" in v ? `gt-${v.grouptype}` : `lb-${v.lb}_adblock-${v.adblock}`;
    return `config_${prefix}_${flagParts.join("_")}.yaml`;
}

function ensureDir(dirPath: string): void {
    if (!existsSync(dirPath)) {
        mkdirSync(dirPath, { recursive: true });
    }
}

function cleanupLegacyYamlFiles(): void {
    const flagPatterns = FLAGS.map((flag) => `${getShortName(flag)}-\\d`);
    const currentPattern = new RegExp(
        `^config_(?:gt-[012]|lb-[0-3]_adblock-[012])_${flagPatterns.join("_")}\\.yaml$`
    );

    for (const fileName of readdirSync(OUTPUT_DIR)) {
        if (!/^config_.*\.yaml$/.test(fileName)) {
            continue;
        }
        if (currentPattern.test(fileName)) {
            continue;
        }

        try {
            unlinkSync(path.join(OUTPUT_DIR, fileName));
        } catch {
            // 忽略单文件删除失败，继续清理后续文件
        }
    }
}

function resolveLimit(total: number): number {
    const raw = process.env.LIMIT_COMBOS;
    if (!raw) return total;

    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed) || parsed <= 0) {
        return total;
    }
    return Math.min(parsed, total);
}

// 只在本地按当前订阅裁剪空组，不向发布目录写入用户数据。
function generateLocal(profile: string): void {
    let nodes: ProxyNode[];
    try {
        const parsed = YAML.parse(readFileSync(profile, "utf8"), {
            logLevel: "silent",
        }) as ClashConfig;
        nodes = (parsed.proxies ?? []).map(({ name }) => ({ name }));
    } catch {
        throw new Error("本地订阅读取失败，请检查路径和 YAML 格式");
    }
    if (!nodes.length) throw new Error("本地订阅需要非空 proxies 列表");
    const flags: FlagArgs = {
        tun: process.argv.includes("--tun"),
        quic: process.argv.includes("--quic"),
        ipv6: process.argv.includes("--ipv6"),
        fakeip: true,
        landing: false,
        full: false,
        keepalive: false,
    };
    const lb = process.argv.includes("--lb") ? 1 : 0;
    const config = runConvert({ proxies: nodes }, { flags, variant: { lb, adblock: 1 } });
    delete config.proxies;
    const dir = path.join(BASE_DIR, "local-overrides");
    ensureDir(dir);
    const output = path.join(dir, lb ? "Clash-Verge-LB.yaml" : "Clash-Verge.yaml");
    writeFileSync(output, toYAML(config), "utf8");
    console.log("已生成本地覆写", output);
}

export function main(): void {
    if (!existsSync(CONVERT_FILE)) {
        throw new Error("未找到 convert.js，请先运行 npm run build");
    }

    const index = process.argv.indexOf("--profile");
    if (index !== -1) return generateLocal(process.argv[index + 1]);
    const baseConfig = loadFakeConfig();
    ensureDir(OUTPUT_DIR);
    cleanupLegacyYamlFiles();

    const combos = generateArgCombos();
    const limit = resolveLimit(combos.length);
    let count = 0;

    console.log(`将生成 ${limit} 个 YAML 文件 (共 ${combos.length} 种组合)`);

    for (const args of combos) {
        if (count >= limit) break;

        const config = runConvert(baseConfig, args);
        delete config.proxies;

        const yaml = toYAML(config);
        const filePath = path.join(OUTPUT_DIR, fileNameFromArgs(args));
        writeFileSync(filePath, `${yaml}\n`, "utf-8");
        console.log(`[生成] ${path.relative(process.cwd(), filePath)}`);
        count += 1;
    }

    console.log(`完成：输出 ${count} 个 YAML 文件到 ${path.relative(process.cwd(), OUTPUT_DIR)}`);
}

try {
    main();
} catch (error) {
    console.error("生成失败:", error);
    process.exit(1);
}
