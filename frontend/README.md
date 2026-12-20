# Krillion Murphy frontend

```bash
cd frontend
npm install
npm run dev      # local dev server
npm run build    # typecheck + production build to dist/
```

Deploy on Cloudflare Pages: root directory `frontend`, build command `npm run build`, output directory `dist`.

Game tuning lives in `src/config/game.ts` (cycle length, round timer). Shared question data lives in `../data/descents/sample.json`.
