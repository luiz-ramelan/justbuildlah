import { MODEL_LANES } from '@/config/models';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  const hasServerApiKey = Boolean(
    process.env.GEMINI_API_KEY &&
      process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here'
  );

  return Response.json({
    ok: true,
    service: 'gemini-arena',
    hasServerApiKey,
    lanes: {
      flash:
        process.env.GEMINI_MODEL_FLASH ||
        process.env.GEMINI_MODEL_HELIUM ||
        MODEL_LANES.flash.defaultModelId,
      hydrogen:
        process.env.GEMINI_MODEL_HYDROGEN || MODEL_LANES.hydrogen.defaultModelId,
      neon: process.env.GEMINI_MODEL_NEON || MODEL_LANES.neon.defaultModelId,
      carbon: process.env.GEMINI_MODEL_CARBON || MODEL_LANES.carbon.defaultModelId,
    },
    judgeModel: process.env.GEMINI_JUDGE_MODEL || 'gemini-4-hydrogen',
  });
}
