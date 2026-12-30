-- Memberships for the fictional demo people, for use WITHOUT the service-role key.
-- Step 1 (dashboard): Authentication > Users > Add user > Create new user. For each person you want, use the email
--   <handle>@demo.meranti.test  (for example aina@demo.meranti.test), a password you choose, and tick "Auto Confirm User".
-- Step 2 (SQL editor): paste and run this file. It is safe to run again; people that do not exist yet are skipped.
-- Run supabase/seed.sql first (it creates the organizations this file refers to).
-- Fictional names only. This file stores no password.
do $$
declare
  p record;
  v_user uuid;
  v_org uuid;
begin
  for p in
    select * from (values
      ('aina',    'Aina Abdullah',  'BUY-A',    'halal_executive'),
      ('farah',   'Farah Ismail',   'BUY-A',    'quality_assurance'),
      ('nora',    'Nora Tan',       'BUY-A',    'procurement'),
      ('irfan',   'Irfan Rahim',    'BUY-A',    'rnd'),
      ('siti',    'Siti Aminah',    'BUY-A',    'food_premises_pic'),
      ('rahim',   'Rahim Idris',    'BUY-A',    'restaurant_hq'),
      ('admin.a', 'Buyer A Admin',  'BUY-A',    'organization_admin'),
      ('hana',    'Hana Yusuf',     'BUY-B',    'halal_executive'),
      ('zul',     'Zul Karim',      'BUY-B',    'quality_assurance'),
      ('hazim',   'Hazim Noor',     'SUP-A',    'supplier_qa'),
      ('lia',     'Lia Wong',       'SUP-A',    'supplier_sales'),
      ('adil',    'Adil Malik',     'DIST-A',   'distributor_operations'),
      ('danial',  'Danial Azmi',    'DIST-A',   'distributor_qa'),
      ('maya',    'Maya Omar',      'OEM-A',    'oem_factory_qa'),
      ('bela',    'Bela Hassan',    'BRAND-A',  'brand_owner_qa'),
      ('sachio',  'Sachio Lim',     'PLATFORM', 'platform_operator'),
      -- Kampung Kitchen: the same people hold a second membership
      ('siti',    'Siti Aminah',    'PREM-A',   'food_premises_pic'),
      ('rahim',   'Rahim Idris',    'PREM-A',   'restaurant_hq')
    ) as t(handle, display_name, org_code, role)
  loop
    select id into v_user from auth.users where email = p.handle || '@demo.meranti.test';
    if v_user is null then
      raise notice 'skipped %: no auth user with that email yet', p.handle;
      continue;
    end if;
    select id into v_org from public.organizations where code = p.org_code;
    if v_org is null then
      raise exception 'organization % not found; run supabase/seed.sql first', p.org_code;
    end if;
    insert into public.profiles (id, display_name) values (v_user, p.display_name)
      on conflict (id) do update set display_name = excluded.display_name;
    if not exists (select 1 from public.memberships where user_id = v_user and org_id = v_org and role = p.role) then
      insert into public.memberships (user_id, org_id, role) values (v_user, v_org, p.role);
    end if;
  end loop;

  -- Legacy CAPA owners (CAPA-101 and CAPA-103: Farah, CAPA-102: Aina), only when those people exist and are members.
  update public.capas c set owner_id = u.id
    from auth.users u
   where u.email = 'farah@demo.meranti.test' and c.source_label in ('AUD-021 · Finding 01', 'AUD-020 · Finding 03')
     and exists (select 1 from public.memberships m where m.user_id = u.id and m.org_id = c.org_id and m.status = 'active');
  update public.capas c set owner_id = u.id
    from auth.users u
   where u.email = 'aina@demo.meranti.test' and c.source_label = 'AUD-021 · Finding 02'
     and exists (select 1 from public.memberships m where m.user_id = u.id and m.org_id = c.org_id and m.status = 'active');
end $$;
