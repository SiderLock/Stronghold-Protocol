# DEV-20261130-01 · 上游 dev 第 91 轮增量同步（0.4.1 发布前检查）

## 基本信息

| 字段 | 内容 |
|---|---|
| 开始 / 最后更新 | 2026-11-30 / 2026-11-30，Asia/Shanghai |
| 状态 | 已完成（代码与本地验证）；推送与 CI 见文末 |
| 类型 | 上游合并 |
| 分支与开始 HEAD | `dev`，`2766cf7b`（比 `origin/dev` 多 2 个部署记录提交） |
| 上游基线 | `upstream/dev` `4c623070b`（2026-11-28 21:05:35 +08:00，§37.375 0.4.1 发布前检查）；上次合并 `c7cea5a9` |
| 提交归属 | 合并提交 `b2d59129` |
| 关联 | [UPSTREAM §15](../UPSTREAM.md#15-dev-第-91-轮增量同步2026-11-30)、[D049](../DECISIONS.md#d049)、DEV-20261124-01 |

## 需求、范围与验收

用户 2026-11-30 要求核对上游 main 的新版本、dev 的新提交及重要性，并决定本轮先适配还是等发版一起。
核对结论：main 没有新版本（仍是 `v0.4.0`），dev 有 131 个新提交且已进入 0.4.1 发布前检查。用户随后要求
**开始合入我们的 main**，再处理二十人分组里「AI 不会自己准备」的问题。

验收：以 `upstream/dev` `4c623070` 为底合并；保留二十席位、D010 固定分组卡池 / 装备、D028 私人自选库存、
D012 并行轮选、D013 多轮联防、D033 重连、D035 软避让、D046 门禁与既有聊天 / 换座 / 公告 / 素材缓存扩展；
五版本 golden 复核；定向测试与静态检查通过。

## 调查与决定

| 问题 | 证据或来源 | 结论及确定程度 |
|---|---|---|
| main 是否发版 | GitHub releases API、`git ls-remote --tags`、`upstream/master` `55f528e9` | 无新版本；最新仍是 `v0.4.0`（2026-11-15），master 停在发布后 CI 提交 |
| dev 增量规模 | `git rev-list --count c7cea5a9..upstream/dev` | 131 个提交、308 个文件（上游侧 +41,756/−5,936） |
| 发版状态 | CHANGELOG 仍为 Unreleased，`package.json` 0.4.0，无 0.4.1 标签 | 发布前冻结；以发布前检查的 HEAD 合并（用户要求现在合） |
| 冲突面 | `git merge-tree` 试合并 | 24 个冲突文件；76 个文件两边都改过 |
| 观战席设置是否采纳 | `SP_MAX_SPECTATORS` 1–8，默认 2 | 采纳服务器设置；默认值等于 D032 的两席，D032 规则不变 |
| 规程 golden 差异归因 | 临时把 `initDiyStock` 的 `basePoolCopies` 换成 `poolCopies` | 256 个规程场景与上游逐字段一致，确认只差 D028 的私人库存；已按本分支重录 |

## 实现或操作

| 文件 / 函数 / 操作 | 变化或结果 | 为什么这样做 |
|---|---|---|
| 合并 `upstream/dev` `4c623070` | 308 个文件、24 个冲突逐项解决 | 上游行为为底，回接二十人扩展 |
| `public/i18n/*.json` | 上游字符串 + 本分支独有的 263 个键 | `i18n.mjs check --all --strict` 四包 2762 条全过 |
| `ci-shards.json` | 上游计权 + 本分支 119 个测试文件；失衡 1.00 | 上游重测了 383 个文件；本分支测试文件不能漏分片 |
| `server/lobby.js` | 同时保留 `maxSpectators`、`assetCache`、`capacity` / `seatRequests` / `maxAiPerRoom` | 二十席位与本地素材缓存扩展 |
| `server/match/PlayerState.js` | AI 时装（`allowBot`）+ 上游 `refreshSeq` / `specialRefresh(Charges)` | D045 的 AI 共用随机时装不变；指挥刷新规则接上游 |
| `public/js/ui/gameLogic/settings.js` | 本分支 `renderCache` / `adaptiveResolution` / `frameLimit` + 上游画布商店四个开关 | 设置合并两侧 |
| `public/js/render/vfx/skillfx.js` | 用上游重写的 `_bound`（slots / each / track / arrive），存在性检查回接 `skinFxKey`；`clear` 合并本分支 `skillAuras` | 时装特效键与官方特效新链路同时成立 |
| `public/js/render/vfx/skills.js` | `skchr_cetsyr_3` 合并「生命重分配」与「环绕弹」两组绑定 | 上游第 88 轮新增的环绕与旧绑定同键 |
| `tools/local-extract/extract.py` / `fx.py` | 上游 `--fx-units` / `--fx-add-only` / `nullcontext` + 本分支 `@keys.txt` | 两侧提取器改动都保留 |
| `test/golden/act3autochess-v3_1/matches.json` | 按 D028 重录 14 个联机 matches | 规程每个席位在 INFO_CHECK 都有选择自编 |

## 验证

| 命令或场景 | 环境 / 数据 / 版本 | 实际结果 |
|---|---|---|
| `node tools/golden.mjs` | 默认（第二期下半） | 291 个场景全过 |
| `--version act1autochess` | 第一期下半 | 220 个场景全过 |
| `--version act1autochess@V1_1` | 第一期上半 | 218 个场景全过 |
| `--version act2autochess@V2_1` | 第二期上半 | 269 个场景全过 |
| `--version act3autochess@V3_1` | 规程·序列Ⅰ | 256 个场景全过（重录 14 个 matches） |
| `npm run typecheck` / `npm run lint` | 本机 Node 24.13 | typecheck 通过；lint 0 error（修掉 cetsyr_3 重复键） |
| `node tools/i18n.mjs check --all --strict` | 四语言包 | 2762×4，0 missing，0 error |
| `node tools/check-imports.mjs` | sim / match 边界 | 退出 0；`server/sim/nodeData.js` 的 3 条既有违规与上游相同，基线未变 |
| `node --test test/lobby*.test.js test/ui/gameLogic.test.js test/wire-codec.test.js test/match/bot-prep-pipeline.test.js` | 定向 | 191 项通过 |
| 上游新增的非浏览器测试（54 个文件） | 定向 | 389 项：380 通过、6 失败、3 跳过；失败全在读取本机 `public/assets/local/fx/index.json` 的用例 |
| `test/match/*`（分组、准备、整备区、规程、fullmatch）与 `test/lobby-integration.test.js` | 定向 | 149 项通过 |

本机规程素材是 2026-11-24 提取的版本，缺少第 88 轮重新提取新增的 26 个弹道，6 个官方特效用例因此失败
（CI 没有本地素材，会跳过）。按 I006 补跑 `extract.py --only fx --fx-set used` 后应通过，本轮未重提取。

## 结果、遗留与接手

- 实现结果：合并完成，五版本 golden 与静态检查通过。
- 未确定或未完成：本机特效素材需按新提取器重提取一次（I006）；画布商店需要可露希尔主题的 `shopdocs`
  才启用，本机尚未提取，默认外观不受影响；24 个规程 BGM / 音效仍缺源。
- 提交 / 远程 / 素材 / 线上：合并提交 `b2d59129`；文档与推送状态见后续补充；未部署、未打包。
- 接手入口：[UPSTREAM §15](../UPSTREAM.md#15-dev-第-91-轮增量同步2026-11-30)、`server/lobby.js` 的 Room 构造、
  `server/match/PlayerState.js` 的 shop 初始化、`public/js/render/vfx/skillfx.js` 的 `_bound`。

## 后续补充

2026-11-30 已推送 `origin/dev` `f525436e`。GitHub CI run #56 全绿：golden full corpus、tooling（lint / imports /
typecheck）、Node 24 guards 与 ubuntu / windows 各 4 个 shard 全部 success，`Local extractor Python compatibility`
#33 也 success。同日按用户要求合入 main：`origin/master` `ce559dee`（Merge dev），CI run #57 全绿；未打包、未部署。
本文档的后续补记在 `dev` 上另行提交，`master` 的 `ce559dee` 早于该补记。
