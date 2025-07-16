.PHONY: compile build deploy lint format

SECRETS_FILE = .dev.vars

# Default target
compile:
	npm run compile

apply: deploy

deploy:
	npm run deploy

lint:
	npm run lint

fix:
	npm run lint:fix

format:
	npm run format

log:
	npx wrangler tail

update-cf-secrets:
	# Check if the secrets file exists before proceeding.
	@if [ ! -f $(SECRETS_FILE) ]; then \
		echo "Error: $(SECRETS_FILE) not found."; \
		exit 1; \
	fi

	@echo "Uploading secrets from $(SECRETS_FILE)..."
	@grep -v '^#' $(SECRETS_FILE) | grep -v '^$$' | while IFS='=' read -r key value; do \
		processed_value=$$(echo "$$value" | sed -e 's/^"//' -e 's/"$$//'); \
		echo "   -> Setting secret for $$key"; \
		echo "$$processed_value" | npx wrangler secret put "$$key"; \
	done

	@echo "Secrets uploaded. Deploying worker..."
	@wrangler deploy

	@echo "Deployment complete!"