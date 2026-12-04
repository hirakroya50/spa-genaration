import type { NextFunction, Request, Response } from 'express'

import {
  authEnabled,
  authRequired,
  readBearerToken,
  verifyAccessToken,
} from '../services/auth-service.ts'

export interface AuthedRequest extends Request {
  userId?: string
}

export async function optionalAuth(
  req: AuthedRequest,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  if (!authEnabled()) {
    next()
    return
  }
  const token = readBearerToken(req.headers.authorization)
  if (!token) {
    next()
    return
  }
  const user = await verifyAccessToken(token)
  if (user) req.userId = user.id
  next()
}

export async function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  if (authRequired() && !authEnabled()) {
    res.status(503).json({
      error:
        'Authentication is not fully configured. Add SUPABASE_ANON_KEY (or SUPABASE_PUBLISHABLE_KEY) to backend/.env and restart.',
    })
    return
  }
  if (!authEnabled()) {
    next()
    return
  }
  const token = readBearerToken(req.headers.authorization)
  if (!token) {
    res.status(401).json({ error: 'Sign in required' })
    return
  }
  const user = await verifyAccessToken(token)
  if (!user) {
    res.status(401).json({ error: 'Invalid or expired session' })
    return
  }
  req.userId = user.id
  next()
}