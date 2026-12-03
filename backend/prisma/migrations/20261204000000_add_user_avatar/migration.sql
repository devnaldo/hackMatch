-- Additive profile picture storage. Existing rows keep the default fallback.
ALTER TABLE "User" ADD COLUMN "avatar" TEXT;
ALTER TABLE "User" ADD COLUMN "hasAvatar" BOOLEAN NOT NULL DEFAULT false;
