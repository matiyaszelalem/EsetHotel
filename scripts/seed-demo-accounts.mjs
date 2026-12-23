import { hash } from 'bcryptjs'
import pg from 'pg'

const { Pool } = pg

const DEMO_ACCOUNTS = [
  {
    name: 'Eset Super Admin',
    email: 'superadmin@esethotel.com',
    password: 'EsetSuper@2026!',
    role: 'SUPER_ADMIN',
    phone: '+251911000001',
  },
  {
    name: 'Eset Hotel Admin',
    email: 'admin@esethotel.com',
    password: 'EsetAdmin@2026!',
    role: 'ADMIN',
    phone: '+251911000002',
  },
  {
    name: 'Eset Front Desk Staff',
    email: 'staff@esethotel.com',
    password: 'EsetStaff@2026!',
    role: 'STAFF',
    phone: '+251911000003',
  },
]

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing in environment')
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL })

  try {
    await pool.query(`
      ALTER TABLE "user" DROP CONSTRAINT IF EXISTS user_role_check;
      ALTER TABLE "user" ADD CONSTRAINT user_role_check
        CHECK (role = ANY (ARRAY['GUEST'::text, 'STAFF'::text, 'ADMIN'::text, 'SUPER_ADMIN'::text]));
    `)

    for (const account of DEMO_ACCOUNTS) {
      const passwordHash = await hash(account.password, 12)
      await pool.query(
        `INSERT INTO "user" (name, email, password_hash, role, phone)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (email) DO UPDATE SET
           name = EXCLUDED.name,
           password_hash = EXCLUDED.password_hash,
           role = EXCLUDED.role,
           phone = EXCLUDED.phone,
           updated_at = NOW()`,
        [account.name, account.email, passwordHash, account.role, account.phone]
      )
    }

    const { rows } = await pool.query(
      `SELECT id, name, email, role, phone
       FROM "user"
       WHERE email = ANY($1)
       ORDER BY role, email`,
      [DEMO_ACCOUNTS.map((a) => a.email)]
    )
    console.table(rows)
  } finally {
    await pool.end()
  }
}

main().catch((err) => {
  console.error('Failed to seed demo accounts:', err.message)
  process.exit(1)
})
