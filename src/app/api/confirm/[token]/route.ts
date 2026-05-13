import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { sendeBestaetigung } from '@/lib/email'
import { Booking } from '@/lib/types'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const db = getSupabaseAdmin()

  // Confirmation anhand Token finden
  const { data: conf } = await db
    .from('confirmations')
    .select('*')
    .eq('confirm_token', token)
    .single()

  if (!conf) return NextResponse.redirect(`${appUrl}/antwort?status=fehler`)
  if (conf.status !== 'pending') return NextResponse.redirect(`${appUrl}/antwort?status=bereits-bearbeitet`)

  // Diese Person als bestätigt markieren
  await db.from('confirmations')
    .update({ status: 'confirmed', responded_at: new Date().toISOString() })
    .eq('id', conf.id)

  // Prüfen ob ALLE Personen für diese Buchung bestätigt haben
  const { data: alleConfs } = await db
    .from('confirmations')
    .select('status')
    .eq('booking_id', conf.booking_id)

  const alleBestaetigt = alleConfs?.every(c => c.status === 'confirmed')

  if (alleBestaetigt) {
    // Buchung bestätigen und Gast benachrichtigen
    await db.from('bookings').update({ status: 'confirmed' }).eq('id', conf.booking_id)

    const { data: booking } = await db.from('bookings').select('*').eq('id', conf.booking_id).single()
    if (booking) await sendeBestaetigung(booking as Booking)

    return NextResponse.redirect(`${appUrl}/antwort?status=bestaetigt`)
  }

  // Noch nicht alle haben bestätigt
  return NextResponse.redirect(`${appUrl}/antwort?status=warten`)
}
