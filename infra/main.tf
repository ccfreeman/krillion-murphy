locals {
  apis = [
    "run.googleapis.com",
    "artifactregistry.googleapis.com",
    "cloudresourcemanager.googleapis.com",
    "iam.googleapis.com",
    "iamcredentials.googleapis.com",
    "sts.googleapis.com",
    "serviceusage.googleapis.com",
    "secretmanager.googleapis.com",
  ]

  terraform_project_roles = [
    "roles/run.admin",
    "roles/artifactregistry.admin",
    "roles/resourcemanager.projectIamAdmin",
    "roles/iam.serviceAccountAdmin",
    "roles/iam.workloadIdentityPoolAdmin",
    "roles/serviceusage.serviceUsageAdmin",
    "roles/secretmanager.admin",
    "roles/storage.admin",
  ]
}

# ---------------------------------------------------------------------------
# APIs
# ---------------------------------------------------------------------------

resource "google_project_service" "apis" {
  for_each           = toset(local.apis)
  project            = var.project_id
  service            = each.value
  disable_on_destroy = false
}

# ---------------------------------------------------------------------------
# Artifact Registry
# ---------------------------------------------------------------------------

resource "google_artifact_registry_repository" "api" {
  project       = var.project_id
  location      = var.region
  repository_id = "krillion-murphy"
  format        = "DOCKER"
  description   = "Docker images for the Krillion Murphy backend"

  depends_on = [google_project_service.apis]
}

# ---------------------------------------------------------------------------
# Model bucket (fastembed ONNX cache, mirrored from Hugging Face)
# ---------------------------------------------------------------------------

# Holds gs://<project>-models/fastembed/. Populated by model-sync.yml, read by deploy-backend.yml.
resource "google_storage_bucket" "models" {
  name                        = "${var.project_id}-models"
  location                    = var.region
  uniform_bucket_level_access = true
  force_destroy               = false

  depends_on = [google_project_service.apis]
}

# ---------------------------------------------------------------------------
# Service accounts
# ---------------------------------------------------------------------------

# Identity the Cloud Run service runs as.
resource "google_service_account" "runtime" {
  account_id   = "krillion-murphy-runtime"
  display_name = "Krillion Murphy API runtime"

  depends_on = [google_project_service.apis]
}

# Used by GitHub Actions to build images and deploy app revisions.
resource "google_service_account" "deployer" {
  account_id   = "krillion-murphy-deployer"
  display_name = "Krillion Murphy deployer (GitHub Actions)"

  depends_on = [google_project_service.apis]
}

# Used by GitHub Actions to run Terraform. Broader than the deployer on purpose.
resource "google_service_account" "terraform" {
  account_id   = "krillion-murphy-terraform"
  display_name = "Krillion Murphy Terraform (GitHub Actions)"

  depends_on = [google_project_service.apis]
}

# Deployer can push images only to this Artifact Registry repository.
resource "google_artifact_registry_repository_iam_member" "deployer_ar_writer" {
  project    = var.project_id
  location   = var.region
  repository = google_artifact_registry_repository.api.repository_id
  role       = "roles/artifactregistry.writer"
  member     = "serviceAccount:${google_service_account.deployer.email}"
}

# Deployer can update only this Cloud Run service.
resource "google_cloud_run_v2_service_iam_member" "deployer_run_developer" {
  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.api.name
  role     = "roles/run.developer"
  member   = "serviceAccount:${google_service_account.deployer.email}"
}

# Deployer reads the model cache during seeding and image builds, and uploads it in model-sync.yml.
resource "google_storage_bucket_iam_member" "deployer_models" {
  bucket = google_storage_bucket.models.name
  role   = "roles/storage.objectAdmin"
  member = "serviceAccount:${google_service_account.deployer.email}"
}

# Deployer may attach the runtime SA to the Cloud Run service (actAs).
resource "google_service_account_iam_member" "deployer_actas_runtime" {
  service_account_id = google_service_account.runtime.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.deployer.email}"
}

resource "google_project_iam_member" "terraform" {
  for_each = toset(local.terraform_project_roles)
  project  = var.project_id
  role     = each.value
  member   = "serviceAccount:${google_service_account.terraform.email}"
}

# Terraform reads and writes state objects, and must read the bucket's IAM policy to refresh this binding.
resource "google_storage_bucket_iam_member" "terraform_state" {
  bucket = var.tf_state_bucket
  role   = "roles/storage.admin"
  member = "serviceAccount:${google_service_account.terraform.email}"
}

# Terraform's service account needs to be actAs-able for the runtime SA it manages.
resource "google_service_account_iam_member" "terraform_actas_runtime" {
  service_account_id = google_service_account.runtime.name
  role               = "roles/iam.serviceAccountUser"
  member             = "serviceAccount:${google_service_account.terraform.email}"
}

# ---------------------------------------------------------------------------
# Workload Identity Federation (GitHub Actions -> GCP, keyless)
# ---------------------------------------------------------------------------

resource "google_iam_workload_identity_pool" "github" {
  workload_identity_pool_id = "github"
  display_name              = "GitHub Actions"

  depends_on = [google_project_service.apis]
}

resource "google_iam_workload_identity_pool_provider" "github" {
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = "github-provider"
  display_name                       = "GitHub OIDC"

  attribute_mapping = {
    "google.subject"       = "assertion.sub"
    "attribute.repository" = "assertion.repository"
    "attribute.ref"        = "assertion.ref"
  }

  attribute_condition = "assertion.repository == '${var.github_repo}'"

  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }
}

resource "google_service_account_iam_member" "deployer_wif" {
  service_account_id = google_service_account.deployer.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.repository/${var.github_repo}"
}

resource "google_service_account_iam_member" "terraform_wif" {
  service_account_id = google_service_account.terraform.name
  role               = "roles/iam.workloadIdentityUser"
  member             = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.repository/${var.github_repo}"
}

# ---------------------------------------------------------------------------
# Secret Manager (Neon Postgres connection string)
# ---------------------------------------------------------------------------

# Terraform owns the secret container and its IAM. The secret VERSION is added out-of-band
# (see DEPLOYMENT.md) so the connection string never enters Terraform state.
resource "google_secret_manager_secret" "database_url" {
  secret_id = "database-url"

  replication {
    auto {}
  }

  depends_on = [google_project_service.apis]
}

resource "google_secret_manager_secret_iam_member" "runtime_database_url" {
  secret_id = google_secret_manager_secret.database_url.id
  role      = "roles/secretmanager.secretAccessor"
  member    = "serviceAccount:${google_service_account.runtime.email}"
}

# ---------------------------------------------------------------------------
# Cloud Run
# ---------------------------------------------------------------------------

resource "google_cloud_run_v2_service" "api" {
  name                = var.service_name
  location            = var.region
  ingress             = "INGRESS_TRAFFIC_ALL"
  deletion_protection = false

  template {
    service_account = google_service_account.runtime.email

    # Modest concurrency per instance so ONNX Runtime memory stays within the container limit.
    max_instance_request_concurrency = 20

    scaling {
      min_instance_count = 0
      max_instance_count = 2
    }

    containers {
      image = var.initial_image

      ports {
        container_port = 8080
      }

      # ONNX Runtime (fastembed) needs headroom beyond the Python baseline.
      resources {
        limits = {
          cpu    = "1"
          memory = "1Gi"
        }
      }

      env {
        name  = "ALLOWED_ORIGINS"
        value = var.allowed_origins
      }

      env {
        name = "DATABASE_URL"
        value_source {
          secret_key_ref {
            secret  = google_secret_manager_secret.database_url.secret_id
            version = "latest"
          }
        }
      }

      liveness_probe {
        http_get {
          path = "/health"
        }
      }
    }
  }

  # App deploys (GitHub Actions) own the image; Terraform owns everything else.
  lifecycle {
    ignore_changes = [template[0].containers[0].image]
  }

  depends_on = [google_project_service.apis]
}

# Public API: the frontend (Cloudflare Pages) calls it from the browser.
resource "google_cloud_run_v2_service_iam_member" "public" {
  project  = var.project_id
  location = var.region
  name     = google_cloud_run_v2_service.api.name
  role     = "roles/run.invoker"
  member   = "allUsers"
}
