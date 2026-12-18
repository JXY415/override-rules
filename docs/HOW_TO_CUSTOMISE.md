# 自定义 Clash 与 Loon

在仓库根目录运行 `npm ci` 安装依赖。先从[分流说明](ROUTING.md)确认要调整的是面板顺序、规则顺序还是节点筛选。生成文件会在下次构建时覆盖，请直接修改 TypeScript 源码。

## 修改入口

| 要修改的内容 | 文件 |
|---|---|
| 业务组、默认地区、家宽和 LB 选项 | [src/selectors.ts](../src/selectors.ts) |
| 基础组、地区组、空组处理、代理链 | [src/proxy_groups.ts](../src/proxy_groups.ts) |
| 图标、地区列表、Clash 测速参数 | [src/constants.ts](../src/constants.ts) |
| 地区、家宽、低倍率、无效节点匹配 | [src/node_parser.ts](../src/node_parser.ts) |
| 分流优先级及规则目标 | [src/rules.ts](../src/rules.ts) |
| Clash 规则源、格式、更新间隔 | [src/rule_providers.ts](../src/rule_providers.ts) |
| Clash 数据库、参数及类型 | [main.ts](../src/main.ts)、[args.ts](../src/args.ts)、[types.ts](../src/types.ts) |
| YAML 组合及本地订阅模式 | [YAML 生成器](../scripts/yaml_generator/generator.ts) |
| Loon 特有规则、过滤器名称、注释和测速设置 | [Loon 生成器](../scripts/loon_generator/generator.ts) |

## 新增业务

1. 在 `businesses` 中按面板顺序插入业务。例如 `service("示例", "港日美", { home: "美", cheap: true })` 首选香港节点 Auto，提供日本、美国、美国家宽和低倍率选项。地区串前加「直」可将 DIRECT 放在首位。
2. 在 `icons` 中加入同名图标。在 `routes` 中按匹配优先级添加 `["分类名", "示例"]`，让独立服务排在可能覆盖它的聚合分类之前。
3. Bojin 文本规则默认共用。其他来源在 Clash 的 `sources` 中声明格式，在 Loon 的 `urls` 中指定兼容的文本列表。新增分类标题时检查 `groupTitles` 和 `ruleTitles`。
4. 调整地区时同步检查 `regions`、`regionRules`、业务简称表和 Loon 的 `codes`。Loon 通过占位名称展开所有地区组，无需读取个人订阅。
5. 同步更新 [ROUTING.md](ROUTING.md)、[Clash 测试](../tests/override.test.cjs)和 [Loon 测试](../tests/loon.test.cjs)。新增参数时也更新 [README](../README.md) 及适用的生成器。

## 本地验证

```sh
npm test
npm run lint
npm run artifacts
```

`npm test` 构建 JS 并验证两端配置。单独生成 Loon 默认版用 `npm run generate:loon`，PCC 版用 `npm run generate:loon -- --lb`。全量构建输出 `convert.js`、`convert.min.js`、`yamls/`、`loon/Loon.lcf` 和 `loon/Loon-LB.lcf`。静态检查后还应在客户端核对远程规则加载、默认出口、空组和插件引用。

个人配置放在 Git 忽略的 `local-overrides/`。公开片段只生成 Proxy Group、Remote Filter、Rule 和 Remote Rule。保持个人订阅、凭据、证书和自用补充规则在本地。

## 工作流

- 推送到 main 且涉及 `src/**`、`scripts/**` 或预览工作流自身时，[预览工作流](../.github/workflows/preview.yaml) 更新 preview 分支。
- [正式发布工作流](../.github/workflows/release.yaml) 由 `src-vX.Y.Z` 标签触发，更新 dist 分支并生成版本附件。两个分支的 `loon/` 目录均包含默认版和 PCC 版，正式版附件也分别提供这两个文件。
- 两个产物分支都包含 `manifest.json`，可以按相对路径和 SHA-256 检查文件。源码分支无需跟踪生成文件。
