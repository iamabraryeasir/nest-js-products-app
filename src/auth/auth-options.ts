import type { BetterAuthOptions } from 'better-auth';
import { admin } from 'better-auth/plugins';

/**
 * Path the Better Auth handler is mounted on. It sits inside the versioned API,
 * so every auth endpoint lives below it: `POST /api/v1/auth/sign-up/email`,
 * `POST /api/v1/auth/sign-in/email`, `GET /api/v1/auth/get-session`,
 * `POST /api/v1/auth/sign-out`, ...
 *
 * The Nest integration excludes this path from the global prefix, so it is not
 * prefixed twice.
 */
export const BETTER_AUTH_BASE_PATH = '/api/v1/auth';

/** System-wide roles. `customer` is what every new sign-up gets. */
export const USER_ROLES = {
  admin: 'admin',
  customer: 'customer',
} as const;

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES];

/**
 * Options shared by the Nest application and the Better Auth CLI.
 * Keeping them free of Prisma imports lets the CLI load this file without a
 * generated client or a database connection.
 */
export const authOptions = {
  basePath: BETTER_AUTH_BASE_PATH,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  session: {
    // Sessions live for a week and are refreshed at most once a day, so a
    // signed-in user is not written to the database on every request.
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  plugins: [
    // The admin plugin owns `user.role`, banning and impersonation.
    // Sign-ups get `customer`; `admin` unlocks the write routes.
    admin({
      defaultRole: USER_ROLES.customer,
      adminRoles: [USER_ROLES.admin],
    }),
  ],
  advanced: {
    database: {
      // Batches the session + user lookup into one query per request.
      joins: true,
    },
  },
} satisfies BetterAuthOptions;
