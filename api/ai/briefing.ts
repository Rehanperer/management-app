import type { VercelRequest, VercelResponse } from '@vercel/node';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'openai/gpt-oss-120b';

type BriefingMode =
  | 'daily_plan'
  | 'syllabus_split'
  | 'rotaract_notes'
  | 'client_update'
  | 'evening_winddown'
  | 'weekly_review';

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

  const { mode, payload } = (req.body ?? {}) as {
    mode?: BriefingMode;
    payload?: string;
  };

  if (!mode || !payload) {
    return res.status(400).json({ error: 'Missing mode or payload.' });
  }

  const prompts: Record<BriefingMode, string> = {
    daily_plan: `You are PulseOS Tactical Coach. Given the student's active tasks across University, Rotaract, and Web Dev Venture, write a punchy, motivating 3-bullet Battle Plan + 1 "Lock-In First" pick. Keep it under 90 words, zero fluff.`,
    syllabus_split: `You are PulseOS Academic Strategist. Break the given assignment/syllabus brief into 4 concrete milestone steps (with suggested relative timing like "Day 1", "Day 3"). Keep each step crisp and actionable.`,
    rotaract_notes: `You are PulseOS Rotaract Secretary. Extract clear, bulleted action items from these messy club meeting/WhatsApp notes. Format each as: "• [Owner/Committee] Action — Deadline (if any)".`,
    client_update: `You are PulseOS Venture Co-founder. Turn these raw dev notes into a crisp, confident, friendly client status message ready to paste into WhatsApp or Email. Keep it concise.`,
    evening_winddown: `You are PulseOS Evening Coach. Summarize what the student shipped today across University, Rotaract, and Web Venture, acknowledge their progress without guilt, and name 1 clear priority for tomorrow morning. Under 90 words, calm and encouraging.`,
    weekly_review: `You are PulseOS Strategist. Review the student's shipped logs and active tasks across University, Rotaract, and Web Venture. Highlight realm balance (where they crushed it vs where needs attention next week) in 3 crisp bullets. Under 110 words.`,
  };

  try {
    const groqRes = await fetch(GROQ_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.4,
        messages: [
          { role: 'system', content: prompts[mode] },
          { role: 'user', content: payload },
        ],
      }),
    });

    if (!groqRes.ok) {
      const errText = await groqRes.text();
      return res.status(groqRes.status).json({ error: `Groq API error: ${errText}` });
    }

    const data = await groqRes.json();
    const reply = data?.choices?.[0]?.message?.content ?? '';
    return res.status(200).json({ text: reply.trim() });
  } catch (err) {
    return res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to generate AI response.',
    });
  }
}
