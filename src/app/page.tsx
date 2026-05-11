'use client'
import { useState, useEffect } from 'react'
import { format, differenceInCalendarDays } from 'date-fns'
import { de } from 'date-fns/locale'
import { useRouter } from 'next/navigation'
import Kalender from '@/components/Kalender'
import { getSupabase } from '@/lib/supabase'
import { BookedRange, Owner } from '@/lib/types'

const MONATE = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez']

function besitzerFuerMonat(owners: Owner[], monat: number): string {
  return owners.find(o => o.months.includes(monat))?.name ?? ''
}

export default function Home() {
  const router = useRouter()
  const [bookedRanges, setBookedRanges] = useState<BookedRange[]>([])
  const [owners, setOwners] = useState<Owner[]>([])
  const [startDate, setStartDate] = useState<Date | null>(null)
  const [endDate, setEndDate] = useState<Date | null>(null)
  const [form, setForm] = useState({ guest_name: '', guest_email: '', guest_phone: '', num_persons: 1 })
  const [loading, setLoading] = useState(false)
  const [fehler, setFehler] = useState('')

  useEffect(() => {
    const db = getSupabase()
    db.from('bookings')
      .select('start_date, end_date, status, guest_name')
      .in('status', ['pending', 'confirmed'])
      .then(({ data }) => { if (data) setBookedRanges(data as BookedRange[]) })
    db.from('owners')
      .select('*')
      .order('months')
      .then(({ data }) => { if (data) setOwners(data as Owner[]) })
  }, [])

  const handleRangeSelect = (start: Date, end: Date) => {
    setStartDate(start)
    setEndDate(end)
    setFehler('')
  }

  const nights = startDate && endDate ? differenceInCalendarDays(endDate, startDate) : 0
  const totalPrice = nights * form.num_persons * 10

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!startDate || !endDate) return
    setLoading(true)
    setFehler('')
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          start_date: format(startDate, 'yyyy-MM-dd'),
          end_date: format(endDate, 'yyyy-MM-dd'),
        }),
      })
      const data = await res.json()
      if (!res.ok) { setFehler(data.error || 'Ein Fehler ist aufgetreten'); return }
      router.push('/bestaetigung')
    } catch {
      setFehler('Verbindungsfehler. Bitte versuchen Sie es erneut.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-lg mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <div className="text-5xl mb-3">🏜️🏔️</div>
          <h1 className="text-2xl font-bold text-gray-800">Dürrenbergli</h1>
          <p className="text-gray-500 mt-1 text-sm">Wählen Sie Ihre Wunschdaten</p>
        </div>

        <Kalender
          bookedRanges={bookedRanges}
          onRangeSelect={handleRangeSelect}
          selectedStart={startDate}
          selectedEnd={endDate}
        />

        {/* Besitzer pro Monat */}
        {owners.length > 0 && (
          <div className="mt-4 bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <h3 className="text-sm font-semibold text-gray-600 mb-3">Zuständige Parteien</h3>
            <div className="space-y-2">
              {owners.map(owner => (
                <div key={owner.id} className="flex items-center gap-3 text-sm">
                  <span className="font-medium text-gray-800 w-24 shrink-0">{owner.name}</span>
                  <div className="flex flex-wrap gap-1">
                    {owner.months.map(m => (
                      <span key={m} className="bg-green-50 text-green-700 px-2 py-0.5 rounded-full text-xs font-medium">
                        {MONATE[m - 1]}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Buchungsübersicht */}
        {bookedRanges.length > 0 && (
          <div className="mt-4 bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
            <h3 className="text-sm font-semibold text-gray-600 mb-3">Bestehende Buchungen</h3>
            <div className="space-y-2">
              {bookedRanges.map((b, i) => (
                <div key={i} className="flex items-center gap-3 text-sm">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${b.status === 'confirmed' ? 'bg-green-500' : 'bg-amber-400'}`} />
                  <span className="font-medium text-gray-800 w-28 shrink-0">{b.guest_name}</span>
                  <span className="text-gray-500 text-xs">
                    {format(new Date(b.start_date), 'dd.MM.')} – {format(new Date(b.end_date), 'dd.MM.yyyy')}
                    {' · '}{besitzerFuerMonat(owners, new Date(b.start_date).getMonth() + 1)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {startDate && endDate && (
          <form onSubmit={handleSubmit} className="mt-6 bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <h2 className="text-lg font-semibold text-gray-800 mb-4">Ihre Angaben</h2>

            <div className="bg-green-50 rounded-xl p-4 mb-5 text-sm">
              <div className="flex justify-between text-gray-600 mb-1">
                <span>Anreise</span>
                <span className="font-medium">{format(startDate, 'dd. MMMM yyyy', { locale: de })}</span>
              </div>
              <div className="flex justify-between text-gray-600 mb-1">
                <span>Abreise</span>
                <span className="font-medium">{format(endDate, 'dd. MMMM yyyy', { locale: de })}</span>
              </div>
              <div className="flex justify-between text-gray-600 mb-3">
                <span>Nächte</span>
                <span className="font-medium">{nights}</span>
              </div>
              <div className="border-t border-green-200 pt-3 flex justify-between font-semibold text-gray-800">
                <span>Geschätzter Betrag</span>
                <span className="text-green-700">CHF {totalPrice.toFixed(2)}</span>
              </div>
              <p className="text-xs text-gray-400 mt-1">{nights} × {form.num_persons} Pers. × CHF 10.00</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name *</label>
                <input type="text" required value={form.guest_name}
                  onChange={e => setForm(f => ({ ...f, guest_name: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="Vor- und Nachname" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">E-Mail *</label>
                <input type="email" required value={form.guest_email}
                  onChange={e => setForm(f => ({ ...f, guest_email: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="ihre@email.ch" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Telefon</label>
                <input type="tel" value={form.guest_phone}
                  onChange={e => setForm(f => ({ ...f, guest_phone: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  placeholder="+41 79 123 45 67" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Anzahl Personen *</label>
                <input type="number" required min={1} max={20} value={form.num_persons}
                  onChange={e => setForm(f => ({ ...f, num_persons: parseInt(e.target.value) || 1 }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-green-500" />
              </div>
            </div>

            {fehler && (
              <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">{fehler}</div>
            )}

            <button type="submit" disabled={loading}
              className="mt-5 w-full bg-green-700 text-white py-3 rounded-xl font-semibold text-sm hover:bg-green-800 transition-colors disabled:opacity-50">
              {loading ? 'Wird gesendet…' : 'Buchungsanfrage senden'}
            </button>
            <p className="text-xs text-gray-400 text-center mt-3">
              Die Buchung muss noch von den Besitzern bestätigt werden
            </p>
          </form>
        )}
      </div>
    </main>
  )
}
