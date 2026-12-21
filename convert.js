/*!
Substore / Mihomo 覆写脚本（基于 powerfullz/override-rules 修改）
https://github.com/JXY415/override-rules
lb=0/1/2/3：关闭 / 一致性哈希 / 粘性会话 / 轮询
adblock=0/1/2：关闭 / Lite（默认） / Full
可选 landing、ipv6、full、keepalive、fakeip、quic、regex、tun、threshold。
兼容旧 grouptype 和 loadbalance 参数，显式 lb 优先。
*/
"use strict";
(() => {
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __commonJS = (cb, mod) => function __require() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };

  // src/utils.ts
  function parseBool(value, defaultValue = false) {
    if (typeof value === "undefined") return defaultValue;
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
      return value.toLowerCase() === "true" || value === "1";
    }
    return false;
  }
  function parseNumber(value, defaultValue = 0) {
    if (value === null || typeof value === "undefined") {
      return defaultValue;
    }
    const num = parseInt(String(value), 10);
    return Number.isNaN(num) ? defaultValue : num;
  }
  var init_utils = __esm({
    "src/utils.ts"() {
      "use strict";
    }
  });

  // src/args.ts
  function parseGroupType(args) {
    const fallback = args.loadbalance !== void 0 ? parseBool(args.loadbalance) ? 2 : 1 : 0;
    const raw = parseNumber(args.grouptype, fallback);
    if (raw === 0 || raw === 1 || raw === 2) return raw;
    return 0;
  }
  function buildFeatureFlags(args) {
    const lb = parseNumber(args.lb, 0);
    const ad = parseNumber(args.adblock, 1);
    return {
      legacy: args.lb === void 0 && (args.grouptype !== void 0 || args.loadbalance !== void 0),
      lb: lb === 1 || lb === 2 || lb === 3 ? lb : 0,
      adblock: ad === 0 || ad === 2 ? ad : 1,
      groupType: parseGroupType(args),
      landing: parseBool(args.landing),
      ipv6Enabled: parseBool(args.ipv6),
      fullConfig: parseBool(args.full),
      keepAliveEnabled: parseBool(args.keepalive),
      fakeIPEnabled: parseBool(args.fakeip, true),
      quicEnabled: parseBool(args.quic),
      regexFilter: parseBool(args.regex),
      tunEnabled: parseBool(args.tun),
      countryThreshold: parseNumber(args.threshold, 0)
    };
  }
  var init_args = __esm({
    "src/args.ts"() {
      "use strict";
      init_utils();
    }
  });

  // src/constants.ts
  var loon, lige, qure, icons, commonRegions, otherRegions, regions, testSettings, strategies;
  var init_constants = __esm({
    "src/constants.ts"() {
      "use strict";
      loon = "https://raw.githubusercontent.com/o-ocn/icons/main/loon/icons/";
      lige = "https://raw.githubusercontent.com/lige47/QuanX-icon-rule/main/icon/";
      qure = "https://gcore.jsdelivr.net/gh/Koolson/Qure@master/IconSet/Color/";
      icons = {
        选择代理: loon + "the_magic/Fast.png",
        自动选择: loon + "fmz200/apps/UrlTest.png",
        手动选择: loon + "ligeicon/05icon/lightning(1).png",
        故障转移: lige + "05icon/liuliang(3).png",
        OpenAI: loon + "ligeicon/04ProxySoft/chatgpt(1).png",
        Claude: lige + "04ProxySoft/claude(1).png",
        Gemini: loon + "fmz200/apps/Gemini_01.png",
        // "Apple Intelligence": loon + "ligeicon/03CNSoft/AppleIntelligence.png",
        "国内 AI": lige + "03CNSoft/deepseek.png",
        "海外 AI": lige + "04ProxySoft/Copilot.png",
        YouTube: lige + "04ProxySoft/youtube(4).png",
        Netflix: lige + "04ProxySoft/netflix(red).png",
        "Disney+": lige + "04ProxySoft/disney.png",
        EMBY: lige + "04ProxySoft/emby.png",
        TikTok: lige + "04ProxySoft/tiktok(1).png",
        Twitch: lige + "04ProxySoft/twitch.png",
        Spotify: lige + "04ProxySoft/spotify(green).png",
        哔哩哔哩: lige + "03CNSoft/bilibili.png",
        巴哈姆特: lige + "04ProxySoft/bahamute.png",
        Private: loon + "fmz200/others/18Plus.png",
        国际娱乐: loon + "ligeicon/04ProxySoft/xTerm256.png",
        Telegram: lige + "04ProxySoft/telegram(2).png",
        X: lige + "04ProxySoft/twitter(2).png",
        海外社交: lige + "05icon/quanqiu(2).png",
        海外通信: qure + "Mail.png",
        GitHub: lige + "04ProxySoft/github(1).png",
        开发服务: loon + "fmz200/apps/Category_Productivity.png",
        OneDrive: lige + "03CNSoft/OneDrive.png",
        "Google Drive": lige + "04ProxySoft/GoogleDrive.png",
        PikPak: lige + "03CNSoft/pikpak.png",
        谷歌服务: lige + "04ProxySoft/google(2).png",
        苹果服务: loon + "fmz200/apps/Apple_Classic.png",
        微软服务: lige + "03CNSoft/microsoft.png",
        Steam: loon + "ligeicon/03CNSoft/steam(2).png",
        Xbox: lige + "04ProxySoft/xbox.png",
        游戏下载: loon + "fmz200/apps/Download.png",
        海外游戏: qure + "Game.png",
        Bybit: loon + "ligeicon/04ProxySoft/bybit.png",
        RedotPay: loon + "ligeicon/04ProxySoft/redotpay.png",
        OKX: lige + "04ProxySoft/okx.png",
        Binance: lige + "04ProxySoft/bian.png",
        加密货币: lige + "04ProxySoft/Bitcoin.png",
        广告拦截: loon + "fmz200/apps/AdblockPlus.png",
        Final: loon + "fmz200/apps/Final.png",
        "家宽节点 Auto": lige + "05icon/home(2).png",
        "家宽节点 Select": lige + "05icon/home(2).png",
        "低倍率节点 Auto": loon + "fmz200/apps/Download.png",
        "其他地区 Auto": loon + "fmz200/apps/Category_Globe.png",
        香港: lige + "01Country/Hongkong(2).png",
        美国: lige + "01Country/US(1).png",
        日本: lige + "01Country/Japan(1).png",
        新加坡: lige + "01Country/singapore(2).png",
        台湾: lige + "01Country/taiwan(2).png",
        韩国: lige + "01Country/Korea(1).png",
        澳门: lige + "01Country/Macao(2).png",
        加拿大: loon + "colorful_flags/CA.png",
        英国: lige + "01Country/UnitedKingdom.png",
        德国: lige + "01Country/Germany.png",
        法国: loon + "colorful_flags/FR.png",
        澳大利亚: lige + "01Country/Australia.png",
        菲律宾: lige + "01Country/RepublicofthePhilippines(1).png",
        土耳其: lige + "01Country/Turkey(2).png",
        阿根廷: lige + "01Country/Argentina(2).png",
        前置代理: qure + "Area.png",
        落地节点: "https://gcore.jsdelivr.net/gh/Semporia/Hand-Painted-icon@master/Universal/Map.png",
        GLOBAL: qure + "Global.png"
      };
      commonRegions = ["香港", "美国", "日本", "新加坡", "台湾", "韩国"];
      otherRegions = [
        "澳门",
        "加拿大",
        "英国",
        "德国",
        "法国",
        "澳大利亚",
        "菲律宾",
        "土耳其",
        "阿根廷"
      ];
      regions = [...commonRegions, ...otherRegions];
      testSettings = {
        url: "http://www.gstatic.com/generate_204",
        interval: 120,
        timeout: 3e3
      };
      strategies = ["consistent-hashing", "sticky-sessions", "round-robin"];
    }
  });

  // src/node_parser.ts
  function basePattern(country) {
    const { plain, codes, short, extra } = regionRules[country];
    const parts = [plain];
    if (codes) parts.push("(?<![a-z])(?:" + codes + ")(?![a-z])");
    if (extra) parts.push(extra);
    if (short) parts.push("(?<![一-龥0-9])[" + short + "](?=[0-9\\s._\\-()（）\\[\\]|/]|$)");
    return "(?:" + parts.join("|") + ")";
  }
  function regionPattern(country) {
    return patterns[country];
  }
  function parseNodes(nodes) {
    const seen = /* @__PURE__ */ new Set();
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
      dialer: node["dialer-proxy"]
    }));
  }
  var regionRules, anyFlag, otherThanTurkey, turkeyBase, turkeyGuarded, patterns, knownRegion, matchers, invalid, residential, lowCost, invalidName, homeName, cheapName;
  var init_node_parser = __esm({
    "src/node_parser.ts"() {
      "use strict";
      init_constants();
      regionRules = {
        香港: {
          plain: "🇭🇰|香港|Hong[ ._-]*Kong|深港|广港|粤港|沪港|九龙|九龍|Kowloon|新界|沙田|荃湾|荃灣|葵涌",
          codes: "HKG|HK",
          short: "港"
        },
        美国: {
          plain: "🇺🇸|美国|美國|United[ ._-]*States|America|美西|美东|美東|沪美|深美|广美|波特兰|达拉斯|俄勒冈|凤凰城|费利蒙|硅谷|旧金山|舊金山|拉斯维加斯|洛杉矶|洛杉磯|圣何塞|圣克拉拉|西雅图|芝加哥|纽约|紐約|亚特兰大|迈阿密|华盛顿|Los[ ._-]*Angeles|New[ ._-]*York|San[ ._-]*Jose|San[ ._-]*Francisco|Silicon[ ._-]*Valley|Seattle|Dallas|Chicago|Miami|Atlanta|Phoenix|Portland|Fremont|Ashburn",
          codes: "USA|US|JFK|EWR|IAD|ATL|ORD|MIA|NYC|LAX|SFO|SEA|DFW|SJC",
          short: "美"
        },
        日本: {
          plain: "🇯🇵|日本|Japan|川日|泉日|沪日|深日|广日|京日|东京|東京|大阪|埼玉|关西|関西|名古屋|福冈|福岡|Tokyo|Osaka|Kansai|Nagoya|Fukuoka",
          codes: "JPN|JP|NRT|HND|KIX|TYO|OSA",
          short: "日"
        },
        新加坡: {
          plain: "🇸🇬|新加坡|Singapore|狮城|獅城|广新|深新|沪新",
          codes: "SGP|SIN|SG",
          short: "坡"
        },
        台湾: {
          plain: "🇹🇼|台湾|台灣|臺灣|Taiwan|台北|臺北|新北|彰化|高雄|台中|臺中|桃园|桃園|广台|深台|沪台|Taipei|Kaohsiung|Taichung",
          codes: "TWN|TPE|ROC|TW",
          short: "台臺"
        },
        韩国: {
          plain: "🇰🇷|韩国|韓國|南韩|南韓|Korea|春川|首尔|首爾|釜山|仁川|沪韩|广韩|深韩|Chuncheon|Seoul|Busan|Incheon",
          codes: "KOR|ICN|KR",
          short: "韩韓"
        },
        澳门: {
          plain: "🇲🇴|澳门|澳門|Macau|Macao",
          codes: "MAC|MO"
        },
        加拿大: {
          plain: "🇨🇦|加拿大|Canada|多伦多|多倫多|渥太华|温哥华|溫哥華|卡尔加里|蒙特利尔|蒙特利爾|Montreal|Vancouver|Toronto|Ottawa|Calgary",
          codes: "CAN|YVR|YYZ|YUL|CA"
        },
        英国: {
          plain: "🇬🇧|英国|英國|Britain|United[ ._-]*Kingdom|England|伦敦|倫敦|London|曼彻斯特|Manchester",
          codes: "GBR|LHR|MAN|UK",
          // 保留 GB，但避开紧贴数字的容量写法（如 100GB）。
          extra: "(?<![a-z0-9])GB(?![a-z])"
        },
        德国: {
          plain: "🇩🇪|德国|德國|Germany|Deutschland|柏林|法兰克福|法蘭克福|慕尼黑|Berlin|Munich|Frankfurt",
          codes: "DEU|MUC|DE",
          short: "德"
        },
        法国: {
          plain: "🇫🇷|法国|法國|France|巴黎|马赛|馬賽|Marseille|Paris",
          codes: "FRA|CDG|MRS|FR",
          short: "法"
        },
        澳大利亚: {
          plain: "🇦🇺|澳大利亚|澳大利亞|澳洲|Australia|悉尼|墨尔本|墨爾本|Sydney|Melbourne",
          codes: "AUS|AU"
        },
        菲律宾: {
          plain: "🇵🇭|菲律宾|菲律賓|Philippines|马尼拉|馬尼拉|Manila",
          codes: "PHL|MNL|PH"
        },
        土耳其: {
          plain: "🇹🇷|土耳其|Turkey|Turkiye|Türkiye|伊斯坦布尔|伊斯坦布爾|Istanbul",
          codes: "TUR|IST"
        },
        阿根廷: {
          plain: "🇦🇷|阿根廷|Argentina|布宜诺斯艾利斯|布宜諾斯艾利斯|Buenos[ ._-]*Aires",
          codes: "ARG|EZE|AR"
        }
      };
      anyFlag = "(?:🇦|🇧|🇨|🇩|🇪|🇫|🇬|🇭|🇮|🇯|🇰|🇱|🇲|🇳|🇴|🇵|🇶|🇷|🇸|🇹|🇺|🇻|🇼|🇽|🇾|🇿){2}";
      otherThanTurkey = regions.filter((c) => c !== "土耳其").map(basePattern);
      turkeyBase = basePattern("土耳其");
      turkeyGuarded = "(?:" + turkeyBase.slice(3, -1) + "|^(?!.*(?:" + anyFlag + "|" + otherThanTurkey.join("|") + ")).*(?<![a-z])TR(?![a-z]))";
      patterns = Object.fromEntries(
        regions.map((country) => [country, country === "土耳其" ? turkeyGuarded : basePattern(country)])
      );
      knownRegion = otherThanTurkey.join("|") + "|" + turkeyBase + "|^(?!.*" + anyFlag + ").*(?<![a-z])TR(?![a-z])";
      matchers = regions.map((country) => ({
        country,
        re: new RegExp(patterns[country], "i")
      }));
      invalid = String.raw`剩余流量|剩餘流量|已用流量|可用流量|流量重置|重置时间|到期时间|过期时间|套餐到期|套餐剩余|订阅地址|订阅链接|更新订阅|官方网站|官网地址|机场公告|平台公告|使用说明|联系客服|加入群组|^\s*https?://|(?:剩余|流量|到期|过期|套餐|官网|订阅|重置)\s*[:：]|traffic\s*left|expir(?:e|y|ation)\s*date|reset\s*time`;
      residential = "家宽|家寬|家庭宽带|家庭寬帶|住宅|Residential|星链|星鏈|Starlink|落地";
      lowCost = String.raw`低倍率|省流|实验性|實驗性|(?<![0-9.])0\.(?=[0-9]*[1-9])[0-9]+(?![0-9]|\.[0-9]|\s*[kmgt]i?b)`;
      invalidName = new RegExp(invalid, "i");
      homeName = new RegExp(residential, "i");
      cheapName = new RegExp(lowCost, "i");
    }
  });

  // src/selectors.ts
  function service(name, areas, options = {}) {
    return {
      name,
      areas: areas.replace(/^直/, ""),
      directFirst: areas.startsWith("直"),
      ...options
    };
  }
  function candidates(b, legacy) {
    const names = [];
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
  var aliases, ai, developer, platform, businesses;
  var init_selectors = __esm({
    "src/selectors.ts"() {
      "use strict";
      aliases = {
        港: "香港",
        美: "美国",
        日: "日本",
        新: "新加坡",
        台: "台湾",
        韩: "韩国",
        加: "加拿大",
        英: "英国",
        德: "德国",
        澳: "澳门"
      };
      ai = { home: "美日新台韩", globalHome: true };
      developer = { lb: "港日新美", cheap: true, direct: true };
      platform = { home: "港美台新日", globalHome: true, direct: true };
      businesses = [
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
        service("加密货币", "港美台新日韩加英", { ...platform, home: "港美台新日韩" })
      ];
    }
  });

  // src/proxy_groups.ts
  function group(name, type, pool, iconName = name, lb = 1) {
    const base = { name, icon: icons[iconName], ...pool };
    if (type === "select") return { ...base, type };
    const tested = { ...base, ...testSettings, tolerance: 50 };
    if (type === "load-balance") return { ...tested, type, strategy: strategies[lb - 1] };
    return { ...tested, type };
  }
  function buildProxyGroups(proxies, flags) {
    const nodes = parseNodes(proxies);
    const { legacy, regexFilter, landing, lb } = flags;
    const all = nodes.map((n) => n.name);
    const pool = (names, filter, exclude = invalid) => regexFilter ? {
      "include-all": true,
      ...filter ? { filter: "(?i)" + filter } : {},
      "exclude-filter": "(?i)" + exclude
    } : { proxies: names };
    const special = [], regional = [], chain = [];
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
    const otherGroup = other.length ? [group("其他地区 Auto", "url-test", pool(other, void 0, invalid + "|" + knownRegion))] : [];
    if (landing && (homes.length || nodes.some((n) => n.dialer === "前置代理"))) {
      const front = nodes.filter((n) => !n.home && !n.dialer).map((n) => n.name);
      const bound = nodes.filter((n) => n.dialer).map((n) => n.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
      const excluded = invalid + "|" + residential + (bound.length ? "|^(?:" + bound.join("|") + ")$" : "");
      const source = regexFilter ? { ...pool([], void 0, excluded), proxies: ["DIRECT"] } : { proxies: ["DIRECT", ...front] };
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
        const types = ["select", "url-test", "load-balance"];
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
    const available = /* @__PURE__ */ new Set(["DIRECT", "REJECT", "选择代理", ...pools.map((g) => g.name)]);
    function select(name, options) {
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
        "DIRECT"
      ]),
      ...auto,
      ...manual,
      ...businesses.map((b) => select(b.name, candidates(b, legacy)))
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
        ...regional.filter((g) => /^(香港|美国)/.test(g.name) && !g.name.endsWith(" LB")).map((g) => g.name),
        "家宽节点 Select",
        "低倍率节点 Auto"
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
  var init_proxy_groups = __esm({
    "src/proxy_groups.ts"() {
      "use strict";
      init_constants();
      init_node_parser();
      init_selectors();
    }
  });

  // src/rule_providers.ts
  function provider(id) {
    const source = sources[id];
    const [url, format] = source ?? [`https://surge.bojin.co/geosite/${id}`, "text"];
    return {
      type: "http",
      behavior: source ? "domain" : "classical",
      format,
      interval: id.startsWith("Ad") ? 28800 : 86400,
      url,
      path: `./ruleset/${id}.${format === "text" ? "list" : format}`
    };
  }
  var sources;
  var init_rule_providers = __esm({
    "src/rule_providers.ts"() {
      "use strict";
      sources = {
        GoogleDrive: [
          "https://raw.githubusercontent.com/elianokk/ruleset/main/Mihomo/Google%20Drive.mrs",
          "mrs"
        ],
        GFWList: ["https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/gfw.txt", "yaml"],
        AdFull: [
          "https://raw.githubusercontent.com/217heidai/adblockfilters/dist/adblockmihomo.yaml",
          "yaml"
        ],
        AdLite: [
          "https://raw.githubusercontent.com/217heidai/adblockfilters/dist/adblockmihomolite.yaml",
          "yaml"
        ]
      };
    }
  });

  // src/rules.ts
  function buildRouting(flags) {
    const rules = ["GEOIP,private,DIRECT,no-resolve"];
    const providers = {};
    if (!flags.quicEnabled) rules.push("AND,((DST-PORT,443),(NETWORK,UDP)),REJECT");
    function route(id, target) {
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
  var routes;
  var init_rules = __esm({
    "src/rules.ts"() {
      "use strict";
      init_rule_providers();
      routes = [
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
        ["cn", "DIRECT"]
      ];
    }
  });

  // src/dns.ts
  function buildDnsConfig({ mode, ipv6Enabled, fakeIpFilter }) {
    const config = {
      enable: true,
      ipv6: ipv6Enabled,
      "prefer-h3": true,
      "enhanced-mode": mode,
      "default-nameserver": ["119.29.29.29", "223.5.5.5"],
      nameserver: ["system", "223.5.5.5", "119.29.29.29", "180.184.1.1"],
      fallback: [
        "quic://dns0.eu",
        "https://dns.cloudflare.com/dns-query",
        "https://dns.sb/dns-query",
        "tcp://208.67.222.222",
        "tcp://8.26.56.2"
      ],
      "proxy-server-nameserver": ["https://dns.alidns.com/dns-query", "tls://dot.pub"]
    };
    if (fakeIpFilter) {
      config["fake-ip-filter"] = fakeIpFilter;
    }
    return config;
  }
  function buildDns({ fakeIPEnabled, ipv6Enabled }) {
    if (fakeIPEnabled) {
      return buildDnsConfig({ mode: "fake-ip", ipv6Enabled, fakeIpFilter: FAKE_IP_FILTER });
    }
    return buildDnsConfig({ mode: "redir-host", ipv6Enabled });
  }
  var FAKE_IP_FILTER, snifferConfig;
  var init_dns = __esm({
    "src/dns.ts"() {
      "use strict";
      FAKE_IP_FILTER = [
        "geosite:private",
        "geosite:connectivity-check",
        "Mijia Cloud",
        "dig.io.mi.com",
        "localhost.ptlogin2.qq.com",
        "*.icloud.com",
        "*.stun.*.*",
        "*.stun.*.*.*"
      ];
      snifferConfig = {
        sniff: {
          TLS: {
            ports: [443, 8443]
          },
          HTTP: {
            ports: [80, 8080, 8880]
          },
          QUIC: {
            ports: [443, 8443]
          }
        },
        "override-destination": false,
        enable: true,
        "force-dns-mapping": true,
        "skip-domain": ["Mijia Cloud", "dlg.io.mi.com", "+.push.apple.com"]
      };
    }
  });

  // src/tun.ts
  function buildTunConfig(tunEnabled) {
    return {
      enable: tunEnabled,
      stack: "gvisor",
      device: "mihomo",
      "route-exclude-address": [
        "100.64.0.0/10",
        "fd7a:115c:a1e0::/48",
        "192.168.0.0/16",
        "fd00::/8"
      ],
      "dns-hijack": ["any:53"],
      mtu: 1500
    };
  }
  var init_tun = __esm({
    "src/tun.ts"() {
      "use strict";
    }
  });

  // src/main.ts
  var require_main = __commonJS({
    "src/main.ts"() {
      init_args();
      init_proxy_groups();
      init_rules();
      init_dns();
      init_tun();
      var geoBase = "https://raw.githubusercontent.com/Loyalsoldier/geoip/release";
      var geoxURL = {
        mmdb: geoBase + "/Country.mmdb",
        asn: geoBase + "/GeoLite2-ASN.mmdb",
        // DNS fake-ip-filter 仍引用 geosite:private 和 connectivity-check。
        geosite: "https://gcore.jsdelivr.net/gh/MetaCubeX/meta-rules-dat@release/geosite.dat"
      };
      var flags = buildFeatureFlags(typeof $arguments === "undefined" ? {} : $arguments ?? {});
      function main(config) {
        const { fullConfig, ipv6Enabled, keepAliveEnabled, fakeIPEnabled, tunEnabled } = flags;
        return {
          ...config,
          proxies: config.proxies,
          ...fullConfig && {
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
            "disable-keep-alive": !keepAliveEnabled
          },
          profile: { ...config.profile, "store-selected": true },
          "proxy-groups": buildProxyGroups(config.proxies ?? [], flags),
          ...buildRouting(flags),
          sniffer: snifferConfig,
          dns: buildDns({ fakeIPEnabled, ipv6Enabled }),
          tun: { ...config.tun, ...buildTunConfig(tunEnabled) },
          "geodata-mode": false,
          "geox-url": geoxURL
        };
      }
      globalThis.main = main;
    }
  });
  require_main();
})();
