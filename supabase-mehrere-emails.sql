-- Alte email-Spalte durch emails-Array ersetzen
ALTER TABLE owners ADD COLUMN emails TEXT[] DEFAULT '{}';
UPDATE owners SET emails = ARRAY[email];
ALTER TABLE owners ALTER COLUMN emails SET NOT NULL;
ALTER TABLE owners DROP COLUMN email;
