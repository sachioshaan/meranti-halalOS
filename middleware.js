// Vercel Routing Middleware: server-side access gate for the whole public demo (MER-002).
//
// Two modes (decided by the CEO on 2026-12-07: the demo is open by default, synthetic data only):
//   * OPEN (default): DEMO_PASSWORD is not set → no password page; everything is served with
//     noindex / no-store headers. /__login and /__logout simply return to "/".
//   * GATED: DEMO_PASSWORD is set → a password is required. DEMO_COOKIE_SECRET (min. 32 characters)
//     must then be set too; a half-configured gate FAILS CLOSED (503, names of missing settings
//     only). There is no built-in default password.
//
// Session: HMAC-SHA256 signed token  v1.<issuedAt>.<expiresAt>.<nonce>.<signature>
//   * bounded lifetime (SESSION_SECONDS), no sliding renewal: re-authenticate after expiry
//   * the signature covers a fingerprint of the current password, so rotating
//     DEMO_PASSWORD or DEMO_COOKIE_SECRET revokes every existing session
//   * the password, its hash and the secret never leave the server
// This is an access gate for a synthetic demo, not customer authentication.

import { next } from '@vercel/functions';

export const config = { matcher: '/:path*' };

const COOKIE = 'meranti_demo_session';
const LEGACY_COOKIE = 'meranti_demo_auth';
export const SESSION_SECONDS = 60 * 60 * 12; // 12 hours
const MAX_BODY = 2048;
// Best-effort limiter. Edge instances do not share memory, so this only slows a
// single attacker hitting one instance. The real control is a Vercel Firewall rate-limit
// rule on POST /__login (see docs/SECURITY_ARCHITECTURE_AND_THREAT_MODEL.md).
const FAIL_WINDOW_MS = 5 * 60 * 1000;
const FAIL_LIMIT = 5;
const failures = new Map();

const enc = new TextEncoder();
const NO_STORE = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' };

function settings() {
  const password = process.env.DEMO_PASSWORD || '';
  const secret = process.env.DEMO_COOKIE_SECRET || '';
  const problems = [];
  if (!password) return { open: true, password, secret, problems };
  if (password.length < 4) problems.push('DEMO_PASSWORD missing or shorter than 4 characters');
  if (secret.length < 32) problems.push('DEMO_COOKIE_SECRET missing or shorter than 32 characters');
  return { password, secret, problems };
}

async function hmac(secret, data) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Constant-time comparison of two equal-length hex strings (both are HMAC outputs).
function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function passwordMatches(cfg, submitted) {
  // Compare MACs, not the raw strings, so timing does not depend on the password.
  const [a, b] = await Promise.all([hmac(cfg.secret, 'pw:' + submitted), hmac(cfg.secret, 'pw:' + cfg.password)]);
  return safeEqual(a, b);
}

async function issueSession(cfg, now = Date.now()) {
  const iat = Math.floor(now / 1000);
  const exp = iat + SESSION_SECONDS;
  const nonce = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const fp = await hmac(cfg.secret, 'pw:' + cfg.password);
  const sig = await hmac(cfg.secret, `v1.${iat}.${exp}.${nonce}.${fp}`);
  return { token: `v1.${iat}.${exp}.${nonce}.${sig}`, exp };
}

export async function verifySession(cfg, token, now = Date.now()) {
  if (!token || token.length > 200) return false;
  const parts = token.split('.');
  if (parts.length !== 5 || parts[0] !== 'v1') return false;
  const [, iatS, expS, nonce, sig] = parts;
  if (!/^\d{1,12}$/.test(iatS) || !/^\d{1,12}$/.test(expS) || !/^[0-9a-f]{24}$/.test(nonce) || !/^[0-9a-f]{64}$/.test(sig)) return false;
  const iat = Number(iatS), exp = Number(expS), t = Math.floor(now / 1000);
  if (exp - iat !== SESSION_SECONDS || t >= exp || iat > t + 60) return false;
  const fp = await hmac(cfg.secret, 'pw:' + cfg.password);
  return safeEqual(sig, await hmac(cfg.secret, `v1.${iatS}.${expS}.${nonce}.${fp}`));
}

function readCookie(request, name) {
  const header = request.headers.get('cookie') || '';
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
}

function clientKey(request) {
  return (request.headers.get('x-real-ip') || request.headers.get('x-forwarded-for') || 'unknown').split(',')[0].trim();
}
function limited(key, now = Date.now()) {
  const f = failures.get(key);
  if (!f || now - f.first > FAIL_WINDOW_MS) return false;
  return f.count >= FAIL_LIMIT;
}
function recordFailure(key, now = Date.now()) {
  const f = failures.get(key);
  if (!f || now - f.first > FAIL_WINDOW_MS) failures.set(key, { first: now, count: 1 });
  else f.count++;
  if (failures.size > 5000) failures.clear(); // memory bound
}
export function _resetLimiter() { failures.clear(); }

function page(body, status) {
  return new Response(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>MERANTI Demo | Access</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f6f8f6;color:#18332c;font-family:Inter,ui-sans-serif,-apple-system,BlinkMacSystemFont,"Segoe UI","Hiragino Sans",sans-serif}
.card{background:#fff;border:1px solid #dde7df;border-radius:14px;padding:32px 28px;width:min(380px,92vw);box-shadow:0 4px 20px #0c402910}
.brand{font-weight:850;color:#165947;letter-spacing:.09em;font-size:22px}.sub{color:#56675e;font-size:13px;margin:6px 0 22px}
label{font-size:12px;font-weight:700;color:#165947}input{width:100%;margin:6px 0 14px;padding:11px 12px;border:1px solid #c9d6cd;border-radius:9px;font:inherit;font-size:16px}
button{width:100%;padding:11px;border:0;border-radius:9px;background:#165947;color:#fff;font:inherit;font-weight:700;cursor:pointer}button:hover{background:#103f34}
button:focus-visible,input:focus-visible{outline:3px solid #2f8f6f;outline-offset:2px}
.err{color:#b3261e;font-size:13px;margin:-4px 0 12px}.note{color:#56675e;font-size:12px;margin-top:14px;line-height:1.5}
</style></head><body>${body}</body></html>`, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...NO_STORE } });
}

function loginPage(error, status) {
  const msg = {
    wrong: 'Incorrect password. Check it and try again. / パスワードが違います。',
    limited: 'Too many attempts. Wait 5 minutes, then try again. / 試行回数が多すぎます。5分後に再試行してください。',
    malformed: 'The request could not be read. Reload the page and try again. / 送信内容を読み取れません。再読み込みしてください。',
    expired: '',
  }[error] || '';
  return page(`<form class="card" method="POST" action="/__login">
<div class="brand">MERANTI</div><div class="sub">Ver.0.10.0 candidate · demo with fictional data only</div>
<label for="pw">Password / パスワード</label>
<input id="pw" name="password" type="password" autocomplete="current-password" autofocus required aria-describedby="${msg ? 'err ' : ''}note">
${msg ? `<div class="err" id="err" role="alert">${msg}</div>` : ''}
<button type="submit">Open demo / 開く</button>
<div class="note" id="note">Sessions end after 12 hours. Do not enter real customer data in this demo.</div></form>`, status || (error ? 401 : 200));
}

function configError() {
  return page(`<div class="card" role="alert"><div class="brand">MERANTI</div><div class="sub">Demo access is not configured</div>
<p style="font-size:14px;line-height:1.6">This deployment is missing its access settings, so it is closed. Nothing is served until an operator configures it.</p>
<div class="note">Operator: set DEMO_PASSWORD and DEMO_COOKIE_SECRET for this environment in Vercel, then redeploy.</div></div>`, 503);
}

const setCookie = (value, maxAge) => `${COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
const clearLegacy = `${LEGACY_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;

// Build identity for the in-app "Build information" panel (no secrets).
function buildInfo() {
  return new Response(JSON.stringify({
    commit: process.env.VERCEL_GIT_COMMIT_SHA || 'unknown',
    environment: process.env.VERCEL_ENV || 'unknown',
    deployment: process.env.VERCEL_DEPLOYMENT_ID || process.env.VERCEL_URL || 'unknown',
    // PM-A08: branch identifies Preview vs Production candidates; no secrets, no build date is invented.
    branch: process.env.VERCEL_GIT_COMMIT_REF || 'unknown',
    release: 'MERANTI platform Ver 2.8', // keep equal to CR_RELEASE.candidate in public/client-ready/cr.js
  }), { headers: { 'content-type': 'application/json', ...NO_STORE } });
}

export default async function middleware(request) {
  const url = new URL(request.url);
  const cfg = settings();
  if (cfg.open) {
    if (url.pathname === '/__login' || url.pathname === '/__logout') return new Response(null, { status: 303, headers: { location: '/', ...NO_STORE } });
    if (url.pathname === '/__build') return buildInfo();
    return next(); // open demo: no password (synthetic data only)
  }
  if (cfg.problems.length) {
    console.error('[meranti-gate] configuration error: ' + cfg.problems.join('; ')); // names only, never values
    return configError();
  }

  if (url.pathname === '/__logout') {
    const h = new Headers({ location: '/', ...NO_STORE });
    h.append('set-cookie', setCookie('', 0));
    h.append('set-cookie', clearLegacy);
    return new Response(null, { status: 303, headers: h });
  }

  if (url.pathname === '/__login') {
    if (request.method !== 'POST') return Response.redirect(new URL('/', url), 303);
    const key = clientKey(request);
    if (limited(key)) {
      console.warn('[meranti-gate] login rate-limited');
      return loginPage('limited', 429);
    }
    const type = request.headers.get('content-type') || '';
    const len = Number(request.headers.get('content-length') || '0');
    if (len > MAX_BODY) return loginPage('malformed', 413);
    let submitted = null;
    if (/application\/x-www-form-urlencoded|multipart\/form-data/.test(type)) {
      try { const form = await request.formData(); const v = form.get('password'); submitted = typeof v === 'string' ? v : null; } catch { submitted = null; }
    }
    if (submitted === null || submitted.length > 256) return loginPage('malformed', 400);
    if (submitted && (await passwordMatches(cfg, submitted))) {
      failures.delete(key);
      const { token } = await issueSession(cfg);
      const h = new Headers({ location: '/', ...NO_STORE }); // fixed target: no open redirect
      h.append('set-cookie', setCookie(token, SESSION_SECONDS));
      h.append('set-cookie', clearLegacy);
      return new Response(null, { status: 303, headers: h });
    }
    recordFailure(key);
    console.warn('[meranti-gate] login failed'); // no password, no IP in logs
    return loginPage('wrong');
  }

  if (await verifySession(cfg, readCookie(request, COOKIE))) {
    if (url.pathname === '/__build') return buildInfo();
    return next(); // authenticated: static files (vercel.json adds no-store + security headers)
  }
  return loginPage(readCookie(request, COOKIE) ? 'expired' : '', 200);
}
