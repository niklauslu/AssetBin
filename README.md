# AIClipLib

给 AI 剪辑用的素材库。把图片、视频、音频、特效、字体、转场、代码示例分门别类收进本地库，AI agent 通过 skill + CLI 直接查、直接取，不用每次上网现找。

## 给谁用

- **自己用 AI 剪视频的人**：装上 CLI 和 skill，agent 剪辑时先查库
- **AI agent**：读 skill 就知道怎么查库、怎么补库、怎么把素材用进成片

## 怎么工作

```
平时   aicliplib search "rain street"  →  aicliplib fetch        收进本地库
剪辑   agent 读 skill → aicliplib find "雨夜街道" --type video   拿到本地路径去剪
浏览   aicliplib web                                             打开网页界面看库
```

## 安装

> 🚧 项目在开发中，以下为设计目标，尚未发布。

```sh
npm install -g aicliplib   # 需要 Node.js ≥ 20
aicliplib web              # 打开网页界面
aicliplib skill install    # 把 skill 装进 agent 的 skills 目录
```

素材站的 API key 由使用者自己配置，skill 里写明了怎么配，agent 会引导完成。

## 开发

> 需要 Node.js ≥ 20 与 pnpm。

```sh
pnpm install
pnpm dev:cli web --no-open   # CLI + API + 内嵌界面一条龙
pnpm dev:web                 # 前端热更新（代理同一套 API）
pnpm build && pnpm test
```

官网是独立私有仓库 `aicliplib-site`（Astro，部署 Cloudflare Pages），不进本仓库。

## 文档

- [需求说明](docs/REQUIREMENTS.md) — 做什么、不做什么
- [技术设计](docs/TECHNICAL_DESIGN.md) — 架构、数据模型、CLI、skill、Web
- [路线图](docs/ROADMAP.md) — 分阶段计划，含开源与官网

姊妹项目：[AssetVault](https://github.com/niklauslu/AssetVault)（前身，本项目沿用其 provider 与存储设计）。
