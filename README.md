# AssetBin

> Current version: `v0.2.0` · [中文文档](README.zh-CN.md) · [Changelog](CHANGELOG.md)

**A local, commercial-safe asset library & CLI built for AI video editing and creative coding.**

Collect stock videos, photos, artwork, PBR textures, HDRIs, SVG icons, SFX, BGM, fonts, 3D models, and code recipes into a single local SQLite library (`~/.assetbin`). Your AI agents search locally first via an Agent Skill + JSON CLI, fetch missing commercial-safe assets on demand with full license provenance, and deduplicate everything automatically.

## Why AssetBin

- **Local-first, zero cloud lock-in**: Everything lives in `~/.assetbin` (SQLite FTS5 + media files + thumbnails + 64-bit perceptual hash).
- **12 commercial-safe providers built in (8 require zero API keys)**: License filtering rejects non-commercial (NC), no-derivatives (ND), and share-alike (SA) pitfalls by default.
- **License provenance by design**: Every ingested file records source, author, original URL, and license so nothing enters your final cut without attribution context.
- **Built for AI Agents**: Ships with an installable Agent Skill (`assetbin skill install`) and stable `--json` contracts returning absolute local paths.
- **7 top-level types × 29 categories**: Covers `video`, `image`, `audio`, `font`, `effect`, `model3d`, and `code` for Remotion, Three.js, FFmpeg, and NLE workflows.
- **Read-only local web UI**: Run `assetbin web` to browse, preview, copy FFmpeg trim commands (in/out points), switch dark/light themes and EN/ZH UI, and manage provider keys.

## How It Works

```text
Collect   assetbin search "rain street" --type video --ratio 9:16  →  assetbin fetch <source:id>
Edit      Agent reads skill → assetbin find "rain" --type video --json → absolute local path
Browse    assetbin web  (opens read-only local preview at http://127.0.0.1:23580)
```

## Built-in Commercial-Safe Sources (12)

### Zero-Config (8 keyless sources)

| Source                | ID           | Types                                    | License Policy                                                   |
| :-------------------- | :----------- | :--------------------------------------- | :--------------------------------------------------------------- |
| **Mixkit**            | `mixkit`     | `video` · `audio`                        | Mixkit License (free commercial)                                 |
| **Openverse**         | `openverse`  | `image` · `audio`                        | Strictly `cc0,pdm,by`                                            |
| **Wikimedia Commons** | `wikimedia`  | `image` · `video` · `audio`              | CC0 / Public Domain / CC-BY (excludes NC/ND/SA)                  |
| **NASA Library**      | `nasa`       | `video` · `image` · `audio`              | Public Domain (NASA)                                             |
| **Iconify**           | `iconify`    | `image` (`icon` SVG)                     | SPDX commercial allowlist (MIT / Apache-2.0 / ISC / CC0 / CC-BY) |
| **Fontsource**        | `fontsource` | `font` (TTF / WOFF2)                     | OFL-1.1 / Apache-2.0                                             |
| **Poly Haven**        | `polyhaven`  | `image` (`texture` / `hdri`) · `model3d` | 100% CC0 1.0                                                     |
| **Internet Archive**  | `archive`    | `video` · `audio`                        | Strictly Public Domain / CC0                                     |

### Optional Free API Key (4 sources)

Unconfigured sources are skipped automatically during search without breaking other providers. Keys are stored locally in `~/.assetbin/config.json` and never leave your machine.

| Source                      | ID            | Types                                             | Config Command                                           |
| :-------------------------- | :------------ | :------------------------------------------------ | :------------------------------------------------------- |
| **Pixabay**                 | `pixabay`     | `image` · `video`                                 | `assetbin config set providers.pixabay.apiKey <key>`     |
| **Smithsonian Open Access** | `smithsonian` | `image` (`artwork` / `photo`, CC0)                | `assetbin config set providers.smithsonian.apiKey <key>` |
| **Freesound**               | `freesound`   | `audio` (`sfx` / `ambience` / `bgm`, CC0 / CC-BY) | `assetbin config set providers.freesound.token <token>`  |
| **Pexels**                  | `pexels`      | `image` · `video`                                 | `assetbin config set providers.pexels.apiKey <key>`      |

See [docs/PROVIDER_KEYS.md](docs/PROVIDER_KEYS.md) for signup links and license compliance notes.

## Quick Start

> Requires **Node.js ≥ 20** (pure Node, no Bun dependency). FFmpeg is optional and enables video metadata probing & frame thumbnails.

### Run from source

```sh
git clone https://github.com/niklauslu/AssetBin.git
cd AssetBin
pnpm install
pnpm build

# Verify environment & providers
pnpm --filter assetbin dev doctor

# Install the Agent Skill into ~/.claude / ~/.agents / ~/.zcode
pnpm --filter assetbin dev skill install

# Search across configured providers and fetch into ~/.assetbin
pnpm --filter assetbin dev search "whoosh" --type audio --json
pnpm --filter assetbin dev fetch freesound:877981

# Launch local web preview (127.0.0.1:23580)
pnpm dev:cli web
```

### Global install (once published to npm)

```sh
npm install -g assetbin
assetbin doctor
assetbin skill install
assetbin web
```

## CLI Cheat Sheet

| Command                                                                              | Description                                                            |
| :----------------------------------------------------------------------------------- | :--------------------------------------------------------------------- |
| `assetbin doctor`                                                                    | Check Node.js, FFmpeg, SQLite library, and provider key status         |
| `assetbin search <query> [--type] [--category] [--ratio] [--source] [--json]`        | Search remote commercial-safe providers                                |
| `assetbin fetch <source:id> [--collection <name>] [--json]`                          | Download, probe, thumbnail, pHash-dedup, and ingest into `~/.assetbin` |
| `assetbin find <query> [--type] [--category] [--ratio] [--dur] [--tag] [--json]`     | Full-text search your local library (offline)                          |
| `assetbin get <id> [--out <dir>]`                                                    | Print absolute local path (or copy file to target directory)           |
| `assetbin add <file-or-dir> [--type] [--category] [--source] [--license] [--author]` | Ingest local files with custom provenance                              |
| `assetbin info <id>`                                                                 | Show full metadata, tags, collections, and license provenance          |
| `assetbin tag list\|add\|remove`                                                     | Manage asset tags                                                      |
| `assetbin collection list\|create\|add\|remove`                                      | Organize project collections                                           |
| `assetbin dedup`                                                                     | Detect near-duplicate visual assets via 64-bit DCT pHash               |
| `assetbin config list\|set <key> <value>`                                            | View (masked) or update local configuration                            |
| `assetbin skill install\|uninstall\|status`                                          | Install or manage the Agent Skill (`skills/assetbin`)                  |
| `assetbin web [--port 23580] [--no-open]`                                            | Start the local read-only preview UI                                   |

## Development

```sh
pnpm install
pnpm dev:cli web --no-open       # Local server + embedded UI
pnpm dev:web                     # Vite HMR dev server proxying /api
pnpm typecheck && pnpm test && pnpm lint && pnpm build
pnpm version:bump patch          # Sync version across workspace packages & core
```

## Documentation

- [Requirements](docs/REQUIREMENTS.md) — Scope, taxonomy, and non-goals
- [Technical Design](docs/TECHNICAL_DESIGN.md) — Architecture, SQLite schema, providers, CLI, Skill, and Web UI
- [Roadmap](docs/ROADMAP.md) — Milestones and planned features
- [Provider Keys Guide](docs/PROVIDER_KEYS.md) — Key signup links and commercial license checklist
- [Contributing](CONTRIBUTING.md) — How to develop and add new providers
- [Changelog](CHANGELOG.md) — Version history

## License

[MIT](LICENSE) © 2026 Lu Cong
