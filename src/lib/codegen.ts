import { DeveloperParams, LaneKey } from '@/types/arena';
import { MODEL_LANES } from '@/config/models';

export function generateProductionSdkSnippet(opts: {
  laneKey: LaneKey;
  resolvedModelId: string;
  prompt: string;
  params: DeveloperParams;
  hasImage: boolean;
  hasAudio: boolean;
}): string {
  const lane = MODEL_LANES[opts.laneKey];
  const lines: string[] = [
    `import { GoogleGenAI } from '@google/genai';`,
    ``,
    `// Recommended by Gemini Arena (${lane.displayName} — ${lane.roleLabel})`,
    `const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });`,
    ``,
    `export async function runTask() {`,
    `  const contents = [`,
    `    {`,
    `      role: 'user',`,
    `      parts: [`,
    `        { text: ${JSON.stringify(opts.prompt)} },`,
  ];

  if (opts.hasImage) {
    lines.push(
      `        // Attach base64 image payload`,
      `        { inlineData: { mimeType: 'image/png', data: process.env.SAMPLE_IMAGE_B64! } },`
    );
  }
  if (opts.hasAudio) {
    lines.push(
      `        // Attach 16kHz mono PCM WAV native audio payload`,
      `        { inlineData: { mimeType: 'audio/wav', data: process.env.SAMPLE_AUDIO_B64! } },`
    );
  }

  lines.push(`      ],`, `    },`, `  ];`, ``);

  const configLines: string[] = [
    `    temperature: ${opts.params.temperature},`,
    `    topP: ${opts.params.topP},`,
    `    maxOutputTokens: ${opts.params.maxOutputTokens},`,
  ];

  if (opts.params.systemInstruction.trim()) {
    configLines.push(
      `    systemInstruction: ${JSON.stringify(opts.params.systemInstruction.trim())},`
    );
  }

  if (lane.supportsThinking) {
    configLines.push(
      `    thinkingConfig: {`,
      `      thinkingLevel: '${opts.params.thinkingLevel}',`,
      `      includeThoughts: ${opts.params.includeThoughts},`,
      `    },`
    );
  }

  if (opts.params.outputContract === 'json_schema') {
    configLines.push(`    responseMimeType: 'application/json',`);
    try {
      const schemaObj = JSON.parse(opts.params.jsonSchemaText);
      const formattedSchema = JSON.stringify(schemaObj, null, 2)
        .split('\n')
        .map((l, i) => (i === 0 ? l : `    ${l}`))
        .join('\n');
      configLines.push(`    responseSchema: ${formattedSchema},`);
    } catch {
      // ignore invalid schema json
    }
  }

  lines.push(
    `  const response = await ai.models.generateContentStream({`,
    `    model: '${opts.resolvedModelId}',`,
    `    contents,`,
    `    config: {`,
    ...configLines,
    `    },`,
    `  });`,
    ``,
    `  for await (const chunk of response) {`,
    `    process.stdout.write(chunk.text ?? '');`,
    `  }`,
    `}`
  );

  return lines.join('\n');
}
