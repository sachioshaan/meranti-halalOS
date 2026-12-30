-- Minimal stand-in for the parts of Supabase that the migrations rely on, so the SQL can be tested in
-- PGlite (real Postgres compiled to WASM). It is NOT a substitute for running the migrations on a real
-- Supabase project; it only lets CI exercise the schema, functions and RLS policies.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  email text,
  raw_user_meta_data jsonb not null default '{}'::jsonb
);
-- Same contract as Supabase: the caller identity comes from the JWT claim setting.
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
grant usage on schema public, auth to anon, authenticated, service_role;
-- Supabase's default privileges hand new public tables to these roles; mimic that so the migration's revokes matter.
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
