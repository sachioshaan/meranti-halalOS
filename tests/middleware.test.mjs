// MER-002 / SEC-01: exercises the access gate in middleware.js locally (no Vercel needed).
// Usage: node tests/middleware.test.mjs   (throwaway values are set here; no real secret is used)
import { readFileSync, readdirSync, statSync } from 'node:fs';
const mod = await import('../middleware.js');
const mw = mod.default;
let r;
const B = 'https://preview.example.test';
const res = [];
const ok = (n, c, note = '') => { res.push({ n, c: !!c }); console.log(`${c ? 'PASS' : 'FAIL'} ${n}${note ? ' — ' + note : ''}`); };
const PW = 'test-only-pw', SECRET = 'test-only-secret-0123456789abcdef0123';
const env = (pw, secret) => { if (pw === undefined) delete process.env.DEMO_PASSWORD; else process.env.DEMO_PASSWORD = pw; if (secret === undefined) delete process.env.DEMO_COOKIE_SECRET; else process.env.DEMO_COOKIE_SECRET = secret; mod._resetLimiter(); };
const login = (pw, ip = '10.0.0.1', extra = {}) => mw(new Request(B + '/__login', { method: 'POST', body: new URLSearchParams({ password: pw }), headers: { 'x-real-ip': ip, ...extra } }));
const isLogin = async (r) => (await r.text()).includes('action="/__login"');

// --- open mode (CEO decision 2026-12-07): no DEMO_PASSWORD → no password page
env(undefined, undefined); r = await mw(new Request(B + '/'));
ok('OPEN-01 no DEMO_PASSWORD → demo served without a password page', r.headers.get('x-middleware-next') === '1');
r = await login('1124'); ok('OPEN-02 open mode: /__login sets no cookie and returns to "/" (1124 means nothing)', r.status === 303 && r.headers.get('location') === '/' && !r.headers.get('set-cookie'));
r = await mw(new Request(B + '/__build')); ok('OPEN-03 open mode: build info served, no secrets', r.status === 200 && !(await r.text()).includes('DEMO_'));
// --- half-configured gate fails closed
env(PW, undefined); r = await mw(new Request(B + '/'));
ok('SEC-01c DEMO_PASSWORD set but DEMO_COOKIE_SECRET missing → 503, no default secret', r.status === 503 && !(await r.text()).includes('action="/__login"'));
env(PW, 'short'); r = await login(PW); ok('SEC-01d too-short secret → 503 even with the right password', r.status === 503 && !r.headers.get('set-cookie'));
const cfgPage = await (await mw(new Request(B + '/'))).text();
ok('SEC-01f configuration page names variables but never prints values', cfgPage.includes('DEMO_COOKIE_SECRET') && !cfgPage.includes(PW));

// --- login
env(PW, SECRET);
r = await mw(new Request(B + '/')); ok('no session → login page (not the demo), no-store', r.status === 200 && r.headers.get('cache-control') === 'no-store' && await isLogin(r));
r = await login('1124'); ok('former hard-coded fallback 1124 rejected', r.status === 401 && !r.headers.get('set-cookie'));
r = await login('wrong'); ok('wrong password → 401, no cookie', r.status === 401 && !r.headers.get('set-cookie'));
r = await login(PW, '10.0.0.2');
const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie')];
const sess = sc.find((c) => c.startsWith('meranti_demo_session='));
const cookie = sess.split(';')[0];
ok('correct password → 303 to fixed "/" + HttpOnly Secure SameSite=Lax cookie with explicit Max-Age', r.status === 303 && r.headers.get('location') === '/' && /HttpOnly/.test(sess) && /Secure/.test(sess) && /SameSite=Lax/.test(sess) && /Max-Age=43200/.test(sess));
ok('session cookie is a signed token, not the password or a password hash', /^meranti_demo_session=v1\.\d+\.\d+\.[0-9a-f]{24}\.[0-9a-f]{64}$/.test(cookie) && !cookie.includes(PW));
r = await mw(new Request(B + '/', { headers: { cookie } })); ok('valid session → passes through to static file', r.headers.get('x-middleware-next') === '1');
r = await mw(new Request(B + '/index.html', { headers: { cookie: '' } })); ok('direct access to a protected asset without session → login page', await isLogin(r));
r = await mw(new Request(B + '/tests/../index.html')); ok('path tricks still hit the gate', await isLogin(r));

// --- tampering, expiry, rotation
const [v, iat, exp, nonce, sig] = cookie.split('=')[1].split('.');
const flip = (s) => s.slice(0, -1) + (s.at(-1) === '0' ? '1' : '0');
r = await mw(new Request(B + '/', { headers: { cookie: `meranti_demo_session=${v}.${iat}.${exp}.${nonce}.${flip(sig)}` } })); ok('tampered signature → denied', await isLogin(r));
r = await mw(new Request(B + '/', { headers: { cookie: `meranti_demo_session=${v}.${iat}.${Number(exp) + 3600}.${nonce}.${sig}` } })); ok('tampered expiry → denied', await isLogin(r));
r = await mw(new Request(B + '/', { headers: { cookie: 'meranti_demo_session=forged' } })); ok('forged cookie → denied', await isLogin(r));
const cfg = { password: PW, secret: SECRET };
const token = cookie.split('=')[1];
ok('session valid before expiry', await mod.verifySession(cfg, token, Date.now() + (mod.SESSION_SECONDS - 60) * 1000));
ok('expired session (12 h + 1 s) → re-authentication required', !(await mod.verifySession(cfg, token, Date.now() + (mod.SESSION_SECONDS + 1) * 1000)));
ok('rotating DEMO_PASSWORD revokes existing sessions', !(await mod.verifySession({ password: 'rotated-pw', secret: SECRET }, token)));
ok('rotating DEMO_COOKIE_SECRET revokes existing sessions', !(await mod.verifySession({ password: PW, secret: SECRET + 'x' }, token)));
r = await mw(new Request(B + '/', { headers: { cookie: 'meranti_demo_auth=' + 'a'.repeat(64) } })); ok('legacy 0.9.5 cookie is no longer accepted', await isLogin(r));

// --- build info, logout
process.env.VERCEL_GIT_COMMIT_SHA = 'abc1234';
r = await mw(new Request(B + '/__build', { headers: { cookie } })); const bi = await r.text();
ok('build info only for authenticated visitors, no secrets', JSON.parse(bi).commit === 'abc1234' && !bi.includes(SECRET) && !bi.includes(PW));
r = await mw(new Request(B + '/__build')); ok('build info without session → login page', await isLogin(r));
r = await mw(new Request(B + '/__logout', { headers: { cookie } }));
const lo = (r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie')]).join(' | ');
ok('logout clears the session cookie (Max-Age=0) and redirects to "/"', r.status === 303 && /meranti_demo_session=; [^|]*Max-Age=0/.test(lo) && r.headers.get('location') === '/');

// --- abuse / malformed
mod._resetLimiter();
for (let i = 0; i < 5; i++) await login('nope' + i, '10.9.9.9');
r = await login(PW, '10.9.9.9'); ok('repeated failures → 429 rate limit (even with the right password) for that client', r.status === 429 && !r.headers.get('set-cookie'));
r = await login(PW, '10.9.9.10'); ok('other clients are not blocked', r.status === 303);
r = await mw(new Request(B + '/__login', { method: 'POST', body: '{"password":"x"}', headers: { 'content-type': 'application/json' } })); ok('malformed (JSON) login body → 400', r.status === 400);
r = await mw(new Request(B + '/__login', { method: 'POST', body: 'password=' + 'x'.repeat(3000), headers: { 'content-type': 'application/x-www-form-urlencoded', 'content-length': '3009' } })); ok('oversized login body → 413', r.status === 413);
r = await mw(new Request(B + '/__login?next=https://evil.example', { method: 'POST', body: new URLSearchParams({ password: PW }), headers: { 'x-real-ip': '10.1.1.1' } })); ok('no open redirect: "next" parameters are ignored', r.headers.get('location') === '/');
r = await mw(new Request(B + '/__login')); ok('GET /__login → redirect to "/" (no login over GET)', r.status === 303);

// --- secrets in client source
const walk = (d) => readdirSync(d).flatMap((f) => { const p = d + '/' + f; return statSync(p).isDirectory() ? walk(p) : [p]; });
const pub = walk(new URL('../public', import.meta.url).pathname).filter((p) => /\.(html|js|css|json)$/.test(p)).map((p) => readFileSync(p, 'utf8')).join('\n');
const mwSrc = readFileSync(new URL('../middleware.js', import.meta.url), 'utf8');
ok('no hard-coded fallback password or salt remains in middleware.js', !/['"]1124['"]/.test(mwSrc) && !/meranti-demo-0\.9\.5/.test(mwSrc) && !/\|\|\s*['"][^'"]{3,}['"]\s*;?\s*\n?\s*\}/.test(mwSrc.match(/function settings[\s\S]*?\n\}/)[0]));
ok('client source contains no access password / cookie secret / env lookups', !/DEMO_PASSWORD\s*[:=]|DEMO_COOKIE_SECRET\s*[:=]|process\.env/.test(pub));
// --- the site is public: internal planning material must not ship in the served files, comments included
const internal = pub.match(/HalalSuite|TAQYID|VH SMART|Competitive evidence|pilotFeatureRows|Hypothetical validation price|\bCEO\b|\bRyo\b|notion\.(?:so|com)|claude\.ai/gi) || [];
ok('client source contains no competitor prices, feature scoring, price hypotheses or internal names and links', !internal.length, [...new Set(internal)].join(', '));

console.log(`RESULT ${res.filter((x) => x.c).length} / ${res.length}`);
process.exit(res.every((x) => x.c) ? 0 : 1);
