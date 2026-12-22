import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { AdminUser } from '../models/AdminUser.js';
import {
  AUTH_COOKIE_NAME,
  requireAdminAuth,
  signAdminToken,
  type AuthenticatedRequest,
} from '../middleware/auth.js';
import {
  changePasswordRateLimiter,
  loginRateLimiter,
} from '../middleware/rateLimiters.js';
import { env, validateAdminPasswordStrength } from '../config/env.js';

const router = Router();

function getCookieOptions() {
  const isCrossSiteNone = env.cookieSameSite === 'none';
  return {
    httpOnly: true,
    sameSite: env.cookieSameSite,
    secure: env.nodeEnv === 'production' || isCrossSiteNone,
    path: '/',
  } as const;
}

const loginSchema = z.object({
  email: z.string().email().trim().toLowerCase(),
  password: z.string().min(6).max(128),
});

router.post('/login', loginRateLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid email and password.' });
    return;
  }

  const { email, password } = parsed.data;
  const user = await AdminUser.findOne({ email, isActive: true });
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);
  if (!isValid) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAdminToken({
    userId: String(user._id),
    email: user.email,
    role: user.role,
    name: user.name,
    tokenVersion: user.tokenVersion ?? 0,
  });

  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getCookieOptions(),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });

  res.json({
    admin: {
      id: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
    },
  });
});

router.post('/logout', (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
  res.json({ ok: true });
});

router.post('/logout-all', requireAdminAuth, async (req: AuthenticatedRequest, res) => {
  if (req.admin?.userId) {
    await AdminUser.findByIdAndUpdate(req.admin.userId, { $inc: { tokenVersion: 1 } });
  }
  res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
  res.json({ ok: true });
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required.').max(128),
  newPassword: z.string().min(12, 'New password must be at least 12 characters.').max(128),
});

router.post(
  '/change-password',
  requireAdminAuth,
  changePasswordRateLimiter,
  async (req: AuthenticatedRequest, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid password payload.',
      });
      return;
    }

    const { currentPassword, newPassword } = parsed.data;
    const user = await AdminUser.findById(req.admin?.userId);
    if (!user || !user.isActive) {
      res.status(401).json({ error: 'Account is no longer active.' });
      return;
    }

    const currentMatches = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!currentMatches) {
      res.status(400).json({ error: 'Current password is incorrect.' });
      return;
    }

    if (newPassword === currentPassword) {
      res.status(400).json({ error: 'New password must be different from your current password.' });
      return;
    }

    const strengthError = validateAdminPasswordStrength(newPassword);
    if (strengthError) {
      res.status(400).json({ error: strengthError });
      return;
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();

    const newToken = signAdminToken({
      userId: String(user._id),
      email: user.email,
      role: user.role,
      name: user.name,
      tokenVersion: user.tokenVersion,
    });

    res.cookie(AUTH_COOKIE_NAME, newToken, {
      ...getCookieOptions(),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.json({
      ok: true,
      message: 'Password updated successfully. All previous sessions have been signed out.',
    });
  }
);

router.get('/me', requireAdminAuth, async (req: AuthenticatedRequest, res) => {
  const user = await AdminUser.findById(req.admin?.userId).select('email name role isActive');
  if (!user || !user.isActive) {
    res.status(401).json({ error: 'Session no longer active.' });
    return;
  }
  res.json({
    admin: {
      id: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
    },
  });
});

export default router;
