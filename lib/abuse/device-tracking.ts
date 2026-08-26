import 'server-only';
import crypto from 'crypto';

export const DEVICE_COOKIE_NAME = 'pm_device_id';
export const DEVICE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365 * 5; // 5 years

export function getDeviceIdFromRequest(request: Request): { deviceId: string; isNew: boolean } {
  const cookieHeader = request.headers.get('cookie') || '';
  const match = cookieHeader.match(new RegExp(`${DEVICE_COOKIE_NAME}=([^;]+)`));
  if (match) {
    return { deviceId: decodeURIComponent(match[1]), isNew: false };
  }
  return { deviceId: crypto.randomUUID(), isNew: true };
}

export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT || 'plugme-fallback-salt-change-me';
  return crypto.createHash('sha256').update(`${salt}:${ip}`).digest('hex');
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  return request.headers.get('x-real-ip') || 'unknown';
}
