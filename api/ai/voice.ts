import type { VercelRequest, VercelResponse } from '@vercel/node';

const GROQ_TRANSCRIBE_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GROQ_API_KEY is not configured on the server.' });
  }

  const { audioBase64, mimeType } = (req.body ?? {}) as {
    audioBase64?: string;
    mimeType?: string;
  };

  if (!audioBase64) {
    return res.status(400).json({ error: 'Missing audioBase64 payload.' });
  }

  try {
    const cleanBase64 = audioBase64.includes(',') ? audioBase64.split(',')[1] : audioBase64;
    const buffer = Buffer.from(cleanBase64, 'base64');
    const type = mimeType || 'audio/webm';
    const ext = type.includes('mp4') || type.includes('m4a') ? 'm4a' : type.includes('ogg') ? 'ogg' : 'webm';

    const form = new FormData();
    const blob = new Blob([buffer], { type });
    form.append('file', blob, `memo.${ext}`);
    form.append('model', 'whisper-large-v3-turbo');
    form.append('response_format', 'json');

    const groqRes = await fetch(GROQ_TRANSCRIBE_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      body: form,
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      return res.status(groqRes.status).json({ error: `Groq Whisper error: ${errText}` });
    }

    const data = (await groqRes.json()) as { text?: string };
    return res.status(200).json({ text: (data.text ?? '').trim() });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to transcribe audio.',
    });
  }
}
