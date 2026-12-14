import fs from 'node:fs';
import path from 'node:path';
import handler from '../api/ai/parse';

// Load .env.local
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split('\n');
  for (const line of lines) {
    const [k, ...v] = line.split('=');
    if (k && v.length > 0 && !process.env[k.trim()]) {
      process.env[k.trim()] = v.join('=').trim();
    }
  }
}

async function main() {
  let statusCode = 200;
  let body: unknown = null;

  const req = {
    method: 'POST',
    body: {
      text: 'Finished OS lab 2, need to finalize Rotaract blood camp poster by Friday 6pm, and send Sarah the Vercel preview + $300 invoice tomorrow at 10am',
      nowIso: new Date().toISOString(),
      timezone: 'Asia/Colombo',
    },
  } as never;

  const res = {
    status(code: number) {
      statusCode = code;
      return this;
    },
    json(data: unknown) {
      body = data;
      return this;
    },
    end() {
      return this;
    },
  } as never;

  await handler(req, res);
  console.log('Status:', statusCode);
  console.log('Parsed Output:', JSON.stringify(body, null, 2));
  if (statusCode !== 200) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
