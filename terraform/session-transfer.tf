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
    var.worker_callback_url
  ]

  grant_types = [
    "authorization_code",
    "refresh_token"
  ]
  session_transfer {
    can_create_session_transfer_token = true
    enforce_device_binding            = "none"
    allow_refresh_token               = true
  }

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

# Create .dev.vars file for Cloudflare Workers - run `make update-cf-secrets` to update Cloudflare
resource "local_file" "dev_vars" {
  filename = "${path.module}/../02-session-transfer/.env"
  file_permission = "600"
  content  = <<-EOT
AUTH0_DOMAIN=${var.auth0_domain}
AUTH0_CLIENT_ID=${auth0_client.session_transfer.client_id}
AUTH0_CLIENT_SECRET=${data.auth0_client.session_transfer_data.client_secret}
EOT
}

output "session-transfer-client_id" {
  value = auth0_client.session_transfer.client_id
}

resource "auth0_client" "session-transfer-spa-app" {
  name = "session-transfer-spa-app"
  app_type = "spa"

  is_first_party             = true
  oidc_conformant            = true

  # Additional settings can be added as needed
  # For example:
  callbacks = [
    "https://app.st.authlab.work",
    "https://app.st.authlab.work/login",
    "https://app.st.abbaspour.net",
    "https://app.st.abbaspour.net/login",
  ]

  web_origins = [
    "https://app.st.authlab.work",
    "https://app.st.abbaspour.net",
    "https://st-spa.abbaspour.workers.dev"
  ]

  allowed_logout_urls = [
    "https://app.st.authlab.work",
    "https://app.st.abbaspour.net",
    "https://st-spa.abbaspour.workers.dev"
  ]

  allowed_origins = [
    "https://app.st.authlab.work",
    "https://app.st.abbaspour.net",
    "https://st-spa.abbaspour.workers.dev"
  ]

  session_transfer {
    allowed_authentication_methods = ["query"]
  }

}

# Create .dev.vars file for Cloudflare Workers - run `make update-cf-secrets` to update Cloudflare
resource "local_file" "auth-config" {
  filename = "${path.module}/../spa/public/config.json"
  file_permission = "600"
  content  = <<-EOT
{
  "auth0": {
    "clientId": "${auth0_client.session-transfer-spa-app.client_id}",
    "audience": "api://jobs.saas"
  }
}
EOT
}

output "session-transfer-spa" {
  value = auth0_client.session-transfer-spa-app.client_id
}
