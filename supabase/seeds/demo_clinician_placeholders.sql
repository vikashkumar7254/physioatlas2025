-- Adds demo records only as needed to bring the clinic's total clinician
-- account count up to five. Existing clinic accounts are never replaced.
-- Optional admin-only placeholders for setting up the clinician roster.
-- These are NOT real clinicians: accounts are blocked, have no password,
-- have no license, schedule, specialties, or photos, and are not bookable.
-- Replace every placeholder with clinic-verified information before activating.
-- Safe to re-run: existing placeholder user/profile rows are left unchanged.

WITH candidates (id, email, name, sequence) AS (
  VALUES
    ('demo-physio-01', 'demo-physio-01@example.invalid', 'DEMO Clinician 01 - Replace Me', 1),
    ('demo-physio-02', 'demo-physio-02@example.invalid', 'DEMO Clinician 02 - Replace Me', 2),
    ('demo-physio-03', 'demo-physio-03@example.invalid', 'DEMO Clinician 03 - Replace Me', 3),
    ('demo-physio-04', 'demo-physio-04@example.invalid', 'DEMO Clinician 04 - Replace Me', 4),
    ('demo-physio-05', 'demo-physio-05@example.invalid', 'DEMO Clinician 05 - Replace Me', 5)
),
existing_clinicians AS (
  SELECT COUNT(*) AS count
  FROM public.physioatlas_users
  WHERE role = 'physiotherapist'
),
demo_users AS (
  SELECT candidates.id, candidates.email, candidates.name
  FROM candidates
  CROSS JOIN existing_clinicians
  WHERE candidates.sequence <= GREATEST(0, 5 - existing_clinicians.count)
)
INSERT INTO public.physioatlas_users (id, email, role, status, data)
SELECT
  id,
  email,
  'physiotherapist',
  'blocked',
  jsonb_build_object(
    'id', id,
    'name', name,
    'email', email,
    'phone', '',
    'role', 'physiotherapist',
    'status', 'blocked',
    'passwordHash', '',
    'tokenVersion', 1,
    'requiresPasswordSetup', TRUE,
    'createdAt', NOW()::text,
    'updatedAt', NOW()::text
  )
FROM demo_users
ON CONFLICT DO NOTHING;

WITH demo_profiles (user_id) AS (
  VALUES
    ('demo-physio-01'),
    ('demo-physio-02'),
    ('demo-physio-03'),
    ('demo-physio-04'),
    ('demo-physio-05')
)
INSERT INTO public.physioatlas_physio_profiles (user_id, data)
SELECT
  user_id,
  jsonb_build_object(
    'userId', user_id,
    'title', 'DEMO ONLY - Replace with verified title',
    'bio', 'Placeholder for admin setup only. Replace with a clinician-approved biography.',
    'licenseNumber', 'DEMO ONLY - NOT A VALID LICENSE',
    'specialties', '[]'::jsonb,
    'experienceYears', 0,
    'education', '',
    'rating', 0,
    'photoUrl', '',
    'schedule', jsonb_build_object(
      'workDays', '[]'::jsonb,
      'startTime', '',
      'endTime', '',
      'breakStart', '',
      'breakEnd', ''
    )
  )
FROM demo_profiles
WHERE EXISTS (
  SELECT 1
  FROM public.physioatlas_users
  WHERE id = demo_profiles.user_id
    AND role = 'physiotherapist'
)
ON CONFLICT (user_id) DO NOTHING;
