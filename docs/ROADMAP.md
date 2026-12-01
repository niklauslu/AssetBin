# AIClipLib 路线图

## 阶段 0 · 骨架

- pnpm workspace 五包脚手架（cli / core / providers / server / web；skills 为资源目录）、CI、`.gitignore`
- `config` / `doctor`（含 `--install-ffmpeg` 下载兜底）；`~/.aicliplib/` 初始化；SQLite 与迁移
- FFmpeg 软依赖封装（检测、功能降级、安装指引）；缩略图、感知哈希

## 阶段 1 · 图片与视频跑通

- Provider：Pexels、Pixabay、Mixkit（自 AssetVault 搬改）
- `search` / `fetch` / `find` / `get` / `info` / `dedup`
- 收藏篮、标签
- `web` + 库 / 详情 / 设置三个页面
- SKILL.md 第一版，`skill install`

**验收**：agent 读 skill，给一句"来一段雨夜街道的竖屏空镜"，能查库或补库并拿到本地路径。

## 阶段 2 · 补齐类型

- 音频：Freesound、Pixabay；波形预览
- 图片/视频：Openverse、Wikimedia Commons provider（新写）
- 字体：Google Fonts、Fontsource；试打预览
- 特效：LottieFiles、叠加视频；播放预览
- 视频入点/出点与 ffmpeg 裁剪命令

## 阶段 3 · 代码示例与转场

- `save-code` / `add`；代码高亮、复制、依赖说明
- 内置精选集：常用 ffmpeg xfade 转场、CSS 与 GSAP 动效若干
- 官网上的效果展示与内置集同源

## 阶段 4 · 开源准备

- 英文 README、LICENSE（MIT）、CONTRIBUTING
- npm 发布（engines: node ≥ 20）
- 文档站：安装、配置 key、各类型用法、添加 provider 指南
- Skill 在各 agent 目录下的安装验证

## 阶段 5 · 官网（独立私有仓库 aicliplib-site）

- Astro + Tailwind，Cloudflare Pages 连 Git 自动部署，绑定自有域名
- 门户：是什么、怎么装、怎么配 key
- 各类型素材与内置代码示例的效果展示（数据与内置集同源）
- 官网不开源，不进 AIClipLib 仓库

## 后续规划（未排期）

- **ZCode 插件化**：用 `.zcode-plugin/plugin.json` 清单把 skill（后续可加 MCP server）打包成 ZCode 插件，经本地 marketplace 分发、插件市场一键安装；与 `aicliplib skill install` 并存，装其一即可。规范见 ZCode 官方 plugin-creator。
