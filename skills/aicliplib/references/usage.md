# 选材与用法

## 每类素材怎么选

| 类型        | 选择要点                                                                                                                                |
| ----------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| 空镜 / 实拍 | 先筛比例与成片一致（竖屏项目 `--ratio 9:16`）；时长留 1s 裁剪余量；分辨率 ≥1080p；注意素材内有无可辨识的人脸 / 商标（许可不代表肖像权） |
| 图片        | 背景图选 ≥1920 宽；贴纸 / 插画看有无透明通道                                                                                            |
| BGM         | 商用项目只取可商用许可条目；垫底音量约 -18 LUFS；先听完整条再决定，别只看标题                                                           |
| 音效        | 短、干净；转场点对齐动作帧而不是对齐秒数                                                                                                |
| 字体        | 只用 OFL / 明确可商用条目；`@font-face` 配 `font-display: swap` 防阻塞                                                                  |
| 特效        | Lottie 用 lottie-web 播；叠加视频用 screen / add 混合模式；确认分辨率与成片一致                                                         |
| 代码示例    | 先看 `extra` 里的依赖库与版本，直接可用再引用；改动后 `save-code` 存回                                                                  |

## 许可字段含义

| 值                        | 含义         | 成片注意                                 |
| ------------------------- | ------------ | ---------------------------------------- |
| `CC0`                     | 公共领域     | 可任意使用，留来源是好习惯               |
| `OFL 1.1`                 | 字体开源许可 | 可商用、可嵌入成片；不可单独售卖字体文件 |
| `Pexels License`          | 可商用免署名 | 不可原样售卖素材本身；有人物时注意肖像权 |
| `Pixabay Content License` | 可商用       | 同上                                     |
| `Mixkit License`          | 可商用       | 不可将素材再分发为素材库                 |
| `Freesound CC0`           | 公共领域     | 部分条目作者要求署名，看 `license_url`   |
| `MIT`（内置代码）         | 可商用       | 保留版权头                               |

交付口径：向用户报「来源 + 许可 + 能否商用」一句话即可。

## 用进成片（可直接引用的片段）

```sh
# 截一段（库里的长素材，先 find --json 拿 path）
ffmpeg -ss 00:02.0 -to 00:06.5 -i <path> -c copy clip.mp4

# 转场（xfade，两段各 4s，offset = 第一段长 - 转场长）
ffmpeg -i a.mp4 -i b.mp4 -filter_complex \
  "xfade=transition=circleopen:duration=0.5:offset=3.5" out.mp4

# 音频垫底 + 压到目标响度
ffmpeg -i bgm.mp3 -af loudnorm=I=-18:TP=-1.5 -t 30 bgm-norm.mp3
```

```css
/* 字体（find --type font 拿 path 后） */
@font-face {
  font-family: "Source Han Serif";
  src: url("file:///Users/me/.aicliplib/media/font/SourceHanSerif-VF.ttf");
  font-display: swap;
}
```

```js
// Lottie（find --type effect 拿 json 路径后，需 lottie-web 依赖）
lottie.loadAnimation({ container: el, renderer: 'svg', loop: true, path: '<path>' })
```

引用代码示例时注明依赖（见其 `extra` 字段）；把示例改到能跑后，用 `aicliplib save-code` 存回改进版。
