# Contributing to AssetBin

Thank you for your interest in contributing to **AssetBin**!

## Prerequisites

- **Node.js ≥ 20** (pure Node.js runtime; no Bun-specific APIs)
- **pnpm** (`corepack enable` or `npm i -g pnpm`)
- **FFmpeg** (optional, recommended for video probing and thumbnail tests)

## Local Setup

```sh
pnpm install
pnpm typecheck
pnpm test
pnpm lint
pnpm build
```

## Workspace Layout

- `packages/core` — SQLite + FTS5 schema/migrations, media ingestion, FFmpeg wrapper, sharp thumbnails & pHash, config/doctor checks
- `packages/providers` — Commercial-safe stock source adapters (`BaseProvider` + registry)
- `packages/server` — Local Hono HTTP API (`127.0.0.1` only) & static media serving
- `packages/web` — Vue 3 + Tailwind CSS read-only preview UI (EN/ZH i18n, dark/light theme)
- `packages/cli` — `assetbin` CLI entry point (`citty`) & single-package npm bundle (`tsup`)
- `skills/assetbin` — Agent Skill (`SKILL.md` + references)

## Adding a New Provider

AssetBin enforces strict commercial-safety standards. Before opening a PR for a new source:

1. **Commercial license guarantee**: Only allow CC0, Public Domain, MIT, Apache-2.0, ISC, OFL-1.1, CC-BY (without NC / ND / SA), or explicit royalty-free commercial licenses (like Mixkit / Pixabay / Pexels). Reject or filter out NC / ND / SA items at both API query and response parsing levels.
2. **Local download allowed**: Do not integrate APIs whose terms forbid downloading assets to local disk (for example, Unsplash API requires hotlinking).
3. **Never bundle API keys**: If a provider requires an API key or token, set `requiresKey = true`, implement `isConfigured()` and `configHint()`, and read credentials from `config.providers.<id>`. Unconfigured providers must be skipped gracefully during `search`.
4. **Accurate taxonomy**: Populate `type` (`video | image | audio | font | effect | model3d | code`) and `category` accurately so searches never pollute unrelated categories.
5. **Tests**: Add unit tests in `packages/providers/src/providers.test.ts` covering license filtering, URL selection, and registry registration.

## Before Submitting a PR

Run the full verification suite and make sure everything passes cleanly:

```sh
pnpm format
pnpm typecheck
pnpm test
pnpm lint
pnpm build
```

Please keep commits focused and clear. For significant architecture or taxonomy changes, open an issue first to discuss the design.
