all: build

build:
	npm run build

dev:
	npm run start

deploy:
	npx wrangler deploy

log:
	npx wrangler tail


.PHONY: build

help:
	@echo "Available targets:"
	@echo "  all (default) - Build the project"
	@echo "  build         - Build the project"
	@echo "  dev           - start local dev"
	@echo "  help          - Show this help message"