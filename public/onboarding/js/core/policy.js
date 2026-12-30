// Central authorisation policy. Every service command and every read
// calls allow(); the UI uses the same function to decide what to show.
// Concept from the spec: allow(user, activeOrganization, action, object, scope, currentVersion).

export const ROLES = ['org_admin', 'procurement', 'qa', 'he', 'supplier_qa'];

/** action -> roles allowed (inside an organisation the user belongs to). */
export const PERMISSIONS = {
  'org.read': ['org_admin', 'procurement', 'qa', 'he', 'supplier_qa'],
  'org.update': ['org_admin'],
  'facility.update': ['org_admin'],
  'session.update': ['org_admin', 'procurement', 'qa', 'he'],
  'scope.draft': ['org_admin', 'procurement'],
  'scope.approve': ['org_admin'],
  'job.create': ['org_admin', 'procurement', 'qa'],
  'job.read': ['org_admin', 'procurement', 'qa', 'he'],
  'job.confirm_mapping': ['org_admin', 'procurement', 'qa'],
  'job.retry': ['org_admin', 'procurement'],
  'job.cancel': ['org_admin', 'procurement'],
  'source.read': ['org_admin', 'procurement', 'qa', 'he'],
  'record.read': ['org_admin', 'procurement', 'qa', 'he'],
  'record.edit': ['procurement', 'qa'],
  'record.resolve_issue': ['qa'],
  'record.qa_decide': ['qa'],
  'mapping.propose': ['procurement', 'qa'],
  'mapping.verify': ['qa'],
  'record.he_approve': ['he'],
  'publish.execute': ['he'],
  'domain.read': ['org_admin', 'procurement', 'qa', 'he'],
  'task.complete': ['he'],
  'reversal.request': ['qa', 'he'],
  'reversal.approve': ['he'],
  'export.csv': ['org_admin', 'qa', 'he'],
  'audit.read': ['org_admin', 'qa', 'he'],
};

/**
 * @param st     state
 * @param ctx    { userId, orgId }  orgId is what the UI claims; it is re-checked here.
 * @param action key of PERMISSIONS
 * @param object optional { organizationId, ... , kind }
 * @param extra  optional { sod: { mustDifferFrom: [userIds], rule } }
 * @returns {{ok:true}|{ok:false, code, reason}}
 */
export function allow(st, ctx, action, object = null, extra = {}) {
  const user = st.users.find((u) => u.id === ctx?.userId);
  if (!user) return deny('NO_USER', 'Unknown user.');
  if (user.platformRole === 'demo_operator') return deny('OPERATOR_NOT_TENANT_USER', 'Demo Operator is a simulator role and holds no organisation data rights.');
  const org = st.organizations.find((o) => o.id === ctx.orgId);
  if (!org) return deny('NO_ORG', 'Unknown organisation.');
  const m = st.memberships.find((x) => x.userId === user.id && x.organizationId === org.id && x.status === 'active');
  if (!m) return deny('NOT_A_MEMBER', 'You are not an active member of this organisation.');
  const roles = PERMISSIONS[action];
  if (!roles) return deny('UNKNOWN_ACTION', action);
  if (!roles.includes(m.role)) return deny('ROLE_NOT_PERMITTED', `Role "${m.role}" cannot perform ${action}.`);
  if (object && object.organizationId !== undefined && object.organizationId !== org.id) {
    return deny('OBJECT_OUTSIDE_TENANT', 'Object does not belong to the active organisation.');
  }
  if (extra.sod && extra.sod.mustDifferFrom?.includes(user.id)) {
    return deny('SEGREGATION_OF_DUTIES', extra.sod.rule || 'The same person cannot perform both steps.');
  }
  return { ok: true, role: m.role };
}

function deny(code, reason) { return { ok: false, code, reason }; }

/** Organisations a user may switch to: only real active memberships. */
export function orgsForUser(st, userId) {
  return st.memberships.filter((m) => m.userId === userId && m.status === 'active').map((m) => st.organizations.find((o) => o.id === m.organizationId)).filter(Boolean);
}

export function roleOf(st, userId, orgId) {
  return st.memberships.find((m) => m.userId === userId && m.organizationId === orgId && m.status === 'active')?.role || null;
}
