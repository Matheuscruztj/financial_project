# Observability Implementation Summary

## Overview

We implemented a complete observability stack for the Investment Portfolio API:
- Metrics: Prometheus
- Logs: Loki
- Traces: Tempo
- Visualization: Grafana
- Instrumentation: OpenTelemetry

## Files Created/Modified
- `docker-compose.yml` – Added Loki and Tempo services
- `loki-config.yml` – Loki configuration
- `tempo-config.yml` – Tempo configuration
- `prometheus.yml` – Added Loki/Tempo scrape targets
- `grafana/` – Provisioned datasources and dashboards
- `src/config/telemetry.ts` – OpenTelemetry setup
- `src/config/logger.ts` – Structured JSON logger (Loki)
- `OBSERVABILITY.md` – Complete documentation

## How To Use
```bash
npm install
make setup
# or
./scripts/setup-observability.sh setup

make start
make stop
make status
make logs
make urls
```

## URLs
- Grafana: http://localhost:13000 (admin/admin)
- Prometheus: http://localhost:9090
- Loki: http://localhost:3100
- Tempo: http://localhost:3200
- API: http://localhost:30001

## Implemented Features
- Metrics: HTTP requests, latency, error rates, process metrics, business metrics
- Logs: Structured JSON logs with context-specific loggers
- Traces: Automatic tracing via OpenTelemetry (HTTP, MongoDB, external calls)
- Dashboards: Unified views for metrics, logs, and traces in Grafana

## Technical Configuration
**Loki**
- Port: 3100
- Storage: local; JSON structured logs

**Tempo**
- Ports: 3200 (UI), 4317/4318 (OTLP), 14250/14268 (Jaeger)
- Protocols: OTLP, Jaeger, Zipkin

**OpenTelemetry**
- Metrics exporter: Prometheus (port 9464)
- Traces exporter: OTLP HTTP (Tempo)
- Instrumentation: Express, HTTP, MongoDB

## Dashboards
- Investment Portfolio – Observability Dashboard
  - Request rate, latency percentiles
  - Error rate
  - Logs stream (JSON)
  - Trace duration distribution

## Useful Queries
**Prometheus**
```promql
rate(http_requests_total[5m])
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
rate(transactions_total[5m])
```

**Loki**
```logql
{job="investment-portfolio-api"} |= "Transaction processed"
{job="investment-portfolio-api"} |= "error"
{job="investment-portfolio-api"} | json | context="transaction"
```

**Tempo (TraceQL)**
```traceql
{service.name="investment-portfolio-api"}
{service.name="investment-portfolio-api"} | duration > 1s
{service.name="investment-portfolio-api"} | status = error
```

## Examples
**Structured Logs**
```typescript
import { createLogger } from '../config/logger';
const logger = createLogger('transaction');
logger.transaction('deposit', 1000.00, accountId, userId, { source: 'api', ip: req.ip });
logger.error('Transaction failed', error, { accountId, userId, amount });
```

**Automatic Traces**
- HTTP requests
- Database operations
- External calls

## Alerts
- Response time p95 > 1s
- Error rate > 5%
- Memory usage > 80%
- Transaction failures > 10%

## Troubleshooting
- Loki not collecting logs: check JSON format and configuration
- Tempo not receiving traces: verify OTLP exporters and endpoints
- Grafana not connecting: check datasources and service availability

## Next Steps
- Configure AlertManager
- Add team-specific dashboards
- Implement trace sampling
- Define log retention policies

## Achieved Benefits
- Full visibility and correlation across metrics, logs, and traces
- Faster debugging and proactive performance monitoring
- Modular, production-ready foundation with simple setup

