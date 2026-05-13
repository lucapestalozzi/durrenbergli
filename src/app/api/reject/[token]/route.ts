import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase-admin'
import { sendeAbsageAnGast } from '@/lib/email'
import { Booking } from '@/lib/types'

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
  const db = getSupabaseAdmin()

  const { data: conf } = await db
    .from('confirmations')
    .select('*')
    .eq('reject_token', token)
    .single()

  if (!conf) return NextResponse.redirect(`${appUrl}/antwort?status=fehler`)
  if (conf.status !== 'pending') return NextResponse.redirect(`${appUrl}/antwort?status=bereits-bearbeitet`)

  // Diese Person und die ganze Buchung als abgelehnt markieren
  await db.from('confirmations')
    .update({ status: 'rejected', responded_at: new Date().toISOString() })
    .eq('id', conf.id)

  await db.from('bookings').update({ status: 'rejected' }).eq('id', conf.booking_id)

  const { data: booking } = await db.from('bookings').select('*').eq('id', conf.booking_id).single()
  if (booking) await sendeAbsageAnGast(booking as Booking)

  return NextResponse.redirect(`${appUrl}/antwort?status=abgelehnt`)
}
