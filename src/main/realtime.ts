/**
 * Realtime voice — REMOVED in SkillFloor HQ.
 *
 * The original OpenAI realtime voice feature (ephemeral token mint against
 * api.openai.com) was removed: SkillFloor HQ makes no OpenAI calls. The two
 * IPC channels stay registered so old callers get a clear "unavailable"
 * answer instead of an unhandled invoke.
 */
import { ipcMain } from 'electron';

export { REALTIME_MODEL } from '../shared/realtimePricing';

export type MintResult =
  | { ok: true; token: string; expiresAt: number | null; sessionConfig: { model: string } }
  | { ok: false; error: string; code?: string };

export function hasOpenAiKey(): boolean {
  return false;
}

export async function mintRealtimeToken(_model?: string): Promise<MintResult> {
  return { ok: false, error: 'Voice is not available in SkillFloor HQ.', code: 'removed' };
}

export function registerRealtimeIpc(): void {
  ipcMain.handle('realtime:hasKey', () => false);
  ipcMain.handle('realtime:mintToken', () => mintRealtimeToken());
}
