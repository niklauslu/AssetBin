---
name: assetbin
description: >-
  用户要给视频 / 动画 / 网页找素材时使用：实拍空镜、图片、BGM、音效、字体、Lottie 与叠加特效、
  转场写法、动画代码示例；或想复用以前收集过的素材、管理本地素材库；或提到 assetbin。
  即使用户没说「素材库」三个字也要用——先查本地库，缺了再上网补库，来源与许可自动留痕。
---

# AssetBin · AI 剪辑素材库

本地素材库，数据在 `~/.assetbin/`。两条铁律：

- **先查库，再上网。** `find` 只查本地（不联网），`search` 只搜网络（不动库）。库里有合适的就用库里的，不重复下载。
- **许可留痕。** 每条素材都带来源、作者、许可字段。向用户交付素材时必须带上许可（一句话即可），删除许可等于埋法律风险。

## 分类速查（面向 AI 剪辑 & 代码视频创作）

7 个一级大类（`--type`）+ 二级小类（`--category`），查库/上网都可精确指定，避免串味：

- `video`：`broll`（空镜）/ `archive`（档案太空）/ `overlay`（漏光颗粒叠加）/ `background`
- `image`：`photo`（摄影）/ `artwork`（名画史料）/ `texture`（纸纹布纹 PBR）/ `hdri`（环境光）/ `icon`（SVG 图标）/ `sticker`（贴纸）
- `audio`：`bgm`（配乐）/ `sfx`（转场/UI 音效）/ `ambience`（环境音）
- `font`：`sans` / `serif` / `mono` / `display` / `handwriting`
- `effect`：`lottie` / `overlay` / `lut`（调色 `.cube`）
- `model3d`：`prop` / `scene` / `tech` / `character`（`.glb` / `.gltf`，适合 Three.js / Hyperframes / 拆解镜头）
- `code`：`transition`（转场写法）/ `motion`（动效）/ `shader`（GLSL）/ `ffmpeg`（命令配方）/ `template`

## 流程

1. **`assetbin doctor`** — 确认环境。
   - 缺 key → 让用户执行 `assetbin config set providers.<来源>.apiKey <key>`，**等用户给 key，不要自己编造**。
   - 没配 key 的来源在 `search` 里自动跳过并在结果里标注，这不是错误，不要中断流程。
   - 某来源官方停发、拿不到 key → 换其它来源；用户从站点手工下载的素材用 `assetbin add <文件> --source <来源> --license <许可> --author <作者> --source-url <原页>` 入库，别让它默认记成「自有素材」。
2. **`assetbin find "<关键词>" --type video --category broll --json`** — 查本地库。
   - 中英文各试一次（库里两种命名都有）。命中 → `assetbin get <id>` 拿本地绝对路径，直接进 ffmpeg / 代码。
3. **没命中 → `assetbin search "<关键词>" --type video --json`** — 上网搜（可加 `--category` / `--ratio 9:16`）。
   - 多来源并列返回；挑合适的 → `assetbin fetch <source:id>` 下载入库 → 回到第 2 步确认。
   - 连续两次 search 都没结果时告诉用户实情，不要硬凑。
4. **用进成片** — 每类素材怎么选、许可字段含义、ffmpeg / @font-face / lottie-web 用法，见 [references/usage.md](references/usage.md)。
5. **写了段好用的动画 / 转场代码 → `assetbin save-code`** 存回库。下次 `find` 直接命中，这是库越用越好用的方式。

## 命令速查与 `--json` 字段

见 [references/cli.md](references/cli.md)。要点：所有查询命令加 `--json` 供程序读取；`path` 字段已是绝对路径，直接引用，不要拼接。

## 输出纪律

- 向用户报告取用的素材时，一行带齐：本地路径 + 来源 + 许可。例：
  `已取用 ~/.assetbin/media/video/rain-street-neon.mp4（Pexels，Pexels License，可商用）`
- `--json` 的输出是给命令用的，不要改写字段再传给下一条命令。
