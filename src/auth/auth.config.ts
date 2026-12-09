/**
 * Entry point for the Better Auth CLI (`npx auth@latest ...`). The Nest app
 * builds its own instance in `createAuth`, with the shared `PrismaService`.
 *
 * Examples:
 *   npx auth@latest generate --config src/auth/auth.config.ts --adapter prisma --output prisma/schema.prisma
 *   npx auth@latest create-admin --config src/auth/auth.config.ts --email you@example.com
 */
import { PrismaPg } from '@prisma/adapter-pg';
import 'dotenv/config';
import { PrismaClient } from '../generated/prisma/client.js';
import { createAuth } from './auth.js';

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL is not set');
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

export const auth = createAuth(prisma, {
  secret: process.env.BETTER_AUTH_SECRET ?? 'better-auth-cli-only-secret',
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:5000',
  trustedOrigins: (
    process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? 'http://localhost:5000'
  )
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
});
