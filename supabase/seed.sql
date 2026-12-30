-- Synthetic DEV seed: fictional organizations and facilities from the demo (docs/PERMISSION_MATRIX.md).
-- Fictional data only. No real company, certificate number or person.
-- Persona users are created by scripts/seed-personas.mjs through the Supabase Admin API (needs the service-role key
-- from your own environment); that script also creates their memberships.

insert into public.organizations (id, code, name, kind) values
  ('00000000-0000-4000-8000-0000000000a1', 'BUY-A',   'Nusantara Foods',         'buyer'),
  ('00000000-0000-4000-8000-0000000000b1', 'BUY-B',   'Harbor Foods',            'buyer'),
  ('00000000-0000-4000-8000-0000000000c1', 'SUP-A',   'Evergreen Ingredients',   'supplier'),
  ('00000000-0000-4000-8000-0000000000d1', 'DIST-A',  'Meridian Distribution',   'distributor'),
  ('00000000-0000-4000-8000-0000000000e1', 'OEM-A',   'OEM Factory A',           'oem'),
  ('00000000-0000-4000-8000-0000000000f1', 'BRAND-A', 'Brand Owner A',           'brand'),
  ('00000000-0000-4000-8000-000000000001', 'PLATFORM','MERANTI Demo Operations', 'platform')
on conflict (code) do nothing;

insert into public.facilities (id, org_id, code, name, kind) values
  ('00000000-0000-4000-8000-00000000a101', '00000000-0000-4000-8000-0000000000a1', 'PLANT-1',  'Nusantara Plant 1',  'plant'),
  ('00000000-0000-4000-8000-00000000a102', '00000000-0000-4000-8000-0000000000a1', 'OUTLET-1', 'Nusantara Outlet 1', 'outlet'),
  ('00000000-0000-4000-8000-00000000b101', '00000000-0000-4000-8000-0000000000b1', 'PLANT-1',  'Harbor Plant 1',     'plant'),
  ('00000000-0000-4000-8000-00000000c101', '00000000-0000-4000-8000-0000000000c1', 'PLANT-1',  'Evergreen Plant 1',  'plant')
on conflict (org_id, code) do nothing;
