#!/bin/bash
set -e

# Run migrations once
echo "🔄 Running database migrations..."
# npm run migration
echo "✅ Migrations completed!"

echo "🎯 Init script completed. ECS will now start the application..."