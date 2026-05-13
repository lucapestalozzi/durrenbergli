import Link from 'next/link'

interface Props {
  searchParams: Promise<{ status?: string }>
}

export default async function AntwortPage({ searchParams }: Props) {
  const { status } = await searchParams

  const config = {
    bestaetigt: {
      emoji: '✅',
      titel: 'Buchung bestätigt',
      text: 'Sie haben die Buchung angenommen. Der Gast hat eine Bestätigung und Rechnung per E-Mail erhalten.',
      farbe: 'text-green-700',
    },
    abgelehnt: {
      emoji: '❌',
      titel: 'Buchung abgelehnt',
      text: 'Sie haben die Buchung abgelehnt. Der Gast wurde per E-Mail informiert.',
      farbe: 'text-red-700',
    },
    warten: {
      emoji: '⏳',
      titel: 'Antwort gespeichert',
      text: 'Ihre Bestätigung wurde gespeichert. Die Buchung wird bestätigt sobald alle Parteien zugestimmt haben.',
      farbe: 'text-amber-700',
    },
    'bereits-bearbeitet': {
      emoji: '⚠️',
      titel: 'Bereits bearbeitet',
      text: 'Diese Buchungsanfrage wurde bereits bearbeitet.',
      farbe: 'text-amber-700',
    },
    fehler: {
      emoji: '❗',
      titel: 'Fehler',
      text: 'Der Link ist ungültig oder abgelaufen.',
      farbe: 'text-gray-700',
    },
  }

  const info = config[status as keyof typeof config] ?? config.fehler

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
        <div className="text-6xl mb-4">{info.emoji}</div>
        <h1 className={`text-2xl font-bold mb-3 ${info.farbe}`}>{info.titel}</h1>
        <p className="text-gray-600 mb-6">{info.text}</p>
        <Link href="/"
          className="inline-block bg-green-700 text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-green-800 transition-colors">
          Zur Buchungsseite
        </Link>
      </div>
    </main>
  )
}
