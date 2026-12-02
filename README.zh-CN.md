# AssetBin

> 当前版本：`v0.2.0` · [English](README.md) · [变更记录](CHANGELOG.md)

**面向 AI 视频剪辑与代码视频创作的本地商用素材库与 CLI。**

把视频空镜、图片、名画史料、PBR 纹理、HDRI、SVG 图标、BGM、音效、字体、3D 模型与代码配方统一收进本机 SQLite 库（`~/.assetbin`）。AI Agent 通过内置 Skill + CLI 先查本地库、缺了再按需上网补库，自动计算感知哈希去重并完整保留来源与商用许可留痕；人通过一条 `assetbin web` 打开本地只读预览界面查看与配置。

## 核心特性

- **纯本地、零云端依赖**：所有数据、原文件、缩略图和配置都保存在本机 `~/.assetbin`，无账号、无付费、不上传。
- **内置 12 个商用安全来源（8 个零配置免 Key）**：全链路内置商用许可白名单过滤，默认剔除 NC / ND / SA 风险素材。
- **许可自动留痕**：每条素材记录来源站点、作者、原始页面 URL 与许可协议，进成片有据可查。
- **原生面向 AI Agent**：自带 `skills/assetbin` Skill（一条命令安装到 `~/.claude` / `~/.agents` / `~/.zcode`）与稳定 `--json` 契约，直接返回本地绝对路径。
- **7 大类 × 29 小类分类体系**：覆盖 `video` / `image` / `audio` / `font` / `effect` / `model3d` / `code`，精确筛选不串味。
- **本地只读预览界面**：`assetbin web` 启动本机界面（仅监听 `127.0.0.1`），支持二级小类筛选、视频入出点 FFmpeg 裁剪命令生成、中/英双语与跟随系统/深色/浅色三档主题。

## 工作方式

```text
平时   assetbin search "rain street" --type video --ratio 9:16  →  assetbin fetch <source:id>
剪辑   Agent 读 skill → assetbin find "雨夜街道" --type video --json → 拿本地绝对路径去剪
浏览   assetbin web（打开 http://127.0.0.1:23580 预览本地库与配置 key）
```

## 内置商用素材来源（12 个）

- **8 个免 Key 开箱即用**：`mixkit`（视频/音频）、`openverse`（图片/音频）、`wikimedia`（图片/视频/音频）、`nasa`（公版太空视/图/音）、`iconify`（SVG 图标）、`fontsource`（开源字体）、`polyhaven`（CC0 纹理/HDRI/3D 模型）、`archive`（Internet Archive 公版视/音）。
- **4 个需免费 Key（未配自动跳过）**：`pixabay`（图/视）、`smithsonian`（史密森尼 CC0 馆藏图）、`freesound`（专业音效/环境音）、`pexels`（图/视）。

详细申请入口、配置命令与商用合规避坑清单见 [docs/PROVIDER_KEYS.md](docs/PROVIDER_KEYS.md)。

## 快速开始

> 需要 **Node.js ≥ 20**（纯 Node，无 Bun 依赖）；FFmpeg 为软依赖，装了可自动探测视频元数据与生成帧缩略图。

```sh
git clone https://github.com/niklauslu/AssetBin.git
cd AssetBin
pnpm install
pnpm build

pnpm --filter assetbin dev doctor         # 检查运行环境与来源状态
pnpm --filter assetbin dev skill install  # 安装 Agent Skill
pnpm dev:cli web                          # 打开本地预览界面
```

发布到 npm 后也可直接全局安装：

```sh
npm install -g assetbin
assetbin doctor
assetbin skill install
assetbin web
```

## 开发命令

```sh
pnpm install
pnpm dev:cli web --no-open       # CLI + API + 内嵌界面
pnpm dev:web                     # 前端 Vite 热更新
pnpm typecheck && pnpm test && pnpm lint && pnpm build
pnpm version:bump patch          # 同步升级全仓版本号（patch / minor / major / x.y.z）
```

## 文档

- [需求说明](docs/REQUIREMENTS.md) — 做什么、不做什么、7 大类 × 29 小类定义
- [技术设计](docs/TECHNICAL_DESIGN.md) — 架构、数据模型、Provider 契约、CLI、Skill、Web
- [路线图](docs/ROADMAP.md) — 分阶段计划与版本里程碑
- [API Key 申请清单](docs/PROVIDER_KEYS.md) — 来源申请入口与商用合规避坑表
- [贡献指南](CONTRIBUTING.md) — 本地开发与新增 Provider 规范
- [变更记录](CHANGELOG.md) — 各版本更新说明

## 开源协议

[MIT](LICENSE) © 2026 Lu Cong
