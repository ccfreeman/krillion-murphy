variable "project_id" {
  description = "GCP project ID."
  type        = string
}

variable "region" {
  description = "Region for Cloud Run and Artifact Registry."
  type        = string
  default     = "us-central1"
}

variable "service_name" {
  description = "Cloud Run service name."
  type        = string
  default     = "krillion-murphy-api"
}

variable "github_repo" {
  description = "GitHub repo (owner/name) allowed to authenticate via Workload Identity Federation."
  type        = string
  default     = "ccfreeman/krillion-murphy"
}

variable "allowed_origins" {
  description = "Comma-separated CORS origins passed to the API as ALLOWED_ORIGINS."
  type        = string
  default     = "http://localhost:5173"
}

variable "tf_state_bucket" {
  description = "GCS bucket holding Terraform state. Created manually during bootstrap."
  type        = string
}

variable "initial_image" {
  description = "Placeholder image used on first create. App deploys replace the image afterwards (ignored by Terraform)."
  type        = string
  default     = "us-docker.pkg.dev/cloudrun/container/hello"
}
