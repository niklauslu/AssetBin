# 素材来源 key 清单

配好一个来源就能搜一路；**没配 key 的来源在搜索时自动跳过并标注，不影响其他来源**。

| 来源              | 类型               | key               | 去哪申请                                                         | 接入阶段 |
| ----------------- | ------------------ | ----------------- | ---------------------------------------------------------------- | -------- |
| **Pexels**        | 图片 / 视频        | **需要**          | https://www.pexels.com/api/ （免费，注册即得）                   | 1        |
| **Pixabay**       | 图片 / 视频 / 音频 | **需要**          | https://pixabay.com/api/docs/ （免费，注册账号后在文档页看 key） | 1        |
| Mixkit            | 视频 / 音频        | 不需要            | —（免 key 直接可用）                                             | 1        |
| Freesound         | 音频               | **需要**（token） | https://freesound.org/apiv2/apply/ （申请 OAuth token）          | 2        |
| Openverse         | 图片 / 音频        | 不需要            | —                                                                | 2        |
| Wikimedia Commons | 图片 / 视频 / 音频 | 不需要            | —                                                                | 2        |
| Google Fonts      | 字体               | 不需要            | —（元数据公开）                                                  | 2        |
| Fontsource        | 字体               | 不需要            | —                                                                | 2        |
| LottieFiles       | 特效               | **需要**          | https://developers.lottiefiles.com/ （注册应用拿 key）           | 2        |

## 怎么配

```sh
aicliplib config set providers.pexels.apiKey <key>
aicliplib config set providers.pixabay.apiKey <key>
# 阶段 2 的两个：
aicliplib config set providers.freesound.token <token>
aicliplib config set providers.lottiefiles.apiKey <key>
```

- key 明文保存在本机 `~/.aicliplib/config.json`，永远不进仓库、不上传。
- `aicliplib doctor` 随时查看各来源的配置状态。

## 现在要找的（阶段 1）

只需要两个：**Pexels** 和 **Pixabay**，都是免费注册即得。Mixkit 无需 key。

拿到后配好，跑一遍验证：

```sh
aicliplib doctor                                              # 应显示来源已配置
aicliplib search "rain street" --type video --json            # 应返回多来源结果
```
