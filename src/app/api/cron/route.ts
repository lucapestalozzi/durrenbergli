import { NextRequest, NextResponse } from 'next/server'
import { format } from 'date-fns'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { sendeRechnungAnGast } from '@/lib/email'
import { Booking } from '@/lib/types'

// Wird täglich von Vercel Cron aufgerufen
// Vercel-Secret schützt den Endpunkt vor unautorisierten Aufrufen
export async function GET(req: NextRequest) {
  const secret = req.headers.get('x-cron-secret')
  if (secret !== process.env.CRON_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const heute = format(new Date(), 'yyyy-MM-dd')

  // Alle bestätigten Buchungen suchen, die heute enden und noch keine Rechnung haben
  const { data: buchungen } = await getSupabaseAdmin()
    .from('bookings')
    .select('*')
    .eq('status', 'confirmed')
    .eq('invoice_sent', false)
    .eq('end_date', heute)

  if (!buchungen || buchungen.length === 0) {
    return NextResponse.json({ gesendet: 0 })
  }

  let gesendet = 0
  for (const booking of buchungen as Booking[]) {
    await sendeRechnungAnGast(booking)
    await getSupabaseAdmin()
      .from('bookings')
      .update({ invoice_sent: true })
      .eq('id', booking.id)
    gesendet++
  }

  return NextResponse.json({ gesendet })
}
