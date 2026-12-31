<div align="center">

[English](./README.en.md) | **简体中文**

# Lynch Match · 红房间连连看

**一座受大卫·林奇电影美学启发的离线益智与推理合集**  
*A David Lynch-inspired Red Room puzzle & character game suite — playable offline on Web, Desktop, Mobile & Android TV.*

[![Play Now](https://img.shields.io/badge/▶_Play_Now-lynch--match.netlify.app-b91c1c?style=for-the-badge)](https://lynch-match.netlify.app)
[![Releases](https://img.shields.io/github/v/release/BrainEno/lynch-match?style=for-the-badge&color=1f2937&label=Desktop%20Release)](https://github.com/BrainEno/lynch-match/releases/latest)
[![Platform](https://img.shields.io/badge/Platform-Web_PWA_|_macOS_|_Win_|_Linux_|_Mobile_|_Android_TV-111827?style=for-the-badge)](#离线使用)

[![React 19](https://img.shields.io/badge/React-19-20232a?style=flat-square&logo=react)](https://react.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Tauri 2](https://img.shields.io/badge/Tauri-2-ffc131?style=flat-square&logo=tauri&logoColor=black)](https://tauri.app)
[![Tests](https://img.shields.io/badge/Vitest-224_Tests_Passing-15803d?style=flat-square&logo=vitest&logoColor=white)](#测试)

<br />

<a href="https://lynch-match.netlify.app">
  <img src="docs/media/hero-menu.png" alt="红房间连连看主界面 · The Red Room Link" width="900" />
</a>

**🌐 [立即在线试玩（支持 PWA 离线安装）](https://lynch-match.netlify.app)** · **📦 [下载多平台安装包 (桌面端 / 手机端 / Android TV)](https://github.com/BrainEno/lynch-match/releases/latest)**

</div>

---

## 实机演示 · Gameplay Preview

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/media/demo-link.gif" alt="连连看策略对局演示" width="100%" /><br />
      <b>红房间连连看</b><br />
      <sub>50 关 · 因果连锁 · 清醒梦时刻 · 既视感预览</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/demo-gallery.gif" alt="典藏动态角色收藏馆演示" width="100%" /><br />
      <b>收藏馆 · 43 位典藏动态角色</b><br />
      <sub>◆ 梦境票解锁雪碧图 · 设为同行者触发宇宙天赋</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/media/demo-modes.gif" alt="档案指认、翻牌与一桩命案演示" width="100%" /><br />
      <b>指认 · 翻牌 · 一桩命案</b><br />
      <sub>四大模式共用梦境票与四重梦境每日挑战</sub>
    </td>
  </tr>
</table>

---

## 核心特色 · Highlights

- **策略连连看（50 关 · 13 种棋盘）**：每盘棋均通过构造解保证可清空；除重力、红幕、立柱、分身换位、停电外，引入**因果连锁**（消除新打通通路）、**清醒梦时刻**（满充能停表 + 允许 3 拐弯破局）、**既视感预览**（选中即预览滑落与揭幕）、可选风险倍率**梦境契约**，以及第 10 / 20 / 30 / 40 / 50 关的**里程碑 Boss 规则**（红幕封印与分身伪装）。
- **红房间同行者 & 43 位典藏动态角色**：四个模式统一产出 **◆ 梦境票**，可在收藏馆解锁 136 位林奇宇宙角色中的 **43 位逐帧动态雪碧图**与稀有角色专属皮肤，并携其作为**红房间同行者**（局内右下角桌宠陪伴）进入主线关卡，激活 10 种宇宙专属被动天赋（如*库珀的录音机*、*蓝色钥匙*、*蛇皮夹克*等）。
- **四大模式深度融合**：
  - **一桩命案（推理）**：每轮三张同作品档案 + 线索，新增**胶片暗房滤镜**（防看图直选）、**排除线索**与**笃定 ×2** 押注。
  - **红房间翻牌（记忆）**：7 种牌桌（4×3 至 6×6），新增**不可靠的记忆 ×1.5**（红幕暗换位置）与**瞬时微光**开局快闪预览。
  - **档案指认（测验）**：经典、闪电、深渊、**静默俱乐部**（全程盲猜）、马拉松 5 种模式，支持**孤注一掷 ×2**、**排查 1 项**与赛后**错题复盘**。
  - **今日梦境（四重每日挑战）**：全员同日同种子，四模式全清解锁金框「四重梦境」，可在**梦境日志**回溯任意历史日期并生成 1080×1350 战绩卡。
- **移动端全屏竖屏转置**：手机竖屏下自动将宽棋盘（如 14×8）几何转置为竖屏铺满（8×14），卡片点击面积提升约 50%–65% 而不降低难度；搭配单行紧凑 HUD、防误触底部选中预览胶囊，并支持一键切回横屏。
- **Android TV 电视专版（与手机端独立分包）**：面向 1080p 电视大屏与遥控器深度优化，支持方向键极速棋盘导航、左右键直调音量滑块、防裁切首页与设置弹窗、一键退出游戏、轻量暖回声音频管线（解决老电视 WebView 无声）、电视端专属更充裕的关卡倒计时与红房间桌面 Banner 图标。
- **零依赖全平台离线**：Web PWA（单文件打包 + Service Worker）、Tauri 2 桌面端（Windows / macOS / Linux）、移动端（Android 手机端 / iOS 侧载）与 **Android TV 电视专版**；字体、肖像与 Web Audio 实时合成配乐全部内嵌，断网即玩。

---

## 目录

1. [实机演示](#实机演示--gameplay-preview)
2. [玩法](#玩法)
3. [道具与结转](#道具与结转)
4. [关卡与机制](#关卡与机制)
5. [本地运行（网页端）](#本地运行网页端)
6. [开发环境与调试脚本](#开发环境与调试脚本)
7. [离线使用](#离线使用)
8. [桌面端（Tauri）](#桌面端tauri)
9. [移动端（Android 手机端 / iOS）](#移动端android--ios)
10. [电视端（Android TV 专版）](#电视端android-tv-专版)
11. [测试](#测试)
12. [项目结构](#项目结构)
13. [技术栈](#技术栈)

---

## 玩法

- **连接**：点击两张相同的角色卡片进行配对。常规连线最多拐**两次弯**，路径不能穿过其他牌、立柱或未揭开的红幕。
- **因果连锁 & 清醒梦时刻**：若你消除的是一对因上一步清障、重力滑落或红幕揭开而**刚刚打通**的牌，会触发 **⚡ 因果连锁**（额外回时与加分并充能）；充能满 3 格（携带穆赫兰道同行者仅需 2 格）进入 **✦ 清醒梦时刻**（倒计时静止 6 秒，且连线放宽至 **3 拐弯**）。
- **既视感预览**：选中一张牌时，棋盘会即时标出消除后即将揭开的红幕与即将滑落的牌位，方便提前规划因果链。
- **梦境契约 & 红房间同行者**：主线开局前可自由勾选「无人指引 / 不可回头 / 时间裂缝 / 静默俱乐部 / 逆重力」换取更高分数与 `◆ 梦境票` 倍率，也可携带已解锁的典藏动态角色激活宇宙专属被动天赋（每日挑战禁用契约与同行者以保证公平）。
- **限时与回补**：每次成功配对会回补时间，连击（间隔 6 秒内连续配对，上限 ×8）越高回补越多，后段关卡回补上限收紧。
- **错误连接扣时**：点击两张相同角色、但无法连通的牌，会扣除 **1 秒** 并打断连击。点击不同角色只会切换选中，不扣时。
- **星级**：通关时剩余时间占比越高，星级越高（≥40% 三星，≥15% 二星，其余一星）。
- **无路可走**：若棋盘上已没有可连的牌，游戏会自动洗牌。洗牌只重新分配角色类型，不会打乱你已经看到的牌位。
- **暂停**：按 `Esc` 或点击 ❚❚ 暂停；切换到其他标签页会自动暂停。

**操作小贴士**：桌面端悬停卡片可在底部查看角色名称，手机竖屏选中牌后会显示防误触预览胶囊。棋盘按设备首帧自适应后自动锁定尺寸（彻底消除消除/连击/弹层时的棋盘抖动），在设置中可切换主题、背景音乐与音量，并单独控制**画面**：

- **电视滤镜**：扫描线 + 胶片颗粒，默认关闭；喜欢老电视质感可以打开，觉得条纹晃眼就保持关闭。
- **屏幕安全区**：默认开启，自动避开 iPhone 刘海、灵动岛与底部小白条（`viewport-fit=cover` + `env(safe-area-inset-*)`）。
- **降低动态效果**：关闭漂浮、闪烁等动画；系统开启「减弱动态效果」时也会自动生效。

设置里还有**存档工具**：可以把进度导出成一份 JSON（换手机、清缓存前留底），也可以从文件导入并覆盖当前进度。导出文件不含任何账号信息，全部在本地完成。首次进入游戏会自动弹一次玩法说明，之后可以从主菜单的「玩法」再次打开。

## 道具与结转

每关开始时拥有提示、洗牌、咖啡三种道具（数量因关卡而异）。

| 道具 | 效果 |
| --- | --- |
| 提示 | 高亮一对**走完之后棋盘仍然可解**的牌。若找不到，则选择走完后剩余可连对数最多的一对。 |
| 洗牌 | 重新分配所有牌的角色类型（位置与红幕状态不变），新的棋盘保证可解。 |
| 咖啡 | 时间 +20 秒。 |

**道具结转**：通关后，剩余道具会结转到下一关（每种最多结转 2 件），下一关开局自动带入。失败时不会消耗结转库。

## 关卡与机制

**所有棋盘都保证可以清空。** 生成棋盘时，游戏会在排布牌位的同时构造一条完整的消除序列，再据此为每一对分配角色。因此你不会遇到“只能靠洗牌才能解开”的死局。

关卡说明中会标注机制标签：

| 机制 | 说明 |
| --- | --- |
| 重力 ↓ ↑ ← → | 消除后其余牌向某个方向坠落 |
| 左右 / 上下合拢 | 两侧（或上下）的牌向中线聚拢 |
| 红幕迷雾 | 被红幕遮住的牌，需要相邻格子空出来才会现身 |
| 立柱 | 不可通行、不可消除的障碍物 |
| 分身换位 | 每隔一段时间，两张不同角色的牌会互换位置（换位前会有闪烁预警） |
| 突然停电 | 周期性地熄灯，短暂隐藏所有牌的画面 |

**跨宇宙客串**：有些关卡的主题宇宙角色不足以铺满棋盘，于是会加入其他宇宙的角色。这些关卡在介绍面板和关卡选择页会标注“跨宇宙客串”，并列出实际出现的宇宙。

### 关卡一览

| 关 | 名称 | 尺寸 | 主要机制 |
| --- | --- | --- | --- |
| 1 | 双峰镇的清晨 | 6×4 | 热身 |
| 2 | 猫头鹰洞穴 | 8×5 | — |
| 3 | 红房间 | 8×6 | 重力 ↓ |
| 4 | 蓝丝绒 | 9×7 | 菱形 |
| 5 | 公路尽头 | 10×6 | 重力 ←（含客串） |
| 6 | 沉默俱乐部 | 10×7 | 回字形（含客串） |
| 7 | 天堂里一切都好 | 10×6 | 重力 ↑（含客串） |
| 8 | 松林迷雾 | 10×6 | 红幕 |
| 9 | 我心狂野 | 11×7 | 十字 + 左右合拢 |
| 10 | 象人 | 10×7 | 立柱 + 重力 ↓（含客串） |
| 11 | 沙丘 | 11×7 | 沙漏 + 上下合拢（含客串） |
| 12 | 停电 | 10×6 | 突然停电 |
| 13 | 分身 | 10×7 | 分身换位 |
| 14 | 内陆帝国 | 11×7 | 窗洞 + 重力 →（含客串） |
| 15 | 穆赫兰道 | 12×7 | 红幕 + 重力 ↓（含客串） |
| 16 | 黑暗之屋 | 12×7 | 双岛 + 左右合拢 + 分身换位 |
| 17 | 与火同行 | 12×8 | 立柱 + 重力 ← |
| 18 | 工业交响曲 | 12×8 | 边框 + 停电 + 重力 ↓（含客串） |
| 19 | 第八章 | 12×8 | 红幕 + 立柱 + 上下合拢（全角色池） |
| 20 | 红幕之后 | 13×8 | 阶梯 + 重力 ↑ + 分身 + 停电 |
| 21 | 朱迪 | 13×8 | 红幕 + 立柱 + 左右合拢 |
| 22 | 梦中之梦 | 14×8 | 窗洞 + 分身 + 停电 + 重力 ↓ |
| 23 | 无尽的循环 | 14×8 | 菱形 + 红幕 + 立柱 + 分身 + 重力 ← |
| 24 | 现在是什么年份？ | 14×8 | 所有机制同时生效 |
| 25 | 蓝色的回声 | 11×7 | 菱形 + 红幕 + 上下合拢 |
| 26 | 午夜之后 | 13×8 | 窗洞 + 立柱 + 停电 + 重力 ← |
| 27 | 最后一杯好咖啡 | 14×8 | 边框 + 红幕 + 分身 + 停电 + 重力 ↑ |
| 28 | 兔子 | 12×7 | 阶梯 + 红幕 + 换位 + 重力 → |
| 29 | 字母表 | 13×8 | 双岛 + 立柱 + 重力 ↓（含客串） |
| 30 | 祖母 | 14×8 | 菱形 + 红幕 + 立柱 + 停电 + 换位 + 重力 ↑（终章，咖啡更充足） |
| 31 | 蓝钥匙 | 12×7 | 窗洞 + 红幕 + 重力 → |
| 32 | 吉迪主星 | 12×7 | 立柱 + 左右合拢 |
| 33 | 加油站之夜 | 12×7 | 停电 + 重力 ↓ |
| 34 | 斯诺夸尔米 | 13×8 | 边框 + 上下合拢 + 分身换位 |
| 35 | 兔子洞 | 13×8 | 阶梯 + 红幕 + 重力 ↓ |
| 36 | 黛安的客厅 | 13×8 | 双岛 |
| 37 | 沙尘暴 | 13×8 | 菱形 + 分身换位 + 重力 ← |
| 38 | 象人归来 | 13×8 | 立柱 + 停电 + 重力 ↓ |
| 39 | 红幕之前 | 14×8 | 沙漏 + 红幕 + 分身换位 + 左右合拢 |
| 40 | 第 430 号房间 | 14×8 | 边框 + 红幕 + 立柱 + 分身 + 停电 + 上下合拢 |
| 41 | 双翼 | 13×8 | 双翼 + 左右合拢 |
| 42 | 回旋 | 12×7 | 回旋 + 红幕 + 重力 ← |
| 43 | 金字塔 | 12×8 | 金字塔 + 重力 ↓ + 分身换位（含客串） |
| 44 | 拱门 | 12×8 | 拱门 + 停电 + 上下合拢（含客串） |
| 45 | 两盏灯之间 | 13×8 | 双翼 + 红幕 + 停电 + 左右合拢 |
| 46 | 回旋走廊 | 12×7 | 回旋 + 红幕 + 分身换位 |
| 47 | 金字塔之下 | 12×7 | 金字塔 + 上下合拢 + 停电 |
| 48 | 拱门之夜 | 11×7 | 拱门 + 红幕 + 分身换位 + 重力 ↓（含客串） |
| 49 | 双翼收拢 | 14×8 | 双翼 + 上下合拢 + 分身换位 |
| 50 | 最后的螺旋 | 14×8 | 回旋 + 红幕 + 分身 + 停电 + 重力 ↑（终章） |

> 第 25–27 关为后期追加，第 28–30 关为后日谈，第 31–40 关为第三辑（沿穆赫兰道 / 蓝丝绒 / 沙丘 / 橡皮头 / 象人 / 内陆帝国等作品线延展），第 41–50 关为第四辑（新增双翼 / 金字塔 / 拱门 / 回旋四种棋盘形状）。所有追加关卡都不改变已有的编号，老存档的进度不受影响；每日连连看也固定只从最初 40 关里抽题，所以更新后同一天的「今日梦境」棋盘不会变。

棋盘形状共 13 种：矩形、菱形、回字、十字、沙漏、窗洞、双岛、阶梯、边框、**双翼**、**金字塔**、**拱门**、**回旋**。

---

## 本地运行（网页端）

需要 Node.js 22 或更新版本。

```bash
npm ci
npm run dev        # 开发服务器，默认 http://localhost:5173
```

生产构建与预览：

```bash
npm run build      # 输出到 dist/（单个 index.html + sw.js + 图标）
npm run preview    # 在 http://localhost:4173 预览生产构建（会启用离线缓存）
```

其他脚本：

| 命令 | 说明 |
| --- | --- |
| `npm test` | 运行单元测试（求解器、构造解、洗牌、提示、道具结转、关卡等） |
| `npm run typecheck` | TypeScript 类型检查 |
| `npm run icon` | 重新生成应用图标 `public/icon-512.png`（由 `scripts/make-icon.mjs` 绘制） |

## 开发环境与调试脚本

仓库里有两套**互补**的脚本，`npm run doctor` / `npm run setup` 已经统一到 Node 实现（跨平台、Windows 上能自动安装），其余日常命令沿用 shell 脚本：

| 你想要的 | 用什么 | 特点 |
| --- | --- | --- |
| 体检、一键装环境 | `npm run doctor` / `npm run setup`（Node 实现） | Windows 上**真的会装**（winget / rustup / sdkmanager）；有安卓模拟器一键启动 |
| 日常调试、构建、清理 | `npm run dev:web` / `npm run check` / `npm run build:apk` / `npm run clean`（shell 实现） | 细分入口，产物统一输出到 `release/` |

第一次在这台电脑上开发：

```bash
npm ci
npm run doctor          # 逐项检查 Node / Rust / WebView2 / JDK / Android SDK…，缺什么给什么命令
```

Windows 上可以让它**自动装齐**（Node、Rust、MSVC、WebView2；再装安卓那一套）：

```bash
npm run setup              # 桌面端环境
npm run setup:android      # 加上 JDK / SDK / NDK / 系统镜像 / AVD（约 4-5 GB）
```

安装脚本会先检测再安装、可重复运行，中途失败重跑会从断点继续。macOS / Linux 上 `npm run setup` 只打印对应命令，不擅自改动系统。

### 命令一览

| 命令 | 作用 |
| --- | --- |
| `npm run doctor [web\|desktop\|android\|ios\|all]` | 环境体检；`npm run doctor:android` 只看安卓 |
| `npm run setup` / `npm run setup:android` | 准备环境（Windows 自动安装，其它平台给命令） |
| `npm run dev:web` / `npm run dev:web:prod` | 网页端调试 / 生产构建预览（验证离线） |
| `npm run desktop:dev` / `npm run desktop:build` | 桌面端调试 / 打包 |
| `npm run android:emulator` / `npm run android:dev` | **启动安卓模拟器 / 装进模拟器调试** |
| `npm run build:apk` / `npm run install:apk` | 构建调试 APK / 构建并安装到手机 |
| `npm run dev:ios` / `npm run build:ios` | iOS 调试 / 编译检查（仅 macOS） |
| `npm run check` | 提交前一键检查（类型检查、单测、构建、shellcheck、cargo check） |
| `npm run clean` | 清理产物与缓存 |
| `npm run lint:scripts` | 校验安装脚本与 Tauri 配置（CI 也会跑） |

> 两个入口的完整说明：[`scripts/README.md`](./scripts/README.md)（shell 脚本）与
> [`docs/DESKTOP.md`](./docs/DESKTOP.md) / [`docs/ANDROID.md`](./docs/ANDROID.md)（环境、打包、模拟器、故障排查）。

### Windows 双击脚本

`scripts/windows/` 里保留了双击即可运行的 `.bat` 脚本，适合不想开终端的人：

| 脚本 | 用途 |
| --- | --- |
| `start-web-dev.bat` | 启动网页开发服务器 |
| `start-desktop-dev.bat` | 启动桌面端开发版（Tauri） |
| `build-desktop-release.bat` | 构建桌面端安装包 |
| `android-emulator-test.bat` | 一键在安卓模拟器上构建 / 安装 / 启动（ADB） |
| `android-web-preview.bat` | 在安卓设备浏览器里快速预览本地开发版（免 Android 构建链） |
| `android-build-install-apk.bat` | 构建调试 APK 并安装到已连接设备 |
| `android-logcat.bat` | 查看安卓日志 |
| `check-env.bat` | 检查本机环境（等价于 `npm run doctor`） |

详细说明见 [`scripts/windows/README.md`](./scripts/windows/README.md)。

## 离线使用

- **网页端**：生产版本会注册 Service Worker（`public/sw.js`）。第一次联网打开后，游戏资源会被缓存到浏览器中，之后即使断网也能正常游玩。在 Chrome / Edge 中可以通过地址栏的“安装”按钮，把它当作独立应用使用。
- 游戏本身不依赖任何外部资源：字体、图片、音乐全部在包内，音乐由 Web Audio 实时合成。
- 存档（进度、星级、收藏、设置、棋盘、道具结转）保存在浏览器的 `localStorage` 中，**不会上传**到任何服务器。在设置中可以“清除存档”。

## 桌面端（Tauri）

桌面端把同一份前端打包进原生窗口，完全离线运行。推送正式版本标签后，Windows / macOS / Linux 安装包会发布在 [GitHub Releases](https://github.com/BrainEno/lynch-match/releases/latest)。macOS 用户可下载 `.dmg` 安装后游玩；首次打开方式见下方说明。

### macOS 下载与首次打开

1. 打开 [最新版本下载页](https://github.com/BrainEno/lynch-match/releases/latest)，下载 `.dmg` 并打开。
2. 文件名含 `aarch64` 的包适用于 Apple Silicon（M 系列）；含 `x86_64` 的包适用于 Intel Mac。将应用拖进「应用程序」文件夹，再从「应用程序」启动。
3. 当前版本未进行 Apple Developer ID 签名与公证。若 Gatekeeper 阻止打开，在 Finder 中对应用点右键（或按住 Control 点击）→「打开」→ 再确认一次。仅从本项目的 GitHub Releases 下载。
4. 游戏离线运行；进度保存在这台 Mac 的本地应用数据中，不会自动同步到其他设备。

GitHub 标签构建会发布公开 Release；Actions 页面手动运行生成的仍是草稿，供维护者验证，不作为公开下载入口。

### 前置条件

- **Rust**（stable ≥ 1.77.2）：<https://rustup.rs>
- **系统依赖**（见 [Tauri 官方文档](https://v2.tauri.app/start/prerequisites/)）：
  - Windows：Microsoft C++ Build Tools + WebView2。**`npm run setup` 会自动装好这两个**。
  - macOS：Xcode Command Line Tools。
  - Linux（Debian/Ubuntu）：`sudo apt install libwebkit2gtk-4.1-dev libappindicator3-dev librsvg2-dev patchelf`

不确定缺什么就跑 `npm run doctor`。完整说明见 [`docs/DESKTOP.md`](./docs/DESKTOP.md)。

### 开发与构建

```bash
npm ci
npm run desktop:dev      # 启动桌面窗口（热更新）
npm run desktop:build    # 生成发行版安装包
```

安装包位于 `src-tauri/target/release/bundle/`（Windows 为 `.msi` / `.exe`，macOS 为 `.dmg` / `.app`，Linux 为 `.deb` / `.AppImage`）。

### 用户电脑需要预装什么？

**什么都不用。** 三个容易担心的点都已经处理：

| 依赖 | 处理方式 |
| --- | --- |
| WebView2（Windows 的浏览器内核） | 安装包内置微软的 WebView2 引导器（`embedBootstrapper`）：用户机器上没有时安装器会**自动装**，有则跳过。完全离线的分发可改成 `offlineInstaller` |
| Visual C++ 运行库 | Tauri 默认静态链接（`staticVCRuntime`），用户无需装 VC++ Redistributable |
| .NET | 只用 NSIS 安装器，不依赖 .NET |

安装包还配置为**当前用户安装**（`currentUser`），普通用户双击即可，不弹 UAC；安装界面跟随系统语言（简体中文 / 英文）。详见 [`docs/DESKTOP.md` §3](./docs/DESKTOP.md)。

### 持续集成打包

仓库提供了 `.github/workflows/desktop.yml`。推送 `v*` 标签（例如 `v1.0.0`）或在 Actions 页面手动运行时，会在 Windows、macOS（Apple Silicon 与 Intel）和 Linux 上构建安装包。推送标签会发布公开 Release 供下载；Actions 手动运行只创建草稿 Release。

### 目录说明

```
src-tauri/
├── Cargo.toml              Rust 依赖（tauri 2）
├── tauri.conf.json         窗口、打包、图标配置（frontendDist 指向 ../dist）
├── capabilities/default.json   权限（仅核心 API，无网络与文件插件）
├── src/lib.rs              共享入口（桌面端与移动端，移动端以 mobile_entry_point 启动）
├── src/main.rs             桌面端可执行文件入口，调用 lib.rs
└── icons/                  由 `npx tauri icon` 从 app-icon.png 生成
```

> 注意：如果只想在网页上玩，不需要安装 Rust，直接使用 `npm run dev` 或 `npm run build` 即可。

---

## 移动端（Android / iOS）

移动端与桌面端共用 `src-tauri/` 工程与同一份前端。本项目**不上架应用商店**，只提供侧载安装的方式，供自己在手机上游玩。

### 手机端的适配

- **全屏竖屏棋盘转置**：竖屏手机上游玩宽棋盘（如 14×8、12×8）时，自动将网格行列转置为竖屏铺满（8×14、8×12），在完全保持相同关卡难度的前提下将单张卡片点击面积放大约 50%–65%，并同步映射视觉重力标签；底部工具栏提供 `⇄ 竖屏 / 横屏` 按钮随时切换。
- **紧凑单行 HUD & 防误触选中胶囊**：竖屏模式下顶部 HUD 与底部工具栏均为单行紧凑布局，释放最大棋盘高度；选中卡片后在底部显示「头像 + 角色名 + 取消」预览胶囊，避免误触。
- **安全区**：使用 `viewport-fit=cover`，界面用 `env(safe-area-inset-*)` 避开刘海、灵动岛与 Home 指示条。
- **视口高度**：使用 `dvh`，Safari 地址栏收起或展开时布局不跳动。
- **触屏角色名**：触屏没有悬停，按下一张牌会短暂显示它的角色名（约 1.8 秒）。鼠标悬停的行为不变。
- **悬停效果**：卡片放大等悬停效果只在支持悬停的设备上启用，避免点击后残留。
- **离线**：移动端内置前端资源，不注册 Service Worker，也不需要网络。存档保存在 WebView 的本地存储中。

### Android：模拟器调试

**Windows 上可以直接启动模拟器，不需要打开 Android Studio**——模拟器就是 SDK 里的 `emulator.exe`。项目把找路径、建 AVD、等开机、选设备这些事包成了两条命令：

```bash
npm run android:setup       # 首次：自动装 JDK / SDK / NDK / 系统镜像 / AVD（也可用 Android Studio 装好后跳过）
npm run android:emulator    # 启动模拟器并等到开机完成
npm run android:dev         # 装进模拟器调试（Rust + 前端都热更新）
```

`npm run android:dev` 在没检测到设备时会自动帮你拉起模拟器、首次自动执行 `tauri android init`，并在缺 Rust / JDK / NDK 时直接说明缺什么。

| 命令 | 作用 |
| --- | --- |
| `npm run android:emulator` | 启动模拟器（`--cold` 冷启动、`--gpu-sw` 软件渲染、`--list` 只看状态） |
| `npm run android:emulator -- --dev` | 启动后直接开始调试 |
| `npm run android:dev` | 调试模式，自动选设备 |
| `npm run android:dev -- <序列号>` | 指定设备（`npm run android:devices` 查看） |
| `npm run android:build -- --debug --apk` | 打调试 APK |

三种启动模拟器的方式（推荐程度递减）：① `npm run android:emulator`；② Android Studio → Device Manager → ▶；③ `%LOCALAPPDATA%\Android\Sdk\emulator\emulator.exe -avd <名字>`。

完整的配置、调试、故障排查见 [`docs/ANDROID.md`](./docs/ANDROID.md)。

### Android：调试版 APK

调试版 APK 使用 Android 调试证书签名，可以直接侧载到手机上（需要在手机设置中允许“安装未知来源应用”）。

前置条件：

- Rust（stable），并添加 Android 目标：`rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android`
- JDK 17+，以及 Android SDK（Platform 34、Build-Tools 34.0.0、Command-line Tools）和 NDK 27
- 环境变量 `ANDROID_HOME`、`NDK_HOME`（Windows 的 `npm run android:setup` 会自动配好）

```bash
npm ci
npx tauri android init                    # 首次生成 src-tauri/gen/android
npm run android:build -- --debug --apk    # 生成调试版 APK
```

APK 位于 `src-tauri/gen/android/app/build/outputs/apk/` 下的 `debug` 目录中。

也可以直接在 GitHub 的 Actions 页面运行 **移动端构建**（`mobile.yml`），在 `lynch-match-debug-apk` 中下载 APK。

### iOS：个人 Apple ID 侧载（7 天有效）

没有 Apple Developer 付费账号时，可以使用**免费的个人 Apple ID**，通过 Xcode 把应用安装到**自己的** iPhone 上。注意：

- 通过免费账号签名的应用**7 天后失效**，到期后需要在 Mac 上重新用 Xcode 安装一次。是否能保留到期前的本地存档，取决于 iOS 的行为，未经验证；建议不要依赖它。
- 免费账号同一台设备上同时侧载的应用数量有限。
- 本项目不做 App Store 或 TestFlight 分发。

前置条件（必须在 **macOS** 上完成，并安装 Xcode）：

- Rust（stable），并添加 iOS 目标：`rustup target add aarch64-apple-ios aarch64-apple-ios-sim`
- CocoaPods：`brew install cocoapods`
- 在 Xcode 的 Settings → Accounts 中登录你的 Apple ID

```bash
npm ci
npx tauri ios init        # 首次生成 src-tauri/gen/apple
npx tauri ios build --open   # 打开 Xcode 工程
```

在 Xcode 中：

1. 选中 App 目标 → **Signing & Capabilities**，勾选 *Automatically manage signing*，Team 选择你的 **Personal Team**。
2. 如果提示 Bundle Identifier 已被占用，把它改成你自己的唯一值（例如 `io.github.你的名字.redroomlink`）。
3. iPhone 上开启**开发者模式**（设置 → 隐私与安全性 → 开发者模式），用数据线连接 Mac 并信任这台电脑。
4. 在顶部选择你的 iPhone 作为运行目标，点击 **Run**。

> 说明：CI 会同步打包未签名真机 `.ipa` 附在 Release 中，请通过 AltStore / SideStore 使用个人 Apple ID 自签安装（7 天续签）。

---

## 电视端（Android TV 专版）

Android TV 专版与手机端**独立分包**（`LynchMatch_<版本>_android-tv.apk`，纯 WebView 轻量容器，约 7 MB，兼容 ARMv7 32 位与 ARM64 64 位电视盒子及智能电视），直接从 [GitHub Releases](https://github.com/BrainEno/lynch-match/releases/latest) 下载并通过 U 盘或 ADB 侧载即可游玩：

- **遥控器原生操作**：方向键 `▲▼◀▶` 在棋盘与菜单间极速移动（按住连续滑动时锁定棋盘内不误跳底栏，单按边缘可进出顶部栏与道具栏）；`OK / 确认` 选牌或触发按钮；`返回` 暂停或返回上一页；设置页选中音量滑块后可直接用 `◀ ▶` 增减音乐与音效音量。
- **1080p 电视大屏适配**：自动关闭高开销特效（胶片颗粒/扫描线/后台预热）、首帧锁定大尺寸卡片、首页与设置弹窗完整展示不裁切，并在首页顶部与菜单底部提供「退出游戏」按钮。
- **电视端专属优化**：采用低 CPU 暖回声音频管线（解决老版 Android TV WebView 跑卷积混响超时无声问题），连连看每关额外提供 `+50%`（最少 `+30 秒`）的遥控器补偿时间，并附带红房间 16:9 桌面 Banner 图标。
- **本地打包 TV APK（Windows）**：在已配置 Android SDK 与 JDK 的环境下运行 `powershell -ExecutionPolicy Bypass -File android-tv/build-tv-apk.ps1` 即可生成。

---

## 测试

```bash
npm test
```

当前共 **29 个测试文件 / 224 项单元测试**，覆盖：

- **构造解与求解器**：全部 50 关与近 30 天每日棋盘的消除序列逐步回放验证，随机抽样盘面无误判死局。
- **策略系统与同行者**：梦境契约倍率、因果连锁判定、清醒梦时刻、既视感预览、Boss 封印、10 宇宙同行者天赋与存档校验。
- **竖屏转置布局**：行列转置双射、视觉重力映射与全屏自适应计算。
- **洗牌、提示与数值**：洗牌保解、智能提示、时间回补上限、道具结转与跨宇宙客串一致性。
- **多模式交互回归**：档案指认、一桩命案、红房间翻牌与梦境日志历史重玩。

## 项目结构

```
src/
├── game.ts          核心规则：寻路、重力、红幕、13 种棋盘形状、构造解生成、可解性求解、洗牌、提示
├── strategy.ts      策略系统：梦境契约、因果连锁、清醒梦时刻、既视感预览、里程碑 Boss 规则
├── boardLayout.ts   移动端竖屏棋盘转置与自适应尺寸计算
├── levels.ts        50 个关卡的配置
├── Game.tsx         对局界面、计时、机制、同行者与契约结算
├── Screens.tsx      标题、关卡选择、收藏馆（含 43 位典藏动态雪碧图与同行者切换）
├── Quiz.tsx         档案指认（5 种模式 + 孤注一掷 / 排查 / 错题复盘）
├── Memory.tsx       红房间翻牌（7 种牌桌 + 不可靠的记忆 / 瞬时微光）
├── Dossier.tsx      一桩命案（暗房滤镜 / 排除线索 / 笃定翻倍）
├── dossier/logic.ts 出题与线索生成逻辑（纯函数，可单测）
├── Journal.tsx      梦境日志：每日月历、个人纪录、最近战绩
├── HowTo.tsx        玩法说明（首次进入自动弹出）
├── ShareCard.tsx    战绩卡预览与保存 / 分享
├── share.ts         用 Canvas 画 1080×1350 战绩卡（不依赖任何截图库）
├── SaveTools.tsx    存档导出 / 导入
├── progress.ts      长期进度与每日记录（纯函数）
├── storage.ts       存档（localStorage，v3 结构 + 迁移）
├── audio.ts         Web Audio 实时合成的配乐与音效
├── art/             角色肖像（SVG）与动态雪碧图渲染组件
├── data/
│   ├── characters.ts  86 位角色与 10 个林奇宇宙数据
│   ├── sprites.ts     43 位典藏动态雪碧图配置
│   ├── economy.ts     ◆ 梦境票跨模式产出与兑换规则
│   └── companions.ts  10 种宇宙专属红房间同行者天赋
├── tvMode.ts        Android TV 专版检测与遥控器方向键导航
├── tv.css           Android TV 1080p 大屏与焦点样式
└── __tests__/       29 个测试文件（224 项单元测试）
public/
├── sw.js            离线缓存（Service Worker）
├── manifest.webmanifest
└── icon-*.png, icon.svg
src-tauri/           桌面端与移动端（Tauri 2）
├── tauri.conf.json          主配置（窗口 / frontendDist / 图标）
├── tauri.windows.conf.json  Windows 安装包：NSIS、当前用户安装、WebView2 自动安装
└── tauri.android.conf.json  安卓覆盖配置
docs/
├── media/           README 演示图与实机循环 GIF
├── DESKTOP.md       桌面端：从零配置、WebView2 策略、打包、故障排查
└── ANDROID.md       安卓：模拟器启动、调试、故障排查、APK
scripts/
├── setup-windows.ps1  Windows 一键安装（Node/Rust/MSVC/WebView2/JDK/SDK/NDK/AVD）
├── setup.mjs          npm run setup / android:setup 的跨平台入口
├── doctor.mjs         环境体检（npm run doctor）
├── android-emulator.mjs  找 SDK / 建 AVD / 启动模拟器 / 等开机
├── android-dev.mjs    tauri android dev 的包装（自动开模拟器、init、选设备）
├── lib/android.mjs    SDK 探测等共享逻辑
├── verify-config.mjs  Tauri 配置与 npm 脚本校验（含自测）
├── lint-ps1.mjs       PowerShell 脚本静态检查（CI 用）
├── make-icon.mjs      图标生成脚本
├── windows/*.bat      Windows 双击脚本
├── doctor.sh / setup.sh / check_all.sh / clean.sh …   日常调试与构建（shell）
└── _common.sh         上面这些脚本共用的函数库
android-tv/            Android TV 电视专版轻量 WebView 工程、Banner 图标与打包脚本
release/               APK 与安装包产物（已加入 .gitignore）
```

## 技术栈

React 19 · TypeScript · Vite 7 · Tailwind CSS 4 · Tauri 2 · Vitest
