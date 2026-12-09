import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import argon2 from 'argon2';
import { loginSchema, registerSchema, updateProfileSchema } from '@taskflow/shared';
import type { Deps } from '../../app/deps.js';
import { SESSION_COOKIE, cookieOptions, hashToken, me, newToken, requireAuth } from '../../middleware/auth.js';
import { parse } from '../../middleware/validate.js';
import { AppError, conflict } from '../../errors.js';

const ARGON = { type: argon2.argon2id } as const;
// Pre-computed hash used to equalize timing when the account does not exist.
const DUMMY_HASH = argon2.hash('dummy-password-for-timing', ARGON);

function limiter(max: number, windowMs: number) {
  return rateLimit({
    windowMs, limit: max, standardHeaders: 'draft-7', legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many attempts. Try again later.' } });
    },
  });
}

export function authRouter({ db, config, clock }: Deps) {
  const r = Router();
  const loginLimiter = limiter(config.rateLimit.loginMax, config.rateLimit.windowMs);
  const registerLimiter = limiter(config.rateLimit.registerMax, config.rateLimit.windowMs);

  async function startSession(userId: string, res: import('express').Response) {
    const token = newToken();
    const now = clock();
    await db.session.create({
      data: {
        tokenHash: hashToken(token), csrfToken: newToken(), userId,
        expiresAt: new Date(now.getTime() + config.sessionTtlMs), renewedAt: now,
      },
    });
    res.cookie(SESSION_COOKIE, token, cookieOptions(config));
  }

  r.post('/register', registerLimiter, async (req, res) => {
    const input = parse(registerSchema, req.body);
    const passwordHash = await argon2.hash(input.password, ARGON);
    try {
      const user = await db.user.create({ data: { name: input.name, email: input.email, passwordHash } });
      await startSession(user.id, res);
      res.status(201).json({ id: user.id, name: user.name, email: user.email });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') {
        throw conflict('An account with this email already exists', { email: ['Email already in use'] });
      }
      throw e;
    }
  });

  r.post('/login', loginLimiter, async (req, res) => {
    const input = parse(loginSchema, req.body);
    const user = await db.user.findUnique({ where: { email: input.email } });
    const ok = await argon2.verify(user?.passwordHash ?? (await DUMMY_HASH), input.password);
    if (!user || !ok) throw new AppError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
    await startSession(user.id, res);
    res.json({ id: user.id, name: user.name, email: user.email });
  });

  r.post('/logout', requireAuth, async (req, res) => {
    await db.session.delete({ where: { id: req.auth!.sessionId } });
    res.clearCookie(SESSION_COOKIE, { ...cookieOptions(config), maxAge: undefined });
    res.status(204).end();
  });

  r.get('/me', requireAuth, (req, res) => res.json(me(req)));
  r.get('/csrf', requireAuth, (req, res) => res.json({ csrfToken: req.auth!.csrfToken }));
  return r;
}

export function profileRouter({ db }: Deps) {
  const r = Router();
  r.patch('/', requireAuth, async (req, res) => {
    const input = parse(updateProfileSchema, req.body);
    try {
      const u = await db.user.update({ where: { id: me(req).id }, data: input });
      res.json({ id: u.id, name: u.name, email: u.email });
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') {
        throw conflict('An account with this email already exists', { email: ['Email already in use'] });
      }
      throw e;
    }
  });
  return r;
}
