/**
 * SkillFloor HQ: the 🎤 key in every typing box. Speech becomes text on this
 * computer with a small Whisper model (Transformers.js). The model is downloaded
 * once, the first time someone presses the mic, into the app's data folder; the
 * voice itself never leaves the computer.
 */
import { app, net } from 'electron';
import dns from 'node:dns';
import { join } from 'node:path';

const MODEL = 'onnx-community/whisper-base';
/** 16 kHz mono; two minutes at most per press. */
export const SPEECH_MAX_SAMPLES = 16_000 * 120;

type Asr = (audio: Float32Array) => Promise<{ text: string } | Array<{ text: string }>>;
let loading: Promise<Asr> | null = null;

function load(onProgress: (pct: number) => void): Promise<Asr> {
  loading ??= (async () => {
    const { pipeline, env } = await import('@huggingface/transformers');
    env.cacheDir = join(app.getPath('userData'), 'speech-model');
    // Chromium's network first (it knows the system proxy); if a network cuts it off,
    // Node's own fetch over IPv4, which gets through where IPv6 is broken.
    env.fetch = (async (url: string, init?: RequestInit) => {
      try { return await net.fetch(url, init); }
      catch {
        dns.setDefaultResultOrder('ipv4first');
        return fetch(url, init);
      }
    }) as typeof fetch;
    const seen = new Map<string, [number, number]>();
    const asr = await pipeline('automatic-speech-recognition', MODEL, {
      dtype: 'q8',
      progress_callback: (p: { status?: string; file?: string; loaded?: number; total?: number }) => {
        if (p.status !== 'progress' || !p.file || !p.total) return;
        seen.set(p.file, [p.loaded ?? 0, p.total]);
        let a = 0; let b = 0;
        for (const [l, t] of seen.values()) { a += l; b += t; }
        onProgress(Math.min(99, Math.round((a / b) * 100)));
      }
    });
    return asr as unknown as Asr;
  })().catch((e) => { loading = null; throw e; });
  return loading;
}

export async function transcribe(samples: unknown, onProgress: (pct: number) => void): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  if (!(samples instanceof Float32Array) || samples.length === 0) return { ok: false, error: 'No sound was recorded.' };
  if (samples.length > SPEECH_MAX_SAMPLES) return { ok: false, error: 'That was over two minutes. Try a shorter message.' };
  try {
    const asr = await load(onProgress);
    const out = await asr(samples);
    const text = (Array.isArray(out) ? out.map((o) => o.text).join(' ') : out.text).trim();
    return text ? { ok: true, text } : { ok: false, error: 'I could not hear any words. Try again a bit closer to the mic.' };
  } catch (e) {
    return { ok: false, error: `Speech to text failed: ${e instanceof Error ? e.message : String(e)}` };
  }
}
