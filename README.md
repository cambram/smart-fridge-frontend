# Smart Fridge frontend

The dashboard for the Smart Fridge. It shows what is in the fridge, freezer and pantry, how fresh it
is, and which scanned products still need details. It updates live when a scan happens.

Stack: React, TypeScript, Vite, TanStack Query, and `EventSource` for live updates. The backend lives
in the `smart-fridge-backend` repo. In production FastAPI serves this app's `dist/` at `/`.

## Prerequisites

- Node 24
- The backend running on `localhost:8000` (see the backend repo's README)

## Commands

```bash
npm install
npm run dev        # http://localhost:5173, proxies /api to http://localhost:8000
npm run gen:api    # regenerate src/api/types.ts from the running backend's OpenAPI schema
npm run typecheck
npm run build      # typecheck, then build into dist/
npm test           # unit tests for the freshness rules (node --test, no extra packages)
./deploy.sh        # build here, copy dist/ to the Pi (ssh host "fridge"), swap it in
```

Run `npm run gen:api` whenever the backend's models change, and commit the result.

## What `deploy.sh` does

Builds on this machine (the Pi cannot), copies `dist/` to `~/fridge-web.new` on the Pi, then swaps it
in as `~/fridge-web`. The old build is kept as `~/fridge-web.old`. No restart is needed. It does not
deploy the backend.

## Note

This repo sits inside OneDrive, which can lock files in `node_modules` while it syncs. If `npm install`
fails with file-lock errors, pause OneDrive sync or move the repo outside OneDrive.
