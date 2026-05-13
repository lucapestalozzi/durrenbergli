-- Tabelle für individuelle Bestätigungen pro Person
CREATE TABLE confirmations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  booking_id UUID NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'rejected')),
  confirm_token UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL,
  reject_token UUID DEFAULT gen_random_uuid() UNIQUE NOT NULL,
  responded_at TIMESTAMPTZ
);

ALTER TABLE confirmations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Confirmations lesbar" ON confirmations FOR SELECT USING (true);
CREATE POLICY "Confirmations erstellen" ON confirmations FOR INSERT WITH CHECK (true);
