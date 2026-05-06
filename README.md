# 2D Game Engine (Phaser + ECS)

Production-oriented, **data-driven** 2D engine: **Phaser 3** handles rendering, browser input, and texture management; a lightweight **ECS** (`World`, systems scheduler) owns gameplay simulation, JSON content, and custom **AABB** physics.

## Features

- JSON levels, sprites, and animation manifests with **Zod** validation
- Systems: input → movement → gravity → integration → **collision** → animation → Phaser sync
- **Demos**: side-scrolling platformer and top-down maze
- TypeScript **strict** mode

## Quick start

```bash
npm install
npm run dev:platformer
# or
npm run dev:topdown
```

Controls: **WASD** / arrows, **Space** to jump (platformer).

## Repository layout

| Path | Purpose |
|------|---------|
| `src/engine.ts` | `Engine` bootstrap, scheduler, Phaser wiring |
| `src/ecs/` | Components, systems, `World` |
| `src/rendering/phaser/` | Host `EngineScene`, game factory |
| `src/loaders/` | JSON loaders + Zod schemas |
| `examples/` | Runnable Vite demos |
| `tests/` | Vitest unit tests |
| `ARCHITECTURE.md` | Deep design notes |

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Root Vite (library playground placeholder) |
| `npm run dev:platformer` | Platformer demo |
| `npm run dev:topdown` | Top-down demo |
| `npm test` | Vitest |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run build` | `tsc` library emit + Vite build (root) |

## License

MIT — see `LICENSE`.
