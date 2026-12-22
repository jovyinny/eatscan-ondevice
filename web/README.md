# EatScan web

Scans food labels in the browser. Models download from the shared catalog in `../models` and run on the device, so no backend is needed.

## Develop

```sh
pnpm install
pnpm dev
```

`pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build` match CI.

## Layout

- `src/screens`: Home, Task, Models and a dev-only States gallery.
- `src/components`: shared UI parts, the Sprout mascot and Material Rounded icons.
- `src/lib`: catalog, model store (browser Cache Storage, SHA-256 checked), router and design tokens.

Colours and artwork come from `../design`, the same source the Android app builds from.
