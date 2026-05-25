.PHONY: setup setup-local logs logs-db logs-redis stop clean restart status help

help:
	@echo "Pehchan Auth Service Development Commands"
	@echo "=========================================="
	@echo ""
	@echo "Setup & Installation:"
	@echo "  make setup-local          - One-click local environment setup (Docker)"
	@echo "  make install              - Install all dependencies"
	@echo ""
	@echo "Development:"
	@echo "  make dev                  - Run auth service in development mode"
	@echo ""
	@echo "Database & Services:"
	@echo "  make status               - Show status of Docker services"
	@echo "  make logs                 - View logs from all services"
	@echo "  make logs-db              - View PostgreSQL logs"
	@echo "  make logs-redis           - View Redis logs"
	@echo ""
	@echo "Database Management:"
	@echo "  make migration-run        - Run pending migrations"
	@echo "  make migration-show       - Show migration status"
	@echo "  make migration-revert     - Revert last migration"
	@echo ""
	@echo "Docker Management:"
	@echo "  make stop                 - Stop all services"
	@echo "  make restart              - Restart all services"
	@echo "  make clean                - Stop and remove volumes (WARNING: deletes data)"
	@echo "  make ps                   - Show running containers"
	@echo ""
	@echo "Testing:"
	@echo "  make test                 - Run all tests"
	@echo "  make lint                 - Run linter"
	@echo ""

setup-local:
	@chmod +x setup.sh
	@./setup.sh

install:
	npm install

dev:
	npm run dev

status:
	@docker compose ps

logs:
	docker compose logs -f

logs-db:
	docker compose logs -f postgres

logs-redis:
	docker compose logs -f redis

stop:
	docker compose down

restart:
	docker compose restart

clean:
	@echo "WARNING: This will delete all data in the database and Redis cache!"
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker compose down -v; \
		echo "Cleaned up. Run 'make setup-local' to start fresh."; \
	fi

ps:
	docker ps -f "name=pehchan"

migration-run:
	npm run migration:run:dev

migration-show:
	npm run migration:show:dev

migration-revert:
	npm run migration:revert:dev

test:
	npm run test

lint:
	npm run lint
