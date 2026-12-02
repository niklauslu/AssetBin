# AssetBin 技术设计

## 1. 总览

```
assetbin
├── cli        命令行（citty），agent 和人共用
├── core       配置、数据库、索引、媒体处理、去重
├── providers  素材来源适配器（搜索 + 取下载地址）
├── server     本地 HTTP API + 内嵌网页（Hono）
├── web        本地预览界面（Vue 3 + Vite），构建产物内嵌进 CLI，只读浏览与预览
└── skills/    SKILL.md，assetbin skill install 安装
```

运行时 **Node.js ≥ 20，完全不用 Bun**；pnpm workspace 管理 cli / core / providers / server / web 五个代码包（`skills/` 是随包分发的资源目录，不是包）。

| 部分   | 选型                                                          |
| ------ | ------------------------------------------------------------- |
| CLI    | citty + consola                                               |
| 服务   | Hono（替代 AssetVault 的 Elysia，Node 兼容是硬要求）          |
| 数据库 | better-sqlite3（同步 API，内置 FTS5）                         |
| 前端   | Vue 3 + Vite + Tailwind（沿用 AssetVault web 的写法）         |
| 媒体   | FFmpeg 软依赖：系统优先，`doctor --install-ffmpeg` 可下载兜底 |
| 图片   | sharp（缩略图 / 灰度 / pHash 像素源）                         |

前端构建产物内嵌进 CLI 包，`assetbin web` 一条命令起服务（沿用 AssetVault 的 embedded-static 方案）。

官网是另一个项目：独立私有仓库 `assetbin-site`（Astro + Tailwind，部署 Cloudflare Pages），对外宣传展示用，不进本仓库。

## 2. 本地目录

```
~/.assetbin/
├── config.json      # 设置与 provider key（明文，仅本机；.gitignore 永远排除）
├── library.db       # SQLite
├── bin/             # doctor 下载的 ffmpeg / ffprobe（可选）
└── media/           # 下载的媒体文件
    ├── image/  video/  audio/  font/  effect/  model3d/
    └── thumb/       # 缩略图 / 波形 / 预览
```

代码与转场配方（`type=code`）是文本，直接存数据库，不落 `media/`。

## 3. 数据模型

```sql
assets (
  id, type, category, title, description,
  path,                    -- 本地绝对路径；code 为 NULL
  content,                 -- code 的正文（文本）
  language,                -- code 的语言：js / css / glsl / ffmpeg
  mime, size, width, height, duration, fps, ratio,
  source, source_id, source_url, author, license, license_url,
  phash, thumb, colors,
  extra,                   -- JSON：字体字重、代码依赖的库与版本等
  created_at, updated_at
)
tags (id, name)
asset_tags (asset_id, tag_id)
collections (id, name)             -- 收藏篮
collection_items (collection_id, asset_id, added_at)
```

- `assets` 上建 FTS5 虚表，只索引单独的 `search_text` 列：写入时把 title / description / tags / content 预处理成空格分隔的 token（中文逐字、英文小写分词），查询词用同一规则处理；原始字段保留原文用于展示。
- 索引：`(type, category)`、`phash`、`source + source_id`。

**分类体系（7 大类 + `category` 二级小类）**：一级 `type` 按媒体形态、预览器与消费方式划分（`video` / `image` / `audio` / `font` / `effect` / `model3d` / `code`）；二级 `category` 按 AI 剪辑与代码视频创作（Lemo-Opuscar / Hyperframes / Remotion）用途划分（见 `ASSET_CATEGORIES`）。`effect` 放现成动效/叠加/调色文件（Lottie JSON、叠加视频、`.cube` LUT），`model3d` 放 `.glb`/`.gltf` 模型，转场写法归 `code / transition`；既有叠加视频又有 ffmpeg 参数的转场存成两条，用标签关联。

## 4. Provider

```ts
abstract class BaseProvider {
  types: AssetType[]                         // 这个来源提供哪些类型
  isConfigured(): boolean                    // 没配 key 就是 false，搜索时自动跳过
  search(q, { type, ratio, duration, ... }): Promise<SearchHit[]>
  resolve(hit): Promise<{ url, license, author, sourceUrl }>
}
```

| Provider                    | 类型              | key    | 状态   |
| --------------------------- | ----------------- | ------ | ------ |
| Pexels                      | image video       | 需要   | 已接入 |
| Pixabay                     | image video       | 需要   | 已接入 |
| Mixkit                      | video audio       | 不需要 | 已接入 |
| Openverse                   | image audio       | 不需要 | 已接入 |
| Wikimedia Commons           | image video audio | 不需要 | 已接入 |
| NASA Library                | video image audio | 不需要 | 已接入 |
| Iconify                     | image（SVG 图标） | 不需要 | 已接入 |
| Fontsource                  | font              | 不需要 | 已接入 |
| Poly Haven                  | image · model3d   | 不需要 | 已接入 |
| Internet Archive            | video audio       | 不需要 | 已接入 |
| Smithsonian Open Access     | image             | 需要   | 已接入 |
| Freesound                   | audio             | 需要   | 已接入 |
| 中文网字计划 / Fluent Emoji | font / image      | 不需要 | 阶段 2 |
| useAnimations               | effect            | 不需要 | 阶段 2 |

Pexels、Pixabay、Mixkit 自 AssetVault 搬改（注：Pixabay 官方 API 不提供音频端点）；Openverse、Wikimedia Commons、NASA、Iconify、Fontsource、Poly Haven、Internet Archive 等新写，统一内置商用许可白名单过滤（剔除 NC / ND / SA）。详尽的 key 申请入口与避坑说明见 [PROVIDER_KEYS.md](PROVIDER_KEYS.md)。

内置（`builtin`）是一个特殊的"来源"：随包发布的转场做法和代码示例，首次运行时写入数据库。

## 5. CLI

```
assetbin web [--port 23580] [--no-open]       打开网页界面
assetbin find <关键词> [--type] [--category] [--ratio] [--dur] [--tag] [--json]
assetbin get <id> [--out <dir>]               取文件：打印路径，或复制到指定目录
assetbin search <关键词> [--type] [--source] [--json]
assetbin fetch <source:id> [--collection]      下载入库
assetbin add <文件或目录> [--type] [--tag]      收入本地已有的素材 / 代码文件
assetbin save-code [--type code|transition] [--stdin]   存一段代码或转场做法
assetbin info <id>
assetbin collection list|create|add|remove
assetbin tag list|add|remove
assetbin dedup
assetbin config list|set <key> <value>        配置 API key
assetbin doctor [--install-ffmpeg]           检查 Node / ffmpeg / key / 数据库，可代为下载 ffmpeg
assetbin skill install|uninstall
```

约定：

- 人看的输出是中文表格；`--json` 给 agent，字段稳定、带绝对路径。
- 没配 key 的来源在 `search` 结果里标成"未配置"并给配置命令，不是报错。
- `find` 只查本地库，不联网；`search` 只查网上，不动库。

## 6. Skill

`skills/assetbin/SKILL.md`，frontmatter 的 description 写清触发场景：用户要给视频找素材 / BGM / 字体 / 转场 / 动画代码时使用。正文是一张流程：

```
1. assetbin doctor
     └─ 缺 key → 告诉用户执行 assetbin config set pexels.api_key <key>，等用户给，不要自己编
2. assetbin find "<中文或英文关键词>" --type <t> --json
     └─ 命中 → assetbin get <id> → 拿路径去用
3. 没命中 → assetbin search（多个来源、中英文各试一次）
     └─ 挑合适的 → assetbin fetch → 回到第 2 步
4. 用进成片：视频/音频给 ffmpeg 命令片段；字体给出 @font-face 写法；
   代码示例直接引用并注明依赖；Lottie 给 lottie-web 用法
5. 写了一段好用的动画/转场代码 → assetbin save-code 存回库
```

另外写明：每类素材怎么选（比例、时长、留出余量）、许可字段的含义、`--json` 字段说明。安装到 `~/.claude/skills`、`~/.agents/skills`、`~/.zcode/skills` 等，由 `assetbin skill install` 检测存在的目录。

## 7. 本地预览界面（web 包）

**只读**：浏览与预览，不做收集动作（搜索 / 下载 / 收藏篮归 CLI）。三个页面：

| 页面 | 内容                                                                                        |
| ---- | ------------------------------------------------------------------------------------------- |
| 库   | 按类型分栏的网格；筛选（类型、小类、比例、时长、来源、标签）；关键词搜索；点击进详情        |
| 详情 | 图片/视频/音频预览；字体试打；Lottie 播放；代码高亮 + 一键复制 + 依赖说明；来源与许可       |
| 设置 | 外观与语言（主题 / 多语言）；各来源 key 的配置状态与更换；doctor 检查结果；库目录；版本信息 |

体验约定：

- **多语言**：内置简体中文与 English，首次打开自动按浏览器语言识别，支持侧栏快捷切换与设置页切换，持久化到 `localStorage` 并同步 `<html lang>`。
- **明暗主题**：支持跟随系统 / 深色 / 浅色三档，基于 CSS 自定义属性语义 token 与首屏内联脚本实现无闪烁切换。
- **视频裁剪**：视频/音频详情支持打入点/出点并复制 ffmpeg 裁剪命令——这是"库里的长素材截一段用"的入口。

## 8. API

本地 HTTP，前缀 `/api/v1`，只服务预览界面：`/assets`、`/assets/:id`、`/doctor`（含 `version`）、`/config`。仅监听 `127.0.0.1`。CLI 不走这层（直接调 core）。

## 9. 媒体处理

- **FFmpeg 是软依赖**：系统装了优先用（PATH 或 `config` 指定路径）；没装时 `find` / `search` / `fetch` / `save-code` 等核心流程照常，缩略图、时长、波形、视频 pHash 降级（去重退化为文件 sha256）。`doctor` 给安装指引，`--install-ffmpeg` 把静态二进制下载到 `~/.assetbin/bin`。
- ffprobe 取元数据；ffmpeg 生成缩略图（视频取中间帧）、波形图（音频）。
- 感知哈希：sharp 取灰度后自实现 8×8 DCT 64-bit pHash（不引第三方 hash 库）；图片直接算，视频抽中间帧再算；音频按文件 sha256。
- 字体：fontkit 解析名称与字重，sharp 生成试打预览图。

## 10. 发布与开源

- `npm install -g assetbin`（engines: node ≥ 20），不做独立二进制。
- 仓库不含任何媒体文件和 key；`.assetbin/`、`media/` 入 `.gitignore`。
- **官网**：独立私有仓库 `assetbin-site`（Astro + Tailwind），Cloudflare Pages 连 Git 自动部署、绑定自有域名。内容：是什么、怎么装、怎么配 key、各类型素材效果展示（与内置代码示例集同源）。不进本仓库、不参与 npm 发布。
- MIT LICENSE；README 中英双语；CONTRIBUTING 说明如何加 provider、如何贡献内置代码示例。
- **版本号管理**：遵循 SemVer；运行时唯一数据源为 `@assetbin/core` 导出的 `APP_VERSION`（CLI `--version`、`/api/v1/doctor` 与 Web 设置页共用），由 `pnpm version:bump <patch|minor|major|x.y.z>` 同步更新根与全部子包 `package.json` 及 `version.ts`，单元测试校验一致性；发版同步更新 `CHANGELOG.md` 并打 `vX.Y.Z` tag。
- CI：typecheck + test + 构建。
