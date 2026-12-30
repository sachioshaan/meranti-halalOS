/** Demo-environment switches. Both are build-time public values; no secret is involved. */
export const isDemoMode = () => process.env.NEXT_PUBLIC_DEMO_MODE === 'true';
export const buildLabel = () => {
  const release = process.env.NEXT_PUBLIC_RELEASE_LABEL || 'Rebuild preview';
  const sha = (process.env.NEXT_PUBLIC_BUILD_ID || process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 7);
  return sha ? `${release} · ${sha}` : release;
};
