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

  const { data: booking } = await getSupabaseAdmin()
    .from('bookings')
    .select('*')
    .eq('confirm_token', token)
    .single()

  if (!booking) {
    return NextResponse.redirect(`${appUrl}/antwort?status=fehler`)
  }

  if (booking.status !== 'pending') {
    return NextResponse.redirect(`${appUrl}/antwort?status=bereits-bearbeitet`)
  }

  await getSupabaseAdmin()
    .from('bookings')
    .update({ status: 'confirmed' })
    .eq('id', booking.id)

  // Nur Bestätigung senden – Rechnung kommt automatisch am Abreisetag
  await sendeBestaetigung({ ...booking, status: 'confirmed' } as Booking)

  return NextResponse.redirect(`${appUrl}/antwort?status=bestaetigt`)
}
