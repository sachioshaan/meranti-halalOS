/**
 * Maps a database or API error to a short code the UI translates (errors.<code>).
 * Raw database messages are never shown to users. The state-guard messages below are written by us in the
 * migrations and carry no customer data; they are matched here only to pick a clear, translated explanation.
 */
export function errorCode(err: { message?: string; code?: string } | null | undefined): string {
  if (!err) return '';
  const m = err.message ?? '';
  if (err.code === 'P0002' || /\bnot found\b/i.test(m)) return 'notFound';
  if (/different person/i.test(m)) return 'sameApprover';
  if (/root cause and action plan are required/i.test(m)) return 'planRequired';
  if (/an owner is required/i.test(m)) return 'ownerRequired';
  if (/due date or an approved exception/i.test(m)) return 'dueRequired';
  if (/owner must be an active member/i.test(m)) return 'ownerInvalid';
  if (/proposed the plan cannot decide/i.test(m)) return 'proposerDecides';
  if (/owner cannot accept/i.test(m)) return 'ownerCannotAccept';
  if (/owner cannot verify/i.test(m)) return 'ownerCannotVerify';
  if (/required before closure/i.test(m)) return 'closureBlocked';
  if (/note is required/i.test(m)) return 'noteRequired';
  if (/confirmed by a person/i.test(m)) return 'findingNotConfirmed';
  if (/CAPA already exists/i.test(m)) return 'capaExists';
  if (/evidence is required$/i.test(m) || /^evidence is required/i.test(m)) return 'evidenceRequired';
  if (/training evidence is required/i.test(m)) return 'trainingEvidence';
  if (/expiry date is required|expired training cannot/i.test(m)) return 'trainingExpiry';
  if (/submitter cannot approve/i.test(m)) return 'selfApproval';
  if (/role cannot decide/i.test(m)) return 'roleCannotDecide';
  if (/changed since you opened/i.test(m)) return 'versionChanged';
  if (/already decided/i.test(m)) return 'alreadyDecided';
  if (/comment is required/i.test(m)) return 'commentRequired';
  if (/closed record|closed or cancelled/i.test(m)) return 'closed';
  if (/reference is required/i.test(m)) return 'refRequired';
  if (/no active member who can decide/i.test(m)) return 'noApprover';
  if (/no approval template/i.test(m)) return 'noTemplate';
  if (/readiness item|readiness changed/i.test(m)) return 'notReady';
  if (/responsible person must be/i.test(m)) return 'responsibleInvalid';
  if (/not verified|archived; resolve/i.test(m)) return 'unverified';
  if (/at least one line/i.test(m)) return 'noLines';
  if (/open BOM version/i.test(m)) return 'openVersion';
  if (/latest version/i.test(m)) return 'notLatest';
  if (/only a draft|only a submitted|can only change while/i.test(m)) return 'state';
  if (err.code === '42501' || /permission denied|row-level security/i.test(m)) return 'denied';
  if (err.code === '23505' || /duplicate key/i.test(m)) return 'duplicate';
  if (err.code === '23514' || err.code === '23503' || err.code === '22023' || err.code === '22003') return 'invalid';
  return 'generic';
}
