import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()

function walkFiles(dir, predicate) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, predicate))
    } else if (predicate(full)) {
      out.push(full)
    }
  }
  return out
}

test('Brand assets (icon.svg, apple-icon.png, opengraph-image.jpg) exist and are properly sized', () => {
  const icon = path.join(ROOT, 'app', 'icon.svg')
  const appleIcon = path.join(ROOT, 'app', 'apple-icon.png')
  const og = path.join(ROOT, 'app', 'opengraph-image.jpg')

  assert.equal(fs.existsSync(icon), true, 'app/icon.svg missing')
  assert.equal(fs.existsSync(appleIcon), true, 'app/apple-icon.png missing')
  assert.equal(fs.existsSync(og), true, 'app/opengraph-image.jpg missing')

  const ogSize = fs.statSync(og).size
  assert.ok(ogSize > 20_000 && ogSize < 300_000, `OG image size out of social-preview range: ${ogSize}`)
})

test('No native window.alert calls or deleted hero.png references remain in app/ or components/', () => {
  const files = [
    ...walkFiles(path.join(ROOT, 'app'), (f) => /\.(ts|tsx)$/.test(f)),
    ...walkFiles(path.join(ROOT, 'components'), (f) => /\.(ts|tsx)$/.test(f)),
  ]

  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8')
    assert.equal(/\balert\(/.test(src), false, `Native alert() found in ${file}`)
    assert.equal(/\/images\/hero\.png\b/.test(src), false, `Broken /images/hero.png reference in ${file}`)
  }
})

test('Production security guards are active in proxy, auth, Stripe, and room booking flows', () => {
  const proxySrc = fs.readFileSync(path.join(ROOT, 'proxy.ts'), 'utf8')
  assert.match(proxySrc, /\/api\/dashboard\/:path\*/)
  assert.match(proxySrc, /isStaffRole/)

  const authSrc = fs.readFileSync(path.join(ROOT, 'lib', 'auth.ts'), 'utf8')
  assert.match(authSrc, /NODE_ENV === 'production'/)
  assert.equal(/fallback-secret-do-not-use-in-production/.test(authSrc), false)

  const bookingsSrc = fs.readFileSync(path.join(ROOT, 'app', 'api', 'bookings', 'route.ts'), 'utf8')
  assert.equal(/SET status = 'RESERVED'/.test(bookingsSrc), false)
  assert.match(bookingsSrc, /FOR UPDATE OF r SKIP LOCKED/)

  const webhookSrc = fs.readFileSync(path.join(ROOT, 'app', 'api', 'stripe', 'webhook', 'route.ts'), 'utf8')
  assert.equal(/SET status = 'RESERVED'/.test(webhookSrc), false)
  assert.match(webhookSrc, /NODE_ENV === 'production'/)

  const accountLayoutSrc = fs.readFileSync(path.join(ROOT, 'app', '(account)', 'layout.tsx'), 'utf8')
  assert.match(accountLayoutSrc, /getCurrentUser\(\)/)
  assert.match(accountLayoutSrc, /cookieStore\.delete\('auth_token'\)/)
})
