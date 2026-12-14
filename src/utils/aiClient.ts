import type { ParsedBrainDumpResult } from '../types/models';

const getApiBase = (): string => {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return process.env.EXPO_PUBLIC_API_URL || '';
};

export async function parseBrainDumpWithAI(text: string): Promise<ParsedBrainDumpResult> {
  const base = getApiBase();
  const timezone =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone
      : 'UTC';

  const res = await fetch(`${base}/api/ai/parse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      nowIso: new Date().toISOString(),
      timezone,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `AI parse failed (${res.status})`);
  }

  return res.json();
}

export async function runAIBriefing(
  mode:
    | 'daily_plan'
    | 'syllabus_split'
    | 'rotaract_notes'
    | 'client_update'
    | 'evening_winddown'
    | 'weekly_review',
  payload: string
): Promise<string> {
  const base = getApiBase();
  const res = await fetch(`${base}/api/ai/briefing`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode, payload }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `AI briefing failed (${res.status})`);
  }

  const data = await res.json();
  return data.text as string;
}

export async function transcribeVoiceMemo(audioBase64: string, mimeType: string): Promise<string> {
  const base = getApiBase();
  const res = await fetch(`${base}/api/ai/voice`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audioBase64, mimeType }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Voice transcription failed (${res.status})`);
  }

  const data = await res.json();
  return (data.text as string) ?? '';
}
