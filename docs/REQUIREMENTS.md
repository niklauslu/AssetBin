# AssetBin 需求说明

## 1. 一句话

给 AI 剪辑用的、装在本地的素材库：CLI + skill + 本地预览界面，开源。对外宣传的官网不开源，部署在 Cloudflare。

## 2. 背景

用 AI 剪辑时，找一个能用的空镜、一段合适的 BGM、一个转场写法，都要反复上网搜、试、下。agent 每次剪辑都在重做这件事，找过的素材下次还得再找。

把「找」和「用」拆开：**平时收集进库，剪辑时先查库。**

## 3. 目标用户

| 用户                                      | 诉求                                       |
| ----------------------------------------- | ------------------------------------------ |
| 用 AI 剪辑的创作者（首先是作者自己）      | 剪辑时素材唾手可得，不中断流程             |
| AI agent（Claude Code、ZCode、Cursor 等） | 有一套确定的命令查库、取文件、补库         |
| 开源社区使用者                            | 几条命令装好，自己配 key，能用自己的 agent |

**不是**给不想用命令行的大众用户做的产品。没有账号、没有云端、没有付费。

## 4. 范围

### 4.1 素材类型（7 大类 + `category` 二级小类）

| 类型              | 二级小类 `category`                                           | 内容                                                           | 主要来源                                                                      |
| ----------------- | ------------------------------------------------------------- | -------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `video` 视频      | `broll` · `archive` · `overlay` · `background`                | 实拍空镜、太空/公版档案影像、漏光/颗粒叠加层、动态背景         | Pexels、Pixabay、Mixkit、NASA、Wikimedia、Archive                             |
| `image` 图片      | `photo` · `artwork` · `texture` · `hdri` · `icon` · `sticker` | 摄影、馆藏名画、纸纹/PBR 材质、HDRI 环境光、SVG 图标、贴纸     | Pexels、Pixabay、Smithsonian、Openverse、Wikimedia、NASA、Iconify、Poly Haven |
| `audio` 音频      | `bgm` · `sfx` · `ambience`                                    | 配乐 BGM、转场/UI 音效、环境底噪                               | Freesound、Openverse、Mixkit、Wikimedia、NASA、Archive                        |
| `font` 字体       | `sans` · `serif` · `mono` · `display` · `handwriting`         | 可商用字体（TTF / OTF / WOFF2）                                | Fontsource、中文网字计划                                                      |
| `effect` 特效     | `lottie` · `overlay` · `lut`                                  | Lottie 动画、带透明通道叠加特效、调色 LUT（`.cube`）           | useAnimations、本地添加                                                       |
| `model3d` 3D 模型 | `prop` · `scene` · `tech` · `character`                       | `.glb` / `.gltf` 3D 模型（供 Three.js / Hyperframes 拆解镜头） | Poly Haven、本地添加                                                          |
| `code` 代码/配方  | `transition` · `motion` · `shader` · `ffmpeg` · `template`    | 转场写法、GSAP/CSS 动效、GLSL 滤镜、FFmpeg 配方、镜头模板      | 内置精选 + agent 写了好的存进来                                               |

一级大类按媒体形态、预览器与消费方式划分；二级 `category` 按 AI 视频剪辑与代码视频创作（如 Lemo-Opuscar / Hyperframes / Remotion）的制作用途划分，便于 Agent 精准取件。

### 4.2 三种使用形态

1. **CLI `assetbin`**：搜、收、查、取、起网页。所有能力都能在命令行完成，供 agent 调用。
2. **Skill**：一份 SKILL.md，装进 agent 的 skills 目录。写清楚：怎么查库、没查到怎么办、怎么配 key、怎么把素材用进 ffmpeg / 代码。agent 照着做。
3. **本地预览界面**：`assetbin web` 一条命令打开（仅监听本机）。浏览、筛选、预览素材效果、看代码示例、配置 key。收集与整理动作（搜索、下载、收藏篮）在命令行完成——agent 干活，人用界面看。
4. **官网**：对外宣传展示窗口（见 §5），独立仓库、不开源。

### 4.3 必须做对的事

- **来源与许可留痕**：每条素材记录来源站点、作者、原始 URL、许可。免费素材的许可不记录，成片就有风险。
- **API key 使用者自己配**：不内置、不代管。skill 说明配置方法，agent 引导使用者完成；没配 key 的来源自动跳过，不报错中断。
- **agent 可读输出**：所有查询命令支持 `--json`，输出本地绝对路径、时长、分辨率等可直接使用的字段。
- **不重复**：下载和添加时用感知哈希去重。
- **离线可用**：库一旦建好，查库、取用不需要联网。

### 4.4 永远不做

- **短片 / 剧集管理**。本项目只管素材，不管项目、剧本、分镜、集数。
- 账号体系、云同步、付费、团队协作。
- 自建素材站、对外提供素材下载服务。素材由使用者从原站获取。
- 在仓库里分发素材文件。媒体文件不入库（git），只存使用者本地。

## 5. 开源与官网

- **开源范围**：CLI、core、providers、本地预览界面、skill 全部以 MIT 发布；内置代码示例同为 MIT；媒体素材不分发。
- **官网不开源**：独立私有仓库 `assetbin-site`，Astro 构建，部署在 Cloudflare Pages。只做展示与文档（是什么、怎么装、怎么配 key、各类型素材效果），不托管素材、不承担任何功能。
- 面向个人使用者：安装路径要短，文档要能让 agent 自己读懂。
