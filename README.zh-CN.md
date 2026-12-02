# AssetBin

> **面向 AI 视频剪辑与代码视频创作的本地「免费可商用」素材库与 CLI。**
>
> [English](README.md) · [Agent 使用指南](docs/AGENT.md) · [来源与命令大全](docs/SOURCES.md) · [变更记录](CHANGELOG.md)

![AssetBin 库预览界面](docs/images/library.png)

AssetBin 把本机 `~/.assetbin` 变成一个给 AI Agent 和创作者共用的本地 SQLite 素材箱——聚合全网**免费可商用**素材，覆盖 **7 大类 × 29 小类**（视频、图片、音频、字体、特效、3D 模型、代码配方），内置 **12 个免费可商用来源（8 个零配置免 Key）**，自动完成感知哈希去重、来源与许可留痕，并附带 `assetbin web` 本地只读预览界面。

## 界面预览

<table>
  <tr>
    <td><img src="docs/images/detail.png" alt="素材详情页：视频预览、入出点 FFmpeg 裁剪与许可留痕" /></td>
    <td><img src="docs/images/settings.png" alt="设置页：12 个来源状态、本机 Key 管理与明暗主题" /></td>
  </tr>
  <tr>
    <td align="center"><sub>视频预览、入出点 FFmpeg 裁剪命令与完整许可留痕</sub></td>
    <td align="center"><sub>12 个免费可商用来源、本机 Key 管理、中英双语与深浅主题</sub></td>
  </tr>
</table>

## 核心特性

- **纯本地、免费开源** — MIT 开源，SQLite FTS5 + 本机原文件全部存在 `~/.assetbin`；纯 Node.js ≥ 20，无账号无订阅。
- **12 个免费可商用来源（8 个免 Key）** — Mixkit、Openverse、Wikimedia、NASA、Iconify、Fontsource、Poly Haven、Internet Archive 开箱即用；另支持 Pixabay、Smithsonian Open Access、Freesound、Pexels（免费申请 Key）。默认过滤 NC / ND / SA 风险许可。
- **原生面向 AI Agent** — 支持通过 `npx skills add niklauslu/AssetBin` 安装 Skill，Agent 自动执行「先查本地库、缺了再补库、输出绝对路径」闭环。
- **许可自动留痕** — 来源、作者、原页 URL 与许可协议随素材一起入库，进成片有据可查。

## 让 AI Agent 使用 AssetBin

通过 [`npx skills`](https://skills.sh) 一条命令安装 Skill（兼容 Claude Code、Cursor、ZCode、Windsurf、Codex、OpenCode 等）：

```sh
npx skills add niklauslu/AssetBin
```

也可通过内置 CLI 安装：

```sh
assetbin skill install
```

装好后直接用自然语言让 Agent 干活即可：

> 「找一段 9:16 竖屏雨夜街道空镜和一个短转场 whoosh 音效，用 FFmpeg 裁出 5 秒片段。」

Agent 会自动按 `assetbin find`（离线查本地）→ `assetbin search`（搜 12 个免费可商用源）→ `assetbin fetch`（入库留痕）→ `assetbin get <id>` 拿到本地路径使用。详见 [Agent 使用指南](docs/AGENT.md)。

## 快速开始

> 需要 **Node.js ≥ 20**；FFmpeg 为软依赖（装了可自动探测视频元数据与生成帧缩略图）。

```sh
git clone https://github.com/niklauslu/AssetBin.git
cd AssetBin
pnpm install && pnpm build

pnpm --filter assetbin dev doctor         # 检查运行环境与来源状态
pnpm --filter assetbin dev search "whoosh" --type audio --json
pnpm dev:cli web                          # 打开本地预览界面 http://127.0.0.1:23580
```

发布到 npm 后也可全局安装：

```sh
npm install -g assetbin
assetbin doctor && assetbin web
```

## 文档导航

- [Agent 使用指南](docs/AGENT.md) — `npx skills` 安装、Agent 工作流、`--json` 契约与 Prompt 示例
- [来源、分类与 CLI 参考](docs/SOURCES.md) — 12 个商用来源全表、7 大类 × 29 小类与完整命令速查
- [API Key 申请清单](docs/PROVIDER_KEYS.md) — 免费 Key 申请入口与商用合规避坑说明
- [技术设计](docs/TECHNICAL_DESIGN.md) · [需求说明](docs/REQUIREMENTS.md) · [路线图](docs/ROADMAP.md)
- [贡献指南](CONTRIBUTING.md) · [变更记录](CHANGELOG.md)

## 开源协议

[MIT](LICENSE) © 2026 Lu Cong
