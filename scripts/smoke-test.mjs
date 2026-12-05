// End-to-end HTTP SSE smoke test against a running Gemini Arena server (default http://localhost:3000)
const baseUrl = process.env.ARENA_URL || 'http://localhost:3000';

console.log(`Running smoke test against ${baseUrl}...`);

const healthRes = await fetch(`${baseUrl}/api/health`);
if (!healthRes.ok) {
  console.error(`Health check failed: HTTP ${healthRes.status}`);
  process.exit(1);
}
const health = await healthRes.json();
console.log('Health OK:', JSON.stringify(health));

// Stream test on Hydrogen lane with strict JSON schema
const streamRes = await fetch(`${baseUrl}/api/benchmark/stream`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    laneKey: 'hydrogen',
    prompt: 'Compute 19 * 21 and return JSON.',
    params: {
      thinkingLevel: 'LOW',
      includeThoughts: true,
      temperature: 0.1,
      topP: 0.95,
      maxOutputTokens: 512,
      systemInstruction: 'Be concise.',
      outputContract: 'json_schema',
      jsonSchemaText: JSON.stringify({
        type: 'OBJECT',
        properties: { answer: { type: 'INTEGER' } },
        required: ['answer'],
      }),
      slaMaxLatencyMs: 15000,
      slaMaxCostUsd: 0.05,
    },
  }),
});

if (!streamRes.ok) {
  console.error(`Stream endpoint failed: HTTP ${streamRes.status}`);
  process.exit(1);
}

const rawSse = await streamRes.text();
let doneEvt = null;
let fullText = '';
for (const line of rawSse.split(/\r?\n/)) {
  if (!line.startsWith('data: ')) continue;
  const evt = JSON.parse(line.slice(6));
  if (evt.type === 'text') fullText += evt.delta;
  if (evt.type === 'done') doneEvt = evt;
  if (evt.type === 'error') {
    console.error('SSE returned error event:', evt.message);
    process.exit(1);
  }
}

if (!doneEvt) {
  console.error('Missing done SSE event');
  process.exit(1);
}

const parsed = JSON.parse(fullText);
if (parsed.answer !== 399) {
  console.error(`Unexpected math answer: ${fullText}`);
  process.exit(1);
}

console.log('SSE Stream Smoke Test PASSED:', {
  model: doneEvt.resolvedModelId,
  firstChunkMs: doneEvt.firstChunkMs,
  totalMs: doneEvt.totalMs,
  tokens: doneEvt.tokens,
  output: parsed,
});
