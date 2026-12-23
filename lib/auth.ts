import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import jwt from 'jsonwebtoken'

const STAFF_ROLES = new Set(['STAFF', 'ADMIN', 'SUPER_ADMIN'])

function normalizeEnvValue(value: string | undefined): string | undefined {
  if (!value) return undefined
  const trimmed = value.trim()
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return trimmed.slice(1, -1)
  }
  return trimmed
}

function getJwtSecret(): string {
  const secret = normalizeEnvValue(process.env.JWT_SECRET)
  if (secret) return secret
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable is required in production')
  }
  return 'dev-only-jwt-secret'
}

export interface JwtUser {
  id: string
  name: string
  email: string
  role: string
  phone: string | null
}

export function isStaffRole(role: string | undefined | null): boolean {
  return !!role && STAFF_ROLES.has(role)
}

export function signToken(user: JwtUser): string {
  return jwt.sign(user, getJwtSecret(), { expiresIn: '7d' })
}

export function verifyToken(token: string): JwtUser | null {
  try {
    return jwt.verify(token, getJwtSecret()) as JwtUser
  } catch {
    return null
  }
}

export async function getCurrentUser(): Promise<JwtUser | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get('auth_token')?.value
  if (!token) return null
  return verifyToken(token)
}

export async function requireStaff(): Promise<
  { user: JwtUser; error?: never } | { user?: never; error: NextResponse }
> {
  const user = await getCurrentUser()
  if (!user) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  if (!isStaffRole(user.role)) {
    return { error: NextResponse.json({ error: 'Forbidden' }, { status: 403 }) }
  }
  return { user }
}
