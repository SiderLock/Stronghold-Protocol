# DEV-20261130-03 · 官方特效全量重新提取（第 91 轮合并后）

## 基本信息

| 字段 | 内容 |
|---|---|
| 开始 / 最后更新 | 2026-11-30 / 2026-11-30，Asia/Shanghai |
| 状态 | 已完成（本机素材；未部署） |
| 类型 | 素材提取 |
| 分支与开始 HEAD | `dev` `5865c714` |
| 上游基线 | `upstream/dev` `4c623070`（第 91 轮，§37.358 / §37.363–§37.366 的官方特效） |
| 提交归属 | 与本记录同一提交，按记录路径查询 |
| 关联 | I006、DEV-20261124-02、[UPSTREAM §15](../UPSTREAM.md#15-dev-第-91-轮增量同步2026-11-30) |

## 需求、范围与验收

用户 2026-11-30：**「重新提取」**。第 91 轮合并把上游第 86 / 88 轮重新提取的官方特效（多 26 个弹道）带进了客户端代码，
但本机 `public/assets/local/fx` 还是 2026-11-24 用旧提取器 `--fx-add-only` 累积的结果，6 个读取真实索引的官方特效
用例在本机失败。验收：用合并后的提取器做一次完整的 `--fx-set used`，`data/local-fx.json` 与磁盘一致，本机全部
特效测试通过，服务端能带新清单启动。

## 实现或操作

| 命令 / 文件 | 结果 | 说明 |
|---|---|---|
| `.venv-extract-win\Scripts\python.exe tools/local-extract/extract.py --game "D:\Hypergryph Launcher\games\Arknights" --only fx --fx-set used --fx-jobs 8` | 5,490 prefabs / 3,889 textures / 1,414 meshes；679 个单位、695 个弹道、710 个技能；删除上一轮 15,381 个文件，写入 14,633 个；232.5 MB；536 秒；退出码 0 | 合并后的提取器（Python 3.8 兼容 / `nullcontext` 池）在本机 Python 3.12.10 正常跑完，没有 11-24 的临时目录清理报错 |
| `data/local-fx.json` | 10,795 条（`fx/prefabs` 5,490 / `fx/tex` 3,889 / `fx/mesh` 1,414），client `26-11-13-06-34-18-84612175`，set `used` | 旧清单 22,489 条；数量变化见下 |
| `public/assets/local/fx/` | 14,632 个文件 / 0.22 GB（旧 29,959 个 / 0.53 GB） | 提取器自己删掉了不在新集合里的旧文件 |
| `data/local-assets.json` | 1,971 条、61 个分组照旧（场景 / 立绘 / 语音 / 图标 / Spine / 主题等） | `--only fx` 不触碰其他分组 |

**数量为什么变少**：旧清单是多次 `--fx-add-only` 累积的并集，混入了旧客户端 / 旧选择集里已不再被引用的 prefab；本次
是按当前客户端与单位 / 技能引用重算的完整 used 集，所以 prefab 12,394 → 5,490、文件约 3 万 → 1.46 万。判定标准是
**引用完整性**而不是条目数：本机 45 个 `vfx-*.test.js`（519 项，含第 86 / 87 / 88 轮逐条目检查真实索引的用例）全部
通过，此前失败的 6 项（机械师 S3 拖尾、r86-f6、r87-h1 / h2 / h3、r88-g2）全部转绿。

## 验证

| 命令或场景 | 环境 / 数据 / 版本 | 实际结果 |
|---|---|---|
| `node --test test/render/vfx-*.test.js`（45 个文件） | 本机，含真实 `data/local-fx.json` | 519 项：518 通过、1 跳过、0 失败 |
| `node --test test/local-extract-fx.test.js test/local-extract.test.js` 与 6 个原失败用例 | 本机 | 119/119 通过 |
| `node tools/ci.mjs --only smoke` | 本机 127.0.0.1 随机端口 | 服务端启动、`/healthz`、`/`、`/vendor/pixi.min.js` 与 `doctor` 通过（28.1 s） |

边界：没有在浏览器里逐场景目视特效；`--only fx` 不涉及场景、语音与画布商店文档；本次未部署。

## 结果、遗留与接手

- 实现结果：本机官方特效已与第 91 轮的客户端代码一致；CI 没有本地素材，仍按跳过处理，不受影响。
- 未确定或未完成：I006 的 24 个规程 BGM / 敌人环境音效仍缺镜像源文件；可露希尔画布商店的 `shopdocs` 与字体
  尚未提取（可选，默认外观不用画布商店）。
- 提交 / 远程 / 素材 / 线上：素材与清单只在本机（`public/assets/local/`、`data/local-fx.json` 均被 Git 忽略），
  本记录随文档提交；线上仍是 0.4.0，未部署。
- 接手入口：`data/local-fx.json`（本机）、`tools/local-extract/fx.py`、`test/render/vfx-*.test.js`、
  [DEV-20261124-02](2026-11-24-02-regulation-local-extract.md)。

## 后续补充

2026-11-30 已推送 `origin/dev` `a5fa07e9`。CI run #59 第一次在 `windows-latest shard 0` 失败（本次只改文档；
同一 shard 在 #58 与重跑中均通过，按偶发处理），重跑 attempt 2 全绿：golden full corpus、tooling、Node 24
guards、8 个 shard 与 `Local extractor Python compatibility` #36 全部 success。素材仍只在本机，未部署。
