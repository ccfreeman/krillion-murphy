# Deployment & CI/CD

Living documentation for how the frontend and backend are built, configured, and deployed.

## Overview

| Concern | Tool | Source |
| --- | --- | --- |
| GCP infrastructure (APIs, Artifact Registry, service accounts, WIF, Cloud Run service) | Terraform | `infra/` |
| Backend app deploys (build image, roll out Cloud Run) | GitHub Actions | `.github/workflows/deploy-backend.yml` |
| Terraform plan/apply | GitHub Actions | `.github/workflows/terraform.yml` |
| Frontend | Cloudflare Pages | `frontend/` (auto-deploys on push to `main`) |

Cloud Build triggers are no longer used. Remove any existing trigger in the Cloud Build console.

All GitHub Actions authenticate to GCP with **Workload Identity Federation** (no service account keys are stored anywhere).

```mermaid
flowchart LR
    PR[Pull request] -->|"infra/**"| TFWF[terraform.yml]
    Main[Push to main] -->|"infra/**"| TFWF
    Main -->|"backend/**"| DeployWF[deploy-backend.yml]
    Manual[Manual run on any branch] --> DeployWF
    TFWF -->|"WIF, terraform SA"| TF[Terraform]
    TF --> GCP["APIs, AR, IAM, WIF, Cloud Run service"]
    TF -->|"state"| State["GCS bucket (tfstate)"]
    DeployWF -->|"WIF, deployer SA"| AR[Artifact Registry]
    DeployWF -->|"main: live"| Prod[Cloud Run revision, 100 percent traffic]
    DeployWF -->|"other branches: no traffic plus tag"| Preview[Cloud Run tagged revision]
```

---

## Backend (Google Cloud Run)

- **Source**: `backend/` (Python 3.14, `uv`, FastAPI on `uvicorn`, port `8080`)
- **Health check**: `GET /health` returns `{"status": "ok"}`
- **Service**: `krillion-murphy-api` in `us-central1`, `min-instances=0`, `max-instances=2`, public invocation
- **Env vars**: `ALLOWED_ORIGINS` (set via the `ALLOWED_ORIGINS` repo variable and Terraform)

### Infrastructure (`infra/`)

Terraform owns:

- Enabled APIs
- Artifact Registry Docker repo `krillion-murphy` (`us-central1`)
- Runtime SA `krillion-murphy-runtime` (attached to Cloud Run)
- Deployer SA `krillion-murphy-deployer` (used by app deploys)
- Terraform SA `krillion-murphy-terraform` (used by the Terraform workflow)
- Workload Identity Pool `github` and provider `github-provider`, restricted to `ccfreeman/krillion-murphy`
- Cloud Run v2 service and its public `roles/run.invoker` binding

Terraform intentionally ignores the container image (`lifecycle.ignore_changes`), so app deploys do not get reverted.

#### Deployer SA roles

| Role | Scope | Purpose |
| --- | --- | --- |
| `roles/run.developer` | Cloud Run service (`krillion-murphy-api`) | Create and update Cloud Run revisions. |
| `roles/artifactregistry.writer` | Artifact Registry repo (`krillion-murphy`) | Push built images. |
| `roles/iam.serviceAccountUser` | Runtime SA | Attach the runtime SA to the Cloud Run service (`actAs`). |

#### Terraform SA roles

Scoped to the services managed in `infra/`: `roles/run.admin`, `roles/artifactregistry.admin`, `roles/resourcemanager.projectIamAdmin`, `roles/iam.serviceAccountAdmin`, `roles/iam.workloadIdentityPoolAdmin`, `roles/serviceusage.serviceUsageAdmin`, plus `roles/storage.objectAdmin` on the state bucket.

### Workflows

**`deploy-backend.yml`**

- `push` to `main` touching `backend/**`: builds `backend/Dockerfile`, pushes to Artifact Registry, and deploys a live revision.
- `workflow_dispatch` on any branch: builds and pushes the image, then deploys with `--no-traffic --tag branch-<sanitized-branch>`. The preview is reachable at `https://branch-<sanitized-branch>---<service-url-host>`.

**`terraform.yml`**

- `pull_request` touching `infra/**`: `fmt -check`, `init`, `validate`, `plan`.
- `push` to `main` touching `infra/**`: `fmt -check`, `init`, `validate`, `apply -auto-approve`.
- `workflow_dispatch`: `fmt -check`, `init`, `validate`. Apply runs only on `main`.

---

## Frontend (Cloudflare Pages)

- **Source**: `frontend/`
- **Trigger**: Push to `main`
- **Build command**: `npm run build` (outputs to `frontend/dist`)
- **Env var**: `VITE_API_BASE_URL` = the Cloud Run service URL (`service_url` Terraform output)

---

## Repo configuration

### GitHub repo variables (Settings → Secrets and variables → Actions → Variables)

| Name | Value |
| --- | --- |
| `GCP_PROJECT_ID` | GCP project ID |
| `GCP_REGION` | `us-central1` |
| `TF_STATE_BUCKET` | Name of the GCS state bucket (bootstrap step 1) |
| `ALLOWED_ORIGINS` | Comma-separated CORS origins, e.g. the Cloudflare Pages URL |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | `wif_provider_name` output |
| `GCP_DEPLOYER_SA` | `deployer_sa_email` output |
| `GCP_TERRAFORM_SA` | `terraform_sa_email` output |

None of these are secret. Authentication is keyless through WIF.

---

## Bootstrap (one-time)

Terraform cannot create its own state bucket or the service account it runs as, so these steps are done once by hand with your own gcloud identity.

1. **Create the state bucket**
   ```bash
   gcloud storage buckets create gs://<tf-state-bucket> \
     --project=<project-id> --location=us-central1 --uniform-bucket-level-access
   gcloud storage buckets update gs://<tf-state-bucket> --versioning
   ```
2. **Initial apply from your machine**
   ```bash
   cd infra
   gcloud auth application-default login
   terraform init -backend-config="bucket=<tf-state-bucket>"
   terraform apply \
     -var="project_id=<project-id>" \
     -var="tf_state_bucket=<tf-state-bucket>"
   ```
   The first apply creates the terraform SA and its roles. Subsequent runs happen in GitHub Actions.
3. **Set repo variables** from the outputs printed by step 2 (see table above).
4. **Remove the old Cloud Build trigger** in the Cloud Build console.
5. **Merge to `main`**. `deploy-backend.yml` runs. Check `<service_url>/health`.

If the Cloud Run service already exists from earlier console work, import it first:
```bash
terraform import google_cloud_run_v2_service.api \
  projects/<project-id>/locations/us-central1/services/krillion-murphy-api
```

---

## Database (Neon Postgres)

- **Project**: Neon project `calm-sky-94432233` (one shared database for every game; rows are tenanted by `game_slug`).
- **Schema**: owned by Alembic in `backend/alembic/`. Apply with `cd backend && DATABASE_URL=... uv run alembic upgrade head`.
- **Runtime**: Cloud Run reads `DATABASE_URL` from Secret Manager secret `database-url` (`value_source`, version `latest`). Terraform manages the secret and its IAM, but not the value.
- **CI**: `deploy-backend.yml` runs on GitHub-hosted runners, so migrations and seeding work without VPN access or local port-5432 connectivity to Neon. On every push to `main` touching `backend/**` or `data/descents/**` it runs:
  1. `pytest`
  2. `alembic upgrade head`
  3. `seed --game <slug>` for each manifest in `backend/games/`
  4. Docker build and Cloud Run deploy

  Migrations and seeding run only on `main`, so preview branches never touch production data.
- **DB-only runs**: trigger `Deploy Backend` manually with `db_only: true` to run tests, migrations, and seeding without rebuilding or redeploying Cloud Run. This only applies migrations and seeds on `main`.
- **Seeding**: idempotent. Each run upserts the game row and replaces that descent's questions from `data/descents/*.json`.
- **Local runs (optional)**: `cd backend && DATABASE_URL=... uv run alembic upgrade head && uv run python -m seed --game krillion-murphy`. These need direct access to Neon on port 5432, which corporate VPNs often block.
- **Which URL goes where**:
  - GitHub secret `DATABASE_URL`: the **unpooled** Neon URL (`DATABASE_URL_UNPOOLED` in `.env.local` at the repo root). Recommended for DDL migrations.
  - GCP Secret Manager `database-url`: the **pooled** URL (`DATABASE_URL`). Cloud Run runtime connections go through the pooler.

### Bootstrap order for the secret (one-time)

Cloud Run cannot start a revision that references a secret with no versions, so do this before the first apply that adds `DATABASE_URL`:

1. Create the secret container: `cd infra && terraform apply -target=google_secret_manager_secret.database_url -target=google_secret_manager_secret_iam_member.runtime_database_url -var=...` (same vars as the bootstrap apply).
2. Add the connection string as a version (use the **pooled or direct** Neon URL with `sslmode=require`; do not paste it in chat or commit it):
   ```bash
   printf '%s' "$NEON_DATABASE_URL" | gcloud secrets versions add database-url --data-file=-
   ```
3. Run the full `terraform apply`.
4. Add the **unpooled** URL as the `DATABASE_URL` **GitHub Actions secret** (Settings → Secrets and variables → Actions → Secrets).
5. Run `Deploy Backend` manually with `db_only: true` on `main` to apply migrations and seed `krillion-murphy`. Then check the run logs and `<service_url>/api/games`.

## Embedding model (fastembed ONNX, GCS mirror)

Semantic scoring uses `BAAI/bge-small-en-v1.5` (384-dim) through `fastembed`. Hugging Face blocks some networks, so the model is mirrored into GCS, and nothing else downloads it.

- **Bucket**: `gs://<project>-models` (Terraform: `google_storage_bucket.models`). Model files live under `fastembed/`.
- **Mirror (one-time, manual)**: run **Model Sync** (`model-sync.yml`) from the Actions tab. It downloads the model from Hugging Face, checks for 384-dim output, and uploads the cache with `gcloud storage rsync`. Rerun it only if the model changes.
- **Deploy**: `deploy-backend.yml` runs `gcloud storage rsync` to fetch the cache into `backend/model_cache/` before seeding and before `docker build`. The Dockerfile copies that directory to `/opt/fastembed_cache`. Seeding and Cloud Run both run with `FASTEMBED_LOCAL_ONLY=1`, so neither contacts Hugging Face.
- **Local dev (optional, behind VPN)**: fetch the cache from GCS, then point fastembed at it:
  ```bash
  gcloud storage rsync --recursive gs://<project>-models/fastembed ~/.cache/fastembed
  export FASTEMBED_CACHE_PATH=~/.cache/fastembed FASTEMBED_LOCAL_ONLY=1
  ```
  `backend/model_cache/` is git-ignored, so a local copy there is never committed.

## Planned Additions

- **Scraper**: Scheduled Cloud Run Job (`scraper/`) that drafts tiered questions per game. Not started.
