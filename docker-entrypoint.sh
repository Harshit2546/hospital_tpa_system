#!/bin/sh
set -e

echo "⏳ Initializing Cashless Claims OS..."

# Run Prisma database push to ensure tables & enums exist
echo "📦 Synchronizing Prisma database schema..."
npx prisma db push --accept-data-loss

# Seed initial hospital master data if unseeded
echo "🌱 Checking database seed..."
npm run seed || echo "Seed records already present or partially populated, continuing..."

echo "🚀 Starting Next.js Production Application Server..."
exec "$@"
