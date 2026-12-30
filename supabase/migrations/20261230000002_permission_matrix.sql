-- Permission matrix as data (work plan T1.3). Source: docs/PERMISSION_MATRIX.md (legacy demo, status PROPOSED).
-- The matrix is still PROPOSED: Halal Operations (Aina) and Product (Ryo) must approve it before production design.
-- Conditional cells in the legacy document were resolved to the stricter option there and are kept here.
-- Default deny: a (role, action) pair that is not listed below is not allowed.
-- Rows are role x action x state x organization kind. state '*' = any state; ownership rules such as
-- "Supplier QA, own products only" are enforced later in the module that owns the object.

insert into public.roles (code, name, org_kinds) values
  ('organization_admin',     'Organization Admin',      '{buyer,supplier,distributor,oem,brand}'),
  ('halal_executive',        'Halal Executive',         '{buyer}'),
  ('quality_assurance',      'Quality Assurance',       '{buyer}'),
  ('procurement',            'Procurement',             '{buyer}'),
  ('rnd',                    'R&D',                     '{buyer}'),
  ('food_premises_pic',      'Food Premises PIC',       '{buyer}'),
  ('restaurant_hq',          'Restaurant HQ',           '{buyer}'),
  ('supplier_qa',            'Supplier QA',             '{supplier}'),
  ('supplier_sales',         'Supplier Sales',          '{supplier}'),
  ('distributor_operations', 'Distributor Operations',  '{distributor}'),
  ('distributor_qa',         'Distributor QA',          '{distributor}'),
  ('oem_factory_qa',         'OEM Factory QA',          '{oem}'),
  ('brand_owner_qa',         'Brand Owner QA',          '{brand}'),
  -- Platform demo operator: setup only, no business actions (legacy rule 2). Holds no permission rows.
  ('platform_operator',      'Platform Demo Operator',  '{platform}');

insert into public.role_permissions (role, action, org_kind) values
  -- organization and access administration
  ('organization_admin', 'org.edit', null),
  ('halal_executive',    'org.edit', null),
  ('organization_admin', 'membership.administer', null),
  ('organization_admin', 'facility.manage', null),
  ('halal_executive',    'facility.manage', null),
  ('organization_admin', 'audit.view', null),
  ('halal_executive',    'audit.view', null),
  ('quality_assurance',  'audit.view', null),
  -- import and review
  ('halal_executive',    'import.stage', null),
  ('quality_assurance',  'import.stage', null),
  ('procurement',        'import.stage', null),
  ('organization_admin', 'import.stage', null),
  ('halal_executive',    'import.review', 'buyer'),
  ('quality_assurance',  'import.review', 'buyer'),
  ('halal_executive',    'record.publish', 'buyer'),
  -- evidence, requests, grants
  ('quality_assurance',  'evidence.approve', null),
  ('halal_executive',    'evidence.approve', null),
  ('supplier_qa',        'evidence.approve', null),
  ('halal_executive',    'request.create', 'buyer'),
  ('procurement',        'request.create', 'buyer'),
  ('supplier_qa',        'grant.issue', 'supplier'),
  -- private BOM, verification, approval
  ('halal_executive',    'bom.private', 'buyer'),
  ('quality_assurance',  'bom.private', 'buyer'),
  ('rnd',                'bom.private', 'buyer'),
  ('quality_assurance',  'qa.verify', 'buyer'),
  ('halal_executive',    'he.approve', 'buyer'),
  ('halal_executive',    'connect.intake', 'buyer'),
  ('quality_assurance',  'connect.intake', 'buyer'),
  -- Assistant / agent projects
  ('halal_executive',    'agent.use', null),
  ('quality_assurance',  'agent.use', null),
  ('procurement',        'agent.use', null),
  ('rnd',                'agent.use', null),
  ('organization_admin', 'agent.use', null),
  ('supplier_qa',        'agent.use', null),
  -- relationships (legacy r14)
  ('supplier_qa',        'relationship.invite', 'supplier'),
  ('supplier_sales',     'relationship.invite', 'supplier'),
  ('halal_executive',    'relationship.decide', 'buyer'),
  ('procurement',        'relationship.decide', 'buyer'),
  ('halal_executive',    'relationship.revoke', null),
  ('procurement',        'relationship.revoke', null),
  ('supplier_qa',        'relationship.revoke', null),
  -- certificate review and CAPA
  ('halal_executive',    'cert.review', 'buyer'),
  ('quality_assurance',  'cert.review', 'buyer'),
  ('quality_assurance',  'capa.update', 'buyer'),
  ('halal_executive',    'capa.update', 'buyer');
