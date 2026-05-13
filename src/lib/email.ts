import { Resend } from 'resend'
import { format } from 'date-fns'
import { de } from 'date-fns/locale'
import QRCode from 'qrcode'
import { Booking, Owner } from './types'

function getResend() { return new Resend(process.env.RESEND_API_KEY) }
const FROM = () => process.env.RESEND_FROM_EMAIL || 'onboarding@resend.dev'
const APP_URL = () => process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

function formatDatum(dateStr: string) {
  return format(new Date(dateStr), 'dd. MMMM yyyy', { locale: de })
}

async function erstelleQrCode(booking: Booking): Promise<string | null> {
  const iban = process.env.BANK_IBAN
  const name = process.env.BANK_NAME
  const ort = process.env.BANK_ORT

  if (!iban || iban.startsWith('CH00')) return null

  // Swiss QR-Bill Format (Typ K = kombinierte Adresse)
  const ibanKompakt = iban.replace(/\s/g, '')
  const betrag = booking.total_price.toFixed(2)
  const qrDaten = [
    'SPC', '0200', '1',
    ibanKompakt, 'K',
    name, '', ort, '', '', 'CH',
    '', '', '', '', '', '', '',
    betrag, 'CHF',
    '', '', '', '', '', '', '',
    'NON', '', '',
    'EPD'
  ].join('\n')

  try {
    return await QRCode.toDataURL(qrDaten, { width: 200, margin: 1 })
  } catch {
    return null
  }
}

export async function sendeAnfrageAnPerson(
  booking: Booking,
  conf: { email: string; name: string; confirm_token: string; reject_token: string }
) {
  const confirmUrl = `${APP_URL()}/api/confirm/${conf.confirm_token}`
  const rejectUrl = `${APP_URL()}/api/reject/${conf.reject_token}`

  const { error } = await getResend().emails.send({
    from: FROM(),
    to: conf.email,
    subject: `Neue Buchungsanfrage: ${formatDatum(booking.start_date)} – ${formatDatum(booking.end_date)}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2d6a4f;">🏡 Neue Buchungsanfrage – Dürrenbergli</h2>
        <p>Hallo ${conf.name},</p>
        <p>Es gibt eine neue Buchungsanfrage:</p>

        <table style="width:100%; border-collapse: collapse; margin: 20px 0;">
          <tr><td style="padding: 8px; color: #666;">Gast</td><td style="padding: 8px; font-weight: bold;">${booking.guest_name}</td></tr>
          <tr style="background:#f9f9f9"><td style="padding: 8px; color: #666;">E-Mail</td><td style="padding: 8px;">${booking.guest_email}</td></tr>
          ${booking.guest_phone ? `<tr><td style="padding: 8px; color: #666;">Telefon</td><td style="padding: 8px;">${booking.guest_phone}</td></tr>` : ''}
          <tr style="background:#f9f9f9"><td style="padding: 8px; color: #666;">Anreise</td><td style="padding: 8px;">${formatDatum(booking.start_date)}</td></tr>
          <tr><td style="padding: 8px; color: #666;">Abreise</td><td style="padding: 8px;">${formatDatum(booking.end_date)}</td></tr>
          <tr style="background:#f9f9f9"><td style="padding: 8px; color: #666;">Nächte</td><td style="padding: 8px;">${booking.num_nights}</td></tr>
          <tr><td style="padding: 8px; color: #666;">Personen</td><td style="padding: 8px;">${booking.num_persons}</td></tr>
          <tr style="background:#f9f9f9"><td style="padding: 8px; color: #666;">Betrag</td><td style="padding: 8px; font-weight: bold;">CHF ${booking.total_price.toFixed(2)}</td></tr>
        </table>

        <p>Bitte bestätigen oder lehnen Sie die Anfrage ab:</p>
        <div style="margin: 30px 0;">
          <a href="${confirmUrl}" style="background:#2d6a4f; color:white; padding:14px 28px; text-decoration:none; border-radius:6px; font-size:16px; margin-right:12px;">✓ Annehmen</a>
          <a href="${rejectUrl}" style="background:#c0392b; color:white; padding:14px 28px; text-decoration:none; border-radius:6px; font-size:16px;">✗ Ablehnen</a>
        </div>
        <p style="color:#999; font-size:12px;">Diese Anfrage wurde automatisch generiert.</p>
      </div>
    `,
  })
  if (error) throw new Error(`Resend Fehler: ${JSON.stringify(error)}`)
}

export async function sendeRechnungAnGast(booking: Booking) {
  const qrCode = await erstelleQrCode(booking)

  const qrBlock = qrCode
    ? `<div style="margin-top: 24px; text-align: center;">
        <p style="font-size:13px; color:#555; margin-bottom:8px;">QR-Code für Banküberweisung:</p>
        <img src="${qrCode}" width="160" height="160" alt="QR-Code Zahlung" style="border: 1px solid #ddd; border-radius: 8px;" />
       </div>`
    : ''

  await getResend().emails.send({
    from: FROM(),
    to: booking.guest_email,
    subject: `Rechnung Dürrenbergli – ${formatDatum(booking.start_date)}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2d6a4f;">🏡 Rechnung Dürrenbergli</h2>
        <p>Hallo ${booking.guest_name},</p>
        <p>Herzlichen Dank für Ihren Aufenthalt! Hier ist Ihre Rechnung:</p>

        <h3 style="color: #2d6a4f; border-bottom: 2px solid #2d6a4f; padding-bottom: 8px;">Buchungsdetails</h3>
        <table style="width:100%; border-collapse: collapse; margin: 10px 0;">
          <tr style="background:#f9f9f9"><td style="padding: 8px; color: #666;">Anreise</td><td style="padding: 8px; font-weight: bold;">${formatDatum(booking.start_date)}</td></tr>
          <tr><td style="padding: 8px; color: #666;">Abreise</td><td style="padding: 8px; font-weight: bold;">${formatDatum(booking.end_date)}</td></tr>
          <tr style="background:#f9f9f9"><td style="padding: 8px; color: #666;">Personen</td><td style="padding: 8px;">${booking.num_persons}</td></tr>
        </table>

        <h3 style="color: #2d6a4f; border-bottom: 2px solid #2d6a4f; padding-bottom: 8px;">Rechnung</h3>
        <table style="width:100%; border-collapse: collapse; margin: 10px 0;">
          <tr style="background:#f9f9f9"><td style="padding: 8px; color: #666;">Berechnung</td><td style="padding: 8px;">${booking.num_nights} Nächte × ${booking.num_persons} Personen × CHF 10.00</td></tr>
          <tr style="border-top: 2px solid #2d6a4f;">
            <td style="padding: 12px 8px; font-weight: bold; font-size: 18px;">Total</td>
            <td style="padding: 12px 8px; font-weight: bold; font-size: 18px; color: #2d6a4f;">CHF ${booking.total_price.toFixed(2)}</td>
          </tr>
        </table>

        ${qrBlock}

        <p style="color:#999; font-size:12px; margin-top:24px;">Buchungsnummer: ${booking.id}</p>
      </div>
    `,
  })
}

export async function sendeAbsageAnGast(booking: Booking) {
  await getResend().emails.send({
    from: FROM(),
    to: booking.guest_email,
    subject: `Buchungsanfrage Dürrenbergli – ${formatDatum(booking.start_date)}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #c0392b;">Buchungsanfrage nicht möglich</h2>
        <p>Hallo ${booking.guest_name},</p>
        <p>Leider können wir Ihre Anfrage für den Zeitraum <strong>${formatDatum(booking.start_date)} – ${formatDatum(booking.end_date)}</strong> nicht bestätigen.</p>
        <p>Bitte versuchen Sie einen anderen Zeitraum oder kontaktieren Sie uns direkt.</p>
        <p>Wir entschuldigen uns für die Unannehmlichkeiten.</p>
      </div>
    `,
  })
}

export async function sendeBestaetigung(booking: Booking) {
  await getResend().emails.send({
    from: FROM(),
    to: booking.guest_email,
    subject: `✓ Buchung bestätigt – Dürrenbergli ${formatDatum(booking.start_date)}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #2d6a4f;">✓ Ihre Buchung ist bestätigt!</h2>
        <p>Hallo ${booking.guest_name},</p>
        <p>Wir freuen uns auf Ihren Aufenthalt im Dürrenbergli!</p>

        <table style="width:100%; border-collapse: collapse; margin: 20px 0;">
          <tr style="background:#f9f9f9"><td style="padding: 8px; color: #666;">Anreise</td><td style="padding: 8px; font-weight: bold;">${formatDatum(booking.start_date)}</td></tr>
          <tr><td style="padding: 8px; color: #666;">Abreise</td><td style="padding: 8px; font-weight: bold;">${formatDatum(booking.end_date)}</td></tr>
          <tr style="background:#f9f9f9"><td style="padding: 8px; color: #666;">Personen</td><td style="padding: 8px;">${booking.num_persons}</td></tr>
          <tr><td style="padding: 8px; color: #666;">Betrag</td><td style="padding: 8px;">CHF ${booking.total_price.toFixed(2)} (Rechnung folgt nach dem Aufenthalt)</td></tr>
        </table>

        <p style="color:#999; font-size:12px;">Buchungsnummer: ${booking.id}</p>
      </div>
    `,
  })
}
