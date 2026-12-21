# Krillion Murphy

A reverse-trivia descent game. You are a reincarnated krill sinking through the ocean, answering questions about your past life as Cillian Murphy. Close answers earn insight (and depth); the whale is waiting at the bottom.

## Repo layout

- `frontend/`: Vite + React + TypeScript POC (the game UI). Mocks scoring in the browser for now.
- `data/descents/`: Question data (`sample.json`). Shared by the frontend today and the backend/scraper later.
- `backend/`: Planned FastAPI scoring service (see its README).
- `scraper/`: Planned pipeline that drafts new tiered questions. Not implemented yet.
- `docs/`: Design notes and the original concept write-up.

## Running the frontend

```bash
cd frontend
npm install
npm run dev      # local dev server
npm run build    # typecheck + production build to dist/
```

Game tuning lives in `frontend/src/config/game.ts`. Question data lives in `data/descents/sample.json`, which the frontend imports directly.
