terraform {
  required_version = ">= 1.9"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 6.0"
    }
  }

  # Bucket is supplied at init time so it isn't hardcoded:
  #   terraform init -backend-config="bucket=<your-state-bucket>"
  backend "gcs" {
    prefix = "krillion-murphy/infra"
  }
}

provider "google" {
  project = var.project_id
  region  = var.region
}
