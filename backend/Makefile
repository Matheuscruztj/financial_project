# Observability Makefile - OpenTelemetry + Prometheus + Grafana + Loki + Tempo

.PHONY: help setup start stop status logs urls queries cleanup install build test

# Main commands
help: ## Show help
	@echo "Available commands:"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-15s\033[0m %s\n", $$1, $$2}'

setup: ## Setup and start all observability services
	@./scripts/setup-observability.sh setup

start: ## Start services
	@./scripts/setup-observability.sh start

stop: ## Stop services
	@./scripts/setup-observability.sh stop

status: ## Check services status
	@./scripts/setup-observability.sh status

logs: ## Tail logs in real time
	@./scripts/setup-observability.sh logs

urls: ## Show access URLs
	@./scripts/setup-observability.sh urls

queries: ## Show useful Prometheus queries
	@./scripts/setup-observability.sh queries

# End-to-end telemetry verification
telemetry-check: ## Verify communication: OpenTelemetry, Prometheus, Tempo and Loki
	@echo "Checking OpenTelemetry in backend"
	@docker-compose logs app | grep -i "OpenTelemetry initialized" | tail -n 2 || true
	@echo "\nChecking Prometheus targets"
	@curl -s http://localhost:9090/api/v1/targets | sed -n '1,200p'
	@echo "\nAPI metrics sample (/api/metrics)"
	@curl -s http://localhost:30001/api/metrics | head -n 40
	@echo "\nHTTP requests rate (Prometheus)"
	@curl -s "http://localhost:9090/api/v1/query?query=rate(http_requests_total%5B1m%5D)"
	@echo "\nChecking Tempo metrics (spans ingestion)"
	@curl -s http://localhost:3200/metrics | grep -E 'tempo_distributor_spans_received_total|tempo_ingester_traces_inserted_total' | head -n 10 || true
	@echo "\nChecking Loki metrics (log ingestion via Promtail)"
	@curl -s http://localhost:3100/metrics | grep -E 'loki_ingester_ingested_lines_total' | head -n 10 || true

# Inspect Prometheus targets
prometheus-targets: ## Show active Prometheus targets
	@echo "Querying Prometheus targets"
	@curl -s http://localhost:9090/api/v1/targets | sed -n '1,200p'

# Grafana health
grafana-health: ## Check Grafana health
	@echo "Checking Grafana health"
	@curl -s http://localhost:13000/api/health | sed -n '1,200p'

cleanup: ## Clean up everything (containers and volumes)
	@./scripts/setup-observability.sh cleanup

# Development commands
install: ## Install dependencies
	npm install

build: ## Build application
	npm run build

test: ## Run tests
	npm test

# Docker commands
docker-build: ## Build Docker images
	docker-compose build

docker-up: ## Start Docker services
	docker-compose up -d

docker-down: ## Stop Docker services
	docker-compose down

docker-logs: ## Tail Docker logs
	docker-compose logs -f

# Load testing (k6)
load-health: ## Run k6 load test on /api/health (params: VUS,DURATION,API_URL)
	@echo "Running k6 (health) against API"
	@VUS=$${VUS:-50} ; DURATION=$${DURATION:-45s} ; \
	API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$$VUS -e DURATION=$$DURATION -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/health.js

load-login: ## Run k6 login load test (params: VUS,DURATION,API_URL)
	@echo "Running k6 (login) against API"
	@VUS=$${VUS:-40} ; DURATION=$${DURATION:-40s} ; \
	API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$$VUS -e DURATION=$$DURATION -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/login.js

load-login-only: ## Run k6 login-only load test (params: VUS,DURATION,API_URL,USERS)
	@echo "Running k6 (login-only) against API"
	@VUS=$${VUS:-30} ; DURATION=$${DURATION:-30s} ; USERS=$${USERS:-30} ; \
	API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$$VUS -e DURATION=$$DURATION -e USERS=$$USERS -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/login_only.js

load-accounts: ## Run k6 accounts load test (params: VUS,DURATION,API_URL)
	@echo "Running k6 (accounts) against API"
	@VUS=$${VUS:-30} ; DURATION=$${DURATION:-30s} ; \
	API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$$VUS -e DURATION=$$DURATION -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/accounts.js

load-transactions: ## Run k6 transactions load test (params: VUS,DURATION,API_URL)
	@echo "Running k6 (transactions) against API"
	@VUS=$${VUS:-20} ; DURATION=$${DURATION:-30s} ; \
	API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$$VUS -e DURATION=$$DURATION -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/transactions.js

load-investments: ## Run k6 investments load test (params: VUS,DURATION,API_URL)
	@echo "Running k6 (investments) against API"
	@VUS=$${VUS:-15} ; DURATION=$${DURATION:-30s} ; \
	API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$$VUS -e DURATION=$$DURATION -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/investments.js

load-dashboard: ## Run k6 dashboard load test (params: VUS,DURATION,API_URL)
	@echo "Running k6 (dashboard) against API"
	@VUS=$${VUS:-20} ; DURATION=$${DURATION:-30s} ; \
	API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$$VUS -e DURATION=$$DURATION -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/dashboard.js

load-portfolio: ## Run k6 portfolio load test (params: VUS,DURATION,API_URL)
	@echo "Running k6 (portfolio) against API"
	@VUS=$${VUS:-15} ; DURATION=$${DURATION:-30s} ; \
	API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$$VUS -e DURATION=$$DURATION -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/portfolio.js

load-aggregation: ## Run k6 aggregation load test (params: VUS,DURATION,API_URL)
	@echo "Running k6 (aggregation) against API"
	@VUS=$${VUS:-10} ; DURATION=$${DURATION:-30s} ; \
	API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$$VUS -e DURATION=$$DURATION -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/aggregation.js

load-assets: ## Run k6 assets load test (params: VUS,DURATION,API_URL)
	@echo "Running k6 (assets) against API"
	@VUS=$${VUS:-10} ; DURATION=$${DURATION:-30s} ; \
	API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$$VUS -e DURATION=$$DURATION -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/assets.js

load-scheduled: ## Run k6 scheduled transactions load test (params: VUS,DURATION,API_URL)
	@echo "Running k6 (scheduled-transactions) against API"
	@VUS=$${VUS:-10} ; DURATION=$${DURATION:-30s} ; \
	API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$$VUS -e DURATION=$$DURATION -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/scheduled.js

# Run all load tests (param: API_URL)
load-all: ## Run full k6 suite (health, login, accounts, transactions, investments, dashboard, portfolio, aggregation, assets, scheduled)
	@echo "Running full k6 suite"
	@API_URL=$${API_URL:-http://host.docker.internal:30001} ; \
	echo "Warming up upstream (health x5 + register/login x2)" ; \
	for i in 1 2 3 4 5; do curl -s $$API_URL/api/health >/dev/null ; sleep 0.5 ; done ; \
	EMAIL="warm.$$(date +%s)@example.com" ; PASS="Password123!" ; \
	curl -s -X POST $$API_URL/api/auth/register -H 'Content-Type: application/json' --data '{"name":"Warm","email":"'"$$EMAIL"'","password":"'"$$PASS"'"}' >/dev/null || true ; \
	curl -s -X POST $$API_URL/api/auth/login -H 'Content-Type: application/json' --data '{"email":"'"$$EMAIL"'","password":"'"$$PASS"'"}' >/dev/null || true ; \
	echo "Waiting 5s before k6 to ensure backend readiness" ; \
	sleep 5 ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$${VUS:-20} -e DURATION=$${DURATION:-30s} -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/health.js || true ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$${VUS:-40} -e DURATION=$${DURATION:-40s} -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/login.js || true ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$${VUS:-30} -e DURATION=$${DURATION:-30s} -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/accounts.js || true ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$${VUS:-20} -e DURATION=$${DURATION:-30s} -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/transactions.js || true ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$${VUS:-15} -e DURATION=$${DURATION:-30s} -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/investments.js || true ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$${VUS:-20} -e DURATION=$${DURATION:-30s} -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/dashboard.js || true ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$${VUS:-15} -e DURATION=$${DURATION:-30s} -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/portfolio.js || true ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$${VUS:-10} -e DURATION=$${DURATION:-30s} -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/aggregation.js || true ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$${VUS:-10} -e DURATION=$${DURATION:-30s} -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/assets.js || true ; \
	docker run --rm --add-host=host.docker.internal:host-gateway -e BASE_URL=$$API_URL -e VUS=$${VUS:-10} -e DURATION=$${DURATION:-30s} -v $(CURDIR)/../load:/scripts grafana/k6 run /scripts/scheduled.js || true

load-all-with-telemetry: ## Run full k6 suite and then check end-to-end telemetry
	@$(MAKE) load-all API_URL=$${API_URL}
	@$(MAKE) telemetry-check

load-all-local: ## Run full k6 suite with local CLI (param: API_URL)
	@echo "Running full k6 suite (local)"
	@API_URL=$${API_URL:-http://localhost:30001} ; \
	if ! command -v k6 >/dev/null; then echo "k6 not found. Install: https://k6.io/docs/get-started/installation/"; exit 127; fi ; \
	k6 run -e BASE_URL=$$API_URL $(CURDIR)/../load/health.js ; \
	k6 run -e BASE_URL=$$API_URL $(CURDIR)/../load/login.js ; \
	k6 run -e BASE_URL=$$API_URL $(CURDIR)/../load/accounts.js ; \
	k6 run -e BASE_URL=$$API_URL $(CURDIR)/../load/transactions.js ; \
	k6 run -e BASE_URL=$$API_URL $(CURDIR)/../load/investments.js ; \
	k6 run -e BASE_URL=$$API_URL $(CURDIR)/../load/dashboard.js ; \
	k6 run -e BASE_URL=$$API_URL $(CURDIR)/../load/portfolio.js ; \
	k6 run -e BASE_URL=$$API_URL $(CURDIR)/../load/aggregation.js ; \
	k6 run -e BASE_URL=$$API_URL $(CURDIR)/../load/assets.js ; \
	k6 run -e BASE_URL=$$API_URL $(CURDIR)/../load/scheduled.js

# Local development commands
dev: ## Run in development mode
	npm run dev

# Monitoring commands
metrics: ## View application metrics
	@echo "Metrics available at: http://localhost:30001/api/metrics"
	@curl -s http://localhost:30001/api/metrics | head -20

health: ## View application health check
	@echo "Health check:"
	@curl -s http://localhost:30001/api/health | sed -n '1,200p'

# Documentation commands
docs: ## Open API documentation
	@echo "Documentation available at: http://localhost:30001/api-docs"
	@if command -v xdg-open > /dev/null; then xdg-open http://localhost:30001/api-docs; fi

grafana: ## Open Grafana
	@echo "Grafana available at: http://localhost:13000 (admin/admin)"
	@if command -v xdg-open > /dev/null; then xdg-open http://localhost:13000; fi

prometheus: ## Open Prometheus
	@echo "Prometheus available at: http://localhost:9090"
	@if command -v xdg-open > /dev/null; then xdg-open http://localhost:9090; fi

loki: ## Open Loki
	@echo "Loki available at: http://localhost:3100"
	@if command -v xdg-open > /dev/null; then xdg-open http://localhost:3100; fi

tempo: ## Open Tempo
	@echo "Tempo available at: http://localhost:3200"
	@if command -v xdg-open > /dev/null; then xdg-open http://localhost:3200; fi

# Observability shortcuts
observability: ## Open all observability dashboards
	@echo "🔍 Opening observability dashboards..."
	@echo "📊 Grafana: http://localhost:13000 (admin/admin)"
	@echo "📈 Prometheus: http://localhost:9090"
	@echo "📝 Loki: http://localhost:3100"
	@echo "🔍 Tempo: http://localhost:3200"
	@if command -v xdg-open > /dev/null; then \
		xdg-open http://localhost:13000; \
		sleep 2; \
		xdg-open http://localhost:9090; \
		sleep 2; \
		xdg-open http://localhost:3100; \
		sleep 2; \
		xdg-open http://localhost:3200; \
	fi

# Cleanup commands
clean: ## Clean temporary files
	rm -rf dist/
	rm -rf node_modules/
	rm -rf logs/*

# Verification commands
check: ## Verify everything is configured
	@echo "Checking configuration..."
	@test -f package.json || (echo "❌ package.json not found" && exit 1)
	@test -f docker-compose.yml || (echo "❌ docker-compose.yml not found" && exit 1)
	@test -f prometheus.yml || (echo "❌ prometheus.yml not found" && exit 1)
	@test -f loki-config.yml || (echo "❌ loki-config.yml not found" && exit 1)
	@test -f tempo-config.yml || (echo "❌ tempo-config.yml not found" && exit 1)
	@test -d grafana || (echo "❌ grafana directory not found" && exit 1)
	@echo "✅ Configuration OK"

# Default goal
.DEFAULT_GOAL := help 
