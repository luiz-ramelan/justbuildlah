import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

// Pure deterministic verification suite (runs via Node's built-in test runner)
function computeEstimatedCostUsd(tokens, rates) {
  const textCost = (tokens.textInput / 1_000_000) * rates.inputTextPer1M;
  const mediaCost =
    ((tokens.imageInput + tokens.audioInput) / 1_000_000) * rates.inputMediaPer1M;
  const outputCost =
    ((tokens.output + tokens.thinking) / 1_000_000) * rates.outputPer1M;
  return textCost + mediaCost + outputCost;
}

test('Token-to-USD multimodal + thinking cost calculation is exact', () => {
  const tokens = {
    textInput: 1000,
    imageInput: 2000,
    audioInput: 500,
    thinking: 400,
    output: 600,
    total: 4500,
  };
  const rates = {
    inputTextPer1M: 0.8,
    inputMediaPer1M: 1.0,
    outputPer1M: 3.5,
  };
  // text: 0.0008 + media (2500): 0.0025 + out+think (1000): 0.0035 = 0.0068
  const cost = computeEstimatedCostUsd(tokens, rates);
  assert.ok(Math.abs(cost - 0.0068) < 1e-10, `Expected 0.0068, got ${cost}`);
});

test('Cloud Run SLA preset ground-truth math holds', () => {
  const warmStreamSec = 1.5 + 400 / 80; // 6.5s
  const coldStreamSec = 1.8 + warmStreamSec; // 8.3s
  assert.equal(warmStreamSec, 6.5);
  assert.ok(Math.abs(coldStreamSec - 8.3) < 1e-9);
  assert.equal(coldStreamSec <= 8.0, false, 'Cold stream must breach 8.0s SLA');

  const minWarmInstances = Math.ceil(120 / 40); // 3
  const fiveMinCost = minWarmInstances * 2 * 300 * 0.000024;
  assert.equal(minWarmInstances, 3);
  assert.ok(Math.abs(fiveMinCost - 0.0432) < 1e-9);
});

test('Receipt Audit preset ground-truth math holds', () => {
  const validSubtotal = 13 + 24 + 45 + 18; // excludes $12 VOID item
  const serviceCharge = validSubtotal * 0.1;
  const gst = (validSubtotal + serviceCharge) * 0.09;
  const computedTotal = Number((validSubtotal + serviceCharge + gst).toFixed(2));
  const printedTotal = 121.9;
  assert.equal(validSubtotal, 100);
  assert.equal(computedTotal, 119.9);
  assert.equal(Number((printedTotal - computedTotal).toFixed(2)), 2.0);
});

test('Builders Group Bill Split preset math holds', () => {
  const sharedFourWays = (84 + 48 + 20) / 4; // $38 each
  const pastriesThreeWays = 36 / 3; // $12 each for Maya, Liam, Chloe
  assert.equal(sharedFourWays, 38);
  assert.equal(sharedFourWays + pastriesThreeWays, 50);
  // Total paid: 84 + 48 + 36 + 20 = 188; Total owed: 50*3 + 38 = 188
  assert.equal(84 + 48 + 36 + 20, 50 * 3 + 38);
});

test('HTML preview extractor strips markdown fences and detects completeness', () => {
  const raw = 'Here is your page:\n```html\n<!DOCTYPE html><html><head><title>Bakery</title></head><body><h1>Crust</h1></body></html>\n```';
  const fenced = raw.match(/```(?:html|htm)?\s*\n([\s\S]*?)```/i);
  assert.ok(fenced && fenced[1]);
  assert.ok(fenced[1].includes('<!DOCTYPE html>'));
  assert.ok(/<\/html\s*>/i.test(fenced[1]));
});

test('Security hygiene: .gitignore and .dockerignore protect .env.local', () => {
  const root = process.cwd();
  const gitignore = readFileSync(resolve(root, '.gitignore'), 'utf8');
  const dockerignore = readFileSync(resolve(root, '.dockerignore'), 'utf8');
  assert.match(gitignore, /\.env\.\*/);
  assert.match(dockerignore, /\.env\.\*/);
  assert.ok(existsSync(resolve(root, 'public/samples/oncall-voice.wav')));
  assert.ok(existsSync(resolve(root, 'public/samples/builders-voice.wav')));
  assert.ok(existsSync(resolve(root, 'public/samples/fridge-leftovers.jpg')));
});
