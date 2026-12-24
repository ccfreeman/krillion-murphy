output "service_url" {
  description = "Public URL of the Cloud Run API (set as VITE_API_BASE_URL in the frontend)."
  value       = google_cloud_run_v2_service.api.uri
}

output "artifact_registry_url" {
  description = "Base path for pushing images."
  value       = "${var.region}-docker.pkg.dev/${var.project_id}/${google_artifact_registry_repository.api.repository_id}"
}

output "wif_provider_name" {
  description = "Set as the GCP_WORKLOAD_IDENTITY_PROVIDER repo variable."
  value       = google_iam_workload_identity_pool_provider.github.name
}

output "deployer_sa_email" {
  description = "Set as the GCP_DEPLOYER_SA repo variable."
  value       = google_service_account.deployer.email
}

output "terraform_sa_email" {
  description = "Set as the GCP_TERRAFORM_SA repo variable."
  value       = google_service_account.terraform.email
}

output "models_bucket_name" {
  description = "GCS bucket holding the fastembed model cache under fastembed/."
  value       = google_storage_bucket.models.name
}
