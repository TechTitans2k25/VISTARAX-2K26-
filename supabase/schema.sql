-- Production PostgreSQL / Supabase DDL with Row Level Security (RLS)
-- Note: Local dev runs SQLite via Prisma (prisma/schema.prisma).
-- When deploying to Supabase/Postgres, execute this SQL or switch Prisma provider to "postgresql".

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE user_role AS ENUM ('PARTICIPANT', 'ADMIN');
CREATE TYPE participation_type AS ENUM ('INDIVIDUAL', 'TEAM');
CREATE TYPE registration_status AS ENUM ('REGISTERED', 'CONFIRMED', 'WAITLISTED', 'CANCELLED');
CREATE TYPE payment_status AS ENUM (
  'PENDING_PAYMENT',
  'PAYMENT_SUBMITTED',
  'VERIFICATION_IN_PROGRESS',
  'PAYMENT_APPROVED',
  'PAYMENT_REJECTED'
);
CREATE TYPE sponsor_tier AS ENUM ('PLATINUM', 'GOLD', 'SILVER', 'COMMUNITY', 'KNOWLEDGE');
CREATE TYPE announcement_priority AS ENUM ('INFO', 'IMPORTANT', 'URGENT');

CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'PARTICIPANT',
  full_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  mobile TEXT NOT NULL,
  college TEXT NOT NULL,
  department TEXT NOT NULL,
  year_of_study TEXT NOT NULL,
  city TEXT NOT NULL,
  country TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hackathon_tracks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  short_description TEXT NOT NULL,
  description TEXT NOT NULL,
  icon_name TEXT NOT NULL DEFAULT 'Cpu',
  accent_color TEXT NOT NULL DEFAULT '#00F0FF',
  prize_note TEXT NOT NULL,
  max_teams INT NOT NULL DEFAULT 40,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS registrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_code TEXT NOT NULL UNIQUE,
  participant_id UUID NOT NULL UNIQUE REFERENCES participants(id) ON DELETE CASCADE,
  participation_type participation_type NOT NULL,
  track_id UUID NOT NULL REFERENCES hackathon_tracks(id) ON DELETE RESTRICT,
  status registration_status NOT NULL DEFAULT 'REGISTERED',
  team_name_snapshot TEXT,
  team_size INT NOT NULL DEFAULT 1,
  total_fee INT NOT NULL CHECK (total_fee >= 0),
  currency TEXT NOT NULL DEFAULT 'INR',
  agreed_terms BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teams (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  size INT NOT NULL CHECK (size >= 2 AND size <= 10),
  leader_id UUID NOT NULL REFERENCES participants(id) ON DELETE RESTRICT,
  registration_id UUID NOT NULL UNIQUE REFERENCES registrations(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS team_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id UUID NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  is_leader BOOLEAN NOT NULL DEFAULT FALSE,
  role_label TEXT NOT NULL DEFAULT 'Member',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (team_id, email)
);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id UUID NOT NULL UNIQUE REFERENCES registrations(id) ON DELETE CASCADE,
  amount_expected INT NOT NULL CHECK (amount_expected >= 0),
  amount_paid INT,
  currency TEXT NOT NULL DEFAULT 'INR',
  utr_number TEXT UNIQUE,
  upi_id_snapshot TEXT,
  status payment_status NOT NULL DEFAULT 'PENDING_PAYMENT',
  rejection_reason TEXT,
  admin_notes TEXT,
  verified_by_id UUID REFERENCES users(id) ON DELETE SET NULL,
  verified_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payment_proofs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE CASCADE,
  storage_key TEXT NOT NULL UNIQUE,
  original_filename TEXT NOT NULL,
  mime_type TEXT NOT NULL CHECK (mime_type IN ('image/png', 'image/jpeg', 'image/webp')),
  file_size INT NOT NULL CHECK (file_size > 0 AND file_size <= 5242880),
  sha256_hash TEXT NOT NULL,
  uploaded_by_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sponsors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  tier sponsor_tier NOT NULL,
  website_url TEXT,
  logo_text TEXT NOT NULL,
  logo_data_url TEXT,
  description TEXT,
  sort_order INT NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  priority announcement_priority NOT NULL DEFAULT 'INFO',
  audience TEXT NOT NULL DEFAULT 'ALL',
  created_by_id UUID NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS event_settings (
  id TEXT PRIMARY KEY DEFAULT 'main',
  event_name TEXT NOT NULL,
  is_registration_open BOOLEAN NOT NULL DEFAULT TRUE,
  individual_fee INT NOT NULL DEFAULT 299,
  team_fee_flat INT NOT NULL DEFAULT 799,
  upi_id TEXT,
  official_qr_storage_key TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable Row Level Security (Supabase best practice)
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE registrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_proofs ENABLE ROW LEVEL SECURITY;

-- Example RLS Policies for Supabase Auth:
CREATE POLICY "Participants read own profile"
  ON participants FOR SELECT
  USING (auth.uid() = user_id OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'ADMIN'));

CREATE POLICY "Participants update own non-privileged profile"
  ON participants FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins full access to payments"
  ON payments FOR ALL
  USING (EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'ADMIN'));

CREATE POLICY "Participants read own payment proofs"
  ON payment_proofs FOR SELECT
  USING (uploaded_by_id = auth.uid() OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'ADMIN'));

-- Note: Create a PRIVATE Supabase Storage bucket named 'payment-proofs' (public = false)
-- so payment screenshots are never publicly listable or accessible without signed URLs.
