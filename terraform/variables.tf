variable "auth0_domain" {
  description = "Auth0 canonical tenant domain"
  type        = string
}

variable "auth0_tf_client_id" {
  description = "Auth0 Terraform client ID"
  type        = string
}

variable "auth0_tf_client_secret" {
  description = "Auth0 Terraform client secret"
  type        = string
  sensitive   = true
}

variable "worker_callback_url" {
  description = "transfer session worker callback url"
  type        = string
}

/*
variable "auth0_custom_domain" {
  description = "Auth0 custom domain"
  type        = string
}

variable "base_url" {
  description = "Base URL where session transfer worker is deployed"
  type        = string
}
*/