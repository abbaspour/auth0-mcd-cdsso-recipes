# Auth0 Client for Session Transfer
resource "auth0_client" "session_transfer" {
  name                       = "cdsso-session-transfer"
  description                = "Client for Cross-Domain SSO Session Transfer"
  app_type                   = "regular_web"
  is_first_party             = true
  oidc_conformant            = true

  # Additional settings can be added as needed
  # For example:
  callbacks = [
    "${var.base_url}/auth/callback"
  ]

  # allowed_origins = ["https://example.com"]
  # web_origins = ["https://example.com"]
  # allowed_logout_urls = ["https://example.com/logout"]
}

# Configuring none as an authentication method.
resource "auth0_client_credentials" "session_transfer_native" {
  client_id = auth0_client.session_transfer.id
  authentication_method = "client_secret_post"
}

# Data source to get the client secret
data "auth0_client" "session_transfer_data" {
  client_id = auth0_client.session_transfer.client_id
}

# Generate a random 32-character string for SESSION_SECRET
resource "random_password" "session_secret" {
  length  = 32
  special = false
}

# Create .dev.vars file for Cloudflare Workers - run `make update-cf-secrets` to update Cloudflare
resource "local_file" "dev_vars" {
  filename = "${path.module}/../02-session-transfer/.env"
  file_permission = "600"
  content  = <<-EOT
AUTH0_DOMAIN=${var.auth0_custom_domain}
AUTH0_CLIENT_ID=${auth0_client.session_transfer.client_id}
AUTH0_CLIENT_SECRET=${data.auth0_client.session_transfer_data.client_secret}
BASE_URL=${var.base_url}
SESSION_SECRET=${random_password.session_secret.result}
EOT
}

output "session-transfer-client_id" {
  value = auth0_client.session_transfer.client_id
}
