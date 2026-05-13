#!/bin/bash

# Pehchan Auth Service - Local Development Environment Setup
# This script sets up everything needed for local testing

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Banner
echo -e "${BLUE}"
echo "╔════════════════════════════════════════════════════════════╗"
echo "║        Pehchan Auth Service Local Development Setup        ║"
echo "║        One-Click Local Environment                         ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo -e "${NC}"

# Helper function to detect Docker
detect_docker() {
    if command -v docker &> /dev/null; then
        return 0
    fi
    
    # Check if Docker Desktop is installed on macOS
    if [ "$(uname)" = "Darwin" ]; then
        if [ -f "/Applications/Docker.app/Contents/MacOS/Docker" ]; then
            return 0
        fi
    fi
    
    return 1
}

# Helper function to detect Docker Compose
detect_docker_compose() {
    # Check docker CLI plugin (v2)
    if docker compose version >/dev/null 2>&1; then
        return 0
    fi

    # Check plugin path manually (macOS common issue)
    if [ -f "$HOME/.docker/cli-plugins/docker-compose" ]; then
        return 0
    fi

    # Fallback: legacy docker-compose
    if command -v docker-compose >/dev/null 2>&1; then
        return 0
    fi

    echo -e "${BLUE}Docker binary: $(which docker)${NC}"
    docker version --format '{{.Server.Version}}' 2>/dev/null || echo "Docker not ready"

    echo -e "${BLUE}Checking Compose...${NC}"
    docker compose version || echo "docker compose not working"

    return 1
}

# Check if Docker is installed
if ! detect_docker; then
    echo -e "${RED}✗ Docker is not installed or not in PATH.${NC}"
    echo ""
    echo -e "${YELLOW}On macOS:${NC}"
    echo "  1. Install Docker Desktop: https://docs.docker.com/desktop/install/mac-install/"
    echo "  2. Launch Docker Desktop from Applications folder"
    echo "  3. Wait for Docker to start (you'll see the Docker icon in the menu bar)"
    echo ""
    echo -e "${YELLOW}On Linux:${NC}"
    echo "  Install Docker: https://docs.docker.com/engine/install/"
    echo ""
    echo -e "${YELLOW}If Docker is installed but not found:${NC}"
    echo "  Try restarting your terminal or running: eval \$(docker-machine env) (if using docker-machine)"
    exit 1
fi

# Check if Docker daemon is running
if ! docker ps &> /dev/null; then
    echo -e "${RED}✗ Docker daemon is not running or you don't have permissions.${NC}"
    echo ""
    
    OS_TYPE=$(uname)
    
    if [ "$OS_TYPE" = "Darwin" ]; then
        # macOS - try to start Docker Desktop
        echo -e "${YELLOW}Detected macOS. Attempting to start Docker Desktop...${NC}"
        echo ""
        
        # Check if Docker Desktop is running
        if ! pgrep -f "Docker.app" > /dev/null; then
            echo -e "${YELLOW}→ Starting Docker Desktop...${NC}"
            open -a Docker
            
            # Wait for Docker to start
            echo -e "${YELLOW}→ Waiting for Docker Desktop to start (this may take 30-60 seconds)...${NC}"
            WAIT_COUNT=0
            MAX_WAIT=60
            
            while [ $WAIT_COUNT -lt $MAX_WAIT ]; do
                sleep 1
                if docker ps &> /dev/null; then
                    echo -e "${GREEN}✓ Docker Desktop has started successfully!${NC}"
                    echo ""
                    break
                fi
                WAIT_COUNT=$((WAIT_COUNT + 1))
                if [ $((WAIT_COUNT % 10)) -eq 0 ]; then
                    echo -e "${YELLOW}  Still waiting... ($WAIT_COUNT seconds elapsed)${NC}"
                fi
            done
            
            if [ $WAIT_COUNT -eq $MAX_WAIT ]; then
                echo -e "${RED}✗ Docker Desktop failed to start after 60 seconds.${NC}"
                echo ""
                echo -e "${YELLOW}Please try these steps:${NC}"
                echo "  1. Open Applications folder in Finder"
                echo "  2. Double-click Docker.app to launch Docker Desktop"
                echo "  3. Wait for the Docker icon to appear in the menu bar (top right)"
                echo "  4. Once started, run this script again:"
                echo "     npm run setup:local"
                echo ""
                echo -e "${YELLOW}Or check:${NC}"
                echo "  - System Settings > Security & Privacy (check for Docker)"
                echo "  - Activity Monitor (search for 'Docker')"
                exit 1
            fi
        else
            echo -e "${GREEN}✓ Docker Desktop is already running${NC}"
            echo ""
        fi
    else
        # Linux
        echo -e "${YELLOW}Troubleshooting for Linux:${NC}"
        echo ""
        echo "  Option 1: Start Docker daemon"
        echo "    sudo systemctl start docker"
        echo ""
        echo "  Option 2: Check permissions"
        echo "    sudo usermod -aG docker \$USER"
        echo "    # Then restart your terminal"
        echo ""
        echo "  Option 3: Enable Docker to auto-start (optional)"
        echo "    sudo systemctl enable docker"
        echo ""
        echo "  After fixing, run:"
        echo "    npm run setup:local"
        exit 1
    fi
else
    # Verify we can actually use Docker
    if ! docker ps &> /dev/null; then
        echo -e "${RED}✗ Cannot communicate with Docker daemon.${NC}"
        echo -e "${YELLOW}Try running with sudo or check permissions.${NC}"
        exit 1
    fi
fi

# Check if Docker Compose is installed
if ! detect_docker_compose; then
    echo -e "${RED}✗ Docker Compose is not installed or not found.${NC}"
    echo ""
    echo -e "${YELLOW}For Docker Desktop users (macOS/Windows):${NC}"
    echo "  Compose v2 comes built-in with Docker Desktop v20.10+"
    echo "  It may not be in your PATH as 'docker-compose'"
    echo ""
    echo "  Try these fixes:"
    echo "  1. Restart Docker Desktop"
    echo "  2. Verify: docker compose version"
    echo "  3. If that works, try this script again"
    echo ""
    echo -e "${YELLOW}For Linux users:${NC}"
    echo "  Install Docker Compose v2:"
    echo "  sudo curl -L \"https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-\$(uname -s)-\$(uname -m)\" -o /usr/local/bin/docker-compose"
    echo "  sudo chmod +x /usr/local/bin/docker-compose"
    echo ""
    exit 1
fi

echo -e "${GREEN}✓ Docker is running and ready${NC}"
echo -e "${GREEN}✓ Docker Compose is available${NC}"
echo ""

# Show which compose command we're using
if docker compose version > /dev/null 2>&1; then
    echo -e "${BLUE}Using: docker compose (v2 - Built-in)${NC}"
    docker compose version | head -n 1 | sed 's/^/  /'
fi
echo ""

# Helper function to run docker compose
run_compose() {
    if docker compose version >/dev/null 2>&1; then
        docker compose "$@"
    elif [ -f "$HOME/.docker/cli-plugins/docker-compose" ]; then
        "$HOME/.docker/cli-plugins/docker-compose" "$@"
    elif command -v docker-compose >/dev/null 2>&1; then
        docker-compose "$@"
    else
        echo -e "${RED}✗ Docker Compose not available${NC}"
        return 1
    fi
}

# Load environment variables
echo -e "${YELLOW}→ Setting up environment variables...${NC}"
if [ ! -f .env.local ]; then
    echo -e "${RED}✗ .env.local not found in current directory.${NC}"
    echo ""
    echo -e "${YELLOW}Please make sure you're running this script from apps/auth directory.${NC}"
    echo -e "${YELLOW}Current directory: $(pwd)${NC}"
    exit 1
fi

# Set the .env.local as the default env file for this session
if ! export $(cat .env.local | grep -v '#' | xargs); then
    echo -e "${RED}✗ Failed to load environment variables from .env.local${NC}"
    exit 1
fi
echo -e "${GREEN}✓ Environment variables loaded${NC}"
echo ""

# Stop any existing containers
echo -e "${YELLOW}→ Stopping any existing containers...${NC}"
if ! run_compose down --remove-orphans 2>/dev/null; then
    echo -e "${YELLOW}Note: No existing containers to stop${NC}"
fi
echo -e "${GREEN}✓ Cleaned up existing containers${NC}"
echo ""

# Start services
echo -e "${YELLOW}→ Starting PostgreSQL and Redis services...${NC}"
if ! run_compose up -d; then
    echo -e "${RED}✗ Failed to start Docker containers${NC}"
    echo -e "${YELLOW}Check that docker-compose.yml exists in the current directory${NC}"
    exit 1
fi

# Wait for services to be healthy
echo -e "${YELLOW}→ Waiting for services to be ready (this may take 10-15 seconds)...${NC}"
sleep 8

# Check PostgreSQL
MAX_ATTEMPTS=5
ATTEMPT=1
while [ $ATTEMPT -le $MAX_ATTEMPTS ]; do
    if run_compose exec -T postgres pg_isready -U postgres > /dev/null 2>&1; then
        echo -e "${GREEN}✓ PostgreSQL is running${NC}"
        break
    fi
    
    if [ $ATTEMPT -lt $MAX_ATTEMPTS ]; then
        echo -e "${YELLOW}→ Waiting for PostgreSQL... (attempt $ATTEMPT/$MAX_ATTEMPTS)${NC}"
        sleep 3
    else
        echo -e "${RED}✗ PostgreSQL failed to start after $MAX_ATTEMPTS attempts${NC}"
        echo ""
        echo -e "${YELLOW}PostgreSQL logs:${NC}"
        run_compose logs postgres
        exit 1
    fi
    ATTEMPT=$((ATTEMPT + 1))
done

# Check Redis
ATTEMPT=1
while [ $ATTEMPT -le $MAX_ATTEMPTS ]; do
    if run_compose exec -T redis redis-cli -a redis_password ping > /dev/null 2>&1; then
        echo -e "${GREEN}✓ Redis is running${NC}"
        break
    fi
    
    if [ $ATTEMPT -lt $MAX_ATTEMPTS ]; then
        echo -e "${YELLOW}→ Waiting for Redis... (attempt $ATTEMPT/$MAX_ATTEMPTS)${NC}"
        sleep 3
    else
        echo -e "${RED}✗ Redis failed to start after $MAX_ATTEMPTS attempts${NC}"
        echo ""
        echo -e "${YELLOW}Redis logs:${NC}"
        run_compose logs redis
        exit 1
    fi
    ATTEMPT=$((ATTEMPT + 1))
done

echo ""
echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ Local environment is ready for testing!${NC}"
echo -e "${GREEN}════════════════════════════════════════════════════════════${NC}"
echo ""

# Display connection details
echo -e "${BLUE}Connection Details:${NC}"
echo "  PostgreSQL:"
echo "    Host: localhost"
echo "    Port: ${DB_PORT:-5432}"
echo "    User: ${DB_USER:-postgres}"
echo "    Password: ${DB_PASS:-postgres_password}"
echo "    Database: ${DB_NAME:-auth_db}"
echo ""
echo "  Redis:"
echo "    Host: localhost"
echo "    Port: ${REDIS_PORT:-6379}"
echo "    Password: ${REDIS_PASSWORD:-redis_password}"
echo ""

# Next steps
echo -e "${BLUE}Next Steps:${NC}"
echo "  1. Install dependencies (if not already installed):"
echo "     npm install"
echo ""
echo "  2. Run auth service in development mode:"
echo "     npm run dev:auth"
echo ""
echo "  3. Run migrations (if needed):"
echo "     npm run migration:run:dev"
echo ""

# Useful commands
echo -e "${BLUE}Useful Commands:${NC}"
echo "  View logs:"
echo "    docker compose logs -f postgres  # PostgreSQL logs"
echo "    docker compose logs -f redis     # Redis logs"
echo "    docker compose logs -f           # All services"
echo ""
echo "  Stop services:"
echo "    docker compose down"
echo ""
echo "  Stop and remove volumes:"
echo "    docker compose down -v"
echo ""
echo "  Connect to database:"
echo "    psql -h localhost -U postgres -d auth_db"
echo ""
echo "  Connect to Redis:"
echo "    redis-cli -a redis_password"
echo ""
echo "  Check service status:"
echo "    docker compose ps"
echo ""

echo -e "${YELLOW}Note: Services will continue running in the background.${NC}"
echo -e "${YELLOW}Use 'docker compose down' to stop them when you're done.${NC}"
echo ""
echo -e "${GREEN}Setup complete! You're all set. 🎉${NC}"
