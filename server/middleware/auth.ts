import type { Request, Response, NextFunction } from 'express';
import { getApps, getApp, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'node:fs';
import path from 'node:path';

let firebaseAdminReady = false;

function ensureAdminAuth() {
  if (firebaseAdminReady) return getAuth();
  try {
    const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    if (fs.existsSync(configPath)) {
      const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8')) as { projectId?: string };
      if (cfg.projectId && cfg.projectId !== 'remixed-project-id') {
        if (!getApps().length) {
          initializeApp({ projectId: cfg.projectId });
        } else {
          getApp();
        }
        firebaseAdminReady = true;
      }
    }
  } catch (err) {
    console.warn('Firebase Admin init warning:', err instanceof Error ? err.message : err);
  }
  return firebaseAdminReady ? getAuth() : null;
}

export interface AuthenticatedRequest extends Request {
  user?: {
    uid: string;
    email?: string;
    emailVerified: boolean;
    isAdmin: boolean;
  };
}

const BOOTSTRAP_ADMIN_EMAIL = 'charankumarreddy149@gmail.com';

export async function optionalFirebaseAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return next();
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) return next();

  const adminAuth = ensureAdminAuth();
  if (!adminAuth) return next();

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: Boolean(decoded.email_verified),
      isAdmin: Boolean(decoded.email_verified && decoded.email === BOOTSTRAP_ADMIN_EMAIL),
    };
  } catch {
    // Invalid token ignored in optional middleware
  }
  next();
}

export async function requireFirebaseAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Missing Bearer token.' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const adminAuth = ensureAdminAuth();
  if (!adminAuth) {
    return res.status(503).json({ error: 'Firebase token verifier unavailable.' });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: Boolean(decoded.email_verified),
      isAdmin: Boolean(decoded.email_verified && decoded.email === BOOTSTRAP_ADMIN_EMAIL),
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired Firebase ID token.' });
  }
}

export function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  if (!req.user?.isAdmin) {
    return res.status(403).json({ error: 'Administrator privileges required.' });
  }
  return next();
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(maxPerMinute: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${req.path}:${ip}`;
    const now = Date.now();
    const bucket = rateBuckets.get(key);
    if (!bucket || bucket.resetAt < now) {
      rateBuckets.set(key, { count: 1, resetAt: now + 60_000 });
      return next();
    }
    if (bucket.count >= maxPerMinute) {
      return res.status(429).json({ error: 'Rate limit exceeded. Please retry in a minute.' });
    }
    bucket.count += 1;
    return next();
  };
}
