-- Synthetic DEV seed: fictional organizations and facilities from the demo (docs/PERMISSION_MATRIX.md).
-- Fictional data only. No real company, certificate number or person.
-- Persona users are created by scripts/seed-personas.mjs through the Supabase Admin API (needs the service-role key
-- from your own environment); that script also creates their memberships.

insert into public.organizations (id, code, name, kind) values
  ('00000000-0000-4000-8000-0000000000a1', 'BUY-A',   'Nusantara Foods',         'buyer'),
  ('00000000-0000-4000-8000-0000000000b1', 'BUY-B',   'Harbor Foods',            'buyer'),
  ('00000000-0000-4000-8000-0000000000c1', 'SUP-A',   'Evergreen Ingredients',   'supplier'),
  ('00000000-0000-4000-8000-0000000000d1', 'DIST-A',  'Meridian Distribution',   'distributor'),
  ('00000000-0000-4000-8000-0000000000e1', 'OEM-A',   'Fictional OEM Factory',   'oem'),
  ('00000000-0000-4000-8000-0000000000f1', 'BRAND-A', 'Fictional Brand Studio',  'brand'),
  ('00000000-0000-4000-8000-0000000000a9', 'PREM-A',  'Kampung Kitchen',         'buyer'),
  ('00000000-0000-4000-8000-000000000001', 'PLATFORM','MERANTI Demo Operations', 'platform')
on conflict (code) do nothing;

insert into public.facilities (id, org_id, code, name, kind) values
  ('00000000-0000-4000-8000-00000000a101', '00000000-0000-4000-8000-0000000000a1', 'PLANT-1',  'Nusantara Plant 1',  'plant'),
  ('00000000-0000-4000-8000-00000000a102', '00000000-0000-4000-8000-0000000000a1', 'OUTLET-1', 'Nusantara Outlet 1', 'outlet'),
  ('00000000-0000-4000-8000-00000000b101', '00000000-0000-4000-8000-0000000000b1', 'PLANT-1',  'Harbor Plant 1',     'plant'),
  ('00000000-0000-4000-8000-00000000c101', '00000000-0000-4000-8000-0000000000c1', 'PLANT-1',  'Evergreen Plant 1',  'plant')
on conflict (org_id, code) do nothing;

-- ---------------------------------------------------------------------------
-- Master data (slice 2). Names follow the legacy demo seed (Ver 2.8). Fictional.
-- Ingredients and BOMs are written through the same state machine real users go through, as the table owner:
-- status columns are set directly here because there is no signed-in user; production paths use the functions.
-- ---------------------------------------------------------------------------
insert into public.suppliers (id, org_id, name, country, contact_email, status) values
  ('00000000-0000-4000-8000-0000005a0001', '00000000-0000-4000-8000-0000000000a1', 'Evergreen Ingredients',      'Malaysia',  'supply@example.invalid', 'active'),
  ('00000000-0000-4000-8000-0000005a0002', '00000000-0000-4000-8000-0000000000a1', 'Demo Tropic Oils',           'Malaysia',  'supply@example.invalid', 'active'),
  ('00000000-0000-4000-8000-0000005a0003', '00000000-0000-4000-8000-0000000000a1', 'Sample Additives Trading',   'Singapore', 'qa@example.invalid',     'review'),
  ('00000000-0000-4000-8000-0000005a0004', '00000000-0000-4000-8000-0000000000a1', 'Demo Flavours Asia',        'Indonesia', 'contact@example.invalid','inactive'),
  ('00000000-0000-4000-8000-0000005a0005', '00000000-0000-4000-8000-0000000000a1', 'Nusantara Dairy Example',   'Indonesia', 'hello@example.invalid',  'active'),
  ('00000000-0000-4000-8000-0000005b0001', '00000000-0000-4000-8000-0000000000b1', 'Evergreen Ingredients',      'Malaysia',  'supply@example.invalid', 'active')
on conflict do nothing;

insert into public.ingredients (id, org_id, name, category, supplier_id) values
  ('00000000-0000-4000-8000-0000006a0001', '00000000-0000-4000-8000-0000000000a1', 'Vanilla Ingredient', 'Flavouring', '00000000-0000-4000-8000-0000005a0001'),
  ('00000000-0000-4000-8000-0000006a0002', '00000000-0000-4000-8000-0000000000a1', 'Vanilla Blend',      'Flavouring', '00000000-0000-4000-8000-0000005a0001'),
  ('00000000-0000-4000-8000-0000006b0001', '00000000-0000-4000-8000-0000000000b1', 'Vanilla Ingredient', 'Flavouring', '00000000-0000-4000-8000-0000005b0001'),
  ('00000000-0000-4000-8000-0000006b0002', '00000000-0000-4000-8000-0000000000b1', 'Coconut Ingredient', 'Fat/oil',    '00000000-0000-4000-8000-0000005b0001')
on conflict do nothing;

insert into public.ingredient_versions (org_id, ingredient_id, version, origin_country, source_type, halal_cert_ref, halal_cert_expiry, notes)
select i.org_id, i.id, 1, 'Malaysia', 'plant', 'HC-DEMO-VAN-26', date '2027-09-30', 'Synthetic demo specification (not a real certificate)'
from public.ingredients i where i.name like 'Vanilla%' and not exists (select 1 from public.ingredient_versions v where v.ingredient_id = i.id);
insert into public.ingredient_versions (org_id, ingredient_id, version, origin_country, source_type, halal_cert_ref, halal_cert_expiry, notes)
select i.org_id, i.id, 1, 'Malaysia', 'plant', 'HC-DEMO-COCO-26', date '2027-08-31', 'Synthetic demo specification (not a real certificate)'
from public.ingredients i where i.name like 'Coconut%' and not exists (select 1 from public.ingredient_versions v where v.ingredient_id = i.id);
update public.ingredients set status = 'verified', verified_version = 1, verified_at = now() where status <> 'verified';

insert into public.products (id, org_id, sku, name, scheme, facility_id) values
  ('00000000-0000-4000-8000-0000007a0001', '00000000-0000-4000-8000-0000000000a1', 'SKU-A01', 'Vanilla Oat Drink',     'SC01', '00000000-0000-4000-8000-00000000a101'),
  ('00000000-0000-4000-8000-0000007a0002', '00000000-0000-4000-8000-0000000000a1', 'SKU-A02', 'Vanilla Dessert',       'SC01', '00000000-0000-4000-8000-00000000a101'),
  ('00000000-0000-4000-8000-0000007a0003', '00000000-0000-4000-8000-0000000000a1', 'SKU-A03', 'Vanilla Beverage',      'SC01', '00000000-0000-4000-8000-00000000a101'),
  ('00000000-0000-4000-8000-0000007b0001', '00000000-0000-4000-8000-0000000000b1', 'SKU-B01', 'Harbor Vanilla Snack',  'SC01', '00000000-0000-4000-8000-00000000b101'),
  ('00000000-0000-4000-8000-0000007b0002', '00000000-0000-4000-8000-0000000000b1', 'SKU-B02', 'Harbor Vanilla Drink',  'SC01', '00000000-0000-4000-8000-00000000b101')
on conflict do nothing;

insert into public.product_bom_versions (id, org_id, product_id, version) values
  ('00000000-0000-4000-8000-0000008a0001', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000007a0001', 1),
  ('00000000-0000-4000-8000-0000008a0002', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000007a0002', 1),
  ('00000000-0000-4000-8000-0000008a0003', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000007a0003', 1),
  ('00000000-0000-4000-8000-0000008b0001', '00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000007b0001', 1),
  ('00000000-0000-4000-8000-0000008b0002', '00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000007b0002', 1)
on conflict do nothing;
insert into public.bom_lines (org_id, bom_version_id, ingredient_id, share_pct, note) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000008a0001', '00000000-0000-4000-8000-0000006a0001', 2.5, 'Synthetic ratio'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000008a0002', '00000000-0000-4000-8000-0000006a0002', 3.0, 'Synthetic ratio'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000008a0003', '00000000-0000-4000-8000-0000006a0001', 1.5, 'Synthetic ratio'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000008b0001', '00000000-0000-4000-8000-0000006b0001', 2.0, 'Synthetic ratio'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000008b0002', '00000000-0000-4000-8000-0000006b0001', 2.2, 'Synthetic ratio')
on conflict do nothing;
update public.product_bom_versions set status = 'submitted' where status = 'draft';
update public.product_bom_versions set status = 'approved', approved_at = now() where status = 'submitted';

-- ---------------------------------------------------------------------------
-- Slice 3: facility register, approval templates, certificates, applications (legacy Ver 2.8 seed). Fictional.
-- Scheme codes: legacy PR = SC01, PM = SC02, OEM = SC08 (mapping OD-20 is still to be confirmed by Aina).
-- ---------------------------------------------------------------------------
update public.facilities set code = 'FAC-A1', name = 'Shah Alam plant',        kind = 'plant',   schemes = '{SC01,SC08}' where id = '00000000-0000-4000-8000-00000000a101';
update public.facilities set code = 'FAC-A2', name = 'Central kitchen (Klang)', kind = 'kitchen', schemes = '{SC01,SC02}' where id = '00000000-0000-4000-8000-00000000a102';
update public.facilities set code = 'FAC-B1', name = 'Harbor Plant',            kind = 'plant',   schemes = '{SC01}'      where id = '00000000-0000-4000-8000-00000000b101';
insert into public.facilities (id, org_id, code, name, kind, schemes) values
  ('00000000-0000-4000-8000-00000000a901', '00000000-0000-4000-8000-0000000000a9', 'FAC-P1', 'Kampung Kitchen, Bangsar outlet', 'outlet',  '{SC02}'),
  ('00000000-0000-4000-8000-00000000a902', '00000000-0000-4000-8000-0000000000a9', 'FAC-P2', 'Kampung Kitchen, central kitchen', 'kitchen', '{SC02}')
on conflict (org_id, code) do nothing;

insert into public.approval_steps (org_id, position, name, roles, quorum) values
  ('00000000-0000-4000-8000-0000000000a1', 1, 'QA review',                          '{quality_assurance}', 1),
  ('00000000-0000-4000-8000-0000000000a1', 2, 'Halal Executive approval',           '{halal_executive}', 1),
  ('00000000-0000-4000-8000-0000000000b1', 1, 'Joint QA + HE sign-off (parallel)',  '{quality_assurance,halal_executive}', 2),
  ('00000000-0000-4000-8000-0000000000a9', 1, 'Restaurant HQ approval',             '{restaurant_hq}', 1)
on conflict do nothing;

insert into public.certificates (id, org_id, subject_type, supplier_id, scheme, issuer, cert_number) values
  ('00000000-0000-4000-8000-000000c0a001', '00000000-0000-4000-8000-0000000000a1', 'supplier', '00000000-0000-4000-8000-0000005a0001', 'SC01', 'Fictional Certification Body (synthetic)', 'HC-DEMO-VAN-26'),
  ('00000000-0000-4000-8000-000000c0a002', '00000000-0000-4000-8000-0000000000a1', 'supplier', '00000000-0000-4000-8000-0000005a0004', 'SC01', 'Fictional Certification Body (synthetic)', 'HC-DEMO-FLV-25'),
  ('00000000-0000-4000-8000-000000c0b001', '00000000-0000-4000-8000-0000000000b1', 'supplier', '00000000-0000-4000-8000-0000005b0001', 'SC01', 'Fictional Certification Body (synthetic)', 'HC-DEMO-VAN-26'),
  ('00000000-0000-4000-8000-000000c0b002', '00000000-0000-4000-8000-0000000000b1', 'supplier', '00000000-0000-4000-8000-0000005b0001', 'SC01', 'Fictional Certification Body (synthetic)', 'HC-DEMO-COCO-26')
on conflict do nothing;
insert into public.certificate_versions (org_id, certificate_id, version, issued_on, expires_on, scope_text) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000c0a001', 1, date '2026-10-01', date '2027-09-30', 'Vanilla flavouring (synthetic scope text, not a real certificate)'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000c0a002', 1, date '2024-07-01', date '2026-06-30', 'Flavours (synthetic; expired on purpose to show the expiry task)'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000c0b001', 1, date '2026-10-01', date '2027-09-30', 'Vanilla flavouring (synthetic)'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-000000c0b002', 1, date '2026-09-01', date '2027-08-31', 'Coconut cream (synthetic)')
on conflict do nothing;

insert into public.applications (id, org_id, name, app_type, scheme, facility_id) values
  ('00000000-0000-4000-8000-0000009a0001', '00000000-0000-4000-8000-0000000000a1', 'Vanilla Beverage Program',        'new',     'SC01', '00000000-0000-4000-8000-00000000a101'),
  ('00000000-0000-4000-8000-0000009a0002', '00000000-0000-4000-8000-0000000000a1', 'Vanilla Dessert Program',         'new',     'SC01', '00000000-0000-4000-8000-00000000a102'),
  ('00000000-0000-4000-8000-0000009a0003', '00000000-0000-4000-8000-0000000000a1', 'Central Kitchen Renewal',         'renewal', 'SC02', '00000000-0000-4000-8000-00000000a102'),
  ('00000000-0000-4000-8000-0000009a0004', '00000000-0000-4000-8000-0000000000a1', 'Beverage Product Certification',  'new',     'SC01', '00000000-0000-4000-8000-00000000a101'),
  ('00000000-0000-4000-8000-0000009a0005', '00000000-0000-4000-8000-0000000000a1', 'Contract Manufacturing',          'new',     'SC08', '00000000-0000-4000-8000-00000000a101'),
  ('00000000-0000-4000-8000-0000009b0001', '00000000-0000-4000-8000-0000000000b1', 'Harbor Vanilla Snack',            'new',     'SC01', '00000000-0000-4000-8000-00000000b101'),
  ('00000000-0000-4000-8000-0000009b0002', '00000000-0000-4000-8000-0000000000b1', 'Harbor Vanilla Drink',            'new',     'SC01', '00000000-0000-4000-8000-00000000b101')
on conflict do nothing;
insert into public.application_products (org_id, application_id, product_id) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000009a0001', '00000000-0000-4000-8000-0000007a0001'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000009a0001', '00000000-0000-4000-8000-0000007a0003'),
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000009a0002', '00000000-0000-4000-8000-0000007a0002'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000009b0001', '00000000-0000-4000-8000-0000007b0001'),
  ('00000000-0000-4000-8000-0000000000b1', '00000000-0000-4000-8000-0000009b0002', '00000000-0000-4000-8000-0000007b0002')
on conflict do nothing;
update public.applications set internal_stage = 'preparing' where internal_stage = 'draft';

-- ---------------------------------------------------------------------------
-- Slice 4: audits, findings, CAPA and training (legacy Ver 2.8 demo records). Fictional.
-- The legacy statuses map onto the full lifecycle:
--   CAPA-101 "Open" (no root cause recorded) -> confirmed (needs a plan); CAPA-102 "In progress" -> in_progress;
--   CAPA-103 "In review" -> evidence_review. Owners are set later by the persona script (users do not exist at seed time).
-- Legacy due dates are kept, so the overdue rule has something to show.
-- ---------------------------------------------------------------------------
insert into public.audit_reports (id, org_id, reference, audit_type, audited_on, facility_id, auditor, notes) values
  ('00000000-0000-4000-8000-0000000a2021', '00000000-0000-4000-8000-0000000000a1', 'AUD-021', 'internal', date '2026-09-22', '00000000-0000-4000-8000-00000000a101', 'Fictional auditor', 'Synthetic audit record'),
  ('00000000-0000-4000-8000-0000000a2020', '00000000-0000-4000-8000-0000000000a1', 'AUD-020', 'internal', date '2026-09-05', '00000000-0000-4000-8000-00000000a102', 'Fictional auditor', 'Synthetic audit record')
on conflict do nothing;
insert into public.findings (id, org_id, audit_id, seq, title, severity) values
  ('00000000-0000-4000-8000-00000f010001', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000a2021', 1, 'Correct critical traceability gap',        'critical'),
  ('00000000-0000-4000-8000-00000f010002', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000a2021', 2, 'Replace obsolete handling SOP',             'major'),
  ('00000000-0000-4000-8000-00000f010003', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000a2020', 1, 'Refresh coldroom temperature records',     'minor')
on conflict do nothing;
update public.findings set status = 'confirmed' where status = 'pending_review';
insert into public.capas (id, org_id, finding_id, source_label, title, severity, due_on) values
  ('00000000-0000-4000-8000-00000ca10101', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000f010001', 'AUD-021 · Finding 01', 'Correct critical traceability gap',     'critical', date '2026-10-22'),
  ('00000000-0000-4000-8000-00000ca10102', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000f010002', 'AUD-021 · Finding 02', 'Replace obsolete handling SOP',          'major',    date '2026-10-28'),
  ('00000000-0000-4000-8000-00000ca10103', '00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-00000f010003', 'AUD-020 · Finding 03', 'Refresh coldroom temperature records',  'minor',    date '2026-11-01')
on conflict do nothing;
update public.findings set status = 'action_required' where status = 'confirmed';
-- CAPA-102 and CAPA-103 are further along: walk them through the legal transitions
update public.capas set root_cause = 'Synthetic: the SOP revision was not distributed.', action_plan = 'Synthetic: replace and re-train.' where id in ('00000000-0000-4000-8000-00000ca10102', '00000000-0000-4000-8000-00000ca10103');
update public.capas set status = 'root_cause_review'     where id in ('00000000-0000-4000-8000-00000ca10102', '00000000-0000-4000-8000-00000ca10103');
update public.capas set status = 'plan_pending_approval' where id in ('00000000-0000-4000-8000-00000ca10102', '00000000-0000-4000-8000-00000ca10103');
update public.capas set status = 'open'                  where id in ('00000000-0000-4000-8000-00000ca10102', '00000000-0000-4000-8000-00000ca10103');
update public.capas set status = 'in_progress'           where id in ('00000000-0000-4000-8000-00000ca10102', '00000000-0000-4000-8000-00000ca10103');
update public.capas set status = 'evidence_review', evidence_note = 'Synthetic: new temperature log attached.' where id = '00000000-0000-4000-8000-00000ca10103';

insert into public.training_records (id, org_id, title, kind, provider, trainee_label, trained_on, expires_on, evidence_ref, verified_at) values
  ('00000000-0000-4000-8000-00000a0a0001', '00000000-0000-4000-8000-0000000000a1', 'Halal awareness training',         'internal', 'Internal', 'Farah Ismail',     date '2026-01-10', date '2027-01-10', 'DEMO-TR-001', now()),
  ('00000000-0000-4000-8000-00000a0a0002', '00000000-0000-4000-8000-0000000000a1', 'Night shift handling training',    'internal', 'Internal', 'Demo Shift Team',  date '2025-10-30', date '2026-10-30', null, null),
  ('00000000-0000-4000-8000-00000a0a0003', '00000000-0000-4000-8000-0000000000a9', 'Halal awareness for kitchen staff', 'external', 'Fictional Training Provider', 'Kitchen team (8)', date '2026-08-31', date '2027-08-31', 'DEMO-TR-P01', null)
on conflict do nothing;
