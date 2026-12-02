# Changelog

本文件记录 AssetBin 的重要版本变更，遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/) 与 [语义化版本（SemVer）](https://semver.org/lang/zh-CN/)。

## [Unreleased]

### Added

- **新增 2 个需免费 Key 的高质量商用素材源（全仓共 12 个已接入来源）**：
  - `smithsonian`（Smithsonian Open Access，1100 万+ 馆藏高清图，强制 `media_usage:CC0` + 本地二次校验，自动归类 `artwork` / `photo`，支持 `--ratio` 方向过滤）
  - `freesound`（Freesound APIv2，74 万+ 专业音效/环境音，强制 `CC0 / Attribution` 过滤剔除 NC，支持 `--dur` 原生时长过滤，附带波形缩略图与高清 MP3 直下）
- `assetbin add` 新增 `--source` / `--license` / `--author` / `--source-url` 参数：手工从站点下载的素材（如 Pexels，官方 License 允许下载且免署名）入库时能正确留痕来源、作者、许可与原始页面，不再一律记成「自有素材」。

### Fixed

- `Pixabay` Provider：官方视频接口不认 `orientation` 参数，`--ratio 9:16` / `16:9` 会静默返回横屏片。改为按实际尺寸本地兜底过滤，竖屏检索不再混入横屏素材。
- `biome.jsonc` & `skills/assetbin/SKILL.md`：排除 `**/SKILL.md` 的 Biome Markdown 格式化，避免破坏 YAML frontmatter 缩进，并修复 `SKILL.md` 既有 frontmatter 缩进。
- `docs/PROVIDER_KEYS.md`：标注 Pexels 新 API key 签发已被官方全局暂停（`/api/key/` 页面提示无法申请，登录账号也拿不到），并补记 Pixabay 登录方式，不再按「注册即得」指引申请。

### Planned

- 阶段 2 剩余项：音频波形预览、中文网字计划 + 字体试打预览、useAnimations / Fluent Emoji + Lottie 预览（已明确放弃 LottieFiles 与 Poly Pizza）。
- 阶段 3：`save-code` 与内置转场 / 动效 / Shader / FFmpeg 配方精选集。

## [0.2.0] - 2026-12-01

面向 AI 视频剪辑与代码视频创作（Lemo-Opuscar / Hyperframes / Remotion / Three.js）的素材来源与分类体系升级。

### Added

- **7 个免 Key 商用素材来源（共 8 个零配置可用）**：
  - `openverse`（图片 + 音频，强制 `license=cc0,pdm,by`，图片支持 `9:16` / `16:9` / `1:1`）
  - `wikimedia`（图片 + 视频 + 音频，严格过滤 NC / ND / SA / 版权图）
  - `nasa`（公版太空/地球视频 + 图片 + 音频）
  - `iconify`（30 万+ 开源 SVG 图标，SPDX 商用白名单过滤）
  - `fontsource`（覆盖全套 Google Fonts 与开源字体，优先下载 `.ttf`）
  - `polyhaven`（全 CC0 2K 纹理贴图、HDRI 环境光与 **3D 模型**）
  - `archive`（Internet Archive 公版 / CC0 影像与音频）
- **分类体系升级（7 大类 + 二级 `category`）**：
  - 新增 `model3d` 一级大类（`prop` / `scene` / `tech` / `character`），支持 `.glb` / `.gltf` 落盘与检索；原 `transition` 文本写法归入 `code` 的 `transition` 小类。
  - 正式启用 `category` 二级小类：10 个 Provider 自动写入准确小类；CLI `find` / `search` / `add`、Server `/api/v1/assets` 均支持 `--category` 过滤；Web 库页新增按大类展开的二级小类筛选条。
- **媒体入库增强**：`ingest` 支持 SVG 原文件保留 + sharp 缩略图、TTF/WOFF2/GLB/GLTF/CUBE 落盘、无 ffprobe 音频落盘与合规 `User-Agent`；`cli add` 补充 `.svg` / `.glb` / `.gltf` / `.cube` 自动识别；`cli search` 补充 `--ratio` 与 `--category`。
- **完整 Key 申请清单**：更新 `docs/PROVIDER_KEYS.md`，整理需 Key 来源申请入口、8 个免 Key 源总览及商用合规避坑清单（明确排除 Unsplash API / Pixabay 音频 / Jamendo API / OpenMoji / BBC SFX）。

### Changed

- 修正 `Pixabay` Provider 的支持类型为 `image` · `video`（官方 API 不提供音频端点）。
- Web 设置页改为动态展示各来源支持类型与免 Key / 待配 Key 状态。

## [0.1.0] - 2026-12-01

阶段 0 与阶段 1 首个可用基线版本（纯 Node.js ≥ 20，无 Bun 依赖）。

### Added

- **工程骨架（阶段 0）**：pnpm workspace 五包结构（`core` / `providers` / `server` / `web` / `cli`）、SQLite + FTS5 中文分词迁移、FFmpeg 软依赖封装、sharp 缩略图与 8×8 DCT 64-bit pHash、`config` / `doctor`。
- **图片与视频来源（阶段 1a）**：接入 Pexels、Pixabay、Mixkit（免 key）三个 provider；未配 key 的来源自动跳过并提示配置命令。
- **本地查询与整理闭环（阶段 1b/1c）**：CLI 13 条子命令（`web` / `doctor` / `config` / `search` / `fetch` / `find` / `get` / `info` / `add` / `dedup` / `tag` / `collection` / `skill`），稳定 `--json` 契约输出绝对路径与许可留痕。
- **Agent Skill**：`skills/assetbin/`（`SKILL.md` + `references/cli.md` + `references/usage.md`）与 `assetbin skill install|uninstall`。
- **本地预览界面（阶段 1d）**：`assetbin web` 启动 Hono 本地服务与内嵌 Vue 3 只读预览界面（库 / 详情 / 设置），含视频入出点 FFmpeg 裁剪命令生成、**中/英多语言**（自动识别 + 手动切换）与**明暗主题**（跟随系统 / 深色 / 浅色，无闪烁）。
- **版本号管理**：`@assetbin/core` 导出单一 `APP_VERSION`（CLI `--version`、`/api/v1/doctor` 与 Web 设置页共用），提供 `pnpm version:bump <patch|minor|major|x.y.z>` 一键同步全仓版本号与一致性测试。
