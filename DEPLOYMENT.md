# Deployment & CI/CD

Living documentation for how the frontend and backend are built, configured, and deployed.

## Overview

Both services auto-deploy on pushes to `main`:

- **Frontend (`frontend/`)**: Cloudflare Pages
- **Backend (`backend/`)**: Google Cloud Run, built and deployed via a Cloud Build trigger

---

## Frontend (Cloudflare Pages)

- **Source**: `frontend/`
- **Trigger**: Push to `main`
- **Build command**: `npm run build` (outputs to `frontend/dist`)
- **Environment variables**:
  - `VITE_API_BASE_URL`: Base URL of the deployed Cloud Run backend service

---

## Backend (Google Cloud Run)

- **Source**: `backend/`
- **Trigger**: Cloud Build trigger connected to this GitHub repository on pushes to `main`
- **Build**: Docker (`backend/Dockerfile`, build context `backend/`)
- **Runtime**: Python 3.14 + `uv`, serving FastAPI via `uvicorn` on port `8080`
- **Health check**: `GET /health` → `{"status": "ok"}`
- **Environment variables**:
  - `ALLOWED_ORIGINS`: Comma-separated list of allowed CORS origins (e.g. Cloudflare Pages URL; defaults to `http://localhost:5173`)

### GCP Resources & Setup

1. **GCP Project**: Created and linked to this GitHub repo in Cloud Build.
2. **Artifact Registry**: Docker repository storing built backend images.
3. **Cloud Build Trigger**: Watches `main`, builds `backend/Dockerfile`, pushes to Artifact Registry, and deploys a new Cloud Run revision.
4. **Cloud Build Service Account (GSA)** — least-privilege IAM roles:

| Role | Scope | Purpose |
| --- | --- | --- |
| `roles/artifactregistry.writer` | Artifact Registry Repo (resource-level) | Lets the build push the built Docker image to the repository. |
| `roles/run.developer` | Project (or specific Cloud Run service) | Allows creating and updating Cloud Run revisions. |
| `roles/iam.serviceAccountUser` | Runtime GSA (resource-level) | Lets Cloud Build attach the runtime service account to the Cloud Run service (`iam.serviceAccounts.actAs`). |
| `roles/logging.logWriter` | Project | Allows Cloud Build to stream build logs to Cloud Logging. |

---

## Planned Additions

- **Database & migrations**: Postgres (Neon or Cloud SQL) + versioned schema migrations
- **Scraper**: Scheduled Cloud Run Job (`scraper/`)
