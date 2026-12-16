# Supabase database

The application stores clinic records in separate `physioatlas_*` tables in this Supabase project. No demo user, clinician, appointment, or service records are seeded.

For the hosted project, open the Supabase Dashboard → **SQL Editor**, run the migration in [`migrations/20261216053114_physioatlas_schema.sql`](./migrations/20261216053114_physioatlas_schema.sql), and verify the tables are listed before deploying the application.

The application accesses these tables through its server-side Supabase secret key. Never expose that key in frontend code or commit it. The Supabase CLI seed workflow is disabled because there is no approved seed dataset.
