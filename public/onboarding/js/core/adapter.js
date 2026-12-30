// Domain Adapter Contract (outbound). Turns published fixture-domain data into
// versioned, idempotent event envelopes that a future MERANTI main-app adapter
// could consume. v0.1 never sends them anywhere: no network, no main store.
import { allow } from './policy.js';
import { SCHEMA_VERSION } from './service.js';

const COLL_TYPE = { suppliers: 'Supplier', supplierProducts: 'SupplierProduct', certificates: 'Certificate', buyerIngredients: 'BuyerIngredient', bomLinks: 'BOMLink', skus: 'SKU', applications: 'Application', documentVersions: 'DocumentVersion' };

export function buildAdapterPayload(st, ctx) {
  const g = allow(st, ctx, 'export.csv', { organizationId: ctx.orgId });
  if (!g.ok) return g;
  const org = ctx.orgId;
  const strip = (e) => { const { history, sourceRef, ...rest } = e; return { ...rest, sourceRef: sourceRef ? { jobId: sourceRef.jobId, recordId: sourceRef.recordId } : undefined }; };
  const entities = {};
  for (const [c, type] of Object.entries(COLL_TYPE)) entities[type] = st.domain[c].filter((e) => e.organizationId === org).map(strip);
  const events = st.changeEvents.filter((e) => e.organizationId === org).map((e) => ({
    eventId: e.id,
    idempotencyKey: e.idempotencyKey || `${e.entityId}:${e.newVersion}`,
    schemaVersion: SCHEMA_VERSION,
    organizationId: org,
    type: 'ChangeEvent',
    entityId: e.entityId,
    oldVersion: e.oldVersion,
    newVersion: e.newVersion,
    impactStatus: e.impactStatus,
    occurredAt: e.at,
  }));
  const tasks = st.tasks.filter((t) => t.organizationId === org).map((t) => ({ id: t.id, organizationId: org, sourceEventId: t.sourceEventId, state: t.state, type: t.type }));
  return { ok: true, payload: { schemaVersion: SCHEMA_VERSION, generatedFor: org, synthetic: true, entities, events, tasks } };
}
