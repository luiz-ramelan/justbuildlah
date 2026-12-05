import { AttachedAudio, AttachedImage } from '@/types/arena';

export async function resizeImageFileToAttachment(
  file: File,
  maxDim = 1280
): Promise<AttachedImage> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Invalid image format'));
    el.src = dataUrl;
  });

  let { width, height } = img;
  if (width > maxDim || height > maxDim) {
    const scale = maxDim / Math.max(width, height);
    width = Math.round(width * scale);
    height = Math.round(height * scale);
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D unavailable');
  ctx.drawImage(img, 0, 0, width, height);

  const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const outUrl = canvas.toDataURL(mimeType, 0.88);
  const base64 = outUrl.split(',')[1] || '';

  return {
    mimeType,
    base64,
    previewUrl: outUrl,
    label: file.name || 'uploaded-image',
    width,
    height,
  };
}

/**
 * Generates the synthetic crumpled/annotated Merlion Cloud Bistro receipt image
 * for Example Prompt 1 (100% original client-side artwork, zero external copyright).
 */
export function generateSampleReceiptAttachment(): AttachedImage {
  const width = 560;
  const height = 760;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d')!;

  // Warm thermal paper background with subtle grain
  ctx.fillStyle = '#faf6ec';
  ctx.fillRect(0, 0, width, height);

  // Subtle paper crease lines
  ctx.strokeStyle = 'rgba(148, 136, 114, 0.18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 235);
  ctx.lineTo(width, 248);
  ctx.moveTo(0, 510);
  ctx.lineTo(width, 498);
  ctx.stroke();

  // Top receipt border
  ctx.fillStyle = '#1e293b';
  ctx.textAlign = 'center';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('MERLION CLOUD BISTRO', width / 2, 54);
  ctx.font = '14px monospace';
  ctx.fillStyle = '#475569';
  ctx.fillText('88 Marina Blvd, #02-14 Singapore', width / 2, 80);
  ctx.fillText('GST Reg: M9-0482910-X  |  Table: B12', width / 2, 102);
  ctx.fillText('Date: 05 Dec 2026  12:42 SGT  |  Chk #4091', width / 2, 124);

  const drawDivider = (y: number) => {
    ctx.strokeStyle = '#94a3b8';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(width - 36, y);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  drawDivider(148);

  ctx.textAlign = 'left';
  ctx.font = 'bold 15px monospace';
  ctx.fillStyle = '#0f172a';
  ctx.fillText('QTY  ITEM DESCRIPTION', 40, 178);
  ctx.textAlign = 'right';
  ctx.fillText('AMOUNT (SGD)', width - 40, 178);

  drawDivider(194);

  const rows: { qty: string; name: string; price: string; voided?: boolean }[] = [
    { qty: '2x', name: 'Matcha Oat Cold Brew', price: '13.00' },
    { qty: '1x', name: 'Truffle Wagyu Sliders', price: '24.00' },
    { qty: '1x', name: 'Extra Espresso Pitcher', price: '12.00', voided: true },
    { qty: '3x', name: 'Chili Crab Bao Set', price: '45.00' },
    { qty: '1x', name: 'Kaya Butter Toast Set', price: '18.00' },
  ];

  let y = 232;
  ctx.font = '16px monospace';
  for (const r of rows) {
    ctx.fillStyle = r.voided ? '#94a3b8' : '#1e293b';
    ctx.textAlign = 'left';
    ctx.fillText(`${r.qty}  ${r.name}`, 40, y);
    ctx.textAlign = 'right';
    ctx.fillText(`$${r.price}`, width - 40, y);

    if (r.voided) {
      // Red pen double strike-through + VOID stamp
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(36, y - 5);
      ctx.lineTo(width - 36, y - 3);
      ctx.stroke();

      ctx.save();
      ctx.translate(370, y - 10);
      ctx.rotate(-0.08);
      ctx.font = 'bold 13px monospace';
      ctx.fillStyle = '#dc2626';
      ctx.textAlign = 'center';
      ctx.fillText('[VOID - CANCELLED]', 0, 0);
      ctx.restore();
      ctx.font = '16px monospace';
    }
    y += 42;
  }

  drawDivider(y + 4);
  y += 38;

  const summaryRows = [
    { label: 'Valid Items Subtotal', val: '$100.00', bold: false },
    { label: 'Service Charge (10%)', val: '$10.00', bold: false },
    { label: 'GST (9% on Sub + Svc)', val: '$9.90', bold: false },
  ];

  for (const s of summaryRows) {
    ctx.fillStyle = '#334155';
    ctx.font = '16px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(s.label, 40, y);
    ctx.textAlign = 'right';
    ctx.fillText(s.val, width - 40, y);
    y += 34;
  }

  drawDivider(y + 2);
  y += 40;

  // Intentional +$2.00 printed total discrepancy ($121.90 instead of $119.90)
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 21px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('TOTAL CHARGED (SGD)', 40, y);
  ctx.textAlign = 'right';
  ctx.fillText('$121.90', width - 40, y);

  y += 48;
  ctx.font = 'italic 14px sans-serif';
  ctx.fillStyle = '#1d4ed8';
  ctx.textAlign = 'left';
  ctx.fillText('Note: Please verify line items before reimbursing — Finance Ops', 40, y);

  y += 44;
  ctx.font = '13px monospace';
  ctx.fillStyle = '#64748b';
  ctx.textAlign = 'center';
  ctx.fillText('*** CUSTOMER COPY — THANK YOU ***', width / 2, y);

  const previewUrl = canvas.toDataURL('image/png');
  const base64 = previewUrl.split(',')[1] || '';

  return {
    mimeType: 'image/png',
    base64,
    previewUrl,
    label: 'merlion-bistro-receipt.png',
    width,
    height,
  };
}

/**
 * Downsamples Float32 PCM audio to 16kHz mono 16-bit WAV and returns an AttachedAudio object.
 */
export function encodeMonoWavAttachment(
  chunks: Float32Array[],
  inputSampleRate: number,
  label = 'mic-recording.wav'
): AttachedAudio {
  const totalInputLen = chunks.reduce((acc, c) => acc + c.length, 0);
  const merged = new Float32Array(totalInputLen);
  let offset = 0;
  for (const c of chunks) {
    merged.set(c, offset);
    offset += c.length;
  }

  const targetRate = 16000;
  const ratio = inputSampleRate / targetRate;
  const outLength = Math.max(1, Math.floor(merged.length / ratio));
  const pcm16 = new Int16Array(outLength);

  for (let i = 0; i < outLength; i++) {
    const srcIdx = Math.min(merged.length - 1, Math.floor(i * ratio));
    const clamped = Math.max(-1, Math.min(1, merged[srcIdx]));
    pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }

  const dataByteLen = pcm16.length * 2;
  const buffer = new ArrayBuffer(44 + dataByteLen);
  const view = new DataView(buffer);

  const writeStr = (pos: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(pos + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataByteLen, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // 1 channel (mono)
  view.setUint32(24, targetRate, true);
  view.setUint32(28, targetRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataByteLen, true);

  let bytePos = 44;
  for (let i = 0; i < pcm16.length; i++, bytePos += 2) {
    view.setInt16(bytePos, pcm16[i], true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const base64 = btoa(binary);
  const blob = new Blob([buffer], { type: 'audio/wav' });
  const audioUrl = URL.createObjectURL(blob);
  const durationSec = Number((outLength / targetRate).toFixed(1));

  return {
    mimeType: 'audio/wav',
    base64,
    audioUrl,
    durationSec,
    label,
  };
}

/**
 * Loads the real bundled fridge photo (/samples/fridge-leftovers.jpg) for Builders Preset 1.
 */
export async function loadSampleFridgeAttachment(): Promise<AttachedImage> {
  const res = await fetch('/samples/fridge-leftovers.jpg');
  if (!res.ok) throw new Error('Failed to load bundled fridge photo');
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const base64 = btoa(binary);
  const previewUrl = `data:image/jpeg;base64,${base64}`;

  return {
    mimeType: 'image/jpeg',
    base64,
    previewUrl,
    label: 'fridge-leftovers.jpg',
  };
}

export async function loadSampleVoiceClipAttachment(
  variant: 'oncall_voice' | 'weekend_voice' = 'oncall_voice'
): Promise<AttachedAudio> {
  const filePath =
    variant === 'weekend_voice'
      ? '/samples/builders-voice.wav'
      : '/samples/oncall-voice.wav';
  const res = await fetch(filePath);
  if (!res.ok) throw new Error('Failed to load bundled sample voice clip');
  const buf = await res.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  const base64 = btoa(binary);
  const blob = new Blob([buf], { type: 'audio/wav' });
  const audioUrl = URL.createObjectURL(blob);
  const durationSec = Math.max(1, Number(((buf.byteLength - 44) / 32000).toFixed(1)));

  return {
    mimeType: 'audio/wav',
    base64,
    audioUrl,
    durationSec,
    label:
      variant === 'weekend_voice'
        ? 'saturday-marina-bay-memo.wav'
        : 'oncall-incident-sg.wav',
  };
}
