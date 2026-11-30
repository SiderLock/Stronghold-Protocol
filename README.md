## 卫戍协议 20 人版

本 fork 基于 [sganggs/Stronghold-Protocol](https://github.com/sganggs/Stronghold-Protocol) 原作和 [LongQianChen（龙千尘）的多人分支](https://github.com/LongQianChen/Stronghold-Protocol)，持续维护四个方向：**最多 20 人合作、固定分组玩法、皮肤与特效、网络和移动端体验**。
2026-11-19 已把上游 [0.4.0](https://github.com/sganggs/Stronghold-Protocol/releases/tag/v0.4.0)（`b6d8b2ef`，2026-11-15 发布的「卫戍协议·规程」赛季，本分支称「规程·序列Ⅰ」）整体合并进来；此前的完整同步基线是 0.3.1，更早的上游改动按需移植；合并之后仍会跟进，但不保证与上游逐提交一致。

感谢原作者和龙千尘提供实现基础，也感谢社区开发者公开分享代码与思路。[下方致谢](#开发者致谢与功能来源)列出每位作者提供了什么、我们如何采用。

### 相对上游的主要扩展

以下在 2026-10-23 对照作者 `master` 的 [`c9d804f4`](https://github.com/sganggs/Stronghold-Protocol/commit/c9d804f470b8d7422ae04eb66faf671cef21ad52) 核对。表中是本分支的功能增量，含继承龙千尘的多人能力和本 fork 的后续适配。
上游已有的插件系统、基础皮肤选择、Spine 渲染和官方特效播放不算本分支原创；0.4.0 合并进来的规程赛季、界面主题也不计入。上游继续更新后，差异可能变化。

| 方向 | 本分支提供的扩展 | 详细说明 |
|---|---|---|
| **20 人与固定分组** | 房间容量可选 4 / 8 / 10 / 16 / 20，默认 8；六人起按实际参战人数分组，各组独立共享干员与装备库存，策略和机变按组并行、组内轮选，保留组内手动真人优先。 | [多人容量与规则](docs/PLAYER_CAPACITY.md) |
| **多人联防与领袖适配** | 按固定组数扩展联防，最多五轮并可逐轮投票取消后续轮次；领袖血池、退场缩放与搭档分配适配多人，保留全房支援和跨组信标。 | [多人容量与规则](docs/PLAYER_CAPACITY.md) |
| **找房与房间协作** | 房间列表、快速匹配、在线及游玩人数、公开匹配开关、目录观战、局内文字聊天；等候房可换空位 / AI 座位，换真人座位需对方同意；房主可转让，权限跟随本人。 | [服主配置](docs/SERVER_SETTINGS.md)、[换座规则](https://github.com/SiderLock/Stronghold-Protocol/blob/master/docs/development/DECISIONS.md#d040) |
| **队友申请重刷** | 非房主可以在开局简报页申请重刷，由房主发起原有全员投票；适配 20 席、全部固定组库存、插件对局和紧急冻结保护。 | [重刷申请规则](https://github.com/SiderLock/Stronghold-Protocol/blob/master/docs/development/DECISIONS.md#d041) |
| **皮肤、召唤物与语音** | 在上游皮肤基础上扩展动态小人预览、召唤物随主人换装、皮肤独立语音槽、穿搭导入导出，以及本机客户端皮肤提取、朝向和动作元数据修复。 | [皮肤功能](docs/SKINS.md) |
| **时装特效与动作修复** | 读取客户端的时装特效替换映射，让已有技能与命中特效跟随时装；补充挂点、魔王特效和部分时装动作修复。缺少素材时保留回退，不代表所有时装与弹道变体均已支持。 | [皮肤与特效](docs/SKINS.md)、[提取参考](docs/LOCAL_ASSET_EXTRACTION.md) |
| **多人网络与连接诊断** | 紧凑 WebSocket 编码、多人默认压缩和公共状态发送预算；慢连接合并同阶段旧状态，连续异常才显示服务器处理、页面运行或连接延迟提醒，补充服务端测量帮助归因。 | [网络协议与测量](docs/WIRE_PROTOCOL.md)、[HTTP 缓存](docs/HTTP_CACHE.md) |
| **素材预缓存与下载恢复** | 完整目录及 SHA-256 核验、已有素材包导入、增量复用和在线补齐；本人授权后优先加载当前所需素材，再独立后台补齐。停滞请求释放名额，失败项后置重试，保留已校验文件。 | [预缓存](docs/ASSET_CACHE.md)、[加载与授权缓存](https://github.com/SiderLock/Stronghold-Protocol/blob/master/docs/development/ASSET_LOADING.md) |
| **服主运维** | 文件公告、置顶与显式局内通知；动态 AI 数量上限、下载预算和完整预缓存准入；带宽紧急保护及恢复。自动带宽检测默认关闭，由服主按需开启。 | [公告管理](docs/ANNOUNCEMENTS.md)、[服主配置](docs/SERVER_SETTINGS.md) |
| **移动端与计算、渲染优化** | 30 / 60 / 不限帧率，可关闭的移动端自动分辨率；场景准备 Worker、AI 预演进程池、图片和特效资源回收、骨骼变换复用、满额粒子跳过无效生成、素材摘要增量复用。 | [移动端与资源维护](https://github.com/SiderLock/Stronghold-Protocol/blob/master/docs/development/MOBILE_PERFORMANCE.md)、[运行性能](https://github.com/SiderLock/Stronghold-Protocol/blob/master/docs/development/RUNTIME_PERFORMANCE.md) |

这些多人规则是本分支的适配选择，具体边界以[已确认决定](https://github.com/SiderLock/Stronghold-Protocol/blob/master/docs/development/DECISIONS.md)为准。已有测量不等于 20 真人长期游玩或手机真机验收：极低共享带宽下并发下载仍可能延迟，页面提示也不能单独证明是玩家网络的问题。

### 已提前采用的上游改进

作者 `dev` 的对照版本为 [`218647c6`](https://github.com/sganggs/Stronghold-Protocol/commit/218647c6e07531a6c86e2a7b53f9d4c786446197)。下列工作已有上游实现，单独列出来源：

| 改进 | 来源与本分支采用方式 |
|---|---|
| **图片时装可穿** | 移植 sganggs 的 [0.3.2 B6 / `77b91081`](https://github.com/sganggs/Stronghold-Protocol/commit/77b91081c7988de7a8fc5304df59fe938f5b5c7c)：只有图片的时装也能穿，商店、详情与结算按席位取图，战斗沿用默认模型。这项已在作者 dev，不属于本分支原创。 |
| **初始化正则复用** | 采用 hesperine 的 [PR #823](https://github.com/sganggs/Stronghold-Protocol/pull/823)，减少官方描述扫描重复创建正则；作者 dev 已合并。 |
| **Windows 测试路径兼容** | 参考并沿用 zasx77771 的 [PR #739](https://github.com/sganggs/Stronghold-Protocol/pull/739)，统一皮肤守卫的路径分隔符；作者 master 已包含。 |

### 开发者致谢与功能来源

感谢以下开发者提供实现、修复与设计思路。表中区分随上游继承、直接移植和设计参考；完整冻结版本、采用范围与许可证说明见 [来源与致谢](docs/REFERENCES.md)。

| 开发者与参考 | 提供的功能或思路 | 本分支如何采用 |
|---|---|---|
| **[sganggs](https://github.com/sganggs/Stronghold-Protocol)** 与上游贡献者 | 浏览器游戏本体、确定性战斗模拟、规则考证、插件系统、基础皮肤和官方特效系统。 | 作为实现基础持续同步，并选择性移植图片时装等改进。 |
| **[LongQianChen（龙千尘）](https://github.com/LongQianChen/Stronghold-Protocol)** | 20 人容量、固定分组与并行轮选、多人联防、紧凑协议、预缓存及服主运维基础。 | 继承多人分支，继续适配上游规则、皮肤与性能维护。 |
| **[Flotiarenor](https://github.com/sganggs/Stronghold-Protocol/pull/685)** · [PR #686](https://github.com/sganggs/Stronghold-Protocol/pull/686) | 外观插件的多套皮肤与立绘、按席位选择及按 owner 渲染。 | 随上游继承，是后续皮肤扩展的基础。 |
| **[alien-zzy · PR #652](https://github.com/sganggs/Stronghold-Protocol/pull/652)**；**[AoyamaT1 · PR #85](https://github.com/sganggs/Stronghold-Protocol/pull/85)** | 换装交互与动态小人预览方向；#85 是 #652 引用的更早换装参考。 | 参考交互思路，复用现有插件和资源缓存适配预览；不宣称直接移植了 #85 或整个 #652。 |
| **[FengYuPrime](https://github.com/FengYuPrime/Stronghold-Protocol/blob/master/docs/FORK-SKIN-VFX.md)** | 召唤物随主人换装、时装特效替换映射、资源覆盖层与特效键名排查思路。 | 在本分支已有提取器、展示字段和 VFX 系统中适配，没有整套照搬其 fork。 |
| **[xcdoge · PR #734](https://github.com/sganggs/Stronghold-Protocol/pull/734)** | 皮肤记录可携带独立语音槽的设计。 | 接入现有语音解析与默认回退。 |
| **[hesperine · PR #823](https://github.com/sganggs/Stronghold-Protocol/pull/823)** | 复用描述扫描匹配器，减少初始化分配。 | 采用其正则复用优化，保留原解析结果。 |
| **[zasx77771 · PR #857](https://github.com/sganggs/Stronghold-Protocol/pull/857)**、[PR #739](https://github.com/sganggs/Stronghold-Protocol/pull/739) | 队友申请、房主发起重刷投票的实现，以及 Windows 路径守卫修复。 | 融合重刷申请并适配多人状态机，沿用跨平台兼容思路。 |
| **[YuriRestia · PR #70](https://github.com/sganggs/Stronghold-Protocol/pull/70)** | 英文界面与补充译文。 | 保留已有翻译采用范围及署名，详见 [NOTICE](NOTICE.md)。 |
| **[isHarryh（Harry Huang）· Ark-Unpacker](https://github.com/isHarryh/Ark-Unpacker)**、**[K0lb3 · UnityPy](https://github.com/K0lb3/UnityPy)** | LZ4AK 解包与 Unity 资源解析基础。 | 本地提取工具保留原 BSD-3-Clause / MIT 许可与声明，详见 [第三方许可](THIRD-PARTY-NOTICES.md)。 |

本 fork 另有连接质量提示、背压状态合并、场景预处理、缓存生命周期及粒子、骨骼热路径等自行实现和测试。上表不把其他作者的工作归为本分支原创，也不表示所有参考 PR 都已获上游合并。

源码与素材分别遵守各自权利边界：本次维护只发布源码和必要说明，素材提取产物、素材包与私人报告不加入提交。准备素材请看[本地提取参考](docs/LOCAL_ASSET_EXTRACTION.md)；致谢、非商业用途和上游同步均不能代替素材权利人的授权，详见 [NOTICE](NOTICE.md)。

---


# 卫戍协议：盟约 · Stronghold Protocol: Alliance

《明日方舟》季节性自走棋塔防玩法「卫戍协议：盟约」的**非官方同人复刻**：浏览器即开即玩，单人或最多 20 人联机合作。

![version](https://img.shields.io/badge/version-0.4.1--20p.1-2ea44f)
![license](https://img.shields.io/badge/code%20license-GPL--3.0--or--later-blue)
![node](https://img.shields.io/badge/node-22%20%7C%2024-339933)



## 声明

> [!IMPORTANT]
> - 本项目是玩家自制的**非官方同人作品**，与上海鹰角网络科技有限公司（Hypergryph）、Yostar 及其关联方**没有任何关系**，未获其授权或认可。
> - 《明日方舟》及「卫戍协议」相关的名称、角色、美术、音乐、音效、文本与数据等素材，版权归原权利人所有。这些素材**不适用**本项目的 GPL-3.0 许可证；GPL 只覆盖本项目自己编写的代码。
> - 仅供学习交流与个人非商业使用。**严禁任何形式的盈利**，包括但不限于：售卖本项目或整合包、付费下载或付费分发、收费服务器或收费代开、广告 / 打赏 / 会员等变现方式，以及其他任何商业用途。
> - 仓库源码不包含游戏的美术与音频素材（只有由官方数据表生成的数据和几张游戏截图，同样不适用 GPL）；[Releases](../../releases/latest) 中的完整包为了方便玩家附带了素材（精简包不带，首次启动时从公开镜像下载），下载即视为同意本声明。请勿将素材用于本项目以外的用途或单独再分发。完整条款见 [NOTICE.md](NOTICE.md)。
> - 权利人如认为本项目侵犯其权益，请通过 Issue 联系，我们会**立即删除**相关内容。
> - 本项目按「现状」提供，**不提供任何担保**，使用风险自负。

English summary: [below](#english).

| 同盟房间 | 策略轮选 | 休整期（商店 / 盟约） |
|---|---|---|
| ![房间](docs/img/room.jpg) | ![策略](docs/img/band-draft.jpg) | ![休整期](docs/img/prep.jpg) |
| **部署方向轮盘** | **作战** | **最终攻势** |
| ![方向](docs/img/facing-wheel.jpg) | ![作战](docs/img/combat.jpg) | ![最终攻势](docs/img/final-assault.jpg) |

## 目录

- [本分支扩展](#相对上游的主要扩展) · [上游改进来源](#已提前采用的上游改进) · [开发者致谢](#开发者致谢与功能来源)

- [声明](#声明) · [简介](#简介) · [游戏版本](#游戏版本) · [功能一览](#功能一览)
- [快速开始](#快速开始)：[整合包](#方式一整合包推荐) · [从源码运行](#方式二从源码运行) · [系统要求](#系统要求) · [端口与配置](#端口与配置) · [局域网联机](#和朋友一起玩局域网)
- [插件](#插件) · [联机方式](#联机方式) · [操作](#操作) · [常见问题](#常见问题) · [文档](#文档) · [开发与测试](#开发与测试) · [项目结构](#项目结构)
- [许可证](#许可证) · [致谢与数据来源](#致谢与数据来源) · [贡献](#贡献)

## 简介

「卫戍协议：盟约」是自走棋 + 塔防：休整期在调度中心招募干员、摆阵、配装备，作战期干员自动部署，迎击从红门涌来的敌人，漏过去的敌人扣目标生命值。本项目在浏览器里复刻了这一玩法，规则和数值尽量对照官方数据表与 PRTS 核对。

- **独立模拟**（单人）与**同盟模拟**（最多 20 人**合作**，没有 PvP；空位可以加 AI 队友）。
- 服务器是一个 Node.js 程序，**战斗在各玩家的浏览器里模拟**（和官方一样），服务器只管经济与回合，一台低功耗小主机就能开服。
- 当前版本 0.4.1-20p.1（预发布）：在 0.4.0 的「规程·序列Ⅰ」（2026-11-08 开放，大厅默认）基础上，合入上游第 91 轮（规程官方强化、星熊 S3 与塔露拉 S3、官方特效第二 / 三轮、画布商店、观战席数量设置）以及多组房间 AI 准备的修复；0.4.0 本身带来单人规程等级 1 至 20 与极速模拟、指令、5 格装备区、每局盟约抽选、官方战场场景和赛季外观，另有界面主题与 CN 2.7.91 的新干员和大量修复。服务器共提供五个官方版本，详见 [CHANGELOG.md](CHANGELOG.md)。

## 游戏版本

服务器同时提供**五个官方版本**，都随发布包和 Docker 镜像一起提供（`data/versions/`）。大厅默认选中「规程·序列Ⅰ」，右上角的「版本」可以换；不想换版本时不用做任何设置。

| 版本 | 对应的官方活动 | 官方时间（北京时间） | 说明 |
|---|---|---|---|
| **规程·序列Ⅰ**（`act3autochess@V3_1`） | 「卫戍协议·规程」序列Ⅰ | 2026-11-08 起 | 0.4.0 起提供，大厅默认；单人是官方的分级（极速模拟与规程等级 1–20） |
| 第二期下半（`act2autochess`） | 下半期 V2_2 | 2026-03-27 至 04-25 | 0.3.x 的默认版本，`data/*.json` 就是它；四档难度 |
| 第二期上半（`act2autochess@V2_1`） | 下半期 V2_1 | 2026-03-14 至 03-27 | 预览 |
| 第一期下半（`act1autochess`） | 上半期 V1_2 | 2025-11-25 至 12-12 | 预览 |
| 第一期上半（`act1autochess@V1_1`） | 上半期 V1_1（含 11-18 热修） | 2025-11-14 至 11-25 | 预览 |

- **怎么换**：大厅选中后，这台浏览器会记住，之后新建的独立模拟和同盟都用那个版本。同盟的房间跟着房间走；加入别的版本的房间时，会先下载并校验该版本的数据（约 5 MB）。
- **切版本**：由房主发起，在座真人**全部同意**才生效，只有一个真人时立即切换；房间开着改变玩法的插件时不能切换。
- **预览版本**：第二期上半和第一期的两个版本标「预览」：核心规则已按该版本，悬赏抽取、部分数值和六名敌人的攻击前摇仍是推算；其他语言下，其他版本的干员与盟约文本暂时只有中文。规程也有少量推定项（例如隐秘核心的阈值与战场名），随社区数据或客户端确认修正。
- **服主**：`SP_VERSIONS` 收窄服务器提供的版本（`SP_VERSIONS=act2autochess` 只开第二期下半，大厅不显示「版本」），`SP_VERSION_DEFAULT` 改默认版本，`SP_MAX_VERSION_HOSTS` 限制版本对局子进程数。非默认版本的对局跑在独立子进程里，第一局开局时才启动，空闲 10 分钟后自动结束，每个约占 100 MB 以上内存。
- **插件**：0.3.x 的插件在 0.4.0 照常可用；新插件模板写 `>=0.4.0 <0.5.0`。玩法插件要在清单里声明 `versions` 才能进规程房间，没声明的仍只用于第二期下半。

完整的版本差异、房间投票和设置保存方式见[玩法指南 §15](docs/PLAYING.md#15-游戏版本)，开服侧的开关见[部署指南 §11](docs/DEPLOY.md)。

## 功能一览

- **完整的一局**：确认本局信息 → 策略轮选（40 名策略）→ 14 回合 → 结算称号；险境及以上满足条件时进入第 15 回合「隐秘核心」。
- **难度与分级**：盟约各版本的独立模拟与同盟都是标准 / 险境 / 绝境 / 终极四档，各自一套参数，均取自官方数据；规程的单人换成官方的分级：极速模拟与规程等级 1 至 20（见[游戏版本](#游戏版本)）。
- **规程·序列Ⅰ（大厅默认）**：37 名新干员（技能全部实现）、26 个盟约（新增乌萨斯、伊比利亚、莱塔尼亚、聚合）、5 格装备区（放不下的进暂存，休整期结束时清掉）。另有策略指令与换指令、每局随机抽选的盟约（单人按规程等级 1 至 4 把核心盟约分两组选一组，同盟险境以上灰掉一半）、官方整块战场、赛季外观和「选择自编」；结算页按官方写模式名（「规程等级 N」/「极速模拟」）。
- **休整期**：招募、刷新、冻结、升级调度中心；整备区与临时整备区；从整备区拖到棋盘部署，用**方向轮盘**选择朝向。同盟模拟的卡池按座位分组共享。
- **晋升精锐**：3 名同名干员自动合成精锐，并获得一次高一阶的免费招募。
- **干员与调配**：112 名可招募干员（+ 精锐）及其技能、天赋和特质；开局前可以为每名干员选择携带的技能（283 个技能全部手工实现）和精锐的模组，调配页也可以换成活动「物资调配处」那样的卡片视图。
- **盟约与层数**：23 个盟约（8 个势力核心盟约 + 附加盟约），层数整局保留，每个盟约最多 999 层。
- **装备与机变**：装备与法术，同名装备合成、特定组合赋予盟约效果；已配发的装备锁定在干员身上。部分回合开始前有机变选卡（装备、资金、干员、层数、悬赏等）。
- **自动作战**：技能按官方「技能策略」自动释放；按接触半径阻挡，阻挡者倒下时由接触的干员接替；元素损伤与元素爆发；召唤物由玩家手动摆放；推开 / 拉拽按力度与重量计算；被击倒的干员留在原地显示再部署倒计时。
- **地形与敌人**：阻隔工事、射击台、源石流吹风机、沼泽、排气格栅、涨潮等地形装置；空中与近地悬浮敌人、悬赏敌人。
- **联防**：有人漏怪、又有人完美作战时，完美作战的队友带着阵容帮忙拦截漏掉的敌人。
- **最终攻势与隐秘核心**：两人共享一个战场，全队共同削减同一条领袖血条；10 个敌方领袖，巨型领袖约 5×3 格的受击范围，以及官方的限伤规则。
- **结算**：官方样式的个人战报和同盟结算页，卫戍认证等级（官方 60 级、每日防卫目标，按本机记录计算）；卫戍之星、不朽盟约、坚若磐石等 6 个结算称号。
- **对局展示**：队伍栏头像带官方的完美连胜徽章（连续 3 回合不掉生命值起显示连胜回合数，5 回合起换成星形）；领袖战右侧有伤害排行（伤害最高的三名干员与各自占领袖总血量的比例，可以隐藏）。
- **断线重连**：同盟模拟断线后 10 分钟内重新打开页面即可回到原座位，掉线期间按原阵容自动作战，也可以「暂离」交给 AI 托管；独立模拟默认在断线后 2 小时内可以回来继续（同一个浏览器）。
- **交互细节**：漏怪时顶栏用红字 + 「−N」标记待扣的目标生命值（结算时才扣除）；点选、拖放和配发装备都按地上的方格；购买、升级和机变选卡都需要点两次确认；只有一名玩家时除作战外不计时。
- **画面与声音**：真实 Spine 小人、官方 BGM 与音效、表情（6 套 × 6 个）、作战特效；可选的官方 3D 棋盘（需要从本机客户端提取贴图）。
- **界面主题**：「设置 → 界面主题」换界面皮肤，只影响这台设备：内置「卫戍协议终端」；装了本地客户端素材时还能选官方主题「卫戍协议终端（官方贴图）」和「乌萨斯齐心团」，「全能的」可露希尔另以主题包提供（在设置里导入）；也可以导入自制主题包（zip 或文件夹），另有「主题动画」开关。
- **手机与电脑**：触摸拖拽、长按查看详情，推荐横屏；设置里可以调低画质；界面被挖孔、刘海或曲面边缘挡住时可以用「异形屏适配」调整四边，界面偏大时可以在同一栏调小「界面大小」。

## 快速开始

### 方式一：整合包（推荐）

[Releases](../../releases/latest) 里有两种整合包，代码和运行依赖完全相同，二选一；已经装好 0.2.0 及以后版本的，升级时只下载更新包即可：

- **完整包** `Stronghold-Protocol-v<版本>.zip`（约 800 MB，解压后约 1.16 GB）：附带全部美术 / 音频（含中文、日文、英文、韩文和本土语言的干员语音、官方 3D 棋盘贴图、各战场的官方场景和官方战斗特效），解压就能玩，不需要再下载任何东西。**推荐。**
- **精简包** `Stronghold-Protocol-v<版本>-lite.zip`（约 25 MB）：不带素材，第一次启动时自动从公开镜像下载美术、Spine 模型、音频、字体、表情和「玩法说明」教程图（约 720 MB，可中断，再次启动续传）。官方 3D 棋盘等本地客户端素材不在其中，各战场的官方场景可用 `node tools/setup.mjs --scenes` 在本机下载并提取（见下面的「本地客户端素材」）。适合不方便下载大文件的情况。
- **更新包** `Stronghold-Protocol-v<版本>-update.zip`（0.2.1 起提供，通常几 MB）：只含旧版本之后改动过的文件，用来把装好的旧版本（完整包或精简包都行）升到新版本，不用重下整个包。
  1. 先停止服务器。关掉窗口即可；装了开机自启的，运行 `scripts\install-service-windows.ps1 -Stop`。
  2. 把 zip 里 `Stronghold-Protocol` 文件夹的全部内容合并到安装文件夹，覆盖同名文件。Windows 资源管理器里复制粘贴即可；macOS 不要用访达拖放，它会整个替换文件夹，请用 `unzip -o`（见 [docs/DEPLOY.md](docs/DEPLOY.md) 第 1.5 节）。
  3. 照常启动。启动时会先核对程序文件，删除新版本不再用的旧文件，然后正常运行。
  如果文件夹不是更新包对应的版本（例如 0.1.x，或程序文件被改过），会提示下载完整包，服务器不启动。全新安装请用完整包或精简包。

两种包都包含运行和部署文件，以及插件作者需要的工具、模板、Schemas、插件文档和战斗测试助手。完整开发测试与设计文档仍在源码仓库里。

1. **安装 Node.js 22 或 24（LTS）**
   - Windows：在 PowerShell 里运行 `winget install OpenJS.NodeJS.LTS`，或到 <https://nodejs.org/zh-cn/download> 下载安装包。
   - macOS：`brew install node@22`，或到官网下载安装包。
   - Linux：发行版的包管理器、nvm 或 fnm。
2. **下载**：在 [Releases](../../releases/latest) 页面下载最新版本的完整包（或精简包），解压到一个路径较短的文件夹（Windows 上建议不要放在 OneDrive 同步的目录里）。
3. **启动**
   - Windows：双击 **`scripts\start-windows.bat`**。如果弹出「安全警告」，点「运行」；Windows 防火墙弹窗请勾选「专用网络」并允许。
   - macOS / Linux：在解压出的文件夹里运行 `./scripts/start.sh`（或 `bash scripts/start.sh`）。
4. 浏览器会自动打开 `http://localhost:3000`。窗口里列出的局域网地址可以直接发给同一网络的朋友。关闭窗口（或按 `Ctrl+C`）即停止服务器。

本 fork 自己的 Release 还有一条**四平台便携包**发布线（`Windows-x64.zip` / `linux-x64.tar.gz` / `darwin-arm64.tar.gz` / `darwin-x64.tar.gz`）：包里自带 Node.js 运行时，解压后双击 `启动游戏.bat` 或运行 `bash 启动游戏.sh`，不用另装 Node；包内范围、素材来源与核验方式见 [docs/RELEASE_PACKAGES.md](docs/RELEASE_PACKAGES.md)。

### 方式二：从源码运行

```bash
git clone https://github.com/SiderLock/Stronghold-Protocol.git
cd Stronghold-Protocol
npm install        # 安装依赖（postinstall 会把 pixi / preact / three 复制到 public/vendor）
npm run setup      # 检查环境，并从公开镜像下载约 720 MB 美术 / 音频（可中断，再次运行会续传）
npm start          # 启动服务器：http://localhost:3000
```

也可以直接运行启动脚本（Windows `scripts\start-windows.bat`，macOS / Linux `scripts/start.sh`）：首次会自动安装依赖、下载素材，然后启动服务器并打开浏览器。五个官方版本默认都开着，大厅默认选中「规程·序列Ⅰ」，右上角有「版本」。启动脚本和 `npm start` 不用加参数。只开第二期下半时设置 `SP_VERSIONS=act2autochess`（大厅不显示版本按钮），详见 [docs/DEPLOY.md](docs/DEPLOY.md) §11。

- **本地客户端素材（可选）**：官方 3D 棋盘、官方战斗特效（0.3.0「官方特效」）、部分官方界面图标（交流按钮与表情面板的边框、模组类型图标等）、灼热 / 炽焰源石虫和 39 个召唤物（多数自选召唤物）的官方模型，要从本机的《明日方舟》PC 客户端提取。Windows 原生客户端、macOS 的 CrossOver 或 PlayCover 都可以。
  `npm run setup` 检测到客户端时会询问是否提取，需要 Python 3.8+，依赖装在项目内的 `.venv-extract`，不动系统环境。之后可用 `node tools/setup.mjs --local` 重新提取，或用 `--game "<安装目录或 …/StreamingAssets/AB/Windows>"` 指定路径。
  没有客户端时游戏照常运行，这几样换成替代样式：2D 棋盘、样式相近的图标、染色的普通源石虫、召唤物头像。表情和「玩法说明」的教程图随上面的素材一起从公开镜像下载，不需要客户端。
  没有客户端的服务器（例如 Linux VPS）也可以从**同一版本**的整合包（完整包；精简包没有这两样）里复制 `public/assets/local/` 和 `data/local-assets.json`，见 [docs/DEPLOY.md](docs/DEPLOY.md) 的「本地客户端素材」。
- 素材下载优先使用 GitHub，失败时自动改用 jsDelivr 镜像。
- `npm run doctor`（即 `node tools/doctor.mjs`）可以随时诊断：Node 版本、素材是否完整、端口占用、局域网地址和防火墙。

### 系统要求

| 项目 | 要求 |
|---|---|
| 开服的电脑 | Windows / macOS / Linux，Node.js 22 或 24（LTS）；磁盘约 1.2–1.4 GB（素材、依赖与本地提取的贴图、场景和特效：完整包解压后约 1.16 GB）；内存空闲约 100 MB，每局再加几 MB |
| 玩家 | 支持 WebGL 的现代浏览器（Chrome / Edge / Firefox / Safari 最新版），电脑、手机或平板（横屏） |
| 网络 | 首次进入游戏时，每位玩家要从开服的电脑下载几十 MB 素材（之后走浏览器缓存）；对局中流量很小。已有素材的玩家可以在标题画面打开「下载资源管理」→「导入素材包」，从素材包 zip、完整包 zip 或自己的 `public/assets` 文件夹导入，这部分美术不再从开服的电脑下载；需要 HTTPS 或 localhost（[docs/DEPLOY.md](docs/DEPLOY.md) 2.5 节）。0.3.0 的「官方特效」与 0.4.0 的官方界面主题（卫戍协议终端（官方贴图）、乌萨斯齐心团）随完整包提供，「全能的」可露希尔另有主题包；素材包 `Stronghold-Protocol-v<版本>-assets.zip` 由维护者另行提供下载，不在 Releases 附件里 |

显卡较弱时可以在「设置」里调低画质，或在网址后加 `?board=2d`（强制 2D 棋盘）/ `?render=fallback`（不用 WebGL 的简化画面）。

### 端口与配置

默认监听 **TCP 3000**。换端口：启动脚本加 `--port 3001`，或设置环境变量 `PORT`。固定私服的同盟密钥：启动脚本加 `--room-code ARK1`（或 `npm start -- --room-code ARK1`），只对本次启动的服务器实例生效；下次不带参数就恢复随机。

| 环境变量 | 默认 | 说明 |
|---|---|---|
| `PORT` | `3000` | 监听端口 |
| `HOST` | `::` | 监听地址。默认 `::` 是双栈：同一个端口同时接受 IPv6 和 IPv4；`0.0.0.0` = 只 IPv4；`127.0.0.1` = 只允许本机，放在反向代理后面时使用 |
| `SP_COMBAT` | `client` | `client`：各玩家浏览器模拟自己的战斗（服务器负载极低）；`server`：由服务器模拟并推流 |
| `SP_VERIFY` | `off` | 服务器复算客户端上报的战斗结果：`off` / `sample`（约 1/8 抽查）/ `all`（全部复算，更耗 CPU） |
| `SP_BOT_REHEARSAL` | 不设（服务器试算） | 仅 `host` 让房主浏览器帮 AI 队友试算布阵（同源 Worker，只回候选序号）；不设或 `server` 仍由服务器试算。房主无法完成时服务器用同一批候选接手。玩法插件房间始终由服务器试算。真人「AI 托管」和正式战斗不受影响 |
| `SP_P2P` | 不设（关闭） | 显式设为 `1`（或 `true`）时，同盟房间通过 WebRTC 转发公共对局状态，看门狗仍从 WebSocket 补发最新快照；不设或其他值保持服务器直接分发。开启后连接失败会自动回退 WebSocket，见 [部署指南](docs/DEPLOY.md#26-p2p-公共状态转发) |
| `SP_P2P_ICE_SERVERS` | `[]` | 可选的 STUN / TURN 配置（JSON 数组），仅在 `SP_P2P` 开启时生效，见 [部署指南](docs/DEPLOY.md#26-p2p-公共状态转发) |
| `TRUST_PROXY` | `auto` | 是否信任 `X-Forwarded-For` 等转发头：`auto` 只信任来自本机 / 内网的代理；`1` 总是；`0` 从不 |
| `DEBUG` | 空 | 设为任意值输出详细日志 |
| `SP_NO_BROWSER` | 空 | 设为 `1`、`true` 或 `yes`（不区分大小写）时启动脚本不自动打开浏览器 |
| `SP_BOT_EMOTES` | 空 | AI 队友的对局表情回应（战斗、整备、合成、联防、收礼时即刻的 `m.emote` 广播）；设为 `0` 时整体关闭 |
| `SP_ASSET_INDEX` | 空 | 素材地址带内容哈希、浏览器长期缓存（0.2.6 起默认开启，哈希存在 `.cache/asset-hashes.json`）；设为 `0` 时关闭，素材清单原样下发 |
| `SP_VERSIONS` | 不设（五个官方版本都开，大厅默认规程·序列Ⅰ） | 收窄启用的版本：不设置与 `all` 相同；`act2autochess` 只开第二期下半，大厅不显示「版本」；也可写逗号分隔的版本 id（如 `act1autochess,act2autochess@V2_1`）。`SP_VERSION_DEFAULT` 指定默认版本，`SP_MAX_VERSION_HOSTS` 限制版本模拟进程数（空闲时不额外启动进程）。详见 [DEPLOY.md](docs/DEPLOY.md) §11 |
| `SP_BOT_STRATEGY_SEATS` | 不设（各席位都用 `SP_BOT_STRATEGY`） | 按席位覆盖 AI 策略：逗号分隔的 `席位:ID`（席位 0–3，ID 须已注册），如 `1:ioleta,3:adaptive`；未列出的席位用 `SP_BOT_STRATEGY`，启动时校验。发布包里选 `external` 的席位同样改用内置 AI。详见 [BOT_STRATEGIES.md](docs/BOT_STRATEGIES.md) |
| `SP_BOT_STRATEGY` / `SP_EXTERNAL_AI_*` / `SP_LLM_*` | 不设（内置 AI） | 外部 AI 与顾问模式目前只在开发分支上。发布包和 Docker 镜像会忽略这些变量，仍用内置 AI，并打一行日志。详见 [DEPLOY.md](docs/DEPLOY.md) |

`--room-code` 只接受 4 位字母或数字，不是环境变量，也不会跨重启保留；同一时间只能有一个使用该密钥的房间。固定密钥更容易被猜到，建议只在私服 / 局域网使用。

设置方式：macOS / Linux `PORT=8080 npm start`；PowerShell `$env:PORT=8080; npm start`；cmd `set "PORT=8080" && npm start`。健康检查：`GET /healthz`。

### 和朋友一起玩（局域网）

1. 打开页面 → 输入昵称 → **同盟模拟** →「创建同盟」，直接建好房间（和活动的「联合模拟」一样，难度沿用上次选的）。房主在房间里点底部的难度改难度，可以添加 / 移除 AI 队友；开始前也可以把其他博士移出房间（对方可凭密钥重新加入）。
2. 把 4 位字母的**同盟密钥**，或「复制链接」得到的 `http://<地址>:3000/?room=密钥` 发给朋友。
3. 所有人点「准备就绪」后房主开始。
4. 同一 Wi-Fi / 路由器下的朋友打开启动窗口里列出的地址（形如 `http://192.168.x.x:3000`）即可。打不开时多半是防火墙：Windows 首次启动时在弹窗中允许「专用网络」，或运行 `npm run doctor` 查看具体命令；访客 Wi-Fi 常开启「AP 隔离」，也会导致连不上。

刷新页面或断线后，同盟模拟 10 分钟内、独立模拟默认 2 小时内重新打开即可回到原座位。服务器把房间和对局都保存在内存里，**重启服务器会结束所有对局**。

## 插件

0.3.0 起支持插件；不开插件时按原版游玩。

- **服主安装**：将插件文件夹放进服务器的 `plugins/`，或用 `node tools/plugin.mjs install <zip路径或HTTPS地址>` 安装；远程地址需带 `--sha256`。工作台也支持从社区目录安装和导入 Forge 工坊包。服主可在 `plugins/config.json` 限定可用插件。
- **房主开启**：在房间顶部的「原版 / 插件 ×N」面板里选外观或玩法插件、修改插件设置、选择插件模式。玩法插件的内容会由所有玩家下载并校验，房间标为「非官方」，统计总览默认不计入。
- **玩家个人设置**：「设置 → 外观插件 / 界面插件」只影响自己的浏览器；个人不能另装玩法插件改变房间规则。外观插件只换画面与声音，界面插件只读允许的对局信息。
- **自己制作**：打开启动窗口 `Studio:` 行的地址，使用 `/studio/` 插件工作台选模板、按官方名称选目标、拖放素材、实时预览、试一场并回放，最后打包分享。工作台限本机和局域网，修改需要钥匙。

脚本执行默认关闭。服主可以用 `SP_PLUGIN_SCRIPTS=sandbox` 开启沙箱脚本（或启动时加 `--scripts sandbox`；Windows 双击 `scripts\start-windows-sandbox.bat`）；原生受信任模式还需审查、固定锁文件哈希和玩家同意，公网部署需 `trusted-force`。开服设置见 [部署指南](docs/DEPLOY.md)，作者从[插件新手指南](docs/PLUGIN-GUIDE.md)开始，格式与限制见[插件参考](docs/PLUGINS.md)，接口列表见[插件 API 表](docs/PLUGIN-API.md)。

## 联机方式

朋友不在同一个局域网时，下面是几类常见做法，按自己的情况选一种即可。这里只做简单介绍，提到的工具和服务只是举例，本项目与它们没有任何关系，也不做推荐；具体的安装、费用和使用规则请以各自的官方说明为准。部署细节（防火墙、开机自启、反向代理与 HTTPS、Docker）见 **[docs/DEPLOY.md](docs/DEPLOY.md)**。

| 方式 | 怎么做 | 适合 |
|---|---|---|
| **同一局域网直连** | 把启动窗口里的局域网地址发给朋友 | 同一个家、宿舍或网吧 |
| **组网工具（虚拟局域网）** | 例如 Tailscale、ZeroTier、EasyTier、蒲公英：开服的人和朋友都安装同一个工具并加入同一个网络，朋友用开服电脑的虚拟 IP 访问 `http://<虚拟 IP>:3000` | 固定的几个熟人；不暴露到公网。朋友也要装客户端，部分工具需要注册账号；跨地区时可能走中继而变慢 |
| **内网穿透 / 隧道** | 只有开服的人运行客户端，朋友直接打开网址。例如自建的 frp（需要一台有公网 IP 的服务器）、Cloudflare 的 `cloudflared tunnel --url http://localhost:3000`（临时地址，每次启动都会变；国内访问延迟可能较高）、国内的樱花 frp 一类公共穿透服务（通常需要实名，大陆节点承载网页可能有备案要求） | 不想改路由器、没有公网 IP；免费线路带宽小时，首次加载素材会慢一些 |
| **云服务器 / VPS 直接部署** | 在 VPS 上运行整合包，或用仓库自带的 `Dockerfile`；用 Caddy / Nginx 加上 HTTPS。选离玩家近、线路好的地区（面向大陆玩家时，境外机房要关注回程线路，否则晚高峰延迟可能很高；大陆服务器绑定域名需要 ICP 备案） | 想长期开服、玩家分布在不同地区 |

通用注意事项：

- 同盟可选 **P2P 公共状态转发**（默认关闭，设 `SP_P2P=1` 开启）。开启后服务器把签名后的公共状态交给一名浏览器，由它通过 WebRTC 转给队友和观战者。约 2.5 秒的看门狗到期后，服务器仍向每名接收者的 WebSocket 补发最新快照，确认序号不会取消补发；窗口内的新快照覆盖旧的待补发快照。
  因此不能把服务器发送量写成从 4 份降到 1 份：实际字节数还受更新频率、签名和压缩影响。私人状态、操作和战斗结果仍走 WebSocket，素材下载和缓存方式不变。这套功能需要支持 WebRTC 与 WebCrypto 的浏览器，推荐 HTTPS；普通 HTTP 局域网或 NAT 无法直连时自动回退。单个浏览器可在地址后加 `?p2p=off` 关闭，详见[部署指南 §2.6](docs/DEPLOY.md#26-p2p-公共状态转发)。
- 游戏是**单个常驻 Node.js 进程 + WebSocket**（路径 `/ws`），只能跑一个实例，必须部署在域名根路径；Vercel 之类的 Serverless 平台和 GitHub Pages 之类的静态托管都不适用。反向代理要转发 WebSocket 升级。
- 游戏没有账号系统，**知道地址的人都能进来**。请只把地址发给朋友，不要公开发布，也不要搭建公开大厅；这同时能降低素材版权方面的风险。
- 有公网 IPv4 时也可以在路由器上做端口转发，但这会把家里的电脑直接暴露在公网上，优先考虑上面的方式。

## 操作

| 操作 | 方法 |
|---|---|
| 购买 / 升级调度中心 / 机变选卡 | 点一次选中，再点一次确认（`D` 升级） |
| 部署 / 移动干员 | 从整备区拖到棋盘格 → 出现方向轮盘 → 往上 / 右 / 下 / 左滑动选择朝向后松手；松在中心或点「✕ 点击取消」取消。拖动时指针 / 手指所在的格子就是落点，能放下时模型直接站在这一格上（不能放下时跟在指针下） |
| 调整朝向 | 把干员拖回它自己的格子，再选方向 |
| 出售 / 撤退 / 销毁装备 | 点击单位所在的格子 → 底部按钮「出售 +1」「撤退」；也可以把棋盘上的干员拖回整备区撤退。整备区里的装备与法术只能「销毁」，已配发的装备锁定在干员身上（干员出售或合成精锐时退回整备区） |
| 装备 | 把装备拖到干员所在的格子上（每人 2 件；满了会弹出替换窗口，被替换的一件会被销毁）；法术拖到地块上并选方向 |
| 查看详情 | 右键或长按单位 / 卡牌（属性为实时数值，高于基础值为绿色、低于为红色） |
| 快捷键 | `W` 购买鼠标指向的商品（无需点击） · `R` 刷新 · `F` 冻结 · `D` 升级 · `Q` 撤退 / `X` 出售干员（选中优先，否则操作鼠标指向的干员） · `Space` 准备就绪 · `Esc` 取消 / 关闭；除 `Esc` 外都可以在「设置 → 快捷键」里改成别的键（[玩法指南 §11](docs/PLAYING.md#11-快捷键)） |
| 方向轮盘键盘操作 | 方向键预览 · `Enter` 确认 · `Esc` 取消 |
| 暂停（独立模拟） | 作战中（含最终攻势 / 隐秘核心）点顶栏的「暂停」或按 `Space`，再点「继续作战」（或 `Space`）继续；同盟模拟的作战不能暂停 |
| 表情 | 左下角「交流」，左右滑动（或方向键）换主题，冷却 1 秒 |
| 大厅背景与音乐 | 大厅左上角的图片按钮：四种生成的大厅场景（夜巡 / 霜原 / 烬野 / 静默），或自己的图片 / 视频背景（可调暗度），以及大厅音乐；文件只保存在本机浏览器，不上传，队友看不到 |
| 观战 | 自己的作战结束后（或休整期）点左侧队友头像 →「前往查看」。默认不能在自己的作战进行中查看；「设置 → 战斗显示」的「作战中查看队友」（默认关闭）打开后可以，本机要多演算一场。不参战的朋友可以在大厅点「同盟模拟」、输入同盟密钥后点「观战」（每个同盟默认最多 2 名观战者，开服者最多可以开到 8 名，SP_MAX_SPECTATORS；本作新增） |
| 统计（本机） | 标题画面右上角、等待室的「统计」，大厅左上角「成就统计」窗口里的「查看完整统计」：胜率、策略通过率、称号、战斗累计和对局记录（点一行回看结算页）；只存在本机浏览器里，可以导出 / 导入，没清完第一个回合就退出的对局不计入统计（[玩法指南 §13](docs/PLAYING.md#13-统计本机)） |
| 名片干员 | 等待室里点自己席位卡上的「更换立绘」选一名干员，同盟里的博士都会看到它的立绘；可以选任一官方时期收录的干员（只作名片展示，切换版本后保留），也可以选一名有立绘的敌人；「默认」按博士编号自动分配 |
| 界面主题 | 「设置 → 界面主题」：选内置外观或已装的官方主题，「导入主题包」加载 zip、「导入文件夹」加载含 `theme.json` 的文件夹；只影响这台设备，不上传 |
| 界面语言 | 标题画面的语言按钮，或「设置 → 语言」：中文 / English / 日本語 / 한국어 / 繁體中文 |

完整的规则、数值和小技巧见 **[docs/PLAYING.md](docs/PLAYING.md)**（游戏内左下角也有「玩法说明」）。

## 常见问题

**局域网里的朋友打不开启动窗口列出的地址。** 多半是防火墙：Windows 首次启动时在弹窗里勾「专用网络」并允许；访客 Wi-Fi 常开「AP 隔离」；`HOST` 改过时也要一并确认。`npm run doctor` 会打印诊断结果和需要放行的命令（[部署指南 §5](docs/DEPLOY.md#5-排错)）。

**第一次启动一直停在下载素材。** 精简包首次启动要下载约 720 MB，可以中断、下次续传。标题画面「下载资源管理」里能手动下载素材、检查资源，也能导入素材包：手里有素材包 zip、完整包 zip 或自己的 `public/assets` 时，这部分美术就不用从开服的电脑下载。

**3D 棋盘、官方特效、部分召唤物变成了替代样式。** 这些素材要从本机的《明日方舟》客户端提取（`node tools/setup.mjs --local`），没有客户端就按替代样式运行；规程的官方战场场景另用 `node tools/setup.mjs --scenes` 提取或更新（[本地提取参考](docs/LOCAL_ASSET_EXTRACTION.md)）。

**手机上卡顿。** 设置里把帧率调到 30、打开自动分辨率或调低画质；也可以在网址后加 `?board=2d` 强制 2D 棋盘，或用 `?render=fallback` 走不带 WebGL 的简化画面。

**房间说「版本数据载入失败」。** 那个版本的数据没通过校验，点「重试」；一直失败就刷新页面：版本数据按版本缓存在浏览器里。

**服务器重启后对局不见了。** 房间和对局都保存在内存里，重启会结束所有对局；重连窗口是同盟 10 分钟、独立模拟 2 小时。

**我和朋友的版本不一样。** 房间的版本跟着房间走，加入别的版本的同盟会先载入那个版本的数据；切换由房主发起，在座真人全部同意才生效，只有一个真人时立即生效。大厅选的版本只决定你自己新建的对局。

## 文档

给玩家和服主：

| 文档 | 内容 |
|---|---|
| [CHANGELOG.md](CHANGELOG.md) | 更新记录：每个版本修复了什么、哪些反馈经核实不是问题 |
| [docs/PLAYING.md](docs/PLAYING.md) | 玩法指南：流程、经济、招募与晋升、摆阵、联防、盟约、最终攻势、结算称号、快捷键、界面主题、统计与游戏版本 |
| [docs/PLAYER_CAPACITY.md](docs/PLAYER_CAPACITY.md) | 20 人容量与固定分组：可选容量、分组与并行轮选、多人联防与领袖适配、房间协作的边界 |
| [docs/DEPLOY.md](docs/DEPLOY.md) | 部署指南：Windows 开服与开机自启、防火墙、组网 / 隧道、反向代理与 HTTPS、Docker、systemd、P2P 转发、官方版本、配额与排错 |
| [docs/SERVER_SETTINGS.md](docs/SERVER_SETTINGS.md) | 服主运行配置：AI 数量上限、下载预算、完整预缓存准入、带宽保护；写进 `runtime/server-settings.json`，运行中约 1 秒生效 |
| [docs/ANNOUNCEMENTS.md](docs/ANNOUNCEMENTS.md) | 服主公告：发布、置顶、删除，以及给局内玩家发紧急通知的命令与文件格式 |
| [docs/THEMES.md](docs/THEMES.md) · [docs/THEME-GUIDE.md](docs/THEME-GUIDE.md) | 界面主题：包格式与限制（官方主题、动图、语音、Spine 角色）；从零做一个主题包的中文教程 |
| [docs/SKINS.md](docs/SKINS.md) | 干员皮肤：记录字段、按席位取图、召唤物换装与独立语音槽、优先级与回退 |
| [docs/ASSET_CACHE.md](docs/ASSET_CACHE.md) | 素材预缓存：完整目录与 SHA-256 核验、素材包导入、增量包、加载授权与下载恢复 |
| [docs/WINDOWS.md](docs/WINDOWS.md) | Windows 便携包：怎么打一份「零安装」包（`scripts/make-windows-bundle.mjs`）、包里放了什么、授权注意事项 |
| [docs/RELEASE_PACKAGES.md](docs/RELEASE_PACKAGES.md) | 本 fork 的四平台便携发布包：包内范围、素材来源与排除规则、核验方式 |
| [docs/LOCAL_ASSET_EXTRACTION.md](docs/LOCAL_ASSET_EXTRACTION.md) | 本地素材提取：皮肤图片与模型、特效、战场场景、官方界面主题，以及所需 Python 环境 |

给开发者和插件作者：

| 文档 | 内容 |
|---|---|
| [CONTRIBUTING.md](CONTRIBUTING.md) | 参与贡献：准备环境、运行测试、忠实原则、提交与 PR 约定、怎样添加自选干员（中文，末尾附英文摘要） |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | 代码地图（英文）：服务器、联机协议和前后端共用的战斗模拟，0.2.0 重构后的目录，数据流，黄金结果与导入边界，常见改动从哪里入手 |
| [docs/DESIGN.md](docs/DESIGN.md) | 架构与契约（英文）：索引，按章节号找到文件；现行规则在 `docs/design/`（范围与目录分工、坐标与时间、战斗引擎、对局、网络协议、渲染与 UI），各次试玩和各版本的规则修订与依据在 `docs/history/` |
| [docs/SIM.md](docs/SIM.md) | 战斗模拟引擎参考（英文）：钩子、技能描述格式、职业默认行为 |
| [docs/META.md](docs/META.md) | 对局与经济引擎（英文）：回合流程、商店、联防、最终攻势的实现细节 |
| [docs/DATA.md](docs/DATA.md) | 由官方数据表生成的游戏数据（英文），含各版本的数据表与推算项 |
| [docs/ASSETS.md](docs/ASSETS.md) | 素材来源、目录结构与清单（英文） |
| [docs/I18N.md](docs/I18N.md) | 界面语言（英文）：界面文字、游戏文本与服务器消息怎样翻译，覆盖范围；**添加一种语言只需在 `public/i18n/` 放一个语言文件**（社区翻译步骤见「Adding a language」，内容包格式见 [docs/PACKS.md](docs/PACKS.md)） |
| [docs/PACKS.md](docs/PACKS.md) | 内容包（语言包、素材包等）的格式与校验 |
| [docs/PLUGINS.md](docs/PLUGINS.md) · [docs/PLUGIN-GUIDE.md](docs/PLUGIN-GUIDE.md) | 插件格式、安装与服主策略；中文工作台入门、DSL 和对战试验 |
| [docs/PLUGIN-API.md](docs/PLUGIN-API.md) · [docs/PLUGIN-DSL.md](docs/PLUGIN-DSL.md) | 插件 API（v1–v2）接口表；插件 DSL（P2）的写法与限制 |
| [docs/BOT_STRATEGIES.md](docs/BOT_STRATEGIES.md) | 内置 AI 策略：怎样新增、调参，以及用 `SP_BOT_STRATEGY_SEATS` 按席位指定 |
| [docs/BALANCE.md](docs/BALANCE.md) | 难度模型与测量（英文） |
| [docs/WIRE_PROTOCOL.md](docs/WIRE_PROTOCOL.md) · [docs/HTTP_CACHE.md](docs/HTTP_CACHE.md) | 紧凑网络协议与带宽维护；页面代码、数据与 HTTP 缓存 |
| [docs/CI.md](docs/CI.md) | CI 任务、测试分片契约（`ci-shards.json`）、超时策略，以及哪些测量会说谎 |
| [docs/REFERENCES.md](docs/REFERENCES.md) | 来源与致谢：参考开发者、冻结版本与采用范围 |
| [docs/research/](docs/research/00-INDEX.md) | 官方规则、数据与界面的调研记录 |

## 开发与测试

```bash
npm run dev                 # node --watch：改动服务器代码后自动重启
npm test                    # 单元 + 集成测试（约 3170 项；缺少素材 / 浏览器的用例会自动跳过；不带文件的 node --test 会把 test/ 下的辅助模块和夹具也当测试跑）
SP_E2E=1 node --test test/ui/mock.e2e.test.js        # 浏览器端到端测试，需要本机 Chrome（CHROME_PATH 可指定路径）
SP_REAL_E2E=1 node --test test/ui/real.e2e.test.js   # 需要 Chrome + 已下载的素材
RENDER_E2E=1 node --test 'test/render/*.browser.test.js'   # 渲染测试，部分需要本地提取的棋盘贴图
GOLDEN_FULL=1 node --test test/golden.test.js           # 黄金结果：固定种子的整套战斗与人机对局摘要（默认只跑快速子集）
node tools/perfbench.mjs --cpu 1,4,6 --profile             # 真实战斗的帧耗时基准（Chrome 降速 CPU 近似中低端手机），需要 Chrome + 已下载的素材
```

- 游戏数据由 `npm run build-data`（`tools/build-data.mjs`）从官方数据表生成，不要手工修改 `data/*.json`。
- 性能测试：`/dev/battle-perf.html` 在浏览器里跑一场真实战斗（对局用的战斗运行器、模拟和渲染），实时显示帧率与逐帧耗时；在手机上打开后点击「开始测量（10 秒）」，生成的报告可以复制后附在反馈中。用到的战斗来自 `node tools/capture-specs.mjs` 从固定种子的机器人对局里截取的数据（`public/dev/perf/`）。
- 只重构、不改玩法的提交不能改变 `test/golden/*.json`；有意改变玩法时运行 `npm run golden:update`，检查差异后随改动一起提交（见 [test/golden/README.md](test/golden/README.md)）。
- GitHub Actions（[.github/workflows/ci.yml](.github/workflows/ci.yml)）在 Ubuntu 与 Windows、Node 22 / 24 上运行 `npm ci`、`npm test` 和服务器冒烟测试。
- 代码怎么分层、改某个规则该从哪个文件入手，见 [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)。

## 项目结构

| 路径 | 内容 |
|---|---|
| `server/` | 入口 `index.js`；Node HTTP 静态服务 + WebSocket（`/ws`，代码在 `http/`）、大厅、对局引擎（`match/`）、战斗模拟（`sim/`，浏览器与服务器共用） |
| `shared/` | 前后端共用的常量与网络协议 |
| `public/` | 浏览器客户端（原生 ES 模块，PixiJS + pixi-spine、three.js 3D 棋盘、Preact + htm UI） |
| `data/` | 由官方数据表生成的游戏数据与素材清单 `assets.json` |
| `tools/` | `setup.mjs` / `doctor.mjs`、素材下载 `fetch-assets.mjs`、数据构建、本地提取 `local-extract/` |
| `scripts/` | 启动脚本（Windows / macOS / Linux）、Windows 开机自启 |
| `docs/` | 文档与调研 |
| `test/` | `node:test` 测试 |

## 许可证

- **代码**：本项目自己编写的代码以 **GPL-3.0-or-later** 发布，全文见 [LICENSE](LICENSE)；另附一条 GPL 第 7 条的附加许可，允许与 pixi-spine 中的 Spine Runtimes 组合分发（见 [NOTICE.md](NOTICE.md)）。
- **游戏素材不在许可范围内**：《明日方舟》相关的美术、音乐、音效、文本与数据等版权归原权利人所有，不适用 GPL，使用限制见上方的[声明](#声明)和 [NOTICE.md](NOTICE.md)。
- **第三方组件**各自遵循其许可证：通过 npm 安装的库（整合包的 `node_modules` 中附带各自的许可证文件）、`tools/local-extract/aklz4.py` 的算法（BSD-3-Clause），以及字体等，清单与许可证全文见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)。

## 致谢与数据来源

本 fork 的皮肤、特效、性能与联机参考作者及采用范围见 **[来源与致谢](docs/REFERENCES.md)**；素材准备见 **[本地提取参考](docs/LOCAL_ASSET_EXTRACTION.md)**。本次分支整合只发布源码与说明，不上传提取产物或游戏素材包。上游同步不改变素材的权利归属，也不自动授权再次分发。

- 游戏数据：[Kengxxiao/ArknightsGameData](https://github.com/Kengxxiao/ArknightsGameData)。
- 素材来源：[yuanyan3060/ArknightsGameResource](https://github.com/yuanyan3060/ArknightsGameResource)、[fexli/ArknightsResource](https://github.com/fexli/ArknightsResource)、[isHarryh/Ark-Models](https://github.com/isHarryh/Ark-Models)、[ArknightsAssets/ArknightsAssets2](https://github.com/ArknightsAssets/ArknightsAssets2)；字体来自 [TimWangZi/The-font-of-Arknights](https://github.com/TimWangZi/The-font-of-Arknights) 与 Google Fonts（Noto Sans SC）。详见 [docs/ASSETS.md](docs/ASSETS.md)。
- 规则核对参考：[PRTS 明日方舟中文 Wiki](https://prts.wiki/)。
- LZ4AK 解包：`tools/local-extract/aklz4.py` 的算法来自 [isHarryh/Ark-Unpacker](https://github.com/isHarryh/Ark-Unpacker)（BSD-3-Clause，经 MooncellWiki/UnityPy）；解析 Unity 资源使用 [UnityPy](https://github.com/K0lb3/UnityPy)（MIT）。
- 库：[PixiJS](https://pixijs.com/)（MIT）、[pixi-spine](https://github.com/pixijs/spine)（MIT；其中包含的 Spine Runtime 另受 [Spine Runtimes License](https://esotericsoftware.com/spine-runtimes-license) 约束）、[three.js](https://threejs.org/)（MIT）、[Preact](https://preactjs.com/) + [htm](https://github.com/developit/htm)（MIT）、[ws](https://github.com/websockets/ws)（MIT）。
- English text: Terra Archive ([terra-archive.net](https://terra-archive.net/)), unofficial translation（规程 / act3 版本游戏文本）

感谢以上项目的作者与维护者，以及鹰角网络带来的这款游戏。

## 贡献

欢迎提 Issue 反馈 bug、与官方规则不一致的地方或改进建议，也欢迎提交 Pull Request：

- 准备环境、运行测试、忠实原则和提交约定见 [CONTRIBUTING.md](CONTRIBUTING.md)。
- 提交前请运行 `npm test`，并同步更新相关文档；文档使用简体中文，代码与注释使用英文。
- 提交的代码将以 GPL-3.0-or-later 发布。
- 请不要提交任何游戏素材文件（`public/assets/` 等目录已被 `.gitignore` 排除）。
- 本项目坚持非商业：请不要提交广告、付费、打赏等任何形式的变现功能。

---

## English

An **unofficial, non-commercial fan remake** of Arknights' seasonal auto-chess tower-defense mode *Stronghold Protocol: Alliance*, played in the browser: solo, or up to 20-player co-op (AI teammates can fill seats). Co-op rooms offer 4 / 8 / 10 / 16 / 20 seats, defaulting to 8; see [capacity rules](docs/PLAYER_CAPACITY.md). Combat is simulated in each player's browser, so a low-power PC can host.

- **Versions:** five official seasons ship side by side: 规程·序列Ⅰ (`act3autochess@V3_1`, the lobby default since 0.4.0, whose solo play uses the official 极速模拟 / 规程等级 1–20 levels), 第二期下半 (`act2autochess`), 第二期上半, 第一期下半 and 第一期上半. The lobby's 「版本」 button picks one; a room keeps its own version, and switching it takes a unanimous vote of the humans in it. Servers choose the enabled ones with `SP_VERSIONS` / `SP_VERSION_DEFAULT` — see the 官方版本 section of [docs/DEPLOY.md](docs/DEPLOY.md).
- **Run:** download the full bundle `Stronghold-Protocol-v<version>.zip` (~800 MB, all the art inside, the Chinese, Japanese, English, Korean and own-language operator voices, the official battlefield scenes and the official battle effects included) from [Releases](../../releases/latest) — or the lite one, `…-lite.zip` (~25 MB), which downloads the art (~720 MB) on its first start; from 0.2.1 on, `…-update.zip` holds only the files changed since the earlier 0.2.x releases: stop the server, extract it over an existing 0.2.x folder and start again (the first start deletes the files the new version dropped and verifies the install) — install Node.js 22 or 24, then double-click `scripts\start-windows.bat` (Windows) or run `./scripts/start.sh` (macOS / Linux) and open <http://localhost:3000>. From source: `npm install && npm run setup && npm start` (setup downloads ~720 MB of art from public mirrors, the emotes and the how-to-play pages included; the official 3D board, some official HUD icons, two enemy models and 39 summon models are extracted from a local Arknights client — without one the game uses the 2D board and look-alike stand-ins (the summons show their avatars), and a server can copy `public/assets/local/` and `data/local-assets.json` from the full bundle of the same version).
- **Languages:** Chinese (the default), English, 日本語, 한국어 and 繁體中文 — switch on the title screen or in Settings. Game texts come from the official clients; the Japanese, Korean and Traditional Chinese interface strings are machine translations (corrections welcome: [docs/I18N.md](docs/I18N.md)). Act3 / 规程 English game texts: Terra Archive ([terra-archive.net](https://terra-archive.net/)), unofficial translation.
- **Play with friends:** create a co-op room and share the 4-letter key or the `?room=KEY` link. On a LAN, use the address printed at start; otherwise use a virtual-LAN tool, a tunnel or a VPS — see [docs/DEPLOY.md](docs/DEPLOY.md).
- **Interface themes:** 设置 → 界面主题 restyles your own screen only — the built-in look, the two official-themed packs that come with the full bundle, 「全能的」可露希尔 as a separate theme pack, or a third-party `theme.json` pack you import. Format: [docs/THEMES.md](docs/THEMES.md); tutorial: [docs/THEME-GUIDE.md](docs/THEME-GUIDE.md).
- **Help:** a blocked LAN address, a stuck art download, missing extracted art, phone performance and version-data failures are answered in the Chinese [常见问题](#常见问题) section above.
- **Disclaimer:** not affiliated with or endorsed by Hypergryph or Yostar. All Arknights names, art, audio, text and data are © their respective owners and are **not** covered by this project's GPL licence. For study and personal non-commercial use only — no selling, paid distribution, paid servers or monetisation of any kind. Content will be removed on request of the rights holders. Provided "as is", without warranty.
- **License:** code GPL-3.0-or-later ([LICENSE](LICENSE)); game assets excluded.
- **Contributing:** [CONTRIBUTING.md](CONTRIBUTING.md) (an English summary at its end); the code map is [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
