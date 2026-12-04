import type { NextFunction, Request, Response } from 'express';
import { isDatabaseConnected } from '../config/db.ts';
import { User, type UserRole } from '../models/User.ts';
import { verifyToken } from '../utils/jwt.ts';
import { AppError } from './errorMiddleware.ts';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
}

function parseCookieToken(cookieHeader: string | undefined): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';');
  for (const part of parts) {
    const [rawKey, ...rawVal] = part.trim().split('=');
    if (rawKey === 'eventease_token') {
      return decodeURIComponent(rawVal.join('='));
    }
  }
  return null;
}

export function requireDatabase(_req: Request, _res: Response, next: NextFunction): void {
  if (!isDatabaseConnected()) {
    next(
      new AppError(
        'MongoDB Atlas is not connected. Configure MONGODB_URI in your environment secrets and restart the server.',
        503
      )
    );
    return;
  }
  next();
}

export async function protect(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    let token: string | null = null;
    let usedCookie = false;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    } else {
      token = parseCookieToken(req.headers.cookie);
      usedCookie = Boolean(token);
    }

    if (!token) {
      next(new AppError('Authentication required. Please sign in to continue.', 401));
      return;
    }

    // Verify CSRF header or origin match on cookie-authenticated mutations
    if (usedCookie && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase())) {
      const requestedWith = req.headers['x-requested-with'];
      const origin = req.headers.origin;
      const host = (req.headers['x-forwarded-host'] as string | undefined) || req.headers.host;
      let originValid = false;
      if (origin && host) {
        try {
          originValid = new URL(origin).host === host;
        } catch {
          originValid = false;
        }
      }
      if (requestedWith !== 'XMLHttpRequest' && !originValid) {
        next(new AppError('Invalid request origin for session action.', 403));
        return;
      }
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select('name email role');
    if (!user) {
      next(new AppError('User account no longer exists.', 401));
      return;
    }

    req.user = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : parseCookieToken(req.headers.cookie);

    if (!token || !isDatabaseConnected()) {
      next();
      return;
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id).select('name email role');
    if (user) {
      req.user = {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      };
    }
  } catch {
    // Ignore invalid optional tokens so public endpoints remain accessible
  }
  next();
}

export function authorize(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          `Access denied. This action requires ${allowedRoles.join(' or ')} permissions.`,
          403
        )
      );
      return;
    }
    next();
  };
}
