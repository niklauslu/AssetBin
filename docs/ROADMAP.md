# AssetBin 路线图

版本号遵循 SemVer，由 `pnpm version:bump <patch|minor|major|x.y.z>` 统一同步全仓，变更记录见 [CHANGELOG.md](../CHANGELOG.md)。

## 阶段 0 · 骨架（v0.1.0，已完成）

- [x] pnpm workspace 五包脚手架（cli / core / providers / server / web；skills 为资源目录）、biome、`gitignore`
- [x] `config` / `doctor`；`~/.assetbin/` 初始化；SQLite 与迁移
- [x] FFmpeg 软依赖封装（检测、功能降级、安装指引）；缩略图、感知哈希
- [ ] `doctor --install-ffmpeg` 静态二进制自动下载兜底（待补）

## 阶段 1 · 图片与视频跑通（v0.1.0，核心链路已验收）

- [x] Provider：Pexels、Pixabay、Mixkit（自 AssetVault 搬改）
- [x] `search` / `fetch` / `find` / `get` / `info` / `add` / `dedup`
- [x] 收藏篮、标签（`collection` / `tag`）
- [x] `web` + 库 / 详情 / 设置三个页面（含视频入出点 ffmpeg 裁剪命令、中英双语、明暗三档主题、版本号展示）
- [x] SKILL.md 第一版，`skill install|uninstall`
- [ ] 阶段一验收补全：配置 Pexels / Pixabay key 后完成竖屏（9:16）筛选实测闭环

**验收**：agent 读 skill，给一句"来一段雨夜街道的竖屏空镜"，能查库或补库并拿到本地路径。（免 key Mixkit 链路已跑通，竖屏筛选待配 key 闭环）

## 阶段 2 · 补齐类型（目标 v0.2.0，进行中）

- [x] 免 Key 商用来源批量接入（已实网验收）：Openverse（图/音）、Wikimedia Commons（图/视/音）、NASA Library（视/图/音）、Iconify（SVG 图标）、Fontsource（TTF/WOFF2 字体）、Poly Haven（CC0 纹理/HDRI/3D）、Internet Archive（公版视/音）
- [x] 扩展图库：Smithsonian Open Access（已接入并通过实网搜索与下载入库测试，需免费 `api.data.gov` key）
- [x] 音频：Freesound（已接入并通过实网搜索与下载入库测试，需免费 APIv2 Token）
- [ ] 音频波形预览、字体试打预览（中文网字计划免费商用中文字体）
- [ ] 特效 / 贴纸：useAnimations（MIT 微动效）、Fluent Emoji（MIT 贴纸）；Lottie 播放预览（明确不接入 LottieFiles / Poly Pizza）
- [x] 视频入点/出点与 ffmpeg 裁剪命令（已在详情页落地）

## 阶段 3 · 代码示例与转场（目标 v0.3.0）

- [ ] `save-code`；代码高亮、复制、依赖说明
- [ ] 内置精选集：常用 ffmpeg xfade 转场、CSS 与 GSAP 动效若干
- [ ] 官网上的效果展示与内置集同源

## 阶段 4 · 开源准备（目标 v1.0.0）

- [ ] 英文 README、LICENSE（MIT）、CONTRIBUTING
- [ ] npm 发布打包（tsup `noExternal` 打包内部包、随包拷贝迁移 SQL 与 web dist；engines: node ≥ 20）
- [ ] 文档站：安装、配置 key、各类型用法、添加 provider 指南
- [ ] Skill 在各 agent 目录下的安装验证

## 阶段 5 · 官网（独立私有仓库 assetbin-site）

- [x] Astro + Tailwind 骨架搭建并推至私有仓库
- [ ] Cloudflare Pages 连 Git 自动部署，绑定自有域名
- [ ] 门户：是什么、怎么装、怎么配 key
- [ ] 各类型素材与内置代码示例的效果展示（数据与内置集同源）
- 官网不开源，不进 AssetBin 仓库

## 后续规划（未排期）

- **ZCode 插件化**：用 `.zcode-plugin/plugin.json` 清单把 skill（后续可加 MCP server）打包成 ZCode 插件，经本地 marketplace 分发、插件市场一键安装；与 `assetbin skill install` 并存，装其一即可。规范见 ZCode 官方 plugin-creator。
