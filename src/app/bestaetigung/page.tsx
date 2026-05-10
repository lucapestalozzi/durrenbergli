import Link from 'next/link'

export default function BestaetigungPage() {
  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
        <div className="text-6xl mb-4">📬</div>
        <h1 className="text-2xl font-bold text-gray-800 mb-3">Anfrage gesendet!</h1>
        <p className="text-gray-600 mb-2">
          Ihre Buchungsanfrage wurde erfolgreich übermittelt.
        </p>
        <p className="text-gray-500 text-sm mb-6">
          Die zuständigen Besitzer werden per E-Mail benachrichtigt und melden sich bei Ihnen.
          Nach der Bestätigung erhalten Sie automatisch eine Rechnung per E-Mail.
        </p>
        <Link href="/"
          className="inline-block bg-green-700 text-white px-6 py-3 rounded-xl font-semibold text-sm hover:bg-green-800 transition-colors">
          Zurück zur Startseite
        </Link>
      </div>
    </main>
  )
}
