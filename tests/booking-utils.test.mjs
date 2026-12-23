import test from 'node:test'
import assert from 'node:assert/strict'
import {
  calculateBookingQuote,
  generateReferenceId,
  isAllowedIcalUrl,
  validateStayDates,
} from '../lib/booking-utils.ts'

test('generateReferenceId produces 1,000 unique ESH-XXXX-XXXX codes without collision', () => {
  const seen = new Set()
  for (let i = 0; i < 1000; i++) {
    const ref = generateReferenceId()
    assert.match(ref, /^ESH-[A-F0-9]{4}-[A-F0-9]{4}$/)
    assert.equal(seen.has(ref), false, `Duplicate reference generated: ${ref}`)
    seen.add(ref)
  }
})

test('validateStayDates enforces UTC boundaries, leap years, and invalid inputs', () => {
  const lateUtcDay = new Date('2026-12-22T23:59:59.000Z')

  assert.deepEqual(validateStayDates('not-a-date', '2026-12-25', lateUtcDay), {
    valid: false,
    error: 'Invalid date format',
  })

  assert.deepEqual(validateStayDates('2026-12-21', '2026-12-23', lateUtcDay), {
    valid: false,
    error: 'Check-in date cannot be in the past',
  })

  // Same UTC day at 00:00Z is allowed even late in the day
  const sameDayRes = validateStayDates('2026-12-22', '2026-12-23', lateUtcDay)
  assert.equal(sameDayRes.valid, true)
  if (sameDayRes.valid) assert.equal(sameDayRes.nights, 1)

  assert.deepEqual(validateStayDates('2026-12-25', '2026-12-25', lateUtcDay), {
    valid: false,
    error: 'Check-out must be after check-in',
  })

  // Leap year Feb 28 -> Mar 1 in 2028 is 2 nights
  const leapRes = validateStayDates('2028-02-28', '2028-03-01', lateUtcDay)
  assert.equal(leapRes.valid, true)
  if (leapRes.valid) assert.equal(leapRes.nights, 2)
})

test('calculateBookingQuote avoids floating-point drift and handles 100%+ discounts', () => {
  assert.deepEqual(
    calculateBookingQuote({ nights: 3, basePrice: 99.99, taxRate: 0.15 }),
    { subtotal: 299.97, taxes: 45, totalPrice: 344.97 }
  )

  assert.deepEqual(
    calculateBookingQuote({
      nights: 2,
      basePrice: 150,
      taxRate: 0.15,
      discountType: 'PERCENTAGE',
      discountValue: 100,
    }),
    { subtotal: 0, taxes: 0, totalPrice: 0 }
  )

  assert.deepEqual(
    calculateBookingQuote({
      nights: 1,
      basePrice: 80,
      taxRate: 0.15,
      discountType: 'FIXED',
      discountValue: 120,
    }),
    { subtotal: 0, taxes: 0, totalPrice: 0 }
  )
})

test('isAllowedIcalUrl blocks SSRF targets and allows public https calendars', () => {
  const blocked = [
    'http://calendar.booking.com/feed.ics',
    'ftp://example.com/feed.ics',
    'javascript:alert(1)',
    'https://localhost/cal.ics',
    'https://127.0.0.1/cal.ics',
    'https://[::1]/cal.ics',
    'https://169.254.169.254/latest/meta-data/',
    'https://10.0.0.5/internal.ics',
    'https://192.168.1.10/cal.ics',
    'https://172.16.0.1/cal.ics',
    'https://172.31.255.254/cal.ics',
    'https://nas.local/cal.ics',
    'https://service.internal/cal.ics',
    'not-a-url',
  ]

  for (const url of blocked) {
    assert.equal(isAllowedIcalUrl(url), false, `Expected blocked URL: ${url}`)
  }

  assert.equal(isAllowedIcalUrl('https://admin.booking.com/hotel/cal.ics'), true)
  assert.equal(isAllowedIcalUrl('https://172.32.0.1/cal.ics'), true)
})
