# DEV-20261130-02 · 多组房间真人准备后 AI 不再拖满倒计时

## 基本信息

| 字段 | 内容 |
|---|---|
| 开始 / 最后更新 | 2026-11-30 / 2026-11-30，Asia/Shanghai |
| 状态 | 已完成（代码与定向测试） |
| 类型 | 修复 |
| 分支与开始 HEAD | `dev`，`b2d59129`（合并上游第 91 轮之后） |
| 上游基线 | `upstream/dev` `4c623070` |
| 提交归属 | 与本文同一提交，按记录路径查询 |
| 关联 | [D049](../DECISIONS.md#d049)、[PLAYER_CAPACITY.md](../../PLAYER_CAPACITY.md) |

## 需求、范围与验收

用户报告：二十人分组房间里 AI 不会自己准备，所有真人准备后还要等倒计时结束。期望真人全部准备后本轮尽快
开始，AI 不要继续占着整轮的准备时间。

## 调查与决定

| 问题 | 证据或来源 | 结论及确定程度 |
|---|---|---|
| AI 为什么拖慢本轮 | `server/match/match/prep.js` `scheduleBotPrep` / `maybeEndPrep`、`server/match/player/basics.js` `botControlled` | AI 的准备按 8 ms 分片并带整场预演，跑完才 `setReady(true)`；`maybeEndPrep` 要求所有存活席位（含 AI）就绪，所以真人准备完仍等整轮 |
| 是否 AI 永远不就绪 | 测试比赛 20 席 19 AI：虚拟时间下 AI 都能就绪；本机未复现「永不就绪」 | 多数情况是慢，不是死锁；但用户看到的等待结果相同 —— 推断 |
| 收尾方式 | `prepDeadline` 已有整套收尾：自动选指令 / 个人选择、清到期临时整备区、置 Ready | 复用同一做法，被截断的 AI 保留截止时同样的棋盘与选择 |

## 实现或操作

| 文件 / 函数 / 操作 | 变化或结果 | 为什么这样做 |
|---|---|---|
| `server/match/match/prep.js` | 新增 `BOT_READY_GRACE_MS = 1500`；`maybeEndPrep` 在多组房间（`poolGroups.length > 1`）且至少一名未托管真人时，真人全部就绪后启动宽限计时 | 多组是本分支 6 人以上的容量扩展，也是 AI 座位最多的场景 |
| 同上 | 宽限到点仍未就绪的 AI（及托管 / 离线席位）按截止收尾后结束本轮；真人取消准备则宽限作废 | 不让 AI 无限占用准备时间，但真人之间的等待规则不变 |
| 同上 | `enterPrep` / `endPrep` 取消并清空宽限计时；`_prepEndQueued` 逻辑抽成 `queuePrepEnd` | 与现有阶段计时清理一致，避免跨轮残留 |
| `test/match/bot-ready-grace.test.js` | 3 条用例：多组真人准备后 1.5 s 内收尾；≤5 人单组仍等倒计时；纯 AI 局仍由倒计时收尾 | 固定行为的边界 |

## 验证

| 命令或场景 | 环境 / 数据 / 版本 | 实际结果 |
|---|---|---|
| `node --test test/match/bot-ready-grace.test.js` | 虚拟时间 | 3/3 通过 |
| `node --test` 准备 / 整备区 / fullmatch / 容量 / 重连 13 个文件 | 虚拟时间 | 93/93 通过 |
| `npm run lint` / `npm run typecheck` | 本机 Node 24.13 | 通过 |
| 五版本 golden | 见 DEV-20261130-01 | 全过；本改动只作用于 `poolGroups.length > 1`，官方 golden 都是单组 |

## 结果、遗留与接手

- 实现结果：多组（6 人以上）房间里，真人全部准备后最多再等 1.5 秒，剩余 AI 由服务端收尾，本轮开始。
- 未确定或未完成：1.5 秒是 [ASSUMED] 工程默认（`BOT_READY_GRACE_MS`），线上观察后可按需要调整；
  真实 20 人 + 19 AI 房间的体感需部署后确认。
- 提交 / 远程 / 素材 / 线上：与本文同一提交；未部署。
- 接手入口：`server/match/match/prep.js`（`maybeEndPrep` / `queuePrepEnd`）、
  `test/match/bot-ready-grace.test.js`、[D049](../DECISIONS.md#d049)。
