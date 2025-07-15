# Auth0 Client for Session Transfer
resource "auth0_client" "session_transfer" {
  name                       = "cdsso-session-transfer"
  description                = "Client for Cross-Domain SSO Session Transfer"
  app_type                   = "regular_web"
  is_first_party             = true
  oidc_conformant            = true

  # Additional settings can be added as needed
  # For example:
  # callbacks = ["https://example.com/callback"]
  # allowed_origins = ["https://example.com"]
  # web_origins = ["https://example.com"]
  # allowed_logout_urls = ["https://example.com/logout"]
}

# Configuring none as an authentication method.
resource "auth0_client_credentials" "session_transfer_native" {
  client_id = auth0_client.session_transfer.id
  authentication_method = "client_secret_post"
}


output "session-transfer-client_id" {
  value = auth0_client.session_transfer.client_id
}