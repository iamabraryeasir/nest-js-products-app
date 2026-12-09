import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import type { PrismaClient } from '../generated/prisma/client.js';
import { authOptions } from './auth-options.js';

export interface AuthRuntimeConfig {
  secret: string;
  baseURL: string;
  trustedOrigins: string[];
}

/**
 * Builds the Better Auth instance around the application's single
 * `PrismaClient` (provided by `PrismaService`), so auth and business data
 * share one connection pool.
 */
export function createAuth(prisma: PrismaClient, config: AuthRuntimeConfig) {
  return betterAuth({
    ...authOptions,
    secret: config.secret,
    baseURL: config.baseURL,
    trustedOrigins: config.trustedOrigins,
    database: prismaAdapter(prisma, {
      provider: 'postgresql',
    }),
  });
}

/** The configured auth instance, including plugin-augmented types. */
export type Auth = ReturnType<typeof createAuth>;
