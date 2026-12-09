import { createHash, randomBytes } from 'node:crypto';
import type { Request, RequestHandler } from 'express';
import type { Db } from '../db/client.js';
import type { Config } from '../config/index.js';
import type { Clock } from '../clock.js';
import { forbidden, unauthorized } from '../errors.js';

export const SESSION_COOKIE = 'tf_session';

export interface AuthContext {
  user: { id: string; name: string; email: string };
  sessionId: string;
  csrfToken: string;
}
declare global {
  namespace Express {
    interface Request { auth?: AuthContext }
  }
}

export const hashToken = (t: string) => createHash('sha256').update(t).digest('hex');
export const newToken = () => randomBytes(32).toString('base64url');

export function cookieOptions(config: Config) {
  return {
    httpOnly: true, sameSite: 'lax' as const, secure: config.secureCookies,
    path: '/', maxAge: config.sessionTtlMs,
  };
}

/** Loads the session from the cookie, with sliding expiration at most once per 24h. */
export function sessionLoader(db: Db, config: Config, clock: Clock): RequestHandler {
  return async (req, res, next) => {
    const token = req.cookies?.[SESSION_COOKIE] as string | undefined;
    if (!token) return next();
    const now = clock();
    const s = await db.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
    if (!s || s.expiresAt <= now) {
      if (s) await db.session.delete({ where: { id: s.id } }).catch(() => undefined);
      return next();
    }
    if (now.getTime() - s.renewedAt.getTime() >= config.sessionRenewAfterMs) {
      await db.session.update({
        where: { id: s.id },
        data: { renewedAt: now, expiresAt: new Date(now.getTime() + config.sessionTtlMs) },
      });
      res.cookie(SESSION_COOKIE, token, cookieOptions(config));
    }
    req.auth = {
      user: { id: s.user.id, name: s.user.name, email: s.user.email },
      sessionId: s.id, csrfToken: s.csrfToken,
    };
    next();
  };
}

export const requireAuth: RequestHandler = (req, _res, next) => {
  if (!req.auth) return next(unauthorized());
  next();
};

export function me(req: Request): AuthContext['user'] {
  if (!req.auth) throw unauthorized();
  return req.auth.user;
}

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);
const PRE_SESSION = new Set(['/auth/login', '/auth/register']);

/** Origin check on every mutation; CSRF token required for authenticated mutations. */
export function csrfProtection(config: Config): RequestHandler {
  return (req, _res, next) => {
    if (SAFE.has(req.method)) return next();
    const origin = req.headers.origin;
    if (origin !== undefined && origin !== config.webOrigin) return next(forbidden('Origin not allowed'));
    // Login/registration have no CSRF token to present (they create the session); Origin check above applies.
    if (req.auth && !PRE_SESSION.has(req.path)) {
      const sent = req.headers['x-csrf-token'];
      if (typeof sent !== 'string' || sent !== req.auth.csrfToken) return next(forbidden('Invalid CSRF token'));
    }
    next();
  };
}
