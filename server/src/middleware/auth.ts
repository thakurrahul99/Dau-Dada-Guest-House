import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { AdminUser, type AdminRole } from '../models/AdminUser.js';

export interface AuthPayload {
  userId: string;
  email: string;
  role: AdminRole;
  name: string;
  tokenVersion: number;
}

export interface AuthenticatedRequest extends Request {
  admin?: AuthPayload;
}

export const AUTH_COOKIE_NAME = 'sddgh_admin_token';

export function signAdminToken(payload: AuthPayload): string {
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export async function requireAdminAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const cookieToken = req.cookies?.[AUTH_COOKIE_NAME];
  const header = req.headers.authorization;
  const bearerToken = header?.startsWith('Bearer ') ? header.slice(7).trim() : undefined;
  const token = cookieToken || bearerToken;

  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthPayload;
    const user = await AdminUser.findById(decoded.userId)
      .select('isActive tokenVersion role email name')
      .lean();
    if (!user || !user.isActive || (user.tokenVersion ?? 0) !== (decoded.tokenVersion ?? 0)) {
      res.status(401).json({ error: 'Session invalidated. Please sign in again.' });
      return;
    }
    req.admin = {
      userId: String(user._id),
      email: user.email,
      role: user.role,
      name: user.name,
      tokenVersion: user.tokenVersion ?? 0,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session. Please sign in again.' });
  }
}

export function requireRole(...roles: AdminRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.admin || !roles.includes(req.admin.role)) {
      res.status(403).json({ error: 'Insufficient permissions for this action.' });
      return;
    }
    next();
  };
}
