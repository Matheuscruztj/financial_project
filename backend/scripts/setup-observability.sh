#!/bin/bash

# Script to configure and manage observability
# OpenTelemetry + Prometheus + Grafana + Loki + Tempo

set -e

# Output colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Functions to print colored messages
print_status() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

print_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# Check if Docker is installed
check_docker() {
    if ! command -v docker &> /dev/null; then
        print_error "Docker is not installed. Please install Docker first."
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose is not installed. Please install Docker Compose first."
        exit 1
    fi
    
    print_success "Docker and Docker Compose are installed"
}

# Check if Node.js is installed
check_node() {
    if ! command -v node &> /dev/null; then
        print_error "Node.js is not installed. Please install Node.js first."
        exit 1
    fi
    
    print_success "Node.js is installed"
}

# Install dependencies
install_dependencies() {
    print_status "Installing Node.js dependencies..."
    
    if [ ! -f "package.json" ]; then
        print_error "package.json not found. Run this script in the project root directory."
        exit 1
    fi
    
    npm install
    print_success "Dependencies installed successfully"
}

# Create required directories
create_directories() {
    print_status "Creating required directories..."
    
    mkdir -p grafana/provisioning/datasources
    mkdir -p grafana/provisioning/dashboards
    mkdir -p grafana/dashboards
    mkdir -p logs
    
    print_success "Directories created"
}

# Verify configuration files exist
check_config_files() {
    print_status "Checking configuration files..."
    
    local missing_files=()
    
    if [ ! -f "prometheus.yml" ]; then
        missing_files+=("prometheus.yml")
    fi
    
    if [ ! -f "loki-config.yml" ]; then
        missing_files+=("loki-config.yml")
    fi
    
    if [ ! -f "tempo-config.yml" ]; then
        missing_files+=("tempo-config.yml")
    fi
    
    if [ ! -f "grafana/provisioning/datasources/prometheus.yml" ]; then
        missing_files+=("grafana/provisioning/datasources/prometheus.yml")
    fi
    
    if [ ! -f "grafana/provisioning/dashboards/dashboard.yml" ]; then
        missing_files+=("grafana/provisioning/dashboards/dashboard.yml")
    fi
    
    if [ ! -f "grafana/dashboards/investment-portfolio-dashboard.json" ]; then
        missing_files+=("grafana/dashboards/investment-portfolio-dashboard.json")
    fi
    
    if [ ! -f "grafana/dashboards/observability-dashboard.json" ]; then
        missing_files+=("grafana/dashboards/observability-dashboard.json")
    fi
    
    if [ ${#missing_files[@]} -ne 0 ]; then
        print_error "Missing configuration files:"
        for file in "${missing_files[@]}"; do
            echo "  - $file"
        done
        print_error "Run 'make setup' or configure the missing files manually."
        exit 1
    fi
    
    print_success "All configuration files are present"
}

# Start services
start_services() {
    print_status "Starting observability services..."
    
    # Parar serviços existentes se estiverem rodando
    docker-compose down 2>/dev/null || true
    
    # Construir e iniciar
    docker-compose up --build -d
    
    print_success "Services started successfully"
}

# Check services status
check_services() {
    print_status "Checking services status..."
    
    local services=("app" "prometheus" "grafana" "loki" "tempo" "mongo" "redis" "rabbitmq")
    local all_running=true
    
    for service in "${services[@]}"; do
        if docker-compose ps | grep -q "$service.*Up"; then
            print_success "$service is running"
        else
            print_error "$service is not running"
            all_running=false
        fi
    done
    
    if [ "$all_running" = true ]; then
        print_success "All services are running"
    else
        print_warning "Some services are not running. Check logs with 'docker-compose logs'"
    fi
}

# Show access URLs
show_urls() {
    echo ""
    print_status "Access URLs:"
    echo "  📊 Grafana:          http://localhost:13000 (admin/admin)"
    echo "  📈 Prometheus:       http://localhost:9090"
    echo "  📝 Loki:             http://localhost:3100"
    echo "  🔍 Tempo:            http://localhost:3200"
    echo "  🔌 API:              http://localhost:30001"
    echo "  📋 API Docs:         http://localhost:30001/api-docs"
    echo "  📊 API Metrics:      http://localhost:30001/api/metrics"
    echo "  ❤️  Health Check:    http://localhost:30001/api/health"
    echo "  🐰 RabbitMQ:         http://localhost:15672 (admin/password)"
    echo ""
    print_status "To tail logs in real time:"
    echo "  docker-compose logs -f"
    echo ""
    print_status "To stop services:"
    echo "  docker-compose down"
    echo ""
}

# Show useful queries
show_useful_queries() {
    echo ""
    print_status "Useful Prometheus queries:"
    echo ""
    echo "📊 HTTP request rate:"
    echo "  rate(http_requests_total[5m])"
    echo ""
    echo "⏱️  95th percentile response time:"
    echo "  histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))"
    echo ""
    echo "💰 Transactions rate:"
    echo "  rate(transactions_total[5m])"
    echo ""
    echo "💾 Memory usage:"
    echo "  memory_usage_bytes{type=\"heapUsed\"}"
    echo ""
    echo "❌ Errors rate:"
    echo "  rate(errors_total[5m])"
    echo ""
}

# Stop services
stop_services() {
    print_status "Stopping services..."
    docker-compose down
    print_success "Services stopped"
}

# Show logs
show_logs() {
    print_status "Showing services logs..."
    docker-compose logs -f
}

# Cleanup everything
cleanup() {
    print_warning "This will remove all data and containers. Are you sure? (y/N)"
    read -r response
    if [[ "$response" =~ ^([yY][eE][sS]|[yY])$ ]]; then
        print_status "Cleaning up..."
        docker-compose down -v
        docker system prune -f
        print_success "Cleanup completed"
    else
        print_status "Cleanup cancelled"
    fi
}

# Show help
show_help() {
    echo "Observability Script - OpenTelemetry + Prometheus + Grafana"
    echo ""
    echo "Usage: $0 [command]"
    echo ""
    echo "Commands:"
    echo "  setup     - Setup and start all services"
    echo "  start     - Start services"
    echo "  stop      - Stop services"
    echo "  status    - Check services status"
    echo "  logs      - Tail logs in real time"
    echo "  urls      - Show access URLs"
    echo "  queries   - Show useful Prometheus queries"
    echo "  cleanup   - Clean up everything (containers and volumes)"
    echo "  help      - Show this help"
    echo ""
    echo "Examples:"
    echo "  $0 setup    # Setup and start everything"
    echo "  $0 status   # Verify everything is running"
    echo "  $0 logs     # Tail logs in real time"
}

# Função principal
main() {
    case "${1:-setup}" in
        "setup")
            check_docker
            check_node
            install_dependencies
            create_directories
            check_config_files
            start_services
            sleep 10
            check_services
            show_urls
            show_useful_queries
            ;;
        "start")
            start_services
            check_services
            show_urls
            ;;
        "stop")
            stop_services
            ;;
        "status")
            check_services
            ;;
        "logs")
            show_logs
            ;;
        "urls")
            show_urls
            ;;
        "queries")
            show_useful_queries
            ;;
        "cleanup")
            cleanup
            ;;
        "help"|"-h"|"--help")
            show_help
            ;;
        *)
            print_error "Unknown command: $1"
            show_help
            exit 1
            ;;
    esac
}

# Executar função principal
main "$@" 
