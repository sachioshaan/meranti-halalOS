// Browser persistence. SYNTHETIC DATA ONLY: this is localStorage, not a secure store.
// Uses its own key; never reads or copies the main demo's stores (e.g. D.v02).
import { seedState } from './fixtures.js';

export const STORAGE_KEY = 'meranti.onboardingStudio.v0_1';

export const serialize = (st) => JSON.stringify(st);
export function deserialize(text) {
  const st = JSON.parse(text);
  if (st?.schemaVersion !== 'onboarding-studio/0.1') throw new Error('Incompatible saved state');
  return st;
}
export function load(storage = globalThis.localStorage) {
  try { const t = storage?.getItem(STORAGE_KEY); return t ? deserialize(t) : seedState(); } catch { return seedState(); }
}
export function save(st, storage = globalThis.localStorage) { storage?.setItem(STORAGE_KEY, serialize(st)); }
export function reset(storage = globalThis.localStorage) { storage?.removeItem(STORAGE_KEY); return seedState(); }
