# Auth Service Local Development Setup

This guide helps you set up a local development environment for the Pehchan Auth service.

## Quick Start (One-Click)

From the root of the project:

```bash
npm run setup:local
```

Or from within the `apps/auth` directory:

```bash
cd apps/auth
npm run setup:local
# or
make setup-local
```

## What Gets Set Up

### Services
- **PostgreSQL 16**: `localhost:5432`
- **Redis 7**: `localhost:6379`

Both services are configured with persistent volumes and health checks.

## Configuration

The `.env.local` file contains all local settings:

```bash
# Application
NODE_ENV=development
APP_PORT=5050

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASS=postgres_password
DB_NAME=auth_db

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=redis_password

# JWT
JWT_SECRET=your_local_jwt_secret_key_change_this_in_production
```

Edit `.env.local` to customize settings before running setup.

## Project Structure

```
pehchan/
├── apps/auth/                    # Auth service
│   ├── docker-compose.yml        # Docker services config
│   ├── .env.local                # Local environment variables
│   ├── setup.sh                  # Setup script
│   ├── Makefile                  # Convenient make commands
│   ├── docker-compose.override.yml # Optional customizations
│   ├── package.json              # Auth service dependencies
│   └── src/                      # Source code
├── scripts/
│   └── init-db.sql               # Database initialization (referenced by Docker)
└── package.json                  # Root monorepo config
```

## Available Commands

### Setup & Installation

```bash
# From root
npm run setup:local

# From apps/auth
npm run setup:local
make setup-local
```

### Development

```bash
npm run dev:auth              # Run auth service
make dev                      # (from apps/auth)
```

### Database Migrations

```bash
npm run migration:run:dev     # Run migrations
npm run migration:show:dev    # Show migration status
npm run migration:revert:dev  # Revert last migration
```

### Docker Management

```bash
# From apps/auth directory
make status                   # Show container status
make logs                     # View all logs
make logs-db                  # View PostgreSQL logs
make logs-redis               # View Redis logs
make stop                     # Stop services
make restart                  # Restart services
make clean                    # Remove containers and volumes
```

### Direct Docker Compose Commands

```bash
docker compose ps             # Show running containers
docker compose logs -f        # View live logs
docker compose down           # Stop services
docker compose down -v        # Stop and remove volumes
```

## Troubleshooting

### Docker not found
1. Install Docker Desktop: https://www.docker.com/products/docker-desktop
2. Restart your terminal after installation
3. Run setup again

### Credential helper error
The setup script will attempt to fix this automatically. If issues persist:

```bash
# From root
./fix-docker-credentials.sh
```

### Services won't start
```bash
# Check logs
docker compose logs postgres
docker compose logs redis

# Restart Docker Desktop
# 1. Menu bar: Click Docker whale → Quit Docker Desktop
# 2. Wait 10 seconds
# 3. Applications → Open Docker.app
# 4. Try setup again
```

### Ports already in use
Edit `docker-compose.override.yml` to use different ports:

```yaml
services:
  postgres:
    ports:
      - "5433:5432"  # Use 5433 instead of 5432
  redis:
    ports:
      - "6380:6379"  # Use 6380 instead of 6379
```

Then update `.env.local`:
```bash
DB_PORT=5433
REDIS_PORT=6380
```

## Connect to Services

### PostgreSQL

```bash
psql -h localhost -U postgres -d auth_db
```

### Redis

```bash
redis-cli -a redis_password
```

## Cleaning Up

### Stop Services
```bash
docker compose down
```

### Remove All Data (Fresh Start)
```bash
docker compose down -v
npm run setup:local
```

### Clean Docker System (Advanced)
```bash
docker system prune -a --volumes
```

## Next Steps

1. **Start services:**
   ```bash
   npm run setup:local
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Run auth service:**
   ```bash
   npm run dev:auth
   ```

4. **Run migrations (if needed):**
   ```bash
   cd apps/auth
   npm run migration:run:dev
   ```

The auth service will be available at `http://localhost:5050`

## Support

- See [DOCKER_TROUBLESHOOTING.md](../../DOCKER_TROUBLESHOOTING.md) for more help
- Docker docs: https://docs.docker.com/
- PostgreSQL docs: https://www.postgresql.org/docs/
- Redis docs: https://redis.io/documentation
