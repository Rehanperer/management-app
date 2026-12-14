import type { VercelRequest, VercelResponse } from '@vercel/node';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'openai/gpt-oss-120b';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GROQ_API_KEY is not configured on the server.' });
  }

  const { text, nowIso, timezone } = (req.body ?? {}) as {
    text?: string;
    nowIso?: string;
    timezone?: string;
  };

  if (!text || !text.trim()) {
    return res.status(400).json({ error: 'Missing text to parse.' });
  }

  const referenceNow = nowIso || new Date().toISOString();
  const tz = timezone || 'UTC';

  const systemPrompt = `You are PulseOS AI, an ultra-fast executive parser for a university student balancing:
1. "university" (classes, assignments, labs, exams, lectures, LMS, studying)
2. "rotaract" (Rotaract club projects, community service, meetings, posters, PR, sponsors, events)
3. "venture" (freelance/web dev venture, clients, Vercel, React, Next.js, invoices, deployments, proposals)
4. "personal" (gym, errands, sleep, groceries, family, health)

Current reference time: ${referenceNow} (Timezone: ${tz}).

Parse the user's messy brain dump into a JSON object with this exact shape:
{
  "items": [
    {
      "kind": "task" | "shipped",
      "title": "Crisp, action-oriented title",
      "realm": "university" | "rotaract" | "venture" | "personal",
      "energy": "deep" | "quick" | "admin",
      "dueAt": "ISO-8601 timestamp string or null",
      "courseOrClient": "optional short tag like CS301 or Client Name",
      "amountUsd": 250,
      "subtasks": ["optional 2-3 micro-steps for deep tasks"],
      "reminderOffsetsMin": [180, 30]
    }
  ],
  "summary": "1 short energetic sentence confirming what was logged."
}

Rules:
- If a clause describes something ALREADY completed (e.g. "finished", "submitted", "pushed", "sent", "completed"), set "kind": "shipped" and "dueAt": null.
- Otherwise set "kind": "task".
- Resolve relative dates ("tomorrow 10am", "Friday 11pm", "in 2 hours", "tonight") accurately from ${referenceNow}.
- Only include "amountUsd" if a dollar/money amount is mentioned.
- Return ONLY valid JSON.`;

  try {
    const groqRes = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: text.trim() },
        ],
      }),
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      return res.status(groqRes.status).json({ error: `Groq API error: ${errText}` });
    }

    const data = await groqRes.json();
    const content = data?.choices?.[0]?.message?.content;
    if (!content) {
      return res.status(502).json({ error: 'Empty response from Groq.' });
    }

    const parsed = JSON.parse(content);
    return res.status(200).json(parsed);
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to parse brain dump.',
    });
  }
}
