import type { NextFunction, Request, Response } from 'express';
import { Organizer } from '../models/Organizer.ts';
import { User, type UserRole } from '../models/User.ts';
import { AppError } from '../middleware/errorMiddleware.ts';
import type { AuthenticatedRequest } from '../middleware/authMiddleware.ts';
import { signToken } from '../utils/jwt.ts';
import { appendAuditLog } from '../utils/logger.ts';

function setSessionCookie(req: Request, res: Response, token: string): void {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';

  res.cookie('eventease_token', token, {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { name, email, password, role, phone, organizationName, bio, city } = req.body as Record<
      string,
      unknown
    >;

    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      next(new AppError('Name, email, and password are required.', 400));
      return;
    }

    const sanitizedRole: UserRole = role === 'organizer' ? 'organizer' : 'participant';

    if (password.length < 6) {
      next(new AppError('Password must be at least 6 characters long.', 400));
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      next(new AppError('An account with this email address already exists.', 409));
      return;
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: sanitizedRole,
      phone: typeof phone === 'string' ? phone.trim() : undefined,
    });

    if (sanitizedRole === 'organizer') {
      await Organizer.create({
        userId: user._id,
        organizationName:
          typeof organizationName === 'string' && organizationName.trim()
            ? organizationName.trim()
            : `${user.name} Events`,
        bio:
          typeof bio === 'string' && bio.trim()
            ? bio.trim()
            : 'Verified EventEase organizer hosting curated community and professional gatherings.',
        contactEmail: user.email,
        contactPhone: typeof phone === 'string' ? phone.trim() : undefined,
        city: typeof city === 'string' ? city.trim() : undefined,
      });
    }

    const token = signToken({
      id: user._id.toString(),
      role: user.role,
      email: user.email,
    });

    setSessionCookie(req, res, token);

    await appendAuditLog({
      action: 'USER_REGISTERED',
      actorId: user._id.toString(),
      actorRole: user.role,
      details: `Registered ${user.role} account (${user.email})`,
    });

    res.status(201).json({
      success: true,
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || '',
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = req.body as Record<string, unknown>;

    if (typeof email !== 'string' || typeof password !== 'string') {
      next(new AppError('Email and password are required.', 400));
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      next(new AppError('Invalid email address or password.', 401));
      return;
    }

    const token = signToken({
      id: user._id.toString(),
      role: user.role,
      email: user.email,
    });

    setSessionCookie(req, res, token);

    await appendAuditLog({
      action: 'USER_LOGIN',
      actorId: user._id.toString(),
      actorRole: user.role,
      details: `Signed in (${user.email})`,
    });

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || '',
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req: Request, res: Response): Promise<void> {
  const isHttps =
    req.secure ||
    req.headers['x-forwarded-proto'] === 'https' ||
    process.env.NODE_ENV === 'production';

  res.clearCookie('eventease_token', {
    httpOnly: true,
    secure: isHttps,
    sameSite: isHttps ? 'none' : 'lax',
    partitioned: isHttps,
    path: '/',
  });

  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
}

export async function getMe(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      next(new AppError('Not authenticated.', 401));
      return;
    }

    const user = await User.findById(req.user.id).select('name email role phone createdAt');
    if (!user) {
      next(new AppError('User not found.', 404));
      return;
    }

    let organizerProfile = null;
    if (user.role === 'organizer') {
      organizerProfile = await Organizer.findOne({ userId: user._id });
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || '',
        createdAt: user.createdAt,
        organizerProfile,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function checkAdminStatus(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const adminCount = await User.countDocuments({ role: 'admin' });
    res.status(200).json({
      success: true,
      hasAdmin: adminCount > 0,
      requiresSetupKey: Boolean(process.env.ADMIN_SETUP_KEY?.trim()),
    });
  } catch (err) {
    next(err);
  }
}

export async function bootstrapAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const adminCount = await User.countDocuments({ role: 'admin' });
    if (adminCount > 0) {
      next(new AppError('An administrator account has already been claimed.', 403));
      return;
    }

    const configuredSetupKey = process.env.ADMIN_SETUP_KEY?.trim();
    const { name, email, password, setupKey } = req.body as Record<string, unknown>;

    if (configuredSetupKey && setupKey !== configuredSetupKey) {
      next(new AppError('Invalid administrator setup key.', 403));
      return;
    }

    if (typeof name !== 'string' || typeof email !== 'string' || typeof password !== 'string') {
      next(new AppError('Name, email, and password are required.', 400));
      return;
    }

    if (password.length < 6) {
      next(new AppError('Password must be at least 6 characters long.', 400));
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      next(new AppError('This email is already registered.', 409));
      return;
    }

    const adminUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'admin',
    });

    const token = signToken({
      id: adminUser._id.toString(),
      role: adminUser.role,
      email: adminUser.email,
    });

    setSessionCookie(req, res, token);

    await appendAuditLog({
      action: 'ADMIN_BOOTSTRAPPED',
      actorId: adminUser._id.toString(),
      actorRole: 'admin',
      details: `Initial admin account claimed (${adminUser.email})`,
    });

    res.status(201).json({
      success: true,
      token,
      user: {
        id: adminUser._id.toString(),
        name: adminUser.name,
        email: adminUser.email,
        role: adminUser.role,
      },
    });
  } catch (err) {
    next(err);
  }
}
