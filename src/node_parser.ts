import { regions } from "./constants";
import type { ProxyNode } from "./types";

interface RegionRule {
    plain: string;
    codes?: string;
    short?: string;
    extra?: string;
}

// 单层简洁地区规则，与 Loon 过滤写法保持一致。
const regionRules: Record<string, RegionRule> = {
    香港: {
        plain: "🇭🇰|香港|Hong[ ._-]*Kong|深港|广港|粤港|沪港|九龙|九龍|Kowloon|新界|沙田|荃湾|荃灣|葵涌",
        codes: "HKG|HK",
        short: "港",
    },
    美国: {
        plain: "🇺🇸|美国|美國|United[ ._-]*States|America|美西|美东|美東|沪美|深美|广美|波特兰|达拉斯|俄勒冈|凤凰城|费利蒙|硅谷|旧金山|舊金山|拉斯维加斯|洛杉矶|洛杉磯|圣何塞|圣克拉拉|西雅图|芝加哥|纽约|紐約|亚特兰大|迈阿密|华盛顿|Los[ ._-]*Angeles|New[ ._-]*York|San[ ._-]*Jose|San[ ._-]*Francisco|Silicon[ ._-]*Valley|Seattle|Dallas|Chicago|Miami|Atlanta|Phoenix|Portland|Fremont|Ashburn",
        codes: "USA|US|JFK|EWR|IAD|ATL|ORD|MIA|NYC|LAX|SFO|SEA|DFW|SJC",
        short: "美",
    },
    日本: {
        plain: "🇯🇵|日本|Japan|川日|泉日|沪日|深日|广日|京日|东京|東京|大阪|埼玉|关西|関西|名古屋|福冈|福岡|Tokyo|Osaka|Kansai|Nagoya|Fukuoka",
        codes: "JPN|JP|NRT|HND|KIX|TYO|OSA",
        short: "日",
    },
    新加坡: {
        plain: "🇸🇬|新加坡|Singapore|狮城|獅城|广新|深新|沪新",
        codes: "SGP|SIN|SG",
        short: "坡",
    },
    台湾: {
        plain: "🇹🇼|台湾|台灣|臺灣|Taiwan|台北|臺北|新北|彰化|高雄|台中|臺中|桃园|桃園|广台|深台|沪台|Taipei|Kaohsiung|Taichung",
        codes: "TWN|TPE|ROC|TW",
        short: "台臺",
    },
    韩国: {
        plain: "🇰🇷|韩国|韓國|南韩|南韓|Korea|春川|首尔|首爾|釜山|仁川|沪韩|广韩|深韩|Chuncheon|Seoul|Busan|Incheon",
        codes: "KOR|ICN|KR",
        short: "韩韓",
    },
    澳门: {
        plain: "🇲🇴|澳门|澳門|Macau|Macao",
        codes: "MAC|MO",
    },
    加拿大: {
        plain: "🇨🇦|加拿大|Canada|多伦多|多倫多|渥太华|温哥华|溫哥華|卡尔加里|蒙特利尔|蒙特利爾|Montreal|Vancouver|Toronto|Ottawa|Calgary",
        codes: "CAN|YVR|YYZ|YUL|CA",
    },
    英国: {
        plain: "🇬🇧|英国|英國|Britain|United[ ._-]*Kingdom|England|伦敦|倫敦|London|曼彻斯特|Manchester",
        codes: "GBR|LHR|MAN|UK",
        // 保留 GB，但避开紧贴数字的容量写法（如 100GB）。
        extra: "(?<![a-z0-9])GB(?![a-z])",
    },
    德国: {
        plain: "🇩🇪|德国|德國|Germany|Deutschland|柏林|法兰克福|法蘭克福|慕尼黑|Berlin|Munich|Frankfurt",
        codes: "DEU|MUC|DE",
        short: "德",
    },
    法国: {
        plain: "🇫🇷|法国|法國|France|巴黎|马赛|馬賽|Marseille|Paris",
        codes: "FRA|CDG|MRS|FR",
        short: "法",
    },
    澳大利亚: {
        plain: "🇦🇺|澳大利亚|澳大利亞|澳洲|Australia|悉尼|墨尔本|墨爾本|Sydney|Melbourne",
        codes: "AUS|AU",
    },
    菲律宾: {
        plain: "🇵🇭|菲律宾|菲律賓|Philippines|马尼拉|馬尼拉|Manila",
        codes: "PHL|MNL|PH",
    },
    土耳其: {
        plain: "🇹🇷|土耳其|Turkey|Turkiye|Türkiye|伊斯坦布尔|伊斯坦布爾|Istanbul",
        codes: "TUR|IST",
    },
    阿根廷: {
        plain: "🇦🇷|阿根廷|Argentina|布宜诺斯艾利斯|布宜諾斯艾利斯|Buenos[ ._-]*Aires",
        codes: "ARG|EZE|AR",
    },
};

// 匹配任意地区国旗，避免其他国家带 TR 后缀时误入土耳其。
const anyFlag = "(?:🇦|🇧|🇨|🇩|🇪|🇫|🇬|🇭|🇮|🇯|🇰|🇱|🇲|🇳|🇴|🇵|🇶|🇷|🇸|🇹|🇺|🇻|🇼|🇽|🇾|🇿){2}";

function basePattern(country: string) {
    const { plain, codes, short, extra } = regionRules[country];
    const parts = [plain];
    if (codes) parts.push("(?<![a-z])(?:" + codes + ")(?![a-z])");
    if (extra) parts.push(extra);
    if (short) parts.push("(?<![一-龥0-9])[" + short + "](?=[0-9\\s._\\-()（）\\[\\]|/]|$)");
    return "(?:" + parts.join("|") + ")";
}

const otherThanTurkey = regions.filter((c) => c !== "土耳其").map(basePattern);
const turkeyBase = basePattern("土耳其");
// 仅对最易与线路后缀冲突的 TR 做轻量防串组，其余 14 个地区均为纯单层规则。
const turkeyGuarded =
    "(?:" +
    turkeyBase.slice(3, -1) +
    "|^(?!.*(?:" +
    anyFlag +
    "|" +
    otherThanTurkey.join("|") +
    ")).*(?<![a-z])TR(?![a-z]))";

const patterns = Object.fromEntries(
    regions.map((country) => [country, country === "土耳其" ? turkeyGuarded : basePattern(country)])
);

export function regionPattern(country: string) {
    return patterns[country];
}

// 布尔化简：otherThanTurkey | turkeyBase | (不含国旗且含 TR) 与 15 国并集严格等价。
export const knownRegion =
    otherThanTurkey.join("|") + "|" + turkeyBase + "|^(?!.*" + anyFlag + ").*(?<![a-z])TR(?![a-z])";

const matchers = regions.map((country) => ({
    country,
    re: new RegExp(patterns[country], "i"),
}));

export const invalid = String.raw`剩余流量|剩餘流量|已用流量|可用流量|流量重置|重置时间|到期时间|过期时间|套餐到期|套餐剩余|订阅地址|订阅链接|更新订阅|官方网站|官网地址|机场公告|平台公告|使用说明|联系客服|加入群组|^\s*https?://|(?:剩余|流量|到期|过期|套餐|官网|订阅|重置)\s*[:：]|traffic\s*left|expir(?:e|y|ation)\s*date|reset\s*time`;
export const residential = "家宽|家寬|家庭宽带|家庭寬帶|住宅|Residential|星链|星鏈|Starlink|落地";
export const lowCost = String.raw`低倍率|省流|实验性|實驗性|(?<![0-9.])0\.(?=[0-9]*[1-9])[0-9]+(?![0-9]|\.[0-9]|\s*[kmgt]i?b)`;
const invalidName = new RegExp(invalid, "i");
const homeName = new RegExp(residential, "i");
const cheapName = new RegExp(lowCost, "i");

export function parseNodes(nodes: ProxyNode[]) {
    const seen = new Set<string>();
    const valid = nodes.filter(({ name }) => {
        if (!name?.trim() || invalidName.test(name) || seen.has(name)) return false;
        seen.add(name);
        return true;
    });
    return valid.map((node) => ({
        name: node.name,
        country: matchers.find((m) => m.re.test(node.name))?.country,
        home: homeName.test(node.name),
        cheap: cheapName.test(node.name),
        dialer: node["dialer-proxy"],
    }));
}
