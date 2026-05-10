import { NextRequest, NextResponse } from 'next/server'
import { differenceInCalendarDays, parseISO, getMonth } from 'date-fns'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { sendeAnfrageAnBesitzer } from '@/lib/email'
import { Booking, Owner } from '@/lib/types'

export async function POST(req: NextRequest) {
  const body = await req.json()
  const { guest_name, guest_email, guest_phone, start_date, end_date, num_persons } = body

  if (!guest_name || !guest_email || !start_date || !end_date || !num_persons) {
    return NextResponse.json({ error: 'Pflichtfelder fehlen' }, { status: 400 })
  }

  const startD = parseISO(start_date)
  const endD = parseISO(end_date)
  const num_nights = differenceInCalendarDays(endD, startD)

  if (num_nights < 1) {
    return NextResponse.json({ error: 'Ungültige Daten' }, { status: 400 })
  }

  // Überschneidung mit bestehenden Buchungen prüfen
  const { data: overlapping } = await getSupabaseAdmin()
    .from('bookings')
    .select('id')
    .in('status', ['pending', 'confirmed'])
    .or(`start_date.lte.${end_date},end_date.gte.${start_date}`)
    .not('start_date', 'gte', end_date)
    .not('end_date', 'lte', start_date)

  if (overlapping && overlapping.length > 0) {
    return NextResponse.json({ error: 'Diese Daten sind bereits belegt' }, { status: 409 })
  }

  const total_price = num_nights * num_persons * 10

  // Besitzer des Anreisemonats finden (Monat: 1-12)
  const month = getMonth(startD) + 1
  const { data: owners } = await getSupabaseAdmin()
    .from('owners')
    .select('*')
    .contains('months', [month])

  if (!owners || owners.length === 0) {
    return NextResponse.json({ error: 'Kein Besitzer für diesen Monat konfiguriert' }, { status: 500 })
  }

  // Buchung erstellen
  const { data: booking, error } = await getSupabaseAdmin()
    .from('bookings')
    .insert({
      guest_name,
      guest_email,
      guest_phone: guest_phone || null,
      start_date,
      end_date,
      num_persons,
      num_nights,
      total_price,
      status: 'pending',
    })
    .select()
    .single()

  if (error || !booking) {
    return NextResponse.json({ error: 'Buchung konnte nicht gespeichert werden' }, { status: 500 })
  }

  // E-Mail an alle Besitzer des Monats senden
  for (const owner of owners as Owner[]) {
    await sendeAnfrageAnBesitzer(booking as Booking, owner)
  }

  return NextResponse.json({ success: true, bookingId: booking.id })
}
