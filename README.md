## JXY415 的 Clash 与 Loon 分流规则

[![](https://data.jsdelivr.com/v1/package/gh/JXY415/override-rules/badge?style=rounded)](https://www.jsdelivr.com/package/gh/JXY415/override-rules)

基于 [powerfullz/override-rules](https://github.com/powerfullz/override-rules) 定制。Clash（Mihomo）和 Sub-Store 可使用动态 JS 或静态 YAML 覆写，Loon 提供可复制到现有配置的四个区块。两端共用业务分流、策略组和节点筛选定义。

- 使用 [Bojin](https://surge.bojin.co/) 应用列表、elianokk/ruleset 的 Google Drive MRS、Loyalsoldier 的 GFWList 和 MMDB、217heidai 广告规则。节点订阅仍由用户提供。
- 默认同时提供 Auto、Select 和家宽选择。支持按地区负载均衡、链式代理、广告开关和 15 个地区。没有对应节点的分组会从动态结果隐藏。
- 地区识别采用简洁单层关键词（国旗、全称、城市/专线别名、代码、单字），仅对易与线路后缀冲突的土耳其 `TR` 做防串组，与 Loon 过滤写法一致。JS 和 YAML 使用相同逻辑。
- 查看[策略组默认项、候选节点、分流顺序与两端差异](docs/ROUTING.md)。

### 使用方法

**Loon 分流与策略组**

| 版本 | 预览分支 | 正式分支 | 本地生成 |
|---|---|---|---|
| 默认关闭负载均衡 | [Loon.lcf](https://github.com/JXY415/override-rules/blob/preview/loon/Loon.lcf) | [Loon.lcf](https://github.com/JXY415/override-rules/blob/dist/loon/Loon.lcf) | `npm run generate:loon` |
| PCC 负载均衡 | [Loon-LB.lcf](https://github.com/JXY415/override-rules/blob/preview/loon/Loon-LB.lcf) | [Loon-LB.lcf](https://github.com/JXY415/override-rules/blob/dist/loon/Loon-LB.lcf) | `npm run generate:loon -- --lb` |

1. 选择一个版本下载，或在本地生成后打开 `loon/` 下的对应文件。生成器不读取个人配置或订阅。
2. 备份现有配置，分别替换 `[Proxy Group]`、`[Remote Filter]`、`[Rule]`、`[Remote Rule]` 四段，保留下一段的标题。片段不能作为完整配置导入。替换前请另存这四段中的个人规则，替换后按需加回。
3. 检查地区组是否有可用节点，以及插件是否引用旧组名。需要完整版广告过滤时，在 `[Remote Rule]` 中注释 Lite 行并取消 Full 行的注释。两者只启用一项。

- 默认沿用 Clash 的策略组、图标和规则顺序，另保留 [Apple Intelligence](https://github.com/Badakonpro/AppleIntelligence-Rules)。广告使用 217heidai Lite，Google Drive 使用 elianokk/ruleset 的 LSR，GFWList 使用 Loyalsoldier 的两列规则。广告排在订阅规则首位，插件仍可能先匹配。
- 部分 Bojin 列表含 `DOMAIN-WILDCARD`，按 [Loon 规则文档](https://nsloon.app/docs/Rule/) 需要 build 1008 或更高。服务 IP 分类依赖原有的 Loyalsoldier Country.mmdb。
- 采用 600 秒测速间隔和 100 毫秒容差，测速地址沿用原配置。15 个地区均预先生成，订阅缺少对应节点时部分组可能为空。检查原有插件等是否引用旧组名，例如 `美国节点Auto` 现为 `美国节点 Auto`。

**Clash Party/Sparkle**

> [!TIP]
> Clash Party 不支持给脚本传入参数，如果需要传入参数，请使用集成的 Substore。

1.  推荐直接使用 JS 动态覆写：`https://cdn.jsdelivr.net/gh/JXY415/override-rules/convert.min.js`
2.  打开 Clash Party → 左侧「覆写」→ 粘贴上述链接导入。
3.  打开「订阅管理」→ 目标订阅右上角三个点 → 「编辑信息」→ 选择该覆写脚本 → 保存。

需要注意，Clash Party 在默认设置下还会接管 DNS 和 SNI（域名嗅探），需要手动在设置中关闭「控制 DNS 设置」和「控制域名嗅探」两个选项。

**Clash Verge 系（Clash Verge Rev、Clash Nyanpasu 等）**

直接复制需要的 YAML 格式覆写粘贴到覆写规则部分（无法自动更新）。

已有本地订阅时，可以只生成一份按节点名称裁剪的覆写。示例保留 TUN、允许 QUIC，默认使用 Fake-IP、Lite 广告、关闭 IPv6、链式代理和 LB。

```powershell
npm run build
npm run generate -- --profile "D:\path\profile.yaml" --tun --quic
```

输出为 `local-overrides/Clash-Verge.yaml`，仅用于订阅的合并覆写，不含代理凭据及节点列表。仅支持内含 `proxies` 的本地 YAML。可按需省去 `--tun`、`--quic` 或添加 `--ipv6`。已生成的组会用正则匹配更新后的节点。地区、家宽或低倍率组有增减时，重新生成并替换覆写。

### 可选的地区负载均衡

两端默认关闭。开启后，香港、美国、日本、新加坡、台湾、韩国各增加一个「节点 LB」，与普通节点 Auto 使用同一地区筛选器。Auto、Select 和原有首选项保持不变。在「选择代理」或[支持 LB 的业务组](docs/ROUTING.md)里选中地区 LB 后才使用负载均衡。

- Clash 动态覆写使用 `lb=1`，通用 YAML 选择 `config_lb-1_` 开头的版本。按本地订阅生成时在上述命令末尾加 `--lb`，另存为 `local-overrides/Clash-Verge-LB.yaml`，使用一致性哈希。
- Loon 运行 `npm run generate:loon -- --lb`，另存为 `loon/Loon-LB.lcf`。使用 [PCC](https://nsloon.app/docs/Policy/policygroup/)，相同主机名使用同一节点。两个版本仅 `[Proxy Group]` 不同，使用同版本筛选器时只需替换该段。默认发布的 `loon/Loon.lcf` 不含 LB。

**SubStore**

参考[最速 Substore 订阅管理指南](https://blog.l3zc.com/2025/03/clash-subscription-convert/)。

在脚本地址末尾用 `#` 传参，多个参数用 `&` 分隔。布尔值支持 `true/false` 或 `1/0`。未发布的本地变更请用 `npm run build` 生成的 `convert.js` 或 `convert.min.js`，远程链接仅反映已部署的版本。

| 参数 | 默认 | 说明 |
| --- | --- | --- |
| `lb` | 0 | 0 不建 LB 组，1 一致性哈希，2 粘性会话，3 轮询。只给六个常用地区增加 LB |
| `adblock` | 1 | 0 跳过广告规则并隐藏广告组，1 Lite，2 Full。广告组选择 DIRECT 会直接放行命中请求 |
| `landing` | false | 生成前置代理与落地节点组。仅为已有落地节点或依赖生成可用组，详见下文 |
| `regex` | false | 设为 true 时按订阅确定可用分组，再由内核通过 include-all 和正则筛选节点 |
| `threshold` | 0 | 地区节点数低于此值时隐藏该地区组，手动选择仍可用 |
| `ipv6` | false | 启用 IPv6 支持 |
| `full` | false | 输出额外的端口、控制接口等内核配置。开启前检查局域网访问和监听范围 |
| `keepalive` | false | 完整配置的 TCP Keep Alive |
| `fakeip` | true | DNS 使用 fake-ip，false 使用 redir-host |
| `quic` | false | 默认拒绝 UDP 443，true 时取消该规则 |
| `tun` | false | 启用 TUN 模式 |

**旧链接迁移**：显式 `grouptype=0/1/2` 分别生成单个手动、测速或粘性负载均衡地区组。`loadbalance=true/false` 对应旧模式 2/1。优先级为 `lb` 高于 `grouptype` 高于 `loadbalance`。想使用新分组，请移除旧参数或显式传 `lb=0`。组名变化后检查客户端已保存的选择。

- 默认新版加 Lite 广告：`convert.min.js#lb=0&adblock=1`
- 开启一致性哈希和完整广告：`convert.min.js#lb=1&adblock=2`
- 链式代理并关闭广告：`convert.min.js#landing=true&adblock=0`

### 关于 DNS 泄露的说明

很多人问用了这覆写规则跑 DNS 泄露测试说会泄露，为此我写了一篇文章澄清一些误解，具体请看[「关于 DNS 泄露及其相关误解的说明」](https://blog.l3zc.com/2026/05/dns-leak-misunderstanding/)。

### 策略组与分流

- `选择代理` 默认选择全局自动测速。测速地址为 `http://www.gstatic.com/generate_204`，间隔 120 秒，容差 50 ms，测试超时 3000 ms。`Final` 默认跟随选择代理，也可切换直连。
- 业务组先于通用分流，最后依次为 GFWList、国内域名、Telegram 和 Netflix IP、国内 IP、Final。地区节点 Auto 和 Select 都包含同地区的家宽节点。自动测速可能改变出口，需固定节点时选择 Select。
- `Country.mmdb` 使用 Loyalsoldier 完整版。若客户端已有同名旧文件，切换后请核对实际加载的数据库。DNS 的 GeoSite 过滤仍使用 MetaCubeX。

### 关于链式代理的说明

`landing=true` 不会改写订阅中的节点。需要中转的节点请在订阅中设置 `dialer-proxy: 前置代理`，并在前置组选择独立的中转节点，默认 DIRECT。普通地区组保持家宽可见，前置组排除家宽和已知的拨号依赖。静态覆写看不到真实节点配置，需要为链式出口加「落地」等标签，避免误选为前置。示例：

```yaml
proxies:
  - name: '香港 HGC NAT 家宽落地'
    type: ss
    server: example.com
    port: 6666
    cipher: aes-256-gcm
    password: goodpassword
    dialer-proxy: "前置代理"
```

### 关于自动生成的 YAML 格式覆写

`npm run artifacts` 生成 JS、`yamls/` 下的覆写文件以及 `loon/Loon.lcf` 和 `loon/Loon-LB.lcf`。静态覆写固定使用正则模式，不包含构建用的模拟节点。订阅缺少某地区时，静态组可能为空。适合需要完整预置组的客户端，若要自动隐藏空组请使用 JS。

新文件名用 `lb-{0|1|2|3}_adblock-{0|1|2}`，其余七个开关各取 0 或 1。保留旧 `gt-{0|1|2}` 文件名，旧组合默认 Lite。新版共 1536 种，旧版 384 种。

```text
config_lb-0_adblock-1_landing-0_ipv6-0_full-0_keepalive-0_fakeip-1_quic-0_tun-0.yaml
config_gt-0_landing-0_ipv6-0_full-0_keepalive-0_fakeip-1_quic-0_tun-0.yaml
```

运行 `npm test` 验证 JS 和 Loon 片段，`npm run lint` 检查代码。构建产物由工作流部署到 preview 或 dist 分支。

### 如何自定义与贡献

**如果你想基于本项目深度定制自己专属的覆写规则：**

请阅读 [如何自定义专属覆写规则](docs/HOW_TO_CUSTOMISE.md)。里面详细介绍了如何修改默认参数、调整代理组及增添自定义的 Rule Providers。

**如果你想为本项目贡献代码或新增特性：**

请阅读 [贡献指南](docs/HOW_TO_CONTRIBUTE.md)。里面包含关于代码规范、开发流与提交 PR 的要求。

**如果你是 AI AGENT：**

请阅读 [`./AGENTS.md`](./AGENTS.md)。
