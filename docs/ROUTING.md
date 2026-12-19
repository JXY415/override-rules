# Clash 与 Loon 分流说明

查某个请求走哪个组，先看[匹配顺序](#匹配顺序)。查某个组默认走哪个地区，看[业务策略组](#业务策略组)。客户端记住的选择可能覆盖初始值。

## 面板顺序

1. 选择代理、自动选择、手动选择。
2. 业务策略组，按下表从 AI 到金融与支付排列。
3. 广告拦截、故障转移、Final。Clash 关闭广告时隐藏广告组。
4. Clash 可选的前置代理、落地节点。
5. 家宽节点 Auto、家宽节点 Select、低倍率节点 Auto。
6. 六个常用地区、九个其他地区、其他地区 Auto。Clash 末尾另有 GLOBAL。

## 业务策略组

地区简称按候选顺序排列。港、美、日、新、台、韩分别代表香港、美国、日本、新加坡、台湾、韩国。首选地区默认使用节点 Auto。各行均可选「选择代理」和「手动选择」。首选为 DIRECT 时，地区列表从首个备选地区开始。

家宽列表示额外提供该地区的家宽 Auto 和 Select。LB 列在任一端开启负载均衡后生效。「全区家宽」指家宽节点 Select，「低倍率」指低倍率节点 Auto。

| 业务 | 首选 | 地区 | 家宽 | LB | 其他选项 |
|---|---|---|---|---|---|
| OpenAI、Claude、Gemini | 美 | 美日新台韩、加拿大、英国 | 美日新台韩 | — | 全区家宽 |
| Apple Intelligence（仅 Loon） | 美 | 美 | — | — | 自动选择、DIRECT |
| 国内 AI | DIRECT | 港 | 港 | — | — |
| 海外 AI | 美 | 美日新台韩、加拿大、英国 | 美日新台韩 | — | 全区家宽 |
| YouTube | 港 | 港日新美台韩 | — | 港日新美台韩 | 低倍率 |
| Netflix | 新 | 新港日美台韩、英国 | 新港日美台韩 | — | 低倍率 |
| Disney+ | 港 | 港日新美台韩 | 港日新美台韩 | — | 低倍率 |
| EMBY | DIRECT | 港新日台 | — | — | 低倍率 |
| TikTok | 美 | 美日新台韩、英国 | 美日新台韩 | — | — |
| Twitch | 日 | 日港新美台韩 | — | 日港新美台韩 | 低倍率 |
| Spotify | 美 | 美新港日、英国 | 美新港日 | — | — |
| 哔哩哔哩 | DIRECT | 港台、澳门 | 港台 | — | — |
| 巴哈姆特 | 台 | 台港日 | 台港 | — | — |
| Private | 港 | 港美日新台 | — | 港美日新台 | 低倍率 |
| 国际娱乐 | 港 | 港日新美台韩、英国 | — | 港日新美台韩 | 低倍率、DIRECT |
| Telegram | 港 | 港新日美台 | — | — | 低倍率 |
| X、海外社交 | 美、港（分别） | X 用美港日新台，海外社交用港美日新台 | 美港 | — | — |
| 海外通信 | 港 | 港新日美台 | — | — | — |
| GitHub、开发服务 | 港 | 港日新美台 | — | 港日新美 | 低倍率、DIRECT |
| OneDrive | DIRECT | 港日新美 | — | 港日新美 | 低倍率 |
| Google Drive | 港 | 港日新美台 | — | 港日新美 | 低倍率、DIRECT |
| PikPak | 港 | 港新日台美 | — | 港新日 | 低倍率、DIRECT |
| 谷歌服务 | 美 | 美港日新台韩 | 美港 | — | 全区家宽、DIRECT |
| 苹果服务 | DIRECT | 港美日新台 | 美 | — | — |
| 微软服务 | DIRECT | 港美日新台 | — | — | — |
| Steam、Xbox | DIRECT | Steam 用港日新美台韩，Xbox 用港美日新台韩 | — | — | — |
| 游戏下载 | DIRECT | 港日新美台韩 | — | 港日新美台韩 | 低倍率 |
| 海外游戏 | 港 | 港日新韩台美、英国、德国 | — | — | DIRECT |
| Binance、OKX、RedotPay、Bybit | 港 | 港美台新日 | 港美台新日 | — | 全区家宽、DIRECT |
| 加密货币 | 港 | 港美台新日韩、加拿大、英国 | 港美台新日韩 | — | 全区家宽、DIRECT |

**选择代理**默认用自动选择。自动选择、手动选择、故障转移均使用全部有效节点。**Final** 默认跟随选择代理，还可选 DIRECT、自动选择、手动选择、故障转移、香港和美国的节点与家宽组、家宽节点 Select、低倍率节点 Auto。

## 匹配顺序

Clash 先直连私有地址，默认拒绝 UDP 443（`quic=true` 取消此项），然后按下表匹配。Loon 的远程订阅按下表排列，本地规则和插件也会影响最终结果，见 [Loon 规则优先级](https://nsloon.app/docs/Rule/)。

| 顺序 | 规则源或分类，同行从左到右 | 对应策略 |
|---|---|---|
| 1 | 217heidai Lite 或 Full | 广告拦截，默认 REJECT |
| 2 | openai、anthropic、google-gemini | OpenAI、Claude、Gemini |
| 3 | Badakonpro（仅 Loon） | Apple Intelligence |
| 4 | category-ai-cn、category-ai-!cn | 国内 AI、海外 AI |
| 5 | binance、okx、redotpay、bybit、category-cryptocurrency | Binance、OKX、RedotPay、Bybit、加密货币 |
| 6 | youtube、netflix、disney、category-emby | YouTube、Netflix、Disney+、EMBY |
| 7 | tiktok、twitch、spotify、bilibili、bahamut | TikTok、Twitch、Spotify、哔哩哔哩、巴哈姆特 |
| 8 | ehentai、category-porn | Private |
| 9 | telegram、twitter、category-social-media-!cn、category-communication | Telegram、X、海外社交、海外通信 |
| 10 | microsoft@cn | DIRECT |
| 11 | github、onedrive、GoogleDrive、pikpak | GitHub、OneDrive、Google Drive、PikPak |
| 12 | steam@cn、category-game-platforms-download@cn、category-games-!cn@cn | DIRECT |
| 13 | category-game-platforms-download、steam、xbox | 游戏下载、Steam、Xbox |
| 14 | googlefcm、google-play@cn | DIRECT |
| 15 | google、apple、microsoft | 谷歌服务、苹果服务、微软服务 |
| 16 | category-dev、category-games-!cn、category-entertainment | 开发服务、海外游戏、国际娱乐 |
| 17 | GFWList | 选择代理 |
| 18 | cn | DIRECT |

系统服务优先于开发服务、海外游戏和国际娱乐。例如 `bag.itunes.apple.com` 同时命中苹果和国际娱乐时，使用苹果服务。Apple Music 和 Apple TV 的重叠域名也按此顺序处理。

IP 规则中，私有地址直连，TELEGRAM 和 NETFLIX 分别交给对应服务组。这三项带 `no-resolve`。CN 直连并允许解析，剩余流量交给 Final。Loon 在本地 `[Rule]` 中声明这些规则，Clash 在域名列表后处理服务 IP、CN 和 MATCH。

独立服务优先于大类。例如 Google Drive 命中共享域名时也可能接管其他 Google 请求。自建媒体服务器若未被 category-emby 收录，会继续匹配后续规则。广告组选择 DIRECT 会直接放行命中的请求。要让流量继续匹配后续规则，请关闭广告订阅。

## 规则来源与数据库

| 用途 | Clash | Loon |
|---|---|---|
| 常规分类 | [Bojin](https://surge.bojin.co/) 的 `geosite/<分类名>` 文本 | 同源，部分列表含 DOMAIN-WILDCARD |
| Google Drive | [Shunt_Rules MRS](https://raw.githubusercontent.com/elianokk/Shunt_Rules/main/rule/Mihomo/GoogleDrive.mrs) | [Shunt_Rules LSR](https://raw.githubusercontent.com/elianokk/Shunt_Rules/main/rule/Loon/GoogleDrive.lsr) |
| 通用代理 | [Loyalsoldier YAML](https://cdn.jsdelivr.net/gh/Loyalsoldier/clash-rules@release/gfw.txt) | [Loyalsoldier 两列规则](https://raw.githubusercontent.com/Loyalsoldier/surge-rules/release/ruleset/gfw.txt) |
| 广告 | [217heidai](https://github.com/217heidai/adblockfilters) 的 Mihomo YAML | 同项目 Loon 列表 |
| Apple Intelligence | 无独立组 | [Badakonpro](https://github.com/Badakonpro/AppleIntelligence-Rules) |

服务 IP 分类使用 [Loyalsoldier Country.mmdb](https://raw.githubusercontent.com/Loyalsoldier/geoip/release/Country.mmdb)。Clash 设置 `geodata-mode: false`，保留 ASN 数据库。Loon 片段沿用现有 General 设置，请核对实际加载的 GeoIP 数据库。公共配置不包含独立 ASN 订阅。

## 地区和节点筛选

- 六个常用地区按「节点 Auto、节点 Select、家宽 Auto、家宽 Select」排列。普通节点组包含家宽。Select 由多个业务共享，修改它会影响所有使用该组的业务。
- 澳门、加拿大、英国、德国、法国、澳大利亚、菲律宾、土耳其、阿根廷仅提供节点 Auto。未识别地区进入「其他地区 Auto」。
- 排除流量提示、到期时间、订阅链接和公告等占位名称。按国旗、地名、城市、线路别名和代码等关键词识别地区。TR 遇到其他地区标记时会避让，GB 避开 100GB 等容量写法。
- 家宽组识别家宽、住宅、Residential、星链、Starlink、落地等标记。低倍率组识别低倍率、省流、实验性及小于 1 的正倍率。两组可以重叠。

## 两端差异

| 项目 | Clash | Loon |
|---|---|---|
| 测速 | Google，120 秒，容差 50 ms | 沿用原配置地址，600 秒，容差 100 ms |
| 空组 | 动态脚本按订阅裁剪，通用 YAML 预置全部组 | 预置全部组，缺少对应节点时可能为空 |
| 广告 | adblock=0 关闭，1 Lite，2 Full | Lite 启用，Full 注释备用 |
| 负载均衡 | 默认关闭，lb=1/2/3 分别为一致性哈希、粘性会话、轮询 | 默认关闭，使用 --lb 生成 PCC 版 |
| 代理链 | landing=true 时按节点生成可用组 | 保留原配置的 Proxy Chain |

更多参数见 [README](../README.md)，修改共享定义见[自定义指南](HOW_TO_CUSTOMISE.md)。
