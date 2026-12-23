import { NextResponse } from 'next/server'
import { query } from '@/lib/db'
import { requireStaff } from '@/lib/auth'

export async function GET() {
  const auth = await requireStaff()
  if (auth.error) return auth.error

  try {
    const result = await query<{ ok: number }>('SELECT 1 AS ok')
    const dbOk = result?.[0]?.ok === 1
    return NextResponse.json({ status: 'ok', dbOk })
  } catch (error: any) {
    console.error('Debug health check failed:', error)
    return NextResponse.json(
      { status: 'error', message: 'Database connectivity error' },
      { status: 500 }
    )
  }
}
