import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { UserSession } from '@thallesp/nestjs-better-auth';
import type { Request } from 'express';
import type { Auth } from './auth.js';

/** The `user` object Better Auth's session carries. */
export type CurrentUserType = UserSession<Auth>['user'];

type AuthenticatedRequest = Request & {
  user?: CurrentUserType;
  session?: UserSession<Auth>;
};

/**
 * Injects the authenticated user, or one of its fields, into a handler.
 *
 * The global `AuthGuard` from `AuthModule` puts the user on the request, so
 * this decorator only reads it — no extra database call per request.
 *
 * @example
 * getMe(@CurrentUser() user: CurrentUserType) { ... }
 * getEmail(@CurrentUser('email') email: string) { ... }
 */
export const CurrentUser = createParamDecorator(
  (
    field: keyof CurrentUserType | undefined,
    context: ExecutionContext,
  ): unknown => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) {
      return undefined;
    }
    return field ? user[field] : user;
  },
);
