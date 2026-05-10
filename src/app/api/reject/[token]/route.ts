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

  const { data: booking } = await getSupabaseAdmin()
    .from('bookings')
    .select('*')
    .eq('reject_token', token)
    .single()

  if (!booking) {
    return NextResponse.redirect(`${appUrl}/antwort?status=fehler`)
  }

  if (booking.status !== 'pending') {
    return NextResponse.redirect(`${appUrl}/antwort?status=bereits-bearbeitet`)
  }

  await getSupabaseAdmin()
    .from('bookings')
    .update({ status: 'rejected' })
    .eq('id', booking.id)

  await sendeAbsageAnGast({ ...booking, status: 'rejected' } as Booking)

  return NextResponse.redirect(`${appUrl}/antwort?status=abgelehnt`)
}
