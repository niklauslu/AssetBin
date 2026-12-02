# Sources, Taxonomy & CLI Reference

## 1. Built-in Free, Commercial-Use Sources (12)

Every source is **free to download** and **cleared for commercial use** (NC, ND, and Share-Alike licenses are filtered out by default).

### Zero-Config Keyless Sources (8)

| Source                | ID           | Types                       | License Policy                                        | Notes                                                      |
| :-------------------- | :----------- | :-------------------------- | :---------------------------------------------------- | :--------------------------------------------------------- |
| **Mixkit**            | `mixkit`     | `video` · `audio`           | Mixkit License (free commercial)                      | Stock video clips, BGM & SFX                               |
| **Openverse**         | `openverse`  | `image` · `audio`           | Strictly `cc0,pdm,by`                                 | 900M+ images & 5M+ audio; supports `9:16` / `16:9` / `1:1` |
| **Wikimedia Commons** | `wikimedia`  | `image` · `video` · `audio` | CC0 / Public Domain / CC-BY (no NC/ND/SA)             | Documentary photos, video & audio                          |
| **NASA Library**      | `nasa`       | `video` · `image` · `audio` | Public Domain (NASA)                                  | Space, Earth & science footage                             |
| **Iconify**           | `iconify`    | `image` (`icon` SVG)        | SPDX allowlist (MIT / Apache-2.0 / ISC / CC0 / CC-BY) | 300k+ vector SVG icons with sharp thumbnails               |
| **Fontsource**        | `fontsource` | `font` (TTF / WOFF2)        | OFL-1.1 / Apache-2.0                                  | Google Fonts & open-source fonts (TTF preferred)           |
| **Poly Haven**        | `polyhaven`  | `image` · `model3d`         | 100% CC0 1.0                                          | 2K PBR textures, HDRIs & 3D models (`gltf`)                |
| **Internet Archive**  | `archive`    | `video` · `audio`           | Strictly Public Domain / CC0                          | Vintage film & archival audio                              |

### Optional Free API Key Sources (4)

Unconfigured sources are skipped automatically during `search`. Keys are stored locally in `~/.assetbin/config.json`.

| Source                      | ID            | Types                                | License Policy                      | Config Command                                           |
| :-------------------------- | :------------ | :----------------------------------- | :---------------------------------- | :------------------------------------------------------- |
| **Pixabay**                 | `pixabay`     | `image` · `video`                    | Pixabay Content License             | `assetbin config set providers.pixabay.apiKey <key>`     |
| **Smithsonian Open Access** | `smithsonian` | `image` (`artwork` / `photo`)        | 100% CC0 1.0                        | `assetbin config set providers.smithsonian.apiKey <key>` |
| **Freesound**               | `freesound`   | `audio` (`sfx` / `ambience` / `bgm`) | CC0 / CC-BY (NC/SA/ND filtered out) | `assetbin config set providers.freesound.token <token>`  |
| **Pexels**                  | `pexels`      | `image` · `video`                    | Pexels License                      | `assetbin config set providers.pexels.apiKey <key>`      |

> Detailed signup links and commercial compliance notes (including why Unsplash API / Jamendo API / OpenMoji are intentionally excluded) live in [docs/PROVIDER_KEYS.md](PROVIDER_KEYS.md).

---

## 2. Asset Taxonomy (7 Types × 29 Categories)

| Type (`--type`) | Categories (`--category`)                                     | Typical Use                                                                    |
| :-------------- | :------------------------------------------------------------ | :----------------------------------------------------------------------------- |
| `video`         | `broll` · `archive` · `overlay` · `background`                | B-roll footage, space/archival reels, grain/light overlays, motion backgrounds |
| `image`         | `photo` · `artwork` · `texture` · `hdri` · `icon` · `sticker` | Photography, museum artwork, PBR textures, HDRI lighting, SVG icons, stickers  |
| `audio`         | `bgm` · `sfx` · `ambience`                                    | Background music, transition/UI sound effects, ambient beds                    |
| `font`          | `sans` · `serif` · `mono` · `display` · `handwriting`         | Commercial-safe TTF / OTF / WOFF2 fonts                                        |
| `effect`        | `lottie` · `overlay` · `lut`                                  | Lottie animations, alpha overlays, color LUTs (`.cube`)                        |
| `model3d`       | `prop` · `scene` · `tech` · `character`                       | `.glb` / `.gltf` 3D assets for Three.js / Hyperframes                          |
| `code`          | `transition` · `motion` · `shader` · `ffmpeg` · `template`    | FFmpeg recipes, GLSL shaders, CSS/GSAP motion snippets                         |

---

## 3. CLI Reference

| Command                                                                                              | Description                                                            |
| :--------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------- |
| `assetbin doctor`                                                                                    | Check Node.js, FFmpeg, SQLite library, and provider status             |
| `assetbin search <query> [--type] [--category] [--ratio] [--dur] [--source] [--json]`                | Search remote commercial-safe providers                                |
| `assetbin fetch <source:id> [--collection <name>] [--json]`                                          | Download, probe, thumbnail, pHash-dedup, and ingest into `~/.assetbin` |
| `assetbin find <query> [--type] [--category] [--ratio] [--dur] [--tag] [--json]`                     | Offline full-text search in your local library                         |
| `assetbin get <id> [--out <dir>]`                                                                    | Print absolute local file path (or copy file to target directory)      |
| `assetbin add <path> [--type] [--category] [--tag] [--source] [--license] [--author] [--source-url]` | Ingest local file(s) with full provenance metadata                     |
| `assetbin info <id>`                                                                                 | Show complete metadata, tags, collections, and license provenance      |
| `assetbin tag list\|add\|remove`                                                                     | Manage asset tags                                                      |
| `assetbin collection list\|create\|add\|remove`                                                      | Organize project collections                                           |
| `assetbin dedup`                                                                                     | Detect visually similar duplicates via 64-bit DCT pHash                |
| `assetbin config list\|set <key> <value>`                                                            | View masked config or set keys/options                                 |
| `assetbin skill install\|uninstall\|status`                                                          | Manage the bundled Agent Skill (`skills/assetbin`)                     |
| `assetbin web [--port 23580] [--no-open]`                                                            | Launch the local read-only web preview UI (`127.0.0.1`)                |
