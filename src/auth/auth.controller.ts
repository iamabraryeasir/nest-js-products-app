import { Controller, Get } from '@nestjs/common';
import {
  Session,
  type UserSession,
} from '@thallesp/nestjs-better-auth';
import type { Auth } from './auth.js';
import {
  CurrentUser,
  type CurrentUserType,
} from './current-user.decorator.js';

/**
 * Session inspection endpoints, at `GET /api/v1/me` and `GET /api/v1/session`.
 * `GET /api/v1/auth/get-session` (served by Better Auth itself) returns the
 * same data in the library's shape; these routes show how the Nest side reads
 * the session and user.
 */
@Controller()
export class AuthController {
  /** Full session, including expiry and user, for the current request. */
  @Get('session')
  getSession(@Session() session: UserSession<Auth>) {
    return {
      session: session.session,
      user: session.user,
    };
  }

  /** The authenticated user, injected with `@CurrentUser()`. */
  @Get('me')
  getMe(@CurrentUser() user: CurrentUserType) {
    return user;
  }
}
