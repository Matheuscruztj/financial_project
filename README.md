# Investment Portfolio & Banking Transactions Management System

A complete personal finance management application with support for multiple accounts, transactions, investments, and a real-time dashboard.

## 🖼️ Screenshots

- Dashboard
  
  ![Dashboard](screenshots/dashboard.png)
  
  Real-time overview of the portfolio: current total balance, recent buy/sell operations, user profile information, system metrics, and live updates.

- Accounts
  
  ![Accounts](screenshots/accounts.png)
  
  Create different account types — checking, credit, and investment — each with its own balance and limits to separate purposes.

- Transactions
  
  ![Transactions](screenshots/transactions.png)
  
  Select the user’s linked accounts before executing actions (deposit, withdraw, transfer) to ensure accurate targeting.

- Transaction Successful
  
  ![Transaction Successful](screenshots/transaction-successfull.png)
  
  Load the accounts linked to the logged-in user and perform operations on them, such as deposits and withdrawals, with clear success feedback.

- Register & Login
  
  ![Register & Login](screenshots/register.png)
  
  Home page with registration and login flows to access the application.

- Grafana Drilldown — Metrics
  
  ![Grafana Drilldown — Metrics](screenshots/grafana-drilldown-metrics.jpeg)
  
  Drilldown menu focusing on metrics exploration and visualization in Grafana.

- Grafana Drilldown — Logs
  
  ![Grafana Drilldown — Logs](screenshots/grafana-drilldown-logs.jpeg)
  
  Drilldown menu focusing on log streams and log queries through Grafana.

## TL;DR (5 commands)
```bash
# 1) Build and start core stack (LB + backends + infra)
docker-compose up -d --build nginx-lb app1 app2 rabbitmq redis mongo

# 2) Warmup the API through Nginx LB
API=http://localhost:30000 ; for i in {1..5}; do curl -s $API/api/health >/dev/null ; sleep 0.5 ; done

# 3) Smoke login load (k6 via Docker)
make -C backend load-login API_URL=http://host.docker.internal:30000 VUS=10 DURATION=15s

# 4) Access dashboards
xdg-open http://localhost:13000 || true ; xdg-open http://localhost:9090 || true

# 5) Stop stack (keep volumes)
docker-compose down
```

## Table of Contents
- Overview
- Screenshots
- Features
- Quick Start
- Access URLs
- Architecture
  - [Current Architecture (Summary)](#current-architecture-summary)
  - [C4 — Context View (Mermaid)](#c4--context-view-mermaid)
  - [C4 — Container View (Mermaid)](#c4--container-view-mermaid)
  - [Deployment View (Docker Compose)](#deployment-view-docker-compose)
  - [Sequence — Register/Login](#sequence--registerlogin-mermaid)
  - [C4 (PlantUML) — Context](#c4-plantuml--context)
  - [Key Capabilities](#key-capabilities-summary)
  - [Additional Diagrams](#additional-diagrams-en)
- MongoDB Transactions
- Design Patterns
- Aggregation Pipeline
- API Documentation
- WebSocket Events
- Development
- Database Modeling
- Security
- Monitoring
- Operations
- Testing
- Troubleshooting
- Contributing
- Advanced Features
- Consolidated Docs
- Frontend

## 🚀 Technologies Used

- **Backend**: Node.js with TypeScript
- **Framework**: Express.js
- **Database**: MongoDB
- **Authentication**: JWT with Refresh Tokens
- **Messaging**: RabbitMQ
- **Cache**: Redis
- **Logs**: Winston
- **Tests**: Jest
- **Containerization**: Docker & Docker Compose
- **Real-time**: Socket.io
- **Documentation**: Swagger/OpenAPI
- **Observability**: OpenTelemetry, Prometheus, Grafana

## � Quick Start

### Quick Setup
```bash
# Configure and start all services
make setup

# Or run the script directly
./scripts/setup-observability.sh setup
```

### Useful Commands
```bash
make start      # Start services
make stop       # Stop services
make status     # Check status
make logs       # Tail real-time logs
make urls       # Show access URLs
make queries    # Show useful Prometheus queries

# Load testing (Dockerized k6)
make -C backend load-health API_URL=http://host.docker.internal:30001 VUS=50 DURATION=45s
make -C backend load-login API_URL=http://host.docker.internal:30001 VUS=40 DURATION=40s
make -C backend load-login-only API_URL=http://host.docker.internal:30001 VUS=30 DURATION=30s USERS=30
make -C backend load-accounts API_URL=http://host.docker.internal:30001 VUS=30 DURATION=30s
make -C backend load-transactions API_URL=http://host.docker.internal:30001 VUS=20 DURATION=30s
make -C backend load-investments API_URL=http://host.docker.internal:30001 VUS=15 DURATION=30s
make -C backend load-dashboard API_URL=http://host.docker.internal:30001 VUS=20 DURATION=30s
make -C backend load-portfolio API_URL=http://host.docker.internal:30001 VUS=15 DURATION=30s
make -C backend load-aggregation API_URL=http://host.docker.internal:30001 VUS=10 DURATION=30s
make -C backend load-assets API_URL=http://host.docker.internal:30001 VUS=10 DURATION=30s
make -C backend load-scheduled API_URL=http://host.docker.internal:30001 VUS=10 DURATION=30s

# Full suite and telemetry validation
make -C backend load-all API_URL=http://host.docker.internal:30001
make -C backend load-all-with-telemetry API_URL=http://host.docker.internal:30001
```

## 📊 Observability

The system implements full observability using open-source technologies:

### 🎯 Observability Stack
- **OpenTelemetry**: Automatic instrumentation and telemetry collection
- **Prometheus**: Metrics collection and storage
- **Grafana**: Visualization and dashboards
- **Loki**: Log collection and storage
- **Tempo**: Distributed trace collection and storage
- **Docker Compose**: Orchestration of all services

### 📈 Collected Metrics
- **System**: HTTP requests, memory, CPU, error rates
- **Business**: Transactions, balances, active users, investments
- **Infrastructure**: Database operations, cache performance, WebSocket connections

### 🚀 How to Use

See Quick Start section above for setup and commands.

## 🔗 Access URLs
- **Grafana**: http://localhost:13000 (admin/admin)
- **Prometheus**: http://localhost:9090
- **Loki**: http://localhost:3100
- **Tempo**: http://localhost:3200
- **API**: http://localhost:30001
- **Metrics**: http://localhost:30001/api/metrics
- **Health Check**: http://localhost:30001/api/health

For more details, see [docs/OBSERVABILITY.md](docs/OBSERVABILITY.md).

## 📋 Features

### ✅ Implemented
- ✅ User registration and authentication
- ✅ Account management (checking, investment, credit)
- ✅ Transactions (deposit, withdraw, transfer)
- ✅ Scheduled transactions (create, edit, automatic execution)
- ✅ Investment management (stocks, CDB, funds)
- ✅ Dashboard with financial summary
- ✅ Action auditing
- ✅ Structured logs
- ✅ Complete RESTful API
- ✅ WebSocket for real-time updates
- ✅ WebSocket for real-time balance
- ✅ Message queues
- ✅ Data validation
- ✅ Error handling
- ✅ Rate limiting
- ✅ Security with Helmet
- ✅ Refresh token support
- ✅ Complete Swagger documentation
- ✅ MongoDB Transactions (sessions) for data consistency
- ✅ Aggregation Pipeline operations to compute balances and statements
- ✅ Design Patterns (Factory, Strategy, Observer, Command, Template Method)
- ✅ Full observability with OpenTelemetry, Prometheus, and Grafana

### 🔄 Next Features
- Basic CI/CD (could be GitHub Actions)

## 🏗️ Architecture

```
src/
├── config/          # Configuration (database, logger, swagger)
├── models/          # MongoDB models
├── middleware/      # Middleware (auth, error handling, audit)
├── routes/          # API routes
├── services/        # Services (websocket, message queue, scheduled executor, transaction service)
├── test/            # Test setup
└── index.ts         # Main entry point
```

### 🧭 Current Architecture (Summary)
- Nginx as Load Balancer in front of 2 Backend replicas
- Frontend served by Nginx (Vite build)
- MongoDB as primary database
- RabbitMQ for queues/events
- Redis for caching
- Observability via OpenTelemetry, Prometheus, Grafana, Loki and Tempo

### 📐 C4 — Context View (Mermaid)
```mermaid
flowchart TB
  user((User))
  browser[Frontend (Nginx Static)]
  lb[Nginx Load Balancer]
  app1[Backend API (Replica 1)]
  app2[Backend API (Replica 2)]
  mongo[(MongoDB)]
  rabbit[RabbitMQ]
  redis[(Redis)]
  prom[Prometheus]
  graf[Grafana]
  loki[Loki]
  tempo[Tempo]

  user --> browser
  browser --> lb
  lb --> app1
  lb --> app2
  app1 --> mongo
  app2 --> mongo
  app1 --> rabbit
  app2 --> rabbit
  app1 --> redis
  app2 --> redis
  app1 --> prom
  app2 --> prom
  prom --> graf
  loki --> graf
  tempo --> graf
```

### 🧱 C4 — Container View (Mermaid)
```mermaid
flowchart LR
  subgraph Backend API
    router[Routes]
    svc[Services]
    mq[Message Queue Client]
    ws[WebSocket (Socket.IO)]
    tx[Transaction Service]
    sched[Scheduled Executor]
  end

  lb[Nginx LB] --> router
  router --> svc
  svc --> mq
  svc --> ws
  svc --> tx
  svc --> sched
  svc --> db[(MongoDB)]
  svc --> cache[(Redis)]
  svc --> mqSrv[RabbitMQ]
  svc --> otel[OpenTelemetry]
  otel --> prom[Prometheus]
  otel --> tempo[Tempo]
  logs[Winston JSON Logs] --> loki[Loki]
  graf[Grafana] --> prom
  graf --> loki
  graf --> tempo
```

### 🚢 Deployment View (Docker Compose)
```mermaid
flowchart TB
  subgraph Docker Compose
    lb[Nginx LB:30000]
    app1[Backend:3000]
    app2[Backend:3000]
    mongo[(MongoDB:27017)]
    rabbit[RabbitMQ:5672/15672]
    redis[(Redis:6379)]
    prom[Prometheus:9090]
    graf[Grafana:13000]
    loki[Loki:3100]
    tempo[Tempo:3200]
  end

  lb --> app1
  lb --> app2
  app1 --> mongo
  app2 --> mongo
  app1 --> rabbit
  app2 --> rabbit
  app1 --> redis
  app2 --> redis
  app1 --> prom
  app2 --> prom
```

### 🔄 Sequence — Register/Login (Mermaid)
```mermaid
sequenceDiagram
  participant U as User
  participant F as Frontend
  participant LB as Nginx LB
  participant B as Backend
  participant DB as MongoDB

  U->>F: Fill signup form
  F->>LB: POST /api/auth/register
  LB->>B: Forward
  B->>DB: Create user (bcrypt hash)
  B-->>F: 201 + tokens (access/refresh)

  U->>F: Login
  F->>LB: POST /api/auth/login
  LB->>B: Forward
  B->>DB: Validate user + compare password
  B-->>F: 200 + tokens (access/refresh)
```

### 🖼️ C4 (PlantUML) — Context
```plantuml
@startuml
!include https://raw.githubusercontent.com/plantuml-stdlib/C4-PlantUML/master/C4_Context.puml
LAYOUT_WITH_LEGEND()

Person(user, "User")
System(frontend, "Frontend (Nginx Static)")
System(lb, "Nginx Load Balancer")
System(api, "Backend API", "Node.js/Express + TS")
SystemDb(db, "MongoDB")
Container(rabbit, "RabbitMQ", "AMQP", "Message queue")
Container(redis, "Redis", "Cache")
System(prom, "Prometheus", "Metrics")
System(graf, "Grafana", "Dashboards")
System(loki, "Loki", "Logs")
System(tempo, "Tempo", "Traces")

Rel(user, frontend, "HTTP")
Rel(frontend, lb, "HTTP")
Rel(lb, api, "HTTP/WebSocket")
Rel(api, db, "Mongo")
Rel(api, rabbit, "AMQP")
Rel(api, redis, "TCP")
Rel(api, prom, "Metrics export")
Rel(prom, graf, "Scrape/Visualize")
Rel(loki, graf, "Visualize")
Rel(tempo, graf, "Visualize")
@enduml
```

### ⚙️ Key Capabilities (Summary)
- Authentication with JWT and Refresh Token
- Account management (checking, investment, credit)
- Transactions: deposit, withdraw, transfer
- Scheduled transactions: create, edit, execute
- Investments: create, list, update price
- Dashboard: financial summary and indicators
- Aggregation: real balance, detailed statement, statistics and inconsistencies
- WebSocket: real-time balance updates and events
- Observability: end-to-end metrics, logs and traces

### 📊 Additional Diagrams (EN)

#### Sequence — Transactions (Deposit/Withdraw/Transfer)
```mermaid
sequenceDiagram
  participant U as User
  participant F as Frontend
  participant LB as Nginx LB
  participant B as Backend
  participant DB as MongoDB

  U->>F: Authenticate
  F->>LB: POST /api/transactions (deposit)
  LB->>B: Forward
  B->>DB: Create transaction + update balance (session)
  B-->>F: 201

  F->>LB: POST /api/transactions (withdraw)
  LB->>B: Forward
  B->>DB: Create transaction + update balance (session)
  B-->>F: 201

  F->>LB: POST /api/transactions (transfer A->B)
  LB->>B: Forward
  B->>DB: Two-account atomic update (session)
  B-->>F: 201
```

#### Sequence — Scheduled Transactions
```mermaid
sequenceDiagram
  participant U as User
  participant F as Frontend
  participant LB as Nginx LB
  participant B as Backend
  participant DB as MongoDB

  F->>LB: POST /api/scheduled-transactions (create)
  LB->>B: Forward
  B->>DB: Persist schedule
  B-->>F: 201

  F->>LB: GET /api/scheduled-transactions/account/:id (list)
  LB->>B: Forward
  B->>DB: Query schedules
  B-->>F: 200

  F->>LB: PUT /api/scheduled-transactions/:id (update)
  LB->>B: Forward
  B->>DB: Update schedule
  B-->>F: 200

  Note over B,DB: Executor runs periodically
  B->>DB: Find due schedules
  B->>DB: Create real transaction (session)
  B-->>B: Mark schedule executed
```

#### Sequence — Aggregation (Balance/Statement)
```mermaid
sequenceDiagram
  participant U as User
  participant F as Frontend
  participant LB as Nginx LB
  participant B as Backend
  participant DB as MongoDB

  F->>LB: GET /api/aggregation/balance/:accountId
  LB->>B: Forward
  B->>DB: Aggregate transactions to compute real balance
  B-->>F: 200 {balance}

  F->>LB: GET /api/aggregation/statement/:accountId
  LB->>B: Forward
  B->>DB: Build statement (opening/closing, running balance)
  B-->>F: 200 {statement}
```

#### Sequence — Investments
```mermaid
sequenceDiagram
  participant U as User
  participant F as Frontend
  participant LB as Nginx LB
  participant B as Backend
  participant DB as MongoDB

  F->>LB: POST /api/investments (create)
  LB->>B: Forward
  B->>DB: Persist investment
  B-->>F: 201

  F->>LB: GET /api/investments/account/:accountId (list)
  LB->>B: Forward
  B->>DB: Query investments
  B-->>F: 200

  F->>LB: PUT /api/investments/:id (update price)
  LB->>B: Forward
  B->>DB: Update currentPrice
  B-->>F: 200
```

#### Sequence — WebSocket (Balance Updates)
```mermaid
sequenceDiagram
  participant C as Client
  participant S as Backend Socket.IO
  participant DB as MongoDB

  C->>S: connect + join-user(userId)
  C->>S: subscribe-balance(accountId)
  S->>DB: Watch account balance changes
  DB-->>S: Change stream event
  S-->>C: balance-changed {accountId, balance}
```

#### Sequence — Dashboard
```mermaid
sequenceDiagram
  participant U as User
  participant F as Frontend
  participant LB as Nginx LB
  participant B as Backend
  participant DB as MongoDB

  F->>LB: GET /api/dashboard/summary
  LB->>B: Forward
  B->>DB: Aggregate accounts/transactions
  B-->>F: 200 {summary}

  F->>LB: GET /api/accounts
  LB->>B: Forward
  B->>DB: List accounts
  B-->>F: 200 {accounts}
```


## 🔒 MongoDB Transactions

The system implements MongoDB Transactions (sessions) to ensure data consistency in critical operations:

### Operations Protected by Transactions
- **Account transfers**: Debit one account and credit another
- **Scheduled transactions**: Create, update, and execute
- **Ownership verification**: Ensure accounts belong to the user
- **Balance updates**: Synchronized with transaction creation

### Benefits
- **Atomic consistency**: All operations are executed or rolled back
- **Automatic rollback**: Data is restored on failure
- **Guaranteed integrity**: No inconsistent or duplicated data
- **Improved error handling**: Specific errors and detailed logs

For more details, see [docs/MONGODB_TRANSACTIONS.md](docs/MONGODB_TRANSACTIONS.md).

## 🎯 Design Patterns

The system implements several Design Patterns to improve architecture, maintainability, and extensibility:

### Implemented Patterns

#### 🏭 Factory Pattern
- **File**: `src/factories/TransactionFactory.ts`
- **Purpose**: Centralize creation of different transaction types
- **Benefits**: Flexibility, encapsulation, specific validation

#### 🎯 Strategy Pattern
- **File**: `src/strategies/BalanceCalculationStrategy.ts`
- **Purpose**: Different balance calculation algorithms
- **Benefits**: Multiple strategies, easy extension, testability

#### 👁️ Observer Pattern
- **File**: `src/observers/TransactionObserver.ts`
- **Purpose**: Decoupled notification system
- **Benefits**: WebSocket, auditing, emails, extensibility

#### 📋 Command Pattern
- **File**: `src/commands/TransactionCommands.ts`
- **Purpose**: Encapsulate operations as objects
- **Benefits**: Undo operations, history, flexibility

#### 📝 Template Method Pattern
- **File**: `src/templates/TransactionProcessor.ts`
- **Purpose**: Define the skeleton of algorithms
- **Benefits**: Reuse, consistency, maintainability

### Integrated Flow
1. **Factory** creates transaction based on type
2. **Template Method** defines processing flow
3. **Command** encapsulates the operation
4. **Strategy** calculates balances
5. **Observer** notifies changes

### General Benefits
- **Separation of responsibilities**: Each pattern has a specific role
- **Low coupling**: Independent components
- **High cohesion**: Related functionalities grouped
- **Easy extension**: New types, strategies, notifications
- **Testability**: Isolated and testable components

For more details, see [docs/DESIGN_PATTERNS.md](docs/DESIGN_PATTERNS.md).

## 📊 Aggregation Pipeline

The system implements MongoDB Aggregation Pipeline for advanced balance calculations and statement generation:

### Implemented Features

#### 1. Real Balance Calculation
- **Endpoint**: `GET /api/aggregation/balance/:accountId`
- **Functionality**: Calculates the real balance based on all transactions
- **Benefits**:
  - Detects inconsistencies between stored and calculated balances
  - Provides full audit of movements
  - Identifies unprocessed transactions

#### 2. Detailed Statement Generation
- **Endpoint**: `GET /api/aggregation/statement/:accountId`
- **Functionality**: Generates a full statement with opening and closing balances and all movements
- **Characteristics**:
  - Opening balance calculated dynamically
  - Closing balance with running balance
  - All transactions chronologically ordered
  - Movement statistics

#### 3. Consolidated Financial Summary
- **Endpoint**: `GET /api/aggregation/summary`
- **Functionality**: Financial summary of all user accounts
- **Includes**:
  - Totals by account type
  - Breakdown by transaction category
  - Customizable period
  - Consolidated metrics

#### 4. Period Statistics
- **Endpoint**: `GET /api/aggregation/statistics/:accountId`
- **Functionality**: Statistics grouped by day, week, month, or year
- **Metrics**:
  - Transaction volume
  - Distribution by type
  - Time trends

#### 5. Inconsistency Check
- **Endpoint**: `GET /api/aggregation/inconsistencies`
- **Functionality**: Identifies differences between stored and calculated balances
- **Use**: Auditing and data correction

### Example Response — Balance Calculation

```json
{
  "message": "Balance calculated successfully",
  "data": {
    "accountId": "507f1f77bcf86cd799439011",
    "currentBalance": 1500.00,
    "calculatedBalance": 1498.50,
    "difference": 1.50,
    "transactionCount": 25,
    "lastTransactionDate": "2024-01-15T10:30:00.000Z"
  }
}
```

### Example Response — Detailed Statement

```json
{
  "message": "Statement generated successfully",
  "data": {
    "accountId": "507f1f77bcf86cd799439011",
    "accountType": "checking",
    "currency": "BRL",
    "startDate": "2024-01-01T00:00:00.000Z",
    "endDate": "2024-01-31T23:59:59.999Z",
    "openingBalance": 1000.00,
    "closingBalance": 1500.00,
    "totalDeposits": 2000.00,
    "totalWithdrawals": 1500.00,
    "netFlow": 500.00,
    "transactions": [
      {
        "date": "2024-01-15T09:00:00.000Z",
        "type": "deposit",
        "amount": 1000.00,
        "description": "Salary",
        "balance": 2000.00,
        "status": "completed"
      }
    ],
    "summary": {
      "transactionCount": 15,
      "averageTransactionAmount": 166.67,
      "largestTransaction": 1000.00,
      "smallestTransaction": 10.00
    }
  }
}
```

### Benefits of Aggregation Pipeline

- **Performance**: Optimized calculations at the database layer
- **Accuracy**: Consistent and auditable results
- **Flexibility**: Dynamic filters and groupings
- **Scalability**: Efficient processing of large volumes
- **Auditability**: Complete traceability of movements

## 🐳 Running with Docker

### Prerequisites
- Docker
- Docker Compose

### 1. Clone the repository
```bash
git clone <repository-url>
cd investment-portfolio-api
```

### 2. Run with Docker Compose
```bash
# Build and start all services
docker-compose up --build

# Run in background
docker-compose up -d --build
```

### 3. Access the services
- **API**: http://localhost:30001
- **Swagger Documentation**: http://localhost:30001/api-docs
- **MongoDB**: localhost:27017
- **RabbitMQ Management**: http://localhost:15672 (admin/password)
- **Redis**: localhost:6379

## 📚 API Documentation

### Authentication
All routes (except `/api/auth/*`) require the header:
```
Authorization: Bearer <accessToken>
```

### Token System
- **Access Token**: Valid for 15 minutes
- **Refresh Token**: Valid for 30 days
- Use the endpoint `/api/auth/refresh` to renew tokens

### Main Endpoints

#### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - Logout

#### Users
- `GET /api/users/profile` - Get profile
- `PUT /api/users/profile` - Update profile
- `PUT /api/users/change-password` - Change password

#### Accounts
- `GET /api/accounts` - List accounts
- `POST /api/accounts` - Create account
- `GET /api/accounts/:id` - Get account
- `PUT /api/accounts/:id` - Update account
- `DELETE /api/accounts/:id` - Delete account

#### Transactions
- `GET /api/transactions/account/:accountId` - List transactions
- `POST /api/transactions` - Create transaction
- `GET /api/transactions/:id` - Get transaction

#### Scheduled Transactions
- `GET /api/scheduled-transactions/account/:accountId` - List scheduled transactions
- `POST /api/scheduled-transactions` - Create scheduled transaction
- `GET /api/scheduled-transactions/:id` - Get scheduled transaction
- `PUT /api/scheduled-transactions/:id` - Update scheduled transaction
- `DELETE /api/scheduled-transactions/:id` - Delete scheduled transaction

#### Investments
- `GET /api/investments/account/:accountId` - List investments
- `POST /api/investments` - Create investment
- `PUT /api/investments/:id` - Update price
- `GET /api/investments/:id` - Get investment
- `DELETE /api/investments/:id` - Delete investment

#### Dashboard
- `GET /api/dashboard/summary` - General summary
- `GET /api/dashboard/performance/:accountId` - Account performance

#### Aggregation Pipeline (New!)
- `GET /api/aggregation/balance/:accountId` - Calculates real balance based on transactions
- `GET /api/aggregation/statement/:accountId` - Generates detailed statement for an account
- `GET /api/aggregation/summary` - Financial summary of all accounts
- `GET /api/aggregation/statistics/:accountId` - Transaction statistics by period
- `GET /api/aggregation/inconsistencies` - Checks balance inconsistencies
- `GET /api/aggregation/balance-all` - Calculates balance of all accounts
- `GET /api/aggregation/statement-summary/:accountId` - Statement summary (without detailed transactions)

### Usage Examples

#### 1. Register user
```bash
curl -X POST http://localhost:30001/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Smith",
    "email": "john@example.com",
    "password": "Password123!"
  }'
```

#### 2. Login
```bash
curl -X POST http://localhost:30001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "Password123!"
  }'
```

#### 3. Refresh token
```bash
curl -X POST http://localhost:30001/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{
    "refreshToken": "your_refresh_token_here"
  }'
```

#### 4. Create scheduled transaction
```bash
curl -X POST http://localhost:30001/api/scheduled-transactions \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <accessToken>" \
  -d '{
    "accountId": "<account-id>",
    "type": "deposit",
    "amount": 1000.00,
    "description": "Monthly salary",
    "scheduledDate": "2024-01-15T08:00:00.000Z"
  }'
```

#### 5. Calculate real balance of an account (New!)
```bash
curl -X GET http://localhost:30001/api/aggregation/balance/<account-id> \
  -H "Authorization: Bearer <accessToken>"
```

#### 6. Generate detailed statement (New!)
```bash
curl -X GET "http://localhost:30001/api/aggregation/statement/<account-id>?startDate=2024-01-01T00:00:00.000Z&endDate=2024-01-31T23:59:59.999Z" \
  -H "Authorization: Bearer <accessToken>"
```

#### 7. Get transaction statistics (New!)
```bash
curl -X GET "http://localhost:30001/api/aggregation/statistics/<account-id>?period=month" \
  -H "Authorization: Bearer <accessToken>"
```

#### 8. Check balance inconsistencies (New!)
```bash
curl -X GET http://localhost:30001/api/aggregation/inconsistencies \
  -H "Authorization: Bearer <accessToken>"
```

## 🔌 WebSocket Events

### Connect to WebSocket
```javascript
const socket = io('http://localhost:30001');

// Join the user's room
socket.emit('join-user', userId);

// Subscribe to balance updates
socket.emit('subscribe-balance', accountId);
```

### Available Events

#### Received by Client
- `balance-changed` - Account balance changed
- `new-transaction` - New transaction created
- `scheduled-transaction-executed` - Scheduled transaction executed
- `scheduled-transaction-failed` - Scheduled transaction failed
- `account-balance` - Current account balance
- `dashboard-data` - Dashboard data

#### Sent by Client
- `join-user` - Join user's room
- `subscribe-balance` - Subscribe to balance updates
- `unsubscribe-balance` - Unsubscribe from balance updates
- `get-account-balance` - Request account balance
- `get-dashboard-data` - Request dashboard data

## 🧪 Tests

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch
```

## 🔧 Local Development

### Install dependencies
```bash
npm install
```

### Run in development
```bash
npm run dev
```

### Build for production
```bash
npm run build
npm start
```

## 📊 Database Modeling

### Collections MongoDB

#### Users
```javascript
{
  _id: ObjectId,
  name: String,
  email: String (unique),
  password: String (hash),
  accounts: [ObjectId],
  createdAt: Date,
  updatedAt: Date
}
```

#### Accounts
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  type: 'checking' | 'investment' | 'credit',
  currency: String,
  balance: Number,
  creditLimit: Number (optional),
  createdAt: Date,
  updatedAt: Date
}
```

#### Transactions
```javascript
{
  _id: ObjectId,
  accountId: ObjectId,
  type: 'deposit' | 'withdraw' | 'transfer',
  amount: Number,
  currency: String,
  description: String,
  status: 'pending' | 'completed' | 'failed',
  relatedTransactionId: ObjectId (optional),
  createdAt: Date,
  updatedAt: Date
}
```

#### ScheduledTransactions
```javascript
{
  _id: ObjectId,
  accountId: ObjectId,
  type: 'deposit' | 'withdraw' | 'transfer',
  amount: Number,
  currency: String,
  description: String,
  scheduledDate: Date,
  executed: Boolean,
  executedAt: Date (optional),
  createdAt: Date,
  updatedAt: Date
}
```

#### RefreshTokens
```javascript
{
  _id: ObjectId,
  userId: ObjectId,
  token: String (unique),
  expiresAt: Date,
  isRevoked: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```

#### Investments
```javascript
{
  _id: ObjectId,
  accountId: ObjectId,
  assetType: 'stock' | 'cdb' | 'fund',
  symbol: String,
  amountInvested: Number,
  quantity: Number,
  purchasePrice: Number,
  currentPrice: Number (optional),
  purchaseDate: Date,
  createdAt: Date,
  updatedAt: Date
}
```

#### AuditLogs
```javascript
{
  _id: ObjectId,
  action: String,
  userId: ObjectId,
  resourceType: String,
  resourceId: ObjectId (optional),
  payload: Object,
  ipAddress: String (optional),
  userAgent: String (optional),
  timestamp: Date
}
```

## 🔒 Security

- JWT authentication with refresh tokens
- Passwords encrypted with bcrypt
- Rate limiting
- Input validation
- Security headers (Helmet)
- Action auditing
- Structured logs
- Short-lived access tokens (15 min)
- Refresh token revocation

## 📈 Monitoring

- Structured logs with Winston
- Audit of all actions
- Health check endpoint
- Performance metrics
- Automatic executor for scheduled transactions
- WebSocket for real-time updates

## 🚀 Advanced Features

### Scheduled Transactions
- Create transactions for future execution
- Automatic execution by the system
- Real-time notifications via WebSocket
- Balance validation before execution
- Execution history

### Token System
- Short-lived access tokens (15 min)
- Long-lived refresh tokens (30 days)
- Automatic revocation of old tokens
- Secure token renewal

### Real-Time WebSocket
- Real-time balance updates
- Transaction notifications
- Dynamic dashboard
- Rooms per user and account
- Connection management
## 📁 Consolidated Documentation

Documentation has been consolidated under `docs/`:

- Architecture & C4: `docs/architecture.md`
- Swagger/OpenAPI: `docs/swagger.md`
- Observability: `docs/observability.md`
 - Technical details: `docs/AGGREGATION_PIPELINE.md`, `docs/AUTH_SYSTEM.md`, `docs/DESIGN_PATTERNS.md`

## 🖥️ Frontend (React)

A simple React frontend has been added to test the backend.

- Dev server: `http://localhost:5173`
- Environment variable: `VITE_API_BASE_URL` (default `http://localhost:30001`)
- Start with Docker Compose: `docker-compose up -d --build`
## 🛠️ Operations
- Start services: `docker-compose up -d --build`
- Stop services: `docker-compose down`
- Tail logs (all): `docker-compose logs -f`
- Tail logs (specific): `docker-compose logs -f app1` (or `app2`, `nginx-lb`)
- Reset environment (remove data): `docker-compose down -v`
- Health: `GET /api/health`
- Metrics: `GET /api/metrics`

### Service Ports
- API (direct): `http://localhost:30001`
- Nginx LB: `http://localhost:30000`
- Grafana: `http://localhost:13000`
- Prometheus: `http://localhost:9090`
- Loki: `http://localhost:3100`
- Tempo: `http://localhost:3200`
- RabbitMQ Mgmt: `http://localhost:15672`
- Redis: `localhost:6379`
- MongoDB: `localhost:27017`

### Readiness Signals
- Backend logs: `Server running on port 3000` (from `backend/src/index.ts:119`)
- Health endpoint: `200 OK` at `/api/health` through `http://localhost:30000`

## 🧪 Testing
### Backend
- Unit: `npm run test:unit` (in `backend`)
- E2E (in-memory MongoDB): `npm run test:e2e`
- E2E (docker Mongo): `npm run test:e2e:docker`
- Coverage: `npm run test:coverage`

### Frontend
- Unit (Vitest): `npm run test` (in `frontend`)

### QA (Playwright)
- Headless: `npm run test` (in `qa`)
- Headed: `npm run test:headed`
- Report: `npm run test:report` (HTML in `qa/playwright-report`)

### Load (k6 via Docker)
- Health: `make -C backend load-health API_URL=http://host.docker.internal:30000`
- Login: `make -C backend load-login API_URL=http://host.docker.internal:30000`
- Login-only: `make -C backend load-login-only API_URL=http://host.docker.internal:30000`
- Full suite: `make -C backend load-all API_URL=http://host.docker.internal:30000`

Warmup recommended: `5x /api/health + register/login` before running suites.

## 🚑 Troubleshooting
- 502 from Nginx: check backend readiness logs and health endpoint.
- Port conflicts (Mongo/Redis): stop local services or change compose ports.
- Playwright connection refused: ensure frontend preview or Docker Nginx is up; set `BASE_URL` if needed.
- k6 thresholds failing: increase warmup, reduce `VUS/DURATION`, or tune thresholds per scenario.
- RabbitMQ not reachable: confirm container `rabbitmq` is running and env `RABBITMQ_URL` points to it.

## 🤝 Contributing
- Lint: `npm run lint` / `npm run lint:fix` (backend), ESLint React rules (frontend)
- Typecheck: use `tsc` in each app
- PR Checklist:
  - Build succeeds
  - Tests pass (unit/e2e/QA)
  - k6 smoke (login) passes under default thresholds
  - Diagrams updated if architecture changes
