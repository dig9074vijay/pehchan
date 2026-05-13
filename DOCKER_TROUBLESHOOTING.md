# Docker & Docker Desktop Troubleshooting

## Issue: "Docker is not installed" or Docker not found in PATH

### On macOS with Docker Desktop:

1. **Install Docker Desktop:**
   - Download from: https://www.docker.com/products/docker-desktop
   - Or via Homebrew: `brew install --cask docker`

2. **Start Docker Desktop:**
   - Open Applications → Docker.app
   - Wait for Docker icon to appear in the menu bar (top right)
   - This usually takes 30-60 seconds

3. **Verify Docker is running:**
   ```bash
   docker ps
   ```
   Should show a list of containers (empty at first)

4. **If Docker is installed but still not found:**
   ```bash
   # Check if Docker is in Applications
   ls /Applications/Docker.app
   
   # Try to access Docker path directly
   /Applications/Docker.app/Contents/MacOS/Docker
   ```

5. **Start the setup script again:**
   ```bash
   npm run setup:local
   # or
   ./setup.sh
   ```

### On Linux:

1. **Install Docker:**
   ```bash
   # Ubuntu/Debian
   curl -fsSL https://get.docker.com -o get-docker.sh
   sudo sh get-docker.sh
   
   # Or use your package manager
   sudo apt-get install docker.io docker-compose
   ```

2. **Start Docker daemon:**
   ```bash
   sudo systemctl start docker
   sudo systemctl enable docker  # Auto-start on boot
   ```

3. **Add your user to docker group** (so you don't need sudo):
   ```bash
   sudo usermod -aG docker $USER
   newgrp docker  # Activate the group
   ```

4. **Verify Docker is running:**
   ```bash
   docker ps
   ```

## Issue: "Docker daemon is not running"

This means Docker is installed but the service isn't active.

### On macOS:
- Open Applications → Docker.app
- Wait 30-60 seconds for Docker to fully start
- You should see the Docker whale icon in the menu bar

### On Linux:
```bash
# Start Docker daemon
sudo systemctl start docker

# Enable auto-start (optional)
sudo systemctl enable docker

# Check status
sudo systemctl status docker
```

## Issue: "Docker permission denied"

You don't have permission to access Docker.

### On Linux:
```bash
# Add current user to docker group
sudo usermod -aG docker $USER

# Activate the new group without logging out
newgrp docker

# Verify it works
docker ps
```

### On macOS:
Usually not an issue with Docker Desktop, but try:
1. Restart Docker Desktop
2. Check System Settings → Security & Privacy

## Issue: Ports already in use (5432 or 6379)

Another service is already using PostgreSQL or Redis ports.

### Find what's using the ports:
```bash
# Check port 5432 (PostgreSQL)
lsof -i :5432

# Check port 6379 (Redis)
lsof -i :6379
```

### Solution 1: Use custom ports
Edit `docker-compose.override.yml` and uncomment the custom ports:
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

### Solution 2: Stop the conflicting service
```bash
# If it's another Docker container
docker ps
docker stop <container_id>

# If it's a local service
# macOS: Check System Settings or Activity Monitor
# Linux: sudo systemctl stop postgresql, sudo systemctl stop redis-server
```

## Issue: PostgreSQL or Redis containers won't start

### Check the logs:
```bash
# PostgreSQL logs
docker compose logs postgres

# Redis logs
docker compose logs redis

# All logs
docker compose logs
```

### Common causes:
1. **Permission issues on volumes:**
   ```bash
   docker compose down -v  # Remove volumes
   ./setup.sh              # Start fresh
   ```

2. **Corrupted volume data:**
   ```bash
   docker compose down -v  # This will DELETE all data
   ./setup.sh
   ```

3. **Insufficient disk space:**
   ```bash
   df -h  # Check available disk space
   ```

4. **Docker Desktop memory limits:**
   - On macOS: Docker Desktop → Preferences → Resources
   - Allocate at least 2GB RAM for smooth operation

## Issue: Services start but can't connect

### Check if services are running:
```bash
docker compose ps
# Should show both postgres and redis as "Up"
```

### Try connecting manually:

**PostgreSQL:**
```bash
psql -h localhost -U postgres -d auth_db
# If prompts for password, use: postgres_password
```

**Redis:**
```bash
redis-cli -a redis_password ping
# Should respond with: PONG
```

### Check network connectivity:
```bash
# Ping inside Docker network
docker compose exec postgres pg_isready -U postgres
docker compose exec redis redis-cli ping
```

## Issue: Node app can't connect to services

Make sure in your app's code you're using:
- **PostgreSQL:** `localhost:5432` (not a service name)
- **Redis:** `localhost:6379`

These are configured in `.env.local`:
```bash
DB_HOST=localhost
REDIS_HOST=localhost
```

## Still having issues?

1. **Check Docker Desktop version** (macOS):
   - Should be recent version
   - Docker → About Docker
   - Check for updates

2. **Restart Docker completely:**
   ```bash
   # Kill and restart
   docker compose down -v
   
   # On macOS: Close Docker app, reopen it
   # On Linux: sudo systemctl restart docker
   
   ./setup.sh
   ```

3. **Nuclear option** (last resort - deletes all Docker data):
   ```bash
   # WARNING: This removes ALL Docker containers, images, and volumes
   docker system prune -a --volumes
   ./setup.sh
   ```

4. **Check system resources:**
   ```bash
   # macOS
   vm_stat
   
   # Linux
   free -h
   df -h
   ```

## Need more help?

- Docker Desktop docs: https://docs.docker.com/desktop/
- Docker CLI docs: https://docs.docker.com/engine/reference/commandline/
- Docker Compose docs: https://docs.docker.com/compose/
- Pehchan Local Setup: See `LOCAL_SETUP.md`
