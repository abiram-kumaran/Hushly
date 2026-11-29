#!/bin/sh
set -e

echo "⏳ Waiting for Postgres..."
until npx prisma db push --accept-data-loss 2>&1 | grep -qE "(Database .* already exists|All migrations have been applied|tables|schema)"; do
  sleep 2
done

echo "🌱 Seeding database (idempotent)..."
node prisma/seed.js 2>&1 || npx ts-node --skip-project prisma/seed.ts 2>&1 || true

echo "🚀 Starting Hushly..."
exec node .next/standalone/server.js
