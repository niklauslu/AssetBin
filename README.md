# AssetBin

> **Local library of free, commercial-use assets & CLI for AI video editing and creative coding.**
>
> [中文文档](README.zh-CN.md) · [Agent Guide](docs/AGENT.md) · [Sources & CLI](docs/SOURCES.md) · [Changelog](CHANGELOG.md)

![AssetBin Library Preview](docs/images/library.png)

AssetBin turns `~/.assetbin` into a local SQLite media bin for your AI agents and creative workflows—collecting **free, commercial-use** media across **7 asset types** (`video`, `image`, `audio`, `font`, `effect`, `model3d`, `code`) from **12 open & royalty-free sources** (8 require zero API keys), with automatic license provenance, 64-bit perceptual hash dedup, and a local read-only preview UI.

## Preview

<table>
  <tr>
    <td><img src="docs/images/detail.png" alt="Asset detail with video trim command and license provenance" /></td>
    <td><img src="docs/images/settings.png" alt="Provider key settings and dark/light theme" /></td>
  </tr>
  <tr>
    <td align="center"><sub>Video preview, IN/OUT FFmpeg trim command & license provenance</sub></td>
    <td align="center"><sub>12 built-in providers, local key management, EN/ZH & Dark/Light UI</sub></td>
  </tr>
</table>

## Highlights

- **Local-first & zero lock-in** — SQLite FTS5 + local media files in `~/.assetbin`; pure Node.js ≥ 20, no cloud account.
- **12 free, commercial-use sources (8 keyless)** — Mixkit, Openverse, Wikimedia, NASA, Iconify, Fontsource, Poly Haven, Internet Archive out of the box, plus Pixabay, Smithsonian Open Access, Freesound, and Pexels with free keys. NC / ND / SA licenses are filtered out by default.
- **Built for AI Agents** — Ships with an Agent Skill (`npx skills add niklauslu/AssetBin`) and deterministic `--json` CLI commands that always check your local bin before going online.
- **License provenance everywhere** — Source, author, original URL, and license travel with every asset into your final cut.

## Use with AI Agents

Install the Agent Skill with [`npx skills`](https://skills.sh) (works with Claude Code, Cursor, ZCode, Windsurf, Codex, OpenCode, etc.):

```sh
npx skills add niklauslu/AssetBin
```

Or install via the built-in CLI command:

```sh
assetbin skill install
```

Once installed, just ask your agent naturally:

> _"Grab a vertical 9:16 rainy night street B-roll and a short whoosh SFX, then trim a 5s clip with FFmpeg."_

The agent automatically runs `assetbin find` (offline) → `assetbin search` (12 free, commercial-use sources) → `assetbin fetch` → `assetbin get <id>` and uses the local file path with license attribution. See the full [Agent Integration Guide](docs/AGENT.md).

## Quick Start

> Requires **Node.js ≥ 20**. FFmpeg is optional (enables video probing and frame thumbnails).

```sh
git clone https://github.com/niklauslu/AssetBin.git
cd AssetBin
pnpm install && pnpm build

pnpm --filter assetbin dev doctor         # Check runtime & provider status
pnpm --filter assetbin dev search "whoosh" --type audio --json
pnpm dev:cli web                          # Open local UI at http://127.0.0.1:23580
```

Once published to npm, you can also install globally:

```sh
npm install -g assetbin
assetbin doctor && assetbin web
```

## Documentation

- [Agent Integration Guide](docs/AGENT.md) — `npx skills` setup, agent workflow, JSON contract & prompts
- [Sources, Taxonomy & CLI Reference](docs/SOURCES.md) — All 12 providers, 7 types × 29 categories, full CLI table
- [Provider Keys Guide](docs/PROVIDER_KEYS.md) — Free API key signup links & commercial compliance notes
- [Technical Design](docs/TECHNICAL_DESIGN.md) · [Requirements](docs/REQUIREMENTS.md) · [Roadmap](docs/ROADMAP.md)
- [Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md)

## License

[MIT](LICENSE) © 2026 Lu Cong
