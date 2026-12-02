# Using AssetBin with AI Agents

AssetBin is designed to be operated by AI coding and video-editing agents (Claude Code, Cursor, ZCode, Windsurf, Codex, OpenCode, etc.) through an **Agent Skill** + **JSON CLI**.

Instead of hallucinating broken asset URLs or scraping unlicensed files, your agent checks your local library first, fetches verified free, commercial-use media only when needed, and hands you absolute file paths with full license provenance.

## 1. Install the Agent Skill

AssetBin follows the open [Agent Skills](https://skills.sh) directory standard (`skills/assetbin/SKILL.md`).

### Option A: `npx skills` (Recommended — works across all major agents)

```sh
npx skills add niklauslu/AssetBin
```

Or specify the skill explicitly:

```sh
npx skills add niklauslu/AssetBin --skill assetbin
```

### Option B: Built-in CLI installer

If you already installed the `assetbin` CLI:

```sh
assetbin skill install
```

This installs `skills/assetbin` into detected agent directories (`~/.claude/skills/assetbin`, `~/.agents/skills/assetbin`, `~/.zcode/skills/assetbin`) and falls back to `~/.agents/skills/assetbin`.

Check status or uninstall anytime:

```sh
assetbin skill status
assetbin skill uninstall
```

## 2. Make Sure the CLI Is Available

The skill instructs the agent to invoke `assetbin` in the shell. Make sure `assetbin` is installed on your `PATH`:

```sh
# Once published to npm:
npm install -g assetbin

# Or link locally from source:
git clone https://github.com/niklauslu/AssetBin.git
cd AssetBin && pnpm install && pnpm build
npm link ./packages/cli
```

Verify everything is ready:

```sh
assetbin doctor
```

## 3. How the Agent Workflow Runs

Once the skill is installed, you don't need to mention `assetbin` by name. Whenever you ask for B-roll, icons, SFX, fonts, textures, or 3D models, the agent follows four rules automatically:

```text
1. assetbin doctor                                              # Check environment & available sources
2. assetbin find "<query>" --type video --category broll --json # Search local library first (offline)
3. assetbin search "<query>" --type video --ratio 9:16 --json   # Only if local miss → search 12 commercial sources
4. assetbin fetch <source:id> --json                            # Download, thumbnail, pHash-dedup, ingest into ~/.assetbin
5. assetbin get <id>                                            # Return absolute local path for FFmpeg / Remotion / Three.js
```

### Example Prompts You Can Give Your Agent

- _"Find a vertical 9:16 rainy night street B-roll and a short whoosh SFX for this transition, then cut a 5-second clip with FFmpeg."_
- _"Grab an open-source SVG lightning icon and a clean geometric sans font for our Remotion title card."_
- _"Pull a CC0 vintage astronomy illustration from Smithsonian for the intro background and include attribution in the credits."_
- _"Import these 3 local clips I downloaded from Pexels into my library with proper source and license metadata."_

## 4. Machine-Readable `--json` Contract

Every query command supports `--json` for deterministic agent parsing:

```json
{
  "q": "rain",
  "total": 1,
  "items": [
    {
      "id": "pixabay:5278",
      "type": "video",
      "category": "broll",
      "title": "rainy night street reflection",
      "path": "/Users/you/.assetbin/media/video/pixabay-5278.mp4",
      "duration": 61.46,
      "width": 1840,
      "height": 1034,
      "ratio": "16:9",
      "source": "pixabay",
      "license": "Pixabay Content License",
      "author": "waiguobox",
      "sourceUrl": "https://pixabay.com/videos/id-5278/"
    }
  ]
}
```

## 5. License Provenance & Guardrails

- **Local first**: `find` never touches the network; `search` never mutates your library.
- **Zero key fabrication**: Unconfigured providers are skipped automatically; if you want a keyed source (Pixabay, Smithsonian, Freesound, Pexels), the agent asks you to set it locally via `assetbin config set`.
- **Attribution preserved**: Every asset retains `source`, `author`, `sourceUrl`, and `license`. Manual imports preserve provenance via `assetbin add <file> --source ... --license ... --author ... --source-url ...`.

For full skill instructions, see [skills/assetbin/SKILL.md](../skills/assetbin/SKILL.md) and [skills/assetbin/references/cli.md](../skills/assetbin/references/cli.md).
