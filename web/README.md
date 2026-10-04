# EatScan

Lets use Computer Vision to do some cool scanning

## Local development

1. Configure and start the backend as described in `../backend/README.md`.
2. Set the backend `API_KEYS` value to a local development key.
3. Copy `.env.example` to `.env.local` and set `VITE_API_KEY` to the same
   development key. Set `VITE_API_BASE_URL` if the backend is not at the default
   `http://localhost:8000/api/v1`.
4. From `web/`, run `pnpm install` and `pnpm run dev`.

The frontend sends image-analysis requests to the backend; AI provider
credentials belong only in the backend environment. `VITE_API_KEY` is included
in the browser bundle and is therefore public. Use it only for local
development. For a public deployment, put a trusted server-side proxy between
the browser and backend and have that proxy add the backend `x-api-key` header;
do not put `API_KEYS` or an AI provider key in a `VITE_*` variable.
