import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { queryOne } from '@/lib/db'
import { calculateBookingQuote, generateReferenceId, validateStayDates } from '@/lib/booking-utils'

function getStripeClient(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('STRIPE_SECRET_KEY environment variable is required in production')
    }
    return new Stripe('sk_test_mock', { apiVersion: '2026-08-26.dahlia' })
  }
  return new Stripe(key, { apiVersion: '2026-08-26.dahlia' })
}

export async function POST(req: Request) {
  try {
    const stripe = getStripeClient()
    const body = await req.json()
    const { roomSlug, checkIn, checkOut, guests, guestName, guestEmail, guestPhone, specialRequests, promoCode } = body

    if (!roomSlug || !checkIn || !checkOut || !guestName || !guestEmail) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    const dateCheck = validateStayDates(checkIn, checkOut)
    if (!dateCheck.valid) {
      return NextResponse.json({ error: dateCheck.error }, { status: 400 })
    }
    const { checkIn: checkInDate, checkOut: checkOutDate, nights } = dateCheck

    const settings = await queryOne<{ tax_rate: number }>(
      'SELECT tax_rate FROM hotel_settings LIMIT 1'
    )
    const taxRate = Number(settings?.tax_rate ?? 0.15)

    const roomType = await queryOne<{
      id: string; name: string; slug: string; base_price: number; capacity: number
    }>(
      'SELECT id, name, slug, base_price, capacity FROM room_type WHERE slug = $1',
      [roomSlug]
    )

    if (!roomType) {
      return NextResponse.json({ error: 'Room category not found' }, { status: 404 })
    }

    const guestCount = parseInt(guests) || 1
    if (guestCount > roomType.capacity) {
      return NextResponse.json({ error: `Room capacity exceeded (max ${roomType.capacity} guests)` }, { status: 400 })
    }

    const availableRoom = await queryOne<{ id: string }>(
      `SELECT r.id FROM room r
       WHERE r.room_type_id = $1
         AND r.status != 'MAINTENANCE'
         AND NOT EXISTS (
           SELECT 1 FROM booking_room br
           JOIN booking b ON b.id = br.booking_id
           WHERE br.room_id = r.id
             AND b.status NOT IN ('CANCELLED', 'NO_SHOW', 'CHECKED_OUT')
             AND b.check_in < $3
             AND b.check_out > $2
         )
       LIMIT 1`,
      [roomType.id, checkInDate.toISOString(), checkOutDate.toISOString()]
    )

    if (!availableRoom) {
      return NextResponse.json({ error: 'No rooms available for the selected dates' }, { status: 409 })
    }

    let discountType: string | null = null
    let discountValue: number | null = null
    let appliedPromoCode: string | null = null

    if (promoCode) {
      const promo = await queryOne<{
        id: string; discount_type: string; value: number
      }>(
        `SELECT id, discount_type, value FROM promo_code
         WHERE code = $1 AND active = true
           AND (usage_limit IS NULL OR used_count < usage_limit)
           AND NOW() BETWEEN valid_from AND valid_to`,
        [promoCode]
      )
      if (promo) {
        discountType = promo.discount_type
        discountValue = promo.value
        appliedPromoCode = promoCode
      }
    }

    const { totalPrice } = calculateBookingQuote({
      nights,
      basePrice: Number(roomType.base_price),
      taxRate,
      discountType,
      discountValue,
    })
    const referenceId = generateReferenceId()

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `Eset Hotel - ${roomType.name}`,
              description: `${nights} night${nights > 1 ? 's' : ''} from ${checkInDate.toLocaleDateString()} to ${checkOutDate.toLocaleDateString()}`,
            },
            unit_amount: Math.round(totalPrice * 100),
          },
          quantity: 1,
        },
      ],
      mode: 'payment',
      success_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/booking/confirmation/${referenceId}`,
      cancel_url: `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/booking/checkout?room=${roomSlug}&checkIn=${checkIn}&checkOut=${checkOut}&guests=${guests}`,
      metadata: {
        referenceId,
        roomSlug,
        checkIn: checkInDate.toISOString(),
        checkOut: checkOutDate.toISOString(),
        guests: String(guestCount),
        guestName,
        guestEmail,
        guestPhone: guestPhone || '',
        specialRequests: specialRequests || '',
        totalPrice: String(totalPrice),
        taxRate: String(taxRate),
        nights: String(nights),
        basePrice: String(roomType.base_price),
        promoCode: appliedPromoCode || '',
      },
    })

    return NextResponse.json({ url: session.url || `/booking/confirmation/${referenceId}`, referenceId })
  } catch (error) {
    console.error('Error creating checkout session:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
