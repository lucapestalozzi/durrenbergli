-- Neue Spalte für Rechnungsversand
ALTER TABLE bookings ADD COLUMN invoice_sent BOOLEAN NOT NULL DEFAULT false;
