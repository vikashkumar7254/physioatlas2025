CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS public.physioatlas_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  role TEXT NOT NULL CHECK (role IN ('patient', 'physiotherapist', 'admin')),
  status TEXT NOT NULL CHECK (status IN ('active', 'blocked')),
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.physioatlas_patient_profiles (
  user_id TEXT PRIMARY KEY REFERENCES public.physioatlas_users(id) ON DELETE CASCADE,
  data JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS public.physioatlas_physio_profiles (
  user_id TEXT PRIMARY KEY REFERENCES public.physioatlas_users(id) ON DELETE CASCADE,
  data JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS public.physioatlas_services (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  data JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS public.physioatlas_appointments (
  id TEXT PRIMARY KEY,
  reference_number TEXT NOT NULL UNIQUE,
  patient_id TEXT NOT NULL REFERENCES public.physioatlas_users(id),
  physiotherapist_id TEXT NOT NULL REFERENCES public.physioatlas_users(id),
  service_id TEXT NOT NULL REFERENCES public.physioatlas_services(id),
  appointment_date DATE NOT NULL,
  start_time TIME NOT NULL,
  duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
  status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'no-show')),
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.physioatlas_appointments
  DROP CONSTRAINT IF EXISTS physioatlas_appointments_no_overlap;

ALTER TABLE public.physioatlas_appointments
  ADD CONSTRAINT physioatlas_appointments_no_overlap
  EXCLUDE USING gist (
    physiotherapist_id WITH =,
    tsrange(
      appointment_date + start_time,
      appointment_date + start_time + duration_minutes * INTERVAL '1 minute',
      '[)'
    ) WITH &&
  )
  WHERE (status NOT IN ('cancelled', 'no-show'));

CREATE INDEX IF NOT EXISTS physioatlas_appointments_patient_date_idx
  ON public.physioatlas_appointments (patient_id, appointment_date);

CREATE INDEX IF NOT EXISTS physioatlas_appointments_physio_date_idx
  ON public.physioatlas_appointments (physiotherapist_id, appointment_date);

CREATE TABLE IF NOT EXISTS public.physioatlas_notifications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES public.physioatlas_users(id) ON DELETE CASCADE,
  data JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS public.physioatlas_audit_logs (
  id TEXT PRIMARY KEY,
  actor_id TEXT,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.physioatlas_settings (
  id TEXT PRIMARY KEY CHECK (id = 'main'),
  data JSONB NOT NULL
);

CREATE TABLE IF NOT EXISTS public.physioatlas_revoked_sessions (
  jti TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS public.physioatlas_contact_submissions (
  id TEXT PRIMARY KEY,
  ticket_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL,
  data JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
DECLARE
  table_name TEXT;
BEGIN
  FOREACH table_name IN ARRAY ARRAY[
    'physioatlas_users',
    'physioatlas_patient_profiles',
    'physioatlas_physio_profiles',
    'physioatlas_services',
    'physioatlas_appointments',
    'physioatlas_notifications',
    'physioatlas_audit_logs',
    'physioatlas_settings',
    'physioatlas_revoked_sessions',
    'physioatlas_contact_submissions'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_name);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated', table_name);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.%I TO service_role', table_name);
  END LOOP;
END $$;
