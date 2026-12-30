// Writes onboarding-studio/samples/adapter_payload_sample.json from the synthetic happy path.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { happyPath, HE } from '../tests/helpers.js';
import { buildAdapterPayload } from '../../public/onboarding/js/core/adapter.js';
const { st } = await happyPath();
const r = buildAdapterPayload(st, HE);
const out = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../samples/adapter_payload_sample.json');
fs.writeFileSync(out, JSON.stringify(r.payload, null, 2) + '\n');
console.log('wrote', out);
