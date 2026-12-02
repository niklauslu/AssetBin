# 素材来源与 API Key 申请清单

配好一个来源就能搜一路；**没配 key 的来源在搜索时自动跳过并标注，不影响其他来源**。
所有 key 明文保存在本机 `~/.assetbin/config.json`，永远不进仓库、不上传。

---

## 一、需要申请 API Key 的商用素材源（按优先级）

> **2026-12-02 实测状态**
>
> - **Pexels 暂时拿不到 key**：官方已全局暂停新 key 签发，`/api/key/` 页面提示「新 API 密钥的签发目前已暂停，无法申请」，已登录账号也一样。代码已接入，等官方放开即可用。
> - **Pixabay 可申请**：先登录 Pixabay，再在文档页读 key。登录只有邮箱密码或第三方授权（Google / Facebook）两条路；内置浏览器里第三方授权的弹窗可能弹不出来，改走邮箱注册更稳。
> - 没配 key 的来源在 `search` 里自动跳过并标注，不影响其他来源；8 个免 key 源照常可用。

### 1. 已接入代码，配好 Key 立即可用

| 来源                        | 支持类型                                               | 商用许可                                    | 费用与申请入口                                                | 配置命令                                                 |
| :-------------------------- | :----------------------------------------------------- | :------------------------------------------ | :------------------------------------------------------------ | :------------------------------------------------------- |
| **Pexels**                  | `image` · `video`（支持横竖屏 `16:9` / `9:16`）        | Pexels License（免费商用、免署名）          | 免费，但新 key 签发已暂停<br>https://www.pexels.com/api/      | `assetbin config set providers.pexels.apiKey <key>`      |
| **Pixabay**                 | `image` · `video`（支持横竖屏；注：官方 API 不含音频） | Pixabay Content License（免费商用、免署名） | 免费，注册后在文档页查看 key<br>https://pixabay.com/api/docs/ | `assetbin config set providers.pixabay.apiKey <key>`     |
| **Smithsonian Open Access** | `image`（1100 万+ 史密森尼博物/科学/历史高清图）       | 全 CC0 1.0（免费商用、免署名）              | 免费申请 `api.data.gov` Key<br>https://api.data.gov/signup/   | `assetbin config set providers.smithsonian.apiKey <key>` |
| **Freesound**               | `audio`（74 万+ 专业音效 / 环境音）                    | CC0 / CC-BY（程序默认过滤掉 NC 非商用）     | 免费，申请 APIv2 Token<br>https://freesound.org/apiv2/apply/  | `assetbin config set providers.freesound.token <key>`    |

### 2. 可选提速（免 Key 已可用）

| 来源                      | 支持类型                                                   | 商用许可          | 费用与申请入口                                                            | 预计配置键                          | 状态            |
| :------------------------ | :--------------------------------------------------------- | :---------------- | :------------------------------------------------------------------------ | :---------------------------------- | :-------------- |
| **Openverse（可选提速）** | `image` · `audio`（免 key 已可用；重度高频搜索可申请提速） | CC0 / PDM / CC-BY | 免费注册 OAuth 凭据<br>https://api.openverse.org/v1/auth_tokens/register/ | `providers.openverse.token`（可选） | 已有免 key 接入 |

---

## 二、已内置的免 Key 商用源（8 个，零配置开箱即用）

以下来源已全部接入 `packages/providers` 并通过实网搜索 + 下载入库验证，无需任何 key：

| 来源                  | id           | 支持类型                    | 商用许可策略                                       | 备注                                                   |
| :-------------------- | :----------- | :-------------------------- | :------------------------------------------------- | :----------------------------------------------------- |
| **Mixkit**            | `mixkit`     | `video` · `audio`           | Mixkit License（免费商用）                         | 实拍短视频与 BGM / 音效                                |
| **Openverse**         | `openverse`  | `image` · `audio`           | 强制 `license=cc0,pdm,by`（剔除 NC/SA）            | 9 亿+ 图 & 520 万+ 音频，图片支持 `9:16` / `16:9` 筛选 |
| **Wikimedia Commons** | `wikimedia`  | `image` · `video` · `audio` | 严格保留 CC0 / 公版 / CC-BY（剔除 NC/ND/SA）       | 百科实拍与科普素材                                     |
| **NASA Library**      | `nasa`       | `video` · `image` · `audio` | Public Domain (NASA)（全公版）                     | 14 万+ 太空/地球/航天高清素材                          |
| **Iconify**           | `iconify`    | `image`（SVG 图标）         | 严格白名单（MIT / Apache-2.0 / ISC / CC0 / CC-BY） | 30 万+ 开源矢量图标，保留 `.svg` 原文件并生成缩略图    |
| **Fontsource**        | `fontsource` | `font`（TTF / WOFF2）       | OFL-1.1 / Apache-2.0                               | 覆盖全套 Google Fonts 与开源字体，优先下载 `.ttf`      |
| **Poly Haven**        | `polyhaven`  | `image` · `model3d`         | 全 CC0 1.0（免署名）                               | 2K 材质贴图、HDRI 环境光与 3D 模型（glTF/FBX）         |
| **Internet Archive**  | `archive`    | `video` · `audio`           | 强制仅搜 Public Domain / CC0                       | 复古胶片、公版影像与音频                               |

_(另有中文免费可商用字体 **中文网字计划 / 字图 CDN**、MIT 3D/扁平贴纸 **Microsoft Fluent Emoji**、MIT 微动效 **useAnimations**、全 CC0 配乐 **FreePD / Kenney SFX** 作为下一批免 key 候选。)_

---

## 三、明确不接入的来源（商用 / 合规避坑）

| 来源                              | 不接原因                                                                      |
| :-------------------------------- | :---------------------------------------------------------------------------- |
| **Unsplash API**                  | API 条款强制要求 hotlink 远端 URL、禁止下载存本地，与 AssetBin 本地库定位冲突 |
| **Pixabay 音频**                  | 官方 API 仅提供图片与视频端点，音乐仅允许网页手动下载                         |
| **Jamendo API**                   | API 免费条款限定非商用场景，开源工具接入易带来商用合规风险                    |
| **OpenMoji**                      | 采用 CC BY-SA 4.0（Share-Alike 传染性），改用 MIT 许可的 Fluent Emoji         |
| **BBC Sound Effects / Shadertoy** | 默认均为非商用（NC）许可                                                      |

---

## 四、配完 Key 后的快速验证

也可以直接在本地预览界面的「设置」页粘贴保存 key（`http://127.0.0.1:23580/settings`），或执行命令行：

```sh
assetbin config set providers.pexels.apiKey <你的 Pexels key>
assetbin config set providers.pixabay.apiKey <你的 Pixabay key>

assetbin doctor                                                        # 确认状态为「已配置」
assetbin search "rain street night" --type video --ratio 9:16 --json   # 验证竖屏视频检索
```
