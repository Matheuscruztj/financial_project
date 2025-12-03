# System Architecture

## C4 Context

```mermaid
flowchart LR
    subgraph User
      U[User]
    end

    subgraph Frontend
      FE[React App]
    end

    subgraph Backend
      BE[Express API]
      MQ[RabbitMQ]
      DB[(MongoDB)]
      Cache[(Redis)]
    end

    subgraph Observability
      OTEL[OpenTelemetry]
      PROM[Prometheus]
      GRAF[Grafana]
      LOKI[Loki]
      TEMPO[Tempo]
    end

    U --> FE
    FE --> BE
    BE --> DB
    BE --> Cache
    BE --> MQ
    BE --> OTEL
    OTEL --> PROM
    OTEL --> LOKI
    OTEL --> TEMPO
    PROM --> GRAF
    LOKI --> GRAF
    TEMPO --> GRAF
```

## C4 Containers

```mermaid
flowchart TB
    subgraph Browser
      R[React/Vite]
    end

    subgraph Node Container
      API[Express + TypeScript]
      Metrics[Prometheus Exporter]
    end

    subgraph Data Layer
      M[(MongoDB)]
      RDS[(Redis)]
      RMQ[RabbitMQ]
    end

    R --> API
    API --> M
    API --> RDS
    API --> RMQ
    API --> Metrics
```

## Authentication Flow

```mermaid
sequenceDiagram
  participant FE as Frontend
  participant API as Backend
  participant DB as MongoDB

  FE->>API: POST /api/auth/login
  API->>DB: Verify user
  DB-->>API: Valid user
  API-->>FE: {accessToken, refreshToken}
  FE->>API: GET resources with Authorization: Bearer
```
