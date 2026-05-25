# Local Development Setup Guide

This guide will help you set up a local development environment for the Pehchan Auth service with one command.

## Prerequisites

Before starting, ensure you have the following installed:

- **Docker**: [Install Docker](https://docs.docker.com/get-docker/)
- **Docker Compose**: [Install Docker Compose](https://docs.docker.com/compose/install/)
- **Node.js**: v18+ (for running the application)
- **npm**: v9+

On macOS, you can install Docker Desktop which includes both Docker and Docker Compose:
```bash
brew install --cask docker
```

## Quick Start (One-Click Setup)

### 1. Make the setup script executable
```bash
chmod +x setup.sh
```

### 2. Run the setup script
```bash
./setup.sh
```

This will:
- ✓ Check if Docker and Docker Compose are installed
- ✓ Load environment variables from `.env.local`
- ✓ Start PostgreSQL database container
- ✓ Start Redis container
- ✓ Wait for services to be healthy
- ✓ Display connection details and next steps

### 3. Install dependencies and run the service
```bash
npm install
npm run dev:auth
```

## What Gets Set Up

### Docker Services

#### PostgreSQL Database
- **Container**: `pehchan-auth-db`
- **Image**: `postgres:16-alpine`
- **Port**: `5432` (default)
- **Username**: `postgres`
- **Password**: `postgres_password`
- **Database**: `auth_db`
- **Data Persistence**: Stored in Docker volume `postgres_data`

#### Redis Cache
- **Container**: `pehchan-redis`
- **Image**: `redis:7-alpine`
- **Port**: `6379` (default)
- **Password**: `redis_password`
- **Data Persistence**: Stored in Docker volume `redis_data`

## Configuration

All configuration is managed through the `.env.local` file. This file is used automatically by the setup script.

### Key Environment Variables

```bash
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

# Application
NODE_ENV=development
APP_PORT=5050
```

To customize values, edit `.env.local` before running the setup script.

## Common Tasks

### View Container Logs
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f postgres
docker-compose logs -f redis
```

### Stop Services
```bash
docker-compose down
```

### Remove All Data (Fresh Start)
```bash
docker-compose down -v
```

### Connect to PostgreSQL
```bash
psql -h localhost -U postgres -d auth_db
```

### Connect to Redis
```bash
redis-cli -a redis_password
```

### Run Database Migrations
```bash
npm run migration:run:dev --scope @pehchan/auth
```

### View Database Migrations
```bash
npm run migration:show:dev --scope @pehchan/auth
```

### Revert Migrations
```bash
npm run migration:revert:dev --scope @pehchan/auth
```

## Troubleshooting

### Services won't start
1. Check if ports 5432 and 6379 are already in use:
   ```bash
   lsof -i :5432
   lsof -i :6379
   ```
2. If ports are in use, either stop the conflicting services or modify ports in `docker-compose.yml`

### PostgreSQL keeps restarting
1. Check logs:
   ```bash
   docker-compose logs postgres
   ```
2. Ensure the volume has proper permissions:
   ```bash
   docker-compose down -v
   ./setup.sh
   ```

### Can't connect to PostgreSQL
1. Wait a bit longer for the database to fully initialize (usually 10-15 seconds)
2. Check if PostgreSQL is healthy:
   ```bash
   docker-compose ps
   ```

### Redis connection issues
1. Verify the password is correct in `.env.local`
2. Test the connection:
   ```bash
   docker-compose exec redis redis-cli -a redis_password ping
   ```

## Advanced Configuration

### Custom Ports
Edit `docker-compose.yml` and update the port mappings:
```yaml
ports:
  - "5433:5432"  # Custom PostgreSQL port
```

Then update `.env.local`:
```bash
DB_PORT=5433
```

### Backup PostgreSQL Data
```bash
docker-compose exec postgres pg_dump -U postgres auth_db > backup.sql
```

### Restore PostgreSQL Data
```bash
docker-compose exec -T postgres psql -U postgres auth_db < backup.sql
```

## Project Structure

```
pehchan/
├── docker-compose.yml          # Docker services configuration
├── .env.local                  # Local environment variables
├── setup.sh                    # One-click setup script
├── scripts/
│   └── init-db.sql            # Database initialization
├── apps/
│   └── auth/                  # Auth service
│       └── src/
│           ├── ORMConfig.ts   # TypeORM configuration
│           ├── index.ts       # Application entry point
│           └── ...
└── packages/
    └── jwt-utils/             # JWT utilities
```

## Environment Variables Reference

See `.env.local` for all available configuration options. Key variables:

| Variable | Default | Purpose |
|----------|---------|---------|
| `NODE_ENV` | `development` | Node environment |
| `APP_PORT` | `5050` | Application port |
| `DB_HOST` | `localhost` | Database hostname |
| `DB_PORT` | `5432` | Database port |
| `DB_USER` | `postgres` | Database user |
| `DB_PASS` | `postgres_password` | Database password |
| `DB_NAME` | `auth_db` | Database name |
| `REDIS_HOST` | `localhost` | Redis hostname |
| `REDIS_PORT` | `6379` | Redis port |
| `REDIS_PASSWORD` | `redis_password` | Redis password |
| `JWT_SECRET` | (must set) | JWT signing secret |

## Security Notes

⚠️ **Important**: The `.env.local` file is for **LOCAL DEVELOPMENT ONLY**.

- Default passwords are NOT secure
- Never use these credentials in production
- Always rotate JWT_SECRET and DEVICE_FINGERPRINT_SALT for production
- Keep sensitive credentials out of version control (`.env.local` is typically in `.gitignore`)

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review Docker Compose documentation: https://docs.docker.com/compose/
3. Check service logs: `docker-compose logs [service-name]`

## Next Steps

After setup is complete:
1. Run the auth service: `npm run dev:auth`
2. The service will be available at `http://localhost:5050`
3. Database migrations will run automatically on service start
4. Check the console for API endpoints and health checks

Enjoy your local development! 🚀
