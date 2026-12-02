# CLI 参考

## 命令表

| 命令                                                                                                                     | 作用              | 备注                                                                                         |
| ------------------------------------------------------------------------------------------------------------------------ | ----------------- | -------------------------------------------------------------------------------------------- |
| `assetbin web [--port N] [--no-open]`                                                                                    | 本地预览界面      | 仅监听 127.0.0.1，默认端口 23580                                                             |
| `assetbin find <词> [--type T] [--category C] [--ratio R] [--dur min-max] [--tag T] [--json]`                            | 查本地库          | 不联网；中文英文各试一次                                                                     |
| `assetbin get <id> [--out <dir>]`                                                                                        | 取文件            | 默认打印绝对路径；`--out` 复制到目录                                                         |
| `assetbin search <词> [--type T] [--category C] [--ratio R] [--source S] [--json]`                                       | 搜网络            | 未配 key 的来源自动跳过并标注                                                                |
| `assetbin fetch <source:id> [--collection 名]`                                                                           | 下载入库          | id 形如 `pexels:abc123` / `iconify:lucide/rain`                                              |
| `assetbin add <文件或目录> [--type T] [--category C] [--tag T] [--source S] [--license L] [--author A] [--source-url U]` | 收本地文件入库    | 自动取元数据与感知哈希去重；手工下载的素材用 `--source/--license/--author/--source-url` 留痕 |
| `assetbin save-code [--category transition\|motion\|shader\|ffmpeg] [--stdin]`                                           | 存代码 / 转场做法 | 文本素材（`type=code`），不落 media/                                                         |
| `assetbin info <id>`                                                                                                     | 单条详情          | 含来源、许可、路径                                                                           |
| `assetbin collection list\|create\|add\|remove`                                                                          | 收藏篮            | 按剪辑项目分篮                                                                               |
| `assetbin tag list\|add\|remove`                                                                                         | 标签              |                                                                                              |
| `assetbin dedup`                                                                                                         | 感知哈希去重      |                                                                                              |
| `assetbin config list\|set <key> <value>`                                                                                | 配置              | key 形如 `providers.pexels.apiKey`                                                           |
| `assetbin doctor [--install-ffmpeg]`                                                                                     | 环境检查          | 缺 FFmpeg 时可自动下载到 `~/.assetbin/bin`                                                   |

## `find --json` 输出结构

```json
{
  "items": [
    {
      "id": "a1b2c3",
      "type": "video",
      "category": "broll",
      "title": "雨夜街道霓虹空镜",
      "path": "/Users/me/.assetbin/media/video/rain-street-neon.mp4",
      "duration": 12.0,
      "width": 3840,
      "height": 2160,
      "ratio": "16:9",
      "source": "pexels",
      "license": "Pexels License",
      "tags": ["雨夜", "街道", "霓虹"]
    }
  ],
  "total": 1
}
```

- `path` 是绝对路径，直接用于 ffmpeg / 代码。
- `code` / `transition` 类型没有 `path`，正文在 `content` 字段。
- 查无结果返回 `{"items": [], "total": 0}`，退出码 0——**这不是错误**，接着走 search 流程。

## `search --json` 附加字段

顶层多一个 `sources` 数组：每个来源的 `name`、`configured`（bool）、`hits`。
`configured: false` 的来源给出 `hint`（配置命令），不要对其重试。

## 约定

- 人读的输出是中文表格；`--json` 给程序。
- `fetch` 遇到同 `source_id` 已入库时跳过下载并提示已存在。
