-- Backfill the new location fields for hackathons that existed before this feature.
-- Only NULL values are touched, so later admin edits and imported rows are untouched.
UPDATE "Hackathon"
SET "city" = CASE WHEN "mode" = 'online' THEN 'Online' ELSE "location" END
WHERE "city" IS NULL;

UPDATE "Hackathon"
SET "endDate" = "date"
WHERE "endDate" IS NULL;
