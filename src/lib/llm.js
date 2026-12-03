import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { withTimeout } from './limiter.js';

export function createLlmClient({ provider, apiKey, model, timeoutMs, cacheDir, ttlMs }) {
  async function review(candidate) {
    if (!apiKey) return null;

    const hash = crypto.createHash('sha256').update(JSON.stringify(candidate)).digest('hex');
    const cacheFile = path.join(cacheDir, `${hash}.json`);
    try {
      const stat = await fs.stat(cacheFile);
      if (Date.now() - stat.mtimeMs < ttlMs) return JSON.parse(await fs.readFile(cacheFile, 'utf8'));
    } catch {}

    const prompt = `Review this potential Solana/Anchor vulnerability. Return concise JSON only:\n${JSON.stringify(candidate)}\nJSON: {"severity":"info|low|medium|high|critical","confidence":0-100,"assessment":"text"}`;

    let response;
    let text;

    if (provider === 'groq') {
      response = await withTimeout(fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${apiKey}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          max_tokens: 500,
          messages: [{ role: 'user', content: prompt }],
          response_format: { type: 'json_object' },
        }),
      }), timeoutMs, 'Groq request');

      if (!response.ok) throw new Error(`Groq ${response.status}: ${await response.text()}`);
      const payload = await response.json();
      text = payload.choices?.[0]?.message?.content || '{}';
    } else {
      response = await withTimeout(fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ model, max_tokens: 500, messages: [{ role: 'user', content: prompt }] }),
      }), timeoutMs, 'Claude request');

      if (!response.ok) throw new Error(`Claude ${response.status}: ${await response.text()}`);
      const payload = await response.json();
      text = payload.content?.map(part => part.text || '').join('') || '{}';
    }

    const match = text.match(/\{[\s\S]*\}/);
    let result;
    try { result = JSON.parse(match?.[0] || '{}'); } catch { result = { severity: 'info', confidence: 0, assessment: 'Unstructured response' }; }
    await fs.mkdir(cacheDir, { recursive: true });
    await fs.writeFile(cacheFile, JSON.stringify(result), 'utf8');
    return result;
  }

  return { review };
}
