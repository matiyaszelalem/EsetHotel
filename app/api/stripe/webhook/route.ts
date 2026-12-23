import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { headers } from 'next/headers'
import { queryOne, transaction } from '@/lib/db'

function getStripeConfig(): { stripe: Stripe; endpointSecret: string } {
  const key = process.env.STRIPE_SECRET_KEY
  const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET
  if ((!key || !endpointSecret) && process.env.NODE_ENV === 'production') {
    throw new Error('STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET are required in production')
  }
  return {
    stripe: new Stripe(key || 'sk_test_mock', { apiVersion: '2026-08-26.dahlia' }),
    endpointSecret: endpointSecret || 'whsec_mock',
  }
}

export async function POST(req: Request) {
  const { stripe, endpointSecret } = getStripeConfig()
  const body = await req.text()
  const sig = (await headers()).get('stripe-signature') as string

  let event: Stripe.Event

  try {
    event = stripe.webhooks.constructEvent(body, sig, endpointSecret)
  } catch (err: any) {
    console.error('Webhook signature verification failed:', err.message)
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const meta = session.metadata || {}

    if (meta.referenceId) {
      const existingBooking = await queryOne<{ id: string }>(
        'SELECT id FROM booking WHERE reference_id = $1', [meta.referenceId]
      )

      if (existingBooking) {
        await transaction(async (tx) => {
          await tx.execute(
            `UPDATE booking SET status = 'CONFIRMED', payment_method = 'stripe', total_price = $1
             WHERE id = $2 AND status = 'PENDING'`,
            [(session.amount_total || 0) / 100, existingBooking.id]
          )
          await tx.execute(
            'INSERT INTO payment (booking_id, stripe_session_id, amount, status) VALUES ($1, $2, $3, $4)',
            [existingBooking.id, session.id, (session.amount_total || 0) / 100, 'COMPLETED']
          )
        })
      } else {
        await transaction(async (tx) => {
          const roomType = await tx.queryOne<{ id: string }>(
            'SELECT id FROM room_type WHERE slug = $1', [meta.roomSlug]
          )
          if (!roomType) throw new Error('Room type not found')

          const lockedRoom = await tx.queryOne<{ id: string; room_number: string }>(
            `SELECT r.id, r.room_number
             FROM room r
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
             ORDER BY r.room_number ASC
             LIMIT 1
             FOR UPDATE OF r SKIP LOCKED`,
            [roomType.id, meta.checkIn, meta.checkOut]
          )
          if (!lockedRoom) throw new Error('No rooms available')

          let promoCodeId: string | null = null
          if (meta.promoCode) {
            const promo = await tx.queryOne<{ id: string }>(
              `UPDATE promo_code
               SET used_count = used_count + 1
               WHERE code = $1
                 AND active = true
                 AND (usage_limit IS NULL OR used_count < usage_limit)
               RETURNING id`,
              [meta.promoCode]
            )
            promoCodeId = promo?.id || null
          }

          const b = await tx.queryOne<{ id: string; reference_id: string }>(
            `INSERT INTO booking (reference_id, guest_name, guest_email, guest_phone,
              special_requests, check_in, check_out, guests, status, payment_method,
              total_price, promo_code_id, applied_tax_rate, source)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'CONFIRMED', 'stripe', $9, $10, $11, 'DIRECT')
             RETURNING id, reference_id`,
            [
              meta.referenceId, meta.guestName, meta.guestEmail,
              meta.guestPhone || null, meta.specialRequests || null,
              meta.checkIn, meta.checkOut, parseInt(meta.guests || '1'),
              ((session.amount_total || 0) / 100), promoCodeId, parseFloat(meta.taxRate || '0.15'),
            ]
          )

          await tx.execute(
            'INSERT INTO booking_room (booking_id, room_id, price_per_night) VALUES ($1, $2, $3)',
            [b!.id, lockedRoom.id, parseFloat(meta.basePrice || '0')]
          )

          await tx.execute(
            'INSERT INTO payment (booking_id, stripe_session_id, amount, status) VALUES ($1, $2, $3, $4)',
            [b!.id, session.id, (session.amount_total || 0) / 100, 'COMPLETED']
          )
        })
      }

      try {
        const { createNotification } = await import('@/lib/notifications')
        const amount = ((session.amount_total || 0) / 100).toFixed(2)
        await createNotification(
          'PAYMENT_RECEIVED',
          'Payment Confirmed',
          `Stripe payment of $${amount} received for ${meta.referenceId}`,
          meta.referenceId
        )
      } catch (e) {
        console.error('Failed to create notification:', e)
      }
    }
  }

  return NextResponse.json({ received: true })
}
