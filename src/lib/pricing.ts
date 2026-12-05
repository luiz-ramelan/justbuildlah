import { ModalityTokens, PricingRates, SchemaCheckResult } from '@/types/arena';

/**
 * Computes exact USD cost from ground-truth modality token counts and per-1M rates.
 * Thinking tokens are billed at the model's output token rate (matching Gemini API billing).
 */
export function computeEstimatedCostUsd(
  tokens: ModalityTokens,
  rates: PricingRates
): number {
  const textCost = (tokens.textInput / 1_000_000) * rates.inputTextPer1M;
  const mediaTokens = tokens.imageInput + tokens.audioInput;
  const mediaCost = (mediaTokens / 1_000_000) * rates.inputMediaPer1M;
  const generatedTokens = tokens.output + tokens.thinking;
  const outputCost = (generatedTokens / 1_000_000) * rates.outputPer1M;
  return Math.max(0, textCost + mediaCost + outputCost);
}

export function formatUsd(amount: number): string {
  if (amount === 0) return '$0.00000';
  if (amount < 0.001) return `$${amount.toFixed(6)}`;
  if (amount < 0.1) return `$${amount.toFixed(4)}`;
  if (amount < 10) return `$${amount.toFixed(2)}`;
  return `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatDurationMs(ms: number | null): string {
  if (ms === null || Number.isNaN(ms)) return '—';
  if (ms < 1000) return `${Math.round(ms)}ms`;
  return `${(ms / 1000).toFixed(2)}s`;
}

/**
 * Deterministic recursive validator for Gemini Structured Output / JSON Schema subsets.
 * Supports both uppercase Gemini OpenAPI types (OBJECT, STRING, INTEGER...) and lowercase JSON Schema types.
 */
export function validateJsonOutput(
  rawOutput: string,
  schemaText: string
): SchemaCheckResult {
  const trimmed = rawOutput.trim();
  if (!trimmed) {
    return { checked: true, valid: false, errors: ['Empty model output'] };
  }

  let parsedSchema: Record<string, unknown>;
  try {
    parsedSchema = JSON.parse(schemaText);
  } catch {
    return { checked: false, valid: true, errors: [] };
  }

  // Strip accidental markdown fences if a non-schema-constrained model wrapped JSON
  const cleaned = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  let value: unknown;
  try {
    value = JSON.parse(cleaned);
  } catch (e) {
    return {
      checked: true,
      valid: false,
      errors: [`Invalid JSON syntax: ${(e as Error).message.slice(0, 80)}`],
    };
  }

  const errors: string[] = [];
  validateNode(value, parsedSchema, '$', errors);
  return {
    checked: true,
    valid: errors.length === 0,
    errors: errors.slice(0, 5),
  };
}

function validateNode(
  value: unknown,
  schema: Record<string, unknown>,
  path: string,
  errors: string[]
): void {
  const rawType = typeof schema.type === 'string' ? schema.type.toUpperCase() : '';

  if (rawType === 'OBJECT') {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      errors.push(`${path}: expected OBJECT, got ${Array.isArray(value) ? 'ARRAY' : typeof value}`);
      return;
    }
    const obj = value as Record<string, unknown>;
    const required = Array.isArray(schema.required) ? (schema.required as string[]) : [];
    for (const reqKey of required) {
      if (!(reqKey in obj) || obj[reqKey] === undefined) {
        errors.push(`${path}.${reqKey}: missing required field`);
      }
    }
    const props =
      typeof schema.properties === 'object' && schema.properties !== null
        ? (schema.properties as Record<string, Record<string, unknown>>)
        : {};
    for (const [k, propSchema] of Object.entries(props)) {
      if (k in obj && obj[k] !== undefined) {
        validateNode(obj[k], propSchema, `${path}.${k}`, errors);
      }
    }
  } else if (rawType === 'ARRAY') {
    if (!Array.isArray(value)) {
      errors.push(`${path}: expected ARRAY, got ${typeof value}`);
      return;
    }
    if (typeof schema.items === 'object' && schema.items !== null) {
      value.forEach((item, idx) =>
        validateNode(item, schema.items as Record<string, unknown>, `${path}[${idx}]`, errors)
      );
    }
  } else if (rawType === 'STRING') {
    if (typeof value !== 'string') {
      errors.push(`${path}: expected STRING, got ${typeof value}`);
      return;
    }
    if (Array.isArray(schema.enum) && !schema.enum.includes(value)) {
      errors.push(`${path}: "${value}" not in enum [${schema.enum.join(', ')}]`);
    }
  } else if (rawType === 'NUMBER') {
    if (typeof value !== 'number' || Number.isNaN(value)) {
      errors.push(`${path}: expected NUMBER, got ${typeof value}`);
    }
  } else if (rawType === 'INTEGER') {
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      errors.push(`${path}: expected INTEGER, got ${value}`);
    }
  } else if (rawType === 'BOOLEAN') {
    if (typeof value !== 'boolean') {
      errors.push(`${path}: expected BOOLEAN, got ${typeof value}`);
    }
  }
}
