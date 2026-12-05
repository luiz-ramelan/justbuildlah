// Lists available Gemini models for the key in .env.local without printing the key.
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

function loadApiKey() {
  if (process.env.GEMINI_API_KEY) return process.env.GEMINI_API_KEY.trim();
  const envPath = resolve(process.cwd(), '.env.local');
  if (!existsSync(envPath)) return '';
  const content = readFileSync(envPath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (key === 'GEMINI_API_KEY') return val;
  }
  return '';
}

const apiKey = loadApiKey();
if (!apiKey || apiKey === 'your_gemini_api_key_here') {
  console.error('Error: GEMINI_API_KEY is not set in project/.env.local');
  process.exit(1);
}

const url = 'https://generativelanguage.googleapis.com/v1beta/models?pageSize=100';
const res = await fetch(url, {
  headers: { 'x-goog-api-key': apiKey },
});

if (!res.ok) {
  console.error(`API request failed with HTTP ${res.status}`);
  process.exit(1);
}

const data = await res.json();
const models = (data.models || [])
  .filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
  .map((m) => ({
    id: (m.name || '').replace(/^models\//, ''),
    displayName: m.displayName || '',
    inputTokenLimit: m.inputTokenLimit,
    outputTokenLimit: m.outputTokenLimit,
  }));

console.log(`Found ${models.length} generateContent-capable models:\n`);
for (const m of models) {
  console.log(`- ${m.id}  (${m.displayName})  [in: ${m.inputTokenLimit}, out: ${m.outputTokenLimit}]`);
}
