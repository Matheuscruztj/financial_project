# Observability Access Guide

This guide explains how to access dashboards and verify that observability is working.

## Key URLs
- Grafana (dashboards): http://localhost:13000 (login: admin / password: admin)
- Prometheus (metrics): http://localhost:9090
- Loki (logs): http://localhost:3100
- Tempo (traces): http://localhost:3200
- API: http://localhost:30001

## How to start everything
1. Open a terminal in the project root.
2. Run: `docker-compose up -d --build`
3. To see useful links: `make -C backend urls`

## Quick verification
- API metrics exposed: open `http://localhost:30001/api/metrics` and confirm values for `http_requests_total` and `http_request_duration_seconds`.
- Prometheus scraping: open `http://localhost:9090/targets` and confirm `investment-portfolio-api` has status `up`.
- Grafana healthy: `http://localhost:13000/api/health` should return `{"database":"ok"}`.

## Generate traffic to see data
- Health test (k6): `make -C backend load-health API_URL=http://host.docker.internal:30001`
- Login test (k6): `make -C backend load-login API_URL=http://host.docker.internal:30001`

After running, visit `http://localhost:30001/api/metrics` to see counters increasing, and use Grafana to visualize charts.

## Useful queries (Prometheus)
- Request rate per route: `rate(http_requests_total[1m])`
- p95 latency: `histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))`

## About traces
- The backend sends traces via OpenTelemetry to Tempo (`OTLP HTTP`).
- Tempo is enabled and integrated with Prometheus for span metrics, but there may be no visible traces without traffic on instrumented routes.

## Logs
- Structured logs are in `backend/logs/combined.log` and `backend/logs/error.log`.
- You can view them in Loki via Grafana (datasource `Loki`).

## Tips
- If login is slow in load tests, it is normal to see higher times on the first access (user creation and I/O). Repeat the test or increase the duration to stabilize.
- The global rate limit is disabled in `docker-compose.yml` (`DISABLE_RATE_LIMIT=true`) to facilitate load tests.
