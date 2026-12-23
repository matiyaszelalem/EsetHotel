import crypto from 'crypto'

export function generateReferenceId(): string {
  const part1 = crypto.randomUUID().replace(/-/g, '').slice(0, 4).toUpperCase()
  const part2 = crypto.randomUUID().replace(/-/g, '').slice(0, 4).toUpperCase()
  return `ESH-${part1}-${part2}`
}

export interface StayDateValidationResult {
  valid: true
  checkIn: Date
  checkOut: Date
  nights: number
}

export interface StayDateValidationError {
  valid: false
  error: string
}

export function validateStayDates(
  checkInStr: string,
  checkOutStr: string,
  now: Date = new Date()
): StayDateValidationResult | StayDateValidationError {
  const checkIn = new Date(checkInStr)
  const checkOut = new Date(checkOutStr)

  if (isNaN(checkIn.getTime()) || isNaN(checkOut.getTime())) {
    return { valid: false, error: 'Invalid date format' }
  }

  const today = new Date(now)
  today.setUTCHours(0, 0, 0, 0)

  if (checkIn < today) {
    return { valid: false, error: 'Check-in date cannot be in the past' }
  }

  if (checkOut <= checkIn) {
    return { valid: false, error: 'Check-out must be after check-in' }
  }

  const nights = Math.ceil((checkOut.getTime() - checkIn.getTime()) / 86400000)
  if (nights < 1) {
    return { valid: false, error: 'Minimum stay is 1 night' }
  }

  return { valid: true, checkIn, checkOut, nights }
}

export interface BookingQuoteInput {
  nights: number
  basePrice: number
  taxRate: number
  discountType?: string | null
  discountValue?: number | null
}

export interface BookingQuote {
  subtotal: number
  taxes: number
  totalPrice: number
}

export function calculateBookingQuote({
  nights,
  basePrice,
  taxRate,
  discountType,
  discountValue,
}: BookingQuoteInput): BookingQuote {
  let subtotal = parseFloat((nights * basePrice).toFixed(2))

  if (discountType === 'PERCENTAGE' && discountValue != null) {
    subtotal = parseFloat((subtotal * (1 - discountValue / 100)).toFixed(2))
  } else if (discountType === 'FIXED' && discountValue != null) {
    subtotal = Math.max(0, parseFloat((subtotal - discountValue).toFixed(2)))
  }

  const taxes = parseFloat((subtotal * taxRate).toFixed(2))
  const totalPrice = parseFloat((subtotal + taxes).toFixed(2))

  return { subtotal, taxes, totalPrice }
}

export function isAllowedIcalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '')
    if (
      host === 'localhost' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^127\./.test(host) ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^169\.254\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^fc00:|^fd00:|^fe80:/i.test(host)
    ) {
      return false
    }
    return true
  } catch {
    return false
  }
}
