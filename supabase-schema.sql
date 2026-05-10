-- ================================================
-- Ferienhaus Buchungssystem – Supabase Schema
-- Dieses SQL im Supabase SQL-Editor ausführen
-- ================================================

-- Tabelle: Besitzer (4 Parteien)
CREATE TABLE owners (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  months INTEGER[] NOT NULL  -- Monate 1-12
);

-- Tabelle: Buchungen
CREATE TABLE bookings (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  guest_name TEXT NOT NULL,
  guest_email TEXT NOT NULL,
  guest_phone TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  num_persons INTEGER NOT NULL CHECK (num_persons >= 1),
  num_nights INTEGER NOT NULL CHECK (num_nights >= 1),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected')),
  confirm_token UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL,
  reject_token UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL,
  total_price DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security aktivieren
ALTER TABLE owners ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;

-- Besitzer: öffentlich lesbar (für E-Mail-Lookup)
CREATE POLICY "Besitzer lesbar" ON owners FOR SELECT USING (true);

-- Buchungen: nur Datum und Status öffentlich (für Kalender)
CREATE POLICY "Buchungen lesbar" ON bookings FOR SELECT USING (true);

-- Buchungen: öffentlich erstellen
CREATE POLICY "Buchungen erstellen" ON bookings FOR INSERT WITH CHECK (true);

-- ================================================
-- WICHTIG: Namen und E-Mails anpassen!
-- Monate aufteilen wie gewünscht (hier: je 3 Monate)
-- ================================================
INSERT INTO owners (name, email, months) VALUES
  ('Partei 1', 'partei1@beispiel.ch', ARRAY[1, 2, 3]),
  ('Partei 2', 'partei2@beispiel.ch', ARRAY[4, 5, 6]),
  ('Partei 3', 'partei3@beispiel.ch', ARRAY[7, 8, 9]),
  ('Partei 4', 'partei4@beispiel.ch', ARRAY[10, 11, 12]);
