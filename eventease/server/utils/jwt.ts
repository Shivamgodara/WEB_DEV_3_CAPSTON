import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

// Use server-side JWT_SECRET env var, or generate an ephemeral cryptographically random key in memory
const IN_MEMORY_JWT_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const envSecret = process.env.JWT_SECRET?.trim();
  return envSecret && envSecret.length >= 16 ? envSecret : IN_MEMORY_JWT_SECRET;
}

export interface JwtPayloadData {
  id: string;
  role: 'admin' | 'organizer' | 'participant';
  email: string;
}

export function signToken(payload: JwtPayloadData): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifyToken(token: string): JwtPayloadData {
  const decoded = jwt.verify(token, getJwtSecret());
  if (typeof decoded === 'string' || !decoded || !('id' in decoded)) {
    throw new Error('Invalid token payload');
  }
  return decoded as JwtPayloadData;
}
